import asyncio
import hashlib
import secrets
import time
from dataclasses import dataclass, field

from fastapi import Request

from .schemas import Start


@dataclass
class Visitor:
    owner: str
    key: str = field(default="", repr=False)
    touched: float = 0
    start: Start | None = None
    since: float = 0
    lock: asyncio.Lock = field(default_factory=asyncio.Lock)
    minute: int = -1
    counts: dict[str, int] = field(default_factory=dict)

    def allow(self, path: str) -> bool:
        minute = int(time.monotonic() // 60)
        if minute != self.minute:
            self.minute = minute
            self.counts.clear()
        group = path if path in ("/api/key", "/api/start", "/api/prepare") else "other"
        self.counts[group] = self.counts.get(group, 0) + 1
        return self.counts[group] <= {
            "/api/key": 6,
            "/api/start": 20,
            "/api/prepare": 20,
        }.get(group, 90)


visitors: dict[str, Visitor] = {}


def identify(request: Request) -> tuple[str, Visitor]:
    now = time.time()
    token = request.cookies.get("folonia", "")
    if len(token) != 64 or not token.isalnum():
        token = secrets.token_hex(32)
    owner = hashlib.sha256(token.encode()).hexdigest()
    visitor = visitors.setdefault(owner, Visitor(owner))
    if now - visitor.touched >= 3600 and not visitor.lock.locked():
        visitor.key = ""
    visitor.touched = now
    return token, visitor


async def expire_idle() -> None:
    while True:
        await asyncio.sleep(30)
        for key, visitor in list(visitors.items()):
            if time.time() - visitor.touched >= 3600 and not visitor.lock.locked():
                visitors.pop(key, None)
