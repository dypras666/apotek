// Daftar isi panduan: tertutup di layar sempit, selalu terbuka di layar lebar, dan menandai bab yang sedang dibaca.
const daftar = document.getElementById('daftar-isi'), lebar = matchMedia('(min-width: 64rem)');
const sesuaikan = () => {
  daftar.open = lebar.matches;
  // Di layar lebar judulnya bukan tombol, jadi tidak perlu disinggahi papan ketik.
  daftar.querySelector('summary').tabIndex = lebar.matches ? -1 : 0;
};
sesuaikan();
lebar.addEventListener('change', sesuaikan);
daftar.addEventListener('click', event => { if (event.target.closest('a') && !lebar.matches) daftar.open = false; });

const tautan = new Map([...daftar.querySelectorAll('a')].map(item => [item.hash.slice(1), item]));
const tandai = id => { for (const [bab, item] of tautan) item.toggleAttribute('aria-current', bab === id); };
// Bab yang ditandai adalah yang judulnya paling akhir melewati bagian atas layar.
const amati = new IntersectionObserver(() => {
  const terlewati = [...tautan.keys()].filter(id => document.getElementById(id).getBoundingClientRect().top < innerHeight * 0.3);
  tandai(terlewati.at(-1) ?? [...tautan.keys()][0]);
}, { rootMargin: '0px 0px -70% 0px', threshold: [0, 1] });
for (const id of tautan.keys()) amati.observe(document.getElementById(id));

// Halaman yang dicetak memuat semua jawabannya.
addEventListener('beforeprint', () => { for (const item of document.querySelectorAll('.tanya details')) item.open = true; });
