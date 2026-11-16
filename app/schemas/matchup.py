from app.schemas.common import CamelModel, TypeCode

class MatchupData(CamelModel):
    attack_type: TypeCode
    defense_types: list[TypeCode]
    factors: list[float]
    multiplier: float
