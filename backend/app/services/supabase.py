import httpx
from supabase import create_client, Client
from app.core.config import get_settings

try:
    from supabase.lib.client_options import SyncClientOptions as _ClientOptions
except ImportError:
    try:
        from supabase.lib.client_options import ClientOptions as _ClientOptions  # type: ignore
    except ImportError:
        _ClientOptions = None

_settings = get_settings()

_supabase: Client | None = None


def get_supabase_admin() -> Client:
    global _supabase
    if _supabase is None:
        if not _settings.supabase_url or not _settings.supabase_service_role_key:
            raise RuntimeError("Supabase admin client is not configured.")
        httpx_client = httpx.Client(http2=False, timeout=httpx.Timeout(30.0))
        options = None
        if _ClientOptions is not None:
            options = _ClientOptions(
                auto_refresh_token=False,
                persist_session=False,
                httpx_client=httpx_client
            )
            _supabase = create_client(_settings.supabase_url, _settings.supabase_service_role_key, options)
        else:
            _supabase = create_client(_settings.supabase_url, _settings.supabase_service_role_key)
    return _supabase
