// Halaman penjual: memberi harga, menandai lunas, mencabut lisensi, dan membuka blokir forum.
// Hak penjual ditentukan aturan database (daftar `admin`), bukan halaman ini. Tanpa hak itu, semua tulisannya ditolak server.
import { buat, rupiah, tanggal, tanggalJam } from './situs.js';
import { adaServer, apakahPenjual, blokir, keluar, namaStatus, pantauBlokir, pantauSemuaLisensi, pantauSemuaPesanan, sebab, ubahLisensi, ubahPesanan } from './api.js';
import { gagal, ikutiMasuk, jalankan, kosong, memuat, tombolMasuk, yakin } from './anggota.js';

const wadah = document.querySelector('#kelola'), berhenti = [];
const bagian = (judul, ...isi) => buat('section', { className: 'lembar' }, buat('h2', { className: 'judul-kotak', textContent: judul }), buat('div', { className: 'garis' }), ...isi);
const cap = (tulisan, jenis = '') => buat('span', { className: `cap ${jenis}`.trim(), textContent: tulisan });
const kabarBaru = () => { const kabar = buat('p', { className: 'redup' }); kabar.setAttribute('role', 'status'); return kabar; };
const masa = hari => (!hari ? 'berlaku selamanya' : hari % 365 === 0 ? `berlaku ${hari / 365} tahun` : `berlaku ${hari} hari`);
const isiPesanan = pesanan => [pesanan.windows && `${pesanan.windows} Windows`, pesanan.mac && `${pesanan.mac} Mac`, pesanan.ios && 'iPhone dan iPad'].filter(Boolean).join(', ');
const sedangMengetik = tempat => tempat.contains(document.activeElement) && /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName);
let saring = 'buka';

ikutiMasuk(wadah, 'Halaman kelola', async orang => {
  for (const henti of berhenti.splice(0)) (await henti)?.();
  if (!orang) { wadah.replaceChildren(Object.assign(bagian('Masuk sebagai penjual', tombolMasuk()), { className: 'lembar pintu' })); return; }
  try {
    const kabar = kabarBaru(), tombolKeluar = buat('button', { className: 'tombol', type: 'button', textContent: 'Keluar', onclick: kejadian => jalankan(kejadian.currentTarget, kabar, keluar) });
    if (!await apakahPenjual(orang.uid)) {
      wadah.replaceChildren(Object.assign(bagian('Akun ini bukan penjual',
        buat('p', { textContent: `Anda masuk sebagai ${orang.email}. Untuk menjadikannya penjual, buka Firebase Console, lalu Realtime Database. Di dalam "admin", tambahkan nomor akun di bawah ini dengan nilai true.` }),
        buat('p', { className: 'pilih-semua sela', textContent: orang.uid }), buat('div', { className: 'jajar sela' }, buat('button', { className: 'tombol utama', type: 'button', textContent: 'Salin nomor akun', onclick: () => navigator.clipboard.writeText(orang.uid).then(
          () => { kabar.className = 'redup'; kabar.textContent = 'Nomor akun tersalin.'; }, () => { kabar.className = 'salah'; kabar.textContent = 'Tidak bisa menyalin. Blok nomornya, lalu salin sendiri.'; }) }), tombolKeluar), kabar), { className: 'lembar sedang' }));
      return;
    }
    const pesanan = buat('div', {}, memuat('Memuat pesanan')), lisensi = buat('div', {}, memuat('Memuat lisensi')), diblokir = buat('div', {}, memuat('Memuat daftar blokir'));
    const pilih = buat('div', { className: 'saring' });
    pilih.setAttribute('role', 'group');
    pilih.setAttribute('aria-label', 'Saring pesanan');
    let semua = [], tertunda = false;
    const termasuk = (satu, kode) => (kode === 'buka' ? satu.status === 'baru' || satu.status === 'menunggu' : satu.status === kode);
    const gambarPesanan = () => {
      // Selama penjual mengetik harga, daftar tidak digambar ulang. Kalau digambar, ketikannya hilang.
      if (sedangMengetik(pesanan)) { tertunda = true; return; }
      tertunda = false;
      pilih.replaceChildren(...[['buka', 'Belum selesai'], ['lunas', 'Lunas'], ['batal', 'Dibatalkan']].map(([kode, nama]) => {
        const tombol = buat('button', { type: 'button', textContent: nama, onclick: () => { saring = kode; gambarPesanan(); } });
        tombol.setAttribute('aria-pressed', String(saring === kode));
        // Jumlahnya ditulis lewat gaya, supaya tulisan tombolnya tetap satu kata.
        tombol.dataset.jumlah = semua.filter(satu => termasuk(satu, kode)).length;
        return tombol;
      }));
      const tampil = semua.filter(satu => termasuk(satu, saring)).sort((a, b) => b.dibuat - a.dibuat);
      pesanan.replaceChildren(...(tampil.length > 0 ? tampil.map(kartuPesanan) : [kosong('Tidak ada pesanan di bagian ini', 'Pesanan baru muncul di sini begitu pembeli mengirimnya.')]));
    };
    pesanan.addEventListener('focusout', () => setTimeout(() => { if (tertunda) gambarPesanan(); }, 0));
    wadah.replaceChildren(
      buat('div', { className: 'sapa' }, buat('div', {}, buat('h2', { className: 'judul-kotak', textContent: 'Halaman penjual' }), buat('p', { className: 'redup', textContent: orang.email })),
        buat('div', { className: 'jajar' }, buat('a', { className: 'tombol', href: 'akun.html', textContent: 'Akun saya' }), buat('a', { className: 'tombol', href: 'forum.html', textContent: 'Buka forum' }), tombolKeluar), kabar),
      buat('div', { className: 'dua-kolom' }, bagian('Pesanan', pilih, buat('div', { className: 'sela' }, pesanan)), buat('div', { className: 'akun' }, bagian('Lisensi', lisensi), bagian('Diblokir dari forum', diblokir))));
    berhenti.push(pantauSemuaPesanan(daftar => { semua = daftar; gambarPesanan(); }, galat => pesanan.replaceChildren(gagal(galat.message))));
    if (adaServer) berhenti.push(pantauSemuaLisensi(daftar => gambarLisensi(lisensi, daftar), galat => lisensi.replaceChildren(gagal(galat.message))));
    else lisensi.replaceChildren(buat('p', { textContent: 'Buat kodenya di komputer Anda dengan node Lisensi/buat.mjs, lalu kirim lewat WhatsApp.' }));
    berhenti.push(pantauBlokir(daftar => gambarBlokir(diblokir, daftar), galat => diblokir.replaceChildren(gagal(galat.message))));
  } catch (galat) { wadah.replaceChildren(gagal(sebab(galat), () => location.reload())); }
});

