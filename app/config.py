from pathlib import Path

from pydantic import Field, SecretStr
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    origin: str = "http://127.0.0.1:8000"
    supabase_url: str = Field("", pattern=r"^(https://[a-z0-9-]+[.]supabase[.]co)?$")
    supabase_publishable_key: str = Field(
        "", pattern=r"^(sb_publishable_[A-Za-z0-9_-]+)?$"
    )
    live_model: str = "gemini-live-1"
    review_model: str = "gemini-3.5-flash-lite"
    minutes: int = Field(20, ge=1, le=30)
    gemini_api_key: SecretStr = SecretStr("")
    database: str = (
        "sqlite:///luma.db" if Path("luma.db").exists() else "sqlite:///folonia.db"
    )


settings = Settings(_env_file=".env")
