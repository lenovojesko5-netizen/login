// Hanya front-end: tidak ada data yang dikirim ke server.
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
  } else if (input.id === 'registerConfirmPassword' &&
             input.value !== document.getElementById('registerPassword').value) {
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

// Validasi form
const successMessages = {
  loginForm: 'Data login valid (simulasi).',
  registerForm: 'Data registrasi valid (simulasi).',
  forgotForm: 'Data reset password valid (simulasi).',
};

document.querySelectorAll('form').forEach((form) => {
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const results = [...form.querySelectorAll('input')].map(check);
    const valid = results.every(Boolean);
    showStatus(form, valid ? successMessages[form.id] : '');
    if (!valid) form.querySelector('[aria-invalid="true"]').focus();

    // Simulasi masuk: pindah ke dashboard (hanya username yang disimpan)
    if (valid && form.id === 'loginForm') {
      try {
        sessionStorage.setItem('username', document.getElementById('loginUsername').value.trim());
      } catch (err) {}
      window.location.href = 'dashboard.html';
    }
  });

  form.addEventListener('input', (e) => {
    setError(e.target, '');
    showStatus(form, '');
  });
});

// Kosongkan form saat halaman login dibuka lagi
window.addEventListener('pageshow', () => {
  document.querySelectorAll('form').forEach(resetForm);
});