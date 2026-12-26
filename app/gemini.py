import json
from datetime import UTC, datetime

import httpx

from .config import settings
from .schemas import Quiz, Report


class ProviderError(Exception):
    pass


async def post(key: str, path: str, body: dict) -> dict:
    try:
        async with httpx.AsyncClient(timeout=30) as client:
            r = await client.post(
                "https://generativelanguage.googleapis.com/v1beta/" + path,
                headers={"x-goog-api-key": key},
                json=body,
            )
            if r.status_code == 429:
                raise ProviderError("Cota do Gemini atingida. Tente mais tarde.")
            if r.status_code in (400, 401, 403):
                raise ProviderError("Verifique a chave, as permissões e o modelo.")
            r.raise_for_status()
            return r.json()
    except (httpx.HTTPError, ValueError) as e:
        raise ProviderError("Gemini indisponível. Confira a rede e o modelo.") from e


async def token(key: str, setup: dict, deadline: float) -> str:
    body = {
        "uses": 1,
        "expireTime": datetime.fromtimestamp(deadline, UTC).isoformat(),
        "bidiGenerateContentSetup": setup,
    }
    result = await post(key, "auth_tokens", body)
    if not result.get("name"):
        raise ProviderError("Token indisponível.")
    return result["name"]


def setup(prompt: str, voice: str) -> dict:
    return {
        "model": "models/" + settings.live_model,
        "generationConfig": {
            "responseModalities": ["AUDIO"],
            "speechConfig": {
                "voiceConfig": {"prebuiltVoiceConfig": {"voiceName": voice}}
            },
        },
        "systemInstruction": {"parts": [{"text": prompt}]},
        "inputAudioTranscription": {},
        "outputAudioTranscription": {},
    }


async def review(key: str, prompt: str) -> dict:
    return await structured(key, prompt, Report)


async def structured(key: str, prompt: str, schema: type[Report] | type[Quiz]) -> dict:
    body = {
        "contents": [
            {"parts": [{"text": prompt + json.dumps(schema.model_json_schema())}]}
        ],
        "generationConfig": {
            "responseMimeType": "application/json",
            "responseJsonSchema": schema.model_json_schema(),
        },
    }
    result = await post(key, f"models/{settings.review_model}:generateContent", body)
    try:
        return schema.model_validate_json(
            result["candidates"][0]["content"]["parts"][-1]["text"]
        ).model_dump()
    except (KeyError, ValueError, IndexError, TypeError):
        raise ProviderError("Revisão incompleta.")
