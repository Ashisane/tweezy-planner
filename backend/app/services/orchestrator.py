"""
Smart Orchestrator - Routes user requests to appropriate handlers
IMPROVED: Better intent classification for natural language
"""
import time
from app.services.llm_service import llm_service
from app.services.task_service import task_service
from app.models.task_models import (
    OrchestratorResponse,
    IntentClassification
)
from app.utils.logger import logger

class SmartOrchestrator:
    """
    Orchestrates all user requests:
    1. Classify intent using LLM
    2. Route to appropriate handler
    3. Execute CRUD operations
    4. Return unified response
    """
    
    async def process_request(self, message: str, user_id: str, is_paid: bool = False):
        """Main entry point for all user requests"""
        start_time = time.time()
        
        logger.info("="*60)
        logger.info(f"🎯 ORCHESTRATOR: Processing request")
        logger.info(f"User: {user_id}, Message: {message}")
        logger.info("="*60)
        
        try:
            # Step 1: Classify intent using LLM
            intent = await self._classify_intent(message, user_id, is_paid)
            
            logger.info(f"📋 Intent classified: {intent.intent} ({intent.entity_type})")
            logger.info(f"   Confidence: {intent.confidence:.2f}")
            logger.info(f"   Reasoning: {intent.reasoning}")
            
            # Step 2: Route to appropriate handler
            if intent.intent == 'create':
                result = await self._handle_create(intent, message, user_id, is_paid)
            elif intent.intent == 'query':
                result = await self._handle_query(intent, message, user_id)
            elif intent.intent == 'update':
                result = await self._handle_update(intent, message, user_id, is_paid)
            elif intent.intent == 'delete':
                result = await self._handle_delete(intent, message, user_id, is_paid)
            else:
                logger.warning(f"Unknown intent: {intent.intent}")
                result = OrchestratorResponse(
                    intent=intent.intent,
                    success=False,
                    message="I didn't understand that. Can you rephrase?"
                )
            
            # Add timing info
            result.response_time_ms = int((time.time() - start_time) * 1000)
            
            logger.info(f"✅ ORCHESTRATOR: Completed in {result.response_time_ms}ms")
            logger.info("="*60 + "\n")
            
            return result
            
        except Exception as e:
            logger.error(f"❌ ORCHESTRATOR ERROR: {str(e)}")
            logger.error("="*60 + "\n")
            raise
    
    async def _classify_intent(self, message: str, user_id: str, is_paid: bool) -> IntentClassification:
        """Use LLM to classify user intent - SMART natural language understanding"""
        
        classification_prompt = f"""Classify this natural language request for a task management app.

User said: "{message}"

INTENT OPTIONS:
- "create" → User wants to ADD something (even if phrased casually like "need to", "should", "want to")
- "query" → User wants to VIEW something ("show me", "what are")
- "update" → User wants to CHANGE something
- "delete" → User wants to REMOVE something

ENTITY OPTIONS:
- "task" → Specific action/activity (one-time or recurring)
- "goal" → Long-term objective (weeks/months)
- "habit" → Daily routine to track

NATURAL LANGUAGE EXAMPLES:
✓ "need to complete my maths assignment today" → create + task
✓ "i should start cycling everyday" → create + task
✓ "want to build abs this month" → create + goal
✓ "remind me to drink water" → create + habit
✓ "what are my tasks" → query + task

Return ONLY JSON:
{{
  "intent": "create|query|update|delete",
  "entity_type": "task|goal|habit",
  "confidence": 0.0-1.0,
  "reasoning": "Why you chose this classification"
}}
"""
        
        # Use free tier LLM for classification (fast and cheap)
        intent_json = await llm_service.get_json_completion(classification_prompt, is_paid)
        
        return IntentClassification(**intent_json)
    
    async def _handle_create(self, intent: IntentClassification, message: str, user_id: str, is_paid: bool):
        """Handle creation of tasks, goals, or habits with optional clarification"""
        
        if intent.entity_type == 'task':
            # Use clarification-aware processing
            result = await task_service.process_with_clarification(message, user_id, is_paid)
            
            # Check if clarification is needed
            if result.get('needs_clarification'):
                return OrchestratorResponse(
                    intent='clarify',
                    success=True,
                    message=result.get('confirmation_message', 'Need more details'),
                    data={
                        'needs_clarification': True,
                        'questions': result.get('questions', []),
                        'original_message': result.get('original_message'),
                        'missing_info': result.get('missing_info', [])
                    }
                )
            
            confirmation = result.get('confirmation_message', f"Added {len(result.get('tasks', []))} task(s)")
            return OrchestratorResponse(
                intent='create',
                success=True,
                message=confirmation,
                data=result
            )
        
        elif intent.entity_type == 'goal':
            result = await task_service.create_goal_from_message(message, user_id, is_paid)
            confirmation = result.get('confirmation_message', f"Created goal: {result['goal']['title']}")
            return OrchestratorResponse(
                intent='create',
                success=True,
                message=confirmation,
                data=result
            )
        
        elif intent.entity_type == 'habit':
            result = await task_service.create_habit_from_message(message, user_id, is_paid)
            confirmation = result.get('confirmation_message', f"Created habit: {result['habit']['name']}")
            return OrchestratorResponse(
                intent='create',
                success=True,
                message=confirmation,
                data=result
            )
    
    async def _handle_query(self, intent: IntentClassification, message: str, user_id: str):
        """Handle queries for tasks, goals, or habits"""
        
        if intent.entity_type == 'task':
            result = await task_service.query_tasks(message, user_id)
            return OrchestratorResponse(
                intent='query',
                success=True,
                message=f"Found {len(result['results'])} task(s)",
                data=result
            )
        
        elif intent.entity_type == 'goal':
            result = await task_service.query_goals(user_id)
            return OrchestratorResponse(
                intent='query',
                success=True,
                message=f"Found {len(result['results'])} goal(s)",
                data=result
            )
        
        elif intent.entity_type == 'habit':
            result = await task_service.query_habits(user_id)
            return OrchestratorResponse(
                intent='query',
                success=True,
                message=f"Found {len(result['results'])} habit(s)",
                data=result
            )
    
    async def _handle_update(self, intent: IntentClassification, message: str, user_id: str, is_paid: bool):
        """Handle updates to tasks, goals, or habits"""
        
        result = await task_service.update_entity(intent.entity_type, message, user_id, is_paid)
        return OrchestratorResponse(
            intent='update',
            success=True,
            message="Updated successfully",
            data=result
        )
    
    async def _handle_delete(self, intent: IntentClassification, message: str, user_id: str, is_paid: bool):
        """Handle deletion of tasks, goals, or habits"""
        
        result = await task_service.delete_entity(intent.entity_type, message, user_id, is_paid)
        return OrchestratorResponse(
            intent='delete',
            success=True,
            message=f"Deleted {len(result['deleted_ids'])} item(s)",
            data=result
        )

orchestrator = SmartOrchestrator()
