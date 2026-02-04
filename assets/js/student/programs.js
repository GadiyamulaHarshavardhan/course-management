const initStudentPrograms = () => {
  const root = document.querySelector('[data-student-programs]');
  if (!root) return;

  const tabs = Array.from(root.querySelectorAll('[data-program-tab]'));
  const statusEl = root.querySelector('[data-programs-status]');
  const gridEl = root.querySelector('[data-programs-grid]');
  const emptyEl = root.querySelector('[data-programs-empty]');

  const setStatus = (message, tone) => index0Student.setStatus(statusEl, message, tone);
  const esc = index0Student.escapeHtml;

  const getActiveType = () => {
    const params = new URLSearchParams(window.location.search);
    const type = params.get('type');
    if (type === 'internship' || type === 'project' || type === 'course') return type;
    return 'course';
  };

  const setActiveTab = (type) => {
    tabs.forEach((button) => {
      const isActive = button.dataset.programTab === type;
      button.setAttribute('aria-selected', isActive ? 'true' : 'false');
      if (isActive) {
        button.classList.add('tab-active');
      } else {
        button.classList.remove('tab-active');
      }
    });
  };

  const statusBadge = (label) => {
    const v = String(label || '').toLowerCase();
    if (v === 'enrolled') return `<span class="badge badge-success">Enrolled</span>`;
    return `<span class="badge">Open</span>`;
  };

  const cardHtml = (program, opts) => {
    const duration = program.duration_weeks ? `${program.duration_weeks} weeks` : '--';
    const price = index0Student.formatPrice(program.price_inr);
    const isEnrolled = opts.enrolledIds.has(program.id);
    const priceValue = Number(program.price_inr || 0);
    const actionLabel = isEnrolled ? 'Enrolled' : (priceValue > 0 ? 'Continue to Payment' : 'Enroll');
    const actionAttrs = isEnrolled ? 'disabled aria-disabled="true"' : '';
    const summary = String(program.description || '').trim() || 'Cohort-based program with assessed outcomes and public certificate verification.';
    const typeLabel = index0Student.formatType(program.program_type);
    const safeName = esc(program.name || 'Program');
    const safeSummary = esc(summary);
    const safeTypeLabel = esc(typeLabel);
    const safePrice = esc(price);
    const safeCode = esc(program.program_code || '');

    return `
      <article class="card program-card program-card--catalog">
        <div class="program-cover">
          <div class="program-cover-left">
            <span class="badge">${safeTypeLabel}</span>
            ${statusBadge(isEnrolled ? 'enrolled' : 'open')}
            <span class="small text-muted program-provider">Index0</span>
          </div>
          <div class="program-cover-right">
            <span class="badge">${safePrice}</span>
            <span class="mono program-code">${safeCode}</span>
          </div>
        </div>
        <h3 class="program-card-title">${safeName}</h3>
        <p class="program-card-desc program-clamp">${safeSummary}</p>
        <div class="meta-list">
          <span class="meta-item">${duration}</span>
          <span class="meta-item">${esc(program.delivery_mode || 'Hybrid')}</span>
        </div>
        <div class="divider"></div>
        <div class="program-card-actions">
          <button class="btn btn-outline w-full" type="button" data-enroll-button data-program-id="${program.id}" data-program-price="${priceValue}" ${actionAttrs}>${actionLabel}</button>
          <a class="btn btn-primary w-full" href="program-detail.html?program_id=${encodeURIComponent(program.id)}">View Details</a>
        </div>
      </article>
    `;
  };

  const wireActions = async (token, enrolledIds) => {
    if (!gridEl) return;
    const buttons = Array.from(gridEl.querySelectorAll('[data-enroll-button]'));
    buttons.forEach((btn) => {
      btn.addEventListener('click', async () => {
        const programId = btn.dataset.programId;
        const priceValue = Number(btn.dataset.programPrice || 0);
        if (!programId) return;
        if (enrolledIds.has(programId)) return;

        btn.disabled = true;
        setStatus('Processing enrollment...', 'info');

        if (priceValue > 0) {
          localStorage.setItem('index0_checkout_program', programId);
          window.location.href = `../payment.html?program_id=${encodeURIComponent(programId)}`;
          return;
        }

        try {
          await index0Student.apiFetch('/enrollments', token, {
            method: 'POST',
            body: JSON.stringify({ program_id: programId })
          });
          setStatus('Enrollment confirmed. Redirecting...', 'success');
          window.location.href = 'my-programs.html';
        } catch (error) {
          setStatus(error.message || 'Enrollment failed.', 'error');
          btn.disabled = false;
        }
      });
    });
  };

  const loadPrograms = async (type) => {
    setStatus('Loading program catalog...', 'info');
    if (emptyEl) emptyEl.classList.add('hidden');
    if (gridEl) gridEl.innerHTML = '';

    const session = await index0Student.requireSession();
    if (!session) return;

    try {
      const [programsPayload, enrollmentsPayload] = await Promise.all([
        index0Student.apiFetch(`/programs?type=${encodeURIComponent(type)}`, null),
        index0Student.apiFetch('/enrollments', session.access_token)
      ]);

      const programs = programsPayload.programs || [];
      const enrollments = enrollmentsPayload.enrollments || [];
      const enrolledIds = new Set(enrollments.map((e) => e.program_id).filter(Boolean));

      if (!programs.length) {
        setStatus('No programs available.', 'info');
        if (emptyEl) emptyEl.classList.remove('hidden');
        return;
      }

      setStatus('Catalog ready.', 'success');
      if (gridEl) {
        gridEl.innerHTML = programs.map((program) => cardHtml(program, { enrolledIds })).join('');
      }

      await wireActions(session.access_token, enrolledIds);
    } catch (error) {
      setStatus(error.message || 'Unable to load programs.', 'error');
    }
  };

  const run = async () => {
    const type = getActiveType();
    setActiveTab(type);
    await loadPrograms(type);
  };

  tabs.forEach((button) => {
    button.addEventListener('click', () => {
      const type = button.dataset.programTab;
      if (!type) return;
      const next = new URL(window.location.href);
      next.searchParams.set('type', type);
      window.history.replaceState({}, '', next);
      setActiveTab(type);
      loadPrograms(type);
    });
  });

  run();
};

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initStudentPrograms);
} else {
  initStudentPrograms();
}
