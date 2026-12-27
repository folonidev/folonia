import json
from pathlib import Path

import pytest

from scripts.cloud_resources import resources
from scripts.pages import build, preview


def test_public_files(tmp_path):
    out = tmp_path / "site"
    for secret in ("sb_secret_abc", "eyJhbGci", ""):
        with pytest.raises(ValueError):
            build(out, "https://test.supabase.co", secret)
    build(out, "https://test.supabase.co", "sb_publishable_demo")
    html = (out / "index.html").read_text()
    assert 'content="pages"' in html and "./static/app.js" in html
    assert not (out / ".env").exists()
    assert not list(out.rglob("*.db"))
    assert "GEMINI_API_KEY" not in html
    assert (out / "static/vendor/auth.js").is_file()
    assert (
        json.loads(Path("supabase/functions/folonia/resources.json").read_text())
        == resources()
    )


def test_preview_without_supabase(tmp_path):
    out = tmp_path / "preview"
    preview(out)
    html = (out / "index.html").read_text()
    assert "PRÉVIA INTERATIVA" in html
    assert "supabase-key" not in html
    assert "keyForm" not in html
    assert html.count("data-voice=") == 4
    assert len(list(out.rglob("*.mp3"))) == 4
    assert not (out / "static/cloud.js").exists()


def test_public_artifact_guard(tmp_path):
    from scripts.check_secrets import unsafe

    file = tmp_path / "app.js"
    file.write_text("sb_publishable_demo")
    assert not unsafe(file)
    for prefix in ["sb_secret_", "AIza", "SESSION_KEY="]:
        file.write_text(prefix + "x" * 40)
        assert unsafe(file)
    assert unsafe(tmp_path / ".env")
