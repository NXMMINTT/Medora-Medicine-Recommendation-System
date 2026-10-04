"""Turn free text ("ปวดหัว ตัวร้อน คลื่นไส้") into canonical symptom ids.

Two strategies:
  * local  - dictionary match on Thai names/aliases and English names. Always available.
  * claude - asks Claude to map the text onto the symptom list. Used when ANTHROPIC_API_KEY
             (or another Anthropic credential) is configured and MEDORA_USE_CLAUDE is not "0".
If the Claude call fails for any reason we fall back to the local matcher.
"""

import json
import logging
import re
from dataclasses import dataclass
from functools import lru_cache

from ..core.config import CLAUDE_MODEL, USE_CLAUDE
from .knowledge import Knowledge, load_knowledge

log = logging.getLogger(__name__)

NEGATIONS = ("ไม่มี", "ไม่ได้", "ไม่", "no ", "not ", "without ")


@dataclass(frozen=True)
class ParseResult:
    symptom_ids: list[str]
    method: str  # "local" | "claude"


def _normalise(text: str) -> str:
    return re.sub(r"\s+", " ", text.lower().replace("_", " ")).strip()


class LocalMatcher:
    def __init__(self, kb: Knowledge):
        terms: list[tuple[str, str]] = []
        for s in kb.symptoms.values():
            for term in (s.th, s.en, s.id.replace("_", " "), *s.aliases_th):
                for part in re.split(r"\s*/\s*", term):  # "ระคายคอ / เจ็บคอ" -> two terms
                    part = _normalise(part)
                    if len(part) >= 2:
                        terms.append((part, s.id))
        # Longest first so "ตัวร้อนมาก" (high fever) wins over "ตัวร้อน" (mild fever).
        self.terms = sorted(set(terms), key=lambda t: len(t[0]), reverse=True)

    def parse(self, text: str) -> list[str]:
        text = _normalise(text)
        taken = [False] * len(text)
        found: list[tuple[int, str]] = []
        for term, sid in self.terms:
            start = 0
            while (i := text.find(term, start)) != -1:
                end = i + len(term)
                start = end
                if any(taken[i:end]):
                    continue
                for k in range(i, end):
                    taken[k] = True
                if not text[max(0, i - 8):i].rstrip().endswith(NEGATIONS):
                    found.append((i, sid))
        found.sort()
        return list(dict.fromkeys(sid for _, sid in found))


class ClaudeMatcher:
    def __init__(self, kb: Knowledge):
        import anthropic

        self.client = anthropic.Anthropic(timeout=30.0, max_retries=1)
        self.ids = kb.symptom_ids
        catalogue = "\n".join(f"{s.id}: {s.en} / {s.th}" for s in kb.symptoms.values())
        self.system = (
            "You map a patient's description of how they feel (Thai or English, often informal) "
            "onto a fixed list of symptom ids. Only include symptoms the person says they HAVE; "
            "skip anything they deny. Choose the closest id for each complaint and do not guess "
            "symptoms that were not described. Return an empty list if nothing matches.\n\n"
            f"Symptom list (id: English / Thai):\n{catalogue}"
        )
        self.schema = {
            "type": "object",
            "properties": {"symptoms": {"type": "array", "items": {"type": "string", "enum": self.ids}}},
            "required": ["symptoms"],
            "additionalProperties": False,
        }

    def parse(self, text: str) -> list[str]:
        response = self.client.beta.messages.create(
            model=CLAUDE_MODEL,
            max_tokens=2000,
            betas=["server-side-fallback-2026-07-01"],
            fallbacks="default",
            output_config={"effort": "low", "format": {"type": "json_schema", "schema": self.schema}},
            system=[{"type": "text", "text": self.system, "cache_control": {"type": "ephemeral"}}],
            messages=[{"role": "user", "content": text}],
        )
        if response.stop_reason != "end_turn":
            raise RuntimeError(f"Claude stopped with {response.stop_reason}")
        payload = next(b.text for b in response.content if b.type == "text")
        ids = json.loads(payload)["symptoms"]
        return [sid for sid in dict.fromkeys(ids) if sid in self.ids]


class SymptomParser:
    def __init__(self, kb: Knowledge):
        self.local = LocalMatcher(kb)
        self.claude = None
        if USE_CLAUDE:
            try:
                self.claude = ClaudeMatcher(kb)
            except Exception:  # missing package or bad config: local matching still works
                log.exception("Claude matcher unavailable, using local matching only")

    def parse(self, text: str) -> ParseResult:
        if self.claude is not None:
            try:
                return ParseResult(self.claude.parse(text), "claude")
            except Exception:
                log.exception("Claude symptom parsing failed, falling back to local matcher")
        return ParseResult(self.local.parse(text), "local")


@lru_cache(maxsize=1)
def get_parser() -> SymptomParser:
    return SymptomParser(load_knowledge())
