// Mencocokkan perangkat pengunjung dengan kebutuhan aplikasinya. Semuanya dihitung di peramban ini.

/** Kesimpulan: [bisa, judul, keterangan]. `bisa` null berarti tidak bisa dipastikan dari peramban. */
async function periksa() {
  const agen = navigator.userAgent, data = navigator.userAgentData;
  // iPadOS mengaku sebagai Mac, tetapi punya layar sentuh.
  const iPad = /iPad/.test(agen) || (/Macintosh/.test(agen) && navigator.maxTouchPoints > 1);
  if (/iPhone|iPod/.test(agen) || iPad) {
    const versi = Number(/(?:OS|Version\/) ?(\d+)[_.]/.exec(agen)?.[1]), nama = iPad ? 'iPad' : 'iPhone';
    if (!versi) return [null, `${nama} ini`, 'Versi iOS-nya tidak terbaca dari peramban ini. Lihat di Pengaturan, Umum, Mengenai. Yang dibutuhkan iOS 17 ke atas.'];
    return versi >= 17 ? [true, `${nama} dengan iOS ${versi}`, 'Bisa memakai Apotek. Versi ini dipasang lewat undangan.'] : [false, `${nama} dengan iOS ${versi}`, 'Apotek butuh iOS 17 ke atas. Perbarui sistemnya dulu bila bisa.'];
  }
  const rinci = await data?.getHighEntropyValues?.(['platformVersion', 'bitness']).catch(() => null);
  if (/Android/.test(agen)) {
    // Chrome selalu menulis "Android 10" di agennya; versi yang sebenarnya hanya ada di keterangan tambahan.
    const versi = Number(rinci?.platformVersion.split('.')[0]) || Number(/Android (\d+)/.exec(agen)?.[1]);
    if (!versi) return [null, 'HP atau tablet Android', 'Versi Android-nya tidak terbaca dari peramban ini. Lihat di Setelan, Tentang ponsel. Yang dibutuhkan Android 8.0 ke atas.'];
    return versi >= 8 ? [true, `HP atau tablet Android ${rinci ? versi : ''}`.trim(), 'Bisa memakai Apotek. Versi Android masih uji coba.'] : [false, `HP atau tablet Android ${versi}`, 'Apotek butuh Android 8.0 ke atas.'];
  }
  if (/Windows/.test(agen)) {
    if (/Windows NT (5|6)\./.test(agen)) return [false, 'Windows 8 atau yang lebih lama', 'Apotek butuh Windows 10 atau 11.'];
    if (rinci?.bitness === '32' || (!rinci && !/Win64|WOW64|x64/.test(agen))) return [false, 'Windows 32-bit', 'Apotek butuh Windows 64-bit.'];
    // Windows 11 melaporkan versi platform 13 ke atas.
    const nama = rinci ? `Windows ${Number(rinci.platformVersion.split('.')[0]) >= 13 ? 11 : 10}, 64-bit` : 'Windows 10 atau 11';
    return [true, nama, 'Bisa menjalankan Apotek.'];
  }
  if (/Macintosh/.test(agen)) {
    const versi = Number(rinci?.platformVersion.split('.')[0]);
    // Tanpa keterangan tambahan, peramban di Mac selalu mengaku macOS 10.15.
    if (!versi) return [null, 'Mac', 'Versi macOS-nya tidak terbaca dari peramban ini. Lihat di menu Apple, About This Mac. Yang dibutuhkan macOS 13 ke atas.'];
    return versi >= 13 ? [true, `Mac dengan macOS ${versi}`, 'Bisa menjalankan Apotek.'] : [false, `Mac dengan macOS ${versi}`, 'Apotek butuh macOS 13 ke atas.'];
  }
  if (/Linux|CrOS/.test(agen)) return [false, 'Linux atau Chromebook', 'Sistem ini belum didukung. Pakai komputer Windows, Mac, iPhone, atau iPad.'];
  return [null, 'Perangkat ini', 'Jenisnya tidak dikenali dari peramban ini. Cocokkan dengan tabel di bawah.'];
}

const wadah = document.getElementById('hasil-periksa');
const tampil = ([bisa, judul, keterangan]) => {
  const cap = Object.assign(document.createElement('span'), { className: `cap ${bisa ? 'jadi' : bisa === false ? 'tunggu' : ''}`, textContent: bisa ? 'Bisa' : bisa === false ? 'Belum bisa' : 'Belum pasti' });
  const kepala = Object.assign(document.createElement('p'), { style: 'display:flex;flex-wrap:wrap;gap:.5rem .75rem;align-items:center' });
  kepala.append(Object.assign(document.createElement('strong'), { textContent: judul, style: 'font-size:1.25rem' }), cap);
  wadah.replaceChildren(kepala, Object.assign(document.createElement('p'), { textContent: keterangan }));
};
periksa().then(tampil, () => tampil([null, 'Perangkat ini', 'Pemeriksaannya gagal dijalankan. Cocokkan sendiri dengan tabel di bawah.']));
