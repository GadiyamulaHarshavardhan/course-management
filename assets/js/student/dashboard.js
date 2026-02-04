const initStudentDashboard = () => {
  const root = document.querySelector('[data-student-dashboard]');
  if (!root) return;

  const nameEl = root.querySelector('[data-student-name]');
  const statusEl = root.querySelector('[data-dashboard-status]');

  const statEnrollmentsEl = root.querySelector('[data-stat-enrollments]');
  const statActiveEl = root.querySelector('[data-stat-active]');
  const statCertificatesEl = root.querySelector('[data-stat-certificates]');
  const statValidCertsEl = root.querySelector('[data-stat-valid-certificates]');

  const programsListEl = root.querySelector('[data-dashboard-programs]');
  const programsEmptyEl = root.querySelector('[data-dashboard-programs-empty]');
  const certificatesListEl = root.querySelector('[data-dashboard-certificates]');
  const certificatesEmptyEl = root.querySelector('[data-dashboard-certificates-empty]');

  const setStatus = (message, tone) => index0Student.setStatus(statusEl, message, tone);
  const esc = index0Student.escapeHtml;

  const badge = (label) => `<span class="badge">${esc(label)}</span>`;

  const statusBadge = (value) => {
    const v = String(value || 'unknown').toLowerCase();
    if (v === 'active') return `<span class="badge badge-success">Active</span>`;
    if (v === 'completed') return `<span class="badge badge-success">Completed</span>`;
    if (v === 'pending') return `<span class="badge badge-warning">Pending</span>`;
    if (v === 'revoked') return `<span class="badge badge-danger">Revoked</span>`;
    if (v === 'valid') return `<span class="badge badge-success">Valid</span>`;
    return `<span class="badge">${esc(value || 'Unknown')}</span>`;
  };

  const renderPrograms = (enrollments) => {
    if (!programsListEl) return;
    if (!enrollments.length) {
      if (programsEmptyEl) programsEmptyEl.classList.remove('hidden');
      programsListEl.innerHTML = '';
      return;
    }

    if (programsEmptyEl) programsEmptyEl.classList.add('hidden');

    const top = enrollments.slice(0, 6);
    programsListEl.innerHTML = top.map((enrollment) => {
      const program = enrollment.program || {};
      const duration = program.duration_weeks ? `${program.duration_weeks} weeks` : '--';
      const detailHref = `program-detail.html?program_id=${encodeURIComponent(enrollment.program_id || program.id || '')}`;

      return `
        <a class="portal-row" href="${detailHref}">
          <div class="portal-row-main">
            <div class="portal-row-title">${esc(program.name || 'Program')}</div>
            <div class="portal-row-meta">
              ${badge(index0Student.formatType(program.program_type))}
              <span class="mono">${esc(program.program_code || '')}</span>
              <span>${duration}</span>
              <span>${esc(program.delivery_mode || '--')}</span>
            </div>
          </div>
          <div class="portal-row-side">
            ${statusBadge(enrollment.status)}
          </div>
        </a>
      `;
    }).join('');
  };

  const renderCertificates = (certificates) => {
    if (!certificatesListEl) return;
    if (!certificates.length) {
      if (certificatesEmptyEl) certificatesEmptyEl.classList.remove('hidden');
      certificatesListEl.innerHTML = '';
      return;
    }

    if (certificatesEmptyEl) certificatesEmptyEl.classList.add('hidden');

    const top = certificates.slice(0, 6);
    certificatesListEl.innerHTML = top.map((cert) => {
      const viewHref = `certificate-view.html?certificate_id=${encodeURIComponent(cert.certificate_id)}`;
      return `
        <a class="portal-row" href="${viewHref}">
          <div class="portal-row-main">
            <div class="portal-row-title">${esc(cert.program_name || 'Certificate')}</div>
            <div class="portal-row-meta">
              <span class="mono">${esc(cert.certificate_id)}</span>
              <span>Issued on ${index0Student.formatDate(cert.issued_at)}</span>
            </div>
          </div>
          <div class="portal-row-side">
            ${statusBadge(cert.status)}
          </div>
        </a>
      `;
    }).join('');
  };

  const run = async () => {
    setStatus('Loading your workspace...', 'info');
    const session = await index0Student.requireSession();
    if (!session) return;

    if (nameEl) {
      nameEl.textContent = index0Student.studentNameFromSession(session);
    }

    try {
      const [enrollmentsPayload, certificatesPayload] = await Promise.all([
        index0Student.apiFetch('/enrollments', session.access_token),
        index0Student.apiFetch('/certificates', session.access_token)
      ]);

      const enrollments = enrollmentsPayload.enrollments || [];
      const certificates = certificatesPayload.certificates || [];

      const activeEnrollments = enrollments.filter((e) => String(e.status || '').toLowerCase() === 'active').length;
      const validCertificates = certificates.filter((c) => String(c.status || '').toLowerCase() === 'valid').length;

      if (statEnrollmentsEl) statEnrollmentsEl.textContent = String(enrollments.length);
      if (statActiveEl) statActiveEl.textContent = String(activeEnrollments);
      if (statCertificatesEl) statCertificatesEl.textContent = String(certificates.length);
      if (statValidCertsEl) statValidCertsEl.textContent = String(validCertificates);

      renderPrograms(enrollments);
      renderCertificates(certificates);

      setStatus('Dashboard ready.', 'success');
    } catch (error) {
      setStatus(error.message || 'Unable to load student data.', 'error');
    }
  };

  run();
};

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initStudentDashboard);
} else {
  initStudentDashboard();
}
