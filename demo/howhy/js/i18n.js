// Bahasa antarmuka HoWhy (Indonesia / English).
// Cara kerja: teks di layar ditulis dalam bahasa Indonesia; bila bahasa = 'en', lapisan ini menerjemahkan
// teks & atribut (placeholder, title, aria-label, alt) memakai kamus di i18n-en.js — termasuk elemen yang muncul belakangan.
// Isi chat, jawaban AI, dan panel admin tidak diterjemahkan.
(function (g) {
  const KEY_ACCT = 'howhy.lang.acct';   // bahasa akun yang sedang login (dihapus saat keluar)
  const KEY_MANUAL = 'howhy.lang';      // pilihan tamu lewat tombol ID/EN
  const D = g.HOWHY_EN || {}; const P = g.HOWHY_EN_PATTERNS || [];
  const norm = (s) => String(s || '').replace(/\s+/g, ' ').trim();
  // Tamu melihat English, kecuali memilih bahasa sendiri. Setelah login, bahasa mengikuti akun.
  const get = (k) => { try { const v = localStorage.getItem(k); return v === 'en' || v === 'id' ? v : null; } catch { return null; } };
  const detect = () => get(KEY_ACCT) || get(KEY_MANUAL) || 'en';
  // tebakan bahasa untuk akun baru: bahasa browser atau zona waktu Indonesia
  const guess = () => { const nav = (navigator.languages && navigator.languages[0]) || navigator.language || ''; let tz = ''; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch { /* abaikan */ }
    return /^(id|ms|jv|su)\b/i.test(nav) || /^Asia\/(Jakarta|Pontianak|Makassar|Jayapura)$/.test(tz) ? 'id-ID' : 'en-US'; };
  let L = detect();
  // .sc-ud & selektor Scholar = data pengguna (judul proyek/referensi/PDF/chat, kutipan) — diterjemahkan akan mengubah makna isi pengguna
  const SKIP = 'script,style,noscript,title,textarea,code,pre,.md,.bubble,.no-i18n,[contenteditable="true"],.sc-ud,.sc-ref > b,.sc-q-row > b,.sc-ref .small.muted,.sc-proj h3,.sc-doc > span,.sc-paper h4';
  const SKIP_ATTR = '.md,.bubble,.no-i18n'; // placeholder kotak teks tetap diterjemahkan, isinya tidak
  const ATTRS = ['placeholder', 'title', 'aria-label', 'alt'];
  const off = () => L !== 'en' || HW.path() === '/admin' || HW.path().startsWith('/admin/');
  const missing = new Set();
  const ID_WORDS = /\b(yang|dan|untuk|dengan|tidak|belum|sudah|kamu|anda|ini|itu|akan|bisa|atau|saat|paket|masuk|keluar|simpan|hapus|batal|kirim|pilih|buat|lihat|cari|unggah|bayar|gratis|percakapan|pengaturan|langganan|bantuan|tagihan|riwayat|kuota|berhasil|gagal|tunggu|coba|lanjut|kembali|baru|semua|hari|bulan|tahun|halaman|akun|nama|pesan|proyek|catatan|ringkas|tanya|jawab|suara|bahasa|sebelum|setelah|sedang|harus|perlu|apa|bagaimana|kenapa|dari|ke|di)\b/i;

  function tr(s) {
    const k = norm(s); if (!k) return null;
    if (Object.prototype.hasOwnProperty.call(D, k)) return D[k];
    for (const [re, rep] of P) if (re.test(k)) return k.replace(re, rep);
    return null;
  }
  function textNode(n) {
    const v = n.nodeValue; const t = tr(v);
    if (t != null) { if (t !== norm(v)) n.nodeValue = (v.match(/^\s*/)[0]) + t + (v.match(/\s*$/)[0]); }
    else if (ID_WORDS.test(v) && norm(v).length < 400) missing.add(norm(v));
  }
  function attrs(el) {
    if (el.closest && el.closest(SKIP_ATTR)) return;
    for (const a of ATTRS) {
      const v = el.getAttribute && el.getAttribute(a); if (!v) continue;
      const t = tr(v); if (t != null && t !== v) el.setAttribute(a, t); else if (t == null && ID_WORDS.test(v)) missing.add(norm(v));
    }
  }
  function walk(root) {
    if (off() || !root) return;
    if (root.nodeType === 3) { if (!root.parentElement?.closest(SKIP)) textNode(root); return; }
    if (root.nodeType !== 1) return;
    attrs(root); if (root.closest(SKIP)) return;
    const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, {
      acceptNode: (n) => { if (n.nodeType === 1 && n.matches(SKIP)) { attrs(n); return NodeFilter.FILTER_REJECT; } return NodeFilter.FILTER_ACCEPT; },
    });
    for (let n = tw.nextNode(); n; n = tw.nextNode()) { if (n.nodeType === 3) textNode(n); else attrs(n); }
  }
  let busy = false;
  const mo = new MutationObserver((muts) => {
    if (busy || off()) return; busy = true;
    try {
      for (const m of muts) {
        if (m.type === 'childList') m.addedNodes.forEach(walk);
        else if (m.type === 'characterData') { if (!m.target.parentElement?.closest(SKIP)) textNode(m.target); }
        else if (m.type === 'attributes') attrs(m.target);
      }
      // judul tab: ubah hanya bila berbeda (menulis judul yang sama memicu mutasi lagi → loop)
      const raw = document.title; const base = raw.replace(/ — HoWhy AI$/, ''); const t = tr(base);
      if (t && t !== base) { const next = raw.endsWith(' — HoWhy AI') ? `${t} — HoWhy AI` : t; if (next !== raw) document.title = next; }
    } finally { busy = false; }
  });
  function start() {
    document.documentElement.lang = L === 'en' ? 'en' : 'id';
    if (L !== 'en') return;
    walk(document.body);
    mo.observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  }
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);

  g.HoWhyI18n = {
    get lang() { return L; },
    t: (s) => (L === 'en' ? (tr(s) ?? s) : s),
    guess,
    // ganti bahasa (source: 'account' = bahasa akun, 'manual' = pilihan tamu); muat ulang supaya semua teks berganti
    set(lang, { reload = true, source = 'manual' } = {}) {
      const v = lang === 'en' || /^en/i.test(lang || '') ? 'en' : 'id';
      try { localStorage.setItem(source === 'account' ? KEY_ACCT : KEY_MANUAL, v); } catch { /* abaikan */ }
      if (v === L) return false;
      L = v; if (reload) location.reload(); else start();
      return true;
    },
    // keluar akun: kembali ke bahasa tamu (pilihan sendiri atau English)
    signedOut({ reload = false } = {}) { try { localStorage.removeItem(KEY_ACCT); } catch { /* abaikan */ } const v = get(KEY_MANUAL) || 'en'; if (v === L) return false; L = v; if (reload) location.reload(); else start(); return true; },
    missing: () => [...missing].sort(),
  };
}(window));
