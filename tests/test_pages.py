import json
from pathlib import Path

import pytest

from scripts.cloud_resources import resources
from scripts.pages import build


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
