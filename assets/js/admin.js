const initAdmin = () => {
  const supabase = window.index0Supabase;
  const env = window.INDEX0_ENV || {};
  const apiBase = (env.API_BASE_URL || '').replace(/\/$/, '');
  const adminStatusEl = document.querySelector('[data-admin-status]');
  const programStatusEl = document.querySelector('[data-program-status]');
  const programTable = document.querySelector('[data-programs-table]');
  const programForm = document.querySelector('[data-program-form]');
  const studentStatusEl = document.querySelector('[data-student-status]');
  const studentsTable = document.querySelector('[data-students-table]');
  const certificatesTable = document.querySelector('[data-certificates-table]');
  const enrollmentsTable = document.querySelector('[data-enrollments-table]');
  const enrollmentStatusEl = document.querySelector('[data-enrollment-status]');
  const certIssueForm = document.querySelector('[data-certificate-issue]');
  const certIssueStatusEl = document.querySelector('[data-certificate-issue-status]');
  const certRevokeForm = document.querySelector('[data-certificate-revoke]');
  const certRevokeStatusEl = document.querySelector('[data-certificate-revoke-status]');
  const studentOptions = document.querySelector('[data-student-options]');
  const programOptions = document.querySelector('[data-program-options]');

  const setStatus = (el, message, tone) => {
    if (!el) return;
    el.textContent = message;
    el.dataset.tone = tone || 'info';
  };

  if (!apiBase || !supabase) {
    setStatus(adminStatusEl, 'Admin portal not configured.', 'error');
    return;
  }

  const fetchAdmin = async (path, token, options = {}) => {
    const response = await fetch(`${apiBase}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
        ...(options.headers || {})
      }
    });

    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(payload.detail || 'Request failed');
    }
    return payload;
  };

  const renderPrograms = (programs) => {
    if (!programTable) return;
    programTable.innerHTML = programs.map((program) => `
      <tr>
        <td>${program.name}</td>
        <td>${program.program_type}</td>
        <td>${program.price_inr ? `₹${Number(program.price_inr).toLocaleString('en-IN')}` : 'Free'}</td>
        <td class="mono">${program.program_code}</td>
        <td>${program.is_active ? 'Yes' : 'No'}</td>
        <td>
          <button class="btn btn-outline" data-action="toggle" data-id="${program.id}" data-active="${program.is_active}">Toggle</button>
          <button class="btn btn-outline" data-action="delete" data-id="${program.id}">Delete</button>
        </td>
      </tr>
    `).join('');
  };

  const renderStudents = (students) => {
    if (!studentsTable) return;
    studentsTable.innerHTML = students.map((student) => `
      <tr>
        <td>${student.full_name}</td>
        <td>${student.email || '--'}</td>
        <td>${student.institution || '--'}</td>
        <td>${student.created_at?.split('T')[0] || '--'}</td>
      </tr>
    `).join('');
  };

  const renderCertificates = (certificates) => {
    if (!certificatesTable) return;
    certificatesTable.innerHTML = certificates.map((cert) => `
      <tr>
        <td class="mono">${cert.certificate_id}</td>
        <td>${cert.student_name}</td>
        <td>${cert.program_name}</td>
        <td>${cert.issued_at}</td>
        <td>${cert.status}</td>
      </tr>
    `).join('');
  };

  const renderEnrollments = (enrollments) => {
    if (!enrollmentsTable) return;
    enrollmentsTable.innerHTML = enrollments.map((enrollment) => `
      <tr>
        <td>${enrollment.student?.full_name || '--'}</td>
        <td>${enrollment.student?.email || '--'}</td>
        <td>${enrollment.program?.name || '--'}</td>
        <td>${enrollment.status}</td>
        <td>${enrollment.enrolled_at?.split('T')[0] || '--'}</td>
      </tr>
    `).join('');
  };

  const refreshOptions = (students, programs) => {
    if (studentOptions) {
      studentOptions.innerHTML = students.map((student) => `
        <option value="${student.id}">${student.full_name} (${student.email || 'no email'})</option>
      `).join('');
    }
    if (programOptions) {
      programOptions.innerHTML = programs.map((program) => `
        <option value="${program.id}">${program.name} (${program.program_code})</option>
      `).join('');
    }
  };

  const run = async () => {
    const { data } = await supabase.auth.getSession();
    const session = data?.session;

    if (!session) {
      window.location.href = `login.html?next=${encodeURIComponent('admin.html')}`;
      return;
    }

    try {
      await fetchAdmin('/admin/health', session.access_token);
      setStatus(adminStatusEl, 'Admin access confirmed.', 'success');
    } catch (error) {
      setStatus(adminStatusEl, 'Admin access required. Redirecting...', 'error');
      setTimeout(() => {
        window.location.href = 'student/dashboard.html?admin=denied';
      }, 1200);
      return;
    }

    try {
      const programs = await fetchAdmin('/admin/programs', session.access_token);
      renderPrograms(programs.programs || []);
      setStatus(programStatusEl, 'Programs loaded.', 'success');

      const students = await fetchAdmin('/admin/students', session.access_token);
      renderStudents(students.students || []);
      setStatus(studentStatusEl, 'Students loaded.', 'success');

      const certificates = await fetchAdmin('/admin/certificates', session.access_token);
      renderCertificates(certificates.certificates || []);

      const enrollments = await fetchAdmin('/admin/enrollments', session.access_token);
      renderEnrollments(enrollments.enrollments || []);
      setStatus(enrollmentStatusEl, 'Enrollments loaded.', 'success');

      refreshOptions(students.students || [], programs.programs || []);
    } catch (error) {
      setStatus(adminStatusEl, error.message || 'Unable to load admin data.', 'error');
    }

    if (programForm) {
      programForm.addEventListener('submit', async (event) => {
        event.preventDefault();
        setStatus(programStatusEl, 'Creating program...', 'info');

        const formData = new FormData(programForm);
        const payload = Object.fromEntries(formData.entries());
        if (payload.duration_weeks) {
          payload.duration_weeks = Number(payload.duration_weeks);
        }
        if (payload.price_inr) {
          payload.price_inr = Number(payload.price_inr);
        }
        if (typeof payload.is_active === 'string') {
          payload.is_active = payload.is_active === 'true';
        }

        try {
          const result = await fetchAdmin('/admin/programs', session.access_token, {
            method: 'POST',
            body: JSON.stringify(payload)
          });

          const programs = await fetchAdmin('/admin/programs', session.access_token);
          renderPrograms(programs.programs || []);
          setStatus(programStatusEl, 'Program created.', 'success');
          programForm.reset();
          refreshOptions(await fetchAdmin('/admin/students', session.access_token).then(r => r.students || []), programs.programs || []);
        } catch (error) {
          setStatus(programStatusEl, error.message || 'Unable to create program.', 'error');
        }
      });
    }

    if (programTable) {
      programTable.addEventListener('click', async (event) => {
        const button = event.target.closest('button');
        if (!button) return;
        const action = button.dataset.action;
        const id = button.dataset.id;
        if (!action || !id) return;

        try {
          if (action === 'toggle') {
            const isActive = button.dataset.active === 'true';
            await fetchAdmin(`/admin/programs/${id}`, session.access_token, {
              method: 'PUT',
              body: JSON.stringify({ is_active: !isActive })
            });
          }
          if (action === 'delete') {
            await fetchAdmin(`/admin/programs/${id}`, session.access_token, {
              method: 'DELETE'
            });
          }
          const programs = await fetchAdmin('/admin/programs', session.access_token);
          renderPrograms(programs.programs || []);
          refreshOptions(await fetchAdmin('/admin/students', session.access_token).then(r => r.students || []), programs.programs || []);
        } catch (error) {
          setStatus(programStatusEl, error.message || 'Program update failed.', 'error');
        }
      });
    }

    if (certIssueForm) {
      certIssueForm.addEventListener('submit', async (event) => {
        event.preventDefault();
        setStatus(certIssueStatusEl, 'Issuing certificate...', 'info');
        const formData = new FormData(certIssueForm);
        const payload = Object.fromEntries(formData.entries());

        try {
          await fetchAdmin('/admin/certificates', session.access_token, {
            method: 'POST',
            body: JSON.stringify(payload)
          });
          const certificates = await fetchAdmin('/admin/certificates', session.access_token);
          renderCertificates(certificates.certificates || []);
          setStatus(certIssueStatusEl, 'Certificate issued.', 'success');
        } catch (error) {
          setStatus(certIssueStatusEl, error.message || 'Issue failed.', 'error');
        }
      });
    }

    if (certRevokeForm) {
      certRevokeForm.addEventListener('submit', async (event) => {
        event.preventDefault();
        setStatus(certRevokeStatusEl, 'Revoking certificate...', 'info');
        const formData = new FormData(certRevokeForm);
        const payload = Object.fromEntries(formData.entries());
        const certId = payload.certificate_id;
        delete payload.certificate_id;

        try {
          await fetchAdmin(`/admin/certificates/${encodeURIComponent(certId)}/revoke`, session.access_token, {
            method: 'PATCH',
            body: JSON.stringify(payload)
          });
          const certificates = await fetchAdmin('/admin/certificates', session.access_token);
          renderCertificates(certificates.certificates || []);
          setStatus(certRevokeStatusEl, 'Certificate revoked.', 'success');
        } catch (error) {
          setStatus(certRevokeStatusEl, error.message || 'Revocation failed.', 'error');
        }
      });
    }
  };

  run();
};

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initAdmin);
} else {
  initAdmin();
}
