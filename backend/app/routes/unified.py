from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from app.services.orchestrator import orchestrator
from app.utils.logger import logger

router = APIRouter()

class UnifiedRequest(BaseModel):
    """Single request model for all user interactions"""
    message: str
    user_id: str
    is_paid_user: bool = False

@router.post("/")
async def unified_chat(request: UnifiedRequest):
    """
    Unified endpoint for ALL user requests:
    - Create tasks/goals/habits
    - Query data
    - Update entities
    - Delete entities
    
    The orchestrator classifies intent and routes appropriately.
    """
    try:
        logger.info(f"\n{'='*60}")
        logger.info(f"📨 UNIFIED CHAT REQUEST")
        logger.info(f"User: {request.user_id}")
        logger.info(f"Message: {request.message}")
        logger.info(f"Tier: {'💎 PAID' if request.is_paid_user else '🆓 FREE'}")
        logger.info(f"{'='*60}")
        
        # Orchestrator handles everything
        result = await orchestrator.process_request(
            request.message,
            request.user_id,
            request.is_paid_user
        )
        
        logger.info(f"✅ UNIFIED CHAT COMPLETE: {result.intent} - {result.message}")
        logger.info(f"{'='*60}\n")
        
        return result
        
    except Exception as e:
        logger.error(f"\n{'='*60}")
        logger.error(f"❌ UNIFIED CHAT ERROR: {str(e)}")
        logger.error(f"{'='*60}\n")
        raise HTTPException(status_code=500, detail=str(e))
