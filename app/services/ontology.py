"""F-07 온톨로지 탐색기: 클래스 트리, 추론 전후 인스턴스 수, 추론기가 새로 분류한 인스턴스."""
from collections import defaultdict

from app.db import vocab
from app.db.fuseki import FusekiClient
from app.db.queries import load_query
from app.schemas.ontology import ClassInstance, OntologyClass, OntologyClassesData, Reclassification

EXAMPLE_LIMIT = 10


def local_name(iri: str) -> str:
    return iri.rstrip("/#").rsplit("/", 1)[-1].rsplit("#", 1)[-1]


def describe(member: dict[str, str]) -> str:
    """intersectionOf의 구성 요소 하나를 읽기 쉬운 식으로 바꾼다."""
    if "prop" not in member:
        return local_name(member["member"])
    prop = local_name(member["prop"])
    if "value" in member:
        return f"({prop} = {member['value']})"
    if "some" in member:
        return f"({prop} some {local_name(member['some'])})"
    return f"({prop} 제약)"


async def get_class_tree(fuseki: FusekiClient) -> OntologyClassesData:
    parents: dict[str, str | None] = {}
    for r in await fuseki.select(load_query("ontology_classes")):
        parents.setdefault(r["cls"], None)
        if "parent" in r:
            parents[r["cls"]] = r["parent"]

    # 클래스 이름이 먼저, 제약이 뒤에 오도록 정렬해서 "Move ⊓ (isAttackMove = true)" 꼴로 만든다
    terms: dict[str, list[str]] = defaultdict(list)
    rows = await fuseki.select(load_query("ontology_definitions"))
    for r in sorted(rows, key=lambda r: ("prop" in r, describe(r))):
        terms[r["cls"]].append(describe(r))

    counts = {r["cls"]: r for r in await fuseki.select(load_query("ontology_class_counts"))}

    examples: dict[str, list[ClassInstance]] = defaultdict(list)
    for r in await fuseki.select(load_query("ontology_inferred_instances")):
        if len(examples[r["cls"]]) < EXAMPLE_LIMIT:
            examples[r["cls"]].append(ClassInstance(iri=r["s"], name_ko=r.get("ko")))

    classes = []
    for iri in sorted(parents, key=local_name):
        c = counts.get(iri, {})
        cid = local_name(iri)
        parent = parents[iri]
        classes.append(OntologyClass(
            id=cid,
            iri=iri,
            name_ko=vocab.CLASS_NAMES_KO.get(cid, cid),
            parent_id=local_name(parent) if parent in parents else None,
            definition=" ⊓ ".join(terms[iri]) if iri in terms else None,
            asserted_count=int(c.get("asserted", 0)),
            inferred_count=int(c.get("inferred", 0)),
            total_count=int(c.get("total", 0)),
        ))

    reclassified = [
        Reclassification(class_id=c.id, count=c.inferred_count, examples=examples[c.iri])
        for c in classes if c.inferred_count > 0
    ]
    return OntologyClassesData(classes=classes, reclassified=reclassified)
