// Halaman akun: profil, pesanan, dan lisensi milik orang yang sedang masuk.
import { buat, nomorWa, rupiah, tanggal, tautanWa } from './situs.js';
import { adaServer, apakahPenjual, bacaAnggota, batalkanPesanan, keluar, lepasPerangkat, mintaBayar, namaStatus, pantauLisensiSaya, pantauPesananSaya, saluranBayar, sebab, simpanAnggota } from './api.js';
import { gagal, ikutiMasuk, jalankan, kosong, memuat, tombolMasuk, yakin } from './anggota.js';

const wadah = document.querySelector('#akun'), berhenti = [];
const bagian = (judul, ...isi) => buat('section', { className: 'lembar' }, buat('h2', { className: 'judul-kotak', textContent: judul }), buat('div', { className: 'garis' }), ...isi);
const cap = (tulisan, jenis = '') => buat('span', { className: `cap ${jenis}`.trim(), textContent: tulisan });
const kabarBaru = () => { const kabar = buat('p', { className: 'redup' }); kabar.setAttribute('role', 'status'); return kabar; };
const masa = hari => (!hari ? 'berlaku selamanya' : hari % 365 === 0 ? `berlaku ${hari / 365} tahun` : `berlaku ${hari} hari`);
// Tiga tahap sebuah pesanan. Yang dibatalkan tidak punya jalur, hanya capnya.
const tahap = ['Dipesan', 'Harga dari penjual', 'Lunas'], sampaiTahap = { baru: 1, menunggu: 2, lunas: 3 };
const jalur = status => sampaiTahap[status] && buat('ol', { className: 'jalur' }, ...tahap.map((nama, urutan) => {
  const butir = buat('li', { className: urutan < sampaiTahap[status] ? 'lewat' : '', textContent: nama });
  if (urutan === sampaiTahap[status] - 1) butir.setAttribute('aria-current', 'step');
  return butir;
}));
const berikut = { baru: namaStatus.baru, menunggu: namaStatus.menunggu };
const isiPesanan = pesanan => [pesanan.windows && `${pesanan.windows} Windows`, pesanan.mac && `${pesanan.mac} Mac`, pesanan.ios && 'iPhone dan iPad'].filter(Boolean).join(', ');

ikutiMasuk(wadah, 'Akun', async orang => {
  for (const henti of berhenti.splice(0)) (await henti)?.();
  if (!orang) { wadah.replaceChildren(pintu()); return; }
  try {
    const pesanan = buat('div', {}, memuat('Memuat pesanan')), lisensi = buat('div', {}, memuat('Memuat lisensi'));
    const lama = await bacaAnggota(orang.uid);
    // Yang belum punya profil mengisinya lebih dulu, karena nama itu yang tampil di forum.
    wadah.replaceChildren(sapa(orang, lama), buat('div', { className: lama ? 'dua-kolom' : 'dua-kolom profil-dulu' }, buat('div', { className: 'akun' }, bagian('Pesanan', pesanan), bagian('Lisensi', lisensi)), profil(orang, lama)));
    berhenti.push(pantauPesananSaya(orang.uid, daftar => gambarPesanan(pesanan, daftar), galat => pesanan.replaceChildren(gagal(galat.message))));
    if (adaServer) berhenti.push(pantauLisensiSaya(orang.uid, daftar => gambarLisensi(lisensi, daftar), galat => lisensi.replaceChildren(gagal(galat.message))));
    // Tanpa server lisensi, kodenya dibuat penjual untuk satu komputer dan dikirim lewat WhatsApp.
    else lisensi.replaceChildren(buat('p', { textContent: 'Sesudah lunas, kirim kode komputer dari Pengaturan, Kode lisensi. Kode lisensinya kami balas lewat WhatsApp.' }),
      buat('div', { className: 'sela' }, buat('a', { className: 'tombol', href: tautanWa('Halo, ini kode komputer untuk lisensi Apotek saya: '), textContent: 'Kirim kode komputer lewat WhatsApp' })));
  } catch (galat) { wadah.replaceChildren(gagal(sebab(galat), () => location.reload())); }
});

