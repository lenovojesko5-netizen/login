const express = require('express');
const cors = require('cors');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const app = express();
const users = new Map(); // sementara di memori; ganti DB di produksi
const journalsFile = path.join(__dirname, 'journals.json');

app.use(cors({ origin: true, credentials: true }));
app.use(express.json());

function hashPassword(pw) {
  return crypto.createHash('sha256').update(pw).digest('hex');
}

function loadJournals() {
  if (!fs.existsSync(journalsFile)) return [];
  try {
    const raw = fs.readFileSync(journalsFile, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveJournals(data) {
  fs.writeFileSync(journalsFile, JSON.stringify(data, null, 2));
}

function formatTanggalID(dateStr) {
  const dt = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(dt.getTime())) return '';
  return dt.toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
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

app.get('/api/journals', (req, res) => {
  const { username, q = '', from = '', to = '', sort = 'newest' } = req.query;
  if (!username) {
    return res.status(400).json({ ok: false, message: 'Username wajib dikirim.' });
  }

  const terms = String(q)
    .toLowerCase()
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  let items = loadJournals().filter((j) => j.username === username);

  if (from) items = items.filter((j) => String(j.date) >= String(from));
  if (to) items = items.filter((j) => String(j.date) <= String(to));

  if (terms.length) {
    items = items.filter((j) => {
      const hay = [
        j.title || '',
        j.note || '',
        j.date || '',
        formatTanggalID(j.date || ''),
      ]
        .join(' ')
        .toLowerCase();
      return terms.every((t) => hay.includes(t));
    });
  }

  items.sort((a, b) => {
    if (sort === 'oldest') return String(a.date).localeCompare(String(b.date));
    if (sort === 'title') return String(a.title).localeCompare(String(b.title));
    return String(b.date).localeCompare(String(a.date));
  });

  return res.json({
    ok: true,
    total: items.length,
    query: String(q).trim(),
    journals: items,
  });
});

app.post('/api/journals', (req, res) => {
  const body = req.body || {};
  const username = body.username;
  const date = body.date || body.tanggal;
  const title = body.title || body.kegiatan;
  const note = (body.note ?? body.keterangan ?? '').toString();

  if (!username || !date || !title) {
    return res.status(400).json({ ok: false, message: 'Data jurnal belum lengkap.' });
  }

  const all = loadJournals();
  const entry = {
    id: Date.now().toString(),
    username,
    date,
    title,
    note,
  };
  all.push(entry);
  saveJournals(all);

  return res.status(201).json({ ok: true, journal: entry });
});

app.put('/api/journals/:id', (req, res) => {
  const { id } = req.params;
  const body = req.body || {};
  const username = body.username;
  const date = body.date || body.tanggal;
  const title = body.title || body.kegiatan;
  const note = (body.note ?? body.keterangan ?? '').toString();

  if (!username || !date || !title) {
    return res.status(400).json({ ok: false, message: 'Data edit belum lengkap.' });
  }

  const all = loadJournals();
  const idx = all.findIndex((j) => String(j.id) === String(id) && j.username === username);
  if (idx === -1) {
    return res.status(404).json({ ok: false, message: 'Jurnal tidak ditemukan.' });
  }

  all[idx] = { ...all[idx], date, title, note };
  saveJournals(all);

  return res.json({ ok: true, journal: all[idx] });
});

app.delete('/api/journals/:id', (req, res) => {
  const { id } = req.params;
  const username = req.query.username || (req.body && req.body.username);
  if (!username) {
    return res.status(400).json({ ok: false, message: 'Username wajib dikirim.' });
  }

  const all = loadJournals();
  const next = all.filter((j) => !(String(j.id) === String(id) && j.username === username));
  if (next.length === all.length) {
    return res.status(404).json({ ok: false, message: 'Jurnal tidak ditemukan.' });
  }

  saveJournals(next);
  return res.json({ ok: true });
});

app.listen(3000, () => console.log('Backend aktif di http://localhost:3000'));
