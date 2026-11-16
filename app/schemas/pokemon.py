from app.schemas.common import CamelModel, TypeCode

class PokemonSummary(CamelModel):
    id: int
    name_ko: str
    name_en: str
    types: list[TypeCode]
    image_url: str | None

class PokemonListData(CamelModel):
    items: list[PokemonSummary]
    page: int
    page_size: int
    total: int

class Move(CamelModel):
    id: int
    name_ko: str
    type: TypeCode


class Stats(CamelModel):
    hp: int
    attack: int
    defense: int
    special_attack: int
    special_defense: int
    speed: int


class Ability(CamelModel):
    name_ko: str
    is_hidden: bool


class EvolutionEdge(CamelModel):
    from_pokemon_id: int
    to_pokemon_id: int
    condition_label: str


class Evolution(CamelModel):
    nodes: list[PokemonSummary]
    edges: list[EvolutionEdge]


class TypeEffect(CamelModel):
    attack_type: TypeCode
    multiplier: float


class LearnedMove(CamelModel):
    move: Move
    level: int
    stab_multiplier: float = 1.5


class PokemonDetailData(CamelModel):
    pokemon: PokemonSummary
    stats: Stats
    abilities: list[Ability]
    evolution: Evolution
    defensive_type_matchups: list[TypeEffect]
    stab_moves: list[LearnedMove]
