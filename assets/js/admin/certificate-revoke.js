const initAdminCertificateRevoke = () => {
  const root = document.querySelector('[data-admin-certificate-revoke]');
  if (!root) return;

  index0Admin.bindSignOut();
  index0Admin.resolveNav();

  const statusEl = root.querySelector('[data-revoke-status]');
  const form = root.querySelector('[data-revoke-form]');
  const idInput = root.querySelector('[data-revoke-id]');
  const reasonInput = root.querySelector('[data-revoke-reason]');
  const detailEl = root.querySelector('[data-revoke-detail]');

  const setStatus = (message, tone) => index0Admin.setStatus(statusEl, message, tone);
  const esc = index0Admin.escapeHtml;

  const formatDate = (value) => {
    if (!value) return '--';
    return String(value).split('T')[0];
  };

  const statusBadge = (value) => {
    const v = String(value || '').toLowerCase();
    if (v === 'valid') return '<span class="badge badge-success">Valid</span>';
    if (v === 'revoked') return '<span class="badge badge-danger">Revoked</span>';
    return `<span class="badge">${esc(value || 'Unknown')}</span>`;
  };

  const renderDetail = (cert) => {
    if (!detailEl) return;
    if (!cert) {
      detailEl.innerHTML = '';
      return;
    }
    const verifyHref = `../verify.html?certificate_id=${encodeURIComponent(cert.certificate_id)}`;
    detailEl.innerHTML = `
      <div class="card">
        <div class="eyebrow">Certificate Record</div>
        <div class="portal-inline">
          <span class="mono weight-semibold">${esc(cert.certificate_id)}</span>
          ${statusBadge(cert.status)}
        </div>
        <div class="divider"></div>
        <div class="grid md:grid-cols-2 gap-4 small text-muted">
          <div class="portal-inline">
            <span>Student</span>
            <span class="weight-semibold">${esc(cert.student_name || '--')}</span>
          </div>
          <div class="portal-inline">
            <span>Program</span>
            <span class="weight-semibold">${esc(cert.program_name || '--')}</span>
          </div>
          <div class="portal-inline">
            <span>Issued</span>
            <span class="weight-semibold">${formatDate(cert.issued_at)}</span>
          </div>
          <div class="portal-inline">
            <span>Revoked</span>
            <span class="weight-semibold">${cert.revoked_at ? formatDate(cert.revoked_at) : '--'}</span>
          </div>
        </div>
        ${cert.revoked_reason ? `<div class="divider"></div><div class="small text-muted">Reason: ${esc(cert.revoked_reason)}</div>` : ''}
        <div class="divider"></div>
        <a class="btn btn-outline" href="${verifyHref}" target="_blank" rel="noopener">Open Public Verification</a>
      </div>
    `;
  };

  const run = async () => {
    setStatus('Loading certificate ledger...', 'info');
    const session = await index0Admin.requireSession();
    if (!session) return;

    await index0Admin.hydrateEmail();
    const ok = await index0Admin.requireAdmin(session);
    if (!ok) return;

    let certificates = [];
    try {
      const payload = await index0Admin.apiFetch('/admin/certificates', session.access_token);
      certificates = payload.certificates || [];
      setStatus('Ready to revoke.', 'success');
    } catch (error) {
      setStatus(error.message || 'Unable to load certificates.', 'error');
      return;
    }

    const loadCertificate = (id) => {
      const certId = String(id || '').trim();
      if (!certId) {
        renderDetail(null);
        return null;
      }
      const cert = certificates.find((c) => String(c.certificate_id || '') === certId);
      renderDetail(cert || null);
      return cert || null;
    };

    const fromQuery = new URLSearchParams(window.location.search).get('certificate_id');
    if (fromQuery && idInput) {
      idInput.value = fromQuery;
      loadCertificate(fromQuery);
    }

    if (idInput) {
      idInput.addEventListener('input', () => {
        loadCertificate(idInput.value);
      });
    }

    if (!form) return;
    form.addEventListener('submit', async (event) => {
      event.preventDefault();

      const certId = String(idInput?.value || '').trim();
      const reason = String(reasonInput?.value || '').trim();

      if (!certId) {
        setStatus('Enter a certificate ID.', 'error');
        return;
      }
      if (!reason) {
        setStatus('Revocation reason is required.', 'error');
        return;
      }

      const cert = loadCertificate(certId);
      if (!cert) {
        setStatus('Certificate not found in ledger.', 'error');
        return;
      }

      if (String(cert.status || '').toLowerCase() === 'revoked') {
        setStatus('Certificate is already revoked.', 'warning');
        return;
      }

      setStatus('Revoking certificate...', 'info');

      try {
        const payload = await index0Admin.apiFetch(`/admin/certificates/${encodeURIComponent(certId)}/revoke`, session.access_token, {
          method: 'PATCH',
          body: JSON.stringify({ revoked_reason: reason })
        });

        const updated = payload.certificate;
        certificates = certificates.map((c) => (c.certificate_id === updated.certificate_id ? updated : c));
        renderDetail(updated);
        setStatus('Certificate revoked.', 'success');
      } catch (error) {
        setStatus(error.message || 'Unable to revoke certificate.', 'error');
      }
    });
  };

  run();
};

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initAdminCertificateRevoke);
} else {
  initAdminCertificateRevoke();
}
