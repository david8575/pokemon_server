from pydantic import Field
from app.schemas.common import CamelModel

class SparqlRequest(CamelModel):
    query: str = Field(min_length=1, max_length=5000)

class SparqlResultData(CamelModel):
    vars: list[str]
    rows: list[dict[str, str | None]]
    truncated: bool