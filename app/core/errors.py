import httpx
from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

class AppError(Exception):
    def __init__(self, status_code: int, code: str, message: str, details: list[dict] | None = None):
        self.status_code = status_code
        self.code = code
        self.message = message
        self.details = details or []

class NotFoundError(AppError):
    def __init__(self, message: str, field: str = "id"):
        super().__init__(404, "NOT_FOUND", message, [{"field": field, "issue": message}])

class InvalidInputError(AppError):
    def __init__(self, message: str, field: str):
        super().__init__(422, "INVALID_INPUT", message, [{"field": field, "issue": message}])

def error_body(code: str, message: str, details: list[dict]) -> dict:
    return {"error": {"code": code, "message": message, "details": details}}


def register_error_handlers(app: FastAPI) -> None:
    @app.exception_handler(AppError)
    async def handle_app_error(request: Request, exc: AppError):
        return JSONResponse(
            status_code=exc.status_code, 
            content=error_body(exc.code, exc.message, exc.details)
        )

    @app.exception_handler(RequestValidationError)
    async def handle_validation_error(request: Request, exc: RequestValidationError):
        details = []
        
        for err in exc.errors():
            field = ".".join(str(x) for x in err["loc"][1:]) or str(err["loc"][0])
            details.append({"field": field, "issue": err["msg"]})

        return JSONResponse(
            status_code=422, 
            content=error_body("INVALID_INPUT", "check the input", details)
        )

    @app.exception_handler(httpx.HTTPError)
    async def handle_upstream_error(request: Request, exc: httpx.HTTPError):
        message = "disconnection to data storage"

        return JSONResponse(
            status_code=503, 
            content=error_body("UPSTREAM_UNAVAILABLE", message, [{"field": "upstream", "issue": message}])
        )