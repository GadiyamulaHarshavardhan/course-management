const initPrograms = () => {
  const container = document.querySelector('[data-programs]');
  if (!container) return;

  const env = window.INDEX0_ENV || {};
  const apiBase = (env.API_BASE_URL || '').replace(/\/$/, '');
  const supabase = window.index0Supabase;
  const programType = container.dataset.programType;
  const tbody = container.querySelector('[data-programs-body]');
  const cards = container.querySelector('[data-programs-cards]');
  const statusEl = container.querySelector('[data-programs-status]');
  const emptyEl = container.querySelector('[data-programs-empty]');
  const searchEl = container.querySelector('[data-programs-search]');
  const priceButtons = Array.from(container.querySelectorAll('[data-programs-price]'));
  const sortEl = container.querySelector('[data-programs-sort]');
  const countEl = container.querySelector('[data-programs-count]');

  const setStatus = (message, tone) => {
    if (!statusEl) return;
    statusEl.textContent = message;
    statusEl.dataset.tone = tone || 'info';
  };

  const showEmpty = () => {
    if (emptyEl) emptyEl.classList.remove('hidden');
  };

  if (!apiBase) {
    setStatus('API not configured. Update assets/js/env.js.', 'error');
    return;
  }

  const formatType = (value) => {
    if (!value) return 'Program';
    return value.charAt(0).toUpperCase() + value.slice(1);
  };

  const formatPrice = (value) => {
    const price = Number(value || 0);
    if (!price) return 'Free';
    return `₹${price.toLocaleString('en-IN')}`;
  };

  const ESCAPE_MAP = Object.freeze({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  });

  const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (ch) => ESCAPE_MAP[ch] || ch);

  const clampText = (value, fallback) => {
    const text = String(value || '').trim();
    if (text) return text;
    return fallback || '';
  };

  const buildRow = (program, isAuthed) => {
    const duration = program.duration_weeks ? `${program.duration_weeks} weeks` : '--';
    const priceLabel = formatPrice(program.price_inr);
    const priceValue = Number(program.price_inr || 0);
    const actionCell = isAuthed
      ? `<button class="btn btn-outline" type="button" data-enroll-button data-program-id="${program.id}" data-program-price="${priceValue}">${priceValue > 0 ? 'Continue to Payment' : 'Enroll (Free)'}</button>`
      : `<a class="btn btn-outline" href="login.html?next=${encodeURIComponent(window.location.pathname.split('/').pop())}">Sign in to enroll</a>`;

    return `
      <tr>
        <td>${esc(program.name)}</td>
        <td>${esc(formatType(program.program_type))}</td>
        <td>${duration}</td>
        <td>${esc(program.delivery_mode || '--')}</td>
        <td>${esc(priceLabel)}</td>
        <td class="mono">${esc(program.program_code)}</td>
        <td>${actionCell}</td>
      </tr>
    `;
  };

  const buildCard = (program, isAuthed) => {
    const duration = program.duration_weeks ? `${program.duration_weeks} weeks` : '--';
    const priceLabel = formatPrice(program.price_inr);
    const priceValue = Number(program.price_inr || 0);
    const action = isAuthed
      ? `<button class="btn btn-outline" type="button" data-enroll-button data-program-id="${program.id}" data-program-price="${priceValue}">${priceValue > 0 ? 'Continue to Payment' : 'Enroll (Free)'}</button>`
      : `<a class="btn btn-outline" href="login.html?next=${encodeURIComponent(window.location.pathname.split('/').pop())}">Sign in to enroll</a>`;

    const summary = esc(clampText(program.description, 'Cohort-based curriculum with assessed outcomes and public certificate verification.'));
    const coverLabel = esc(formatType(program.program_type));
    const code = esc(program.program_code || '');
    const safeName = esc(program.name);

    return `
      <article class="card program-card program-card--catalog">
        <div class="program-cover">
          <div class="program-cover-left">
            <span class="badge">${coverLabel}</span>
            <span class="small text-muted program-provider">Index0</span>
          </div>
          <div class="program-cover-right">
            <span class="badge">${esc(priceLabel)}</span>
            <span class="mono program-code">${code}</span>
          </div>
        </div>
        <h3 class="program-card-title">${safeName}</h3>
        <p class="program-card-desc program-clamp">${summary}</p>
        <div class="meta-list">
          <span class="meta-item">${duration}</span>
          <span class="meta-item">${esc(program.delivery_mode || 'Lab + remote')}</span>
        </div>
        <div class="divider"></div>
        <div class="program-card-actions">
          ${action}
          <a class="btn btn-primary" href="student/programs.html?type=${encodeURIComponent(program.program_type)}">View in Student Portal</a>
        </div>
      </article>
    `;
  };

  const matchSearch = (program, query) => {
    const q = String(query || '').trim().toLowerCase();
    if (!q) return true;
    const hay = `${program.name || ''} ${program.program_code || ''} ${program.description || ''} ${program.delivery_mode || ''}`.toLowerCase();
    return hay.includes(q);
  };

  const matchPrice = (program, filter) => {
    const price = Number(program.price_inr || 0);
    if (filter === 'free') return price <= 0;
    if (filter === 'paid') return price > 0;
    return true;
  };

  const sortPrograms = (items, mode) => {
    const list = items.slice();
    if (mode === 'price') {
      list.sort((a, b) => Number(a.price_inr || 0) - Number(b.price_inr || 0) || String(a.name || '').localeCompare(String(b.name || '')));
      return list;
    }
    if (mode === 'duration') {
      list.sort((a, b) => Number(a.duration_weeks || 0) - Number(b.duration_weeks || 0) || String(a.name || '').localeCompare(String(b.name || '')));
      return list;
    }
    list.sort((a, b) => String(a.name || '').localeCompare(String(b.name || '')));
    return list;
  };

  const wireEnrollment = async (accessToken) => {
    const buttons = container.querySelectorAll('[data-enroll-button]');
    buttons.forEach((button) => {
      button.addEventListener('click', async () => {
        const programId = button.dataset.programId;
        const priceValue = Number(button.dataset.programPrice || 0);
        if (!programId) return;

        if (priceValue > 0) {
          localStorage.setItem('index0_checkout_program', programId);
          window.location.href = `payment.html?program_id=${encodeURIComponent(programId)}`;
          return;
        }

        const initialLabel = button.textContent;
        button.disabled = true;
        button.textContent = 'Submitting...';

        try {
          const response = await fetch(`${apiBase}/enrollments`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${accessToken}`
            },
            body: JSON.stringify({ program_id: programId })
          });

          const payload = await response.json();
          if (!response.ok) {
            throw new Error(payload.detail || 'Unable to enroll');
          }

          button.textContent = 'Enrolled';
          button.classList.add('disabled');
          setStatus('Enrollment confirmed.', 'success');
        } catch (error) {
          setStatus(error.message || 'Enrollment failed.', 'error');
          button.textContent = initialLabel;
          button.disabled = false;
        }
      });
    });
  };

  const run = async () => {
    setStatus('Loading programs...', 'info');

    let session = null;
    if (supabase) {
      const { data } = await supabase.auth.getSession();
      session = data?.session || null;
    }

    const query = programType ? `?type=${encodeURIComponent(programType)}` : '';
    let payload = null;

    try {
      const response = await fetch(`${apiBase}/programs${query}`);
      if (!response.ok) {
        setStatus('Unable to load programs.', 'error');
        return;
      }
      payload = await response.json();
    } catch (error) {
      setStatus('Connection error while loading programs. Confirm the backend is running.', 'error');
      return;
    }
    const allPrograms = payload.programs || [];

    if (!allPrograms.length) {
      setStatus('No programs available.', 'info');
      if (countEl) countEl.textContent = '0';
      showEmpty();
      return;
    }

    let priceFilter = 'all';
    const getPriceFilter = () => {
      const active = priceButtons.find((btn) => btn.classList.contains('tab-active'));
      return active?.dataset.programsPrice || priceFilter;
    };

    const applyFilters = async () => {
      const query = searchEl ? searchEl.value : '';
      const filter = getPriceFilter();
      const sortMode = sortEl ? sortEl.value : 'name';

      let filtered = allPrograms
        .filter((program) => matchSearch(program, query))
        .filter((program) => matchPrice(program, filter));

      filtered = sortPrograms(filtered, sortMode);

      if (countEl) countEl.textContent = String(filtered.length);

      if (!filtered.length) {
        setStatus('No programs match your filters.', 'warning');
        showEmpty();
      } else {
        if (emptyEl) emptyEl.classList.add('hidden');
        setStatus(`Showing ${filtered.length} programs.`, 'success');
      }

      if (tbody) {
        tbody.innerHTML = filtered.map((program) => buildRow(program, Boolean(session))).join('');
      }
      if (cards) {
        cards.innerHTML = filtered.map((program) => buildCard(program, Boolean(session))).join('');
      }

      if (session) {
        await wireEnrollment(session.access_token);
      }
    };

    if (priceButtons.length) {
      priceButtons.forEach((btn) => {
        btn.addEventListener('click', () => {
          priceButtons.forEach((b) => {
            b.classList.remove('tab-active');
            b.setAttribute('aria-pressed', 'false');
          });
          btn.classList.add('tab-active');
          btn.setAttribute('aria-pressed', 'true');
          priceFilter = btn.dataset.programsPrice || 'all';
          applyFilters();
        });
      });
    }

    if (searchEl) {
      searchEl.addEventListener('input', () => {
        applyFilters();
      });
    }

    if (sortEl) {
      sortEl.addEventListener('change', () => {
        applyFilters();
      });
    }

    await applyFilters();
  };

  run();
};

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initPrograms);
} else {
  initPrograms();
}
