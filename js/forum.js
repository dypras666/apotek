// Forum: daftar topik, satu topik dengan balasannya, dan formulir topik baru. Membaca tidak perlu masuk, menulis perlu.
// Alamatnya memakai tanda pagar: kosong = daftar, #baru = topik baru, #t=<nomor> = satu topik.
import { buat, tanggalJam } from './situs.js';
import { apakahPenjual, bacaAnggota, balas, blokir, buatTopik, hapusBalasan, hapusTopik, kategori, pantauBalasan, pantauMasuk, pantauSatuTopik, pantauTopik, pantauTopikSemat, sebab, simpanAnggota, tandaiTopik, tersedia } from './api.js';
import { belumDibuka, gagal, jalankan, kosong, memuat, tombolMasuk, yakin } from './anggota.js';

const wadah = document.querySelector('#forum'), berhenti = [];
const aturanTulis = 'Jangan menulis nama pasien, nomor resep, atau data pribadi orang lain. Tulisan tidak bisa diubah sesudah terkirim.';
let orang = null, profil = null, penjual = false, saring = '', batas = 50;

const cap = (tulisan, jenis = '') => buat('span', { className: `cap ${jenis}`.trim(), textContent: tulisan });
const kabarBaru = () => { const kabar = buat('p', { className: 'redup' }); kabar.setAttribute('role', 'status'); return kabar; };
const kembali = () => buat('p', {}, buat('a', { href: '#', textContent: 'Semua topik' }));
const keliru = (kabar, kotak, pesan) => { kabar.className = 'salah'; kabar.textContent = pesan; kotak.focus(); };

async function gambar() {
  for (const henti of berhenti.splice(0)) (await henti)?.();
  const tanda = location.hash.slice(1);
  if (tanda === 'baru') topikBaru();
  else if (tanda.startsWith('t=')) satuTopik(tanda.slice(2));
  else daftarTopik();
}

function daftarTopik() {
  const isi = buat('div', { className: 'lembar rapat' }, memuat('Memuat topik'));
  const pilih = buat('div', { className: 'saring' }, ...[['', 'Semua'], ...Object.entries(kategori)].map(([kode, nama]) => {
    const tombol = buat('button', { type: 'button', textContent: nama, onclick: () => { saring = kode; gambar(); } });
    tombol.setAttribute('aria-pressed', String(saring === kode));
    return tombol;
  }));
  pilih.setAttribute('role', 'group');
  pilih.setAttribute('aria-label', 'Saring topik');
  wadah.replaceChildren(buat('div', { className: 'jajar antara' }, pilih, buat('a', { className: 'tombol utama', href: '#baru', textContent: 'Tulis topik baru' })), isi);
  let terbaru = null, semat = [];
  const susun = () => {
    if (!terbaru) return;
    const semua = [...semat, ...terbaru.filter(topik => !topik.sematkan)].filter(topik => !saring || topik.kategori === saring).sort((a, b) => Boolean(b.sematkan) - Boolean(a.sematkan) || b.terakhir - a.terakhir);
    if (semua.length === 0) { isi.replaceChildren(kosong(saring ? 'Belum ada topik di bagian ini' : 'Belum ada topik', 'Tulis pertanyaan atau saran Anda. Pemakai lain dan penjual bisa membalasnya.')); return; }
    isi.replaceChildren(...semua.map(topik => buat('a', { className: 'topik', href: `#t=${topik.id}` },
      buat('span', {},
        buat('span', { className: 'tanda' }, cap(kategori[topik.kategori] ?? 'Topik'), topik.sematkan && cap('Disematkan', 'jadi'), topik.kunci && cap('Dikunci')),
        buat('strong', { textContent: topik.judul }),
        buat('small', { textContent: `${topik.nama}, terakhir ${tanggalJam(topik.terakhir)}` })),
      buat('span', { className: 'hitung' }, buat('b', { textContent: String(topik.balasan ?? 0) }), 'balasan'))),
    // replaceChildren menulis nilai false sebagai teks, jadi tombolnya disebar hanya bila ada.
    ...(terbaru.length >= batas ? [buat('div', { className: 'kosong' }, buat('button', { className: 'tombol', type: 'button', textContent: 'Tampilkan topik yang lebih lama', onclick: () => { batas += 50; gambar(); } }))] : []));
  };
  const saatGagal = galat => isi.replaceChildren(gagal(galat.message, gambar));
  berhenti.push(pantauTopik(batas, daftar => { terbaru = daftar; susun(); }, saatGagal), pantauTopikSemat(daftar => { semat = daftar; susun(); }, saatGagal));
}

