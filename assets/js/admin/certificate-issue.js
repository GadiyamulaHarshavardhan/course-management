const initAdminCertificateIssue = () => {
  const root = document.querySelector('[data-admin-certificate-issue]');
  if (!root) return;

  index0Admin.bindSignOut();
  index0Admin.resolveNav();

  const statusEl = root.querySelector('[data-issue-status]');
  const form = root.querySelector('[data-issue-form]');
  const studentSelect = root.querySelector('[data-issue-student]');
  const programSelect = root.querySelector('[data-issue-program]');
  const dateInput = root.querySelector('[data-issue-date]');
  const resultEl = root.querySelector('[data-issue-result]');

  const setStatus = (message, tone) => index0Admin.setStatus(statusEl, message, tone);
  const esc = index0Admin.escapeHtml;

  const optionHtml = (value, label) => `<option value="${esc(value)}">${esc(label)}</option>`;

  const safeDate = () => {
    const now = new Date();
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  };

  const run = async () => {
    setStatus('Loading students and programs...', 'info');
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

      const students = (studentsPayload.students || []).slice().sort((a, b) => String(a.full_name || '').localeCompare(String(b.full_name || '')));
      const programs = (programsPayload.programs || []).filter((p) => Boolean(p.is_active)).slice().sort((a, b) => String(a.name || '').localeCompare(String(b.name || '')));
      const certificates = certificatesPayload.certificates || [];

      if (studentSelect) {
        studentSelect.innerHTML = students.length
          ? students.map((s) => optionHtml(s.id, `${s.full_name || 'Student'}${s.email ? ` (${s.email})` : ''}`)).join('')
          : optionHtml('', 'No students available');
      }

      if (programSelect) {
        programSelect.innerHTML = programs.length
          ? programs.map((p) => optionHtml(p.id, `${p.name} (${String(p.program_type || '').toUpperCase()} | ${p.program_code})`)).join('')
          : optionHtml('', 'No active programs available');
      }

      if (dateInput && !dateInput.value) {
        dateInput.value = safeDate();
      }

      const existingByPair = (studentId, programId) => certificates.filter((c) => c.student_id === studentId && c.program_id === programId);

      if (form) {
        form.addEventListener('submit', async (event) => {
          event.preventDefault();
          setStatus('Issuing certificate...', 'info');
          if (resultEl) resultEl.innerHTML = '';

          const studentId = String(studentSelect?.value || '').trim();
          const programId = String(programSelect?.value || '').trim();
          const issuedAt = String(dateInput?.value || '').trim();

          if (!studentId || !programId) {
            setStatus('Select a student and program.', 'error');
            return;
          }

          const existing = existingByPair(studentId, programId);
          const hasValid = existing.some((c) => String(c.status || '').toLowerCase() === 'valid');
          if (hasValid) {
            setStatus('A valid certificate already exists for this student and program.', 'error');
            return;
          }

          if (existing.length) {
            setStatus('This student has a revoked certificate for this program. Issuing a replacement should follow policy.', 'warning');
          }

          try {
            const payload = await index0Admin.apiFetch('/admin/certificates', session.access_token, {
              method: 'POST',
              body: JSON.stringify({
                student_id: studentId,
                program_id: programId,
                issued_at: issuedAt || undefined
              })
            });

            const cert = payload.certificate;
            const verifyHref = `../verify.html?certificate_id=${encodeURIComponent(cert.certificate_id)}`;
            const revokeHref = `admin-certificate-revoke.html?certificate_id=${encodeURIComponent(cert.certificate_id)}`;

            if (resultEl) {
              resultEl.innerHTML = `
                <div class="card">
                  <div class="eyebrow">Issued</div>
                  <h3 class="mb-2">Certificate created</h3>
                  <div class="meta-list">
                    <span class="meta-item">ID: <span class="mono">${esc(cert.certificate_id)}</span></span>
                    <span class="meta-item">Student: ${esc(cert.student_name)}</span>
                    <span class="meta-item">Program: ${esc(cert.program_name)}</span>
                  </div>
                  <div class="divider"></div>
                  <div class="grid md:grid-cols-3 gap-3">
                    <a class="btn btn-primary w-full" href="${verifyHref}" target="_blank" rel="noopener">Verify Publicly</a>
                    <a class="btn btn-outline w-full" href="${revokeHref}">Revoke</a>
                    <button class="btn btn-outline w-full" type="button" data-copy-cert="${esc(cert.certificate_id)}">Copy ID</button>
                  </div>
                </div>
              `;
            }

            setStatus('Certificate issued.', 'success');

            // Refresh certificate cache for duplicate checking.
            certificates.unshift(cert);

            if (resultEl) {
              const copyBtn = resultEl.querySelector('button[data-copy-cert]');
              if (copyBtn) {
                copyBtn.addEventListener('click', async () => {
                  try {
                    await navigator.clipboard.writeText(cert.certificate_id);
                    setStatus('Certificate ID copied.', 'success');
                  } catch (err) {
                    setStatus('Unable to copy. Please copy manually.', 'warning');
                  }
                });
              }
            }
          } catch (error) {
            setStatus(error.message || 'Unable to issue certificate.', 'error');
          }
        });
      }

      setStatus('Ready to issue.', 'success');
    } catch (error) {
      setStatus(error.message || 'Unable to load issue form.', 'error');
    }
  };

  run();
};

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initAdminCertificateIssue);
} else {
  initAdminCertificateIssue();
}