function kartuPesanan(pesanan) {
  const kabar = kabarBaru(), buka = pesanan.status === 'baru' || pesanan.status === 'menunggu', nomor = pesanan.id;
  const isian = (kotak, label) => buat('div', { className: 'isian' }, buat('label', { htmlFor: kotak.id, textContent: label }), kotak);
  const harga = buat('input', { type: 'number', id: `h-${nomor}`, min: 0, step: 1000, inputMode: 'numeric', value: pesanan.harga ?? '' });
  const komputer = buat('input', { type: 'number', id: `k-${nomor}`, min: 1, max: 100, inputMode: 'numeric', value: pesanan.komputer ?? Math.max(1, (pesanan.windows ?? 0) + (pesanan.mac ?? 0)) });
  const lama = buat('select', { id: `m-${nomor}` }, ...[[0, 'Selamanya'], [365, '1 tahun'], [30, '30 hari']].map(([hari, nama]) => buat('option', { value: String(hari), textContent: nama })));
  lama.value = String(pesanan.masaHari ?? 0);
  const catatan = buat('textarea', { id: `c-${nomor}`, className: 'pendek', maxLength: 500, value: pesanan.catatanPenjual ?? '' });
  const kirimHarga = buat('button', { className: 'tombol utama', type: 'button', textContent: pesanan.status === 'baru' ? 'Kirim harga' : 'Ubah harga', onclick: () => {
    const angka = Math.round(Number(harga.value)), kursi = Math.trunc(Number(komputer.value));
    kabar.className = 'salah';
    if (!(angka >= 1000)) { kabar.textContent = 'Isi harganya dalam rupiah.'; harga.focus(); return; }
    if (!(kursi >= 1 && kursi <= 100)) { kabar.textContent = 'Jumlah komputer antara 1 dan 100.'; komputer.focus(); return; }
    jalankan(kirimHarga, kabar, () => ubahPesanan(nomor, { harga: angka, komputer: kursi, masaHari: Number(lama.value), catatanPenjual: catatan.value.trim() || null, status: 'menunggu', bayar: null }), 'Harga terkirim.');
  } });
  const tanya = (tulisan, kelas, pertanyaan, kerja) => buat('button', { className: kelas, type: 'button', textContent: tulisan, onclick: async kejadian => { const pemicu = kejadian.currentTarget; if (await yakin(...pertanyaan)) jalankan(pemicu, kabar, kerja); } });
  const kabari = `Halo ${pesanan.nama}, harga Apotek untuk ${pesanan.apotek} (${isiPesanan(pesanan)}) ${rupiah(pesanan.harga ?? 0)}, ${masa(pesanan.masaHari)}. Pembayarannya bisa lewat halaman Akun di situs kami.`;
  const rinci = (...pasangan) => buat('dl', { className: 'rinci' }, ...pasangan.filter(Boolean).flatMap(([nama, isi]) => [buat('dt', { textContent: nama }), buat('dd', {}, isi)]));
  return buat('div', { className: 'kelompok' },
    buat('div', { className: 'jajar antara' }, buat('p', {}, buat('strong', { textContent: pesanan.apotek }), ' ', cap(namaStatus[pesanan.status] ?? pesanan.status, pesanan.status === 'lunas' ? 'jadi' : buka ? 'tunggu' : '')),
      buat('p', { className: 'kecil redup', textContent: tanggalJam(pesanan.dibuat) })),
    rinci(['Pesanan', isiPesanan(pesanan) || 'Tanpa perangkat'], ['Pembeli', pesanan.nama], ['WhatsApp', buat('a', { href: `https://wa.me/${pesanan.wa}`, textContent: pesanan.wa })], ['Email', pesanan.email],
      pesanan.catatan && ['Catatan', pesanan.catatan], ['Nomor', nomor]),
    pesanan.bayar?.masalah && buat('p', { className: 'salah', textContent: pesanan.bayar.masalah }),
    !buka && pesanan.harga > 0 && buat('p', {}, 'Harga ', buat('strong', { textContent: rupiah(pesanan.harga) }), ` untuk ${pesanan.komputer} komputer, ${masa(pesanan.masaHari)}`),
    pesanan.status === 'lunas' && (pesanan.lisensi ? buat('p', {}, 'Kode lisensi: ', buat('strong', { className: 'pilih-semua', textContent: pesanan.lisensi }))
      : buat('p', { className: adaServer ? 'salah' : 'kecil redup', textContent: adaServer ? 'Kode lisensi sedang diterbitkan. Bila tidak muncul dalam satu menit, periksa log Cloud Functions.' : 'Minta kode komputer pembeli, buat kode lisensinya, lalu kirim lewat WhatsApp.' })),
    buka && buat('div', { className: 'formulir' }, buat('div', { className: 'tiga' }, isian(harga, 'Harga (Rp)'), isian(komputer, 'Jumlah komputer'), isian(lama, 'Masa berlaku')), isian(catatan, 'Catatan untuk pembeli (boleh kosong)')),
    buka && buat('div', { className: 'jajar' }, kirimHarga,
      pesanan.status === 'menunggu' && buat('a', { className: 'tombol', href: `https://wa.me/${pesanan.wa}?text=${encodeURIComponent(kabari)}`, textContent: 'Kabari lewat WhatsApp' }),
      pesanan.status === 'menunggu' && tanya('Tandai lunas', 'tombol', ['Tandai pesanan ini lunas?', adaServer ? 'Kode lisensi langsung diterbitkan untuk pembeli.' : 'Sesudah itu buat kode lisensinya dan kirim ke pembeli.', 'Tandai lunas'], () => ubahPesanan(nomor, { status: 'lunas' })),
      tanya('Batalkan', 'tautan', ['Batalkan pesanan ini?', 'Pesanan yang dibatalkan tidak bisa dibuka lagi.', 'Batalkan pesanan'], () => ubahPesanan(nomor, { status: 'batal' }))),
    kabar);
}