/** Ditampilkan sebelum orang yang baru masuk bisa menulis: nama yang tampil di forum. */
function isiNama() {
  const kabar = kabarBaru(), kotak = buat('input', { id: 'f-nama', maxLength: 40, autocomplete: 'name', value: orang.nama.slice(0, 40) }), tombol = buat('button', { className: 'tombol utama', type: 'submit', textContent: 'Simpan nama' });
  const formulir = buat('form', { className: 'lembar formulir', noValidate: true },
    buat('div', { className: 'isian' }, buat('label', { htmlFor: 'f-nama', textContent: 'Nama Anda di forum' }), kotak, buat('p', { className: 'bantu', textContent: 'Nama ini tampil di setiap tulisan Anda.' })),
    buat('div', { className: 'tumpuk' }, buat('div', {}, tombol), kabar));
  formulir.addEventListener('submit', async kejadian => {
    kejadian.preventDefault();
    const nama = kotak.value.trim();
    if (nama.length < 2) { keliru(kabar, kotak, 'Nama paling sedikit 2 huruf.'); return; }
    if (await jalankan(tombol, kabar, () => simpanAnggota(orang.uid, { nama }, false))) { profil = { nama }; gambar(); }
  });
  return formulir;
}

function topikBaru() {
  if (!orang) { wadah.replaceChildren(kembali(), buat('div', { className: 'lembar tumpuk' }, buat('p', { textContent: 'Masuk untuk menulis topik.' }), tombolMasuk())); return; }
  if (!profil) { wadah.replaceChildren(kembali(), isiNama()); return; }
  const kabar = kabarBaru(), tombol = buat('button', { className: 'tombol utama', type: 'submit', textContent: 'Terbitkan topik' });
  const judul = buat('input', { id: 'f-judul', maxLength: 120 }), isi = buat('textarea', { id: 'f-isi', maxLength: 5000 });
  const jenis = buat('select', { id: 'f-jenis' }, ...Object.entries(kategori).filter(([kode]) => kode !== 'kabar' || penjual).map(([kode, nama]) => buat('option', { value: kode, textContent: nama })));
  const formulir = buat('form', { className: 'lembar formulir', noValidate: true },
    buat('h2', { className: 'judul-kotak', textContent: 'Topik baru' }),
    buat('div', { className: 'isian' }, buat('label', { htmlFor: 'f-judul', textContent: 'Judul' }), judul),
    buat('div', { className: 'isian' }, buat('label', { htmlFor: 'f-jenis', textContent: 'Bagian' }), jenis),
    buat('div', { className: 'isian' }, buat('label', { htmlFor: 'f-isi', textContent: 'Isi' }), isi, buat('p', { className: 'bantu', textContent: aturanTulis })),
    buat('div', { className: 'tumpuk' }, buat('div', { className: 'jajar' }, tombol, buat('a', { className: 'tombol', href: '#', textContent: 'Tidak jadi' })), kabar));
  formulir.addEventListener('submit', async kejadian => {
    kejadian.preventDefault();
    const tulisan = { judul: judul.value.trim(), isi: isi.value.trim(), kategori: jenis.value };
    if (tulisan.judul.length < 5) { keliru(kabar, judul, 'Judul paling sedikit 5 huruf.'); return; }
    if (tulisan.isi.length < 10) { keliru(kabar, isi, 'Isi paling sedikit 10 huruf.'); return; }
    let nomor;
    if (await jalankan(tombol, kabar, async () => { nomor = await buatTopik(orang, profil.nama, tulisan, penjual); })) location.hash = `t=${nomor}`;
  });
  wadah.replaceChildren(kembali(), formulir);
  judul.focus();
}

