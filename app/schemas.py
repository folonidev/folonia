from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, SecretStr, model_validator

Level = Literal["A1", "A2", "B1", "B2", "C1", "C2"]


Voice = Literal["Kore", "Puck", "Aoede", "Charon"]


class Profile(BaseModel):
    voice: Voice
    name: str = Field(min_length=1, max_length=50)
    goal: str = Field(max_length=300)
    level: Level
    corrections: Literal["Durante", "Após"]


class Key(BaseModel):
    key: SecretStr = Field(min_length=10, max_length=256)


class Start(BaseModel):
    mode: Literal[
        "Avaliação",
        "Conversa livre",
        "Aula guiada",
        "Simulação",
        "Entrevista",
        "Gramática",
        "Vocabulário",
        "Pronúncia",
    ]
    topic: str = Field(max_length=180)
    focus: Literal["RH", "Comportamental", "Técnica"] | None = None
    details: str = Field(default="", max_length=1500)

    @model_validator(mode="after")
    def check_interview(self):
        if self.mode == "Entrevista":
            if not self.topic.strip() or not self.focus:
                raise ValueError("Informe a vaga e o tipo de entrevista.")
        elif self.focus or self.details:
            raise ValueError("Campos exclusivos da entrevista.")
        return self


class Turn(BaseModel):
    role: Literal["Você", "FolonIA"]
    text: str = Field(max_length=12000)


class Finish(BaseModel):
    turns: list[Turn] = Field(max_length=600)


class CardRequest(BaseModel):
    word: str = Field(max_length=200)


class Answer(CardRequest):
    choice: str = Field(min_length=1, max_length=200)


class Correction(BaseModel):
    original: str
    corrected: str
    explanation: str
    category: str


class Quiz(BaseModel):
    example: str = Field(min_length=1, max_length=400)
    distractors: list[str] = Field(min_length=2, max_length=2)


class Word(Quiz):
    english: str = Field(max_length=200)
    portuguese: str = Field(min_length=1, max_length=200)


class Report(BaseModel):
    model_config = ConfigDict(extra="ignore")
    summary: str
    next_step: str
    corrections: list[Correction]
    vocabulary: list[Word]
    exercises: list[str]
    estimate: Level | None
