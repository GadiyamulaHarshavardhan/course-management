const initAdminEnrollments = () => {
  const root = document.querySelector('[data-admin-enrollments]');
  if (!root) return;

  index0Admin.bindSignOut();
  index0Admin.resolveNav();

  const statusEl = root.querySelector('[data-admin-enrollments-status]');
  const tableBody = root.querySelector('[data-admin-enrollments-body]');
  const emptyEl = root.querySelector('[data-admin-enrollments-empty]');
  const searchEl = root.querySelector('[data-admin-enrollments-search]');

  const setStatus = (message, tone) => index0Admin.setStatus(statusEl, message, tone);
  const esc = index0Admin.escapeHtml;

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

  const rowHtml = (enrollment) => {
    const student = enrollment.student || {};
    const program = enrollment.program || {};
    return `
      <tr>
        <td>${esc(student.full_name || '--')}</td>
        <td>${esc(student.email || '--')}</td>
        <td>${esc(program.name || '--')}</td>
        <td class="mono">${esc(program.program_code || '--')}</td>
        <td>${statusBadge(enrollment.status)}</td>
        <td>${formatDate(enrollment.enrolled_at)}</td>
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
    setStatus('Loading enrollments...', 'info');
    const session = await index0Admin.requireSession();
    if (!session) return;

    await index0Admin.hydrateEmail();
    const ok = await index0Admin.requireAdmin(session);
    if (!ok) return;

    try {
      const payload = await index0Admin.apiFetch('/admin/enrollments', session.access_token);
      const all = payload.enrollments || [];

      const applyFilter = () => {
        const q = String(searchEl?.value || '').trim().toLowerCase();
        if (!q) return all;
        return all.filter((e) => {
          const student = e.student || {};
          const program = e.program || {};
          const hay = `${student.full_name || ''} ${student.email || ''} ${program.name || ''} ${program.program_code || ''} ${e.status || ''}`.toLowerCase();
          return hay.includes(q);
        });
      };

      const paint = () => {
        const filtered = applyFilter();
        render(filtered);
        setStatus(`Showing ${filtered.length} enrollments.`, 'success');
      };

      if (searchEl) {
        searchEl.addEventListener('input', paint);
      }

      paint();
    } catch (error) {
      setStatus(error.message || 'Unable to load enrollments.', 'error');
    }
  };

  run();
};

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initAdminEnrollments);
} else {
  initAdminEnrollments();
}
