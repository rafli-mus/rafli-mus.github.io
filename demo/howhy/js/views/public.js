import { S, h, GET, POST, rupiah, num, FEATURE_LABEL, PERIOD_LABEL, errorState, skeleton, formError, busy, toast, field, emptyState, navigate, icon, usd } from '../core.js';
import { mdEl } from '../md.js';
import { } from '../holo.js';
import { onLeave } from '../core.js';
import { reveal } from '../motion.js';

const CTA = () => S.user ? ['/app', 'Buka Dashboard'] : ['/register', S.settings['landing.cta_primary'] || 'Mulai gratis'];

export const FEATURES = [
  ['✦', 'AI Chat dengan memori', 'Percakapan tersimpan, bisa dicari, diarsipkan, diekspor, dan dilanjutkan kapan saja. Jawaban mengalir secara real-time.'],
  ['◈', 'Banyak model, satu tempat', 'HoWhy memilih model yang paling pas dari Gemini, OpenAI, Claude, atau OpenRouter. Jika satu penyedia bermasalah, sistem otomatis beralih.'],
  ['⎘', 'Analisis dokumen & gambar', 'Unggah PDF, Word, PowerPoint, ZIP, teks, atau gambar. Tanyakan isinya, ringkas, atau ekstrak poin penting.'],
  ['⌕', 'Pencarian web & Deep Research', 'Jawaban dengan sumber bernomor untuk topik terkini, plus mode riset terstruktur untuk laporan mendalam.'],
  ['◉', 'Asisten suara hologram', 'Ngobrol lewat suara dengan wajah hologram HoWhy. Yang diucapkan cuma kesimpulannya; rincian dan rumus tampil di layar.'],
  ['▤', 'Project Workspace', 'Kelompokkan percakapan dan file per proyek dengan instruksi khusus, sehingga AI selalu paham konteks kerja Anda.'],
  ['🔑', 'API key sendiri (BYOK)', 'Pakai kunci API Anda sendiri untuk penyedia pilihan. Kunci disimpan terenkripsi dan tidak pernah ditampilkan lagi.'],
  ['⛨', 'Keamanan serius', 'Sesi server-side, proteksi CSRF, pembatasan percobaan login, enkripsi rahasia, dan audit log untuk aksi sensitif.'],
];
// [mode, ikon, judul, deskripsi, contoh prompt, kategori] — gabungan kemampuan ChatGPT, Claude, Gemini & OpenRouter
export const TOOLS = [
  ["chat","✦","AI Chat","Tanya apa saja — jawaban jelas dengan Markdown, tabel, dan kode.","Jelaskan perbedaan REST dan GraphQL dengan contoh singkat.","Chat & Ide","chat"],
  ["chat","💡","Brainstorm Ide","Ide segar untuk bisnis, konten, tugas, atau proyek — lengkap dengan alasannya.","Beri 10 ide bisnis online modal kecil untuk mahasiswa, beserta kelebihannya.","Chat & Ide","brainstorm"],
  ["chat","🎓","Tutor Belajar","Belajar langkah demi langkah: HoWhy menjelaskan, memberi contoh, lalu menguji pemahamanmu.","Ajari saya konsep turunan (kalkulus) dari nol, step by step, lalu beri 3 soal latihan.","Chat & Ide","tutor"],
  ["chat","⚖","Debat & Sudut Pandang","Lihat argumen pro dan kontra sebuah topik secara seimbang.","Berikan argumen pro dan kontra tentang kerja remote vs kerja di kantor.","Chat & Ide","debate"],
  ["chat","🎤","Latihan Wawancara","HoWhy berperan sebagai pewawancara dan memberi masukan atas jawabanmu.","Jadilah pewawancara HRD untuk posisi Junior Web Developer. Tanyakan satu per satu dan beri feedback.","Chat & Ide","interview"],
  ["chat","🗓","Perencana & Jadwal","Susun rencana harian, jadwal belajar, itinerary, atau target mingguan.","Buatkan jadwal belajar 2 minggu untuk persiapan ujian Basis Data, 2 jam per hari.","Chat & Ide","planner"],
  ["writing","✎","Writing Assistant","Tulis dan sunting email, artikel, dan konten dengan nada yang kamu pilih.","Tulis email profesional untuk menunda rapat ke hari Jumat.","Menulis","writing"],
  ["writing","↻","Parafrase & Tulis Ulang","Ubah kalimat jadi lebih jelas, formal, santai, atau lebih singkat tanpa mengubah makna.","Parafrasekan paragraf ini agar lebih formal dan tidak terdeteksi plagiat: ","Menulis","paraphrase"],
  ["writing","✓","Cek Tata Bahasa","Perbaiki ejaan, tanda baca, dan susunan kalimat sesuai EYD.","Perbaiki ejaan dan tata bahasa teks berikut sesuai EYD: ","Menulis","grammar"],
  ["writing","📣","Konten Media Sosial","Caption Instagram, thread X, naskah TikTok, dan hashtag yang relevan.","Buat 3 caption Instagram untuk promosi kedai kopi baru, gaya santai, plus hashtag.","Menulis","social"],
  ["writing","📰","Artikel & Blog SEO","Kerangka dan artikel lengkap dengan judul menarik dan kata kunci.","Buat artikel blog 600 kata tentang tips hemat listrik di rumah, ramah SEO.","Menulis","seo_article"],
  ["writing","📄","CV & Surat Lamaran","Susun CV dan surat lamaran yang rapi dan sesuai posisi yang dilamar.","Buatkan surat lamaran kerja untuk posisi Staff Admin, saya lulusan SMK jurusan Akuntansi.","Menulis","cv_letter"],
  ["writing","📖","Cerita & Puisi","Tulis cerpen, puisi, lirik, atau naskah dengan gaya yang kamu mau.","Tulis puisi pendek tentang hujan di kota Jakarta.","Menulis","story_poem"],
  ["coding","⌘","Coding Assistant","Kode lengkap berlabel bahasa, penjelasan singkat, serta edge case.","Buat fungsi JavaScript debounce dengan penjelasan.","Coding","coding"],
  ["coding","🐞","Debug Error","Tempel pesan error dan kodemu — HoWhy cari penyebab dan solusinya.","Kode saya error \"Cannot read properties of undefined\". Ini kodenya: ","Coding","debug"],
  ["coding","🔍","Jelaskan Kode","Pahami kode orang lain baris demi baris dengan bahasa sederhana.","Jelaskan kode berikut baris per baris: ","Coding","explain_code"],
  ["coding","🧪","Review & Unit Test","Review kualitas kode dan buatkan unit test-nya.","Review kode berikut dan buatkan unit test-nya: ","Coding","review_test"],
  ["coding","🗄","SQL & Database","Buat query SQL, desain tabel, dan optimasi database.","Buat query SQL untuk menampilkan 5 produk terlaris per bulan dari tabel orders dan order_items.","Coding","sql"],
  ["coding","⇄","Konversi Bahasa Kode","Ubah kode dari satu bahasa pemrograman ke bahasa lain.","Ubah kode Python berikut ke JavaScript: ","Coding","code_convert"],
  ["coding",".*","Regex & Formula","Buat regex, formula Excel/Google Sheets, atau rumus lainnya.","Buat formula Excel untuk menghitung grade A-E dari nilai di kolom B.","Coding","regex_formula"],
  ["summarize","≡","Ringkas Teks & PDF","Ringkas teks panjang atau PDF menjadi inti dan poin penting.","Ringkas teks berikut menjadi 5 poin: ","Dokumen & Data","summarize"],
  ["document","▦","Analisis Dokumen","Tanya isi PDF, Word, PowerPoint, atau ZIP terlampir dan dapatkan jawaban berdasarkan isinya.","Apa kewajiban utama pihak kedua dalam dokumen ini?","Dokumen & Data","doc_analysis"],
  ["document","📊","Analisis Data & Tabel","Unggah Excel, CSV, atau tabel — temukan tren, rangkuman, dan insight.","Analisis data penjualan terlampir: tren bulanan dan produk terlaris.","Dokumen & Data","data_analysis"],
  ["summarize","🗒","Notulen Rapat","Ubah catatan atau transkrip rapat jadi notulen rapi dengan tugas & keputusan.","Rapikan catatan rapat berikut menjadi notulen dengan daftar keputusan dan tugas: ","Dokumen & Data","meeting_notes"],
  ["chat","🃏","Kuis & Flashcard","Buat soal latihan dan flashcard dari materi pelajaranmu.","Buat 10 soal pilihan ganda beserta kunci jawaban dari materi berikut: ","Dokumen & Data","quiz"],
  ["research","⌕","Deep Research","Laporan riset terstruktur dengan sumber bernomor. (Premium)","Riset tren energi surya di Indonesia 2026.","Riset & Web","deep_research"],
  ["web","🌐","Cari di Web","Jawaban untuk topik terkini, lengkap dengan sumber. (Pro)","Apa berita teknologi terbaru minggu ini?","Riset & Web","web_search"],
  ["chat","🆚","Bandingkan Produk","Bandingkan produk, layanan, atau pilihan secara objektif dalam tabel.","Bandingkan laptop untuk programming di bawah 10 juta dalam bentuk tabel.","Riset & Web","compare"],
  ["chat","✔","Cek Fakta","Periksa klaim dengan sumber web bernomor dan vonis yang jelas; tanpa sumber, HoWhy menyatakan tidak dapat diverifikasi.","Benarkah minum air dingin setelah makan berbahaya? Jelaskan faktanya.","Riset & Web","fact_check"],
  ["translate","文","Terjemahan","Terjemahan banyak bahasa yang menjaga makna, nada, dan format.","Terjemahkan ke Inggris: \"Terima kasih atas kesabaran Anda.\"","Bahasa","translate"],
  ["chat","🗣","Belajar Bahasa Asing","Latihan percakapan dan koreksi dalam bahasa Inggris, Jepang, Arab, dan lainnya.","Ajak saya latihan percakapan bahasa Inggris tentang perkenalan diri, dan koreksi kesalahan saya.","Bahasa","language_practice"],
  ["writing","🧒","Sederhanakan Teks","Ubah teks rumit jadi bahasa yang mudah dipahami siapa saja.","Jelaskan teks berikut dengan bahasa yang mudah dipahami anak SMP: ","Bahasa","simplify"],
  ["voice","◉","Hologram Voice","Bicara langsung dengan HoWhy lewat suara dan wajah hologram.","","Suara & Visual","hologram"],
  ["chat","🖼","Pahami Gambar","Unggah foto atau screenshot — HoWhy jelaskan isinya.","Jelaskan isi gambar yang saya lampirkan.","Suara & Visual","image_explain"],
  ["image","🎨","Buat Gambar","Ubah idemu jadi gambar, cukup dengan menuliskannya.","Kucing astronot di bulan, gaya ilustrasi digital.","Suara & Visual","image_gen"],
];

