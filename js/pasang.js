// Penyusun langkah pemasangan: satu pertanyaan tiap layar, lalu daftar langkah sesuai jawabannya.
import { buat, ingat, namaApotek, tautanWa } from './situs.js';

// ---------- Pertanyaan ----------

/** Pilihan: [nilai, judul, keterangan, syarat]. Pertanyaan dan pilihan bersyarat hanya muncul bila syaratnya terpenuhi. */
const pertanyaan = [
  { id: 'utama', tanya: 'Perangkat mana yang akan menyimpan data utama?', bantu: 'Pilih yang paling jarang dibawa pergi dan paling lama menyala.', pilihan: [
    ['win', 'Komputer Windows', 'Windows 10 atau 11, 64-bit.'],
    ['mac', 'Mac', 'macOS 13 ke atas.'],
    ['ios', 'iPhone atau iPad', 'iOS 17 ke atas. Versi ini dipasang lewat undangan.'],
  ] },
  { id: 'jumlah', tanya: 'Berapa perangkat yang akan dipakai?', pilihan: [
    ['satu', 'Satu saja', 'Kasir, stok, dan laporan di perangkat yang sama.'],
    ['dalam', 'Beberapa, semuanya di apotek', 'Misalnya komputer kasir, ruang dokter, dan HP karyawan di Wi-Fi yang sama.'],
    ['luar', 'Beberapa, ada yang di luar apotek', 'Misalnya kasir cabang, dokter di rumah, atau pemilik yang ingin melihat dari luar.'],
  ] },
  { id: 'lain', banyak: true, tanya: 'Perangkat lainnya apa saja?', bantu: 'Boleh pilih lebih dari satu.', syarat: jawab => jawab.jumlah !== 'satu', pilihan: [
    ['win', 'Komputer Windows'],
    ['mac', 'Mac'],
    ['ios', 'iPhone atau iPad'],
    ['android', 'HP atau tablet Android'],
  ] },
  { id: 'dokter', tanya: 'Ada praktik dokter di apotek?', pilihan: [
    ['ya', 'Ada', 'Antrean, pemeriksaan, dan resepnya dicatat di aplikasi.'],
    ['tidak', 'Tidak ada'],
  ] },
  { id: 'nota', tanya: 'Nota dicetak dengan apa?', pilihan: [
    ['usb', 'Printer struk USB atau Bluetooth', 'Kertas 58 atau 80 mm.'],
    ['lan', 'Printer struk LAN atau Wi-Fi', 'Tersambung ke jaringan apotek.'],
    ['pdf', 'Belum punya printer struk', 'Nota dibuka sebagai PDF atau dikirim lewat WhatsApp.'],
  ] },
  { id: 'label', tanya: 'Etiket obat dan label harga dicetak di mana?', pilihan: [
    ['struk', 'Di printer struk yang sama', 'Dicetak di kertas struk lalu dipotong.', jawab => jawab.nota !== 'pdf'],
    ['gulungan', 'Di printer label', 'Printer label gulungan dengan bahasa TSPL atau ZPL.'],
    ['a4', 'Di kertas stiker A4', 'Isi 24 label, ukuran 70 x 37 mm, dengan printer biasa.'],
    ['tidak', 'Belum mencetak label'],
  ] },
  { id: 'pindai', tanya: 'Pakai pemindai barcode?', pilihan: [
    ['2d', 'Ya, pemindai 2D', 'Juga membaca nomor batch dan tanggal kedaluwarsa dari kode 2D di kemasan.'],
    ['1d', 'Ya, pemindai barcode biasa', 'Membaca barcode garis di kemasan.'],
    ['tidak', 'Tidak', 'Obat dicari dengan mengetik beberapa huruf namanya.'],
  ] },
  { id: 'data', tanya: 'Daftar obat Anda sekarang ada di mana?', pilihan: [
    ['excel', 'Di Excel atau aplikasi lain', 'Disalin ke templat, lalu diimpor sekaligus.'],
    ['buku', 'Di buku, atau belum ada', 'Obat ditambahkan satu per satu.'],
  ] },
];

