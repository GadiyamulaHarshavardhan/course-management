const initAuth = () => {
  const supabase = window.index0Supabase;
  const statusEl = document.querySelector('[data-auth-status]');
  const providerButtons = document.querySelectorAll('[data-auth-provider]');

  if (!supabase) {
    if (statusEl) {
      statusEl.textContent = 'Supabase is not configured. Update assets/js/env.js.';
      statusEl.dataset.tone = 'error';
    }
    return;
  }

  const form = document.querySelector('[data-auth-form]');
  const emailEl = document.querySelector('[data-auth-email]');
  const signOutBtn = document.querySelector('[data-auth-signout]');
  const guardEl = document.querySelector('[data-auth-guard]');
  const resendBtn = document.querySelector('[data-auth-resend]');
  const env = window.INDEX0_ENV || {};
  const apiBase = (env.API_BASE_URL || '').replace(/\/$/, '');

  const setStatus = (message, tone) => {
    if (!statusEl) return;
    statusEl.textContent = message;
    statusEl.dataset.tone = tone || 'info';
  };

  const toggleResend = (show) => {
    if (!resendBtn) return;
    if (show) {
      resendBtn.classList.remove('hidden');
    } else {
      resendBtn.classList.add('hidden');
    }
  };

  const redirectTo = () => {
    const params = new URLSearchParams(window.location.search);
    const next = params.get('next');
    if (next && /^(student\/)?[a-z0-9-]+\.html$/i.test(next)) {
      return next;
    }
    return 'student/dashboard.html';
  };

  const takeReturnTo = () => {
    try {
      const value = sessionStorage.getItem('index0_return_to');
      if (!value) return null;
      sessionStorage.removeItem('index0_return_to');
      if (/^(student\/)?[a-z0-9-]+\.html([?#][a-z0-9=&%_\\-]*)?$/i.test(value)) {
        return value;
      }
    } catch (error) {
      // ignore
    }
    return null;
  };

  const oauthRedirectTo = () => {
    try {
      return new URL('student/dashboard.html', window.location.href).toString();
    } catch (error) {
      return undefined;
    }
  };

  const hydrateSession = async () => {
    const { data } = await supabase.auth.getSession();
    const session = data?.session;
    if (emailEl) {
      emailEl.textContent = session?.user?.email || 'Student';
    }
    return session;
  };

  const resolvePostLoginRedirect = async (session) => {
    const fallback = takeReturnTo() || redirectTo();
    if (!session || !apiBase) return fallback;

    try {
      const response = await fetch(`${apiBase}/admin/health`, {
        headers: {
          Authorization: `Bearer ${session.access_token}`
        }
      });
      if (response.ok) {
        return 'admin/admin-dashboard.html';
      }
    } catch (error) {
      // If admin check fails, default to student dashboard.
    }

    return fallback;
  };

  if (signOutBtn) {
    signOutBtn.addEventListener('click', async () => {
      await supabase.auth.signOut();
      window.location.href = 'login.html';
    });
  }

  if (guardEl) {
    hydrateSession().then((session) => {
      if (!session) {
        const next = encodeURIComponent('student/dashboard.html');
        window.location.href = `login.html?next=${next}`;
      }
    });
  }

  if (form) {
    hydrateSession().then((session) => {
      if (session) {
        resolvePostLoginRedirect(session).then((destination) => {
          window.location.href = destination;
        });
      }
    });

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      setStatus('Processing...', 'info');
      toggleResend(false);

      const formData = new FormData(form);
      const email = String(formData.get('email') || '').trim();
      const password = String(formData.get('password') || '').trim();
      const mode = form.dataset.mode;

      if (!email || !password) {
        setStatus('Email and password are required.', 'error');
        return;
      }

      try {
        if (mode === 'signup') {
          const fullName = String(formData.get('fullName') || '').trim();
          const institution = String(formData.get('institution') || '').trim();
          const confirmPassword = String(formData.get('confirmPassword') || '').trim();

          if (password.length < 8) {
            setStatus('Use a password with at least 8 characters.', 'error');
            return;
          }

          if (password !== confirmPassword) {
            setStatus('Passwords do not match.', 'error');
            return;
          }

          const { error } = await supabase.auth.signUp({
            email,
            password,
            options: {
              data: {
                full_name: fullName,
                institution
              }
            }
          });

          if (error) throw error;

          setStatus('Account created. Check your email for confirmation if required.', 'success');
          form.reset();
          return;
        }

        const { error } = await supabase.auth.signInWithPassword({
          email,
          password
        });

        if (error) throw error;

        setStatus('Signed in. Redirecting...', 'success');
        const { data } = await supabase.auth.getSession();
        const session = data?.session;
        const destination = await resolvePostLoginRedirect(session);
        window.location.href = destination;
      } catch (error) {
        const message = (error && error.message) ? error.message : 'Authentication failed.';
        setStatus(message, 'error');

        if (message.toLowerCase().includes('email not confirmed')) {
          toggleResend(true);
        }
      }
    });
  }

  if (resendBtn && form) {
    resendBtn.addEventListener('click', async () => {
      const emailInput = form.querySelector('input[name="email"]');
      const email = String(emailInput?.value || '').trim();
      if (!email) {
        setStatus('Enter your email to resend confirmation.', 'error');
        return;
      }

      setStatus('Sending confirmation email...', 'info');

      const { error } = await supabase.auth.resend({
        type: 'signup',
        email
      });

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

        const { error } = await supabase.auth.signInWithOAuth({
          provider,
          options: {
            redirectTo: oauthRedirectTo()
          }
        });

        if (error) {
          setStatus(error.message || 'OAuth sign-in failed.', 'error');
        }
      });
    });
  }

  hydrateSession();
};

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initAuth);
} else {
  initAuth();
}
