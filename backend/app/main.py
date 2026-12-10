"""
DataLens Backend Entry Point.

Sets up the FastAPI application, CORS middleware for the React frontend,
and basic health-check routes so we can verify the API is up and running.
"""

import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.database import Base, engine
from app.models import AnalysisHistory  # noqa: F401 - register ORM model before create_all
from app.routes.upload import router as upload_router

# Ensure SQLite tables exist when the API boots up.
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="DataLens API",
    description="Intelligent Dataset Quality & Monitoring Platform",
    version="0.1.0",
)

# Allow local React dev servers by default, plus any deployed frontend URL via ALLOWED_ORIGINS.
_default_origins = (
    "http://localhost:5173,"
    "http://127.0.0.1:5173,"
    "http://localhost:3000,"
    "http://127.0.0.1:3000"
)
ALLOWED_ORIGINS = [
    origin.strip()
    for origin in os.getenv("ALLOWED_ORIGINS", _default_origins).split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_origin_regex=r"https://.*\.vercel\.app",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(upload_router)


@app.get("/", tags=["General"])
def read_root():
    """Quick welcome endpoint with a pointer to interactive API docs."""
    return {
        "message": "Welcome to DataLens API",
        "docs": "/docs",
        "health": "/health",
    }


@app.get("/health", tags=["General"])
def health_check():
    """Health check endpoint to confirm the backend service is responsive."""
    return {
        "status": "ok",
        "service": "DataLens API",
        "version": "0.1.0",
    }

