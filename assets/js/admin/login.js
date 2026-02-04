const initAdminLogin = () => {
  const root = document.querySelector('[data-admin-login]');
  if (!root) return;

  const supabase = window.index0Supabase;
  const env = window.INDEX0_ENV || {};
  const apiBase = String(env.API_BASE_URL || '').replace(/\/$/, '');

  const form = root.querySelector('[data-admin-login-form]');
  const statusEl = root.querySelector('[data-admin-login-status]');
  const resendBtn = root.querySelector('[data-admin-login-resend]');
  const providerButtons = root.querySelectorAll('[data-auth-provider]');

  const setStatus = (message, tone) => {
    if (!statusEl) return;
    statusEl.textContent = message;
    statusEl.dataset.tone = tone || 'info';
  };

  const toggleResend = (show) => {
    if (!resendBtn) return;
    resendBtn.classList.toggle('hidden', !show);
  };

  const normalizeDestination = (value) => {
    const raw = String(value || '').trim();
    if (!raw) return 'admin-dashboard.html';
    // If a stored path includes "admin/", strip it because we're already in /admin/.
    if (raw.startsWith('admin/')) return raw.slice('admin/'.length);
    return raw;
  };

  const safeNext = () => {
    const params = new URLSearchParams(window.location.search);
    const next = params.get('next');
    if (next && /^[a-z0-9-]+\\.html$/i.test(next)) return next;
    return null;
  };

  const returnTo = () => normalizeDestination(index0Admin.takeReturnTo() || safeNext() || 'admin-dashboard.html');

  const checkAdmin = async (session) => {
    if (!session || !apiBase) return false;
    const response = await fetch(`${apiBase}/admin/health`, {
      headers: {
        Authorization: `Bearer ${session.access_token}`
      }
    });
    return response.ok;
  };

  const redirectIfSession = async () => {
    if (!supabase) return;
    const { data } = await supabase.auth.getSession();
    const session = data?.session || null;
    if (!session) return;

    setStatus('Checking admin access...', 'info');
    const ok = await checkAdmin(session);
    if (ok) {
      window.location.href = returnTo();
      return;
    }

    await supabase.auth.signOut();
    setStatus('Admin access required. Use an admin account.', 'error');
  };

  if (!supabase) {
    setStatus('Supabase is not configured. Update assets/js/env.js.', 'error');
    return;
  }

  redirectIfSession();

  if (form) {
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      toggleResend(false);
      setStatus('Signing in...', 'info');

      const formData = new FormData(form);
      const email = String(formData.get('email') || '').trim();
      const password = String(formData.get('password') || '').trim();

      if (!email || !password) {
        setStatus('Email and password are required.', 'error');
        return;
      }

      try {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;

        const { data } = await supabase.auth.getSession();
        const session = data?.session || null;
        const ok = await checkAdmin(session);
        if (!ok) {
          await supabase.auth.signOut();
          setStatus('Admin access required for this portal.', 'error');
          return;
        }

        setStatus('Admin access confirmed. Redirecting...', 'success');
        window.location.href = returnTo();
      } catch (error) {
        const message = error?.message || 'Authentication failed.';
        setStatus(message, 'error');
        if (message.toLowerCase().includes('email not confirmed')) {
          toggleResend(true);
        }
      }
    });
  }

  if (resendBtn && form) {
    resendBtn.addEventListener('click', async () => {
      const emailInput = form.querySelector('input[name=\"email\"]');
      const email = String(emailInput?.value || '').trim();
      if (!email) {
        setStatus('Enter your email to resend confirmation.', 'error');
        return;
      }

      setStatus('Sending confirmation email...', 'info');
      const { error } = await supabase.auth.resend({ type: 'signup', email });
      if (error) {
        setStatus(error.message || 'Unable to resend confirmation.', 'error');
        return;
      }

      setStatus('Confirmation email sent. Check your inbox.', 'success');
      toggleResend(false);
    });
  }

  if (providerButtons.length) {
    providerButtons.forEach((button) => {
      button.addEventListener('click', async () => {
        const provider = button.dataset.authProvider;
        if (!provider) return;
        setStatus('Redirecting to provider...', 'info');

        const redirectTo = (() => {
          try {
            return new URL('admin/admin-dashboard.html', window.location.origin).toString();
          } catch (err) {
            return undefined;
          }
        })();

        const { error } = await supabase.auth.signInWithOAuth({
          provider,
          options: {
            redirectTo
          }
        });

        if (error) {
          setStatus(error.message || 'OAuth sign-in failed.', 'error');
        }
      });
    });
  }
};

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initAdminLogin);
} else {
  initAdminLogin();
}
