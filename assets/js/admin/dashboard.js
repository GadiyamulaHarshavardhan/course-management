const initAdminDashboard = () => {
  const root = document.querySelector('[data-admin-dashboard]');
  if (!root) return;

  index0Admin.bindSignOut();
  index0Admin.resolveNav();

  const statusEl = root.querySelector('[data-admin-status]');
  const statStudentsEl = root.querySelector('[data-metric-students]');
  const statProgramsEl = root.querySelector('[data-metric-programs]');
  const statIssuedEl = root.querySelector('[data-metric-issued]');
  const statRevokedEl = root.querySelector('[data-metric-revoked]');

  const setStatus = (message, tone) => index0Admin.setStatus(statusEl, message, tone);

  const run = async () => {
    setStatus('Loading governance metrics...', 'info');

    const session = await index0Admin.requireSession();
    if (!session) return;

    await index0Admin.hydrateEmail();
    const ok = await index0Admin.requireAdmin(session);
    if (!ok) return;

    try {
      const [studentsPayload, programsPayload, certificatesPayload] = await Promise.all([
        index0Admin.apiFetch('/admin/students', session.access_token),
        index0Admin.apiFetch('/admin/programs', session.access_token),
        index0Admin.apiFetch('/admin/certificates', session.access_token)
      ]);

      const students = studentsPayload.students || [];
      const programs = programsPayload.programs || [];
      const certificates = certificatesPayload.certificates || [];

      const activePrograms = programs.filter((p) => Boolean(p.is_active)).length;
      const revokedCertificates = certificates.filter((c) => String(c.status || '').toLowerCase() === 'revoked').length;

      if (statStudentsEl) statStudentsEl.textContent = String(students.length);
      if (statProgramsEl) statProgramsEl.textContent = String(activePrograms);
      if (statIssuedEl) statIssuedEl.textContent = String(certificates.length);
      if (statRevokedEl) statRevokedEl.textContent = String(revokedCertificates);

      setStatus('Admin access confirmed. Metrics updated.', 'success');
    } catch (error) {
      setStatus(error.message || 'Unable to load admin metrics.', 'error');
    }
  };

  run();
};

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initAdminDashboard);
} else {
  initAdminDashboard();
}
