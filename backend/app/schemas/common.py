"""Shared types used across the API's request and response models."""

from typing import Literal

from pydantic import BaseModel

Urgency = Literal["emergency", "urgent", "routine"]


class Localized(BaseModel):
    en: str
    th: str


class Health(BaseModel):
    status: Literal["ok"]
    version: str
    llm_parser: bool
