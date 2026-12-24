// Halaman depan: etiket yang bisa ditulisi, dan peragaan sambungan putus.
import { buat, ingat, segarkanTautan, tanggal } from './situs.js';

// ---------- Etiket ----------

const etiket = document.getElementById('etiket'), nama = document.getElementById('nama-apotek');
const isi = Object.fromEntries([...etiket.querySelectorAll('[data-isi]')].map(bagian => [bagian.dataset.isi, bagian]));
const obat = {
  minum: { aturan: '1 x sehari 1 kapsul sebelum makan', obat: 'Omeprazol 20 mg', jumlah: '10 kapsul' },
  luar: { aturan: '2 x sehari oleskan tipis', obat: 'Hidrokortison krim 2,5%', jumlah: '1 tube' },
};

const tulisNama = () => { isi.nama.textContent = nama.value.trim() || nama.placeholder; };
nama.value = ingat.baca('apotek') ?? '';
tulisNama();
nama.addEventListener('input', () => {
  tulisNama();
  ingat.tulis('apotek', nama.value);
  segarkanTautan();
});

function pakaiJenis(jenis) {
  etiket.classList.toggle('luar', jenis === 'luar');
  for (const [bagian, tulisan] of Object.entries(obat[jenis])) isi[bagian].textContent = tulisan;
}
for (const pilihan of document.querySelectorAll('input[name="jenis"]')) {
  // Peramban mengembalikan pilihan terakhir saat halaman dimuat ulang, jadi etiketnya ikut disesuaikan.
  if (pilihan.checked) pakaiJenis(pilihan.value);
  pilihan.addEventListener('change', () => pakaiJenis(pilihan.value));
}

isi.tanggal.textContent = tanggal(Date.now());

// ---------- Sambungan putus ----------

const peragaan = document.getElementById('peragaan');
const bagian = (jenis, kunci) => peragaan.querySelector(`[data-${jenis}="${kunci}"]`);
let kasir = 12, server = 12, tersambung = true;

function gambar(kabar) {
  const tertunda = kasir - server;
  peragaan.classList.toggle('lepas', !tersambung);
  bagian('angka', 'kasir').textContent = kasir;
  bagian('angka', 'server').textContent = server;
  bagian('kata', 'kabel').textContent = tersambung ? 'Tersambung' : 'Terputus';
  bagian('kata', 'kasir').textContent = tertunda ? `${tertunda} nota menunggu dikirim.` : 'Semua sudah terkirim.';
  bagian('kata', 'server').textContent = tertunda ? 'Menunggu kasir tersambung lagi.' : 'Sama dengan kasir.';
  bagian('aksi', 'sambung').textContent = tersambung ? 'Putuskan sambungan' : 'Sambungkan lagi';
  bagian('kata', 'status').textContent = kabar;
}

bagian('aksi', 'jual').addEventListener('click', () => {
  kasir += 1;
  if (tersambung) server = kasir;
  gambar(tersambung ? `Terjual. Kasir dan server sama-sama ${kasir} nota.` : `Terjual tanpa sambungan. ${kasir - server} nota menunggu dikirim.`);
});
bagian('aksi', 'sambung').addEventListener('click', () => {
  const tertunda = kasir - server;
  tersambung = !tersambung;
  if (tersambung) server = kasir;
  gambar(!tersambung ? 'Sambungan terputus. Kasir tetap bisa berjualan.' : tertunda ? `Tersambung lagi. ${tertunda} nota terkirim ke server.` : 'Tersambung lagi.');
});

// ---------- Unduhan: tombol utamanya mengikuti perangkat yang sedang dipakai ----------

const unduh = document.getElementById('unduh'), namaSistem = { windows: 'Windows', mac: 'Mac', android: 'Android' };
const sistem = /Android/i.test(navigator.userAgent) ? 'android' : /Macintosh/i.test(navigator.userAgent) && navigator.maxTouchPoints < 2 ? 'mac' : 'windows';
const utama = unduh.querySelector('.tombol'), cocok = unduh.querySelector(`[data-sistem="${sistem}"]`);
if (cocok !== utama) {
  const alamat = cocok.href, lama = utama.dataset.sistem;
  Object.assign(cocok, { href: utama.href, textContent: namaSistem[lama] }).dataset.sistem = lama;
  Object.assign(utama, { href: alamat, textContent: `Unduh untuk ${namaSistem[sistem]}` }).dataset.sistem = sistem;
}

// ---------- Satu hari di apotek: enam kejadian, satu yang tampil ----------
// Tanpa JavaScript keenamnya tampil berurutan. Dengan JavaScript jamnya menjadi tab, supaya halamannya tidak sepanjang itu.

const hari = document.querySelector('.hari'), kejadian = [...hari.querySelectorAll('.kejadian')];
const tab = kejadian.map((lembar, urutan) => {
  const tombol = buat('button', { type: 'button', id: `jam-${urutan}`, onclick: () => pilih(urutan) },
    buat('span', { className: 'jam', textContent: lembar.querySelector('.jam').textContent }), buat('span', { className: 'apa', textContent: lembar.querySelector('h3').textContent }));
  tombol.setAttribute('role', 'tab');
  tombol.setAttribute('aria-controls', lembar.id = `kejadian-${urutan}`);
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
daftarJam.setAttribute('aria-labelledby', 'hari');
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