function profil(orang, lama) {
  const kabar = kabarBaru();
  const isian = (nama, label, nilai, sifat) => buat('div', { className: 'isian' }, buat('label', { htmlFor: `a-${nama}`, textContent: label }), buat('input', { id: `a-${nama}`, name: nama, ...sifat, value: nilai ?? '' }));
  const tombol = buat('button', { className: 'tombol utama', type: 'submit', textContent: 'Simpan profil' });
  const formulir = buat('form', { className: 'formulir', noValidate: true },
    isian('nama', 'Nama Anda di forum', lama?.nama ?? orang.nama.slice(0, 40), { maxLength: 40, autocomplete: 'name' }),
    isian('apotek', 'Nama apotek', lama?.apotek, { maxLength: 60, autocomplete: 'organization' }),
    isian('wa', 'Nomor WhatsApp', lama?.wa, { type: 'tel', inputMode: 'tel', maxLength: 20, autocomplete: 'tel' }),
    buat('div', { className: 'tumpuk' }, buat('div', {}, tombol), kabar));
  let sudahAda = Boolean(lama);
  formulir.addEventListener('submit', async kejadian => {
    kejadian.preventDefault();
    const kotak = formulir.elements, nama = kotak.nama.value.trim(), apotek = kotak.apotek.value.trim(), wa = nomorWa(kotak.wa.value);
    const salah = nama.length < 2 ? ['nama', 'Nama paling sedikit 2 huruf.'] : apotek.length === 1 ? ['apotek', 'Nama apotek paling sedikit 2 huruf.'] : kotak.wa.value.trim() && !wa ? ['wa', 'Nomor WhatsApp belum benar. Contoh: 0812 3456 7890.'] : null;
    if (salah) { kabar.className = 'salah'; kabar.textContent = salah[1]; kotak[salah[0]].focus(); return; }
    if (await jalankan(tombol, kabar, () => simpanAnggota(orang.uid, { nama, wa, apotek }, sudahAda), 'Profil tersimpan.')) sudahAda = true;
  });
  return bagian('Profil',
    !lama && buat('p', { className: 'catatan', textContent: 'Simpan dulu nama Anda. Nama ini yang tampil di forum.' }), buat('div', { className: 'sela' }, formulir));
}

function gambarPesanan(tempat, daftar) {
  if (daftar.length === 0) { tempat.replaceChildren(kosong('Belum ada pesanan', 'Pesanan yang Anda kirim muncul di sini bersama harganya.', buat('a', { className: 'tombol utama', href: 'pesan.html', textContent: 'Buat pesanan' }))); return; }
  tempat.replaceChildren(...daftar.sort((a, b) => b.dibuat - a.dibuat).map(pesanan => {
    const kabar = kabarBaru(), tindakan = buat('div', { className: 'jajar' }), langkah = jalur(pesanan.status);
    if (pesanan.status === 'menunggu') {
      if (pesanan.bayar?.tautan && pesanan.bayar.kedaluwarsa > Date.now()) tindakan.append(buat('a', { className: 'tombol utama', href: pesanan.bayar.tautan, textContent: 'Lanjutkan pembayaran' }));
      else if (adaServer) tindakan.append(buat('button', { className: 'tombol utama', type: 'button', textContent: 'Bayar sekarang', onclick: kejadian => bayar(pesanan, kejadian.currentTarget, kabar) }));
      tindakan.append(buat('a', { className: 'tombol', href: tautanWa(`Halo, saya mau membayar pesanan Apotek nomor ${pesanan.id} untuk ${pesanan.apotek}.`), textContent: 'Bayar lewat WhatsApp' }));
    }
    if (pesanan.status === 'baru' || pesanan.status === 'menunggu') tindakan.append(buat('button', { className: 'tautan', type: 'button', textContent: 'Batalkan pesanan', onclick: async kejadian => {
      const tombol = kejadian.currentTarget;
      if (await yakin('Batalkan pesanan ini?', 'Pesanan yang dibatalkan tidak bisa dibuka lagi. Anda tetap bisa membuat pesanan baru.', 'Batalkan pesanan')) jalankan(tombol, kabar, () => batalkanPesanan(pesanan.id));
    } }));
    return buat('div', { className: 'kelompok' },
      buat('p', {}, buat('strong', { textContent: isiPesanan(pesanan) || 'Pesanan' }), !langkah && ' ', !langkah && cap(namaStatus[pesanan.status] ?? pesanan.status)),
      buat('p', { className: 'kecil redup', textContent: `${pesanan.apotek}, dipesan ${tanggal(pesanan.dibuat)}` }),
      langkah, berikut[pesanan.status] && buat('p', { textContent: berikut[pesanan.status] }),
      pesanan.harga > 0 && buat('p', {}, 'Harga ', buat('strong', { textContent: rupiah(pesanan.harga) }), pesanan.komputer ? ` untuk ${pesanan.komputer} komputer, ${masa(pesanan.masaHari)}` : ''),
      pesanan.catatanPenjual && buat('p', { className: 'tulisan', textContent: `Dari penjual: ${pesanan.catatanPenjual}` }),
      pesanan.lisensi && buat('p', {}, 'Kode lisensi: ', buat('strong', { className: 'pilih-semua', textContent: pesanan.lisensi })),
      tindakan.childElementCount > 0 && tindakan, kabar);
  }));
}

