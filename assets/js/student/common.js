const index0Student = (() => {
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

  const isStudentPath = () => window.location.pathname.includes('/student/');
  const loginHref = () => (isStudentPath() ? '../login.html' : 'login.html');

  const safeNextPath = () => {
    const parts = window.location.pathname.split('/').filter(Boolean);
    // Prefer "student/<page>.html" if we're inside the student portal.
    if (isStudentPath()) {
      return parts.slice(-2).join('/');
    }
    return parts.slice(-1).join('/');
  };

  const safeReturnTo = () => {
    const base = safeNextPath();
    const candidate = `${base}${window.location.search || ''}${window.location.hash || ''}`;
    // Only allow local HTML pages with conservative query/hash characters.
    if (/^(student\/)?[a-z0-9-]+\.html([?#][a-z0-9=&%_\\-]*)?$/i.test(candidate)) {
      return candidate;
    }
    return base;
  };

  const requireSession = async () => {
    if (!supabase) return null;
    const { data } = await supabase.auth.getSession();
    const session = data?.session || null;
    if (!session) {
      const returnTo = safeReturnTo();
      try {
        sessionStorage.setItem('index0_return_to', returnTo);
      } catch (error) {
        // Ignore storage failures.
      }
      const next = encodeURIComponent(safeNextPath());
      window.location.href = `${loginHref()}?next=${next}`;
      return null;
    }
    return session;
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

  const formatType = (value) => {
    if (!value) return 'Program';
    return value.charAt(0).toUpperCase() + value.slice(1);
  };

  const formatDate = (value) => {
    if (!value) return '--';
    return String(value).split('T')[0];
  };

  const formatPrice = (value) => {
    const price = Number(value || 0);
    if (!price) return 'Free';
    return `₹${price.toLocaleString('en-IN')}`;
  };

  const studentNameFromSession = (session) => {
    const name = session?.user?.user_metadata?.full_name;
    if (name && String(name).trim()) return String(name).trim();
    const email = session?.user?.email || '';
    if (email.includes('@')) return email.split('@')[0];
    return 'Student';
  };

  const copyText = async (value) => {
    const text = String(value || '');
    if (!text) return false;
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (error) {
      return false;
    }
  };

  return {
    apiBase,
    supabase,
    requireSession,
    setStatus,
    apiFetch,
    escapeHtml,
    formatType,
    formatDate,
    formatPrice,
    studentNameFromSession,
    copyText,
    loginHref
  };
})();
