from fastapi import APIRouter, Depends, Query

from app.api.deps import get_data
from app.repository.store import GameData
from app.schemas.common import DataResponse, TypeCode
from app.schemas.matchup import MatchupData
from app.services.matchup import calc_matchup, parse_defense_types

router = APIRouter(prefix="/api", tags=["matchup"])

@router.get("/matchup", response_model=DataResponse[MatchupData])
async def get_matchup(
    atk: TypeCode,
    def_: str = Query(..., alias="def"),
    data: GameData = Depends(get_data),
):
    return DataResponse(data=calc_matchup(data, atk, parse_defense_types(def_)))