/** Pembeli memilih cara membayar, lalu dibawa ke halaman pembayaran Tripay. */
async function bayar(pesanan, pemicu, kabar) {
  let saluran = [];
  if (!await jalankan(pemicu, kabar, async () => { saluran = (await saluranBayar()).saluran ?? []; })) return;
  if (saluran.length === 0) { kabar.className = 'salah'; kabar.textContent = 'Pembayaran lewat situs belum dibuka. Pakai tombol Bayar lewat WhatsApp.'; return; }
  const kabarKotak = kabarBaru(), lanjut = buat('button', { className: 'tombol utama', type: 'submit', textContent: 'Lanjut ke pembayaran' });
  const pilihan = buat('div', { className: 'opsi' }, ...saluran.map((cara, urutan) => buat('label', {}, buat('input', { type: 'radio', name: 'cara', value: cara.kode, checked: urutan === 0 }),
    buat('span', {}, buat('strong', { textContent: cara.nama }), cara.biaya > 0 && buat('small', { textContent: `Biaya layanan ${rupiah(cara.biaya)}` })))));
  const kotak = buat('dialog');
  const formulir = buat('form', { className: 'formulir' }, buat('h2', { className: 'judul-kotak', textContent: 'Pilih cara membayar' }), buat('p', {}, 'Tagihan ', buat('strong', { textContent: rupiah(pesanan.harga) }), ` untuk ${pesanan.apotek}.`), pilihan,
    buat('div', { className: 'jajar' }, lanjut, buat('button', { className: 'tombol', type: 'button', textContent: 'Tidak jadi', onclick: () => kotak.close() })), kabarKotak);
  formulir.addEventListener('submit', async kejadian => {
    kejadian.preventDefault();
    let hasil;
    if (await jalankan(lanjut, kabarKotak, async () => { hasil = await mintaBayar(pesanan.id, new FormData(formulir).get('cara')); }, 'Membuka halaman pembayaran')) location.href = hasil.tautan;
  });
  kotak.append(formulir);
  kotak.addEventListener('close', () => kotak.remove());
  document.body.append(kotak);
  kotak.showModal();
}

async function salin(teks, kabar) {
  try { await navigator.clipboard.writeText(teks); kabar.className = 'redup'; kabar.textContent = 'Kode tersalin.'; }
  catch { kabar.className = 'salah'; kabar.textContent = 'Tidak bisa menyalin. Blok kodenya, lalu salin sendiri.'; }
}

