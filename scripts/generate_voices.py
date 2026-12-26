"""Run with uv run --with websockets --with lameenc python -m scripts.generate_voices."""

import asyncio
import base64
import json
from pathlib import Path
from typing import get_args

import lameenc
import websockets

from app.config import settings
from app.gemini import setup
from app.schemas import Voice

URL = "wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent"
SAMPLE = "Hi! This is my voice. Let's practice English together!"


async def generate(voice: str) -> bytes:
    config = setup(
        f'Say exactly once in friendly English: "{SAMPLE}" Then stop.', voice
    )
    headers = {"x-goog-api-key": settings.gemini_api_key.get_secret_value()}
    pcm = bytearray()
    async with (
        asyncio.timeout(30),
        websockets.connect(URL, additional_headers=headers) as ws,
    ):
        await ws.send(json.dumps({"setup": config}))
        while True:
            msg = json.loads(await ws.recv())
            if "setupComplete" in msg:
                await ws.send(json.dumps({"realtimeInput": {"text": SAMPLE}}))
            content = msg.get("serverContent", {})
            for part in content.get("modelTurn", {}).get("parts", []):
                data = part.get("inlineData", {})
                if data.get("mimeType", "").startswith("audio/pcm"):
                    pcm.extend(base64.b64decode(data["data"]))
            if content.get("turnComplete"):
                break
    if not 48000 < len(pcm) < 480000:
        raise ValueError("Unexpected sample length")
    encoder = lameenc.Encoder()
    encoder.set_in_sample_rate(24000)
    encoder.set_channels(1)
    encoder.set_bit_rate(80)
    return bytes(encoder.encode(bytes(pcm)) + encoder.flush())


async def main():
    folder = Path("static/voices")
    folder.mkdir(exist_ok=True)
    for voice in get_args(Voice):
        path = folder / f"{voice}.mp3"
        if path.exists():
            continue
        try:
            data = await generate(voice)
        except websockets.ConnectionClosed as error:
            raise SystemExit(f"Gemini socket closed: {error.code}") from None
        except (OSError, websockets.WebSocketException, ValueError) as error:
            raise SystemExit(type(error).__name__) from None
        path.write_bytes(data)
        print(voice, len(data))


if __name__ == "__main__":
    asyncio.run(main())
