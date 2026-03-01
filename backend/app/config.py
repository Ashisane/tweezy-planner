from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    # Supabase
    supabase_url: str
    supabase_key: str
    supabase_service_key: str
    
    # LLMs (Free APIs)
    groq_api_key: str
    openrouter_api_key: str
    gemini_api_key: str
    
    # App
    environment: str = "development"
    
    class Config:
        env_file = ".env"

settings = Settings()
