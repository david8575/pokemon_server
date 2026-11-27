import sys
import httpx
from pathlib import Path

from app.core.config import settings

ROOT = Path(__file__).resolve().parent.parent
DATASET_URL = f"{settings.fuseki_url.rstrip('/')}/{settings.fuseki_dataset}"

def put_graph(client: httpx.Client, graph: str, path: Path) -> None:
    r = client.put(
        f"{DATASET_URL}/data",
        params={"graph": graph},
        content=path.read_bytes(),
        headers={"Content-Type": "text/turtle"},
    )
    r.raise_for_status()

def drop_graph(client: httpx.Client, graph:str) -> None:
    r = client.post(
        f"{DATASET_URL}/update",
        data={"update": f"DROP SILENT GRAPH <{graph}>"})
    r.raise_for_status()

def count_triples(client: httpx.Client, graph: str) -> int:
    query = f"SELECT (COUNT(*) AS ?n) WHERE {{ GRAPH <{graph}> {{ ?s ?p ?o }} }}"
    r = client.post(
        f"{DATASET_URL}/query",
        data={"query": query},
        headers={"Accept": "application/sparql-results+json"},
    )
    r.raise_for_status()
    return int(r.json()["results"]["bindings"][0]["n"]["value"])


def main() -> None:
    targets = [
        (settings.asserted_graph, ROOT / settings.asserted_file, True),
        (settings.inferred_graph, ROOT / settings.inferred_file, False),
        (settings.schema_graph, ROOT / settings.schema_file, False)
    ]
    auth = (settings.fuseki_user, settings.fuseki_password)

    with httpx.Client(auth=auth, timeout=60) as client:
        for graph, path, required in targets:
            if path.exists():
                put_graph(client, graph, path)
                print(f"적재  {path.name} → <{graph}>: {count_triples(client, graph):,} 트리플")
            elif required:
                sys.exit(f"필수 파일이 없습니다: {path}")
            else:
                drop_graph(client, graph)
                print(f"건너뜀 {path.name} 없음 → <{graph}> 비움")


if __name__ == "__main__":
    main()