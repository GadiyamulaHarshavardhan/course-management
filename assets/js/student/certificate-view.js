const initCertificateView = () => {
  const root = document.querySelector('[data-certificate-view]');
  if (!root) return;

  const statusEl = root.querySelector('[data-certificate-status]');
  const studentEl = root.querySelector('[data-certificate-student]');
  const programEl = root.querySelector('[data-certificate-program]');
  const issuedEl = root.querySelector('[data-certificate-issued]');
  const idEl = root.querySelector('[data-certificate-id]');
  const stateEl = root.querySelector('[data-certificate-state]');
  const verifyUrlEl = root.querySelector('[data-certificate-verify-url]');
  const qrEl = root.querySelector('[data-certificate-qr]');
  const printBtn = root.querySelector('[data-certificate-print]');

  const setStatus = (message, tone) => index0Student.setStatus(statusEl, message, tone);
  const esc = index0Student.escapeHtml;

  const certificateId = new URLSearchParams(window.location.search).get('certificate_id');
  const download = new URLSearchParams(window.location.search).get('download') === '1';

  if (!certificateId) {
    setStatus('Certificate not specified. Return to Certificates and select a record.', 'error');
    return;
  }

  const badgeForStatus = (value) => {
    const v = String(value || '').toLowerCase();
    if (v === 'valid') return '<span class="badge badge-success">Valid</span>';
    if (v === 'revoked') return '<span class="badge badge-danger">Revoked</span>';
    return `<span class="badge">${esc(value || 'Unknown')}</span>`;
  };

  const renderQr = (url) => {
    if (!qrEl) return;
    if (typeof QRCode === 'undefined') return;
    qrEl.innerHTML = '';
    new QRCode(qrEl, {
      text: url,
      width: 128,
      height: 128,
      colorDark: '#1A202C',
      colorLight: '#F9F9F4',
      correctLevel: QRCode.CorrectLevel.M
    });
  };

  const run = async () => {
    setStatus('Loading certificate...', 'info');
    const session = await index0Student.requireSession();
    if (!session) return;

    try {
      const payload = await index0Student.apiFetch(`/certificates/verify?certificate_id=${encodeURIComponent(certificateId)}`, null);
      const cert = payload.certificate;

      if (studentEl) studentEl.textContent = cert.student_name || '--';
      if (programEl) programEl.textContent = cert.program_name || '--';
      if (issuedEl) issuedEl.textContent = index0Student.formatDate(cert.issued_at);
      if (idEl) idEl.textContent = cert.certificate_id || certificateId;
      if (stateEl) stateEl.innerHTML = badgeForStatus(cert.status);

      const verifyUrl = new URL(`../verify.html?certificate_id=${encodeURIComponent(cert.certificate_id || certificateId)}`, window.location.href).toString();
      if (verifyUrlEl) {
        verifyUrlEl.textContent = verifyUrl;
        verifyUrlEl.href = verifyUrl;
      }

      renderQr(verifyUrl);
      setStatus('Certificate loaded.', 'success');

      if (download) {
        setTimeout(() => window.print(), 500);
      }
    } catch (error) {
      setStatus(error.message || 'Unable to load certificate.', 'error');
    }
  };

  if (printBtn) {
    printBtn.addEventListener('click', () => window.print());
  }

  run();
};

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initCertificateView);
} else {
  initCertificateView();
}
