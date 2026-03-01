"""
Supabase client configuration
"""
from supabase import create_client, Client
from app.config import settings

# Initialize Supabase client with service role key (bypasses RLS)
# This is safe for server-side operations
supabase: Client = create_client(
    settings.supabase_url,
    settings.supabase_service_key  # Using service role key for backend
)
