"""FastAPI entry point for the AI/RAG service."""

from fastapi import FastAPI, HTTPException, status
from pydantic import BaseModel, Field

from .config import load_settings
from .openrouter import (
    OpenRouterClient,
    OpenRouterConfigurationError,
    OpenRouterResponseError,
)

settings = load_settings()
openrouter = OpenRouterClient(settings)
app = FastAPI(title="ft-transcendence AI service")


class AskRequest(BaseModel):
    question: str = Field(min_length=1, max_length=4_000)


class AskResponse(BaseModel):
    answer: str
    sources: list[str]
    grounded: bool


@app.get("/health")
async def health() -> dict[str, bool | str]:
    return {
        "status": "ok",
        "service": "ai-service",
        "openrouter_configured": bool(settings.openrouter_api_key),
    }


@app.post("/v1/ask", response_model=AskResponse)
async def ask(request: AskRequest) -> AskResponse:
    try:
        answer = await openrouter.ask(request.question)
    except OpenRouterConfigurationError as error:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(error),
        ) from error
    except OpenRouterResponseError as error:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=str(error),
        ) from error

    return AskResponse(answer=answer, sources=[], grounded=False)


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("app.main:app", host="0.0.0.0", port=settings.port)
