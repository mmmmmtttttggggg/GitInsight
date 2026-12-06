from supabase import create_client, Client
from config import settings

# Single Supabase client instance reused across entire app
# Uses SERVICE KEY (not anon key) — gives full DB access
# Never expose service key to frontend
supabase: Client = create_client(
    settings.SUPABASE_URL,
    settings.SUPABASE_SERVICE_KEY
)