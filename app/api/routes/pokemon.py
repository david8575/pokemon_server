from fastapi import APIRouter, Depends, Query, Path

from app.api.deps import get_data
from app.repository.store import GameData
from app.schemas.common import DataResponse, TypeCode
from app.schemas.pokemon import PokemonDetailData, PokemonListData
from app.services.pokedex import get_pokemon_detail, search_pokemon

router = APIRouter(prefix="/api", tags=["pokemon"])

@router.get("/pokemon", response_model=DataResponse[PokemonListData])
async def list_pokemon(q: str = Query("", max_length=100),
                       type_: TypeCode | None = Query(None, alias="type"),
                       page: int = Query(1, ge=1),
                       page_size: int = Query(24, ge=1, le=100, alias="pageSize"),
                       data: GameData = Depends(get_data)):
    return DataResponse(data=search_pokemon(data, q, type_, page, page_size))

@router.get("/pokemon/{id}", response_model=DataResponse[PokemonDetailData])
async def get_pokemon(
    pokemon_id: int = Path(alias="id", ge=1, le=151),
    data: GameData = Depends(get_data),
):
    return DataResponse(data=get_pokemon_detail(data, pokemon_id))
