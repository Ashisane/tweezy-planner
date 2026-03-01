from fastapi import APIRouter, HTTPException
from app.models.llm_models import ChatRequest, ChatResponse
from app.services.llm_service import llm_service
from app.utils.logger import logger

router = APIRouter()

@router.post("/", response_model=ChatResponse)
async def chat(request: ChatRequest):
    """
    Process natural language input and return structured task decomposition.
    Free tier users: Uses Groq → OpenRouter → Gemini fallback chain.
    Paid tier users: Uses dedicated Gemini with user's credits.
    """
    try:
        logger.info("\n" + "="*60)
        logger.info(f"📨 NEW CHAT REQUEST from user: {request.user_id}")
        logger.info(f"Message: {request.message[:100]}...")
        logger.info("="*60)
        
        # TODO: Get is_paid_user from user's subscription status in database
        # For now, check context for testing
        is_paid_user = request.context.get('is_paid_user', False)
        logger.info(f"User tier: {'💎 PAID' if is_paid_user else '🆓 FREE'}")
        
        decomposition, model_used, fallback, response_time = await llm_service.process_message(
            request, is_paid_user=is_paid_user
        )
        
        logger.info("\n" + "="*60)
        logger.info(f"✅ CHAT COMPLETE: model={model_used}, fallback={fallback}, time={response_time}ms")
        logger.info(f"Tasks generated: {len(decomposition.daily_tasks)}")
        logger.info("="*60 + "\n")
        
        return ChatResponse(
            response=decomposition,
            model_used=model_used,
            fallback_triggered=fallback,
            response_time_ms=response_time
        )
    except Exception as e:
        logger.error("\n" + "="*60)
        logger.error(f"❌ CHAT ERROR: {str(e)}")
        logger.error("="*60 + "\n")
        raise HTTPException(status_code=500, detail=f"LLM processing failed: {str(e)}")