const searchOn = () => Boolean(S.caps?.search);
export function limitText(f) {
  if (!f || !f.enabled) return null;
  return f.limit == null ? 'Tanpa batas' : `${num(f.limit)} ${PERIOD_LABEL[f.period] || ''}`.trim();
}
// Kartu paket: fitur dikelompokkan per produk; produk baru diberi label "Baru". Fitur yang tidak masuk grup tetap tampil di "Lainnya".
const PLAN_GROUPS_BASE = [
  ['HoWhy Chat', false, ['chat_messages', 'smart_messages', 'deep_messages', 'web_search', 'deep_research', 'document_analysis', 'image_understanding', 'image_generation', 'file_uploads', 'memory_items', 'projects']],
  ['HoWhy Scholar', true, ['scholar_ai', 'reference_lookups', 'scholar_projects']],
  ['Hologram', true, ['desktop_turns', 'tts_chars']],
  ['HoWhy Code & lainnya', false, ['code_tokens', 'priority_queue', 'byok']],
];
const PLAN_GROUPS = (() => { const used = new Set(PLAN_GROUPS_BASE.flatMap((g) => g[2])); const rest = Object.keys(FEATURE_LABEL).filter((k) => !used.has(k)); const g = PLAN_GROUPS_BASE.map((x) => [...x]); if (rest.length) g[3][2] = [...g[3][2], ...rest]; return g; })();
export function planCards(plans, cycle, { current, onSelect, ctaLabel } = {}) {
  return h(`div.grid.${plans.length >= 4 ? 'g4' : 'g3'}`, plans.map((p) => {
    const price = cycle === 'yearly' ? p.price_yearly : p.price_monthly; const hot = p.code === 'PRO';
    const isCur = current && current === p.code;
    return h(`div.card.plan${hot ? '.hot' : ''}`,
      hot && h('span.badge.pro', { style: 'align-self:flex-start' }, 'Paling populer'),
      h('h3', { style: 'margin:0' }, p.name), h('p.muted.small', { style: 'margin:0;min-height:40px' }, p.description || ''),
      h('div.price', price === 0 ? 'Gratis' : usd(price), price > 0 && h('small', cycle === 'yearly' ? ' / tahun' : ' / bulan')),
      price > 0 && h('p.plan-idr', `≈ ${rupiah(price)} saat checkout`),
      p.trial_days > 0 && h('div.badge.ok', { style: 'align-self:flex-start' }, `Trial ${p.trial_days} hari gratis`),
      ...PLAN_GROUPS.map(([title, isNew, keys]) => h('div.plan-grp', h('div.plan-grp-h', title, isNew ? h('span.plan-new', 'Baru') : null),
        h('ul', keys.filter((k) => FEATURE_LABEL[k]).map((k) => { const t = limitText(p.features[k]); const name = `${FEATURE_LABEL[k]}${['web_search', 'deep_research'].includes(k) && !searchOn() ? ' (segera hadir)' : ''}`; return h(`li${t ? '' : '.off'}`, t ? `${name}: ` : name, t && h('b', t)); })))),
      h('div', { style: 'margin-top:auto' }, onSelect ? h(`button.btn.block${hot ? '.primary' : ''}`, { disabled: isCur, onclick: () => onSelect(p) }, isCur ? 'Paket saat ini' : (ctaLabel ? ctaLabel(p) : 'Pilih paket'))
        : h(`a.btn.block${hot ? '.primary' : ''}`, { href: S.user ? '/app/subscription' : '/register', 'data-link': '' }, p.code === 'FREE' ? 'Mulai gratis' : `Pilih ${p.name}`)));
  }));
}
export function cycleToggle(value, onChange) {
  const wrap = h('div.cycle', { role: 'group', 'aria-label': 'Siklus penagihan' });
  const mk = (v, l) => h(`button${value === v ? '.on' : ''}`, { type: 'button', onclick: () => { onChange(v); } }, l);
  wrap.append(mk('monthly', 'Bulanan'), mk('yearly', 'Tahunan · hemat'));
  return wrap;
}