const pilihanDari = (soal, jawab) => soal.pilihan.filter(([, , , syarat]) => !syarat || syarat(jawab));
const yangDitanya = jawab => pertanyaan.filter(soal => !soal.syarat || soal.syarat(jawab));
const sah = (soal, jawab) => {
  const nilai = pilihanDari(soal, jawab).map(([kunci]) => kunci), isi = jawab[soal.id];
  return soal.banyak ? Array.isArray(isi) && isi.length > 0 && isi.every(item => nilai.includes(item)) : nilai.includes(isi);
};
const lengkap = jawab => yangDitanya(jawab).every(soal => sah(soal, jawab));
const judulPilihan = (id, nilai) => pertanyaan.find(soal => soal.id === id).pilihan.find(([kunci]) => kunci === nilai)?.[1] ?? '';

// ---------- Langkah ----------

const komputer = jawab => jawab.utama !== 'ios';
const punya = (jawab, jenis) => jawab.utama === jenis || (jawab.jumlah !== 'satu' && jawab.lain?.includes(jenis));
const bersama = jawab => jawab.jumlah !== 'satu';
const namaSistem = { win: 'Windows', mac: 'Mac', ios: 'iPhone atau iPad' };

/** Kelompok langkah, berurutan. Tiap langkah: id, judul, rinci, bab panduan, dan syaratnya. Judul dan rinci boleh bergantung pada jawaban. */
const kelompok = [
  ['Siapkan', [
    { id: 'berkas', ke: 'index.html', teks: 'Halaman depan', syarat: komputer,
      judul: jawab => `Unduh ${jawab.utama === 'win' ? 'Apotek.exe' : 'Apotek-Mac.zip'} dari halaman depan`,
      rinci: 'Gratis dicoba 30 hari. Sesudah itu pesan kode lisensinya di halaman pesan.' },
    { id: 'undangan', ke: 'pesan.html', teks: 'Halaman pesan', syarat: jawab => !komputer(jawab), judul: 'Minta undangan untuk iPhone atau iPad Anda', rinci: 'Versi ini belum ada di App Store. Undangannya dikirim lewat WhatsApp.' },
    { id: 'data-apotek', bab: 'siapkan', judul: 'Kumpulkan data apotek dan apoteker penanggung jawab', rinci: 'Nama, alamat, telepon, nomor SIA, serta nama lengkap dan nomor SIPA apotekernya.' },
    { id: 'kunci-disk', bab: 'memasang', syarat: komputer,
      judul: jawab => `Nyalakan ${jawab.utama === 'win' ? 'BitLocker' : 'FileVault'} dan beri kata sandi pada akun komputernya`,
      rinci: 'Data di komputer tidak dikunci tersendiri oleh aplikasi.' },
    { id: 'templat', bab: 'obat', syarat: jawab => jawab.data === 'excel', judul: 'Rapikan daftar obat di Excel', rinci: 'Paling sedikit nama dan harga jual. Isi juga golongan, zat aktif, stok, nomor batch, dan tanggal kedaluwarsanya bila ada.' },
    { id: 'tulis-obat', bab: 'obat', syarat: jawab => jawab.data === 'buku', judul: 'Catat obat yang paling sering terjual lebih dulu', rinci: 'Nama, golongan, harga jual, stok, nomor batch, dan tanggal kedaluwarsanya. Sisanya bisa menyusul sambil berjalan.' },
  ]],
  ['Pasang di perangkat utama', [
    { id: 'buka', bab: 'memasang',
      judul: jawab => ({ win: 'Buka Apotek.exe, tekan More info, lalu Run anyway', mac: 'Pindahkan Apotek.app ke Applications, lalu izinkan lewat Open Anyway', ios: 'Pasang aplikasinya dari undangan' })[jawab.utama],
      rinci: jawab => (jawab.utama === 'ios' ? 'Ikuti petunjuk di undangan yang Anda terima.' : 'Peringatan itu muncul karena aplikasinya belum memakai sertifikat berbayar.') },
    { id: 'contoh', bab: 'apotek-baru', judul: 'Latihan sebentar dengan data contoh', rinci: 'Terpisah dari data apotek Anda, jadi aman untuk mencoba kasir dan resep.' },
    { id: 'apotek', bab: 'apotek-baru', judul: 'Buat apotek', rinci: 'Nama, alamat, PIN pemilik, dan pola shift.' },
    { id: 'sipa', bab: 'apotek-baru', judul: 'Isi apoteker penanggung jawab dan nomor SIPA', rinci: 'Kajian resep dan rekam medis baru terbuka sesudah nomor SIPA diisi.' },
  ]],
  ['Isi datanya', [
    { id: 'impor', bab: 'obat', syarat: jawab => jawab.data === 'excel', judul: 'Simpan templat, salin daftar obat ke dalamnya, lalu impor', rinci: 'Baris yang salah disebut beserta nomornya, dan berkas yang sama aman diimpor lagi.' },
    { id: 'tambah-obat', bab: 'obat', syarat: jawab => jawab.data === 'buku', judul: 'Tambah obat satu per satu', rinci: 'Isi zat aktifnya, supaya alergi dan interaksi bisa diperiksa.' },
    { id: 'rak', bab: 'stok', judul: 'Buat rak, kulkas obat, dan lemari khusus', rinci: 'Lemari narkotika dan psikotropika hanya menerima golongannya.' },
    { id: 'orang', bab: 'pengguna', judul: 'Tambah orang beserta PIN-nya, lalu periksa hak akses tiap peran', rinci: 'Putuskan siapa yang boleh menyerahkan obat keras tanpa resep dan siapa yang boleh membatalkan nota.' },
  ]],
  ['Printer dan pemindai', [
    { id: 'nota-usb', bab: 'printer', syarat: jawab => jawab.nota === 'usb' && komputer(jawab), judul: jawab => `Pasang printer struknya di ${namaSistem[jawab.utama]} dulu, lalu pilih di Printer nota`, rinci: 'Pilih Printer di komputer ini, lalu tekan Cetak lembar uji.' },
    { id: 'nota-ble', bab: 'printer', syarat: jawab => jawab.nota === 'usb' && !komputer(jawab), judul: 'Pastikan printer struknya mendukung Bluetooth LE', rinci: 'iPhone dan iPad tidak bisa memakai printer USB, dan tidak melihat printer Bluetooth lama. Printer Wi-Fi juga bisa dipakai.' },
    { id: 'nota-lan', bab: 'printer', syarat: jawab => jawab.nota === 'lan', judul: 'Catat alamat IP printer struknya, lalu masukkan di Printer nota', rinci: 'Pilih Printer LAN atau Wi-Fi, lalu tekan Cetak lembar uji. Beri printernya alamat IP tetap di router.' },
    { id: 'nota-pdf', bab: 'printer', syarat: jawab => jawab.nota === 'pdf', judul: 'Tidak ada yang perlu disetel untuk nota', rinci: 'Nota dibuka sebagai PDF, dan bisa dikirim ke pembeli lewat WhatsApp.' },
    { id: 'label-struk', bab: 'printer', syarat: jawab => jawab.label === 'struk', judul: 'Pilih Printer struk di pengaturan Printer label', rinci: 'Label dicetak di kertas struk 58 mm lalu dipotong.' },
    { id: 'label-gulungan', bab: 'printer', syarat: jawab => jawab.label === 'gulungan', judul: 'Pilih Printer label, lalu bahasa printernya', rinci: 'TSPL untuk Xprinter, TSC, dan HPRT. ZPL untuk Zebra.' },
    { id: 'label-a4', bab: 'printer', syarat: jawab => jawab.label === 'a4', judul: 'Pilih Kertas stiker A4, lalu cetak satu label contoh', rinci: 'Cetak PDF-nya dengan ukuran sebenarnya, jangan disesuaikan ke halaman.' },
    { id: 'pindai', bab: 'printer', syarat: jawab => jawab.pindai !== 'tidak', judul: 'Setel pemindai supaya mengirim Enter sesudah setiap kode', rinci: 'Pindai barcode pengaturan "Enter" atau "CR suffix" di buku panduan alatnya.' },
  ]],
  ['Sambungkan perangkat lain', [
    { id: 'server', bab: 'perangkat', syarat: bersama, judul: 'Jadikan perangkat utama sebagai server', rinci: 'Bila sistemnya bertanya, izinkan Apotek memakai jaringan.' },
    { id: 'pasang', bab: 'perangkat', syarat: bersama, judul: 'Pasang tiap perangkat dengan kode dari server', rinci: 'Pilih tugasnya: Kasir saja, Ruang dokter, atau Lengkap sesuai hak akses. Satu kode untuk satu perangkat.' },
    { id: 'internet', bab: 'perangkat', syarat: jawab => jawab.jumlah === 'luar', judul: 'Nyalakan Buka lewat internet', rinci: 'Pasang dulu perangkatnya selagi berada di Wi-Fi apotek, supaya alamat internetnya ikut tersimpan.' },
    { id: 'menyala', bab: 'perangkat', syarat: bersama,
      judul: jawab => (komputer(jawab) ? 'Biarkan aplikasi di server tetap terbuka selama apotek buka' : 'Biarkan aplikasinya terbuka di layar, dan sambungkan ke pengisi daya'),
      rinci: 'Selama server tertutup, perangkat lain tetap bisa berjualan dan mengirim datanya begitu server terbuka lagi.' },
  ]],
  ['Ruang dokter', [
    { id: 'akun-dokter', bab: 'dokter', syarat: jawab => jawab.dokter === 'ya', judul: 'Tambah akun dokter', rinci: 'Lewat menu Pengguna, dengan peran Dokter.' },
    { id: 'alat-dokter', bab: 'perangkat', syarat: jawab => jawab.dokter === 'ya' && bersama(jawab), judul: 'Pasang perangkat di ruang dokter dengan tugas Ruang dokter', rinci: 'Isinya antrean, pemeriksaan, resep, dan rekam medis.' },
  ]],
  ['Sebelum melayani pembeli', [
    { id: 'cadangan', bab: 'cadangan', judul: 'Buat cadangan pertama dan simpan di luar perangkatnya', rinci: 'Catat kata sandinya. Tanpa kata sandi itu cadangannya tidak bisa dibuka siapa pun.' },
    { id: 'shift', bab: 'kasir', judul: 'Hitung uang di laci, lalu buka shift pertama', rinci: 'Sesudah itu kasir siap dipakai.' },
  ]],
];

