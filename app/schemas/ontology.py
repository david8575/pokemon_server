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


class RelationExample(CamelModel):
    subject: str              # 주어 한국어 이름 (예: 가디)
    object: str               # 목적어 한국어 이름 (예: 윈디)


class InferredRelation(CamelModel):
    id: str                   # 속성 로컬 이름 (예: sameFamilyAs)
    name_ko: str
    count: int                # 추론된 관계 수
    examples: list[RelationExample]   # 자기 자신과의 관계는 빼고, 주어 하나당 1개씩 최대 3개


class ClassRelations(CamelModel):
    class_id: str             # 관계의 주어가 속한 분류 (예: Pokemon)
    count: int                # 이 분류에서 추론된 관계 전체 수
    subject_count: int        # 추론된 관계가 하나라도 있는 항목 수
    relations: list[InferredRelation]   # 관계 수가 많은 순


class OntologyClassesData(CamelModel):
    classes: list[OntologyClass]
    reclassified: list[Reclassification]
    relations: list[ClassRelations] = []   # 분류가 아닌 관계 추론 (속성 체인 등)
