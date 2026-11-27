from typing import Literal

from pydantic import Field

from app.schemas.common import CamelModel
from app.schemas.pokemon import Move, PokemonSummary


# ---------- 요청 ----------
class OpponentInput(CamelModel):
    slot_id: str = Field(pattern=r"^[A-Za-z0-9_-]{1,64}$")
    position: int = Field(ge=1, le=6)
    pokemon_id: int = Field(ge=1, le=151)


class RecommendRequest(CamelModel):
    opponents: list[OpponentInput] = Field(min_length=1, max_length=6)
    level_cap: int | None = Field(default=None, ge=1, le=100)


# ---------- 응답 ----------
class Reason(CamelModel):
    source_kind: Literal["original", "inferred"]
    label: str


class AbilityWarning(CamelModel):
    ability_name_ko: str
    certainty: Literal["possible", "confirmed"]
    message: str


class BattleCalculation(CamelModel):
    slot_id: str
    attack_multiplier: float
    defense_multiplier: float
    stab_multiplier: float
    best_move: Move | None
    score: float
    warnings: list[AbilityWarning]
    reasons: list[Reason]


class RankedCandidate(CamelModel):
    pokemon: PokemonSummary
    score: float
    matchups: list[BattleCalculation]


class PerOpponent(CamelModel):
    slot_id: str
    top3: list[RankedCandidate]


class RecommendationData(CamelModel):
    overall_top3: list[RankedCandidate]
    per_opponent: list[PerOpponent]
