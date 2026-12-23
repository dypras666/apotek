// Semua hubungan dengan Firebase: masuk dengan Google, pesanan, lisensi, dan forum.
// Pustakanya baru dimuat di halaman yang memakainya, jadi halaman jualan dan panduan tidak menghubungi Google sama sekali.
import { emulator, firebase as konfigurasi, server, versiFirebase } from './pengaturan.js';

export const tersedia = Boolean(konfigurasi), adaServer = Boolean(server);
const cdn = `https://www.gstatic.com/firebasejs/${versiFirebase}`;

let sambungan;
function sambung() {
  if (!tersedia) throw new Error('Akun dan forum belum dibuka.');
  sambungan ??= (async () => {
    const [{ initializeApp }, auth, db] = await Promise.all([import(`${cdn}/firebase-app.js`), import(`${cdn}/firebase-auth.js`), import(`${cdn}/firebase-database.js`)]);
    const app = initializeApp(konfigurasi), masuk = auth.getAuth(app), data = db.getDatabase(app);
    if (emulator) {
      auth.connectAuthEmulator(masuk, 'http://127.0.0.1:9099', { disableWarnings: true });
      db.connectDatabaseEmulator(data, '127.0.0.1', 9000);
    }
    return { auth, db, masuk, data };
  })();
  return sambungan;
}

/** Pesan galat Firebase diterjemahkan ke kalimat yang bisa ditindaklanjuti. */
export function sebab(galat) {
  const kode = galat?.code ?? '';
  if (kode.includes('permission-denied') || /permission_denied/i.test(galat?.message ?? '')) return 'Ditolak. Mungkin Anda terlalu cepat mengirim lagi, atau tidak punya hak untuk ini.';
  if (kode.includes('network') || kode.includes('unavailable')) return 'Tidak tersambung ke internet. Periksa sambungan, lalu coba lagi.';
  if (kode.includes('popup-closed') || kode.includes('cancelled-popup')) return 'Jendela masuknya ditutup sebelum selesai.';
  if (kode.includes('popup-blocked')) return 'Peramban menahan jendela masuknya. Izinkan pop-up untuk halaman ini, lalu coba lagi.';
  return galat?.message || 'Terjadi kesalahan. Coba lagi.';
}

/** Peramban di dalam aplikasi lain ditolak Google saat masuk. */
export const perambanDalamAplikasi = /FBAN|FBAV|Instagram|Line\/|WhatsApp|; wv\)/.test(navigator.userAgent);

// ---------- Masuk ----------

/** Memanggil `saat(pengguna)` setiap kali orangnya masuk atau keluar. pengguna: { uid, nama, email } atau null. */
export async function pantauMasuk(saat) {
  const { auth, masuk } = await sambung();
  return auth.onAuthStateChanged(masuk, orang => saat(orang ? ringkas(orang) : null));
}
const ringkas = orang => ({ uid: orang.uid, nama: orang.displayName ?? '', email: orang.email ?? '' });

export async function masukGoogle() {
  const { auth, masuk } = await sambung();
  // Hanya saat uji dengan emulator: masuk tanpa jendela Google, memakai identitas buatan yang ditaruh halaman uji di `ujiMasuk`.
  const hasil = emulator && globalThis.ujiMasuk
    ? await auth.signInWithCredential(masuk, auth.GoogleAuthProvider.credential(JSON.stringify(globalThis.ujiMasuk)))
    : await auth.signInWithPopup(masuk, new auth.GoogleAuthProvider());
  return ringkas(hasil.user);
}

export async function keluar() {
  const { auth, masuk } = await sambung();
  await auth.signOut(masuk);
}

async function tanda() {
  const { masuk } = await sambung();
  if (!masuk.currentUser) throw new Error('Masuk dulu dengan Google.');
  return masuk.currentUser.getIdToken();
}

