from functools import lru_cache
import os
from dotenv import load_dotenv

load_dotenv()

class Settings:
    def __init__(self) -> None:
        self.supabase_url = os.getenv("SUPABASE_URL", "").strip()
        self.supabase_anon_key = os.getenv("SUPABASE_ANON_KEY", "").strip()
        self.supabase_service_role_key = os.getenv("SUPABASE_SERVICE_ROLE_KEY", "").strip()
        self.supabase_jwt_secret = os.getenv("SUPABASE_JWT_SECRET", "").strip()
        self.razorpay_key_id = os.getenv("RAZORPAY_KEY_ID", "").strip()
        self.razorpay_key_secret = os.getenv("RAZORPAY_KEY_SECRET", "").strip()
        self.app_env = os.getenv("APP_ENV", "development").strip()
        origins = os.getenv("ALLOWED_ORIGINS", "").strip()
        self.allowed_origins = [o.strip() for o in origins.split(",") if o.strip()]

    def validate(self) -> None:
        missing = []
        if not self.supabase_url:
            missing.append("SUPABASE_URL")
        if not self.supabase_service_role_key:
            missing.append("SUPABASE_SERVICE_ROLE_KEY")
        if missing:
            raise RuntimeError(f"Missing required environment variables: {', '.join(missing)}")


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    return Settings()
