import json
import time
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from . import gemini, learning
from .backup import Backup
from .config import settings
from .models import Lesson, Student, database
from .schemas import Answer, CardRequest, Finish, Key, Profile, Quiz, Start
from .sessions import Visitor, visitors

router = APIRouter(prefix="/api")
DB = Annotated[Session, Depends(database)]


def session(request: Request) -> Visitor:
    return request.state.visitor


User = Annotated[Visitor, Depends(session)]


def student(db: Session, v: Visitor) -> Student:
    s = db.get(Student, v.owner)
    if not s:
        raise HTTPException(409, "Configure seu perfil.")
    return s


def history(db: Session, v: Visitor, limit: int | None = None) -> list:
    lessons = list(
        db.scalars(
            select(Lesson.data)
            .where(Lesson.owner == v.owner)
            .order_by(Lesson.id.desc())
            .limit(limit)
        )
    )

    for lesson in lessons:
        for turn in lesson["turns"]:
            if turn["role"] != "Você":
                turn["role"] = "FolonIA"
    return lessons


def credential(v: Visitor) -> str:
    return v.key or (
        settings.gemini_api_key.get_secret_value()
        if settings.origin.startswith(("http://127.0.0.1:", "http://localhost:"))
        else ""
    )


@router.get("/data")
async def data(db: DB, v: User) -> dict:
    s = db.get(Student, v.owner)
    return {
        "profile": s.profile if s else {},
        "cards": s.cards if s else {},
        "history": history(db, v),
        "key": "Sessão" if v.key else "Ambiente" if credential(v) else "",
    }


@router.post("/import")
async def restore(backup: Backup, db: DB, v: User) -> None:
    if v.start:
        raise HTTPException(409, "Encerre a aula antes de importar.")
    data = backup.model_dump(exclude_unset=True)
    s = db.get(Student, v.owner) or Student(id=v.owner)
    s.profile = data["profile"]
    s.cards = data["cards"]
    db.add(s)
    db.execute(delete(Lesson).where(Lesson.owner == v.owner))
    # Exports are newest first. Restore in insertion order for history().
    db.add_all(
        Lesson(owner=v.owner, data=lesson) for lesson in reversed(data["history"])
    )
    db.commit()


@router.post("/profile")
async def profile(p: Profile, db: DB, v: User):
    s = db.get(Student, v.owner) or Student(id=v.owner)
    s.profile = p.model_dump()
    db.add(s)
    db.commit()


@router.post("/key")
async def register(k: Key, v: User):
    value = k.key.get_secret_value().strip()
    if not value.isascii() or not value.isprintable() or not value:
        raise HTTPException(400, "Chave inválida.")
    await gemini.token(
        value, {"model": "models/" + settings.live_model}, time.time() + 120
    )
    v.key = value


@router.delete("/key")
async def forget(v: User):
    v.key = ""


@router.post("/start")
async def start(body: Start, db: DB, v: User, resume: bool = False) -> dict:
    if not credential(v):
        raise HTTPException(403, "Configure a chave Gemini.")
    if v.start and time.time() - v.since > settings.minutes * 60 + 60:
        v.start = None
    if resume:
        if v.start != body:
            raise HTTPException(409, "Sessão expirada.")
    elif v.start:
        raise HTTPException(409, "Aula aberta. Encerre a sessão anterior.")
    s = student(db, v)
    config = gemini.setup(
        learning.context(s, history(db, v, 12), body.model_dump()), s.profile["voice"]
    )
    db.rollback()
    since = v.since if resume else time.time()
    deadline = since + settings.minutes * 60
    if deadline - time.time() < 10:
        raise HTTPException(409, "Tempo encerrado.")
    token = await gemini.token(credential(v), config, deadline)
    v.start, v.since = body, since
    return {
        "token": token,
        "model": config["model"],
        "seconds": int(deadline - time.time()),
    }


@router.post("/finish")
async def finish(body: Finish, db: DB, v: User) -> dict:
    if not v.start:
        return {}
    seconds = min(settings.minutes * 60, int(time.time() - v.since))
    data = dict(
        **v.start.model_dump(), date=v.since, seconds=seconds, **body.model_dump()
    )
    v.start = None
    if not body.turns:
        return {}
    s = student(db, v)
    data["level"] = s.profile["level"]
    lesson = Lesson(owner=v.owner, data=data)
    db.add(lesson)
    db.commit()
    if not any(t.role == "Você" for t in body.turns):
        return {}
    try:
        r = await gemini.review(credential(v), learning.review_prompt(data))
    except gemini.ProviderError as exc:
        return {"warning": str(exc)}
    lesson.data = {**data, "report": r}
    cards = s.cards.copy()
    for word in r["vocabulary"]:
        learning.update_card(cards, word)
    s.cards = cards
    if data["mode"] == "Avaliação" and r["estimate"]:
        s.profile = {**s.profile, "level": r["estimate"]}
    db.commit()
    return {}


@router.post("/prepare")
async def prepare(a: CardRequest, db: DB, v: User):
    s = student(db, v)
    card = s.cards.get(a.word)
    if not card:
        raise HTTPException(404, "Palavra ausente.")
    if learning.valid_quiz(card["translation"], card):
        return
    if not credential(v):
        raise HTTPException(403, "Conecte o Gemini para preparar esta palavra antiga.")
    prompt = (learning.prompts / "quiz.txt").read_text() + json.dumps(
        {"english": a.word, "portuguese": card["translation"]}
    )
    quiz = await gemini.structured(credential(v), prompt, Quiz)
    if not learning.valid_quiz(card["translation"], quiz):
        raise HTTPException(502, "Alternativas repetidas. Tente novamente.")
    s.cards = {**s.cards, a.word: {**card, **quiz}}
    db.commit()


@router.post("/practice")
async def practice(a: Answer, db: DB, v: User):
    s = student(db, v)
    card = s.cards.get(a.word)
    if not card:
        raise HTTPException(404, "Palavra ausente.")
    if not learning.valid_quiz(card["translation"], card) or a.choice not in [
        card["translation"],
        *card["distractors"],
    ]:
        raise HTTPException(422, "Escolha uma das três opções.")
    if card["due"] > time.time():
        raise HTTPException(409, "Esta palavra já foi revisada.")
    correct = a.choice == card["translation"]
    s.cards = {**s.cards, a.word: learning.practice(card, correct)}
    db.commit()
    return {"correct": correct, "card": s.cards[a.word]}


@router.delete("/data")
async def erase(db: DB, v: User):
    db.execute(delete(Lesson).where(Lesson.owner == v.owner))
    db.execute(delete(Student).where(Student.id == v.owner))
    db.commit()
    visitors.pop(v.owner, None)
