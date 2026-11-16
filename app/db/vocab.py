PK = "https://example.org/pokemon/"

PREFIXES = (
    f"PREFIX pk: <{PK}>\n"
    "PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>\n\n"
)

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

GYM_ORDER = ("brock", "misty", "lt-surge", "erika", "koga", "sabrina", "blaine", "giovanni")

INFERRED_TYPE_RELATIONS = ("immuneTo", "hasTypeResistance", "hasTypeWeakness", "hasCoverageAgainst")

def gym_slug(iri: str) -> str:
    """pk:gym_brock → "brock" (IRI 규칙이 확정되면 여기를 수정)"""
    return iri.removeprefix(PK + "gym_")
