from app.schemas.common import CamelModel, TypeCode
from app.schemas.pokemon import PokemonSummary


class PartySlot(CamelModel):
    slot_id: str
    position: int
    pokemon: PokemonSummary


class Gym(CamelModel):
    id: str
    name_ko: str
    specialty_type: TypeCode
    party: list[PartySlot]


class GymsData(CamelModel):
    gyms: list[Gym]


class RandomTeamData(CamelModel):
    seed: int
    n: int
    legendary: bool
    party: list[PartySlot]
