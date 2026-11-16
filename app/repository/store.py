import csv
from collections import defaultdict
from dataclasses import dataclass, field
from pathlib import Path

from app.core.config import settings
from app.db import vocab
from app.db.fuseki import FusekiClient
from app.db.queries import load_query

ROOT = Path(__file__).resolve().parents[2]
STAT_FIELDS = ("hp", "attack", "defense", "special_attack", "special_defense", "speed")

@dataclass(frozen=True)
class TypeInfo:
    code: str
    name_ko: str
    name_en: str

@dataclass(frozen=True)
class PokemonInfo:
    id: int
    identifier: str
    name_ko: str
    name_en: str
    types: tuple[str, ...] 
    stats: dict[str, int]
    base_stat_total: int
    is_legendary: bool
    is_mythical: bool
    family: str

@dataclass(frozen=True)
class AbilityInfo:
    id: int
    name_ko: str
    name_en: str
    immune_to: str | None  

@dataclass(frozen=True)
class MoveInfo:
    id: int
    name_ko: str
    name_en: str
    type: str
    power: int | None
    is_attack: bool

@dataclass(frozen=True)
class EvolutionInfo:
    from_id: int
    to_id: int
    trigger: str  
    min_level: int | None
    item: str | None  

@dataclass(frozen=True)
class GymSlot:
    position: int
    pokemon_id: int
    level: int


@dataclass(frozen=True)
class GymInfo:
    id: str
    name_ko: str
    specialty_type: str
    party: tuple[GymSlot, ...]  

@dataclass
class GameData:
    types: dict[str, TypeInfo] = field(default_factory=dict)
    efficacy: dict[tuple[str, str], float] = field(default_factory=dict)
    pokemon: dict[int, PokemonInfo] = field(default_factory=dict)
    abilities: dict[int, AbilityInfo] = field(default_factory=dict)
    moves: dict[int, MoveInfo] = field(default_factory=dict)
    pokemon_abilities: dict[int, list[tuple[int, bool]]] = field(default_factory=dict)  
    learnsets: dict[int, dict[int, int]] = field(default_factory=dict)  
    evolutions: list[EvolutionInfo] = field(default_factory=list)
    gyms: list[GymInfo] = field(default_factory=list)
    inferred_type_facts: set[tuple[int, str, str]] = field(default_factory=set)  # (pid, 관계, 타입) - 추론 그래프


    def factor(self, attack: str, defense: str) -> float:
        return self.efficacy.get((attack, defense), 1.0)

def _read_supplement(name: str) -> list[dict[str, str]]:
    """[임시 보조 데이터] ttl에 없는 순서·레벨 정보를 정제 CSV에서 읽는다.
    ttl에 해당 정보가 추가되면 이 함수와 호출부를 지운다."""
    path = ROOT / settings.supplement_dir / name
    with path.open(encoding="utf-8-sig", newline="") as f:
        return list(csv.DictReader(f))


