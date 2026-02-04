const initAdminPrograms = () => {
  const root = document.querySelector('[data-admin-programs]');
  if (!root) return;

  index0Admin.bindSignOut();
  index0Admin.resolveNav();

  const statusEl = root.querySelector('[data-admin-programs-status]');
  const tableBody = root.querySelector('[data-admin-programs-body]');
  const emptyEl = root.querySelector('[data-admin-programs-empty]');
  const searchEl = root.querySelector('[data-admin-programs-search]');

  const setStatus = (message, tone) => index0Admin.setStatus(statusEl, message, tone);
  const esc = index0Admin.escapeHtml;

  const formatPrice = (value) => {
    const price = Number(value || 0);
    if (!price) return 'Free';
    return `₹${price.toLocaleString('en-IN')}`;
  };

  const typeBadge = (value) => `<span class="badge">${esc(String(value || 'program').toUpperCase())}</span>`;
  const statusBadge = (active) => active ? '<span class="badge badge-success">Active</span>' : '<span class="badge badge-warning">Archived</span>';

  const rowHtml = (program) => {
    const editHref = `admin-program-create.html?program_id=${encodeURIComponent(program.id)}`;
    const toggleLabel = program.is_active ? 'Archive' : 'Activate';
    return `
      <tr>
        <td>${esc(program.name)}</td>
        <td>${typeBadge(program.program_type)}</td>
        <td>${formatPrice(program.price_inr)}</td>
        <td class="mono">${esc(program.program_code)}</td>
        <td>${statusBadge(Boolean(program.is_active))}</td>
        <td class="portal-inline">
          <a class="btn btn-outline" href="${editHref}">Edit</a>
          <button class="btn btn-outline" type="button" data-action="toggle" data-id="${program.id}" data-active="${program.is_active}">${toggleLabel}</button>
        </td>
      </tr>
    `;
  };

  const render = (programs) => {
    if (!tableBody) return;
    if (!programs.length) {
      if (emptyEl) emptyEl.classList.remove('hidden');
      tableBody.innerHTML = '';
      return;
    }
    if (emptyEl) emptyEl.classList.add('hidden');
    tableBody.innerHTML = programs.map(rowHtml).join('');
  };

  const run = async () => {
    setStatus('Loading programs...', 'info');
    const session = await index0Admin.requireSession();
    if (!session) return;

    await index0Admin.hydrateEmail();
    const ok = await index0Admin.requireAdmin(session);
    if (!ok) return;

    try {
      const payload = await index0Admin.apiFetch('/admin/programs', session.access_token);
      const all = payload.programs || [];

      const applyFilter = () => {
        const q = String(searchEl?.value || '').trim().toLowerCase();
        if (!q) return all;
        return all.filter((p) => {
          const hay = `${p.name || ''} ${p.program_code || ''} ${p.program_type || ''}`.toLowerCase();
          return hay.includes(q);
        });
      };

      const paint = () => {
        const filtered = applyFilter();
        render(filtered);
        setStatus(`Showing ${filtered.length} programs.`, 'success');
      };

      if (searchEl) {
        searchEl.addEventListener('input', paint);
      }

      if (tableBody) {
        tableBody.addEventListener('click', async (event) => {
          const button = event.target.closest('button[data-action]');
          if (!button) return;
          const action = button.dataset.action;
          const id = button.dataset.id;
          if (!action || !id) return;
          if (action !== 'toggle') return;

          const isActive = button.dataset.active === 'true';
          setStatus(`${isActive ? 'Archiving' : 'Activating'} program...`, 'info');
          button.disabled = true;

          try {
            await index0Admin.apiFetch(`/admin/programs/${encodeURIComponent(id)}`, session.access_token, {
              method: 'PUT',
              body: JSON.stringify({ is_active: !isActive })
            });

            const refreshed = await index0Admin.apiFetch('/admin/programs', session.access_token);
            const refreshedPrograms = refreshed.programs || [];
            all.length = 0;
            all.push(...refreshedPrograms);
            paint();
          } catch (error) {
            setStatus(error.message || 'Program update failed.', 'error');
            button.disabled = false;
          }
        });
      }

      paint();
    } catch (error) {
      setStatus(error.message || 'Unable to load programs.', 'error');
    }
  };

  run();
};

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initAdminPrograms);
} else {
  initAdminPrograms();
}
