import math
from dataclasses import dataclass

from app.core.config import settings
from app.core.errors import InvalidInputError, NotFoundError
from app.repository.store import GameData, MoveInfo, PokemonInfo
from app.schemas.pokemon import Move
from app.schemas.recommend import AbilityWarning, BattleCalculation, OpponentInput, PerOpponent, RankedCandidate, Reason, RecommendationData, RecommendRequest
from app.services.pokedex import to_summary


# ---------- 계산 단위 ----------
@dataclass
class Calc:
    """후보 c 와 상대 슬롯 o 한 쌍의 계산 결과"""

    slot_id: str
    attack: float
    defense: float
    stab: float
    best_move: MoveInfo | None
    score: float
    warnings: list[AbilityWarning]
    reasons: list[Reason]


def log_term(x: float) -> float:
    return math.log2(x) if x > 0 else -3.0


def effectiveness(data: GameData, attack_type: str, target: PokemonInfo) -> float:
    return math.prod(data.factor(attack_type, t) for t in target.types)


def topic(name: str) -> str:
    """한국어 주격 조사: 받침 있으면 '은', 없으면 '는' (레어코일은 / 피카츄는)"""
    last = name[-1]
    has_batchim = "가" <= last <= "힣" and (ord(last) - 0xAC00) % 28 != 0
    return f"{name}{'은' if has_batchim else '는'}"


def immunity_abilities(data: GameData, target: PokemonInfo) -> dict[str, tuple[str, str]]:
    """상대가 특성으로 무효화할 수 있는 타입 → (특성 이름, possible/confirmed)"""
    owned = data.pokemon_abilities.get(target.id, [])
    if settings.recommend_ability_scope == "regular":
        owned = [(aid, hidden) for aid, hidden in owned if not hidden]
    ability_ids = [aid for aid, _ in owned]

    result: dict[str, tuple[str, str]] = {}
    for aid in ability_ids:
        immune = data.abilities[aid].immune_to
        if immune is None:
            continue
        confirmed = all(data.abilities[a].immune_to == immune for a in ability_ids)
        result[immune] = (data.abilities[aid].name_ko, "confirmed" if confirmed else "possible")
    return result


def required_levels(data: GameData) -> dict[int, int]:
    """포켓몬마다 얻는 데 필요한 최소 레벨: 진화 경로의 레벨 조건 중 가장 큰 값 (아이템·통신교환은 조건 없음)"""
    prev = {e.to_id: e for e in data.evolutions}  # 진화 후 → 진화 전 (1세대는 진화 전이 항상 하나)

    def walk(pid: int) -> int:
        level = 1
        while pid in prev:
            e = prev[pid]
            level = max(level, e.min_level or 1)
            pid = e.from_id
        return level

    return {pid: walk(pid) for pid in data.pokemon}


def calculate(data: GameData, cand: PokemonInfo, slot: OpponentInput, level_cap: int | None = None) -> Calc:
    opp = data.pokemon[slot.pokemon_id]
    blocked = immunity_abilities(data, opp)
    learnset = data.learnsets.get(cand.id, {})  # {기술 id: 습득 레벨}
    attack_moves = [
        data.moves[mid] for mid in sorted(learnset)
        if data.moves[mid].is_attack and (level_cap is None or learnset[mid] <= level_cap)
    ]

    # 공격 배율 A: 막힌 타입 제외, 동점이면 기술 id가 작은 것
    best_move, attack, stab = None, 0.0, 1.0
    for m in attack_moves:
        if m.type in blocked:
            continue
        m_stab = 1.5 if m.type in cand.types else 1.0
        value = effectiveness(data, m.type, opp) * m_stab
        if best_move is None or value > attack:
            best_move, attack, stab = m, value, m_stab

    # 받는 배율 D: 상대 타입 기술 기준, 특성 제외
    defense = max(effectiveness(data, t, cand) for t in opp.types)
    score = log_term(attack) - log_term(defense)

    # 경고: 실제로 제외된 기술이 있을 때만
    warnings = []
    learned_types = {m.type for m in attack_moves}
    for type_code, (ability_ko, certainty) in blocked.items():
        if type_code not in learned_types:
            continue
        type_ko = data.types[type_code].name_ko
        message = (
            f"{ability_ko} 가능성을 고려하여 이 슬롯에서는 {type_ko} 기술을 제외합니다."
            if certainty == "possible"
            else f"{topic(opp.name_ko)} {ability_ko} 특성으로 {type_ko} 기술이 통하지 않아 제외합니다."
        )
        warnings.append(AbilityWarning(ability_name_ko=ability_ko, certainty=certainty, message=message))

    # 상대 특성에 막히지 않은, 이 슬롯에서 실제로 쓸 수 있는 공격 기술 타입
    usable_types = {m.type for m in attack_moves if m.type not in blocked}

    return Calc(slot.slot_id, attack, defense, stab, best_move, score, warnings,
                build_reasons(data, cand, opp, best_move, stab, usable_types))


