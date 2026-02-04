const initStudentCertificates = () => {
  const root = document.querySelector('[data-student-certificates]');
  if (!root) return;

  const statusEl = root.querySelector('[data-certificates-status]');
  const gridEl = root.querySelector('[data-certificates-grid]');
  const emptyEl = root.querySelector('[data-certificates-empty]');

  const setStatus = (message, tone) => index0Student.setStatus(statusEl, message, tone);
  const esc = index0Student.escapeHtml;

  const badgeForStatus = (value) => {
    const v = String(value || '').toLowerCase();
    if (v === 'valid') return '<span class="badge badge-success">Valid</span>';
    if (v === 'revoked') return '<span class="badge badge-danger">Revoked</span>';
    return `<span class="badge">${esc(value || 'Unknown')}</span>`;
  };

  const cardHtml = (cert) => {
    const verifyHref = `../verify.html?certificate_id=${encodeURIComponent(cert.certificate_id)}`;
    const viewHref = `certificate-view.html?certificate_id=${encodeURIComponent(cert.certificate_id)}`;
    const downloadHref = `certificate-view.html?certificate_id=${encodeURIComponent(cert.certificate_id)}&download=1`;
    return `
      <article class="card certificate-card">
        <div class="certificate-card-top">
          <div class="certificate-card-title">
            <h3>${esc(cert.program_name || 'Certificate')}</h3>
            <div class="small text-muted">Issued on ${index0Student.formatDate(cert.issued_at)}</div>
          </div>
          <div>${badgeForStatus(cert.status)}</div>
        </div>
        <div class="divider"></div>
        <div class="mono certificate-id">${esc(cert.certificate_id)}</div>
        <div class="meta-list">
          <span class="meta-item">Student: ${esc(cert.student_name || '--')}</span>
          <span class="meta-item">Program: ${esc(cert.program_name || '--')}</span>
        </div>
        <div class="divider"></div>
        <div class="grid gap-2">
          <a class="btn btn-primary w-full" href="${viewHref}">View Certificate</a>
          <a class="btn btn-outline w-full" href="${downloadHref}">Download PDF</a>
          <a class="btn btn-outline w-full" href="${verifyHref}">Verify Publicly</a>
          <button class="btn btn-outline w-full" type="button" data-copy-id="${esc(cert.certificate_id)}">Copy Certificate ID</button>
        </div>
      </article>
    `;
  };

  const wireCopy = () => {
    if (!gridEl) return;
    gridEl.addEventListener('click', async (event) => {
      const button = event.target.closest('button[data-copy-id]');
      if (!button) return;
      const id = button.dataset.copyId;
      const ok = await index0Student.copyText(id);
      if (ok) {
        setStatus('Certificate ID copied to clipboard.', 'success');
      } else {
        setStatus('Unable to copy. Please copy manually.', 'warning');
      }
    });
  };

  const run = async () => {
    setStatus('Loading certificates...', 'info');
    if (emptyEl) emptyEl.classList.add('hidden');
    if (gridEl) gridEl.innerHTML = '';

    const session = await index0Student.requireSession();
    if (!session) return;

    try {
      const payload = await index0Student.apiFetch('/certificates', session.access_token);
      const certificates = payload.certificates || [];

      if (!certificates.length) {
        setStatus('No certificates issued yet.', 'info');
        if (emptyEl) emptyEl.classList.remove('hidden');
        return;
      }

      setStatus('Certificate records loaded.', 'success');
      if (gridEl) {
        gridEl.innerHTML = certificates.map(cardHtml).join('');
      }
      wireCopy();
    } catch (error) {
      setStatus(error.message || 'Unable to load certificates.', 'error');
    }
  };

  run();
};

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initStudentCertificates);
} else {
  initStudentCertificates();
}