function gambarLisensi(tempat, daftar) {
  if (daftar.length === 0) { tempat.replaceChildren(kosong('Belum ada lisensi', 'Kode lisensi muncul di sini sesudah pesanan lunas.')); return; }
  tempat.replaceChildren(...daftar.sort((a, b) => b.dibuat - a.dibuat).map(lisensi => {
    const kabar = kabarBaru(), perangkat = Object.entries(lisensi.perangkat ?? {}), habis = lisensi.sampai > 0 && lisensi.sampai < Date.now(), aktif = lisensi.status === 'aktif' && !habis;
    return buat('div', { className: 'kelompok' },
      buat('p', { className: 'kode-lisensi', textContent: lisensi.id }),
      buat('p', {}, cap(lisensi.status !== 'aktif' ? 'Dicabut' : habis ? 'Masa berlakunya habis' : 'Aktif', aktif ? 'jadi' : 'tunggu'), ` ${lisensi.apotek}, untuk ${lisensi.komputer} komputer, ${lisensi.sampai > 0 ? `berlaku sampai ${tanggal(lisensi.sampai)}` : 'berlaku selamanya'}`),
      buat('div', { className: 'jajar' }, buat('button', { className: 'tombol', type: 'button', textContent: 'Salin kode', onclick: () => salin(lisensi.id, kabar) })),
      buat('p', { className: 'kecil redup', textContent: 'Masukkan kode ini di aplikasi: buka Pengaturan, lalu Lisensi.' }),
      perangkat.length === 0 ? buat('p', { className: 'kecil redup', textContent: 'Belum ada komputer yang memakai kode ini.' }) : buat('div', {},
        buat('p', {}, buat('strong', { textContent: `Dipakai di ${perangkat.length} dari ${lisensi.komputer} komputer` })),
        ...perangkat.map(([nomor, alat]) => buat('div', { className: 'baris' },
          buat('div', {}, buat('p', { textContent: `${alat.nama} (${alat.sistem})` }), buat('p', { className: 'kecil redup', textContent: `Terakhir dipakai ${tanggal(alat.terakhir)}` })),
          adaServer && buat('button', { className: 'tautan', type: 'button', textContent: 'Lepas komputer ini', onclick: async kejadian => {
            const tombol = kejadian.currentTarget;
            if (await yakin(`Lepas ${alat.nama}?`, 'Komputer itu akan meminta kode lisensi lagi. Dalam 30 hari, paling banyak 2 komputer bisa dilepas.', 'Lepas komputer ini')) jalankan(tombol, kabar, () => lepasPerangkat(lisensi.id, nomor), 'Komputer dilepas.');
          } })))),
      kabar);
  }));
}

/** Baris paling atas sesudah masuk: siapa yang masuk, dan jalan ke tempat lain. */
function sapa(orang, lama) {
  const kabar = kabarBaru(), keluarTombol = buat('button', { className: 'tombol', type: 'button', textContent: 'Keluar', onclick: kejadian => jalankan(kejadian.currentTarget, kabar, keluar) });
  const tindakan = buat('div', { className: 'jajar' }, buat('a', { className: 'tombol', href: 'pesan.html', textContent: 'Buat pesanan' }), buat('a', { className: 'tombol', href: 'forum.html', textContent: 'Buka forum' }), keluarTombol);
  apakahPenjual(orang.uid).then(ya => { if (ya) keluarTombol.before(buat('a', { className: 'tombol', href: 'kelola.html', textContent: 'Kelola pesanan' })); });
  return buat('div', { className: 'sapa' },
    buat('div', {}, buat('h2', { className: 'judul-kotak', textContent: `Halo, ${lama?.nama || orang.nama || 'pemakai Apotek'}` }), buat('p', { className: 'redup', textContent: orang.email })), tindakan, kabar);
}

/** Yang tampil sebelum masuk: apa isi akun, lalu tombol masuknya. */
function pintu() {
  const butir = tulisan => buat('li', { textContent: tulisan });
  return buat('section', { className: 'lembar pintu' }, buat('h2', { className: 'judul-kotak', textContent: 'Masuk ke akun Anda' }), buat('div', { className: 'garis' }),
    buat('ul', { className: 'butir' }, butir('Melihat pesanan Anda beserta harga dan statusnya.'), butir('Bertanya dan memberi saran di forum.'),
      butir(adaServer ? 'Menyalin kode lisensi dan melihat komputer yang memakainya.' : 'Kode lisensinya kami kirim lewat WhatsApp sesudah pesanan lunas.')),
    buat('div', { className: 'sela' }, tombolMasuk()),
    buat('p', { className: 'kecil redup sela' }, 'Yang disimpan dari akun Anda dijelaskan di halaman ', buat('a', { href: 'privasi.html', textContent: 'Privasi' }), '.'));
}