async def load_game_data(fuseki: FusekiClient) -> GameData:
    data = GameData()

    for r in await fuseki.select(load_query("types")):
        code = vocab.TYPE_CODES[int(r["typeId"])]
        data.types[code] = TypeInfo(code, r["ko"], r["en"])

    for r in await fuseki.select(load_query("efficacy")):
        key = (vocab.TYPE_CODES[int(r["atk"])], vocab.TYPE_CODES[int(r["def"])])
        data.efficacy[key] = vocab.EFFICACY_FACTORS[r["rel"]]

    type_ids: dict[int, list[int]] = defaultdict(list)

    for r in await fuseki.select(load_query("pokemon_types")):
        type_ids[int(r["id"])].append(int(r["typeId"]))
        
    primary = {int(r["pokemon_id"]): int(r["type_1_id"]) for r in _read_supplement("pokemon.csv")}


    for r in await fuseki.select(load_query("pokemon")):
        pid = int(r["id"])
        ordered = sorted(type_ids[pid], key=lambda t: t != primary[pid])  
        data.pokemon[pid] = PokemonInfo(
            id=pid,
            identifier=r["identifier"],
            name_ko=r["ko"],
            name_en=r["en"],
            types=tuple(vocab.TYPE_CODES[t] for t in ordered),
            stats={k: int(r[k]) for k in STAT_FIELDS},
            base_stat_total=int(r["total"]),
            is_legendary=r["legendary"] == "true",
            is_mythical=r["mythical"] == "true",
            family=r["family"],
        )

        # 특성 (+ 면역 타입)
    for r in await fuseki.select(load_query("abilities")):
        aid = int(r["abilityId"])
        immune = r.get("immuneTypeId")
        data.abilities[aid] = AbilityInfo(
            aid, r["ko"], r["en"], vocab.TYPE_CODES[int(immune)] if immune else None
        )

    # 포켓몬 ↔ 특성 (슬롯 순서는 보조 CSV)
    ability_slot = {
        (int(r["pokemon_id"]), int(r["ability_id"])): int(r["slot"])
        for r in _read_supplement("pokemon_abilities.csv")
    }
    owned: dict[int, list[tuple[int, bool]]] = defaultdict(list)
    for r in await fuseki.select(load_query("pokemon_abilities")):
        owned[int(r["id"])].append((int(r["abilityId"]), r["hidden"] == "true"))
    for pid, items in owned.items():
        data.pokemon_abilities[pid] = sorted(items, key=lambda x: ability_slot[pid, x[0]])

    # 기술
    for r in await fuseki.select(load_query("moves")):
        mid = int(r["moveId"])
        data.moves[mid] = MoveInfo(
            mid, r["ko"], r["en"], vocab.TYPE_CODES[int(r["typeId"])],
            int(r["power"]) if "power" in r else None,
            r["attack"] == "true",
        )

    # 포켓몬 ↔ 기술 (습득 레벨은 보조 CSV, 여러 레벨이면 가장 낮은 값)
    levels = {
        (int(r["pokemon_id"]), int(r["move_id"])): min(int(x) for x in r["learn_levels"].split(";"))
        for r in _read_supplement("pokemon_moves.csv")
    }
    for r in await fuseki.select(load_query("pokemon_moves")):
        pid, mid = int(r["id"]), int(r["moveId"])
        data.learnsets.setdefault(pid, {})[mid] = levels[pid, mid]

    # 진화
    for r in await fuseki.select(load_query("evolutions")):
        data.evolutions.append(EvolutionInfo(
            int(r["fromId"]), int(r["toId"]), r["trigger"],
            int(r["minLevel"]) if "minLevel" in r else None,
            r.get("item"),
        ))

        # 관장 + 엔트리
    gym_meta: dict[str, tuple[str, str]] = {}
    gym_slots: dict[str, list[GymSlot]] = defaultdict(list)
    for r in await fuseki.select(load_query("gyms")):
        gid = vocab.gym_slug(r["gym"])
        gym_meta[gid] = (r["ko"], vocab.TYPE_CODES[int(r["specialtyTypeId"])])
        gym_slots[gid].append(GymSlot(int(r["slotNumber"]), int(r["pokemonId"]), int(r["level"])))
    for gid in vocab.GYM_ORDER:
        name_ko, specialty = gym_meta[gid]
        party = tuple(sorted(gym_slots[gid], key=lambda s: s.position))
        data.gyms.append(GymInfo(gid, name_ko, specialty, party))

        # 추론 사실 (urn:inferred가 비어 있으면 0건 → 근거는 original만 나감)
    for r in await fuseki.select(load_query("inferred_type_facts")):
        rel = r["rel"].removeprefix(vocab.PK)
        data.inferred_type_facts.add((int(r["id"]), rel, vocab.TYPE_CODES[int(r["typeId"])]))


    return data
