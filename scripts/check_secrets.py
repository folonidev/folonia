"""Check tracked files or a built site for common credentials without logging values."""

import re
import subprocess
import sys
from pathlib import Path

PATTERN = re.compile(
    rb"AIza[\w-]{33,}|sb_secret_[\w-]{18,}|gh[pousr]_[\w]{30,}|github_pat_[\w]{40,}"
    rb"|-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----|GOCSPX-[\w-]{15,}"
    rb"|eyJ[\w-]+\.eyJ[\w-]+\.[\w-]{16,}|postgres(?:ql)?://[^/\s]+:[^/\s]+@"
    rb"|(?:SESSION_KEY|SUPABASE_SERVICE_ROLE_KEY|GEMINI_API_KEY)\s*=\s*['\"]?[\w+./=-]{24,}"
)


def unsafe(path: Path) -> bool:
    return (
        path.is_symlink()
        or (path.name.startswith(".env") and path.name != ".env.example")
        or path.suffix in {".db", ".key", ".pem", ".sqlite", ".sqlite3"}
        or path.name == "folonia.json"
        or bool(PATTERN.search(path.read_bytes()))
    )


if __name__ == "__main__":
    if len(sys.argv) > 1:
        root = Path(sys.argv[1])
        if not root.is_dir():
            raise SystemExit("Missing build")
        paths = [p for p in root.rglob("*") if not p.is_dir()]
    else:
        files = subprocess.check_output(["git", "ls-files", "-z"])
        paths = [Path(p.decode()) for p in files.split(b"\0") if p]
    if any(unsafe(path) for path in paths):
        raise SystemExit("Potential secret or private file detected. Review locally.")
