from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.config import settings
from app.routes import chat, transcribe, unified, tasks
from app.utils.logger import logger

app = FastAPI(
    title="Tweezy API",
    version="2.0.0",
    description="AI-powered personal productivity assistant with smart orchestration"
)

# CORS for React Native (will restrict in production)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # TODO: Restrict to specific origins in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Health check endpoint
@app.get("/health")
async def health_check():
    """Health check endpoint to verify API is running"""
    return {
        "status": "healthy",
        "environment": settings.environment,
        "version": "2.0.0"
    }

# Routes
app.include_router(chat.router, prefix="/chat", tags=["chat"])
app.include_router(transcribe.router, prefix="/transcribe", tags=["transcribe"])
app.include_router(unified.router, prefix="/unified", tags=["unified"])
app.include_router(tasks.router, prefix="/api", tags=["tasks"])  # Direct API - no LLM

# Startup event
@app.on_event("startup")
async def startup_event():
    logger.info(f"Tweezy API 2.0 starting in {settings.environment} mode")
    logger.info("Smart Orchestration: LLM routes tasks, goals, habits independently")
    logger.info("Free tier: Groq → OpenRouter → Gemini")
    logger.info("Paid tier: Gemini (user credits)")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.main:app", host="0.0.0.0", port=8000, reload=True)
