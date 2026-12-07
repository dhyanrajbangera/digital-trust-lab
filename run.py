"""Run the local service on loopback only by default."""

import os

import uvicorn


if __name__ == "__main__":
    host = os.getenv("DTL_HOST", "127.0.0.1")
    port = int(os.getenv("DTL_PORT", "8000"))
    if host not in {"127.0.0.1", "localhost", "::1"}:
        raise SystemExit("For safety, DTL_HOST must resolve to loopback.")
    if not 1 <= port <= 65535:
        raise SystemExit("DTL_PORT must be between 1 and 65535.")
    uvicorn.run("backend.app.main:app", host=host, port=port, log_level="info")
