from unittest.mock import AsyncMock

import pytest
from fastapi.testclient import TestClient
from pydantic import SecretStr
from sqlalchemy import create_engine

from app import gemini, learning, models
from app.config import settings
from app.sessions import visitors
from main import app

url = "http://127.0.0.1:8000"
profile = {
    "name": "Ana",
    "level": "A1",
    "goal": "travel",
    "voice": "Kore",
    "corrections": "Após",
}
key = "secret-example-only"
start = {"mode": "Avaliação", "topic": ""}
finish = {"turns": [{"role": "Você", "text": "hello"}]}


@pytest.fixture
def client(tmp_path, monkeypatch):
    visitors.clear()
    monkeypatch.setattr(
        models, "engine", create_engine("sqlite:///" + str(tmp_path / "test.db"))
    )
    monkeypatch.setattr(settings, "origin", url)
    monkeypatch.setattr(settings, "gemini_api_key", SecretStr(""))
    monkeypatch.setattr(gemini, "post", AsyncMock(return_value={"name": "temporary"}))
    with TestClient(app, base_url=url, headers={"Origin": url}) as c:
        assert c.get("/").status_code == 200
        assert c.post("/api/profile", json=profile).is_success
        yield c


def test_isolation(client):
    assert client.post("/api/key", json={"key": key}).is_success
    r = client.get("/api/data")
    assert key not in r.text and r.json()["key"] == "Sessão"
    assert "HttpOnly" in r.headers["set-cookie"]
    assert (
        client.delete(
            "/api/data", headers={"origin": "https://bad.example"}
        ).status_code
        == 403
    )
    client.cookies.clear()
    assert not client.get("/api/data").json()["profile"]
    assert client.post("/api/start", json=start).status_code == 403


def test_bad_key(client):
    r = client.post("/api/key", json={"key": "private"})
    assert r.status_code == 422 and "private" not in r.text
    gemini.post.side_effect = gemini.ProviderError("Cota atingida")
    assert client.post("/api/key", json={"key": key}).status_code == 502
    assert not client.get("/api/data").json()["key"]


def begin(client):
    client.post("/api/key", json={"key": key})
    assert client.post("/api/start", json=start).json()["token"] == "temporary"
    assert client.post("/api/start", json=start).status_code == 409
    assert client.post("/api/start?resume=true", json=start).is_success


def test_review_failure(client):
    begin(client)
    gemini.post.side_effect = gemini.ProviderError("Indisponível")
    assert client.post("/api/finish", json=finish).json()["warning"]
    assert client.get("/api/data").json()["history"][0]["turns"] == finish["turns"]


def test_learning(client, monkeypatch):
    begin(client)
    report = {
        "summary": "summary",
        "next_step": "travel",
        "corrections": [],
        "exercises": [],
        "estimate": "B1",
        "vocabulary": [
            {
                "english": "sky",
                "portuguese": "céu",
                "example": "The sky is blue.",
                "distractors": ["nuvem", "horizonte"],
            }
        ],
    }
    monkeypatch.setattr(gemini, "review", AsyncMock(return_value=report))
    client.post("/api/finish", json=finish)
    assert client.post(
        "/api/practice", json={"word": "sky", "choice": "céu"}
    ).is_success
    visitors.clear()
    data = client.get("/api/data").json()
    assert data["profile"]["level"] == "B1" and not data["key"]
    assert data["cards"]["sky"]["stage"] == 1
    assert learning.practice(data["cards"]["sky"], False)["stage"] == 0
    client.delete("/api/data")
    assert not client.get("/api/data").json()["history"]


def test_token_constraints_and_review(client):
    begin(client)
    _, path, body = gemini.post.await_args.args
    assert path == "auth_tokens" and body["uses"] == 1
    setup = body["bidiGenerateContentSetup"]
    assert setup["generationConfig"]["responseModalities"] == ["AUDIO"]
    assert "inputAudioTranscription" in setup and "outputAudioTranscription" in setup
    assert key not in str(body)
    gemini.post.return_value = {
        "candidates": [
            {
                "content": {
                    "parts": [
                        {
                            "text": '{"summary":"OK","next_step":"Travel","estimate":null,"corrections":[],"exercises":[],"vocabulary":[]}'
                        }
                    ]
                }
            }
        ],
    }
    assert client.post("/api/finish", json=finish).json() == {}
    assert client.get("/api/data").json()["history"][0]["report"]["summary"] == "OK"


def test_session_expiry(client):
    client.post("/api/key", json={"key": key})
    next(iter(visitors.values())).touched -= 3601
    assert not client.get("/api/data").json()["key"]


