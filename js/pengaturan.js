// Satu-satunya tempat untuk kontak penjual dan sambungan Firebase.

export const kontak = { wa: '62881082311118', tampil: '0881 0823 11118', email: 'mosys.id@gmail.com' };

/**
 * Konfigurasi web dari Firebase Console (Project settings, Your apps). Isinya memang terbuka untuk umum; yang menjaga datanya adalah
 * aturan di Firebase/database.rules.json. Selama masih null, menu Forum dan Akun tidak tampil dan pesanan dikirim lewat WhatsApp.
 */
export const firebase = {
  apiKey: 'AIzaSyCHMag7qQYVRnHoiz3XLB9RAfWkO14ep4I',
  authDomain: 'integral-server-327803.firebaseapp.com',
  databaseURL: 'https://integral-server-327803-default-rtdb.asia-southeast1.firebasedatabase.app',
  projectId: 'integral-server-327803',
  appId: '1:204362505197:web:c2b0fc15200795700ca5e4'
};

/** Alamat server lisensi dan pembayaran, misalnya https://asia-southeast1-nama-proyek.cloudfunctions.net. Null selama Cloud Functions belum dipasang. */
export const server = null;

/** Hanya untuk uji otomatis: menyambung ke emulator di komputer ini, bukan ke Firebase sungguhan. */
export const emulator = false;

export const versiFirebase = '13.5.1';

// Alamat unduhan untuk umum. Selalu mengarah ke rilis terbaru di repo publik, jadi tidak perlu diubah tiap versi (lihat Desktop/paket/rilis-publik.sh).
// Android punya rilis sendiri bertanda `android`, yang berkasnya ditimpa tiap kali (lihat Android/rilis-publik.sh).
export const unduhan = { windows: 'https://github.com/dypras666/apotek/releases/latest/download/Apotek.exe', mac: 'https://github.com/dypras666/apotek/releases/latest/download/Apotek-Mac.zip', android: 'https://github.com/dypras666/apotek/releases/download/android/Apotek-Android.apk' };
