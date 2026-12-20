from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes import health, matchup, ontology, pokemon, recommend, sparql, teams
from app.core.config import settings
from app.core.errors import register_error_handlers
from app.db.fuseki import FusekiClient
from app.repository.store import load_game_data
from app.services.ontology import get_class_tree

@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.fuseki = FusekiClient(
        base_url=settings.fuseki_url,
        dataset=settings.fuseki_dataset,
        user=settings.fuseki_user,
        password=settings.fuseki_password,
        timeout=settings.fuseki_timeout,
    )
    app.state.data = await load_game_data(app.state.fuseki)
    # 온톨로지는 실행 중에 바뀌지 않으므로 요청마다 조회하지 않고 시작할 때 한 번만 만든다
    app.state.ontology = await get_class_tree(app.state.fuseki)
    yield
    await app.state.fuseki.close()


app = FastAPI(title=settings.app_name, lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_methods=["GET", "POST"],
    allow_headers=["*"]
)
register_error_handlers(app)

app.include_router(health.router)
app.include_router(sparql.router)
app.include_router(pokemon.router)
app.include_router(matchup.router)
app.include_router(teams.router)
app.include_router(recommend.router)
app.include_router(ontology.router)