def build_reasons(data: GameData, cand: PokemonInfo, opp: PokemonInfo,
                  best_move: MoveInfo | None, stab: float, usable_types: set[str]) -> list[Reason]:
    """근거 목록. 원본 사실은 original, 추론 그래프에 있는 사실만 inferred."""
    type_names = "/".join(data.types[t].name_ko for t in cand.types)
    reasons = [Reason(source_kind="original", label=f"{topic(cand.name_ko)} {type_names} 타입")]

    if best_move:
        move_type_ko = data.types[best_move.type].name_ko
        suffix = " (자속 1.5배)" if stab > 1 else ""
        reasons.append(Reason(source_kind="original",
                              label=f"{topic(cand.name_ko)} {best_move.name_ko}({move_type_ko}) 기술을 배움{suffix}"))
    else:
        reasons.append(Reason(source_kind="original",
                              label=f"{topic(cand.name_ko)} 이 상대에게 쓸 수 있는 공격 기술이 없음"))

    # 추론 사실: urn:inferred에 있는 것만 표시
    labels = {
        "immuneTo": "{c} {t} 공격에 면역",
        "hasTypeResistance": "{c} {t} 공격에 강함",
        "hasCoverageAgainst": "{c} {t} 타입을 2배로 공격할 수 있음",
    }
    for rel, template in labels.items():
        for t in opp.types:
            if (cand.id, rel, t) not in data.inferred_type_facts:
                continue
            # coverage는 상대 특성에 막힌 기술 때문에 생긴 사실이면 표시하지 않음
            if rel == "hasCoverageAgainst" and not any(data.factor(u, t) == 2 for u in usable_types):
                continue
            reasons.append(Reason(source_kind="inferred",
                                  label=template.format(c=topic(cand.name_ko), t=data.types[t].name_ko)))
    return reasons


# ---------- 응답 변환 ----------
def to_battle(c: Calc) -> BattleCalculation:
    move = c.best_move
    return BattleCalculation(
        slot_id=c.slot_id,
        attack_multiplier=c.attack,
        defense_multiplier=c.defense,
        stab_multiplier=c.stab,
        best_move=Move(id=move.id, name_ko=move.name_ko, type=move.type) if move else None,
        score=round(c.score, 6),
        warnings=c.warnings,
        reasons=c.reasons,
    )


# ---------- 순위 ----------
def rank(data: GameData, scores: dict[int, float]) -> list[int]:
    """같은 진화 계열 1마리만 남기고 점수↓ → 종족값 합↓ → id↑ 로 정렬"""
    def order(pid: int):
        return (-round(scores[pid], 9), -data.pokemon[pid].base_stat_total, pid)

    families: dict[str, list[int]] = {}
    for pid in scores:
        families.setdefault(data.pokemon[pid].family, []).append(pid)

    if settings.recommend_family_rule == "stats":
        pick = lambda members: min(members, key=lambda p: (-data.pokemon[p].base_stat_total, p))
    else:
        pick = lambda members: min(members, key=order)

    return sorted((pick(m) for m in families.values()), key=order)


def validate(data: GameData, req: RecommendRequest) -> None:
    slot_ids = [o.slot_id for o in req.opponents]
    if len(set(slot_ids)) != len(slot_ids):
        raise InvalidInputError("slotId는 요청 안에서 중복될 수 없습니다.", field="opponents.slotId")
    if [o.position for o in req.opponents] != list(range(1, len(req.opponents) + 1)):
        raise InvalidInputError("position은 배열 순서대로 1부터 이어져야 합니다.", field="opponents.position")
    for o in req.opponents:
        if o.pokemon_id not in data.pokemon:
            raise NotFoundError("해당 데이터셋에서 포켓몬을 찾지 못했습니다.", field="opponents.pokemonId")


def recommend(data: GameData, req: RecommendRequest) -> RecommendationData:
    validate(data, req)

    cap = req.level_cap
    levels = required_levels(data) if cap else {}
    candidates = [
        p for p in data.pokemon.values()
        if (settings.recommend_include_legendary or not (p.is_legendary or p.is_mythical))
        and (cap is None or levels[p.id] <= cap)
    ]
    # 모든 (후보, 슬롯) 조합을 한 번씩만 계산
    calcs = {(c.id, o.slot_id): calculate(data, c, o, cap) for c in candidates for o in req.opponents}

    def candidate(pid: int, slots: list[OpponentInput], score: float) -> RankedCandidate:
        return RankedCandidate(
            pokemon=to_summary(data.pokemon[pid]),
            score=round(score, 6),
            matchups=[to_battle(calcs[pid, o.slot_id]) for o in slots],
        )

    # 엔트리 전체: 슬롯 점수 평균
    overall = {c.id: sum(calcs[c.id, o.slot_id].score for o in req.opponents) / len(req.opponents)
               for c in candidates}
    overall_top3 = [candidate(pid, req.opponents, overall[pid]) for pid in rank(data, overall)[:3]]

    # 상대별
    per_opponent = []
    for o in req.opponents:
        scores = {c.id: calcs[c.id, o.slot_id].score for c in candidates}
        top3 = [candidate(pid, [o], scores[pid]) for pid in rank(data, scores)[:3]]
        per_opponent.append(PerOpponent(slot_id=o.slot_id, top3=top3))

    return RecommendationData(overall_top3=overall_top3, per_opponent=per_opponent)
