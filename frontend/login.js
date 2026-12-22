const API_BASE = 'http://localhost:3000';

const endpoints = {
  loginForm: '/api/login',
  registerForm: '/api/register',
  forgotForm: '/api/forgot-password',
};

const views = document.querySelectorAll('.login-card');
const toggle = document.getElementById('togglePassword');
const loginPassword = document.getElementById('loginPassword');

function setEye(show) {
  toggle.setAttribute('aria-pressed', show);
  toggle.setAttribute('aria-label', show ? 'Sembunyikan password' : 'Tampilkan password');
}

function setError(input, message) {
  document.getElementById(input.id + 'Error').textContent = message;
  input.setAttribute('aria-invalid', message ? 'true' : 'false');
}

function check(input) {
  const value = input.value.trim();
  const label = document.querySelector(`label[for="${input.id}"]`).textContent;
  let message = '';

  if (!value) {
    message = `${label} wajib diisi.`;
  } else if (input.name === 'password' && input.value.length < 8) {
    message = 'Password minimal 8 karakter.';
  } else if (
    input.id === 'registerConfirmPassword' &&
    input.value !== document.getElementById('registerPassword').value
  ) {
    message = 'Password tidak sama.';
  }

  setError(input, message);
  return !message;
}

function showStatus(form, message) {
  let status = form.querySelector('.form-status');
  if (!status) {
    status = document.createElement('p');
    status.className = 'form-status';
    status.setAttribute('role', 'status');
    form.append(status);
  }
  status.textContent = message;
}

function resetForm(form) {
  form.reset();
  form.querySelectorAll('input').forEach((input) => setError(input, ''));
  form.querySelector('.form-status')?.remove();
}

// Pindah antara login, registrasi, dan lupa password
document.querySelectorAll('[data-view]').forEach((link) => {
  link.addEventListener('click', (e) => {
    e.preventDefault();
    document.querySelectorAll('form').forEach(resetForm);
    loginPassword.type = 'password';
    setEye(false);
    views.forEach((view) => {
      view.hidden = view.id !== link.dataset.view;
    });
  });
});

// Tombol lihat / sembunyikan password
toggle.addEventListener('click', () => {
  const show = loginPassword.type === 'password';
  loginPassword.type = show ? 'text' : 'password';
  setEye(show);
});

// Submit form ke backend API
document.querySelectorAll('form').forEach((form) => {
  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const inputs = [...form.querySelectorAll('input')];
    const valid = inputs.map(check).every(Boolean);
    if (!valid) {
      form.querySelector('[aria-invalid="true"]')?.focus();
      return;
    }

    const endpoint = endpoints[form.id];
    if (!endpoint) {
      showStatus(form, 'Endpoint form belum dikonfigurasi.');
      return;
    }

    const submitBtn = form.querySelector('button[type="submit"]');
    const payload = Object.fromEntries(new FormData(form).entries());

    if (submitBtn) submitBtn.disabled = true;
    showStatus(form, 'Memproses...');

    try {
      const res = await fetch(`${API_BASE}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(payload),
      });

      let data = {};
      try {
        data = await res.json();
      } catch {
        data = {};
      }

      if (!res.ok || data.ok === false) {
        showStatus(form, data.message || 'Permintaan gagal.');
        return;
      }

      showStatus(form, data.message || 'Berhasil.');
      if (data.redirectTo) {
        window.location.href = data.redirectTo;
      }
    } catch {
      showStatus(form, 'Tidak bisa terhubung ke server backend.');
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  });

  form.addEventListener('input', (e) => {
    if (e.target.matches('input')) {
      setError(e.target, '');
      showStatus(form, '');
    }
  });
});
