// Dipakai halaman pesan, akun, forum, dan kelola: keadaan masuk, dan tampilan memuat, kosong, serta gagal.
import { buat } from './situs.js';
import { masukGoogle, pantauMasuk, perambanDalamAplikasi, sebab, tersedia } from './api.js';
import { kontak } from './pengaturan.js';

export const memuat = tulisan => buat('p', { className: 'muat', textContent: tulisan });
export const kosong = (judul, pesan, ...tindakan) => buat('div', { className: 'kosong' }, buat('strong', { textContent: judul }), buat('p', { textContent: pesan }), tindakan.length > 0 && buat('div', { className: 'jajar tengah' }, ...tindakan));
export const gagal = (pesan, cobaLagi) => {
  const kotak = buat('div', { className: 'awas' }, buat('p', {}, buat('strong', { textContent: 'Belum berhasil. ' }), pesan), cobaLagi && buat('p', { className: 'sela' }, buat('button', { className: 'tombol', type: 'button', textContent: 'Coba lagi', onclick: cobaLagi })));
  kotak.setAttribute('role', 'alert');
  return kotak;
};

/** Yang tampil selama akun dan forum belum disambungkan ke Firebase. */
export const belumDibuka = apa => kosong(`${apa} belum dibuka`, 'Untuk sekarang, pesanan dan pertanyaan dilayani lewat WhatsApp.',
  buat('a', { className: 'tombol utama', href: `https://wa.me/${kontak.wa}`, textContent: 'Buka WhatsApp' }));

/** Tombol masuk beserta pesan gagalnya. Google menolak masuk dari peramban di dalam aplikasi lain, jadi orangnya diberi tahu lebih dulu. */
export function tombolMasuk(tulisan = 'Masuk dengan Google') {
  const kabar = buat('p', { className: 'salah', hidden: true });
  kabar.setAttribute('role', 'alert');
  const tombol = buat('button', { className: 'tombol utama', type: 'button', textContent: tulisan });
  tombol.addEventListener('click', async () => {
    kabar.hidden = true;
    tombol.disabled = true;
    try { await masukGoogle(); } catch (galat) { kabar.textContent = sebab(galat); kabar.hidden = false; }
    tombol.disabled = false;
  });
  return buat('div', { className: 'tumpuk' },
    perambanDalamAplikasi && buat('p', { className: 'catatan', textContent: 'Anda membuka halaman ini dari dalam aplikasi lain. Google menolak masuk dari sana, jadi buka dulu halaman ini di Chrome atau Safari.' }),
    buat('div', {}, tombol), kabar);
}

/**
 * Menjalankan `gambar(pengguna)` setiap kali keadaan masuknya berubah. Sebelum itu wadahnya berisi tanda memuat.
 * Bila Firebase belum disambungkan, yang tampil adalah keterangan belum dibuka.
 */
export function ikutiMasuk(wadah, apa, gambar) {
  if (!tersedia) { wadah.replaceChildren(belumDibuka(apa)); return; }
  wadah.replaceChildren(memuat('Memeriksa akun'));
  pantauMasuk(gambar).catch(galat => wadah.replaceChildren(gagal(sebab(galat), () => location.reload())));
}

/** Kotak tanya sebelum tindakan yang tidak bisa dibatalkan. Selesai dengan true bila disetujui. */
export function yakin(judul, pesan, setuju) {
  return new Promise(selesai => {
    const kotak = buat('dialog', {},
      buat('h2', { className: 'judul-kotak', textContent: judul }), buat('p', { className: 'sela', textContent: pesan }),
      buat('div', { className: 'jajar sela' },
        buat('button', { className: 'tombol utama', type: 'button', textContent: setuju, onclick: () => kotak.close('ya') }),
        buat('button', { className: 'tombol', type: 'button', textContent: 'Tidak jadi', onclick: () => kotak.close() })));
    kotak.addEventListener('close', () => { kotak.remove(); selesai(kotak.returnValue === 'ya'); });
    document.body.append(kotak);
    kotak.showModal();
  });
}

/** Menjalankan satu tindakan dari sebuah tombol: tombolnya dimatikan selama berjalan, dan gagalnya ditulis di `kabar`. */
export async function jalankan(tombol, kabar, tindakan, berhasil = '') {
  tombol.disabled = true;
  kabar.className = 'redup';
  kabar.textContent = 'Sedang dikerjakan';
  try { await tindakan(); kabar.textContent = berhasil; return true; }
  catch (galat) { kabar.className = 'salah'; kabar.textContent = sebab(galat); return false; }
  finally { tombol.disabled = false; }
}
