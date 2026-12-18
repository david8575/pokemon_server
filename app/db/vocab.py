PK = "https://example.org/pokemon/"

PREFIXES = (
    f"PREFIX pk: <{PK}>\n"
    "PREFIX rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#>\n"
    "PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>\n"
    "PREFIX owl: <http://www.w3.org/2002/07/owl#>\n\n"
)

# 온톨로지 클래스 한국어 이름 (스키마에 rdfs:label이 없어서 서버가 붙임, 없으면 로컬 이름 그대로)
CLASS_NAMES_KO = {
    "Pokemon": "포켓몬", "Type": "타입", "Move": "기술", "AttackMove": "공격 기술",
    "Ability": "특성", "MoveLearning": "기술 습득", "EvolutionFamily": "진화 계열",
    "EvolutionStep": "진화 단계", "GymLeader": "체육관 관장", "PartySlot": "엔트리 슬롯",
}

# 추론으로 생기는 관계(속성)의 한국어 이름 (온톨로지 탐색기 표시용, 없으면 로컬 이름 그대로)
RELATION_NAMES_KO = {
    "learnsAttackMove": "공격 기술을 배움",
    "hasCoverageAgainst": "효과가 굉장한 타입",
    "hasTypeResistance": "저항하는 타입",
    "hasTypeWeakness": "약점 타입",
    "sameFamilyAs": "같은 진화 계열",
    "evolvesTo": "진화 후",
    "evolvesFrom": "진화 전",
    "immuneTo": "면역 타입",
    "mayBeImmuneTo": "특성으로 면역 가능",
    "canEventuallyEvolveTo": "여러 단계를 거쳐 진화",
}

TYPE_CODES = {
    1: "normal", 2: "fighting", 3: "flying", 4: "poison", 5: "ground", 6: "rock",
    7: "bug", 8: "ghost", 9: "steel", 10: "fire", 11: "water", 12: "grass",
    13: "electric", 14: "psychic", 15: "ice", 16: "dragon", 17: "dark", 18: "fairy",
}

EFFICACY_FACTORS = {
    PK + "superEffectiveAgainst": 2.0,
    PK + "notVeryEffectiveAgainst": 0.5,
    PK + "noEffectAgainst": 0.0,
}

ITEM_NAMES_KO = {
    "moon-stone": "달의돌",
    "fire-stone": "불꽃의돌",
    "thunder-stone": "천둥의돌",
    "water-stone": "물의돌",
    "leaf-stone": "리프의돌",
}

INFERRED_TYPE_RELATIONS = ("immuneTo", "hasTypeResistance", "hasTypeWeakness", "hasCoverageAgainst")

def gym_slug(iri: str) -> str:
    """pk:gym_brock → "brock" (IRI 규칙이 확정되면 여기를 수정)"""
    return iri.removeprefix(PK + "gym_")
