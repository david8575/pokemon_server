
import sys
from pathlib import Path

from rdflib import BNode, Graph, OWL, RDF, URIRef

from app.core.config import settings
from app.db import vocab

ROOT = Path(__file__).resolve().parent.parent

# 추론으로만 생기는 속성 (온톨로지 파일에서 propertyChain·inverse·transitive·symmetric으로 정의된 것)
INFERRED_PROPERTIES = {URIRef(vocab.PK + name) for name in (
    "evolvesTo", "evolvesFrom", "canEventuallyEvolveTo", "sameFamilyAs",
    "hasTypeWeakness", "hasTypeResistance", "immuneTo", "mayBeImmuneTo",
    "learnsAttackMove", "hasCoverageAgainst",
)}
# 정의 클래스로 자동 분류된 결과 (AttackMove ≡ Move ⊓ isAttackMove=true)
INFERRED_CLASSES = {URIRef(vocab.PK + "AttackMove")}
SCHEMA_TYPES = {
    OWL.Class, OWL.ObjectProperty, OWL.DatatypeProperty, OWL.Ontology, OWL.Restriction,
    OWL.AllDisjointClasses, OWL.AllDisjointProperties,
    OWL.TransitiveProperty, OWL.SymmetricProperty, OWL.FunctionalProperty,
}


def classify(s, p, o, schema_subjects) -> str:
    if s in schema_subjects or isinstance(s, BNode):
        return "schema"
    if p in INFERRED_PROPERTIES or (p == RDF.type and o in INFERRED_CLASSES):
        return "inferred"
    return "asserted"


def main() -> None:
    source = Graph().parse(sys.argv[1], format="turtle")
    schema_subjects = {s for s, o in source.subject_objects(RDF.type) if o in SCHEMA_TYPES}

    graphs = {key: Graph() for key in ("schema", "asserted", "inferred")}
    for g in graphs.values():
        g.bind("pk", vocab.PK)
    for triple in source:
        graphs[classify(*triple, schema_subjects)].add(triple)

    targets = {"schema": settings.schema_file, "asserted": settings.asserted_file, "inferred": settings.inferred_file}
    for key, rel in targets.items():
        graphs[key].serialize(destination=ROOT / rel, format="turtle")
        print(f"{key:8s} → {rel}: {len(graphs[key]):,} 트리플")


if __name__ == "__main__":
    main()