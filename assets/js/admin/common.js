const index0Admin = (() => {
  const env = window.INDEX0_ENV || {};
  const apiBase = String(env.API_BASE_URL || '').replace(/\/$/, '');
  const supabase = window.index0Supabase;
  const ESCAPE_MAP = Object.freeze({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  });

  const isAdminPath = () => window.location.pathname.includes('/admin/');
  const loginHref = () => (isAdminPath() ? 'admin-login.html' : 'admin/admin-login.html');

  const safeNextPath = () => {
    const parts = window.location.pathname.split('/').filter(Boolean);
    if (isAdminPath()) {
      return parts.slice(-2).join('/');
    }
    return parts.slice(-1).join('/');
  };

  const safeReturnTo = () => {
    const base = safeNextPath();
    const candidate = `${base}${window.location.search || ''}${window.location.hash || ''}`;
    if (/^(admin\/)?[a-z0-9-]+\.html([?#][a-z0-9=&%_\\-]*)?$/i.test(candidate)) {
      return candidate;
    }
    return base;
  };

  const setStatus = (el, message, tone) => {
    if (!el) return;
    el.textContent = message;
    el.dataset.tone = tone || 'info';
  };

  const escapeHtml = (value) => {
    const text = String(value ?? '');
    return text.replace(/[&<>"']/g, (ch) => ESCAPE_MAP[ch] || ch);
  };

  const apiFetch = async (path, token, options = {}) => {
    if (!apiBase) throw new Error('API is not configured. Update assets/js/env.js.');
    const response = await fetch(`${apiBase}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      }
    });

    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(payload.detail || 'Request failed');
    }
    return payload;
  };

  const requireSession = async () => {
    if (!supabase) return null;
    const { data } = await supabase.auth.getSession();
    const session = data?.session || null;
    if (!session) {
      const returnTo = safeReturnTo();
      try {
        sessionStorage.setItem('index0_admin_return_to', returnTo);
      } catch (error) {
        // ignore
      }
      const next = encodeURIComponent(safeNextPath());
      window.location.href = `${loginHref()}?next=${next}`;
      return null;
    }
    return session;
  };

  const requireAdmin = async (session) => {
    if (!session) return false;
    try {
      await apiFetch('/admin/health', session.access_token);
      return true;
    } catch (error) {
      try {
        await supabase.auth.signOut();
      } catch (signOutError) {
        // ignore
      }
      window.location.href = loginHref();
      return false;
    }
  };

  const bindSignOut = () => {
    if (!supabase) return;
    document.querySelectorAll('[data-auth-signout]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        await supabase.auth.signOut();
        window.location.href = loginHref();
      });
    });
  };

  const hydrateEmail = async () => {
    if (!supabase) return null;
    const { data } = await supabase.auth.getSession();
    const session = data?.session || null;
    const email = session?.user?.email || 'Admin';
    document.querySelectorAll('[data-auth-email]').forEach((el) => (el.textContent = email));
    return session;
  };

  const takeReturnTo = () => {
    try {
      const value = sessionStorage.getItem('index0_admin_return_to');
      if (!value) return null;
      sessionStorage.removeItem('index0_admin_return_to');
      if (/^(admin\/)?[a-z0-9-]+\.html([?#][a-z0-9=&%_\\-]*)?$/i.test(value)) {
        return value;
      }
    } catch (error) {
      // ignore
    }
    return null;
  };

  const resolveNav = () => {
    if (!isAdminPath()) return;
    const current = window.location.pathname.split('/').pop();
    document.querySelectorAll('[data-admin-nav]').forEach((link) => {
      const href = link.getAttribute('href') || '';
      const isCurrent = href === current;
      if (isCurrent) {
        link.setAttribute('aria-current', 'page');
      } else {
        link.removeAttribute('aria-current');
      }
    });
  };

  return {
    apiBase,
    supabase,
    setStatus,
    apiFetch,
    escapeHtml,
    requireSession,
    requireAdmin,
    bindSignOut,
    hydrateEmail,
    takeReturnTo,
    resolveNav
  };
})();
