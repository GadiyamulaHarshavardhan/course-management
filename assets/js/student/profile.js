const initStudentProfile = () => {
  const root = document.querySelector('[data-student-profile]');
  if (!root) return;

  const supabase = index0Student.supabase;
  const statusEl = root.querySelector('[data-profile-status]');
  const form = root.querySelector('[data-profile-form]');
  const emailEl = root.querySelector('[data-profile-email]');
  const nameEl = root.querySelector('[data-profile-name]');
  const institutionEl = root.querySelector('[data-profile-institution]');

  const setStatus = (message, tone) => index0Student.setStatus(statusEl, message, tone);

  if (!supabase) {
    setStatus('Supabase is not configured. Update assets/js/env.js.', 'error');
    return;
  }

  const run = async () => {
    setStatus('Loading profile...', 'info');
    const session = await index0Student.requireSession();
    if (!session) return;

    if (emailEl) emailEl.value = session.user?.email || '';
    if (nameEl) nameEl.value = session.user?.user_metadata?.full_name || '';
    if (institutionEl) institutionEl.value = session.user?.user_metadata?.institution || '';
    setStatus('Profile loaded.', 'success');
  };

  if (form) {
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      setStatus('Saving...', 'info');

      const fullName = String(nameEl?.value || '').trim();
      const institution = String(institutionEl?.value || '').trim();

      try {
        const { error } = await supabase.auth.updateUser({
          data: {
            full_name: fullName,
            institution
          }
        });
        if (error) throw error;
        setStatus('Profile updated.', 'success');
      } catch (error) {
        setStatus(error.message || 'Unable to update profile.', 'error');
      }
    });
  }

  run();
};

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initStudentProfile);
} else {
  initStudentProfile();
}
