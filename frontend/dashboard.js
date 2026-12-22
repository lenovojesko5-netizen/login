// Hanya front-end: kalau belum login, balik ke halaman login
function cekLogin() {
  let user = null;
  try {
    user = sessionStorage.getItem('username');
  } catch (e) {}

  if (!user) location.replace('login.html');
  else document.getElementById('userName').textContent = user;
}

cekLogin();
// Cek lagi kalau halaman dibuka lewat tombol Back
window.addEventListener('pageshow', cekLogin);

document.getElementById('logout').addEventListener('click', (e) => {
  e.preventDefault();
  try {
    sessionStorage.removeItem('username');
  } catch (err) {}
  location.replace('login.html');
});