"""Export only public lesson instructions and schemas to the Edge Function."""

import json
from pathlib import Path

from app.schemas import Quiz, Report


def resources():
    return {
        "quizSchema": Quiz.model_json_schema(),
        "reportSchema": Report.model_json_schema(),
        "prompts": {
            p.stem: p.read_text() for p in sorted(Path("app/prompts").glob("*.txt"))
        },
    }


if __name__ == "__main__":
    Path("supabase/functions/folonia/resources.json").write_text(
        json.dumps(resources(), ensure_ascii=False, indent=2) + "\n"
    )
