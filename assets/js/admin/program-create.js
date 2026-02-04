const initAdminProgramCreate = () => {
  const root = document.querySelector('[data-admin-program-create]');
  if (!root) return;

  index0Admin.bindSignOut();
  index0Admin.resolveNav();

  const statusEl = root.querySelector('[data-program-create-status]');
  const form = root.querySelector('[data-program-create-form]');
  const headingEl = root.querySelector('[data-program-create-heading]');
  const noteEl = root.querySelector('[data-program-create-note]');

  const setStatus = (message, tone) => index0Admin.setStatus(statusEl, message, tone);

  const programId = new URLSearchParams(window.location.search).get('program_id');

  const fill = (program) => {
    if (!form || !program) return;
    const map = {
      name: program.name,
      program_code: program.program_code,
      program_type: program.program_type,
      duration_weeks: program.duration_weeks ?? '',
      delivery_mode: program.delivery_mode ?? '',
      description: program.description ?? '',
      price_inr: program.price_inr ?? 0,
      is_active: String(Boolean(program.is_active))
    };
    Object.entries(map).forEach(([key, value]) => {
      const el = form.querySelector(`[name=\"${key}\"]`);
      if (el) el.value = String(value ?? '');
    });
  };

  const collectPayload = () => {
    const formData = new FormData(form);
    const payload = Object.fromEntries(formData.entries());
    if (payload.duration_weeks !== '') payload.duration_weeks = Number(payload.duration_weeks);
    if (payload.price_inr !== '') payload.price_inr = Number(payload.price_inr);
    payload.is_active = String(payload.is_active) === 'true';
    return payload;
  };

  const run = async () => {
    setStatus('Preparing form...', 'info');

    const session = await index0Admin.requireSession();
    if (!session) return;

    await index0Admin.hydrateEmail();
    const ok = await index0Admin.requireAdmin(session);
    if (!ok) return;

    if (!form) return;

    if (programId) {
      if (headingEl) headingEl.textContent = 'Edit program';
      if (noteEl) noteEl.textContent = 'Edits apply immediately. Archived programs are hidden from students.';

      try {
        const programsPayload = await index0Admin.apiFetch('/admin/programs', session.access_token);
        const program = (programsPayload.programs || []).find((p) => p.id === programId);
        if (!program) {
          setStatus('Program not found.', 'error');
          return;
        }
        fill(program);
        setStatus('Program loaded. Ready to update.', 'success');
      } catch (error) {
        setStatus(error.message || 'Unable to load program.', 'error');
      }
    } else {
      setStatus('Ready to create a new program.', 'success');
    }

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      setStatus(programId ? 'Updating program...' : 'Creating program...', 'info');

      const payload = collectPayload();

      try {
        if (programId) {
          await index0Admin.apiFetch(`/admin/programs/${encodeURIComponent(programId)}`, session.access_token, {
            method: 'PUT',
            body: JSON.stringify(payload)
          });
          setStatus('Program updated.', 'success');
        } else {
          await index0Admin.apiFetch('/admin/programs', session.access_token, {
            method: 'POST',
            body: JSON.stringify(payload)
          });
          setStatus('Program created.', 'success');
        }

        setTimeout(() => {
          window.location.href = 'admin-programs.html';
        }, 450);
      } catch (error) {
        setStatus(error.message || 'Unable to save program.', 'error');
      }
    });
  };

  run();
};

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initAdminProgramCreate);
} else {
  initAdminProgramCreate();
}