function satuTopik(nomor) {
  const kepala = buat('div', {}, memuat('Memuat topik')), hitung = buat('h3', { className: 'judul-balasan' }), balasan = buat('div'), bawah = buat('div');
  let topik = null, keadaanBawah = null;
  wadah.replaceChildren(kembali(), buat('article', { className: 'lembar' }, kepala, hitung, balasan), bawah);

  // Formulir balasan hanya digambar ulang bila keadaannya berubah, supaya ketikan tidak hilang saat orang lain membalas.
  const gambarBawah = () => {
    const keadaan = [orang?.uid, Boolean(profil), Boolean(topik.kunci), penjual].join('|');
    if (keadaan === keadaanBawah) return;
    keadaanBawah = keadaan;
    if (topik.kunci && !penjual) { bawah.replaceChildren(buat('p', { className: 'redup', textContent: 'Topik ini dikunci, jadi tidak bisa dibalas.' })); return; }
    if (!orang) { bawah.replaceChildren(buat('div', { className: 'lembar tumpuk' }, buat('p', { textContent: 'Masuk untuk membalas topik ini.' }), tombolMasuk())); return; }
    if (!profil) { bawah.replaceChildren(isiNama()); return; }
    const kabar = kabarBaru(), kotak = buat('textarea', { id: 'f-balas', maxLength: 5000 }), tombol = buat('button', { className: 'tombol utama', type: 'submit', textContent: 'Kirim balasan' });
    const formulir = buat('form', { className: 'lembar formulir', noValidate: true },
      buat('div', { className: 'isian' }, buat('label', { htmlFor: 'f-balas', textContent: `Balas sebagai ${profil.nama}` }), kotak, buat('p', { className: 'bantu', textContent: aturanTulis })),
      buat('div', { className: 'tumpuk' }, buat('div', {}, tombol), kabar));
    formulir.addEventListener('submit', async kejadian => {
      kejadian.preventDefault();
      const isi = kotak.value.trim();
      if (isi.length < 2) { keliru(kabar, kotak, 'Tulis balasannya dulu.'); return; }
      if (await jalankan(tombol, kabar, () => balas(orang, profil.nama, topik, isi, penjual), 'Balasan terkirim.')) kotak.value = '';
    });
    bawah.replaceChildren(formulir);
  };

  const alatPenjual = () => {
    const kabar = kabarBaru();
    const tombol = (tulisan, tindakan, tanya) => buat('button', { className: 'tautan', type: 'button', textContent: tulisan, onclick: async kejadian => {
      const pemicu = kejadian.currentTarget;
      if (!tanya || await yakin(...tanya)) return jalankan(pemicu, kabar, tindakan);
      return false;
    } });
    const hapus = tombol('Hapus topik', () => hapusTopik(topik.id), ['Hapus topik ini?', 'Topik dan semua balasannya hilang dan tidak bisa dikembalikan.', 'Hapus topik']);
    hapus.addEventListener('click', () => setTimeout(() => { if (!topik) location.hash = ''; }, 1500));
    return buat('div', { className: 'alat-penjual sela' }, buat('div', { className: 'jajar' },
      tombol(topik.sematkan ? 'Lepas sematan' : 'Sematkan', () => tandaiTopik(topik.id, { sematkan: !topik.sematkan })),
      tombol(topik.kunci ? 'Buka kunci' : 'Kunci topik', () => tandaiTopik(topik.id, { kunci: !topik.kunci })), hapus,
      tombol('Blokir penulisnya', () => blokir(topik.uid, topik.nama), [`Blokir ${topik.nama}?`, 'Orang ini tidak bisa menulis di forum lagi. Blokirnya bisa dibuka di halaman Kelola.', 'Blokir'])), kabar);
  };

  berhenti.push(pantauSatuTopik(nomor, isi => {
    topik = isi;
    if (!isi) { kepala.replaceChildren(kosong('Topik ini tidak ada', 'Mungkin sudah dihapus.', buat('a', { className: 'tombol', href: '#', textContent: 'Lihat semua topik' }))); hitung.textContent = ''; balasan.replaceChildren(); bawah.replaceChildren(); return; }
    kepala.replaceChildren(buat('h2', { className: 'judul-kotak', textContent: isi.judul }),
      buat('p', { className: 'kecil redup' }, `${kategori[isi.kategori] ?? 'Topik'}, oleh ${isi.nama}, ${tanggalJam(isi.dibuat)}`, isi.penjual && ' ', isi.penjual && cap('Penjual', 'jadi'), isi.kunci && ' ', isi.kunci && cap('Dikunci')),
      buat('div', { className: 'garis' }), buat('p', { className: 'tulisan', textContent: isi.isi }), penjual && alatPenjual());
    gambarBawah();
  }, galat => kepala.replaceChildren(gagal(galat.message, gambar))));

  berhenti.push(pantauBalasan(nomor, daftar => { hitung.textContent = daftar.length > 0 ? `${daftar.length} balasan` : ''; balasan.replaceChildren(...daftar.map(satu => {
    const kabar = kabarBaru();
    const tindakan = (tulisan, tanya, kerja) => buat('button', { className: 'tautan', type: 'button', textContent: tulisan, onclick: async kejadian => { const pemicu = kejadian.currentTarget; if (await yakin(...tanya)) jalankan(pemicu, kabar, kerja); } });
    return buat('div', { className: 'balasan' },
      buat('header', {}, buat('b', { textContent: satu.nama }), satu.penjual && cap('Penjual', 'jadi'), buat('span', { textContent: tanggalJam(satu.dibuat) }),
        penjual && tindakan('Hapus', ['Hapus balasan ini?', 'Balasan yang dihapus tidak bisa dikembalikan.', 'Hapus balasan'], () => hapusBalasan(topik, satu.id)),
        penjual && tindakan('Blokir', [`Blokir ${satu.nama}?`, 'Orang ini tidak bisa menulis di forum lagi. Blokirnya bisa dibuka di halaman Kelola.', 'Blokir'], () => blokir(satu.uid, satu.nama))),
      buat('p', { className: 'tulisan', textContent: satu.isi }), penjual && kabar);
  })); }, galat => balasan.replaceChildren(gagal(galat.message))));
}

if (!tersedia) wadah.replaceChildren(belumDibuka('Forum'));
else {
  wadah.replaceChildren(memuat('Memuat forum'));
  addEventListener('hashchange', gambar);
  pantauMasuk(async pengguna => {
    orang = pengguna;
    [profil, penjual] = pengguna ? await Promise.all([bacaAnggota(pengguna.uid).catch(() => null), apakahPenjual(pengguna.uid)]) : [null, false];
    gambar();
  }).catch(galat => wadah.replaceChildren(gagal(sebab(galat), () => location.reload())));
}
