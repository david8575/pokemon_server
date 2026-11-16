import math

from app.core.errors import InvalidInputError
from app.repository.store import GameData
from app.schemas.common import TYPE_ORDER
from app.schemas.matchup import MatchupData

def parse_defense_types(raw: str) -> list[str]:
    parts = [t.strip() for t in raw.split(",") if t.strip()]
    if not 1 <= len(parts) <= 2 or len(set(parts)) != len(parts) or any(t not in TYPE_ORDER for t in parts):
        raise InvalidInputError("방어 타입은 중복 없는 1~2개 타입 코드여야 합니다.", field="def")
    return parts

def calc_matchup(data: GameData, attack: str, defenses: list[str]) -> MatchupData:
    factors = [data.factor(attack, d) for d in defenses]
    return MatchupData(
        attack_type=attack,
        defense_types=defenses,
        factors=factors,
        multiplier=math.prod(factors),
    )