// ---------------------------------------------------------------- beranda
export async function home() {
  const wrap = h('div.home');
  // ---------- hero: lencana, judul, kotak tanya, tautan Chat/Hologram, model AI ----------
  const q = h('textarea.hm-in', { rows: 1, placeholder: 'Tanya HoWhy apa saja…', 'aria-label': 'Tanya HoWhy', spellcheck: 'false', autocorrect: 'off', 'data-gramm': 'false', 'data-gramm_editor': 'false', 'data-enable-grammarly': 'false', writingsuggestions: 'false' });
  // kirim dari beranda wajib login; pertanyaan dibawa ke chat
  const go = () => { const v = q.value.trim(); const dest = `/app/chat${v ? `?prompt=${encodeURIComponent(v)}` : ''}`; if (!S.user) { if (v) toast('Masuk dulu untuk mengirim pertanyaan — pertanyaanmu tetap tersimpan.', 'warn'); navigate(`/login?next=${encodeURIComponent(dest)}`); return; } navigate(dest); };
  q.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); go(); } });
  q.addEventListener('input', () => { q.style.height = 'auto'; q.style.height = `${Math.min(160, q.scrollHeight)}px`; });
  // contoh pertanyaan di kotak tanya berganti pelan
  const ASK = ['Jelaskan teori relativitas dengan analogi yang mudah dipahami', 'Susun strategi pemasaran untuk peluncuran produk baru', 'Bagaimana inflasi memengaruhi nilai tabungan saya?', 'Tinjau kode ini dan temukan celah keamanannya', 'Rangkum laporan tahunan ini menjadi lima poin utama', 'Kenapa sebuah startup bisa gagal meski produknya bagus?'];
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    let k = 0; q.placeholder = ASK[0];
    const tick = setInterval(() => { if (document.activeElement === q || q.value) return; k = (k + 1) % ASK.length; q.placeholder = ASK[k]; }, 3200);
    onLeave(() => clearInterval(tick));
  }
  const note = S.user ? null : h('p.hm-note', 'Gratis untuk mulai · ', h('a', { href: '/register', 'data-link': '' }, 'Buat akun'), ' atau ', h('a', { href: '/login', 'data-link': '' }, 'masuk'));
  const box = h('div.hm-box', h('button.hm-plus', { type: 'button', 'aria-label': 'Lampirkan', onclick: go }, '+'), q, h('button.hm-send', { type: 'button', 'aria-label': 'Kirim', onclick: go }, '↑'));
  wrap.append(h('section.hz', h('div.hz-bg', { 'aria-hidden': 'true' }, h('i.g')),
    h('div.hz-in',
      h('span.hz-badge', h('img', { src: '/demo/howhy/img/howhy-logo.svg', alt: '' }), h('b', 'HoWhy'), h('i'), 'AI Assistant'),
      h('h1', 'Satu tempat untuk', h('br'), 'semua ', h('span.hz-mark', 'rasa penasaranmu')),
      h('p.hz-sub', 'Chat, ringkas dokumen, bantu coding, atau ngobrol pakai suara — dengan Gemini, Claude, dan ChatGPT dalam satu akun.'),
      h('div.hz-box', box),
      h('nav.hz-links', h('a', { href: '/app/chat', 'data-link': '' }, icon('chat'), 'HoWhy Chat', h('em', '→')), h('a', { href: '/hologram' }, icon('holo'), 'HoWhy Hologram', h('em', '→')), h('a', { href: '/app/scholar', 'data-link': '' }, icon('pen'), 'HoWhy Scholar', h('em', '→'))),
      note),
    h('div.hz-models', h('p', 'Didukung model AI terkemuka'), h('div', [['g', 'Gemini', 'googlegemini'], ['c', 'Claude', 'claude'], ['o', 'ChatGPT', 'openai'], ['r', 'OpenRouter', 'openrouter']].map(([k, n, file]) => h('span', h(`i.${k}`, { style: `--logo:url(/demo/howhy/img/ai/${file}.svg)` }), n))))));

  // ---------- bento fitur ----------
  const BENTO = [['big', 'holo', 'Ada wajah di balik HoWhy', 'HoWhy bisa diajak bicara langsung — dengan suara dan wajah hologram yang bereaksi saat mendengar, berpikir, dan menjawab. Penasaran? Temui sendiri.', '/hologram'],
    ['', 'spark', 'Banyak otak, satu tempat', 'HoWhy memilih AI yang paling pas untuk tiap pertanyaan. Jika satu bermasalah, otomatis beralih.'],
    ['', 'file', 'Paham dokumenmu', 'Unggah PDF, Word, atau teks — tanya isinya, ringkas, atau ambil poin penting.'],
    searchOn() ? ['', 'search', 'Riset dengan sumber', 'Pencarian web dan riset mendalam dengan sumber bernomor.'] : ['', 'file', 'Buat file & grafik', 'Minta laporan jadi file, atau data jadi grafik, langsung dari chat.'],
    ['', 'folder', 'Proyek & memori', 'HoWhy mengingat konteks kerjamu per proyek.'],
    ['', 'shield', 'Keamanan akun', 'Password di-hash, API key terenkripsi, dan sesi bisa dicabut kapan saja.']];
  wrap.append(h('section.section', h('div.container', h('div.section-h', h('span.mono.eyebrow', 'Fitur'), h('h2', 'Satu AI untuk semua rasa penasaranmu')),
    h('div.bento', BENTO.map(([cls, ic, t, d, link]) => h(`${link ? 'a' : 'div'}.bx${cls ? '.' + cls : ''}`, link ? { href: link } : {}, icon(ic), h('h3', t), h('p', d), cls === 'big' ? h('img.bx-face.reveal', { src: '/demo/howhy/hologram-howhy.webp', alt: 'Wajah hologram HoWhy', loading: 'lazy' }) : null))))));
  // wajah hologram terungkap saat kotaknya masuk layar
  setTimeout(() => { const el = wrap.querySelector('.bx-face.reveal'); if (!el) return;
    if (!('IntersectionObserver' in window)) { el.classList.add('in'); return; }
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { el.classList.add('in'); io.disconnect(); } }), { threshold: 0.35 });
    io.observe(el.closest('.bx')); onLeave(() => io.disconnect()); }, 0);
  wrap.append(h('section.section', h('div.container', h('div.sch',
    h('div.sch-txt', h('span.mono.eyebrow', 'Baru · HoWhy Scholar'), h('h2', 'Asisten skripsi & jurnal yang tidak mengarang referensi'),
      h('p', 'Tulis Bab 1–5, kelola referensi, dan baca PDF jurnal dalam satu proyek. AI hanya boleh mengutip referensi di pustaka Anda.'),
      h('ul', ['Verifikasi DOI & judul ke Crossref dan OpenAlex', 'Cari literatur di OpenAlex, Crossref & Semantic Scholar', 'Daftar pustaka otomatis: APA 7, IEEE, MLA, Chicago, Harvard', 'Ekspor Word/PDF — referensi yang belum terverifikasi selalu ditandai'].map((x) => h('li', x))),
      h('div.hx-cta', h('a.btn.primary', { href: '/app/scholar', 'data-link': '' }, 'Coba HoWhy Scholar →'), h('a.btn', { href: '/features#fx-scholar', 'data-link': '' }, 'Lihat fiturnya'))),
    h('div.sch-vis', scholarMock())))));
  wrap.append(h('section.section', h('div.container', h('div.section-h', h('span.mono.eyebrow', 'AI Tools'), h('h2', `${TOOLS.length} alat AI siap pakai`), h('p', searchOn() ? 'Hampir semuanya bisa dicoba gratis. Pencarian web terbuka di Pro, Deep Research di Premium.' : 'Hampir semuanya bisa dicoba gratis.')),
    tierLegend(), h('div.tl-grid', [0, 2, 6, 13, 21, 26, 33, 25].map((i) => toolCard(TOOLS[i]))),
    h('div.center.mt-l', h('a.btn', { href: '/ai-tools', 'data-link': '' }, `Lihat semua ${TOOLS.length} AI Tools →`)))));

  const pricing = h('section.section', h('div.container', h('div.section-h', h('span.mono.eyebrow', 'Harga'), h('h2', 'Paket yang tumbuh bersama Anda'), h('p', 'Mulai gratis. Upgrade atau batalkan kapan saja.')), h('div#home-plans', skeleton(5, 26))));
  wrap.append(pricing);
  (async () => { try { const { plans } = await GET('/public/plans'); const box = pricing.querySelector('#home-plans'); box.replaceChildren(planCards(plans, 'monthly')); box.append(h('p.center.mt', h('a', { href: '/pricing', 'data-link': '' }, 'Bandingkan paket lengkap →'))); } catch (e) { pricing.querySelector('#home-plans').replaceChildren(errorState(e)); } })();

  const faqBox = h('section.section.tight', h('div.container', h('div.section-h', h('h2', 'Pertanyaan umum')), h('div.faq#home-faq', skeleton(3, 40))));
  wrap.append(faqBox);
  (async () => { try { const { faqs } = await GET('/public/faqs'); faqBox.querySelector('#home-faq').replaceChildren(...faqs.slice(0, 10).map(faqItem), h('p.center.mt', h('a', { href: '/faq', 'data-link': '' }, 'Lihat semua FAQ →'))); } catch { faqBox.remove(); } })();

  return wrap;
}

