const initVerify = () => {
  const form = document.querySelector('[data-verify-form]');
  const input = document.querySelector('[data-verify-input]');
  const statusEl = document.querySelector('[data-verify-status]');
  const resultEl = document.querySelector('[data-verify-result]');

  if (!form || !input || !statusEl || !resultEl) return;

  const env = window.INDEX0_ENV || {};
  const apiBase = (env.API_BASE_URL || '').replace(/\/$/, '');
  const ESCAPE_MAP = Object.freeze({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  });

  const setStatus = (message, tone) => {
    statusEl.textContent = message;
    statusEl.dataset.tone = tone || 'info';
  };

  const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (ch) => ESCAPE_MAP[ch] || ch);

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

  const renderResult = (record) => {
    resultEl.innerHTML = `
      <div class="grid md:grid-cols-2 gap-6">
        <div>
          <div class="small weight-semibold mb-2">Student</div>
          <p class="lead">${esc(record.student_name)}</p>
        </div>
        <div>
          <div class="small weight-semibold mb-2">Program</div>
          <p class="lead">${esc(record.program_name)}</p>
        </div>
        <div>
          <div class="small weight-semibold mb-2">Issue Date</div>
          <p class="lead">${formatDate(record.issued_at)}</p>
        </div>
        <div>
          <div class="small weight-semibold mb-2">Status</div>
          <div class="portal-inline">
            ${statusBadge(record.status)}
            <span class="lead">${esc(record.status)}</span>
          </div>
        </div>
        <div>
          <div class="small weight-semibold mb-2">Certificate ID</div>
          <p class="mono">${esc(record.certificate_id)}</p>
        </div>
      </div>
    `;
  };

  const runVerify = async (certId) => {
    const id = String(certId || '').trim();
    if (!id) {
      setStatus('Enter a certificate ID to verify.', 'error');
      return;
    }

    if (!apiBase) {
      setStatus('API not configured. Update assets/js/env.js.', 'error');
      return;
    }

    setStatus('Verifying certificate...', 'info');

    try {
      const response = await fetch(`${apiBase}/certificates/verify?certificate_id=${encodeURIComponent(id)}`);
      if (!response.ok) {
        const payload = await response.json();
        throw new Error(payload.detail || 'Certificate not found.');
      }

      const payload = await response.json();
      renderResult(payload.certificate);
      setStatus('Certificate verified.', 'success');
    } catch (error) {
      resultEl.innerHTML = '';
      setStatus(error.message || 'Verification failed.', 'error');
    }
  };

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    runVerify(input.value);
  });

  const params = new URLSearchParams(window.location.search);
  const fromQuery = params.get('certificate_id');
  if (fromQuery) {
    input.value = fromQuery;
    runVerify(fromQuery);
  }
};

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initVerify);
} else {
  initVerify();
}
