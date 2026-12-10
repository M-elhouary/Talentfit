"""FastAPI entry point for the AI Gateway.

TODO: implement app factory, routes, middleware, and exception handlers.
"""

from fastapi import FastAPI

app = FastAPI(title="talentfit-ai-gateway")


@app.get("/health")
async def health() -> dict[str, str]:
    """Health check placeholder."""
    return {"status": "ok", "service": "ai-gateway"}

    
@app.post("/v1/ask")
async def ask() -> dict[str, str]:
    """AI ask proxy placeholder."""
    return {"status": "not_implemented"}


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("app.main:app", host="0.0.0.0", port=8003)