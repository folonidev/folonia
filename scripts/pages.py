"""Build a static Pages artifact from an explicit list of public files."""

import os
import re
import shutil
from pathlib import Path
from tempfile import TemporaryDirectory

from jinja2 import Environment, FileSystemLoader, select_autoescape

FILES = (
    "192.png",
    "512.png",
    "app.js",
    "backup.js",
    "cloud.js",
    "folonia.svg",
    "manifest.webmanifest",
    "pcm.js",
    "style.css",
    "studio.css",
    "motion.js",
    "theme.js",
    "voice.js",
    "vendor/auth.js",
    "vendor/auth.LICENSE",
    "vendor/tslib.LICENSE",
    "voices/Kore.mp3",
    "voices/Aoede.mp3",
    "voices/Puck.mp3",
    "voices/Charon.mp3",
)


def preview(out: Path) -> None:
    template = Environment(
        loader=FileSystemLoader("templates"), autoescape=select_autoescape()
    ).get_template("preview.html")
    files = [
        name
        for name in FILES
        if name.startswith("voices/")
        or name in ("folonia.svg", "style.css", "theme.js")
    ]
    out.mkdir()
    for name in files:
        target = out / "static" / name
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(Path("static") / name, target)
    voices = [Path(name).stem for name in files if name.endswith(".mp3")]
    (out / "index.html").write_text(template.render(voices=voices))
    (out / ".nojekyll").touch()


def build(out: Path, url: str, key: str) -> None:
    if not re.fullmatch(r"https://[a-z0-9-]+\.supabase\.co", url) or not re.fullmatch(
        r"sb_publishable_[A-Za-z0-9_-]+", key
    ):
        raise ValueError(
            "Set SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY (sb_publishable_...)"
        )
    if out.exists():
        raise FileExistsError("Use a new directory for the public artifact.")
    template = Environment(
        loader=FileSystemLoader("templates"), autoescape=select_autoescape()
    ).get_template("index.html")
    with TemporaryDirectory(dir=out.parent) as tmp:
        root = Path(tmp)
        for name in FILES:
            dest = root / "static" / name
            dest.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(Path("static") / name, dest)
        (root / "index.html").write_text(
            template.render(cloud_url=url, public_key=key, deployment="pages")
        )
        (root / ".nojekyll").touch()
        shutil.copyfile("static/sw.js", root / "sw.js")
        root.rename(out)


if __name__ == "__main__":
    url = os.environ.get("SUPABASE_URL", "")
    key = os.environ.get("SUPABASE_PUBLISHABLE_KEY", "")
    if not url and not key:
        preview(Path("dist"))
    else:
        build(Path("dist"), url, key)