/** Hal yang harus diketahui sebelum mulai, sesuai jawabannya. */
const catatan = [
  [jawab => punya(jawab, 'android'), 'Versi Android masih uji coba.', 'Berkasnya diunduh dari halaman depan. Coba dulu dengan beberapa transaksi sebelum dipakai melayani pembeli.'],
  [jawab => jawab.dokter === 'ya', 'Rekam medisnya belum tersambung ke Kementerian Kesehatan.', 'Permenkes Nomor 24 Tahun 2022 mewajibkannya, jadi catatan di aplikasi ini belum bisa dijadikan rekam medis resmi.'],
  [jawab => jawab.utama === 'ios' && bersama(jawab), 'iPhone dan iPad hanya menjadi server selama aplikasinya terbuka di layar.', 'Bila ada komputer di apotek, lebih baik komputer itu yang menyimpan data utama.'],
  [jawab => bersama(jawab) && punya(jawab, 'ios') && (punya(jawab, 'win') || punya(jawab, 'mac')), 'Gabungan iPhone atau iPad dengan komputer masih dalam tahap uji.', 'Coba dulu dengan beberapa transaksi sebelum dipakai melayani pembeli.'],
];

/** Barang yang harus ada, sesuai jawabannya. */
const barang = [
  [jawab => jawab.nota !== 'pdf', 'Printer struk 58 atau 80 mm beserta kertasnya'],
  [jawab => jawab.label === 'gulungan', 'Printer label gulungan (TSPL atau ZPL) beserta labelnya'],
  [jawab => jawab.label === 'a4', 'Kertas stiker A4 isi 24, ukuran label 70 x 37 mm'],
  [jawab => jawab.pindai === '2d', 'Pemindai 2D, USB atau Bluetooth'],
  [jawab => jawab.pindai === '1d', 'Pemindai barcode, USB atau Bluetooth'],
  [bersama, 'Wi-Fi apotek yang dipakai semua perangkat, bukan Wi-Fi tamu'],
  [() => true, 'Flashdisk atau penyimpanan awan untuk berkas cadangan'],
];

