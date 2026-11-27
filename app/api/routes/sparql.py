from fastapi import APIRouter, Depends

from app.api.deps import get_fuseki
from app.db.fuseki import FusekiClient
from app.schemas.common import DataResponse
from app.schemas.sparql import SparqlRequest, SparqlResultData
from app.services.sparql import run_select

router = APIRouter(prefix="/api", tags=["sparql"])


@router.post("/sparql", response_model=DataResponse[SparqlResultData])
async def sparql(body: SparqlRequest, fuseki: FusekiClient = Depends(get_fuseki)):
    return DataResponse(data=await run_select(fuseki, body.query))