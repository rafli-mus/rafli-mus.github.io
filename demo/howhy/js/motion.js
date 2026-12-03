// Animasi HoWhy: garis progres saat pindah halaman + animasi masuk (muncul saat terlihat di layar).
// Dipicu oleh event 'route:start' / 'route:done' dari router (core.js). Menghormati prefers-reduced-motion.
const reduce = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- garis progres di atas layar ----------
const bar = document.createElement('div'); bar.id = 'nprog'; bar.setAttribute('aria-hidden', 'true');
let barTimer = null; let barShow = null;
function progStart() {
  clearTimeout(barShow); clearInterval(barTimer);
  // muncul hanya bila loading lebih dari 120 ms, supaya pindah halaman cepat tidak berkedip
  barShow = setTimeout(() => {
    if (!bar.isConnected) document.body.append(bar);
    let w = 8; bar.className = 'on'; bar.style.width = `${w}%`;
    barTimer = setInterval(() => { w += (90 - w) * 0.08; bar.style.width = `${w}%`; }, 120);
  }, 120);
}
function progDone() {
  clearTimeout(barShow); clearInterval(barTimer);
  if (!bar.isConnected || !bar.classList.contains('on')) return;
  bar.style.width = '100%'; setTimeout(() => { bar.className = ''; bar.style.width = '0'; }, 260);
}

// ---------- animasi masuk ----------
// Blok yang dianimasikan: judul, paragraf pembuka, kartu, item grid, dan bagian halaman publik.
const BLOCKS = [
  '.hz-in > *', '.hz-models', // hero beranda
  '.section-h > *', '.bento > *', '.tl-grid > *', '.grid > *', '.tool-cats', '.tl-legend', '.tl-head > *',
  '.fx-head2 > *', '.fx-row', '.fx-more > *', '.fx-end > *', '.fx-tabs',
  '.ab3-hero > *', '.ab3-split > *', '.ab3-steps > li', '.ab3-whys > li',
  '.faq-list > *', '.faq > *', 'details', '.cycle', '.page-h', '.prose > *',
  '.auth-card', '.card.auth', '.ft-cta', '.ft-grid > *', '.ft-bottom',
].join(',');
let io = null;
function reveal(root, { instant = false } = {}) {
  if (reduce()) return;
  const els = [...root.querySelectorAll(BLOCKS)].filter((e) => !('rv' in e.dataset));
  if (!els.length) return;
  io ||= new IntersectionObserver((ents) => ents.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } }), { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  // jeda bertahap antar saudara (stagger) supaya muncul berurutan
  const idx = new Map();
  for (const e of els) {
    const p = e.parentElement; const i = idx.get(p) || 0; idx.set(p, i + 1);
    e.dataset.rv = ''; e.style.setProperty('--rv-d', `${Math.min(i, 8) * 70}ms`);
    if (instant) requestAnimationFrame(() => e.classList.add('in')); else io.observe(e);
  }
}

// Saat tab disembunyikan/dicetak, pastikan semua konten terlihat
window.addEventListener('beforeprint', () => document.querySelectorAll('[data-rv]').forEach((e) => e.classList.add('in')));

document.addEventListener('route:start', progStart);
document.addEventListener('route:done', (ev) => {
  progDone();
  const view = document.getElementById('view'); if (!view) return;
  if (!reduce()) { view.classList.remove('vin'); void view.offsetWidth; view.classList.add('vin'); }
  if (ev.detail?.layout === 'site' || ev.detail?.layout === 'auth') {
    reveal(view);
    const ft = document.querySelector('.ft'); if (ft) reveal(ft);
  }
});
export { reveal, progStart, progDone };

// ---------- layar masuk (loader HoWhy dari /js/loader.js) ----------
const L = () => window.HoWhyLoader;
let gate = null; let gateAt = 0; let lastLayout = null; let first = true;
function showGate(kind) { if (!L()) return; gate?.kill(); gate = L().create(kind).mount(); gateAt = performance.now(); }
function hideGate(minMs = 0) { const g = gate; if (!g) return; gate = null; setTimeout(() => g.done(), Math.max(0, minMs - (performance.now() - gateAt))); }
document.addEventListener('route:start', (ev) => {
  const d = ev.detail || {};
  if (first && window.__boot) { // loader pembuka sudah tampil: pakai dia sebagai layar masuk
    gate = window.__boot; gateAt = performance.now() - 300; window.__boot = null; first = false; return;
  }
  first = false;
  if (d.layout === 'chat' && lastLayout !== 'chat' && !reduce()) showGate('chat');
});
document.addEventListener('route:done', (ev) => {
  const d = ev.detail || {}; const wasChatEntry = d.layout === 'chat' && lastLayout !== 'chat'; lastLayout = d.layout;
  if (gate) hideGate(wasChatEntry ? 700 : 400);
});
// kembali dengan tombol Back (bfcache): jangan biarkan loader tertinggal
window.addEventListener('pageshow', (e) => { if (e.persisted) { gate?.kill(); gate = null; } });
export { showGate, hideGate };
