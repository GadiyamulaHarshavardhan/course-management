window.index0Supabase = (() => {
  if (!window.supabase || !window.supabase.createClient) {
    console.warn("Supabase client library not loaded.");
    return null;
  }

  const env = window.INDEX0_ENV || {};
  const url = env.SUPABASE_URL;
  const key = env.SUPABASE_ANON_KEY;

  if (!url || !key) {
    console.warn("Supabase environment variables are missing.");
    return null;
  }

  return window.supabase.createClient(url, key, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true
    }
  });
})();
