from typing import Literal

from pydantic import BaseModel, Field

from .common import Localized


class SymptomOut(BaseModel):
    id: str
    name: Localized
    aliases: list[str]
    severity: int = Field(description="Severity weight 1-7 from the source dataset")


class ParseRequest(BaseModel):
    text: str = Field(min_length=1, max_length=1000, examples=["ปวดหัว ตัวร้อน คลื่นไส้"])


class ParseResponse(BaseModel):
    symptoms: list[str]
    method: Literal["local", "claude"]
