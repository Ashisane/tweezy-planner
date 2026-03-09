from pydantic import BaseModel
from typing import List, Optional
from datetime import date, datetime

# Base models for independent entities

class Task(BaseModel):
    """Independent task - not linked to goals"""
    id: Optional[str] = None
    user_id: str
    title: str
    description: Optional[str] = None
    day: Optional[str] = None  # "Monday", "2026-02-03", or None
    time: Optional[str] = None  # "14:00"
    duration_minutes: Optional[int] = None
    completed: bool = False
    completed_at: Optional[datetime] = None
    recurrence: Optional[str] = None  # 'daily', 'weekly', 'weekdays', 'weekends', 'once'
    created_at: Optional[datetime] = None

class Goal(BaseModel):
    """Independent goal - not linked to tasks"""
    id: Optional[str] = None
    user_id: str
    title: str
    description: Optional[str] = None
    status: str = 'active'  # 'active', 'completed', 'archived'
    created_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    target_date: Optional[date] = None

class Habit(BaseModel):
    """Independent habit - not linked to tasks or goals"""
    id: Optional[str] = None
    user_id: str
    name: str
    frequency: str = 'daily'  # 'daily', 'weekly', 'custom'
    streak: int = 0
    last_completed: Optional[datetime] = None
    created_at: Optional[datetime] = None

# LLM Intent Classification

class IntentClassification(BaseModel):
    """LLM's understanding of user intent"""
    intent: str  # 'create_task', 'create_goal', 'create_habit', 'query', 'update', 'delete'
    entity_type: str  # 'task', 'goal', 'habit'
    confidence: float  # 0.0-1.0
    reasoning: str  # Why did LLM classify this way

# LLM Responses for different intents

class CreateTaskResponse(BaseModel):
    """Response for creating one or more tasks"""
    tasks: List[Task]
    confidence: float
    confirmation_message: Optional[str] = None

class CreateGoalResponse(BaseModel):
    """Response for creating a goal"""
    goal: Goal
    confidence: float
    confirmation_message: Optional[str] = None

class CreateHabitResponse(BaseModel):
    """Response for creating a habit"""
    habit: Habit
    confidence: float
    confirmation_message: Optional[str] = None

class QueryResponse(BaseModel):
    """Response for querying tasks/goals/habits"""
    query_type: str  # 'today', 'week', 'all_tasks', 'active_goals', etc.
    results: List[dict]  # Flexible for different entity types

class UpdateResponse(BaseModel):
    """Response for updating an entity"""
    entity_type: str
    entity_id: str
    updates: dict
    confirmation_message: Optional[str] = None

class DeleteResponse(BaseModel):
    """Response for deleting an entity"""
    entity_type: str
    entity_ids: List[str]
    confirmation_message: Optional[str] = None

# Unified orchestrator response

class OrchestratorResponse(BaseModel):
    """Orchestrator's response to user"""
    intent: str
    success: bool
    message: str
    data: Optional[dict] = None
    model_used: Optional[str] = None
    response_time_ms: Optional[int] = None
