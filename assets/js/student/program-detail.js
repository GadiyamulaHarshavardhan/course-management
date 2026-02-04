const initProgramDetail = () => {
  const root = document.querySelector('[data-program-detail]');
  if (!root) return;

  const statusEl = root.querySelector('[data-program-detail-status]');
  const titleEl = root.querySelector('[data-program-title]');
  const codeEl = root.querySelector('[data-program-code]');
  const typeEl = root.querySelector('[data-program-type]');
  const durationEl = root.querySelector('[data-program-duration]');
  const deliveryEl = root.querySelector('[data-program-delivery]');
  const priceEl = root.querySelector('[data-program-price]');
  const descEl = root.querySelector('[data-program-description]');
  const enrollmentEl = root.querySelector('[data-program-enrollment]');
  const outcomesEl = root.querySelector('[data-program-outcomes]');
  const verifyLinkEl = root.querySelector('[data-program-verify-link]');

  const setStatus = (message, tone) => index0Student.setStatus(statusEl, message, tone);
  const esc = index0Student.escapeHtml;

  const programId = new URLSearchParams(window.location.search).get('program_id');
  if (!programId) {
    setStatus('Program not specified. Please return to the catalog and select a program.', 'error');
    return;
  }

  const statusBadge = (value) => {
    const v = String(value || 'unknown').toLowerCase();
    if (v === 'active') return '<span class="badge badge-success">Active</span>';
    if (v === 'completed') return '<span class="badge badge-success">Completed</span>';
    if (v === 'pending') return '<span class="badge badge-warning">Pending</span>';
    return `<span class="badge">${esc(value || 'Not enrolled')}</span>`;
  };

  const buildOutcomes = (program) => {
    const base = [
      `Apply ${index0Student.formatType(program.program_type)} concepts to real engineering deliverables.`,
      'Demonstrate reproducible documentation and review-ready artifacts.',
      'Complete assessment checkpoints aligned with Index0 governance.'
    ];

    const description = String(program.description || '').trim();
    if (!description) return base;

    const lines = description.split('\n').map((l) => l.trim()).filter(Boolean);
    const bullets = lines
      .map((l) => l.replace(/^[-•*]\s+/, '').trim())
      .filter((l) => l.length > 10 && l.length < 120);

    if (bullets.length >= 3) return bullets.slice(0, 5);

    const sentences = description.split(/[.!?]\s+/).map((s) => s.trim()).filter(Boolean);
    const derived = sentences.filter((s) => s.length > 20 && s.length < 120).slice(0, 3);
    return derived.length ? derived : base;
  };

  const run = async () => {
    setStatus('Loading program...', 'info');
    const session = await index0Student.requireSession();
    if (!session) return;

    try {
      const [programPayload, enrollmentsPayload] = await Promise.all([
        index0Student.apiFetch(`/programs/${encodeURIComponent(programId)}`, null),
        index0Student.apiFetch('/enrollments', session.access_token)
      ]);

      const program = programPayload.program;
      const enrollments = enrollmentsPayload.enrollments || [];
      const enrollment = enrollments.find((e) => e.program_id === program.id) || null;

      if (titleEl) titleEl.textContent = program.name || 'Program';
      if (codeEl) codeEl.textContent = program.program_code || '--';
      if (typeEl) typeEl.textContent = index0Student.formatType(program.program_type);
      if (durationEl) durationEl.textContent = program.duration_weeks ? `${program.duration_weeks} weeks` : '--';
      if (deliveryEl) deliveryEl.textContent = program.delivery_mode || '--';
      if (priceEl) priceEl.textContent = index0Student.formatPrice(program.price_inr);
      if (descEl) descEl.textContent = program.description || 'Program description will be published once the cohort brief is finalized.';

      if (enrollmentEl) {
        if (enrollment) {
          enrollmentEl.innerHTML = `
            <div class="portal-inline">
              <span class="small text-muted">Enrollment status</span>
              ${statusBadge(enrollment.status)}
              <span class="small text-muted">Enrolled on ${index0Student.formatDate(enrollment.enrolled_at)}</span>
            </div>
          `;
        } else {
          enrollmentEl.innerHTML = `
            <div class="portal-inline">
              <span class="small text-muted">Enrollment status</span>
              ${statusBadge('Not enrolled')}
            </div>
          `;
        }
      }

      if (outcomesEl) {
        const outcomes = buildOutcomes(program);
        outcomesEl.innerHTML = outcomes.map((outcome) => `<li>${esc(outcome)}</li>`).join('');
      }

      if (verifyLinkEl) {
        verifyLinkEl.href = `../verify.html`;
      }

      setStatus('Program details ready.', 'success');
    } catch (error) {
      setStatus(error.message || 'Unable to load program.', 'error');
    }
  };

  run();
};

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initProgramDetail);
} else {
  initProgramDetail();
}
