// Dipakai di semua halaman: menu, nama apotek yang pernah diketik, dan tautan WhatsApp.
import { firebase, kontak } from './pengaturan.js';

/** Penyimpanan peramban bisa ditolak, misalnya di jendela penyamaran. Halamannya tetap jalan, hanya tidak mengingat. */
export const ingat = {
  baca(kunci) { try { return JSON.parse(localStorage.getItem(kunci)); } catch { return null; } },
  tulis(kunci, isi) { try { localStorage.setItem(kunci, JSON.stringify(isi)); } catch { /* tidak diingat */ } },
  hapus(kunci) { try { localStorage.removeItem(kunci); } catch { /* memang tidak ada */ } },
};

export const namaApotek = () => ingat.baca('apotek')?.trim() || '';

/** Membuat unsur halaman. Tulisan selalu masuk lewat textContent, jadi ketikan orang tidak pernah dijalankan sebagai HTML. */
export function buat(tanda, sifat = {}, ...anak) {
  const unsur = Object.assign(document.createElement(tanda), sifat);
  unsur.append(...anak.filter(item => item != null && item !== false && item !== ''));
  return unsur;
}

export const rupiah = angka => `Rp ${Math.round(angka).toLocaleString('id-ID')}`;
const namaBulan = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'], dua = angka => String(angka).padStart(2, '0');
export const tanggal = waktu => { const saat = new Date(waktu); return `${saat.getDate()} ${namaBulan[saat.getMonth()]} ${saat.getFullYear()}`; };
export const tanggalJam = waktu => { const saat = new Date(waktu); return `${tanggal(waktu)} ${dua(saat.getHours())}.${dua(saat.getMinutes())}`; };
/** Nomor ditulis orang dengan banyak cara: 0812, +62 812, 62812. Hasilnya selalu 62812, atau kosong bila bukan nomor. */
export function nomorWa(teks) {
  let angka = String(teks ?? '').replace(/\D/g, '');
  if (angka.startsWith('0')) angka = `62${angka.slice(1)}`;
  else if (angka.startsWith('8')) angka = `62${angka}`;
  return /^62\d{8,13}$/.test(angka) ? angka : '';
}
export const tautanWa = pesan => `https://wa.me/${kontak.wa}?text=${encodeURIComponent(pesan)}`;

const untuk = nama => (nama ? ` untuk ${/^apotek\b/i.test(nama) ? nama : `Apotek ${nama}`}` : '');
export const pesananSingkat = () => `Halo, saya mau pesan aplikasi Apotek${untuk(namaApotek())}. Berapa harganya?`;
const pesanan = {
  pesan: pesananSingkat,
  undangan: () => `Halo, saya mau mencoba aplikasi Apotek di iPhone atau iPad${untuk(namaApotek())}. Mohon kirim undangannya.`,
  bantuan: () => `Halo, saya butuh bantuan memakai aplikasi Apotek${untuk(namaApotek())}: `,
};

/** Tautan WhatsApp selalu memakai nama apotek terakhir yang diketik di halaman mana pun. */
export function segarkanTautan() {
  for (const tautan of document.querySelectorAll('a[data-wa]')) tautan.href = tautanWa(pesanan[tautan.dataset.wa]());
}
segarkanTautan();

if (firebase) for (const tautan of document.querySelectorAll('[data-akun]')) tautan.hidden = false;

// Menu di layar sempit ditutup begitu salah satu tautannya ditekan, juga bila tujuannya ada di halaman yang sama.
const menu = document.getElementById('menu');
menu?.addEventListener('click', event => { if (event.target.closest('a') && menu.matches(':popover-open')) menu.hidePopover(); });
