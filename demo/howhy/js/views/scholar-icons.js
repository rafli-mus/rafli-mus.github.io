// Ikon garis HoWhy Scholar (24×24, stroke = currentColor) — gaya sama dengan ikon inti di core.js, tanpa emoji
// sehingga tampil konsisten di Windows, macOS, Android, dan iOS.
const P = {
  rocket: '<path d="M5 15c-1.5 1.5-2 5-2 5s3.5-.5 5-2"/><path d="M9 15l-3-3c1-4 5-9 12-9 0 7-5 11-9 12Z"/><circle cx="14.5" cy="9.5" r="1.5"/>',
  file: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8Z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>',
  bookmark: '<path d="M6 3h12v18l-6-4-6 4Z"/>',
  chat: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12Z"/>',
  ruler: '<path d="M3 17 17 3l4 4L7 21Z"/><path d="m7 13 2 2M10 10l2 2M13 7l2 2"/>',
  compass: '<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5Z"/>',
  book: '<path d="M4 4h6a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H4Z"/><path d="M20 4h-6a3 3 0 0 0-3 3v13a2 2 0 0 1 2-2h7Z"/>',
  cap: '<path d="m2 9 10-5 10 5-10 5Z"/><path d="M6 11v5c3 2 9 2 12 0v-5"/><path d="M22 9v6"/>',
  bulb: '<path d="M9 18h6M10 22h4"/><path d="M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.2 1 2.3h6c0-1.1.4-1.8 1-2.3A7 7 0 0 0 12 2Z"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13"/><path d="M3.5 6h.01M3.5 12h.01M3.5 18h.01"/>',
  alert: '<circle cx="12" cy="12" r="9"/><path d="M12 7v6M12 16.5h.01"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M12 17h.01"/>',
  clipboard: '<rect x="6" y="4" width="12" height="17" rx="2"/><path d="M9 4h6v3H9Z"/><path d="M9 12h6M9 16h4"/>',
  sparkles: '<path d="M12 3l1.8 4.7 4.7 1.8-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8Z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8Z"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5Z"/><path d="m3 13 9 5 9-5"/>',
  flask: '<path d="M9 3h6M10 3v6L4.5 19a1.5 1.5 0 0 0 1.3 2h12.4a1.5 1.5 0 0 0 1.3-2L14 9V3"/><path d="M7.5 15h9"/>',
  coins: '<ellipse cx="9" cy="7" rx="6" ry="3"/><path d="M3 7v5c0 1.7 2.7 3 6 3s6-1.3 6-3V7"/><path d="M15 11.5c3 .2 6 1.4 6 3.5v3c0 1.7-2.7 3-6 3-1.7 0-3.2-.3-4.3-.9"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  repeat: '<path d="M17 2l4 4-4 4"/><path d="M3 11V9a3 3 0 0 1 3-3h15"/><path d="M7 22l-4-4 4-4"/><path d="M21 13v2a3 3 0 0 1-3 3H3"/>',
  check: '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  pen: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  monitor: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  megaphone: '<path d="M3 11v2a1 1 0 0 0 1 1h3l6 4V6L7 10H4a1 1 0 0 0-1 1Z"/><path d="M16 9a4 4 0 0 1 0 6M19 7a7 7 0 0 1 0 10"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  tag: '<path d="M3 12V4a1 1 0 0 1 1-1h8l9 9-9 9Z"/><circle cx="8" cy="8" r="1.5"/>',
  magnet: '<path d="M6 3v8a6 6 0 0 0 12 0V3"/><path d="M6 7h4M14 7h4"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1 7 17M17 7l2.1-2.1"/>',
  lock: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
  shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/><path d="m9 12 2 2 4-4"/>',
  star: '<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9Z"/>',
};
/** Elemen ikon SVG (aria-hidden). Nama tak dikenal → ikon "sparkles". */
export function scIcon(name, cls = '') {
  const sp = document.createElement('span'); sp.className = `sc-ic${cls ? ` ${cls}` : ''}`; sp.setAttribute('aria-hidden', 'true');
  sp.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${P[name] || P.sparkles}</svg>`;
  return sp;
}
// Ikon per alat dari kata kunci slug; per kategori sebagai cadangan
const TOOL = [[/judul/, 'bulb'], [/outline|kerangka/, 'list'], [/kalender/, 'calendar'], [/latar/, 'alert'], [/rumusan|pertanyaan/, 'help'], [/abstrak|sinopsis|ringkas/, 'clipboard'],
  [/novelty/, 'sparkles'], [/teori/, 'layers'], [/metodologi/, 'flask'], [/hibah/, 'coins'], [/cover-letter|email|lamaran/, 'mail'], [/reviewer|balas/, 'chat'], [/parafrase/, 'repeat'],
  [/tata-bahasa/, 'check'], [/terjemah/, 'globe'], [/rpp/, 'calendar'], [/soal/, 'pen'], [/rubrik/, 'chart'], [/presentasi/, 'monitor'], [/pembahasan/, 'search'], [/caption|thread/, 'megaphone'],
  [/iklan/, 'megaphone'], [/landing/, 'magnet'], [/strategi/, 'target'], [/deskripsi/, 'tag'], [/seo|blog/, 'globe'], [/opini|argumentatif/, 'chat'], [/beasiswa/, 'cap'], [/novel|bab/, 'pen'], [/laporan/, 'flask'], [/bebas/, 'sparkles']];
const CAT = { skripsi: 'cap', tesis: 'cap', disertasi: 'cap', jurnal: 'book', makalah: 'file', proposal: 'compass', praktikum: 'flask', esai: 'pen', artikel: 'file', edukator: 'cap', buku: 'book', bahasa: 'globe', marketing: 'megaphone', sosmed: 'chat', ecommerce: 'tag', email: 'mail', lainnya: 'sparkles' };
export const toolIconName = (t) => TOOL.find(([re]) => re.test(t.slug))?.[1] || CAT[t.category] || 'sparkles';