@pytest.mark.parametrize("focus", ["RH", "Técnica", "Comportamental"])
def test_interview(client, focus, monkeypatch):
    client.post("/api/key", json={"key": key})
    body = {
        "mode": "Entrevista",
        "focus": focus,
        "topic": "Dev Python",
        "details": "FastAPI",
    }
    assert client.post("/api/start", json={**body, "topic": " "}).status_code == 422
    assert client.post("/api/start", json=body).is_success
    prompt = gemini.post.await_args.args[2]["bidiGenerateContentSetup"][
        "systemInstruction"
    ]["parts"][0]["text"]
    assert (
        "mock job interview" in prompt
        and "Dev Python" in prompt
        and "FastAPI" in prompt
    )
    report = {
        "summary": "Boa apresentação",
        "next_step": "Treine exemplos",
        "corrections": [],
        "vocabulary": [],
        "exercises": [],
        "estimate": "B2",
    }
    review = AsyncMock(return_value=report)
    monkeypatch.setattr(gemini, "review", review)
    assert client.post("/api/finish", json=finish).is_success
    assert "mock interview" in review.await_args.args[1]
    data = client.get("/api/data").json()
    assert data["history"][0]["focus"] == focus
    assert data["history"][0]["report"] == report
    assert data["profile"]["level"] == "A1"


@pytest.mark.parametrize("voice", ["Kore", "Puck", "Aoede", "Charon"])
def test_preview_isolated(client, voice):
    response = client.get(f"/static/voices/{voice}.mp3")
    assert response.status_code == 200
    assert response.headers["content-type"] == "audio/mpeg"
    assert len(response.content) > 10000
    gemini.post.assert_not_awaited()
    assert next(iter(visitors.values())).start is None


def test_legacy_quiz(client, monkeypatch):
    begin(client)
    word = {"english": "job", "portuguese": "emprego"}
    report = {
        "summary": "ok",
        "next_step": "ok",
        "vocabulary": [word],
        "corrections": [],
        "exercises": [],
        "estimate": None,
    }
    monkeypatch.setattr(gemini, "review", AsyncMock(return_value=report))
    client.post("/api/finish", json=finish)
    quiz = {"example": "I got a new job.", "distractors": ["salário", "promoção"]}
    generator = AsyncMock(return_value=quiz)
    monkeypatch.setattr(gemini, "structured", generator)
    for _ in range(2):
        assert client.post("/api/prepare", json={"word": "job"}).is_success
    generator.assert_awaited_once()
    assert (
        client.post(
            "/api/practice", json={"word": "job", "choice": "canudo"}
        ).status_code
        == 422
    )
    result = client.post(
        "/api/practice", json={"word": "job", "choice": "salário"}
    ).json()
    assert not result["correct"] and result["card"]["stage"] == 0
    assert result["card"]["attempts"] == 1
    assert not learning.valid_quiz(
        "emprego", {**quiz, "distractors": ["Emprego", "promoção"]}
    )


def test_guest_restore_atomic_and_isolated(client):
    client.post("/api/key", json={"key": key})
    snapshot = client.get("/api/data").json()
    backup = {
        "profile": {**profile, "name": "Bia"},
        "cards": {
            "job": {"translation": "emprego", "stage": 3, "due": 100, "attempts": 4}
        },
        "history": [
            {**start, "date": day, "seconds": 50, "level": "A1", **finish}
            for day in [300, 200]
        ],
    }
    for invalid in (
        {},
        {"key": "private"},
        {"history": [{"bad": 123}]},
        {"profile": {}},
        {"cards": {"job": {"stage": 99}}},
    ):
        assert (
            client.post(
                "/api/import", json={**backup, **invalid} if invalid else invalid
            ).status_code
            == 422
        )
    assert client.get("/api/data").json() == snapshot
    for _ in range(2):
        assert client.post("/api/import", json=backup).is_success
    assert client.get("/api/data").json() == {**backup, "key": "Sessão"}
    original = client.cookies.get("folonia")
    client.cookies.clear()
    assert client.post("/api/import", json={**backup, "history": []}).is_success
    client.cookies.clear()
    client.cookies.set("folonia", original)
    assert client.get("/api/data").json()["history"] == backup["history"]


def test_request_limits(client, monkeypatch):
    import time
    from types import SimpleNamespace

    monkeypatch.setattr(
        "app.sessions.time", SimpleNamespace(monotonic=lambda: 120, time=time.time)
    )
    assert client.post("/api/key", json={"key": "a" * 65000}).status_code == 413
    for _ in range(6):
        assert client.post("/api/key", json={"key": key}).is_success
    assert client.post("/api/key", json={"key": key}).status_code == 429
