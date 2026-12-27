import json
import time
from collections import Counter
from pathlib import Path

from .models import Student

prompts = Path(__file__).parent / "prompts"


def context(student: Student, history: list[dict], lesson: dict) -> str:
    reports = [x["report"] for x in history if x.get("report")]
    errors = Counter(c["category"] for r in reports for c in r["corrections"])
    data = {
        "profile": {k: v for k, v in student.profile.items() if k != "name"},
        "lesson": lesson,
        "errors": errors.most_common(5),
        "previous": [(r["summary"][:350], r["next_step"][:250]) for r in reports[:3]],
        "due": [w for w, c in student.cards.items() if c["due"] <= time.time()][:10],
    }
    prompt = "interview.txt" if lesson["mode"] == "Entrevista" else "live.txt"
    return (prompts / prompt).read_text() + json.dumps(data, ensure_ascii=False)


def review_prompt(data: dict) -> str:
    return (
        json.dumps(data, ensure_ascii=False)[:30000]
        + "\n"
        + (
            (prompts / "interview_review.txt").read_text()
            if data["mode"] == "Entrevista"
            else ""
        )
        + (prompts / "quiz.txt").read_text()
        + (prompts / "review.txt").read_text()
    )


def valid_quiz(translation: str, quiz: dict) -> bool:
    choices = [translation, *quiz.get("distractors", [])]
    return (
        bool(quiz.get("example", "").strip())
        and len(choices) == 3
        and all(0 < len(s.strip()) <= 200 for s in choices)
        and len({s.strip().casefold() for s in choices}) == 3
    )


def update_card(cards: dict, word: dict) -> None:
    english = word["english"]
    card = cards.setdefault(
        english, {"translation": word["portuguese"], "stage": 0, "due": 0}
    )
    if card["translation"] == word["portuguese"] and valid_quiz(
        card["translation"], word
    ):
        card.update(example=word["example"], distractors=word["distractors"])


def practice(card: dict, correct: bool) -> dict:
    stage = min(card["stage"] + 1, 6) if correct else 0
    return {
        **card,
        "stage": stage,
        "due": time.time()
        + [60, 86400, 259200, 604800, 1209600, 2592000, 5184000][stage],
        "attempts": card.get("attempts", 0) + 1,
        "last": correct,
    }
