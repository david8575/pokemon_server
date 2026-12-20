from fastapi import APIRouter, Depends

from app.api.deps import get_ontology
from app.schemas.common import DataResponse
from app.schemas.ontology import OntologyClassesData

router = APIRouter(prefix="/api", tags=["ontology"])


@router.get("/ontology/classes", response_model=DataResponse[OntologyClassesData])
async def ontology_classes(ontology: OntologyClassesData = Depends(get_ontology)):
    return DataResponse(data=ontology)
