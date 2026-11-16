import httpx

BASE = "http://localhost:8001"
EXPECTED = {
    "brock": ["거북왕", "이상해꽃", "샤미드"],
    "misty": ["아라리", "덩쿠리", "파라섹트"],
    "lt-surge": ["딱구리", "코뿌리", "고지"],
    "erika": ["골뱃", "도나리", "망나뇽"],
    "koga": ["레어코일", "팬텀", "딱구리"],
    "sabrina": ["레어코일", "스라크", "버터플"],
    "blaine": ["암스타", "투구푸스", "갸라도스"],
    "giovanni": ["갸라도스", "거북왕", "샤미드"],
}

ok = 0
for gym in httpx.get(f"{BASE}/api/gyms").json()["data"]["gyms"]:
    body = {"opponents": [
        {"slotId": s["slotId"], "position": s["position"], "pokemonId": s["pokemon"]["id"]}
        for s in gym["party"]
    ]}
    top = httpx.post(f"{BASE}/api/recommend", json=body).json()["data"]["overallTop3"]
    got = [(c["pokemon"]["nameKo"], round(c["score"], 2)) for c in top]
    match = [name for name, _ in got] == EXPECTED[gym["id"]]
    ok += match
    print("OK" if match else "NG", gym["nameKo"], got)
print(f"{ok}/8")
