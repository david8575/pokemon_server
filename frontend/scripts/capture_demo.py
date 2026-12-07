import json, urllib.request, concurrent.futures, pathlib, datetime, subprocess
root=pathlib.Path(__file__).resolve().parents[1]
base="http://127.0.0.1:8001"
def get(path,body=None):
    req=urllib.request.Request(base+path,data=json.dumps(body).encode() if body else None,headers={"Content-Type":"application/json"})
    with urllib.request.urlopen(req,timeout=30) as r: return json.load(r)["data"]
def body(party): return {"opponents":[{"slotId":s["slotId"],"position":s["position"],"pokemonId":s["pokemon"]["id"]} for s in party]}
def key(party): return json.dumps(body(party),ensure_ascii=False,separators=(",",":"))
gyms=get("/api/gyms")
types=list(json.loads((root/"src/types.json").read_text(encoding="utf-8-sig")))
with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:
    details=dict(pool.map(lambda i:(str(i),get(f"/api/pokemon/{i}")),range(1,152)))
    randoms=dict(pool.map(lambda args: (f"{args[0]}|{str(args[1]).lower()}|{args[2]}",get(f"/api/random-team?n={args[0]}&legendary={str(args[1]).lower()}&seed={args[2]}")),[(n,l,s) for n in range(1,7) for l in [False,True] for s in [42,7,2026]]))
    parties=[g["party"] for g in gyms["gyms"]]+[t["party"] for t in randoms.values()]
    def capture(pair):
        party,cap=pair
        req=body(party)
        if cap is not None: req["levelCap"]=cap
        k=json.dumps({"ids":[x["pokemon"]["id"] for x in party],"levelCap":cap},separators=(",",":"))
        return k,{"slots":[x["slotId"] for x in party],"data":get("/api/recommend",req)}
    recs=dict(pool.map(capture,[(p,c) for p in parties for c in [None,15,30,50]]))
    combinations=[(a,[d]) for a in types for d in types]+[(a,[d,e]) for a in types for i,d in enumerate(types) for e in types[i+1:]]
    matchups=dict(pool.map(lambda x:(x[0]+"|"+",".join(sorted(x[1])),get("/api/matchup?atk="+x[0]+"&def="+",".join(x[1]))),combinations))
examples=json.loads((root/"src/query-examples.json").read_text(encoding="utf-8-sig"))
ontology=get("/api/ontology/classes")
sparql={e["query"]:get("/api/sparql",{"query":e["query"]}) for e in examples}
snapshot={"schemaVersion":2,"ontology":ontology,"sparql":sparql,"capturedAt":datetime.datetime.now(datetime.timezone.utc).isoformat(),"source":"local pokemon_server API","gyms":gyms,"details":details,"randomTeams":randoms,"recommendations":recs,"matchups":matchups}
(root/"public/demo/snapshot.json").write_text(json.dumps(snapshot,ensure_ascii=False,separators=(",",":")),encoding="utf-8")
print(json.dumps({"details":len(details),"gyms":len(gyms["gyms"]),"randomTeams":len(randoms),"recommendations":len(recs),"matchups":len(matchups)}))
