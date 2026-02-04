const initSession = () => {
  const supabase = window.index0Supabase;
  const env = window.INDEX0_ENV || {};
  const apiBase = (env.API_BASE_URL || '').replace(/\/$/, '');
  const guestEls = document.querySelectorAll('[data-auth-guest]');
  const userEls = document.querySelectorAll('[data-auth-user]');
  const adminEls = document.querySelectorAll('[data-admin-only]');
  const emailEls = document.querySelectorAll('[data-auth-email]');
  const signOutButtons = document.querySelectorAll('[data-auth-signout]');

  const resolvePath = (path) => {
    const inStudent = window.location.pathname.includes('/student/');
    if (inStudent && !path.startsWith('../') && !path.startsWith('http')) {
      return `../${path}`;
    }
    return path;
  };

  const setVisibility = (elements, isVisible) => {
    elements.forEach((el) => {
      if (isVisible) {
        el.classList.remove('hidden', 'md:hidden');
      } else {
        el.classList.add('hidden', 'md:hidden');
      }
    });
  };

  const showGuest = () => {
    setVisibility(guestEls, true);
    setVisibility(userEls, false);
    setVisibility(adminEls, false);
  };

  const showUser = (email) => {
    setVisibility(guestEls, false);
    setVisibility(userEls, true);
    emailEls.forEach((el) => {
      el.textContent = email || 'Student';
    });
  };

  const showAdmin = () => {
    setVisibility(adminEls, true);
  };

  if (!supabase) {
    showGuest();
    return;
  }

  signOutButtons.forEach((button) => {
    button.addEventListener('click', async () => {
      await supabase.auth.signOut();
      window.location.href = resolvePath('login.html');
    });
  });

  const run = async () => {
    const { data } = await supabase.auth.getSession();
    const session = data?.session;

    if (!session) {
      showGuest();
      return;
    }

    if (!apiBase) {
      showUser(session.user?.email);
      return;
    }

    try {
      const response = await fetch(`${apiBase}/me`, {
        headers: {
          Authorization: `Bearer ${session.access_token}`
        }
      });

      if (!response.ok) {
        throw new Error('Unauthorized');
      }

      const profile = await response.json();
      showUser(profile.email || session.user?.email);
      try {
        const adminResponse = await fetch(`${apiBase}/admin/health`, {
          headers: {
            Authorization: `Bearer ${session.access_token}`
          }
        });
        if (adminResponse.ok) {
          showAdmin();
        }
      } catch (error) {
        // Non-admin or unavailable; keep admin elements hidden.
      }
    } catch (error) {
      showGuest();
    }
  };

  run();
};

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initSession);
} else {
  initSession();
}
