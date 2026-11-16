"""실제 서버 응답이 프론트와 합의한 openapi.json 스키마를 지키는지 검사"""
import json
import time
from pathlib import Path

import httpx
from jsonschema import Draft202012Validator

BASE = "http://localhost:8001"
SPEC = json.loads((Path(__file__).resolve().parent.parent / "docs/openapi.json").read_text(encoding="utf-8"))


def validator(schema_name: str) -> Draft202012Validator:
    # components를 같은 문서에 넣어야 "#/components/schemas/..." 참조가 풀린다
    return Draft202012Validator({"$ref": f"#/components/schemas/{schema_name}", "components": SPEC["components"]})


def koga_body() -> dict:
    ids = [109, 89, 109, 110]
    return {"opponents": [{"slotId": f"koga-{i}", "position": i, "pokemonId": p} for i, p in enumerate(ids, 1)]}


# (설명, 메서드, 경로, 쿼리, body, 기대 상태, 스키마)
CASES = [
    ("관장 목록", "GET", "/api/gyms", None, None, 200, "GymsResponse"),
    ("랜덤 seed=42", "GET", "/api/random-team", {"n": 3, "seed": 42}, None, 200, "RandomTeamResponse"),
    ("랜덤 seed 생략", "GET", "/api/random-team", {"n": 6, "legendary": "true"}, None, 200, "RandomTeamResponse"),
    ("랜덤 n=7", "GET", "/api/random-team", {"n": 7}, None, 422, "ErrorResponse"),
    ("추천 독수전", "POST", "/api/recommend", None, koga_body(), 200, "RecommendResponse"),
    ("추천 1마리", "POST", "/api/recommend", None, {"opponents": [{"slotId": "a", "position": 1, "pokemonId": 63}]}, 200, "RecommendResponse"),
    ("추천 빈 목록", "POST", "/api/recommend", None, {"opponents": []}, 422, "ErrorResponse"),
    ("추천 모르는 필드", "POST", "/api/recommend", None, {**koga_body(), "x": 1}, 422, "ErrorResponse"),
    ("상성 바위→불꽃/비행", "GET", "/api/matchup", {"atk": "rock", "def": "fire,flying"}, None, 200, "MatchupResponse"),
    ("상성 단일 타입", "GET", "/api/matchup", {"atk": "ghost", "def": "normal"}, None, 200, "MatchupResponse"),
    ("상성 잘못된 타입", "GET", "/api/matchup", {"atk": "foo", "def": "fire"}, None, 422, "ErrorResponse"),
    ("도감 검색", "GET", "/api/pokemon", {"q": "Magneton"}, None, 200, "PokemonListResponse"),
    ("도감 빈 결과", "GET", "/api/pokemon", {"q": "없는포켓몬"}, None, 200, "PokemonListResponse"),
    ("도감 pageSize=101", "GET", "/api/pokemon", {"pageSize": 101}, None, 422, "ErrorResponse"),
    ("상세 0번", "GET", "/api/pokemon/0", None, None, 422, "ErrorResponse"),
] + [(f"상세 {i}번", "GET", f"/api/pokemon/{i}", None, None, 200, "PokemonDetailResponse") for i in range(1, 152)]


def main() -> None:
    failures = []
    with httpx.Client(base_url=BASE, timeout=10) as client:
        for name, method, path, params, body, status, schema in CASES:
            r = client.request(method, path, params=params, json=body)
            errors = [] if r.status_code == status else [f"상태 {r.status_code} (기대 {status})"]
            errors += [f"{'/'.join(map(str, e.absolute_path)) or '(root)'}: {e.message}"
                       for e in validator(schema).iter_errors(r.json())]
            if errors:
                failures.append((name, errors[:3]))

        # 성능: 추천 100회 (G2 성공 지표: 95%가 1초 이내)
        times = []
        for _ in range(100):
            start = time.perf_counter()
            client.post("/api/recommend", json=koga_body())
            times.append(time.perf_counter() - start)
        p95 = sorted(times)[94]

    for name, errors in failures:
        print("FAIL", name, errors)
    print(f"계약 검사: {len(CASES) - len(failures)}/{len(CASES)} 통과")
    print(f"추천 응답 p95: {p95 * 1000:.1f} ms (목표 1000 ms 이내)")


if __name__ == "__main__":
    main()
