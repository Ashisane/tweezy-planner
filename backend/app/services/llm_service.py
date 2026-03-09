"""
LLM Service - USES VERIFIED WORKING FREE MODELS
Tested: nvidia/nemotron-nano-9b-v2:free, google/gemma-3n-e2b-it:free, z-ai/glm-4.5-air:free
"""
import httpx
import json
import time
from app.config import settings
from app.utils.logger import logger
from groq import Groq

# Initialize Groq (still using for intent classification - it works there)
groq_client = Groq(api_key=settings.groq_api_key)

# OpenRouter config
OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions"
openrouter_headers = {
    "Authorization": f"Bearer {settings.openrouter_api_key}",
    "Content-Type": "application/json"
}

# VERIFIED WORKING free models (tested Feb 4, 2026)
FREE_MODELS = [
    "nvidia/nemotron-nano-9b-v2:free",       # Fast, good instruction-following
    "google/gemma-3n-e2b-it:free",           # Good backup
    "z-ai/glm-4.5-air:free",                 # Another good option
    "tngtech/deepseek-r1t2-chimera:free",    # DeepSeek variant
    "nvidia/nemotron-3-nano-30b-a3b:free",   # Larger NVIDIA model
]


class LLMService:
    """LLM service with verified working free models"""
    
    async def get_json_completion(self, prompt: str, is_paid: bool = False) -> dict:
        """
        Get JSON completion using VERIFIED working free models
        Fallback chain: OpenRouter models → Groq
        """
        start_time = time.time()
        
        # Try each free model in order
        for model_id in FREE_MODELS:
            try:
                async with httpx.AsyncClient(timeout=30.0) as client:
                    response = await client.post(
                        OPENROUTER_URL,
                        headers=openrouter_headers,
                        json={
                            "model": model_id,
                            "messages": [{"role": "user", "content": prompt}],
                            "temperature": 0.1
                        }
                    )
                    
                    if response.status_code == 200:
                        data = response.json()
                        content = data['choices'][0]['message']['content']
                        
                        # Clean markdown if present
                        clean_content = content
                        if "```" in content:
                            parts = content.split("```")
                            for part in parts:
                                if "{" in part:
                                    clean_content = part.strip()
                                    if clean_content.startswith("json"):
                                        clean_content = clean_content[4:].strip()
                                    break
                        
                        result = json.loads(clean_content)
                        elapsed = int((time.time() - start_time) * 1000)
                        logger.info(f"✅ JSON completion succeeded ({model_id}) in {elapsed}ms")
                        return result
                    else:
                        logger.warning(f"❌ {model_id} failed: HTTP {response.status_code}")
                        continue
                        
            except json.JSONDecodeError as e:
                logger.warning(f"❌ {model_id} JSON parse error: {str(e)[:50]}")
                continue
            except Exception as e:
                logger.warning(f"❌ {model_id} error: {str(e)[:100]}")
                continue
        
        # Final fallback: Groq
        logger.info("ℹ️ All OpenRouter models failed, trying Groq...")
        try:
            response = groq_client.chat.completions.create(
                model="llama-3.3-70b-versatile",
                messages=[{"role": "user", "content": prompt}],
                temperature=0.2,
                response_format={"type": "json_object"}
            )
            result = json.loads(response.choices[0].message.content)
            logger.info(f"✅ JSON completion succeeded (Groq fallback)")
            return result
        except Exception as e:
            logger.error(f"❌ All models failed: {str(e)}")
            raise


llm_service = LLMService()