/** Permintaan ke Cloud Functions atas nama orang yang sedang masuk. */
async function minta(aksi, isi = {}) {
  if (!adaServer) throw new Error('Server lisensi belum dipasang.');
  const jawaban = await fetch(`${server}/anggota`, { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${await tanda()}` }, body: JSON.stringify({ aksi, ...isi }) });
  const hasil = await jawaban.json().catch(() => ({}));
  if (!jawaban.ok) throw new Error(hasil.pesan ?? `Server menjawab ${jawaban.status}.`);
  return hasil;
}

// ---------- Alat bantu data ----------

const daftar = potret => { const isi = []; potret.forEach(anak => { isi.push({ id: anak.key, ...anak.val() }); }); return isi; };

/** Memantau satu tempat di database. Mengembalikan fungsi untuk berhenti memantau. */
async function pantau(buatKueri, saat, saatGagal, bentuk = daftar) {
  const { db, data } = await sambung();
  return db.onValue(buatKueri(db, data), potret => saat(bentuk(potret)), galat => saatGagal?.(new Error(sebab(galat))));
}

async function tulis(perubahan) {
  const { db, data } = await sambung();
  await db.update(db.ref(data), perubahan);
}

const kunciBaru = async tempat => { const { db, data } = await sambung(); return db.push(db.ref(data, tempat)).key; };
const sekarang = async () => (await sambung()).db.serverTimestamp();

// ---------- Anggota ----------

export async function bacaAnggota(uid) {
  const { db, data } = await sambung();
  return (await db.get(db.ref(data, `anggota/${uid}`))).val();
}

export async function simpanAnggota(uid, { nama, wa, apotek }, sudahAda) {
  const waktu = await sekarang(), dasar = `anggota/${uid}`;
  await tulis({ [`${dasar}/nama`]: nama, [`${dasar}/wa`]: wa || null, [`${dasar}/apotek`]: apotek || null, ...(sudahAda ? {} : { [`${dasar}/dibuat`]: waktu }) });
}

export async function apakahPenjual(uid) {
  const { db, data } = await sambung();
  return (await db.get(db.ref(data, `admin/${uid}`)).catch(() => null))?.val() === true;
}

// ---------- Pesanan ----------

export const namaStatus = { baru: 'Menunggu harga dari penjual', menunggu: 'Menunggu pembayaran', lunas: 'Lunas', batal: 'Dibatalkan' };

export async function buatPesanan(orang, isi) {
  const id = await kunciBaru('pesanan'), waktu = await sekarang();
  await tulis({ [`pesanan/${id}`]: { uid: orang.uid, email: orang.email, ...isi, status: 'baru', dibuat: waktu }, [`laju/${orang.uid}/pesanan`]: waktu });
  return id;
}

export const pantauPesananSaya = (uid, saat, saatGagal) => pantau((db, data) => db.query(db.ref(data, 'pesanan'), db.orderByChild('uid'), db.equalTo(uid)), saat, saatGagal);
export const pantauSemuaPesanan = (saat, saatGagal) => pantau((db, data) => db.query(db.ref(data, 'pesanan'), db.orderByChild('dibuat'), db.limitToLast(300)), saat, saatGagal);

export async function batalkanPesanan(id) { await tulis({ [`pesanan/${id}/status`]: 'batal' }); }

/** Hanya penjual. `isi` berisi bagian yang diubah saja. */
export async function ubahPesanan(id, isi) {
  const waktu = await sekarang();
  await tulis(Object.fromEntries([...Object.entries(isi).map(([bagian, nilai]) => [`pesanan/${id}/${bagian}`, nilai ?? null]), [`pesanan/${id}/diubah`, waktu]]));
}

export const saluranBayar = () => minta('saluran');
export const mintaBayar = (pesanan, cara) => minta('bayar', { pesanan, cara });

// ---------- Lisensi ----------

export const pantauLisensiSaya = (uid, saat, saatGagal) => pantau((db, data) => db.query(db.ref(data, 'lisensi'), db.orderByChild('uid'), db.equalTo(uid)), saat, saatGagal);
export const pantauSemuaLisensi = (saat, saatGagal) => pantau((db, data) => db.query(db.ref(data, 'lisensi'), db.orderByChild('dibuat'), db.limitToLast(300)), saat, saatGagal);
export const lepasPerangkat = (kode, perangkat) => minta('lepas', { kode, perangkat });
export async function ubahLisensi(kode, isi) { await tulis(Object.fromEntries(Object.entries(isi).map(([bagian, nilai]) => [`lisensi/${kode}/${bagian}`, nilai]))); }

// ---------- Forum ----------

export const kategori = { tanya: 'Tanya jawab', saran: 'Saran fitur', kabar: 'Kabar dari penjual' };

export const pantauTopik = (batas, saat, saatGagal) => pantau((db, data) => db.query(db.ref(data, 'forum/topik'), db.orderByChild('terakhir'), db.limitToLast(batas)), saat, saatGagal);
/** Topik yang disematkan dipantau tersendiri, supaya tetap tampil walau sudah lama tidak dibalas. */
export const pantauTopikSemat = (saat, saatGagal) => pantau((db, data) => db.query(db.ref(data, 'forum/topik'), db.orderByChild('sematkan'), db.equalTo(true)), saat, saatGagal);
export const pantauSatuTopik = (id, saat, saatGagal) => pantau((db, data) => db.ref(data, `forum/topik/${id}`), saat, saatGagal, potret => (potret.exists() ? { id: potret.key, ...potret.val() } : null));
export const pantauBalasan = (id, saat, saatGagal) => pantau((db, data) => db.query(db.ref(data, `forum/balasan/${id}`), db.orderByKey(), db.limitToLast(500)), saat, saatGagal);

export async function buatTopik(orang, nama, { judul, isi, kategori: jenis }, penjual) {
  const id = await kunciBaru('forum/topik'), waktu = await sekarang();
  await tulis({
    [`forum/topik/${id}`]: { uid: orang.uid, nama, judul, isi, kategori: jenis, dibuat: waktu, terakhir: waktu, balasan: 0, ...(penjual ? { penjual: true } : {}) },
    [`laju/${orang.uid}/topik`]: waktu,
  });
  return id;
}

/** Balasan dan penghitung di topiknya ditulis bersamaan. Aturan database menolak yang satu tanpa yang lain. */
export async function balas(orang, nama, topik, isi, penjual) {
  const id = await kunciBaru(`forum/balasan/${topik.id}`), waktu = await sekarang();
  await tulis({
    [`forum/balasan/${topik.id}/${id}`]: { uid: orang.uid, nama, isi, dibuat: waktu, ...(penjual ? { penjual: true } : {}) },
    [`forum/topik/${topik.id}/balasan`]: (topik.balasan ?? 0) + 1,
    [`forum/topik/${topik.id}/terakhir`]: waktu,
    [`forum/topik/${topik.id}/terakhirOleh`]: nama,
    [`forum/topik/${topik.id}/terakhirId`]: id,
    [`laju/${orang.uid}/balasan`]: waktu,
  });
}

export async function hapusTopik(id) { await tulis({ [`forum/topik/${id}`]: null, [`forum/balasan/${id}`]: null }); }
export async function hapusBalasan(topik, id) { await tulis({ [`forum/balasan/${topik.id}/${id}`]: null, [`forum/topik/${topik.id}/balasan`]: Math.max(0, (topik.balasan ?? 1) - 1) }); }
export async function tandaiTopik(id, isi) { await tulis(Object.fromEntries(Object.entries(isi).map(([bagian, nilai]) => [`forum/topik/${id}/${bagian}`, nilai || null]))); }
/** `nama` diisi untuk memblokir, dikosongkan untuk membuka blokir. Namanya disimpan supaya penjual tahu siapa yang diblokir. */
export async function blokir(uid, nama) { await tulis({ [`blokir/${uid}`]: nama || null }); }
export const pantauBlokir = (saat, saatGagal) => pantau((db, data) => db.ref(data, 'blokir'), saat, saatGagal, potret => { const isi = []; potret.forEach(anak => { isi.push({ uid: anak.key, nama: String(anak.val()) }); }); return isi; });
