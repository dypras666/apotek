// Satu-satunya tempat untuk kontak penjual dan sambungan Firebase.

export const kontak = { wa: '62881082311118', tampil: '0881 0823 11118', email: 'mosys.id@gmail.com' };

/**
 * Konfigurasi web dari Firebase Console (Project settings, Your apps). Isinya memang terbuka untuk umum; yang menjaga datanya adalah
 * aturan di Firebase/database.rules.json. Selama masih null, menu Forum dan Akun tidak tampil dan pesanan dikirim lewat WhatsApp.
 */
export const firebase = null;

/** Alamat server lisensi dan pembayaran, misalnya https://asia-southeast1-nama-proyek.cloudfunctions.net. Null selama Cloud Functions belum dipasang. */
export const server = null;

/** Hanya untuk uji otomatis: menyambung ke emulator di komputer ini, bukan ke Firebase sungguhan. */
export const emulator = false;

export const versiFirebase = '13.5.1';

// Alamat unduhan untuk umum, diisi sesudah kunci lisensi terbit: { windows: 'https://…/Apotek.exe', mac: 'https://…/Apotek-Mac.zip' }.
// Selama null, situs tidak menampilkan unduhan dan pemasangnya dikirim penjual sesudah pesanan dibayar.
export const unduhan = null;