// Mockup mini HoWhy Scholar: paragraf dengan sitasi + status verifikasi referensi
function scholarMock() {
  return h('div.mk.mk-scholar', h('div.mk-sc-h', h('b', 'Bab 1 · Latar Belakang'), h('span', 'APA 7')),
    h('p.mk-sc-p.no-i18n', 'Literasi digital berhubungan dengan prestasi akademik mahasiswa ', h('mark', '(Santoso & Lestari, 2021)'), '. Namun, akses perangkat masih menjadi kendala ', h('mark.need', '[perlu referensi]'), '.'),
    h('div.mk-sc-ref', h('i.ok', '✓'), h('div', h('b', 'Santoso & Lestari (2021)'), h('span', 'DOI cocok dengan Crossref'))),
    h('div.mk-sc-ref', h('i.no', '✗'), h('div', h('b', 'DOI 10.9999/karangan'), h('span', 'Bukan dari pustaka Anda — dihapus'))));
}
export async function features() {
  const [href, label] = CTA();
  // mockup mini untuk tiap fitur unggulan (HTML murni, tanpa gambar)
  const mock = {
    chat: () => h('div.mk.mk-chat', h('div.mk-msg.u', 'Kenapa langit berwarna biru?'), h('div.mk-msg.a', h('b', 'HoWhy'), 'Karena hamburan Rayleigh — cahaya biru berpanjang gelombang pendek tersebar paling kuat oleh molekul udara…'), h('div.mk-input', h('span', '+'), 'Tanya HoWhy', h('i', '➜'))),
    models: () => h('div.mk.mk-models', h('div.mk-pick', 'HoWhy Otomatis'), ...[['Gemini', 'Riset & konteks panjang'], ['Claude', 'Coding & penalaran'], ['ChatGPT', 'Ide & tulisan'], ['OpenRouter', 'Model tambahan']].map(([n, d], i) => h(`div.mk-row${i === 1 ? '.on' : ''}`, h('b', n), h('span', d), i === 1 ? h('em', '✓') : null))),
    docs: () => h('div.mk.mk-docs', h('div.mk-file', h('i', 'PDF'), h('div', h('b', 'Skripsi_Bab2.pdf'), h('span', '2,4 MB · 38 halaman'))), h('div.mk-msg.u', 'Ringkas jadi 5 poin'), h('div.mk-msg.a', h('b', 'HoWhy'), h('ol', h('li', 'Latar belakang masalah…'), h('li', 'Tujuan penelitian…'), h('li', 'Metode TOPSIS…')))),
    research: () => h('div.mk.mk-research', h('div.mk-step.done', '✓ Mencari 15 sumber'), h('div.mk-step.done', '✓ Membaca & membandingkan'), h('div.mk-step.run', h('i'), 'Menyusun laporan…'), h('div.mk-src', ...['kompas.com', 'bps.go.id', 'nature.com'].map((s, i) => h('span', `[${i + 1}] ${s}`)))),
    scholar: () => scholarMock(),
    voice: () => h('div.mk.mk-voice', h('div.mk-orb', h('span', '?')), h('div.mk-wave', ...Array.from({ length: 28 }, (_, i) => h('i', { style: `--d:${(i * 0.07).toFixed(2)}s;--h:${20 + ((i * 37) % 70)}%` }))), h('p', '“Halo! Penasaran soal apa hari ini?”')),
  };
  const SHOW = [
    ['chat', 'chat', 'AI Chat yang mengingat', 'Percakapan tersimpan, bisa dicari, diekspor, dan dilanjutkan kapan saja. Jawaban mengalir real-time dengan Markdown, tabel, dan kode.', ['Riwayat & pencarian percakapan', 'Ekspor .md / .txt / .json', 'Edit pesan & buat ulang jawaban']],
    ['models', 'spark', 'Banyak otak, satu tempat', 'Gemini, Claude, ChatGPT, dan model lain lewat OpenRouter. HoWhy memilih yang terbaik untuk setiap pertanyaan, jadi kamu tinggal bertanya.', ['Model dipilih otomatis', 'Otomatis beralih bila satu penyedia bermasalah', 'Pakai API key sendiri (BYOK)']],
    ['docs', 'file', 'Paham dokumenmu', 'Unggah PDF, Word (.docx), PowerPoint (.pptx), Excel (.xlsx), ZIP, CSV, kode, atau gambar. Tanyakan isinya, ringkas, atau ambil poin penting dalam hitungan detik.', ['PDF, DOCX, PPTX, XLSX, CSV, dan file kode', 'ZIP berisi teks atau kode', 'Ringkas & tanya jawab isi file', 'Analisis gambar — sudah bisa dicoba gratis']],
    ['research', 'search', 'Riset dengan sumber', searchOn() ? 'Pencarian web untuk topik terkini dan Deep Research yang menyusun laporan terstruktur lengkap dengan sumber bernomor.' : 'Pencarian web dan Deep Research sedang disiapkan dan belum aktif.', searchOn() ? ['Sumber bisa diklik & dicek', 'Laporan terstruktur', 'Cocok untuk tugas & kerja'] : []],
    ['scholar', 'pen', 'HoWhy Scholar untuk skripsi & jurnal', 'Proyek skripsi, tesis, atau jurnal dengan AI Writer, Research Library untuk PDF, dan Reference Manager. AI hanya boleh mengutip referensi di pustaka Anda — DOI atau sitasi lain dihapus atau ditandai.', ['Verifikasi DOI & judul ke Crossref/OpenAlex', 'Chat dengan PDF, sumber per halaman', 'Cek konsistensi Bab 1–5 & pedoman kampus', 'Ekspor Word/PDF dengan daftar pustaka']],
    ['voice', 'holo', 'Ada wajah di balik HoWhy', 'Bicara langsung lewat suara. Wajah hologram HoWhy bereaksi saat mendengar, berpikir, dan menjawab — singkat, jelas, dan enak diajak curhat.', ['Yang diucapkan cuma kesimpulannya', 'Rumus dijelaskan dengan kata-kata', 'Bisa diajak curhat, dalam banyak bahasa']],
  ];
  const MORE = [['folder', 'Project Workspace', 'Kelompokkan chat & file per proyek dengan instruksi khusus.'], ['memory', 'Memory pribadi', 'HoWhy mengingat hal penting tentang Anda.'], ['user', 'Instruksi kustom', 'Atur gaya bahasa dan cara HoWhy menjawab.'], ['shield', 'Keamanan serius', 'Enkripsi, sesi aman, proteksi login, dan audit log.'],
    ['card', 'Bayar mudah', 'DANA, GoPay, QRIS, atau virtual account.'], ['star', 'Kuota transparan', 'Sisa kuota & waktu reset selalu terlihat.'], ['chat', `${TOOLS.length} AI Tools`, 'Dari brainstorm sampai SQL — siap pakai.'], ['home', 'Masuk dengan Google & Apple', 'Satu klik, jalan di laptop, tablet, dan HP.'],
    ['file', 'HoWhy Code', 'Agen AI yang mengerjakan kode di folder proyekmu, lewat terminal atau VS Code. Mulai paket Premium.'], ['spark', 'Jawaban Pintar & Mendalam', 'Pertanyaan sulit otomatis dijawab model yang lebih kuat. Mulai paket Pro.'],
    ['holo', 'Hologram tersambung ke chat', 'Obrolan hologram tersimpan dan bisa kamu lanjutkan di HoWhy Chat.'], ['chat', 'Ekspor & arsip', 'Unduh percakapan sebagai .md, .txt, atau .json, atau simpan di arsip.'],
    ['spark', 'Buat gambar', 'Tulis idemu, HoWhy mengubahnya menjadi gambar.'], ['home', 'Bagikan percakapan', 'Buat link agar orang lain bisa membaca percakapanmu.'],
    ['file', 'Jalankan kode', 'Coba JavaScript dan Python langsung dari jawaban.'], ['star', 'Pasang di HP', 'Tambahkan HoWhy ke layar utama seperti aplikasi.'],
    ['file', 'Buat file', 'Minta laporan jadi file Word, PDF, Excel, atau PowerPoint.'], ['search', 'Baca link', 'Tempel alamat web, lalu tanyakan isinya.'],
    ['spark', 'Rumus & grafik', 'Rumus matematika rapi, grafik, dan diagram langsung di jawaban.'], ['user', 'Kanvas', 'Edit tulisan di panel samping dan minta AI merevisinya.']];
  return h('div.fx',
    h('header.fx-head2',
      h('div.fx-h-l', h('span.fx-kicker', '01 — Fitur'), h('h1', 'Dibuat untuk', h('br'), 'rasa penasaran.')),
      h('div.fx-h-r', h('p', 'Chat, dokumen, coding, dan suara hologram — dirancang menyatu dalam satu AI, bukan aplikasi yang ditempel-tempel.'),
        h('dl.fx-stats', [[String(TOOLS.length), 'AI Tools siap pakai'], ['4', 'Penyedia AI didukung'], ['40+', 'Bahasa didukung'], ['1', 'Akun untuk semuanya']].map(([n, l]) => h('div', h('dt', n), h('dd', l)))))),
    h('nav.fx-tabs', SHOW.map(([k, ic]) => h('a', { href: `#fx-${k}`, onclick: (e) => { e.preventDefault(); e.currentTarget.parentElement.querySelectorAll('a').forEach((x) => x.classList.toggle('on', x === e.currentTarget)); document.getElementById(`fx-${k}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }); } }, icon(ic), { chat: 'AI Chat', models: 'Multi-model', docs: 'Dokumen', research: 'Riset', scholar: 'Scholar', voice: 'Hologram' }[k]))),
    h('div.fx-list', SHOW.map(([k, ic, t, d, pts], i) => h(`section.fx-row${i % 2 ? '.flip' : ''}`, { id: `fx-${k}` },
      h('div.fx-txt', h('span.fx-ic', icon(ic)), h('h2', t), h('p', d), h('ul', pts.map((x) => h('li', x)))),
      h('div.fx-vis', mock[k]())))),
    h('section.fx-more', h('h2', 'Dan masih banyak lagi'), h('div.fx-grid', MORE.map(([ic, t, d]) => h('div.fx-mini', icon(ic), h('div', h('h3', t), h('p', d)))))),
    h('section.fx-end', h('h2', 'Penasaran? Coba sendiri.'), h('p', 'Gratis untuk mulai. Tanpa kartu kredit.'), h('div.hx-cta', h('a.btn.primary.lg', { href, 'data-link': '' }, label), h('a.btn.lg', { href: '/ai-tools', 'data-link': '' }, 'Lihat AI Tools'))));
}
// Kartu alat: klik membuka chat dengan mode & contoh prompt (atau daftar bila belum login)
// Paket minimum tiap alat — selaras dengan fitur paket (document_analysis, image_understanding, web_search: Pro; deep_research: Premium)
const TIER = { free: ['Gratis', 'free'], pro: ['Pro', 'pro'], premium: ['Premium', 'premium'] };
const toolTier = (d) => (/\(Premium\)/.test(d) ? TIER.premium : /\(Pro\)/.test(d) ? TIER.pro : TIER.free);
export function toolCard([mode, ic, t, d, ex, cat, id]) {
  // Kartu membawa id preset: di jalur Central Brain, alat ini punya instruksi, kebijakan pencarian, dan pemeriksa format sendiri.
  const chatUrl = `/app/chat${ex ? `?prompt=${encodeURIComponent(ex)}&tool=${mode}${id ? `&preset=${id}` : ''}` : ''}`;
  // Pengunjung yang belum masuk dibawa kembali ke alat yang dipilih setelah login.
  const href = mode === 'voice' ? '/hologram' : S.user ? chatUrl : `/login?next=${encodeURIComponent(chatUrl)}`;
  const [tl, tc] = ['web', 'research'].includes(mode) && !searchOn() ? ['Segera hadir', 'pro'] : toolTier(d);
  return h(`a.tl.t-${tc}`, { href, ...(mode === 'voice' ? {} : { 'data-link': '' }) },
    h('div.tl-top', h('span.tl-ic', ic), h(`span.tl-tier.${tc}`, tl)),
    h('h3', t), h('p', d.replace(/\s*\((Pro|Premium)\)/, '')),
    h('div.tl-foot', h('span', cat || ''), h('em', 'Coba →')));
}
const tierLegend = () => h('div.tl-legend',
  h('span', h('i.free'), 'Gratis'), h('span', h('i.pro'), 'Pro · $5.99/bln'), h('span', h('i.premium'), 'Premium ke atas'),
  h('a', { href: '/pricing', 'data-link': '' }, 'Bandingkan paket →'));
export async function aiTools() {
  const cats = ['Semua', ...new Set(TOOLS.map((x) => x[5]))]; let cur = 'Semua';
  const grid = h('div.tl-grid'); const bar = h('div.tool-cats');
  const draw = () => { bar.replaceChildren(...cats.map((c) => h(`button${c === cur ? '.on' : ''}`, { type: 'button', onclick: () => { cur = c; draw(); } }, c, h('span', String(c === 'Semua' ? TOOLS.length : TOOLS.filter((x) => x[5] === c).length)))));
    grid.replaceChildren(...TOOLS.filter((x) => cur === 'Semua' || x[5] === cur).map(toolCard)); if (grid.isConnected) reveal(grid); };
  draw();
  return h('div.container.section.tl-page',
    h('header.tl-head', h('span.mono.eyebrow', 'AI Tools'), h('h1', `${TOOLS.length} alat AI, satu tempat`),
      h('p', 'Pilih alat, klik, dan langsung dipakai di HoWhy Chat. Hampir semuanya bisa dicoba gratis — kuota lebih besar mulai paket Pro.'), tierLegend()),
    bar, grid);
}
export async function pricing() {
  let cycle = 'monthly'; const box = h('div'); const { plans } = await GET('/public/plans');
  const draw = () => box.replaceChildren(h('div.center.mb', cycleToggle(cycle, (v) => { cycle = v; draw(); })), planCards(plans, cycle),
    h('p.center.muted.small.mt-l', 'Harga dalam dolar AS (USD); tagihan diproses dalam Rupiah sesuai nominal di kartu paket. Bayar lewat DANA, GoPay, QRIS, atau virtual account. Paket Pro bisa dicoba gratis 3 hari. Anda dapat membatalkan kapan saja; akses berlanjut sampai akhir periode.'));
  draw();
  return h('div.container.section', h('div.section-h', h('span.mono.eyebrow', 'Harga'), h('h1', { style: 'font-size:40px' }, 'Harga sederhana, kuota transparan'), h('p', 'Semua batas di bawah diambil langsung dari konfigurasi paket yang berlaku.')), box);
}
// ---------------------------------------------------------------- percakapan yang dibagikan
export async function shared(ctx) {
  const token = encodeURIComponent(ctx.params.token);
  const d = await GET(`/public/share/${token}`);
  const robots = h('meta', { name: 'robots', content: 'noindex' }); document.head.append(robots); onLeave(() => robots.remove());
  const answer = (m) => (m.image ? h('img.gen-img', { src: `/api/v1/public/share/${token}/files/${encodeURIComponent(m.image)}`, alt: 'Gambar buatan AI', loading: 'lazy' }) : mdEl(m.content));
  const sources = (m) => (m.sources?.length ? h('div.sources', m.sources.map((s, n) => h('a', { href: s.url, target: '_blank', rel: 'noopener noreferrer nofollow', title: s.title }, `[${n + 1}] ${s.title || s.url}`))) : null);
  return h('div.container.section.share-page',
    h('header.share-head', h('span.mono.eyebrow', 'Percakapan dibagikan'), h('h1', d.title)),
    h('div.share-list', d.messages.map((m) => h(`div.msg.${m.role}`, h('div.body', m.role === 'user' ? h('div.bubble', m.content) : [answer(m), sources(m)])))),
    h('div.share-end', h('p.muted', 'Dibuat dengan HoWhy AI'), h('a.btn.primary', { href: S.user ? '/app/chat' : '/register', 'data-link': '' }, S.user ? 'Buka HoWhy Chat' : 'Coba gratis')));
}
const faqItem = (f) => h('details', h('summary', f.question), h('p', f.answer));
export async function faq() {
  const { faqs } = await GET('/public/faqs');
  return h('div.container.section', h('div.section-h', h('h1', { style: 'font-size:40px' }, 'Pertanyaan yang sering diajukan')), h('div.faq.prose', faqs.length ? faqs.map(faqItem) : emptyState('?', 'Belum ada FAQ')),
    h('p.center.muted.mt-l', 'Tidak menemukan jawabannya? ', h('a', { href: '/contact', 'data-link': '' }, 'Hubungi kami')));
}
// ---------------------------------------------------------------- tentang (halaman dirancang)
export async function about() {
  const step = (n, t, d) => h('li', h('span.ab3-n', n), h('div', h('h3', t), h('p', d)));
  const why = (t, d) => h('li', h('h3', t), h('p', d));
  return h('div.ab3',
    // pusat: How? + Why? = HoWhy
    h('header.ab3-hero',
      h('div.ab-name.ab3-name', h('div.ab-q.how', h('b', 'How?'), h('span', 'Bagaimana caranya')), h('span.ab-plus', '+'), h('div.ab-q.why', h('b', 'Why?'), h('span', 'Kenapa bisa begitu')), h('span.ab-eq', '='), h('div.ab-logo', h('img', { src: '/demo/howhy/img/howhy-logo.svg', alt: '' }), 'HoWhy'))),
    // dua kolom: HOW & WHY
    h('section.ab3-split',
      h('div.ab3-col.how', h('div.ab3-tag', h('b', 'How'), 'Bagaimana HoWhy bekerja'),
        h('ol.ab3-steps',
          step('1', 'Pilih caramu', 'Ketik di HoWhy Chat untuk tugas, laporan, dan kode. Atau ajak bicara lewat HoWhy Hologram kalau sedang malas mengetik.'),
          step('2', 'HoWhy memakai otak terbaik', 'Pertanyaanmu dijawab oleh model AI dari Gemini, Claude, atau ChatGPT, semuanya dari satu tempat.'),
          step('3', 'Lanjutkan di mana saja', 'Satu akun untuk chat dan hologram. Riwayat dan memorinya ikut, jadi obrolan hologram bisa kamu lanjutkan di chat kapan saja.')),
        h('a.ab3-link', { href: '/app/chat', 'data-link': '' }, 'Coba HoWhy Chat →')),
      h('div.ab3-col.why', h('div.ab3-tag', h('b', 'Why'), 'Kenapa HoWhy dibuat'),
        h('ul.ab3-whys',
          why('Supaya kamu paham, bukan cuma dapat jawaban', 'HoWhy menjelaskan langkah dan alasannya dengan bahasa sehari-hari.'),
          why('Supaya tidak perlu banyak langganan', 'Satu tempat untuk beberapa model AI sekaligus.'),
          why('Karena dibuat untuk Indonesia', 'Mengerti bahasa Indonesia sehari-hari, dan bayarnya mudah: DANA, GoPay, atau QRIS.'),
          why('Karena datamu tetap milikmu', 'Password tidak disimpan dalam bentuk asli, kunci API dienkripsi, dan akun bisa dihapus kapan saja.')),
        h('a.ab3-link', { href: '/hologram' }, 'Temui HoWhy Hologram →'))));
}
export function page(slug) {
  return async () => {
    const { page: p } = await GET(`/public/pages/${slug}`);
    return h('div.container.section', h(`article.prose.pg-${slug}`, h('h1', p.title), h('p.xs.faint', `Terakhir diperbarui ${new Date(p.updated_at).toLocaleDateString('id-ID', { dateStyle: 'long' })}`), mdEl(p.body)));
  };
}
export async function dynamicPage(ctx) { return page(ctx.params.slug)(); }
export async function contact() {
  const form = h('form.col', { novalidate: true },
    field('Nama', h('input.input', { name: 'name', required: true, autocomplete: 'name', value: S.user?.name || '' })), field('Email', h('input.input', { name: 'email', type: 'email', required: true, autocomplete: 'email', value: S.user?.email || '' })),
    field('Pesan', h('textarea.input', { name: 'message', rows: 6, required: true, placeholder: 'Ceritakan kebutuhan atau pertanyaan Anda (min. 10 karakter)' })),
    h('button.btn.primary', { type: 'submit' }, 'Kirim pesan'));
  form.addEventListener('submit', (e) => { e.preventDefault(); busy(form.querySelector('button'), async () => {
    try { await POST('/public/contact', Object.fromEntries(new FormData(form))); form.reset(); toast('Pesan terkirim. Kami akan membalas lewat email.'); } catch (er) { formError(form, er); }
  }); });
  const mail = S.settings['platform.support_email'];
  return h('div.container.section', h('div.section-h', h('span.mono.eyebrow', 'Kontak'), h('h1', { style: 'font-size:40px' }, 'Hubungi kami')),
    h('div.grid.g2', { style: 'max-width:900px;margin:0 auto' }, h('div.card', form), h('div.card', h('h3', 'Informasi'), h('p.muted', 'Kami membaca setiap pesan dan membalas lewat email. Untuk masalah akun atau pembayaran, sertakan email akun dan nomor order Anda.'),
      mail && h('p', 'Email: ', h('a', { href: `mailto:${mail}` }, mail)), S.user && h('p', 'Sudah punya akun? Buat tiket di ', h('a', { href: '/app/help', 'data-link': '' }, 'Help & Support'), ' untuk pelacakan lebih baik.'))));
}
export async function notFound() {
  return h('div.container.section.center', h('div.mono.eyebrow', '404'), h('h1', 'Halaman tidak ditemukan'), h('p.muted', 'Alamat yang Anda tuju tidak ada atau sudah dipindahkan.'), h('a.btn.primary', { href: S.user ? '/app' : '/', 'data-link': '' }, 'Kembali'));
}