// ---------- Keadaan ----------

const wadah = document.getElementById('wizard');
const dariTautan = () => {
  const isi = new URLSearchParams(location.hash.slice(1)), jawab = {};
  for (const soal of pertanyaan) if (isi.has(soal.id)) jawab[soal.id] = soal.banyak ? isi.get(soal.id).split('.').filter(Boolean) : isi.get(soal.id);
  return lengkap(jawab) ? jawab : null;
};
const keTautan = jawab => {
  const isi = new URLSearchParams();
  for (const soal of yangDitanya(jawab)) isi.set(soal.id, soal.banyak ? jawab[soal.id].join('.') : jawab[soal.id]);
  return `${location.origin}${location.pathname}#${isi}`;
};

let jawab = dariTautan() ?? ingat.baca('pasang-jawab') ?? {}, centang = ingat.baca('pasang-centang') ?? {};
let nomor = 0;

const nilai = (isi, ...untuk) => (typeof isi === 'function' ? isi(...untuk) : isi);

// ---------- Layar pertanyaan ----------

function tanya(arah = 0) {
  const daftar = yangDitanya(jawab);
  nomor = Math.max(0, Math.min(nomor + arah, daftar.length - 1));
  const soal = daftar[nomor], jenis = soal.banyak ? 'checkbox' : 'radio', terpilih = soal.banyak ? jawab[soal.id] ?? [] : [jawab[soal.id]];
  const salah = buat('p', { className: 'salah', hidden: true, textContent: soal.banyak ? 'Pilih paling sedikit satu.' : 'Pilih salah satu dulu.' });
  salah.setAttribute('role', 'alert');
  const legenda = buat('legend', { tabIndex: -1, textContent: soal.tanya });
  const opsi = buat('div', { className: 'opsi' }, ...pilihanDari(soal, jawab).map(([kunci, judul, keterangan]) => {
    const masukan = buat('input', { type: jenis, name: 'jawab', value: kunci, checked: terpilih.includes(kunci) });
    masukan.addEventListener('change', () => { salah.hidden = true; });
    return buat('label', {}, masukan, buat('span', {}, buat('strong', { textContent: judul }), keterangan && buat('small', { textContent: keterangan })));
  }));
  const batang = buat('i');
  batang.style.width = `${((nomor + 1) / daftar.length) * 100}%`;
  const formulir = buat('form', { className: 'wizard', noValidate: true },
    buat('div', {}, buat('p', { className: 'redup kecil', textContent: `Pertanyaan ${nomor + 1} dari ${daftar.length}` }), buat('div', { className: 'kemajuan' }, batang)),
    buat('fieldset', {}, legenda, buat('div', { className: 'garis' }), soal.bantu && buat('p', { className: 'redup', textContent: soal.bantu, style: 'margin-bottom:1rem' }), opsi, salah),
    buat('div', { className: 'jajar' },
      buat('button', { className: 'tombol utama', type: 'submit', textContent: nomor === daftar.length - 1 ? 'Lihat daftar langkahnya' : 'Lanjut' }),
      nomor > 0 && buat('button', { className: 'tombol', type: 'button', textContent: 'Kembali', onclick: () => tanya(-1) })));
  formulir.addEventListener('submit', event => {
    event.preventDefault();
    const dipilih = [...formulir.querySelectorAll('input:checked')].map(item => item.value);
    if (!dipilih.length) { salah.hidden = false; return; }
    jawab[soal.id] = soal.banyak ? dipilih : dipilih[0];
    // Jawaban yang tidak ditanyakan lagi, atau pilihannya sudah tidak ada, dibuang.
    for (const lama of pertanyaan) if (jawab[lama.id] !== undefined && (!yangDitanya(jawab).includes(lama) || !sah(lama, jawab))) delete jawab[lama.id];
    ingat.tulis('pasang-jawab', jawab);
    if (nomor === yangDitanya(jawab).length - 1 && lengkap(jawab)) hasil(true); else tanya(1);
  });
  wadah.replaceChildren(formulir);
  if (arah || wadah.dataset.mulai) legenda.focus();
  wadah.dataset.mulai = '1';
}

