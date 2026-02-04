const initDashboard = () => {
  const container = document.querySelector('[data-enrollments]');
  if (!container) return;

  const env = window.INDEX0_ENV || {};
  const apiBase = (env.API_BASE_URL || '').replace(/\/$/, '');
  const supabase = window.index0Supabase;
  const statusEl = container.querySelector('[data-enrollments-status]');
  const coursesEl = container.querySelector('[data-enrollments-courses]');
  const internshipsEl = container.querySelector('[data-enrollments-internships]');
  const emptyCoursesEl = container.querySelector('[data-enrollments-empty-courses]');
  const emptyInternshipsEl = container.querySelector('[data-enrollments-empty-internships]');
  const certStatusEl = document.querySelector('[data-certificates-status]');
  const certListEl = document.querySelector('[data-certificates-list]');
  const certEmptyEl = document.querySelector('[data-certificates-empty]');
  const adminDeniedEl = document.querySelector('[data-admin-denied]');

  const setStatus = (message, tone) => {
    if (!statusEl) return;
    statusEl.textContent = message;
    statusEl.dataset.tone = tone || 'info';
  };

  const setCertStatus = (message, tone) => {
    if (!certStatusEl) return;
    certStatusEl.textContent = message;
    certStatusEl.dataset.tone = tone || 'info';
  };

  const showEmpty = (el) => {
    if (el) el.classList.remove('hidden');
  };

  const formatType = (value) => {
    if (!value) return 'Program';
    return value.charAt(0).toUpperCase() + value.slice(1);
  };

  if (!apiBase) {
    setStatus('API not configured. Update assets/js/env.js.', 'error');
    return;
  }

  const run = async () => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('admin') === 'denied' && adminDeniedEl) {
      adminDeniedEl.classList.remove('hidden');
      adminDeniedEl.dataset.tone = 'warning';
    }

    setStatus('Loading enrollments...', 'info');
    setCertStatus('Loading certificates...', 'info');

    if (!supabase) {
      setStatus('Supabase not configured.', 'error');
      return;
    }

    const { data } = await supabase.auth.getSession();
    const session = data?.session;

    if (!session) {
      setStatus('Please sign in to view enrollments.', 'error');
      setCertStatus('Please sign in to view certificates.', 'error');
      return;
    }

    let payload = null;
    try {
      const response = await fetch(`${apiBase}/enrollments`, {
        headers: {
          Authorization: `Bearer ${session.access_token}`
        }
      });

      if (!response.ok) {
        setStatus('Unable to load enrollments.', 'error');
        return;
      }

      payload = await response.json();
    } catch (error) {
      setStatus('Connection error while loading enrollments. Please try again.', 'error');
      return;
    }

    // Certificates
    try {
      const certResponse = await fetch(`${apiBase}/certificates`, {
        headers: {
          Authorization: `Bearer ${session.access_token}`
        }
      });

      if (!certResponse.ok) {
        setCertStatus('Unable to load certificates.', 'error');
      } else {
        const certPayload = await certResponse.json();
        const certificates = certPayload.certificates || [];

        if (!certificates.length) {
          setCertStatus('No certificates issued yet.', 'info');
          if (certEmptyEl) certEmptyEl.classList.remove('hidden');
        } else if (certListEl) {
          setCertStatus('Certificates loaded.', 'success');
          certListEl.innerHTML = certificates.map((cert) => {
            return `
              <div class=\"card\">
                <div class=\"eyebrow\">${cert.status}</div>
                <h3 class=\"mb-2\">${cert.program_name}</h3>
                <div class=\"meta-list\">
                  <span class=\"meta-item\">Issued: ${cert.issued_at}</span>
                  <span class=\"meta-item\">ID: <span class=\"mono\">${cert.certificate_id}</span></span>
                </div>
              </div>
            `;
          }).join('');
        }
      }
    } catch (error) {
      setCertStatus('Connection error while loading certificates. Please try again.', 'error');
    }
    const enrollments = payload.enrollments || [];

    if (!enrollments.length) {
      setStatus('No enrollments found.', 'info');
      showEmpty(emptyCoursesEl);
      showEmpty(emptyInternshipsEl);
      return;
    }

    setStatus('Enrollments loaded.', 'success');

    const courses = enrollments.filter((enrollment) => enrollment.program?.program_type === 'course');
    const internships = enrollments.filter((enrollment) => enrollment.program?.program_type === 'internship');

    if (coursesEl) {
      coursesEl.innerHTML = courses.map((enrollment) => {
        const program = enrollment.program || {};
        const duration = program.duration_weeks ? `${program.duration_weeks} weeks` : '--';
        return `
          <div class="card">
            <div class="eyebrow">${formatType(program.program_type)}</div>
            <h3 class="mb-2">${program.name || 'Program'}</h3>
            <div class="meta-list">
              <span class="meta-item">${duration}</span>
              <span class="meta-item">${program.delivery_mode || '--'}</span>
              <span class="meta-item">Status: ${enrollment.status}</span>
            </div>
            <div class="divider"></div>
            <div class="small text-muted">Program ID: <span class="mono">${program.program_code || enrollment.program_id}</span></div>
          </div>
        `;
      }).join('');
    }

    if (internshipsEl) {
      internshipsEl.innerHTML = internships.map((enrollment) => {
        const program = enrollment.program || {};
        const duration = program.duration_weeks ? `${program.duration_weeks} weeks` : '--';
        return `
          <div class="card">
            <div class="eyebrow">${formatType(program.program_type)}</div>
            <h3 class="mb-2">${program.name || 'Program'}</h3>
            <div class="meta-list">
              <span class="meta-item">${duration}</span>
              <span class="meta-item">${program.delivery_mode || '--'}</span>
              <span class="meta-item">Status: ${enrollment.status}</span>
            </div>
            <div class="divider"></div>
            <div class="small text-muted">Program ID: <span class="mono">${program.program_code || enrollment.program_id}</span></div>
          </div>
        `;
      }).join('');
    }

    if (!courses.length) {
      showEmpty(emptyCoursesEl);
    }
    if (!internships.length) {
      showEmpty(emptyInternshipsEl);
    }
  };

  run();
};

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initDashboard);
} else {
  initDashboard();
}
