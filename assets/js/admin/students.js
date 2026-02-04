const initAdminStudents = () => {
  const root = document.querySelector('[data-admin-students]');
  if (!root) return;

  index0Admin.bindSignOut();
  index0Admin.resolveNav();

  const statusEl = root.querySelector('[data-admin-students-status]');
  const tableBody = root.querySelector('[data-admin-students-body]');
  const emptyEl = root.querySelector('[data-admin-students-empty]');
  const searchEl = root.querySelector('[data-admin-students-search]');

  const setStatus = (message, tone) => index0Admin.setStatus(statusEl, message, tone);
  const esc = index0Admin.escapeHtml;

  const formatDate = (value) => {
    if (!value) return '--';
    return String(value).split('T')[0];
  };

  const deriveStatus = (student) => {
    if (!student) return 'Active';
    if (!student.email) return 'Pending';
    return 'Active';
  };

  const rowHtml = (student) => {
    const status = deriveStatus(student);
    const statusBadge = status === 'Active'
      ? '<span class="badge badge-success">Active</span>'
      : '<span class="badge badge-warning">Pending</span>';
    const href = `admin-student-detail.html?student_id=${encodeURIComponent(student.id)}`;
    return `
      <tr>
        <td>${esc(student.full_name || '--')}</td>
        <td>${esc(student.email || '--')}</td>
        <td>${formatDate(student.created_at)}</td>
        <td>${statusBadge}</td>
        <td><a class="btn btn-outline" href="${href}">View</a></td>
      </tr>
    `;
  };

  const render = (students) => {
    if (!tableBody) return;
    if (!students.length) {
      if (emptyEl) emptyEl.classList.remove('hidden');
      tableBody.innerHTML = '';
      return;
    }
    if (emptyEl) emptyEl.classList.add('hidden');
    tableBody.innerHTML = students.map(rowHtml).join('');
  };

  const run = async () => {
    setStatus('Loading students...', 'info');
    const session = await index0Admin.requireSession();
    if (!session) return;

    await index0Admin.hydrateEmail();
    const ok = await index0Admin.requireAdmin(session);
    if (!ok) return;

    try {
      const payload = await index0Admin.apiFetch('/admin/students', session.access_token);
      const all = payload.students || [];

      const applyFilter = () => {
        const q = String(searchEl?.value || '').trim().toLowerCase();
        if (!q) return all;
        return all.filter((s) => {
          const hay = `${s.full_name || ''} ${s.email || ''} ${s.institution || ''}`.toLowerCase();
          return hay.includes(q);
        });
      };

      const paint = () => {
        const filtered = applyFilter();
        render(filtered);
        setStatus(`Showing ${filtered.length} students.`, 'success');
      };

      if (searchEl) {
        searchEl.addEventListener('input', paint);
      }

      paint();
    } catch (error) {
      setStatus(error.message || 'Unable to load students.', 'error');
    }
  };

  run();
};

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initAdminStudents);
} else {
  initAdminStudents();
}
