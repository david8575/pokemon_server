import httpx

class FusekiClient:
    def __init__(self, 
                 base_url: str, 
                 dataset: str, 
                 user: str, 
                 password: str, 
                 timeout: float = 10.0):
        self.base_url = base_url.rstrip("/")
        self.dataset_url = f"{self.base_url}/{dataset}"
        self._client = httpx.AsyncClient(auth=(user, password), timeout=timeout)

    async def close(self) -> None:
        await self._client.aclose()

    async def ping(self) -> bool:
        try:
            r = await self._client.get(f"{self.base_url}/$/ping")
            return r.status_code == 200
        except httpx.HTTPError:
            return False

    async def query(self, sparql: str) -> dict:
        r = await self._client.post(
            f"{self.dataset_url}/query",
            data={"query": sparql},
            headers={"Accept": "application/sparql-results+json"}
        )
        r.raise_for_status()

        return r.json()

    async def update(self, sparql: str) -> None:
        r = await self._client.post(f"{self.dataset_url}/update", data={"update": sparql})
        r.raise_for_status()

    async def upload_turtle(self, turtle: str, graph: str | None = None) -> None:
        params = {"graph": graph} if graph else {"default": ""}
        r = await self._client.post(
            f"{self.dataset_url}/data",
            params=params,
            content=turtle.encode("utf-8"),
            headers={"Content-Type": "text/turtle"},
        )
        r.raise_for_status()

    async def select(self, sparql: str) -> list[dict[str, str]]:
        result = await self.query(sparql)

        return [{k: v["value"] for k, v in b.items()} for b in result["results"]["bindings"]]