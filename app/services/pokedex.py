import math

from app.core.config import settings
from app.core.errors import NotFoundError
from app.db import vocab
from app.repository.store import EvolutionInfo, GameData, PokemonInfo
from app.schemas.common import TYPE_ORDER
from app.schemas.pokemon import Ability, Evolution, EvolutionEdge, LearnedMove, Move, PokemonDetailData, PokemonListData, PokemonSummary, Stats, TypeEffect



def to_summary(p: PokemonInfo) -> PokemonSummary:
    return PokemonSummary(
        id=p.id,
        name_ko=p.name_ko,
        name_en=p.name_en,
        types=list(p.types),
        image_url=f"{settings.image_base_url}/{p.id}.png",
    )


def _normalize(text: str) -> str:
    return "".join(text.split()).lower()


def search_pokemon(data: GameData, q: str, type_: str | None, page: int, page_size: int) -> PokemonListData:
    keyword = _normalize(q)
    matched = [
        p for p in sorted(data.pokemon.values(), key=lambda p: p.id)
        if (keyword in _normalize(p.name_ko) or keyword in _normalize(p.name_en))
        and (type_ is None or type_ in p.types)
    ]
    start = (page - 1) * page_size
    return PokemonListData(
        items=[to_summary(p) for p in matched[start:start + page_size]],
        page=page,
        page_size=page_size,
        total=len(matched),
    )

def condition_label(e: EvolutionInfo) -> str:
    if e.trigger == "level-up":
        return f"레벨 {e.min_level}" if e.min_level else "레벨업"
    if e.trigger == "use-item":
        return f"{vocab.ITEM_NAMES_KO.get(e.item, e.item)} 사용"
    if e.trigger == "trade":
        return "통신교환"
    return e.trigger


def get_pokemon_detail(data: GameData, pokemon_id: int) -> PokemonDetailData:
    p = data.pokemon.get(pokemon_id)
    if p is None:
        raise NotFoundError("해당 데이터셋에서 포켓몬을 찾지 못했습니다.")

    # 진화: 같은 계열 전체를 노드로, 계열 안의 진화 단계를 간선으로 (분기 진화 지원)
    family = sorted((m for m in data.pokemon.values() if m.family == p.family), key=lambda m: m.id)
    family_ids = {m.id for m in family}
    edges = [
        EvolutionEdge(from_pokemon_id=e.from_id, to_pokemon_id=e.to_id, condition_label=condition_label(e))
        for e in sorted(data.evolutions, key=lambda e: (e.from_id, e.to_id))
        if e.to_id in family_ids
    ]

    # 자속 기술: 자기 타입과 같은 공격 기술 (온톨로지의 hasSTABMove가 오면 여기서 교체)
    stab = sorted(
        (
            (data.moves[mid], level)
            for mid, level in data.learnsets.get(p.id, {}).items()
            if data.moves[mid].is_attack and data.moves[mid].type in p.types
        ),
        key=lambda x: (x[1], x[0].id),
    )

    return PokemonDetailData(
        pokemon=to_summary(p),
        stats=Stats(**p.stats),
        abilities=[
            Ability(name_ko=data.abilities[aid].name_ko, is_hidden=hidden)
            for aid, hidden in data.pokemon_abilities.get(p.id, [])
        ],
        evolution=Evolution(nodes=[to_summary(m) for m in family], edges=edges),
        defensive_type_matchups=[
            TypeEffect(attack_type=t, multiplier=math.prod(data.factor(t, d) for d in p.types))
            for t in TYPE_ORDER
        ],
        stab_moves=[
            LearnedMove(move=Move(id=m.id, name_ko=m.name_ko, type=m.type), level=level)
            for m, level in stab
        ],
    )
