// Halaman depan: etiket yang bisa ditulisi, dan peragaan sambungan putus.
import { ingat, segarkanTautan, tanggal } from './situs.js';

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
