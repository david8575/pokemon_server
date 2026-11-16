import httpx
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel

from app.api.deps import get_fuseki
from app.db.fuseki import FusekiClient

router = APIRouter(prefix="/sparql", tags=["sparql (dev)"])


class SparqlRequest(BaseModel):
    query: str


@router.post("/query")
async def run_query(body: SparqlRequest, fuseki: FusekiClient = Depends(get_fuseki)):
    try:
        return await fuseki.query(body.query)
    except httpx.HTTPStatusError as e:
        raise HTTPException(status_code=400, detail=e.response.text)
