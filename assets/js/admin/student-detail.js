const initAdminStudentDetail = () => {
  const root = document.querySelector('[data-admin-student-detail]');
  if (!root) return;

  index0Admin.bindSignOut();
  index0Admin.resolveNav();

  const statusEl = root.querySelector('[data-student-detail-status]');
  const nameEl = root.querySelector('[data-student-name]');
  const emailEl = root.querySelector('[data-student-email]');
  const institutionEl = root.querySelector('[data-student-institution]');
  const joinedEl = root.querySelector('[data-student-joined]');
  const enrollmentsEl = root.querySelector('[data-student-enrollments]');
  const enrollmentsEmptyEl = root.querySelector('[data-student-enrollments-empty]');
  const certificatesEl = root.querySelector('[data-student-certificates]');
  const certificatesEmptyEl = root.querySelector('[data-student-certificates-empty]');

  const setStatus = (message, tone) => index0Admin.setStatus(statusEl, message, tone);
  const esc = index0Admin.escapeHtml;

  const studentId = new URLSearchParams(window.location.search).get('student_id');
  if (!studentId) {
    setStatus('Student record not specified. Return to the student directory and select a record.', 'error');
    return;
  }

  const formatDate = (value) => {
    if (!value) return '--';
    return String(value).split('T')[0];
  };

  const statusBadge = (value) => {
    const v = String(value || '').toLowerCase();
    if (v === 'active') return '<span class="badge badge-success">Active</span>';
    if (v === 'completed') return '<span class="badge badge-success">Completed</span>';
    if (v === 'pending') return '<span class="badge badge-warning">Pending</span>';
    return `<span class="badge">${esc(value || 'Unknown')}</span>`;
  };

  const renderEnrollments = (items) => {
    if (!enrollmentsEl) return;
    if (!items.length) {
      if (enrollmentsEmptyEl) enrollmentsEmptyEl.classList.remove('hidden');
      enrollmentsEl.innerHTML = '';
      return;
    }
    if (enrollmentsEmptyEl) enrollmentsEmptyEl.classList.add('hidden');
    enrollmentsEl.innerHTML = items.map((enrollment) => {
      const program = enrollment.program || {};
      return `
        <div class="portal-row">
          <div class="portal-row-main">
            <div class="portal-row-title">${esc(program.name || '--')}</div>
            <div class="portal-row-meta">
              <span class="badge">${esc(String(program.program_type || 'program').toUpperCase())}</span>
              <span class="mono">${esc(program.program_code || '')}</span>
              <span>Enrolled on ${formatDate(enrollment.enrolled_at)}</span>
            </div>
          </div>
          <div class="portal-row-side">${statusBadge(enrollment.status)}</div>
        </div>
      `;
    }).join('');
  };

  const renderCertificates = (items) => {
    if (!certificatesEl) return;
    if (!items.length) {
      if (certificatesEmptyEl) certificatesEmptyEl.classList.remove('hidden');
      certificatesEl.innerHTML = '';
      return;
    }
    if (certificatesEmptyEl) certificatesEmptyEl.classList.add('hidden');
    certificatesEl.innerHTML = items.map((cert) => {
      const revokeHref = `admin-certificate-revoke.html?certificate_id=${encodeURIComponent(cert.certificate_id)}`;
      const verifyHref = `../verify.html?certificate_id=${encodeURIComponent(cert.certificate_id)}`;
      return `
        <div class="portal-row">
          <div class="portal-row-main">
            <div class="portal-row-title">${esc(cert.program_name)}</div>
            <div class="portal-row-meta">
              <span class="mono">${esc(cert.certificate_id)}</span>
              <span>Issued on ${formatDate(cert.issued_at)}</span>
            </div>
          </div>
          <div class="portal-row-side">
            ${statusBadge(cert.status)}
            <a class="btn btn-outline" href="${verifyHref}" target="_blank" rel="noopener">Verify Publicly</a>
            <a class="btn btn-outline" href="${revokeHref}">Revoke</a>
          </div>
        </div>
      `;
    }).join('');
  };

  const run = async () => {
    setStatus('Loading student record...', 'info');
    const session = await index0Admin.requireSession();
    if (!session) return;

    await index0Admin.hydrateEmail();
    const ok = await index0Admin.requireAdmin(session);
    if (!ok) return;

    try {
      const [studentsPayload, enrollmentsPayload, certificatesPayload] = await Promise.all([
        index0Admin.apiFetch('/admin/students', session.access_token),
        index0Admin.apiFetch('/admin/enrollments', session.access_token),
        index0Admin.apiFetch('/admin/certificates', session.access_token)
      ]);

      const students = studentsPayload.students || [];
      const enrollments = enrollmentsPayload.enrollments || [];
      const certificates = certificatesPayload.certificates || [];

      const student = students.find((s) => s.id === studentId);
      if (!student) {
        setStatus('Student not found.', 'error');
        return;
      }

      if (nameEl) nameEl.textContent = student.full_name || '--';
      if (emailEl) emailEl.textContent = student.email || '--';
      if (institutionEl) institutionEl.textContent = student.institution || '--';
      if (joinedEl) joinedEl.textContent = formatDate(student.created_at);

      const emailKey = String(student.email || '').toLowerCase();
      const studentEnrollments = enrollments.filter((e) => String(e.student?.email || '').toLowerCase() === emailKey);
      const studentCertificates = certificates.filter((c) => c.student_id === studentId);

      renderEnrollments(studentEnrollments);
      renderCertificates(studentCertificates);

      setStatus('Student loaded.', 'success');
    } catch (error) {
      setStatus(error.message || 'Unable to load student detail.', 'error');
    }
  };

  run();
};

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initAdminStudentDetail);
} else {
  initAdminStudentDetail();
}
