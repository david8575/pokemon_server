from fastapi import APIRouter, Depends

from app.api.deps import get_data
from app.repository.store import GameData
from app.schemas.common import DataResponse
from app.schemas.recommend import RecommendationData, RecommendRequest
from app.services.recommend import recommend

router = APIRouter(prefix="/api", tags=["recommend"])


@router.post("/recommend", response_model=DataResponse[RecommendationData])
async def post_recommend(req: RecommendRequest, data: GameData = Depends(get_data)):
    return DataResponse(data=recommend(data, req))
