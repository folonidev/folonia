"""Validate guest progress before starting the database transaction."""

from typing import Annotated

from pydantic import BaseModel, ConfigDict, Field, model_validator

from .learning import valid_quiz
from .schemas import Finish, Level, Profile, Report, Start, Word

Timestamp = Annotated[float, Field(ge=0, le=253402300799, allow_inf_nan=False)]


class Card(BaseModel):
    translation: str = Field(min_length=1, max_length=200)
    stage: int = Field(ge=0, le=6)
    due: Timestamp
    attempts: int = Field(default=0, ge=0)
    last: bool = False
    example: str | None = None
    distractors: list[str] | None = None

    @model_validator(mode="after")
    def check_quiz(self):
        if (self.example is not None or self.distractors is not None) and (
            not self.example
            or not self.distractors
            or not valid_quiz(self.translation, self.model_dump())
        ):
            raise ValueError("Invalid quiz")
        return self


class SavedWord(BaseModel):
    english: str
    portuguese: str


class SavedReport(Report):
    # Early exports predate multiple-choice questions.
    vocabulary: list[Word | SavedWord]
    estimate: Level | None = None


class SavedLesson(Start, Finish):
    id: str | None = None
    date: Timestamp
    seconds: int = Field(ge=0)
    level: Level
    report: SavedReport | None = None


class Backup(BaseModel):
    model_config = ConfigDict(extra="forbid")
    profile: Profile
    cards: dict[Annotated[str, Field(min_length=1, max_length=200)], Card]
    history: list[SavedLesson]

    @model_validator(mode="after")
    def check_fields(self):
        if not self.profile.name.strip() or any(
            key in self.cards for key in ("__proto__", "constructor", "prototype")
        ):
            raise ValueError("Invalid backup")
        return self
