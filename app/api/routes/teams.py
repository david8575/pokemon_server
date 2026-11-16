from fastapi import APIRouter, Depends, Query

from app.api.deps import get_data
from app.repository.store import GameData
from app.schemas.common import DataResponse
from app.schemas.team import GymsData, RandomTeamData
from app.services.teams import SEED_MAX, list_gyms, random_team

router = APIRouter(prefix="/api", tags=["teams"])


@router.get("/gyms", response_model=DataResponse[GymsData])
async def get_gyms(data: GameData = Depends(get_data)):
    return DataResponse(data=list_gyms(data))


@router.get("/random-team", response_model=DataResponse[RandomTeamData])
async def get_random_team(n: int = Query(3, ge=1, le=6),
                          legendary: bool = Query(False),
                          seed: int | None = Query(None, ge=0, le=SEED_MAX),
                          data: GameData = Depends(get_data)):
    return DataResponse(data=random_team(data, n, legendary, seed))
