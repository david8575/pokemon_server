from fastapi import Request
from app.db.fuseki import FusekiClient
from app.repository.store import GameData
from app.schemas.ontology import OntologyClassesData

def get_fuseki(request: Request) -> FusekiClient:
    return request.app.state.fuseki

def get_data(request: Request) -> GameData:
    return request.app.state.data

def get_ontology(request: Request) -> OntologyClassesData:
    return request.app.state.ontology
