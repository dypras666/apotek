// Halaman pesan. Sebelum akun dibuka (Firebase belum disambungkan), pesanan dikirim lewat WhatsApp.
// Sesudahnya pesanan disimpan ke akun Google pembeli, supaya harga, pembayaran, dan kode lisensinya terlihat di halaman Akun.
import { buat, ingat, nomorWa, tautanWa } from './situs.js';
import { bacaAnggota, buatPesanan, masukGoogle, pantauMasuk, sebab, simpanAnggota, tersedia } from './api.js';
import { unduhan } from './pengaturan.js';

const formulir = document.querySelector('#pesan'), kabar = document.querySelector('#kabar-pesan'), tombol = document.querySelector('#kirim'), masuk = document.querySelector('#masuk-pesan');
const isian = nama => formulir.elements[nama];
let orang = null, profil = null;

isian('apotek').value = ingat.baca('apotek') ?? '';
if (unduhan) document.querySelector('#langkah-akhir').textContent = 'Sesudah pembayaran masuk, kode lisensinya muncul di halaman Akun.';

function baca() {
  const bilangan = nama => Math.min(50, Math.max(0, Math.trunc(Number(isian(nama).value) || 0)));
  return { apotek: isian('apotek').value.trim(), nama: isian('nama').value.trim(), wa: nomorWa(isian('wa').value), windows: bilangan('windows'), mac: bilangan('mac'), ios: isian('ios').checked, catatan: isian('catatan').value.trim() };
}

/** Menulis pesan salah di bawah isiannya dan pindah ke isian salah yang pertama. Hasilnya true bila semuanya benar. */
function periksa(isi) {
  const salah = {
    apotek: isi.apotek.length < 2 && 'Tulis nama apoteknya.',
    nama: isi.nama.length < 2 && 'Tulis nama Anda.',
    wa: !isi.wa && 'Tulis nomor WhatsApp yang aktif, misalnya 0812 3456 7890.',
    jumlah: isi.windows + isi.mac === 0 && !isi.ios && 'Isi jumlah komputer, atau centang versi iPhone dan iPad.',
  };
  let pertama = null;
  for (const [nama, pesan] of Object.entries(salah)) {
    const tempat = document.querySelector(`#s-${nama}`), kotak = isian(nama === 'jumlah' ? 'windows' : nama);
    tempat.textContent = pesan || '';
    tempat.hidden = !pesan;
    if (nama !== 'jumlah') kotak.setAttribute('aria-invalid', String(Boolean(pesan)));
    if (pesan) pertama ??= kotak;
  }
  pertama?.focus();
  return !pertama;
}

const komputer = isi => [isi.windows && `${isi.windows} Windows`, isi.mac && `${isi.mac} Mac`].filter(Boolean).join(', ') || 'tidak ada';
const pesanWa = (isi, nomor) => ['Halo, saya ingin memesan Apotek.', nomor && `Nomor pesanan: ${nomor}`, `Apotek: ${isi.apotek}`, `Nama: ${isi.nama}`, `WhatsApp: ${isi.wa}`, `Komputer: ${komputer(isi)}`,
  isi.ios && 'iPhone dan iPad: ingin mencoba', isi.catatan && `Catatan: ${isi.catatan}`].filter(Boolean).join('\n');

function lewatWa() {
  const isi = baca();
  if (!periksa(isi)) return;
  ingat.tulis('apotek', isi.apotek);
  kabar.className = 'redup';
  kabar.textContent = 'WhatsApp dibuka dengan pesan yang sudah terisi. Tekan kirim di sana.';
  location.href = tautanWa(pesanWa(isi));
}

async function simpan() {
  const isi = baca();
  if (!periksa(isi)) return;
  ingat.tulis('apotek', isi.apotek);
  tombol.disabled = true;
  kabar.className = 'redup';
  kabar.textContent = 'Menyimpan pesanan';
  try {
    orang ??= await masukGoogle();
    profil ??= await bacaAnggota(orang.uid);
    if (!profil) await simpanAnggota(orang.uid, isi, false);
    const { catatan, ...pokok } = isi;
    const nomor = await buatPesanan(orang, catatan ? isi : pokok);
    const kotak = buat('div', { className: 'tumpuk', tabIndex: -1 },
      buat('p', {}, buat('strong', { textContent: 'Pesanan tersimpan. ' }), 'Harganya kami kirim ke WhatsApp Anda, dan muncul juga di halaman Akun.'),
      buat('div', { className: 'jajar' },
        buat('a', { className: 'tombol utama', href: 'akun.html', textContent: 'Lihat pesanan di Akun' }),
        buat('a', { className: 'tombol', href: tautanWa(pesanWa(isi, nomor)), textContent: 'Kabari penjual lewat WhatsApp' })));
    kotak.setAttribute('role', 'status');
    masuk.replaceChildren();
    formulir.replaceWith(kotak);
    kotak.focus();
  } catch (galat) {
    kabar.className = 'salah';
    kabar.textContent = sebab(galat);
    tombol.disabled = false;
  }
}

if (tersedia) {
  tombol.textContent = 'Kirim pesanan';
  tombol.after(buat('button', { className: 'tautan', type: 'button', textContent: 'Kirim lewat WhatsApp saja', onclick: lewatWa }));
  pantauMasuk(async pengguna => {
    orang = pengguna;
    profil = null;
    if (!pengguna) { masuk.replaceChildren(buat('p', { className: 'catatan', textContent: 'Saat pesanan dikirim, Anda diminta masuk dengan Google. Pesanan dan kode lisensinya tersimpan di akun itu.' })); return; }
    masuk.replaceChildren(buat('p', { className: 'catatan', textContent: `Masuk sebagai ${pengguna.email}. Pesanan ini tersimpan di akun tersebut.` }));
    profil = await bacaAnggota(pengguna.uid).catch(() => null);
    for (const nama of ['apotek', 'nama', 'wa']) if (!isian(nama).value && profil?.[nama]) isian(nama).value = profil[nama];
    if (!isian('nama').value) isian('nama').value = pengguna.nama;
  }).catch(galat => { kabar.className = 'salah'; kabar.textContent = `${sebab(galat)} Pesanan masih bisa dikirim lewat WhatsApp.`; });
}
formulir.addEventListener('submit', kejadian => { kejadian.preventDefault(); if (tersedia) simpan(); else lewatWa(); });
