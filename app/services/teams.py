import random
import secrets

from app.repository.store import GameData
from app.schemas.team import Gym, GymsData, PartySlot, RandomTeamData
from app.services.pokedex import to_summary

SEED_MAX = 4_294_967_295  # 2^32 - 1 (명세 범위)


def list_gyms(data: GameData) -> GymsData:
    return GymsData(gyms=[
        Gym(
            id=g.id,
            name_ko=g.name_ko,
            specialty_type=g.specialty_type,
            party=[
                PartySlot(
                    slot_id=f"{g.id}-{s.position}",
                    position=s.position,
                    pokemon=to_summary(data.pokemon[s.pokemon_id]),
                )
                for s in g.party
            ],
        )
        for g in data.gyms
    ])


def random_team(data: GameData, n: int, legendary: bool, seed: int | None) -> RandomTeamData:
    if seed is None:
        seed = secrets.randbelow(SEED_MAX + 1)

    # legendary=false → 전설(144·145·146·150)과 환상(151) 모두 제외 (명세 제안안, 팀 확정 대기)
    pool = [
        p for p in sorted(data.pokemon.values(), key=lambda p: p.id)
        if legendary or not (p.is_legendary or p.is_mythical)
    ]
    picked = random.Random(seed).sample(pool, n)

    party = [
        PartySlot(slot_id=f"random{seed}-{i}", position=i, pokemon=to_summary(p))
        for i, p in enumerate(picked, start=1)
    ]
    return RandomTeamData(seed=seed, n=n, legendary=legendary, party=party)
