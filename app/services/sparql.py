import httpx
from pyparsing import ParseResults
from rdflib.plugins.sparql.parser import parseQuery
from rdflib.plugins.sparql.parserutils import CompValue

from app.core.config import settings
from app.core.errors import InvalidInputError
from app.db.fuseki import FusekiClient
from app.db.vocab import PREFIXES
from app.schemas.sparql import SparqlResultData


def _pattern_names(node):
    if isinstance(node, CompValue):
        yield node.name
        for v in node.values():
            yield from _pattern_names(v)
    elif isinstance(node, (list, ParseResults)):
        for v in node:
            yield from _pattern_names(v)


def validate_select(query: str) -> str:
    full = PREFIXES + query
    try:
        parsed = parseQuery(full)
    except Exception: 
        raise InvalidInputError("SELECT 질의만 실행할 수 있습니다. 문법이 맞는지도 확인하세요.", field="query")

    if parsed[1].name != "SelectQuery":
        raise InvalidInputError("SELECT 질의만 실행할 수 있습니다.", field="query")
    if "ServiceGraphPattern" in set(_pattern_names(parsed)):
        raise InvalidInputError("SERVICE(외부 질의)는 사용할 수 없습니다.", field="query")
    return full


async def run_select(fuseki: FusekiClient, query: str) -> SparqlResultData:
    full = validate_select(query)
    try:
        result = await fuseki.query(full)
    except httpx.TimeoutException:
        raise InvalidInputError(
            f"질의가 {settings.fuseki_timeout:g}초 안에 끝나지 않았습니다. LIMIT을 줄여보세요.", field="query")
    except httpx.HTTPStatusError as e:
        if e.response.status_code == 400:   
            raise InvalidInputError(f"질의 실행 오류: {e.response.text[:300]}", field="query")
        raise                               

    names = result["head"]["vars"]
    bindings = result["results"]["bindings"]
    limit = settings.sparql_max_rows
    rows = [{v: b[v]["value"] if v in b else None for v in names} for b in bindings[:limit]]
    return SparqlResultData(vars=names, rows=rows, truncated=len(bindings) > limit)