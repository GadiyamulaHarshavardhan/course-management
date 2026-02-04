const initAdminCertificates = () => {
  const root = document.querySelector('[data-admin-certificates]');
  if (!root) return;

  index0Admin.bindSignOut();
  index0Admin.resolveNav();

  const statusEl = root.querySelector('[data-admin-certificates-status]');
  const tableBody = root.querySelector('[data-admin-certificates-body]');
  const emptyEl = root.querySelector('[data-admin-certificates-empty]');
  const searchEl = root.querySelector('[data-admin-certificates-search]');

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

  const rowHtml = (cert) => {
    const revokeHref = `admin-certificate-revoke.html?certificate_id=${encodeURIComponent(cert.certificate_id)}`;
    const verifyHref = `../verify.html?certificate_id=${encodeURIComponent(cert.certificate_id)}`;
    return `
      <tr>
        <td class="mono">${esc(cert.certificate_id)}</td>
        <td>${esc(cert.student_name || '--')}</td>
        <td>${esc(cert.program_name || '--')}</td>
        <td>${formatDate(cert.issued_at)}</td>
        <td>${statusBadge(cert.status)}</td>
        <td class="portal-inline">
          <a class="btn btn-outline" href="${verifyHref}" target="_blank" rel="noopener">Verify Publicly</a>
          <a class="btn btn-outline" href="${revokeHref}">Revoke</a>
        </td>
      </tr>
    `;
  };

  const render = (items) => {
    if (!tableBody) return;
    if (!items.length) {
      if (emptyEl) emptyEl.classList.remove('hidden');
      tableBody.innerHTML = '';
      return;
    }
    if (emptyEl) emptyEl.classList.add('hidden');
    tableBody.innerHTML = items.map(rowHtml).join('');
  };

  const run = async () => {
    setStatus('Loading certificates...', 'info');
    const session = await index0Admin.requireSession();
    if (!session) return;

    await index0Admin.hydrateEmail();
    const ok = await index0Admin.requireAdmin(session);
    if (!ok) return;

    try {
      const payload = await index0Admin.apiFetch('/admin/certificates', session.access_token);
      const all = payload.certificates || [];

      const applyFilter = () => {
        const q = String(searchEl?.value || '').trim().toLowerCase();
        if (!q) return all;
        return all.filter((c) => {
          const hay = `${c.certificate_id || ''} ${c.student_name || ''} ${c.program_name || ''} ${c.status || ''}`.toLowerCase();
          return hay.includes(q);
        });
      };

      const paint = () => {
        const filtered = applyFilter();
        render(filtered);
        setStatus(`Showing ${filtered.length} certificates.`, 'success');
      };

      if (searchEl) {
        searchEl.addEventListener('input', paint);
      }

      paint();
    } catch (error) {
      setStatus(error.message || 'Unable to load certificates.', 'error');
    }
  };

  run();
};

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initAdminCertificates);
} else {
  initAdminCertificates();
}
