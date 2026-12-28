const API_BASE = 'http://localhost:3000/api/journals';

let user = null;
try { user = sessionStorage.getItem('username'); } catch (e) {}

function keLogin() { location.replace('login.html'); }
if (!user) keLogin();
window.addEventListener('pageshow', () => {
  if (!sessionStorage.getItem('username')) keLogin();
});

const $ = (id) => document.getElementById(id);
const form = $('journalForm');
let entries = [];
let editId = null;
let searchTimer = null;
let searchController = null;

function el(tag, text) {
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
}

function button(text, onClick) {
  const b = el('button', text);
  b.type = 'button';
  b.className = 'secondary';
  b.addEventListener('click', onClick);
  return b;
}

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function appendHighlighted(parent, text, query) {
  const raw = String(text || '');
  const terms = String(query || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (!terms.length) {
    parent.append(document.createTextNode(raw));
    return;
  }

  const regex = new RegExp(`(${terms.map(escapeRegExp).join('|')})`, 'gi');
  const parts = raw.split(regex);
  const lowerTerms = terms.map((t) => t.toLowerCase());

  parts.forEach((part) => {
    if (!part) return;
    if (lowerTerms.includes(part.toLowerCase())) {
      const mark = document.createElement('mark');
      mark.textContent = part;
      parent.append(mark);
    } else {
      parent.append(document.createTextNode(part));
    }
  });
}

function resetForm() {
  editId = null;
  form.reset();
  $('date').value = new Date().toLocaleDateString('en-CA');
  $('formTitle').textContent = 'Tulis jurnal';
  $('cancel').hidden = true;
}

async function loadJournals(queryText = '') {
  if (searchController) searchController.abort();
  searchController = new AbortController();

  const params = new URLSearchParams({ username: user });
  if (queryText.trim()) params.set('q', queryText.trim());

  try {
    const res = await fetch(`${API_BASE}?${params.toString()}`, {
      signal: searchController.signal,
    });
    const data = await res.json();
    if (!res.ok || !data.ok) throw new Error(data.message || 'Gagal memuat jurnal.');
    entries = Array.isArray(data.journals) ? data.journals : [];
    render(queryText.trim());
  } catch (e) {
    if (e.name === 'AbortError') return;
    $('status').textContent = 'Gagal terhubung ke server backend.';
  }
}

function render(activeQuery = '') {
  $('count').textContent = entries.length;
  $('list').replaceChildren();

  const tanggal = (d) => new Date(`${d}T00:00:00`).toLocaleDateString('id-ID', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  });

  if (!entries.length) {
    $('list').append(el('p', activeQuery ? 'Jurnal tidak ditemukan.' : 'Belum ada jurnal.'));
    return;
  }

  entries.forEach((item) => {
    const card = el('article', '');
    card.className = 'entry';

    const titleEl = document.createElement('h2');
    appendHighlighted(titleEl, item.title, activeQuery);

    const noteEl = document.createElement('p');
    appendHighlighted(noteEl, item.note, activeQuery);

    const actions = el('div', '');
    actions.className = 'actions';
    actions.append(
      button('Edit', () => {
        editId = item.id;
        $('date').value = item.date;
        $('title').value = item.title;
        $('note').value = item.note;
        $('formTitle').textContent = 'Edit jurnal';
        $('cancel').hidden = false;
        form.scrollIntoView({ behavior: 'smooth' });
      }),
      button('Hapus', async () => {
        if (!confirm('Hapus jurnal ini?')) return;
        try {
          const res = await fetch(`${API_BASE}/${encodeURIComponent(item.id)}?username=${encodeURIComponent(user)}`, {
            method: 'DELETE',
          });
          const data = await res.json();
          if (!res.ok || !data.ok) throw new Error(data.message || 'Gagal menghapus.');
          if (editId === item.id) resetForm();
          $('status').textContent = 'Jurnal dihapus.';
          await loadJournals($('search').value);
        } catch (e) {
          $('status').textContent = e.message || 'Gagal menghapus jurnal.';
        }
      })
    );

    card.append(el('time', tanggal(item.date)), titleEl, noteEl, actions);
    $('list').append(card);
  });
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const payload = {
    username: user,
    date: $('date').value,
    title: $('title').value.trim(),
    note: $('note').value.trim(),
  };
  if (!payload.title || !payload.note) {
    $('status').textContent = 'Kegiatan dan keterangan wajib diisi.';
    return;
  }

  const url = editId ? `${API_BASE}/${encodeURIComponent(editId)}` : API_BASE;
  const method = editId ? 'PUT' : 'POST';

  try {
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok || !data.ok) throw new Error(data.message || 'Gagal menyimpan.');
    resetForm();
    $('status').textContent = 'Jurnal tersimpan.';
    await loadJournals($('search').value);
  } catch (err) {
    $('status').textContent = err.message || 'Gagal menyimpan ke server.';
  }
});

$('search').addEventListener('input', () => {
  clearTimeout(searchTimer);
  const val = $('search').value;
  searchTimer = setTimeout(() => {
    loadJournals(val);
  }, 250);
});

$('cancel').addEventListener('click', resetForm);
$('print').addEventListener('click', () => window.print());
$('logout').addEventListener('click', (e) => {
  e.preventDefault();
  sessionStorage.removeItem('username');
  keLogin();
});

$('userName').textContent = user || '';
resetForm();
loadJournals();

const depan = (user || '').split(/[\s._-]+/).filter(Boolean)[0] || 'J';
$('logoName').textContent = depan.charAt(0).toUpperCase() + depan.slice(1);
