from typing import Literal

from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    cors_origins: list[str] = ["http://localhost:5173", "http://127.0.0.1:5173"]

    app_name: str = "Pokemon Server"
    fuseki_url: str = "http://localhost:3031"
    fuseki_dataset: str = "pokemon"
    fuseki_user: str = "admin"
    fuseki_password: str = "admin"
    fuseki_timeout: float = 10.0

    asserted_graph: str = "urn:asserted"
    inferred_graph: str = "urn:inferred"
    asserted_file: str = "data/pokemon-data.ttl"
    inferred_file: str = "data/inferred.ttl"

    supplement_dir: str = "data/processed" 

    image_base_url: str = (
        "https://raw.githubusercontent.com/PokeAPI/sprites/"
        "1b3b7c0a538dd2226ae08d0d2f8955125075bbd4/sprites/pokemon/other/official-artwork"
    )

    recommend_family_rule: Literal["score", "stats"] = "score"
    recommend_include_legendary: bool = False
    recommend_ability_scope: Literal["regular", "all"] = "regular"

    schema_graph: str = "urn:schema"
    schema_file: str = "data/schema.ttl"

    sparql_max_rows: int = 1000

settings = Settings()