// Halaman depan: tombol unduh yang mengikuti perangkat, dan foto aplikasinya sebagai tab.
import { buat } from './situs.js';

// ---------- Unduhan: tombol utamanya mengikuti perangkat yang sedang dipakai ----------

const unduh = document.getElementById('unduh'), namaSistem = { windows: 'Windows', mac: 'Mac', android: 'Android' };
const sistem = /Android/i.test(navigator.userAgent) ? 'android' : /Macintosh/i.test(navigator.userAgent) && navigator.maxTouchPoints < 2 ? 'mac' : 'windows';
const utama = unduh.querySelector('.tombol'), cocok = unduh.querySelector(`[data-sistem="${sistem}"]`);
if (cocok !== utama) {
  const alamat = cocok.href, lama = utama.dataset.sistem;
  Object.assign(cocok, { href: utama.href, textContent: namaSistem[lama] }).dataset.sistem = lama;
  Object.assign(utama, { href: alamat, textContent: `Unduh untuk ${namaSistem[sistem]}` }).dataset.sistem = sistem;
}

// ---------- Tampilan aplikasinya: dua kelompok layar (komputer dan iPhone), satu layar yang tampil ----------
// Tanpa JavaScript semuanya tampil berurutan. Dengan JavaScript nama layarnya menjadi tab, dan kelompoknya dipilih lewat dua tombol.

function jadikanTab(hari, awalan) {
  const kejadian = [...hari.querySelectorAll('.kejadian')];
  const tab = kejadian.map((lembar, urutan) => {
    const tombol = buat('button', { type: 'button', id: `${awalan}-tab-${urutan}`, onclick: () => pilih(urutan) },
      buat('span', { className: 'jam', textContent: lembar.querySelector('.jam').textContent }), buat('span', { className: 'apa', textContent: lembar.querySelector('h3').textContent }));
    tombol.setAttribute('role', 'tab');
    tombol.setAttribute('aria-controls', lembar.id = `${awalan}-${urutan}`);
    lembar.setAttribute('role', 'tabpanel');
    lembar.setAttribute('aria-labelledby', tombol.id);
    return tombol;
  });
  function pilih(nomor, pindahFokus) {
    tab.forEach((tombol, urutan) => {
      tombol.setAttribute('aria-selected', String(urutan === nomor));
      tombol.tabIndex = urutan === nomor ? 0 : -1;
      kejadian[urutan].hidden = urutan !== nomor;
    });
    if (pindahFokus) tab[nomor].focus();
  }
  const daftarJam = buat('div', { className: 'daftar-jam' }, ...tab);
  daftarJam.setAttribute('role', 'tablist');
  daftarJam.setAttribute('aria-label', `Layar di ${hari.dataset.alat}`);
  daftarJam.addEventListener('keydown', kejadianTombol => {
    const sekarang = tab.indexOf(document.activeElement), langkah = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[kejadianTombol.key];
    const tujuan = kejadianTombol.key === 'Home' ? 0 : kejadianTombol.key === 'End' ? tab.length - 1 : langkah ? (sekarang + langkah + tab.length) % tab.length : -1;
    if (sekarang < 0 || tujuan < 0) return;
    kejadianTombol.preventDefault();
    pilih(tujuan, true);
  });
  hari.prepend(daftarJam);
  hari.classList.add('pilih');
  pilih(0);
}

const kelompok = [...document.querySelectorAll('.hari')];
kelompok.forEach((hari, nomor) => jadikanTab(hari, `layar${nomor}`));
const pilihAlat = buat('div', { className: 'pilih-alat' }, ...kelompok.map((hari, nomor) => buat('button', { type: 'button', textContent: hari.dataset.alat, onclick: () => tampilkan(nomor) })));
pilihAlat.setAttribute('role', 'group');
pilihAlat.setAttribute('aria-label', 'Pilih perangkat');
function tampilkan(nomor) {
  kelompok.forEach((hari, urutan) => { hari.hidden = urutan !== nomor; pilihAlat.children[urutan].setAttribute('aria-pressed', String(urutan === nomor)); });
}
kelompok[0].before(pilihAlat);
// Yang membuka dari HP melihat layar HP lebih dulu.
tampilkan(matchMedia('(max-width: 40rem)').matches ? 1 : 0);
