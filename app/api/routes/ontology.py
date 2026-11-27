from fastapi import APIRouter, Depends

from app.api.deps import get_fuseki
from app.db.fuseki import FusekiClient
from app.schemas.common import DataResponse
from app.schemas.ontology import OntologyClassesData
from app.services.ontology import get_class_tree

router = APIRouter(prefix="/api", tags=["ontology"])


@router.get("/ontology/classes", response_model=DataResponse[OntologyClassesData])
async def ontology_classes(fuseki: FusekiClient = Depends(get_fuseki)):
    return DataResponse(data=await get_class_tree(fuseki))