function gambarLisensi(tempat, daftar) {
  if (daftar.length === 0) { tempat.replaceChildren(kosong('Belum ada lisensi', 'Lisensi terbit begitu sebuah pesanan ditandai lunas.')); return; }
  tempat.replaceChildren(...daftar.sort((a, b) => b.dibuat - a.dibuat).map(lisensi => {
    const kabar = kabarBaru(), perangkat = Object.values(lisensi.perangkat ?? {}), aktif = lisensi.status === 'aktif';
    return buat('div', { className: 'kelompok' },
      buat('p', {}, buat('strong', { className: 'pilih-semua', textContent: lisensi.id }), ' ', cap(aktif ? 'Aktif' : 'Dicabut', aktif ? 'jadi' : 'tunggu')),
      buat('p', { textContent: `${lisensi.apotek}, dipakai ${perangkat.length} dari ${lisensi.komputer} komputer, ${lisensi.sampai > 0 ? `berlaku sampai ${tanggal(lisensi.sampai)}` : 'berlaku selamanya'}` }),
      perangkat.length > 0 && buat('p', { className: 'kecil redup', textContent: perangkat.map(alat => `${alat.nama} (${alat.sistem})`).join(', ') }),
      buat('div', { className: 'jajar' }, buat('button', { className: 'tautan', type: 'button', textContent: aktif ? 'Cabut lisensi' : 'Aktifkan lagi', onclick: async kejadian => {
        const pemicu = kejadian.currentTarget;
        if (!aktif || await yakin('Cabut lisensi ini?', 'Semua komputer yang memakainya terkunci saat memeriksa lisensi berikutnya. Lisensinya bisa diaktifkan lagi.', 'Cabut lisensi')) jalankan(pemicu, kabar, () => ubahLisensi(lisensi.id, { status: aktif ? 'cabut' : 'aktif' }));
      } })), kabar);
  }));
}

function gambarBlokir(tempat, daftar) {
  if (daftar.length === 0) { tempat.replaceChildren(kosong('Tidak ada yang diblokir', 'Orang diblokir dari tombol Blokir di forum.')); return; }
  tempat.replaceChildren(...daftar.map(satu => {
    const kabar = kabarBaru();
    return buat('div', { className: 'baris' }, buat('div', {}, buat('p', { textContent: satu.nama }), kabar),
      buat('button', { className: 'tautan', type: 'button', textContent: 'Buka blokir', onclick: kejadian => jalankan(kejadian.currentTarget, kabar, () => blokir(satu.uid, null)) }));
  }));
}
