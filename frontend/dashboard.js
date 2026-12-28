// Hanya front-end: jurnal disimpan di browser ini (localStorage)
let user = null;
try { user = sessionStorage.getItem('username'); } catch (e) {}

function keLogin() { location.replace('login.html'); }
if (!user) keLogin();
window.addEventListener('pageshow', () => {
  if (!sessionStorage.getItem('username')) keLogin();
});

const $ = (id) => document.getElementById(id);
const form = $('journalForm');
const key = 'jurnal:' + user;
let entries = [];
let editId = null;

try {
  entries = JSON.parse(localStorage.getItem(key)) || [];
} catch (e) {
  $('status').textContent = 'Jurnal lama gagal dibaca.';
  form.querySelector('[type="submit"]').disabled = true;
}

function save(next) {
  try {
    localStorage.setItem(key, JSON.stringify(next));
    entries = next;
    render();
    return true;
  } catch (e) {
    $('status').textContent = 'Gagal menyimpan di browser ini.';
    return false;
  }
}

function resetForm() {
  editId = null;
  form.reset();
  $('date').value = new Date().toLocaleDateString('en-CA'); // hari ini
  $('formTitle').textContent = 'Tulis jurnal';
  $('cancel').hidden = true;
}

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

function render() {
  $('count').textContent = entries.length;
  $('list').replaceChildren();
  const query = $('search').value.trim().toLowerCase();
  const tanggal = (d) => new Date(d + 'T00:00').toLocaleDateString('id-ID', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  });
  const found = entries.filter((x) =>
    [x.title, x.note, x.date, tanggal(x.date)].join(' ').toLowerCase().includes(query));
  if (!found.length) {
    $('list').append(el('p', query ? 'Jurnal tidak ditemukan.' : 'Belum ada jurnal.'));
  }

  found.sort((a, b) => b.date.localeCompare(a.date)).forEach((item) => {
    const card = el('article', '');
    card.className = 'entry';
    const date = tanggal(item.date);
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
      button('Hapus', () => {
        if (!confirm('Hapus jurnal ini?')) return;
        if (save(entries.filter((x) => x.id !== item.id)) && editId === item.id) resetForm();
      })
    );
    card.append(el('time', date), el('h2', item.title), el('p', item.note), actions);
    $('list').append(card);
  });
}

form.addEventListener('submit', (e) => {
  e.preventDefault();
  const item = {
    id: editId || Date.now(),
    date: $('date').value,
    title: $('title').value.trim(),
    note: $('note').value.trim(),
  };
  if (!item.title || !item.note) {
    $('status').textContent = 'Kegiatan dan keterangan wajib diisi.';
    return;
  }
  if (save([...entries.filter((x) => x.id !== item.id), item])) {
    resetForm();
    $('status').textContent = 'Jurnal tersimpan.';
  }
});

$('cancel').addEventListener('click', resetForm);
$('search').addEventListener('input', render);
$('print').addEventListener('click', () => window.print());
$('logout').addEventListener('click', (e) => {
  e.preventDefault();
  sessionStorage.removeItem('username');
  keLogin();
});

$('userName').textContent = user || '';
resetForm();
render();

// Logo: nama depan (kata pertama dari username)
const depan = (user || '').split(/[\s._-]+/).filter(Boolean)[0] || 'J';
$('logoName').textContent = depan.charAt(0).toUpperCase() + depan.slice(1);