// ---------- Layar hasil ----------

function ringkasan() {
  const lain = bersama(jawab) ? `, bersama ${jawab.lain.map(item => judulPilihan('lain', item)).join(', ')}${jawab.jumlah === 'luar' ? ' (ada yang di luar apotek)' : ''}` : ', satu perangkat saja';
  return [
    `Perangkat utama: ${judulPilihan('utama', jawab.utama)}${lain}`,
    `Praktik dokter: ${jawab.dokter === 'ya' ? 'ada' : 'tidak ada'}`,
    `Nota: ${judulPilihan('nota', jawab.nota)}`,
    `Etiket dan label: ${judulPilihan('label', jawab.label)}`,
    `Pemindai: ${judulPilihan('pindai', jawab.pindai)}`,
    `Daftar obat: ${judulPilihan('data', jawab.data)}`,
  ];
}

function hasil(pindahFokus) {
  const nama = namaApotek(), judul = buat('h2', { tabIndex: -1, textContent: nama ? `Daftar pemasangan untuk ${nama}` : 'Daftar pemasangan untuk apotek Anda' });
  const kabar = buat('p', { className: 'redup' });
  kabar.setAttribute('role', 'status');
  const peringatan = catatan.filter(([syarat]) => syarat(jawab));
  const bagian = kelompok.map(([namaKelompok, langkah]) => {
    const berlaku = langkah.filter(item => !item.syarat || item.syarat(jawab));
    if (!berlaku.length) return null;
    return buat('section', { className: 'lembar' }, buat('h3', { textContent: namaKelompok }), buat('div', { className: 'garis' }), buat('ul', { className: 'periksa' }, ...berlaku.map(item => {
      const kotak = buat('input', { type: 'checkbox', checked: Boolean(centang[item.id]) });
      kotak.addEventListener('change', () => { centang[item.id] = kotak.checked; ingat.tulis('pasang-centang', centang); });
      const tujuan = item.ke ?? `panduan.html#${item.bab}`;
      return buat('li', {},
        buat('label', {}, kotak, buat('span', {}, buat('strong', { textContent: nilai(item.judul, jawab) }), buat('small', { textContent: nilai(item.rinci, jawab) }))),
        Object.assign(buat('a', { href: tujuan, textContent: item.teks ?? 'Panduan' }), { ariaLabel: `${item.teks ?? 'Panduan'}: ${nilai(item.judul, jawab)}` }));
    })));
  });
  const perlu = barang.filter(([syarat]) => syarat(jawab)).map(([, tulisan]) => buat('li', { textContent: tulisan }));
  const pesanWa = `Halo, saya mau pesan aplikasi Apotek${nama ? ` untuk ${nama}` : ''}.\n${ringkasan().join('\n')}\nBerapa harganya?`;
  const salin = async () => {
    try { await navigator.clipboard.writeText(keTautan(jawab)); kabar.textContent = 'Tautannya sudah disalin. Siapa pun yang membukanya melihat daftar yang sama.'; }
    catch { kabar.textContent = `Tautannya tidak bisa disalin otomatis. Salin dari sini: ${keTautan(jawab)}`; }
  };
  wadah.replaceChildren(buat('div', { className: 'hasil baca' },
    buat('div', {}, judul, buat('div', { className: 'garis', style: 'margin:.75rem 0 1rem' }), buat('ul', { className: 'ringkas redup kecil', style: 'padding-left:1.25rem' }, ...ringkasan().map(baris => buat('li', { textContent: baris })))),
    peringatan.length > 0 && buat('div', { className: 'awas' }, ...peringatan.map(([, tebal, lanjutannya], urutan) => buat('p', { style: urutan ? 'margin-top:.75rem' : '' }, buat('strong', { textContent: `${tebal} ` }), lanjutannya))),
    ...bagian,
    buat('section', { className: 'lembar' }, buat('h3', { textContent: 'Yang perlu ada' }), buat('div', { className: 'garis' }), buat('ul', { style: 'padding-left:1.25rem' }, ...perlu)),
    buat('div', { className: 'jajar jangan-cetak' },
      buat('a', { className: 'tombol utama', href: tautanWa(pesanWa), textContent: 'Kirim jawaban ini lewat WhatsApp' }),
      buat('button', { className: 'tombol', type: 'button', textContent: 'Cetak daftar ini', onclick: () => print() }),
      buat('button', { className: 'tombol', type: 'button', textContent: 'Salin tautan daftar ini', onclick: salin }),
      buat('button', { className: 'tombol', type: 'button', textContent: 'Ubah jawaban', onclick: () => { nomor = 0; tanya(0); wadah.querySelector('legend').focus(); } })),
    kabar));
  history.replaceState(null, '', keTautan(jawab));
  if (pindahFokus) judul.focus();
}

if (lengkap(jawab)) hasil(false); else tanya(0);
