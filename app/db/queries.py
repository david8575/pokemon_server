from functools import lru_cache
from pathlib import Path
from string import Template

from app.core.config import settings
from app.db import vocab

QUERY_DIR = Path(__file__).resolve().parent.parent / "queries"

@lru_cache
def load_query(name: str) -> str:
    body = (QUERY_DIR / f"{name}.rq").read_text(encoding="utf-8")
    body = Template(body).substitute(
        ASSERTED = f"<{settings.asserted_graph}>",
        INFERRED = f"<{settings.inferred_graph}>",
        SCHEMA = f"<{settings.schema_graph}>",
    )

    return vocab.PREFIXES + body