from fastapi import APIRouter, Depends

from app.api.deps import get_fuseki
from app.db.fuseki import FusekiClient

router = APIRouter(tags=["health"])


@router.get("/health")
async def health(fuseki: FusekiClient = Depends(get_fuseki)):
    return {"api": "ok", "fuseki": "ok" if await fuseki.ping() else "down"}
