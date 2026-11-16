from typing import Generic, TypeVar, Literal, get_args
from pydantic import BaseModel, ConfigDict
from pydantic.alias_generators import to_camel

class CamelModel(BaseModel):
    model_config =ConfigDict(alias_generator=to_camel, populate_by_name=True, extra="forbid")

T = TypeVar("T")

class DataResponse(BaseModel, Generic[T]):
    data: T

TypeCode = Literal[
    "normal", "fire", "water", "electric", "grass", "ice", "fighting", "poison", "ground",
    "flying", "psychic", "bug", "rock", "ghost", "dragon", "dark", "steel", "fairy",
]
TYPE_ORDER: tuple[str, ...] = get_args(TypeCode)