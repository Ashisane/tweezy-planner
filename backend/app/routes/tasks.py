"""
Direct Tasks API - NO LLM calls needed for structured queries
Supports task types: daily, weekly, monthly
"""
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime, date
from app.database.supabase_client import supabase
from app.utils.logger import logger

router = APIRouter()

class TaskResponse(BaseModel):
    tasks: List[dict]
    count: int

# ==============================================================
# DAILY TASKS - Today's tasks (date-specific)
# ==============================================================
@router.get("/tasks/daily")
async def get_daily_tasks(
    user_id: str,
    date_str: Optional[str] = None,  # Format: "2026-02-08"
    include_completed: bool = False
):
    """
    Get DAILY tasks for a specific date (defaults to today)
    Returns:
    - Tasks with task_type='daily' and matching specific_date
    - Tasks with recurrence='daily' (show every day)
    """
    target_date = date_str or datetime.now().strftime("%Y-%m-%d")
    
    logger.info(f"📅 Daily tasks query: user={user_id}, date={target_date}")
    
    try:
        query = supabase.table('tasks').select('*').eq('user_id', user_id)
        
        if not include_completed:
            query = query.eq('completed', False)
        
        result = query.order('time').execute()
        all_tasks = result.data
        
        # Filter for daily tasks
        daily_tasks = []
        for task in all_tasks:
            # Include daily recurring tasks (show every day)
            if task.get('recurrence') == 'daily':
                daily_tasks.append(task)
            # Include tasks with this specific date
            elif task.get('specific_date') == target_date:
                daily_tasks.append(task)
            # Include tasks marked as daily type for today
            elif task.get('task_type') == 'daily' and task.get('day') == target_date:
                daily_tasks.append(task)
        
        logger.info(f"✅ Returned {len(daily_tasks)} daily tasks for {target_date}")
        return TaskResponse(tasks=daily_tasks, count=len(daily_tasks))
        
    except Exception as e:
        logger.error(f"❌ Daily tasks query failed: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

# ==============================================================
# WEEKLY TASKS - Day-of-week based tasks (Monday-Sunday)
# ==============================================================
@router.get("/tasks/weekly")
async def get_weekly_tasks(
    user_id: str,
    day: Optional[str] = None,  # "Monday", "Tuesday", etc.
    include_completed: bool = False
):
    """
    Get WEEKLY tasks for a specific day of the week
    Returns tasks with task_type='weekly' and matching day
    """
    logger.info(f"📋 Weekly tasks query: user={user_id}, day={day}")
    
    try:
        query = supabase.table('tasks').select('*').eq('user_id', user_id)
        
        if not include_completed:
            query = query.eq('completed', False)
        
        result = query.order('time').execute()
        all_tasks = result.data
        
        if day:
            filtered_tasks = []
            for task in all_tasks:
                task_type = task.get('task_type', 'weekly')
                # Include weekly tasks for this day
                if task_type == 'weekly' and task.get('day') == day:
                    filtered_tasks.append(task)
                # Include weekday/weekend recurring tasks
                elif task.get('recurrence') == 'weekdays' and day not in ['Saturday', 'Sunday']:
                    filtered_tasks.append(task)
                elif task.get('recurrence') == 'weekends' and day in ['Saturday', 'Sunday']:
                    filtered_tasks.append(task)
            
            logger.info(f"✅ Returned {len(filtered_tasks)} weekly tasks for {day}")
            return TaskResponse(tasks=filtered_tasks, count=len(filtered_tasks))
        
        # Return all weekly tasks
        weekly_tasks = [t for t in all_tasks if t.get('task_type', 'weekly') == 'weekly']
        logger.info(f"✅ Returned {len(weekly_tasks)} total weekly tasks")
        return TaskResponse(tasks=weekly_tasks, count=len(weekly_tasks))
        
    except Exception as e:
        logger.error(f"❌ Weekly tasks query failed: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

# ==============================================================
# ALL TASKS - Original endpoint (backwards compatibility)
# ==============================================================
@router.get("/tasks")
async def get_tasks(
    user_id: str,
    task_type: Optional[str] = None,  # "daily", "weekly", "monthly"
    day: Optional[str] = None,
    date_str: Optional[str] = None,
    include_completed: bool = False
):
    """
    Get all tasks with optional filtering
    This is the general-purpose endpoint
    """
    logger.info(f"📋 Tasks query: user={user_id}, type={task_type}, day={day}, date={date_str}")
    
    try:
        query = supabase.table('tasks').select('*').eq('user_id', user_id)
        
        if not include_completed:
            query = query.eq('completed', False)
        
        result = query.order('time').execute()
        all_tasks = result.data
        
        # Filter by task_type if specified
        if task_type:
            all_tasks = [t for t in all_tasks if t.get('task_type', 'weekly') == task_type]
        
        # Filter by day (for weekly tasks)
        if day:
            filtered_tasks = []
            for task in all_tasks:
                if task.get('recurrence') == 'daily':
                    filtered_tasks.append(task)
                elif task.get('day') == day:
                    filtered_tasks.append(task)
            all_tasks = filtered_tasks
        
        # Filter by specific date (for daily tasks)
        if date_str:
            all_tasks = [t for t in all_tasks if t.get('specific_date') == date_str]
        
        logger.info(f"✅ Returned {len(all_tasks)} tasks")
        return TaskResponse(tasks=all_tasks, count=len(all_tasks))
        
    except Exception as e:
        logger.error(f"❌ Tasks query failed: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

# ==============================================================
# TASK CRUD OPERATIONS
# ==============================================================
@router.patch("/tasks/{task_id}")
async def update_task(task_id: str, updates: dict):
    """Update a task - NO LLM"""
    logger.info(f"✏️ Updating task {task_id}: {updates}")
    
    try:
        result = supabase.table('tasks').update(updates).eq('id', task_id).execute()
        
        if len(result.data) == 0:
            raise HTTPException(status_code=404, detail="Task not found")
        
        logger.info(f"✅ Task {task_id} updated")
        return {"success": True, "task": result.data[0]}
        
    except Exception as e:
        logger.error(f"❌ Task update failed: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@router.delete("/tasks/{task_id}")
async def delete_task(task_id: str):
    """Delete a task - NO LLM"""
    logger.info(f"🗑️ Deleting task {task_id}")
    
    try:
        result = supabase.table('tasks').delete().eq('id', task_id).execute()
        
        if len(result.data) == 0:
            raise HTTPException(status_code=404, detail="Task not found")
        
        logger.info(f"✅ Task {task_id} deleted")
        return {"success": True, "deleted_id": task_id}
        
    except Exception as e:
        logger.error(f"❌ Task deletion failed: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))
