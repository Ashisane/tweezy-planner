"""
Task Service - Handles all CRUD operations for tasks, goals, habits
IMPROVED: Crystal clear prompts based on LLM debug output
"""
from typing import List, Dict
from app.services.llm_service import llm_service
from app.database.supabase_client import supabase
from app.utils.logger import logger
from datetime import datetime, timedelta

class TaskService:
    """Handles business logic for tasks, goals, and habits"""
    
    async def check_clarification_needed(self, message: str, is_paid: bool) -> Dict:
        """
        Check if the request is ambiguous and needs clarification.
        Returns clarification questions if needed, else returns None.
        """
        prompt = f"""Analyze if this task request needs clarification before creating.

User said: "{message}"

Check for MISSING INFORMATION:
1. TIME: Is a specific time mentioned? ("at 5pm", "morning", "by 12")
2. DATE: Is it clear WHEN this should happen? ("today", "Monday", "tomorrow")
3. RECURRENCE: Is it clear if this is one-time or recurring? ("everyday", "weekly", "once")

IMPORTANT: Only ask for clarification if the information is TRULY MISSING and would be helpful.
DO NOT ask clarification for simple tasks where defaults work fine.

EXAMPLES:
- "meeting with team" → NEEDS CLARIFICATION (no time specified for a meeting!)
- "finish homework" → NO clarification (defaults to today are fine)
- "gym" → Could ask about time, but not strictly necessary
- "call client" → NEEDS CLARIFICATION (when? this seems important)

Return JSON:
{{
  "needs_clarification": true/false,
  "reason": "why clarification is/isn't needed",
  "missing_info": ["time", "date", "duration"] or [],
  "suggested_questions": [
    {{"question": "What time is the meeting?", "options": ["9 AM", "2 PM", "5 PM", "Other"]}}
  ] or []
}}
"""
        
        try:
            result = await llm_service.get_json_completion(prompt, is_paid)
            
            if result.get('needs_clarification', False) and result.get('suggested_questions'):
                logger.info(f"⚠️ Clarification needed for: {message}")
                logger.info(f"   Missing: {result.get('missing_info', [])}")
                return result
            
            return None  # No clarification needed
            
        except Exception as e:
            logger.warning(f"Clarification check failed: {e}, proceeding without")
            return None
    
    async def process_with_clarification(self, message: str, user_id: str, is_paid: bool, clarification_context: Dict = None) -> Dict:
        """
        Process task creation with optional clarification context.
        If this is a clarification response, merge with original request.
        """
        if clarification_context:
            # Merge clarification into message
            original = clarification_context.get('original_message', message)
            clarified_info = clarification_context.get('clarified_values', {})
            
            # Build enhanced message with clarification
            enhanced = original
            if 'time' in clarified_info:
                enhanced += f" at {clarified_info['time']}"
            if 'date' in clarified_info:
                enhanced += f" on {clarified_info['date']}"
            
            logger.info(f"📝 Clarified message: {enhanced}")
            return await self.create_tasks_from_message(enhanced, user_id, is_paid)
        
        # First check if clarification is needed
        clarification = await self.check_clarification_needed(message, is_paid)
        
        if clarification and clarification.get('needs_clarification'):
            return {
                'needs_clarification': True,
                'original_message': message,
                'questions': clarification.get('suggested_questions', []),
                'missing_info': clarification.get('missing_info', []),
                'confirmation_message': clarification.get('suggested_questions', [{}])[0].get('question', 'Need more details')
            }
        
        # No clarification needed, create tasks directly
        return await self.create_tasks_from_message(message, user_id, is_paid)

    async def create_tasks_from_message(self, message: str, user_id: str, is_paid: bool) -> Dict:
        """Create tasks from natural language with MULTI-TASK and SMART DATE handling"""
        
        # Get current date context
        today = datetime.now()
        tomorrow = today + timedelta(days=1)
        today_name = today.strftime("%A")
        tomorrow_name = tomorrow.strftime("%A")
        today_date = today.strftime("%Y-%m-%d")
        tomorrow_date = tomorrow.strftime("%Y-%m-%d")
        
        prompt = f"""Parse this to task JSON. Extract ALL tasks from comma-separated lists.

TODAY'S CONTEXT:
- Date: {today.strftime("%B %d, %Y")} ({today_name})
- Tomorrow: {tomorrow.strftime("%B %d, %Y")} ({tomorrow_name})

User request: "{message}"

MULTI-TASK DETECTION:
- If user mentions multiple items separated by commas, "and", or lists → create SEPARATE tasks for each
- All tasks from same message share the same deadline/time if specified

SMART DATE DETECTION:  
- "today" → specific_date: "{today_date}", task_type: "daily" (NOT day name!)
- "tomorrow" → specific_date: "{tomorrow_date}", task_type: "daily"
- "Monday/Tuesday/etc" → day: "Monday", task_type: "weekly" (recurring weekly view)
- "everyday/daily" → recurrence: "daily", task_type: "daily"

TIME EXTRACTION:
- "by 12" or "at 12" → time: "12:00"
- "5-6 pm" → time: "17:00", duration_minutes: 60
- "morning" → time: "08:00"
- "evening" → time: "18:00"

EXAMPLES:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Input: "complete maths, physics assignments and hackathon submission today by 12"
Output:
{{
  "tasks": [
    {{"title": "Complete maths assignment", "specific_date": "{today_date}", "time": "12:00", "task_type": "daily"}},
    {{"title": "Complete physics assignment", "specific_date": "{today_date}", "time": "12:00", "task_type": "daily"}},
    {{"title": "Submit hackathon", "specific_date": "{today_date}", "time": "12:00", "task_type": "daily"}}
  ],
  "confirmation_message": "Added 3 tasks for today by 12 PM"
}}

Input: "gym every weekday morning at 6, yoga on weekends at 8"
Output:
{{
  "tasks": [
    {{"title": "Gym", "time": "06:00", "recurrence": "weekdays", "task_type": "weekly"}},
    {{"title": "Yoga", "time": "08:00", "recurrence": "weekends", "task_type": "weekly"}}
  ],
  "confirmation_message": "Added gym on weekdays at 6 AM and yoga on weekends at 8 AM"
}}

Input: "call mom every Sunday evening"
Output:
{{
  "tasks": [
    {{"title": "Call mom", "day": "Sunday", "time": "18:00", "recurrence": "weekly", "task_type": "weekly"}}
  ],
  "confirmation_message": "Added weekly reminder to call mom on Sunday evenings"
}}

Input: "finish the report today"
Output:
{{
  "tasks": [
    {{"title": "Finish the report", "specific_date": "{today_date}", "task_type": "daily"}}
  ],
  "confirmation_message": "Added task for today"
}}
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Return ONLY valid JSON:
{{
  "tasks": [{{
    "title": "string",
    "description": null,
    "day": "Monday|...|Sunday|null (for weekly tasks)",
    "specific_date": "YYYY-MM-DD|null (for today/tomorrow tasks)",
    "time": "HH:MM"|null,
    "duration_minutes": number|null,
    "recurrence": "daily|weekly|weekdays|weekends|once",
    "task_type": "daily|weekly"
  }}],
  "confidence": 0.0-1.0,
  "confirmation_message": "string describing what was created"
}}
"""
        
        result = await llm_service.get_json_completion(prompt, is_paid)
        
        # Save tasks to database
        tasks_data = []
        for task in result['tasks']:
            task_data = {
                'user_id': user_id,
                'title': task['title'],
                'description': task.get('description'),
                'day': task.get('day'),
                'specific_date': task.get('specific_date'),  # NEW: For date-specific tasks
                'time': task.get('time'),
                'duration_minutes': task.get('duration_minutes'),
                'recurrence': task.get('recurrence', 'once'),
                'task_type': task.get('task_type', 'weekly'),  # NEW: daily or weekly
                'completed': False
            }
            tasks_data.append(task_data)
        
        # Insert into database
        inserted = supabase.table('tasks').insert(tasks_data).execute()
        
        logger.info(f"✅ Created {len(inserted.data)} tasks for user {user_id}")
        for task in inserted.data:
            logger.info(f"   - {task['title']} (type={task.get('task_type')}, date={task.get('specific_date')}, day={task.get('day')})")
        
        return {
            'tasks': inserted.data,
            'confirmation_message': result.get('confirmation_message', f"Added {len(inserted.data)} task(s)")
        }
    
    async def create_goal_from_message(self, message: str, user_id: str, is_paid: bool) -> Dict:
        """Create a goal from natural language"""
        
        today = datetime.now()
        next_month = (today + timedelta(days=30)).strftime("%Y-%m-%d")
        
        prompt = f"""Extract a goal from this request.

Today: {today.strftime("%Y-%m-%d")}
User request: "{message}"

EXAMPLES:
"want to build abs this month" → {{"title": "Build visible abs", "target_date": "{next_month}"}}
"lose 10 pounds" → {{"title": "Lose 10 pounds", "target_date": "{next_month}"}}

Return JSON:
{{
  "goal": {{"title": "string", "description": null, "target_date": "YYYY-MM-DD"|null}},
  "confirmation_message": "string"
}}
"""
        
        result = await llm_service.get_json_completion(prompt, is_paid)
        
        goal_data = {
            'user_id': user_id,
            'title': result['goal']['title'],
            'description': result['goal'].get('description'),
            'target_date': result['goal'].get('target_date'),
            'status': 'active'
        }
        
        inserted = supabase.table('goals').insert(goal_data).execute()
        logger.info(f"✅ Created goal: {goal_data['title']}")
        
        return {
            'goal': inserted.data[0],
            'confirmation_message': result.get('confirmation_message')
        }
    
    async def create_habit_from_message(self, message: str, user_id: str, is_paid: bool) -> Dict:
        """Create a habit from natural language"""
        
        prompt = f"""Extract a habit.

User request: "{message}"

EXAMPLES:
"remind me to drink water" → {{"name": "Drink water", "frequency": "daily"}}

Return JSON:
{{
  "habit": {{"name": "string", "frequency": "daily"|"weekly"}},
  "confirmation_message": "string"
}}
"""
        
        result = await llm_service.get_json_completion(prompt, is_paid)
        
        habit_data = {
            'user_id': user_id,
            'name': result['habit']['name'],
            'frequency': result['habit']['frequency'],
            'streak': 0
        }
        
        inserted = supabase.table('habits').insert(habit_data).execute()
        logger.info(f"✅ Created habit: {habit_data['name']}")
        
        return {
            'habit': inserted.data[0],
            'confirmation_message': result.get('confirmation_message')
        }
    
    async def query_tasks(self, message: str, user_id: str) -> Dict:
        """Query tasks - includes daily recurring tasks"""
        
        prompt = f"""Determine what tasks to query.

User query: "{message}"

Return JSON:
{{
  "filter_day": "Monday"|"Tuesday"|etc|null,
  "include_completed": false
}}
"""
        
        query_params = await llm_service.get_json_completion(prompt, False)
        filter_day = query_params.get('filter_day')
        
        # Get all tasks
        query = supabase.table('tasks').select('*').eq('user_id', user_id)
        if not query_params.get('include_completed', False):
            query = query.eq('completed', False)
        
        result = query.order('time').execute()
        all_tasks = result.data
        
        # Filter by day (include daily recurring)
        if filter_day:
            filtered_tasks = []
            for task in all_tasks:
                if task.get('recurrence') == 'daily' or task.get('day') == filter_day:
                    filtered_tasks.append(task)
            
            logger.info(f"📋 Query for {filter_day}: {len(filtered_tasks)} tasks")
            return {'results': filtered_tasks}
        
        logger.info(f"📋 Query: {len(all_tasks)} tasks")
        return {'results': all_tasks}
    
    async def query_goals(self, user_id: str) -> Dict:
        """Query active goals"""
        result = supabase.table('goals').select('*').eq('user_id', user_id).eq('status', 'active').execute()
        return {'results': result.data}
    
    async def query_habits(self, user_id: str) -> Dict:
        """Query habits"""
        result = supabase.table('habits').select('*').eq('user_id', user_id).execute()
        return {'results': result.data}
    
    async def update_entity(self, entity_type: str, message: str, user_id: str, is_paid: bool) -> Dict:
        """Update entity"""
        return {'updated': True}
    
    async def delete_entity(self, entity_type: str, message: str, user_id: str, is_paid: bool) -> Dict:
        """Delete entity"""
        return {'deleted_ids': []}

task_service = TaskService()
