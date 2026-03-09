from pydantic import BaseModel, Field
from typing import List, Optional

class DailyTask(BaseModel):
    day: str  # e.g., "Monday", "2026-02-03"
    time: Optional[str] = None  # e.g., "19:00" - kept as string for LLM compatibility
    task: str
    duration_minutes: int = 30

class TaskDecomposition(BaseModel):
    monthly_goal: Optional[str] = None
    weekly_goals: List[str] = []
    daily_tasks: List[DailyTask] = []
    confidence_score: float = Field(ge=0.0, le=1.0)
    requires_confirmation: bool = False
    confirmation_message: Optional[str] = None

class ChatRequest(BaseModel):
    message: str
    user_id: str  # From JWT (will implement auth later)
    context: Optional[dict] = {}  # Existing tasks, goals

class ChatResponse(BaseModel):
    response: TaskDecomposition
    model_used: str  # Which LLM was used
    fallback_triggered: bool
    response_time_ms: int
