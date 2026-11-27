from app.schemas.common import CamelModel


class OntologyClass(CamelModel):
    id: str                   # 로컬 이름 (예: AttackMove)
    iri: str
    name_ko: str
    parent_id: str | None     # 상위 클래스 id, 최상위면 null (프론트에서 트리로 조립)
    definition: str | None    # 정의 클래스의 조건식 (예: "Move ⊓ (isAttackMove = true)"), 아니면 null
    asserted_count: int       # 추론 전: 원본 그래프의 인스턴스 수
    inferred_count: int       # 추론기가 새로 분류한 인스턴스 수
    total_count: int          # 추론 후: 원본 + 추론 (중복 제외)


class ClassInstance(CamelModel):
    iri: str
    name_ko: str | None


class Reclassification(CamelModel):
    class_id: str
    count: int
    examples: list[ClassInstance]   # 앞에서부터 최대 10개


class OntologyClassesData(CamelModel):
    classes: list[OntologyClass]
    reclassified: list[Reclassification]
