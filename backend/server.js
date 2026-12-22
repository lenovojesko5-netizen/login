const express = require('express');
const cors = require('cors');
const crypto = require('crypto');

const app = express();
const users = new Map(); // sementara di memori; ganti DB di produksi

app.use(cors({ origin: true, credentials: true }));
app.use(express.json());

function hashPassword(pw) {
  return crypto.createHash('sha256').update(pw).digest('hex');
}

app.post('/api/register', (req, res) => {
  const { name, username, password, confirmPassword } = req.body || {};
  if (!name || !username || !password || password.length < 8) {
    return res.status(400).json({ ok: false, message: 'Data registrasi belum lengkap.' });
  }
  if (password !== confirmPassword) {
    return res.status(400).json({ ok: false, message: 'Password tidak sama.' });
  }
  if (users.has(username)) {
    return res.status(409).json({ ok: false, message: 'Username sudah dipakai.' });
  }

  users.set(username, { name, passwordHash: hashPassword(password) });
  return res.status(201).json({ ok: true, message: 'Registrasi berhasil, silakan masuk.' });
});

app.post('/api/login', (req, res) => {
  const { username, password } = req.body || {};
  const user = users.get(username);
  if (!user || user.passwordHash !== hashPassword(password || '')) {
    return res.status(401).json({ ok: false, message: 'Username atau password salah.' });
  }

  return res.json({ ok: true, message: `Selamat datang, ${user.name}.` });
});

app.post('/api/forgot-password', (req, res) => {
  const { username } = req.body || {};
  if (!username) {
    return res.status(400).json({ ok: false, message: 'Username wajib diisi.' });
  }
  return res.json({ ok: true, message: 'Jika username terdaftar, instruksi reset diproses.' });
});

app.listen(3000, () => console.log('Backend aktif di http://localhost:3000'));
