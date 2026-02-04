const initMyPrograms = () => {
  const root = document.querySelector('[data-my-programs]');
  if (!root) return;

  const statusEl = root.querySelector('[data-my-programs-status]');
  const listEl = root.querySelector('[data-my-programs-list]');
  const emptyEl = root.querySelector('[data-my-programs-empty]');
  const filters = Array.from(root.querySelectorAll('[data-program-filter]'));

  const setStatus = (message, tone) => index0Student.setStatus(statusEl, message, tone);
  const esc = index0Student.escapeHtml;

  const getFilter = () => {
    const params = new URLSearchParams(window.location.search);
    const f = params.get('filter');
    if (f === 'course' || f === 'internship' || f === 'project') return f;
    return 'all';
  };

  const setActiveFilter = (value) => {
    filters.forEach((button) => {
      const isActive = button.dataset.programFilter === value;
      button.classList.toggle('tab-active', isActive);
      button.setAttribute('aria-pressed', isActive ? 'true' : 'false');
    });
  };

  const statusBadge = (value) => {
    const v = String(value || 'unknown').toLowerCase();
    if (v === 'active') return `<span class="badge badge-success">Active</span>`;
    if (v === 'completed') return `<span class="badge badge-success">Completed</span>`;
    if (v === 'pending') return `<span class="badge badge-warning">Pending</span>`;
    return `<span class="badge">${esc(value || 'Unknown')}</span>`;
  };

  const rowHtml = (enrollment) => {
    const program = enrollment.program || {};
    const duration = program.duration_weeks ? `${program.duration_weeks} weeks` : '--';
    const detailHref = `program-detail.html?program_id=${encodeURIComponent(enrollment.program_id || program.id || '')}`;
    return `
      <a class="portal-row" href="${detailHref}">
        <div class="portal-row-main">
          <div class="portal-row-title">${esc(program.name || 'Program')}</div>
          <div class="portal-row-meta">
            <span class="badge">${esc(index0Student.formatType(program.program_type))}</span>
            <span class="mono">${esc(program.program_code || '')}</span>
            <span>${duration}</span>
            <span>${esc(program.delivery_mode || '--')}</span>
            <span>Enrolled on ${index0Student.formatDate(enrollment.enrolled_at)}</span>
          </div>
        </div>
        <div class="portal-row-side">${statusBadge(enrollment.status)}</div>
      </a>
    `;
  };

  const load = async (filter) => {
    setStatus('Loading enrollments...', 'info');
    if (emptyEl) emptyEl.classList.add('hidden');
    if (listEl) listEl.innerHTML = '';

    const session = await index0Student.requireSession();
    if (!session) return;

    try {
      const payload = await index0Student.apiFetch('/enrollments', session.access_token);
      const enrollments = payload.enrollments || [];

      const filtered = filter === 'all'
        ? enrollments
        : enrollments.filter((e) => String(e.program?.program_type || '').toLowerCase() === filter);

      if (!filtered.length) {
        setStatus('No enrollments found.', 'info');
        if (emptyEl) emptyEl.classList.remove('hidden');
        return;
      }

      setStatus('Enrollments loaded.', 'success');
      if (listEl) listEl.innerHTML = filtered.map(rowHtml).join('');
    } catch (error) {
      setStatus(error.message || 'Unable to load enrollments.', 'error');
    }
  };

  const run = () => {
    const filter = getFilter();
    setActiveFilter(filter);
    load(filter);
  };

  filters.forEach((button) => {
    button.addEventListener('click', () => {
      const filter = button.dataset.programFilter || 'all';
      const next = new URL(window.location.href);
      if (filter === 'all') {
        next.searchParams.delete('filter');
      } else {
        next.searchParams.set('filter', filter);
      }
      window.history.replaceState({}, '', next);
      setActiveFilter(filter);
      load(filter);
    });
  });

  run();
};

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initMyPrograms);
} else {
  initMyPrograms();
}
