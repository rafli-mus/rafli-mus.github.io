// HoWhy Scholar (Phase 6): dashboard & AI Tools Library, AI Writer, Document Workspace (autosave + versi + ekspor),
// Research Library (PDF), Reference Manager, Academic Chat, Fast Track Skripsi, dan admin katalog alat.
// Setiap tombol memanggil endpoint nyata /api/v1/scholar/*. Tidak ada prompt yang disimpan di halaman ini.
import { S, h, GET, POST, PATCH, PUT, DEL, api, qs, toast, fail, busy, modal, confirmDialog, promptDialog, navigate, dt, ago, field, skeleton, emptyState, errorState, debounce, download, stream, onLeave, copyText, num } from '../core.js';
import { renderMarkdown } from '../md.js';
import { visualEditor } from './scholar-editor.js';
import { scIcon, toolIconName } from './scholar-icons.js';

const B = '/scholar';
let META = null; let META_USER = undefined;
// katalog: pengguna login → /scholar (kuota, favorit); tamu → /public/scholar (hanya-baca)
const PB = () => (S.user ? B : '/public/scholar');
async function meta(force) { if (!META || force || META_USER !== (S.user?.id ?? null)) { META = await GET(`${PB()}/meta`); META_USER = S.user?.id ?? null; } return META; }
// Draf formulir AI Writer tamu: disimpan sebelum diarahkan ke login, dipulihkan setelah kembali
const DRAFT_KEY = 'howhy.scholarDraft';
const saveDraft = (d) => { try { sessionStorage.setItem(DRAFT_KEY, JSON.stringify({ ...d, at: Date.now() })); } catch { /* penyimpanan diblokir */ } };
const takeDraft = (slug) => { try { const d = JSON.parse(sessionStorage.getItem(DRAFT_KEY) || 'null'); if (!d || d.slug !== slug || Date.now() - d.at > 3600_000) return null; sessionStorage.removeItem(DRAFT_KEY); return d; } catch { return null; } };
const apiFail = (e) => { if (e?.details?.upgrade) toast(h('span', e.message, ' ', h('a', { href: '/app/subscription', 'data-link': '' }, 'Upgrade →')), 'warn', 8000); else fail(e); };
const V_LABEL = { verified: '✓ Terverifikasi', partial: '◐ Sebagian terverifikasi', unverified: 'Belum diverifikasi', not_found: '✗ Tidak ditemukan', mismatch: '⚠ Data tidak cocok' };
const O_LABEL = { user_upload: 'Unggahan Anda', user_entered: 'Diisi manual', external_search: 'Pencarian eksternal', model_knowledge: 'Pengetahuan model' };
const vBadge = (v) => h(`span.badge.sc-v.${v}`, V_LABEL[v] || v);
const oBadge = (o) => h('span.badge.sc-o', O_LABEL[o] || o);
const SRC_LABEL = { openalex: 'OpenAlex', crossref: 'Crossref', semantic_scholar: 'Semantic Scholar', doaj: 'DOAJ', extracted: 'Ekstraksi dokumen', manual: 'Manual' };
const Q_LABEL = { sangat_baik: '★ Sangat baik', baik: 'Baik', cukup: 'Cukup' };
const srcBadge = (s) => (s ? h('span.badge.sc-o', `Sumber: ${SRC_LABEL[s] || s}`) : null);
const authorsText = (a = []) => (a.length ? a.map((x) => x.literal || [x.given, x.family].filter(Boolean).join(' ')).slice(0, 4).join(', ') + (a.length > 4 ? ', dkk.' : '') : 'Tanpa penulis');
const mdBox = (text) => h('div.md.prose', { html: renderMarkdown(text || '') });
const sel = (name, options, value) => h('select.input', { name }, options.map(([v, l]) => h('option', { value: v, selected: String(v) === String(value ?? '') }, l)));
// dropdown berisi judul milik pengguna (proyek/dokumen): opsi selain pilihan sistem ('' & '__new') tidak diterjemahkan
const udSel = (el) => { [...el.options].forEach((o) => { if (o.value && o.value !== '__new') o.classList.add('sc-ud'); }); return el; };
const backLink = (href, label) => h('a.small', { href, 'data-link': '' }, `← ${label}`);
// Meter kuota: sisa / batas + bar. Angka dari /scholar/meta (sumber kebenaran = paket di database).
function quotaMeters(m) {
  const PERIOD = { month: 'bulan ini', day: 'hari ini' };
  const meter = (k, label) => {
    const q = m.quotas[k];
    if (!q?.enabled) return h('div.sc-meter.off', h('span.sc-meter-l', label), h('b', '—'), h('span.sc-meter-s', 'Tidak termasuk paket'));
    if (q.limit == null || q.remaining == null) return h('div.sc-meter', h('span.sc-meter-l', label), h('b', 'Tanpa batas'), h('span.sc-meter-s', 'Paket Anda'));
    const pct = q.limit ? Math.max(0, Math.min(100, Math.round((q.remaining / q.limit) * 100))) : 0;
    return h(`div.sc-meter${pct <= 20 ? '.low' : ''}`, { title: `Sisa ${num(q.remaining)} dari ${num(q.limit)}` }, h('span.sc-meter-l', label),
      h('b', num(q.remaining), h('small', ` / ${num(q.limit)}`)), h('span.sc-bar-q', { role: 'progressbar', 'aria-label': `Sisa ${label}`, 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': pct }, h('i', { style: `width:${pct}%` })),
      h('span.sc-meter-s', k === 'scholar_projects' ? 'slot proyek tersisa' : `sisa ${PERIOD[q.period] || ''}`.trim()));
  };
  return h('div.sc-quota', meter('scholar_ai', 'Aksi AI'), meter('reference_lookups', 'Cek referensi'), meter('scholar_projects', 'Proyek'));
}

/** Jalankan aksi AI ber-SSE. onDelta menerima teks berjalan; resolve dengan payload `done`. */
async function runAI(path, body, { onDelta, onStart, signal } = {}) {
  let result = null; let error = null;
  await stream(`${B}${path}`, body, { start: (d) => onStart?.(d), delta: (d) => onDelta?.(d.text), done: (d) => { result = d; }, error: (d) => { error = d; }, fallback: (d) => toast(`Penyedia ${d.from} bermasalah, memakai ${d.to}.`, 'warn') }, signal);
  if (error) { const e = new Error(error.message); e.code = error.code; throw e; }
  return result;
}
function warningsBox(d) {
  if (!d) return null;
  const w = d.warnings || {}; const items = [];
  if (w.invalidCitations?.length) items.push(`Sitasi ke sumber yang tidak ada di daftar referensi diganti [perlu referensi]: ${w.invalidCitations.join(', ')}`);
  if (w.removedDois?.length) items.push(`DOI yang tidak berasal dari referensi Anda dihapus: ${w.removedDois.join(', ')}`);
  if (w.unmatchedAuthorYear?.length) items.push(`Sitasi gaya (Nama, Tahun) yang tidak cocok dengan referensi mana pun — periksa: ${w.unmatchedAuthorYear.join('; ')}`);
  if (d.needsReference) items.push(`${d.needsReference} klaim ditandai [perlu referensi]. Tambahkan sumber yang sesuai di Reference Manager.`);
  if (!items.length) return h('div.sc-note', '✓ Tidak ada sitasi atau DOI yang dikarang. Sitasi hanya ke referensi Anda.');
  return h('div.sc-warn', h('b', 'Pemeriksaan integritas sitasi'), h('ul', items.map((i) => h('li', i))));
}

// ikon per alat dari kata kunci slug (dipakai kartu library & header Writer); fallback ikon katalog
const TINTS = ['47,107,255', '20,184,166', '139,92,246', '245,158,11', '244,63,94', '34,197,94'];
const iconOf = (t) => scIcon(toolIconName(t));

// ================================================================ alur penulisan (tahap → langkah bernomor)
// Proyek aktif alur diingat per pengguna di browser (kenyamanan saja; sumber kebenaran tetap proyek di server)
const FLOW_PID = 'howhy.flowProject';
const flowPid = () => { try { return JSON.parse(localStorage.getItem(FLOW_PID) || '{}')[S.user?.id] || ''; } catch { return ''; } };
const setFlowPid = (pid) => { try { const o = JSON.parse(localStorage.getItem(FLOW_PID) || '{}'); o[S.user?.id] = pid; localStorage.setItem(FLOW_PID, JSON.stringify(o)); } catch { /* penyimpanan diblokir */ } };
/** Langkah berurutan satu kategori: [{ kind: 'tool'|'link', slug|key, stage, n }] — alat yang dimatikan admin dilewati bila daftar alat diberikan. */
function flowSteps(m, cat, enabledSlugs = null) {
  const fl = m.flows?.[cat]; if (!fl) return null;
  const out = []; let n = 0;
  fl.stages.forEach((st, si) => st.tools.forEach((x) => {
    if (x.startsWith('link:')) { const key = x.slice(5); if (m.links?.[key]) out.push({ kind: 'link', key, ...m.links[key], stage: st, si, n: ++n }); return; }
    if (enabledSlugs && !enabledSlugs.has(x)) return;
    out.push({ kind: 'tool', slug: x, stage: st, si, n: ++n });
  }));
  return { ...fl, steps: out };
}
const stepHref = (s, pid) => (s.kind === 'tool' ? `/app/scholar/tools/${s.slug}${pid ? `?project=${pid}` : ''}`
  : s.needsProject ? (pid ? s.href.replace(':project', pid) : null) : `${s.href}${pid ? `${s.href.includes('?') ? '&' : '?'}project=${pid}` : ''}`);

// ================================================================ dashboard
// Sederhana: sapaan singkat + pintasan, lalu satu daftar alat (cari + kategori). Tamu bisa melihat semuanya; login saat Generate.
export async function dashboard(ctx) {
  const m = await meta(true);
  if (!m.enabled) return h('div.page.sc-page', emptyState('📚', 'HoWhy Scholar sedang dinonaktifkan', 'Administrator sedang menonaktifkan Scholar sementara.'));
  let cat = (ctx.query?.cat) || ''; let q = ''; let favOnly = false;
  const grid = h('div.sc-tools');
  const libTitle = h('h3'); const libSub = h('p');
  const loadTools = async () => {
    grid.className = 'sc-lib'; grid.replaceChildren(skeleton(3, 60));
    const c = m.categories.find((x) => x.key === cat);
    libTitle.textContent = favOnly ? 'Alat favorit' : q ? `Hasil pencarian "${q}"` : c ? c.label : 'Semua alat AI';
    libSub.textContent = favOnly ? 'Alat yang Anda tandai bintang.' : 'Pilih alat di bawah untuk mulai menulis.';
    try {
      const { tools } = await GET(`${PB()}/tools${qs({ category: cat, q, favorites: favOnly ? '1' : '' })}`);
      if (!tools.length) { grid.replaceChildren(h('div.card', emptyState('🔍', favOnly ? 'Belum ada favorit' : 'Alat tidak ditemukan', favOnly ? 'Tekan ☆ pada alat untuk menyimpannya di sini.' : 'Coba kata kunci atau kategori lain.'))); return; }
      // kategori yang punya alur (skripsi, tesis, …) → tahap bernomor dari ide sampai finalisasi
      if (cat && !q && !favOnly && m.flows?.[cat]) { await renderFlow(tools); return; }
      // filter / cari / favorit = satu grid (label kategori ditampilkan bila campuran)
      if (cat || q || favOnly) { grid.replaceChildren(h('div.sc-tools', tools.map((t, i) => toolCard(t, i + 1, !cat)))); return; }
      // "Semua" = dikelompokkan per kategori sesuai urutan katalog
      grid.replaceChildren(...m.categories.map((cg) => {
        const list = tools.filter((t) => t.category === cg.key); if (!list.length) return null;
        return h('section.sc-group', h('div.sc-group-h', h('h4', cg.label), h('span', `${list.length} alat`)), h('div.sc-tools', list.map((t, i) => toolCard(t, i + 1, false))));
      }).filter(Boolean));
    } catch (e) { grid.replaceChildren(errorState(e, loadTools)); }
  };
  const catName = Object.fromEntries(m.categories.map((c) => [c.key, c.label]));
  let flowProject = S.user ? flowPid() : ''; let myProjects = null;
  async function renderFlow(tools) {
    libSub.textContent = ''; // kotak alur di bawah sudah menjelaskan
    const bySlug = new Map(tools.map((t) => [t.slug, t]));
    // alat kategori lain yang dipakai di alur (mis. Naskah Presentasi Sidang) diambil sekali
    const fl0 = m.flows[cat]; const foreign = fl0.stages.flatMap((s) => s.tools).filter((x) => !x.startsWith('link:') && !bySlug.has(x));
    if (foreign.length) { try { const { tools: all } = await GET(`${PB()}/tools`); for (const t of all) if (foreign.includes(t.slug)) bySlug.set(t.slug, t); } catch { /* lewati */ } }
    const fl = flowSteps(m, cat, new Set(bySlug.keys()));
    if (S.user && !myProjects) { try { myProjects = (await GET(`${B}/projects`)).projects; } catch { myProjects = []; } }
    if (flowProject && myProjects && !myProjects.some((p) => p.id === flowProject)) flowProject = '';
    const projSel = S.user ? udSel(sel('flowProject', [['', '— tanpa proyek —'], ...(myProjects || []).map((p) => [p.id, p.title]), ['__new', '+ Proyek baru…']], flowProject)) : null;
    projSel?.addEventListener('change', (e) => {
      if (e.target.value === '__new') { e.target.value = flowProject; projectModal(null, (p) => { myProjects.unshift(p); flowProject = p.id; setFlowPid(p.id); loadTools(); }); return; }
      flowProject = e.target.value; setFlowPid(flowProject); loadTools();
    });
    const go = (s) => { const href = stepHref(s, flowProject); if (!href) { toast('Pilih proyek dulu untuk langkah ini.', 'warn'); projSel?.focus(); return; } navigate(href); };
    const stepCard = (s) => {
      if (s.kind === 'link') return h('button.sc-tool.sc-tool-link', { type: 'button', onclick: () => go(s) },
        h('span.sc-tool-ic', { 'aria-hidden': 'true', style: `--ic:${TINTS[(s.n - 1) % TINTS.length]}` }, scIcon(s.icon || 'sparkles')),
        h('h4', h('span.sc-num', `${String(s.n).padStart(2, '0')}.`), ` ${s.name}`), h('p', s.description),
        h('span.sc-tool-f', h('span.badge', 'Langkah pendukung'), h('span.sc-go', 'Buka', h('i', { 'aria-hidden': 'true' }, ' →'))));
      return toolCard(bySlug.get(s.slug), s.n, false, () => go(s));
    };
    const used = new Set(fl.steps.filter((s) => s.kind === 'tool').map((s) => s.slug));
    const rest = tools.filter((t) => !used.has(t.slug));
    const sections = fl.stages.map((st, si) => {
      const list = fl.steps.filter((s) => s.si === si); if (!list.length) return null;
      return h('section.sc-group.sc-stage', { id: `tahap-${si + 1}` }, h('div.sc-group-h', h('h4', st.label), h('span', `${list.length} langkah`)), h('div.sc-tools', list.map(stepCard)));
    }).filter(Boolean);
    grid.replaceChildren(
      h('div.sc-flow-h', h('div.grow', h('b', `Alur ${catName[cat]}`), h('p', fl.intro)),
        projSel ? h('label.sc-flow-proj', h('span', 'Proyek untuk alur ini'), projSel) : h('span.sc-flow-guest', 'Masuk untuk menyimpan hasil per bab ke proyek.')),
      h('ol.sc-flow-steps', { 'aria-label': 'Tahapan' }, fl.stages.map((st, si) => h('li', h('button', { type: 'button', onclick: () => document.getElementById(`tahap-${si + 1}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }) },
        h('span.sc-flow-n', String(si + 1)), st.label.replace(/^Tahap \d+ · /, ''))))),
      flowProject ? null : (S.user ? h('p.sc-note', 'Tip: pilih atau buat proyek di atas — setiap langkah lalu menyimpan ke proyek yang sama, dan AI membaca bab sebelumnya agar Bab 1 sampai Bab 5 tetap nyambung.') : null),
      ...sections,
      rest.length ? h('section.sc-group', h('div.sc-group-h', h('h4', 'Alat lainnya'), h('span', `${rest.length} alat`)), h('div.sc-tools', rest.map((t, i) => toolCard(t, fl.steps.length + i + 1, false)))) : null);
  }
  function toolCard(t, n, showCat, onOpen = null) {
    // bintang favorit hanya untuk pengguna login
    const star = S.user ? h(`button.sc-star${t.favorite ? '.on' : ''}`, { type: 'button', 'aria-label': t.favorite ? 'Hapus dari favorit' : 'Tambah ke favorit', title: 'Favorit', onclick: async (e) => {
      e.stopPropagation();
      try { if (t.favorite) await DEL(`${B}/tools/${t.slug}/favorite`); else await POST(`${B}/tools/${t.slug}/favorite`); t.favorite = !t.favorite; star.classList.toggle('on', t.favorite); star.textContent = t.favorite ? '★' : '☆'; if (favOnly) loadTools(); } catch (er) { fail(er); }
    } }, t.favorite ? '★' : '☆') : null;
    return h(`button.sc-tool${t.locked ? '.locked' : ''}`, { type: 'button', 'data-slug': t.slug, onclick: () => (onOpen ? onOpen() : navigate(`/app/scholar/tools/${t.slug}`)) }, star,
      h('span.sc-tool-ic', { 'aria-hidden': 'true', style: `--ic:${TINTS[(n - 1) % TINTS.length]}` }, iconOf(t)), showCat ? h('span.sc-cat', catName[t.category] || t.category) : null,
      h('h4', h('span.sc-num', `${String(n).padStart(2, '0')}.`), ` ${t.name}`), h('p', t.description),
      h('span.sc-tool-f', t.locked ? h('span.badge', '🔒 Paket lebih tinggi') : t.featured ? h('span.badge.pro', 'Populer') : h('span'), h('span.sc-go', t.locked ? 'Lihat' : 'Gunakan', h('i', { 'aria-hidden': 'true' }, ' →'))));
  }
  const cats = h('div.sc-cats', { role: 'tablist', 'aria-label': 'Kategori alat' });
  const renderCats = () => cats.replaceChildren(...[['', 'Semua'], ...(S.user ? [['__fav', '★ Favorit']] : []), ...m.categories.map((c) => [c.key, c.label])].map(([k, l]) =>
    h(`button${(k === '__fav' ? favOnly : !favOnly && cat === k) ? '.on' : ''}`, { type: 'button', role: 'tab', onclick: () => { if (k === '__fav') { favOnly = true; cat = ''; } else { favOnly = false; cat = k; } renderCats(); loadTools(); } }, l)));
  renderCats();
  const search = h('input.input', { type: 'search', placeholder: 'Cari alat: skripsi, parafrase, caption, email dosen…', 'aria-label': 'Cari alat', oninput: debounce((e) => { q = e.target.value.trim(); loadTools(); }, 300) });
  loadTools();
  // pintasan fitur (butuh akun) — tamu cukup melihat daftar alat
  const quick = S.user ? h('div.sc-quick', [['/app/scholar/fast-track', 'rocket', 'Fast Track Skripsi'], ['/app/scholar/references', 'bookmark', 'Referensi'], ['/app/scholar/library', 'file', 'Research Library'], ['/app/scholar/chat', 'chat', 'Chat Akademik'], ['/app/scholar/guidelines', 'ruler', 'Pedoman Kampus']]
    .map(([href, ic, t]) => h('a', { href, 'data-link': '' }, scIcon(ic), t)), h('button', { type: 'button', onclick: projectsModal }, scIcon('layers'), 'Proyek saya')) : null;
  const qa = m.quotas?.scholar_ai;
  const quotaTxt = !S.user ? null : !qa?.enabled ? 'Aksi AI tidak termasuk paket' : qa.remaining == null ? 'Aksi AI tanpa batas' : `${num(qa.remaining)} aksi AI tersisa ${qa.period === 'day' ? 'hari ini' : 'bulan ini'}`;
  return h('div.page.sc-page',
    h('section.sc-hero',
      h('div', h('h2', 'HoWhy Scholar'), h('p', 'Pilih alat, isi judul, lalu Generate. AI hanya mengutip referensi nyata yang sudah dicek ke Crossref.')),
      S.user ? h('span.sc-hero-q', scIcon('sparkles'), quotaTxt) : h('span.sc-hero-q', 'Gratis dicoba · login saat Generate')),
    quick,
    h('div.sc-sec', { style: 'margin-top:30px' }, h('div', h('h3', 'AI Tools Library'), h('p', `${m.categories.length} kategori alat menulis akademik — cari, saring, atau simpan sebagai favorit.`))),
    h('div.sc-search', h('span.sc-search-ic', { 'aria-hidden': 'true' }, '⌕'), search), cats, h('div.sc-lib-h', libTitle, libSub), grid);
}

// Daftar proyek dalam modal (pengganti bagian "Proyek penulisan" di dashboard)
async function projectsModal() {
  const body = h('div.sc-plist', skeleton(2, 40));
  const dlg = modal({ title: 'Proyek saya', body, actions: [{ label: 'Tutup' }, { label: '+ Proyek baru', kind: 'primary', onClick: (close) => { close(); projectModal(null, (p) => navigate(`/app/scholar/projects/${p.id}`)); } }] });
  try {
    const { projects } = await GET(`${B}/projects`);
    body.replaceChildren(...(projects.length ? projects.map((p) => h('a.sc-prow', { href: `/app/scholar/projects/${p.id}`, 'data-link': '', onclick: () => dlg.close() },
      h('b.sc-ud', p.title), h('span', `${p.docType} · ${num(p.words)} kata · ${p.references} referensi · diubah ${ago(p.updatedAt)}`)))
      : [h('p.muted', 'Belum ada proyek. Proyek menyimpan bab, outline, dan referensi skripsi/jurnal Anda di satu tempat.')]));
  } catch (e) { body.replaceChildren(errorState(e)); }
}

function projectModal(p, done) {
  const m = META;
  const f = h('form.col', { novalidate: true },
    field('Judul', h('input.input', { name: 'title', value: p?.title || '', required: true, maxlength: 300, autofocus: true })),
    p ? null : field('Jenis dokumen', sel('docType', m.docTypes.map((t) => [t, t[0].toUpperCase() + t.slice(1)]), 'skripsi')),
    field('Bidang ilmu', h('input.input', { name: 'fieldOfStudy', value: p?.fieldOfStudy || '', maxlength: 150, placeholder: 'mis. Pendidikan Bahasa Inggris' })),
    h('div.sc-opts', field('Gaya sitasi', sel('citationStyle', Object.entries(m.styles), p?.citationStyle || 'apa7')), field('Bahasa', sel('language', [['id', 'Indonesia'], ['en', 'English']], p?.language || 'id'))),
    field('Folder (opsional)', h('input.input', { name: 'folder', value: p?.folder || '', maxlength: 100, placeholder: 'mis. Semester 8' })));
  modal({ title: p ? 'Pengaturan proyek' : 'Proyek Scholar baru', body: f, actions: [{ label: 'Batal' }, { label: 'Simpan', kind: 'primary', onClick: async (close) => {
    const v = Object.fromEntries(new FormData(f)); if (!v.title?.trim()) { toast('Judul wajib diisi', 'warn'); return false; }
    try { const r = p ? await PATCH(`${B}/projects/${p.id}`, v) : await POST(`${B}/projects`, v); close(true); toast('Proyek disimpan'); done?.(r.project); } catch (e) { apiFail(e); return false; }
  } }] });
}

// ================================================================ AI Writer
export async function writer(ctx) {
  const [m, { tool }] = await Promise.all([meta(), GET(`${PB()}/tools/${ctx.params.slug}`)]);
  const { projects } = S.user ? await GET(`${B}/projects`) : { projects: [] };
  const qp = (k) => ctx.query?.[k] || null;
  let projectId = qp('project') || ''; let docId = qp('doc') || ''; let last = ''; let lastResult = null; let ctrl = null;
  const inputs = {};
  const fieldEls = tool.fields.map((f) => {
    const el = f.type === 'textarea' ? h('textarea.input', { name: f.key, rows: 4, maxlength: f.max || 20000, placeholder: f.placeholder || '' })
      : f.type === 'select' ? sel(f.key, [['', '— pilih —'], ...f.options.map((o) => [o, o])], '')
        : h('input.input', { name: f.key, type: f.type === 'number' ? 'number' : 'text', min: f.min, max: f.type === 'number' ? f.max : undefined, maxlength: f.type === 'number' ? undefined : f.max || 300, placeholder: f.placeholder || '' });
    inputs[f.key] = el; return field(`${f.label}${f.required ? ' *' : ''}`, el);
  });
  const projSel = udSel(sel('project', [['', '— tanpa proyek —'], ...projects.map((p) => [p.id, p.title]), ['__new', '+ Buat proyek baru…']], projectId));
  // info konteks: kotak ringkas berikon (kelas sc-note dipertahankan)
  const refInfo = h('div.sc-note.sc-ctx');
  const ctxBox = (kind, icon, title, text, action) => refInfo.replaceChildren(h(`div.sc-callout.${kind}`, h('span.sc-callout-ic', { 'aria-hidden': 'true' }, icon), h('div.grow', h('b', title), h('span', text), action ? h('div.sc-callout-a', action) : null)));
  const docSel = h('select.input', { name: 'doc', 'aria-label': 'Dokumen tujuan' });
  const saveHint = h('div.sc-save-hint');
  let save = null; // tombol simpan (dibuat di bawah)
  let saveBox = h('div'); let customRow = null; let syncSum = () => {}; // diisi saat tampilan dirakit
  const setSaveState = (ok, hint) => { if (save) save.disabled = !ok; saveHint.textContent = hint || ''; };
  const newProject = () => projectModal(null, (p) => { projSel.insertBefore(h('option', { value: p.id }, p.title), projSel.lastElementChild); projSel.value = p.id; projectId = p.id; docId = ''; loadDocs().catch(fail); });
  const loadDocs = async () => {
    refInfo.replaceChildren(); docSel.replaceChildren(h('option', { value: '' }, projectId ? '— pilih bab —' : 'Pilih proyek dulu'));
    docSel.disabled = !projectId; saveBox.classList.toggle('hidden', !projectId); syncSum();
    if (!projectId) { setSaveState(false, ''); return; }
    const [{ documents }, { references }] = await Promise.all([GET(`${B}/projects/${projectId}`), GET(`${B}/references?projectId=${projectId}`)]);
    documents.forEach((d) => docSel.append(h('option.sc-ud', { value: d.id, selected: d.id === docId }, d.title)));
    if (!documents.length) { docSel.disabled = true; docSel.firstChild.textContent = 'Belum ada bab'; setSaveState(false, 'Proyek ini belum punya bab — tambahkan di Workspace proyek.'); }
    else { if (!docId && documents[0]) docSel.value = documents[0].id; setSaveState(true, ''); } // bawaan: bab pertama, bisa diganti
    const usable = references.filter((r) => !['not_found', 'mismatch'].includes(r.verification)); const skipped = references.length - usable.length;
    const refsLink = h('a.btn.sm', { href: `/app/scholar/references?project=${projectId}`, 'data-link': '' }, 'Kelola');
    if (usable.length) ctxBox('ok', '🔖', `${usable.length} referensi proyek siap dikutip`, `Satu-satunya sumber yang boleh dikutip AI (${usable.filter((r) => r.verification === 'verified').length} terverifikasi)${skipped ? `; ${skipped} tidak ditemukan/tidak cocok tidak dipakai` : ''}.`, refsLink);
    else ctxBox('warn', '⚠', 'Belum ada referensi proyek', 'AI akan menandai klaim dengan [perlu referensi]. Tambahkan referensi agar bisa dikutip.', refsLink);
  };
  projSel.addEventListener('change', (e) => {
    if (e.target.value === '__new') {
      e.target.value = projectId; // kembalikan sampai proyek benar-benar dibuat
      newProject(); return;
    }
    projectId = e.target.value; docId = ''; loadDocs().catch(fail);
  });
  const lang = sel('language', [['id', 'Bahasa Indonesia'], ['en', 'English']], 'id');
  const tone = sel('tone', [['akademik', 'Akademik'], ['formal', 'Formal'], ['netral', 'Netral'], ['persuasif', 'Persuasif'], ['santai', 'Santai']], 'akademik');
  const len = sel('length', [['short', 'Pendek (~300 kata)'], ['medium', 'Sedang (~700 kata)'], ['long', 'Panjang (~1500 kata)']], 'medium');
  const model = sel('model', [['', 'Otomatis (Central Brain)'], ...m.models.map((x) => [x.id, `${x.name}`])], '');
  const editor = h('textarea.sc-editor', { 'aria-label': 'Hasil tulisan' });
  const status = h('span.sc-status', 'Siap'); const warnHost = h('div');
  const academic = ['skripsi', 'tesis', 'disertasi', 'jurnal', 'makalah', 'proposal', 'praktikum', 'esai', 'artikel', 'edukator'].includes(tool.category);
  const autoChk = h('input', { type: 'checkbox', checked: true, 'aria-label': 'Cari referensi nyata otomatis' });
  const autoRow = academic ? h('label.sc-auto', autoChk, h('span', h('b', 'Cari referensi nyata otomatis'), h('small', 'Dari OpenAlex, Crossref & Semantic Scholar; hanya yang metadatanya lengkap dan DOI-nya lolos cek Crossref yang boleh dikutip AI.'))) : null;
  // kartu referensi otomatis yang benar-benar dikutip (sudah dicek ke Crossref & disimpan ke pustaka)
  function autoRefsBox(d) {
    const list = d?.autoReferences || []; const meta = d?.autoRefs;
    if (!meta) return null;
    if (!list.length) return meta.note ? h('div.sc-note', `📚 ${meta.note}`) : null;
    const detail = (r) => [r.container, r.volume ? `${r.volume}${r.issue ? `(${r.issue})` : ''}` : null, r.pages].filter(Boolean).join(', ');
    const rows = list.map((r) => h('div.sc-autoref',
      h('div.sc-q-row', h('b', r.title), r.quality ? h(`span.sc-q.${r.quality.tier}`, { title: (r.quality.reasons || []).join(' · ') }, Q_LABEL[r.quality.tier] || r.quality.tier) : null),
      h('span.small.muted', `${authorsText(r.authors)} (${r.year || 't.t.'})${detail(r) ? ` · ${detail(r)}` : ''}`),
      h('div.row', h('code', `@${r.citeKey}`), vBadge(r.verification || 'unverified'), r.doi ? h('a.small', { href: `https://doi.org/${r.doi}`, target: '_blank', rel: 'noopener noreferrer' }, `doi.org/${r.doi} ↗`) : null)));
    return h('div.sc-autorefs', h('div.sc-autorefs-h', h('div', h('b', `📚 ${list.length} referensi nyata dikutip`), h('span', `Dicari untuk "${meta.query}" · DOI dicek ke Crossref${meta.rejected ? ` · ${meta.rejected} kandidat ditolak karena tidak lolos cek` : ''} · disimpan ke pustaka Anda`)),
      h('a.btn.sm.ghost', { href: `/app/scholar/references${projectId ? `?project=${projectId}` : ''}`, 'data-link': '' }, 'Kelola →')), ...rows);
  }
  const words = h('span.sc-wc', '0 kata');
  const textActs = []; let stopBtn = null; let actBar = null;
  // tampilan kosong (di atas editor): sambutan, langkah, lalu animasi "menulis" saat AI berjalan sebelum teks pertama tiba
  const emptyT = h('b.sc-empty-t', 'Tulisan Anda akan muncul di sini');
  const empty = h('div.sc-empty', { 'aria-hidden': 'true' },
    h('div.sc-empty-art', h('span', '✦'), h('i'), h('i'), h('i')),
    emptyT,
    h('p', 'Isi formulir lalu tekan Generate.'),
    h('div.sc-typing', h('span'), h('span'), h('span'), h('span')));
  const pv = h('div.sc-pv.hidden', { 'aria-live': 'polite' });
  const edWrap = h('div.sc-edwrap', editor, empty, pv);
  // ---- Edit / Pratinjau (sitasi & daftar pustaka dirender server dari pustaka pengguna)
  let mode = 'edit';
  const modeBtns = { edit: h('button.on', { type: 'button', onclick: () => setMode('edit') }, '✎ Edit'), preview: h('button', { type: 'button', onclick: () => setMode('preview') }, '◉ Pratinjau') };
  const modeSw = h('div.sc-seg', { role: 'group', 'aria-label': 'Mode tampilan' }, modeBtns.edit, modeBtns.preview);
  async function setMode(next) {
    if (next === 'preview' && !editor.value.trim()) { toast('Belum ada teks untuk dipratinjau.', 'warn'); return; }
    mode = next; Object.entries(modeBtns).forEach(([k, b]) => b.classList.toggle('on', k === mode));
    editor.classList.toggle('hidden', mode === 'preview'); pv.classList.toggle('hidden', mode !== 'preview'); edWrap.classList.toggle('is-preview', mode === 'preview');
    if (mode !== 'preview') return;
    if (!S.user) { pv.replaceChildren(mdBox(editor.value)); return; } // tamu: tanpa render sitasi (butuh pustaka akun)
    pv.replaceChildren(skeleton(4, 14));
    try {
      const r = await POST(`${B}/writer/render`, { text: editor.value, projectId: projectId || null });
      // setiap sitasi terhubung ke data referensinya: klik → detail (metadata, status verifikasi, sumber asli)
      pv.replaceChildren(linkCites(mdBox(r.text), r.citations),
        r.bibliography.length ? h('div.sc-pv-bib', h('h3', 'Daftar Pustaka'), h('div.md.prose', bibList(r.bibliography, r.bibliographyIds)), r.citations?.length ? h('p.sc-note', 'Klik sitasi atau entri daftar pustaka untuk melihat detail & status verifikasinya.') : null) : null,
        r.unverified.length || r.unknownCitations.length ? h('div.sc-warn', h('b', 'Perlu dicek sebelum dikumpulkan'), h('ul', ...r.unverified.map((u) => h('li', u.id ? h('button.sc-cite', { type: 'button', onclick: () => refDetail(u.id) }, `@${u.citeKey}`) : `${u.citeKey}`, `: ${V_LABEL[u.verification] || u.verification} — ${u.title}`)), ...r.unknownCitations.map((k) => h('li', `@${k}: sitasi tidak ada di pustaka`)))) : null);
    } catch (e) { pv.replaceChildren(mdBox(editor.value), h('p.sc-note', `Sitasi tidak dapat dirender: ${e.message}`)); }
  }
  // ---- Riwayat versi (selama halaman terbuka): setiap hasil AI disimpan; bisa dikembalikan
  const versions = []; const verSel = h('select.input.sc-ver', { 'aria-label': 'Riwayat versi', title: 'Riwayat versi', onchange: (e) => {
    const v = versions[Number(e.target.value)]; e.target.value = '';
    if (!v) return;
    if (editor.value.trim() && !versions.some((x) => x.text === editor.value)) pushVersion(editor.value, 'Suntingan Anda');
    editor.value = v.text; if (mode === 'preview') setMode('preview'); sync(); toast(`${v.label} dikembalikan.`);
  } });
  const ACT_LABEL = { generate: 'Generate', regenerate: 'Ulangi', continue: 'Lanjutkan', expand: 'Kembangkan', summarize: 'Ringkas', rewrite: 'Tulis ulang', improve: 'Perbaiki', simplify: 'Sederhanakan', custom: 'Instruksi khusus' };
  function pushVersion(text, what) {
    if (!text.trim() || versions[versions.length - 1]?.text === text) return;
    versions.push({ text, label: `Versi ${versions.length + 1}`, what, at: new Date() }); if (versions.length > 20) versions.shift();
    verSel.replaceChildren(h('option', { value: '' }, `🕘 Riwayat (${versions.length})`), ...versions.map((v, i) => h('option', { value: i }, `${v.label} · ${v.what} · ${v.at.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}`)).reverse());
    verSel.classList.remove('hidden');
  }
  verSel.classList.add('hidden');
  // ---- Unduh DOCX/PDF/MD (lewat server: sitasi dirender + catatan verifikasi)
  const exportAs = async (format, btn) => {
    if (!editor.value.trim()) { toast('Belum ada teks.', 'warn'); return; }
    await busy(btn, async () => {
      try {
        const title = (inputs.title?.value || inputs.topic?.value || tool.name).trim().slice(0, 150);
        const res = await api('POST', `${B}/writer/export`, { text: editor.value, projectId: projectId || null, format, title }, { raw: true });
        const n = Number(res.headers.get('x-unverified-references') || 0);
        download(`${title.replace(/[^\p{L}\p{N} _-]/gu, '').trim() || 'tulisan'}.${format}`, await res.blob());
        toast(n ? `Diunduh. ${n} referensi belum terverifikasi — lihat catatan di akhir berkas.` : 'Berkas diunduh.', n ? 'warn' : 'ok');
      } catch (e) { apiFail(e); }
    });
  };
  const dl = h('details.sc-menu', h('summary.btn.ghost.sm', '⤓ Unduh'),
    h('div.sc-menu-b', ...[['docx', 'Word (.docx)'], ['pdf', 'PDF (.pdf)'], ['md', 'Markdown (.md)']].map(([f, l]) => h('button', { type: 'button', onclick: (e) => { e.currentTarget.closest('details').open = false; exportAs(f, dl.querySelector('summary')); } }, l))));
  // aksi teks hanya tampil bila editor berisi; Stop hanya saat AI menulis
  const sync = () => { const has = !!editor.value.trim(); textActs.forEach((b) => { b.disabled = !!ctrl; }); actBar?.classList.toggle('hidden', !has); customRow?.classList.toggle('hidden', !has); stopBtn?.classList.toggle('hidden', !ctrl);
    edWrap.classList.toggle('has-text', has); edWrap.classList.toggle('is-running', !!ctrl);
    emptyT.textContent = ctrl ? 'AI sedang menulis…' : 'Tulisan Anda akan muncul di sini';
    const n = has ? editor.value.trim().split(/\s+/).length : 0; words.textContent = `${num(n)} kata`; };
  editor.addEventListener('input', sync);
  const custom = h('input.input', { placeholder: 'Instruksi khusus, mis. "jadikan 3 paragraf dan tambahkan contoh"', maxlength: 2000 });
  async function run(action, btn) {
    if (ctrl) return;
    const fields = Object.fromEntries(Object.entries(inputs).map(([k, el]) => [k, el.value]));
    if (!S.user) { // tamu: simpan isian, minta login, lalu kembali ke alat ini dengan isian utuh
      saveDraft({ slug: tool.slug, fields, language: lang.value, tone: tone.value, length: len.value });
      toast('Masuk atau daftar gratis dulu untuk Generate — isian Anda disimpan.');
      navigate(`/login?next=${encodeURIComponent(`/app/scholar/tools/${tool.slug}`)}`); return;
    }
    const textActions = ['continue', 'expand', 'summarize', 'rewrite', 'improve', 'simplify', 'custom'];
    if (textActions.includes(action) && !editor.value.trim()) { toast('Tulis atau hasilkan teks dulu di editor.', 'warn'); return; }
    if (action === 'custom' && !custom.value.trim()) { toast('Tulis instruksi khusus dulu.', 'warn'); custom.focus(); return; }
    if (mode === 'preview') await setMode('edit');
    if (editor.value.trim() && !versions.some((x) => x.text === editor.value)) pushVersion(editor.value, 'Suntingan Anda'); // jangan sampai hilang ditimpa AI
    const before = editor.value; ctrl = new AbortController(); sync(); status.className = 'sc-status run'; status.textContent = 'Menghubungi AI…'; warnHost.replaceChildren();
    let acc = '';
    const body = { toolSlug: tool.slug, projectId: projectId || null, documentId: projectId && docSel.value ? docSel.value : null, action, fields, text: textActions.includes(action) ? before : '', instruction: custom.value, previous: action === 'regenerate' ? last : '',
      language: lang.value, tone: tone.value, length: len.value, modelId: model.value ? Number(model.value) : null, autoRefs: academic ? autoChk.checked : false };
    if (academic && autoChk.checked && ['generate', 'regenerate'].includes(action)) status.textContent = 'Mencari referensi nyata & menghubungi AI…';
    try {
      await busy(btn, async () => {
        const d = await runAI('/writer/run', body, { signal: ctrl.signal, onStart: (s) => { status.textContent = `Menulis dengan ${s.model.name}${s.economy ? ' (mode hemat)' : ''}…`; },
          onDelta: (t) => { acc += t; editor.value = action === 'continue' ? `${before}${before.endsWith('\n') ? '' : '\n\n'}${acc}` : acc; editor.scrollTop = editor.scrollHeight; sync(); } });
        editor.value = action === 'continue' ? `${before}${before.endsWith('\n') ? '' : '\n\n'}${d.text}` : d.text; last = d.text; lastResult = d;
        status.className = 'sc-status ok'; status.textContent = `Selesai · ${d.model.name} · ${num(d.usage.tokensIn + d.usage.tokensOut)} token · ${(d.usage.ms / 1000).toFixed(1)} dtk`;
        warnHost.replaceChildren(...[autoRefsBox(d), warningsBox(d)].filter(Boolean)); meta(true).catch(() => {}); pushVersion(editor.value, ACT_LABEL[action] || action);
      });
    } catch (e) { if (e.name !== 'AbortError') { status.className = 'sc-status bad'; status.textContent = e.message; if (e.code) apiFail(e); if (!acc) editor.value = before; } else { status.className = 'sc-status'; status.textContent = 'Dibatalkan'; } }
    finally { ctrl = null; sync(); }
  }
  onLeave(() => ctrl?.abort());
  const act = (a, label, kind = '', title = '') => { const b = h(`button.btn${kind}`, { type: 'button', title, onclick: () => run(a, b) }, label); if (a !== 'regenerate') textActs.push(b); return b; };
  save = h('button.btn.primary.sm.sc-save-btn', { type: 'button', onclick: async (e) => {
    if (!projectId || !docSel.value) { toast('Pilih proyek dan dokumen tujuan.', 'warn'); return; }
    if (!editor.value.trim()) { toast('Editor kosong.', 'warn'); return; }
    await busy(e.currentTarget, async () => {
      try {
        const { document: d } = await GET(`${B}/documents/${docSel.value}`);
        const content = `${d.content.replace(/\s+$/, '')}\n\n${editor.value.trim()}\n`;
        await PUT(`${B}/documents/${d.id}`, { content, baseVersion: d.version, reason: 'ai' });
        toast(h('span', 'Ditambahkan ke dokumen. ', h('a', { href: `/app/scholar/projects/${projectId}?doc=${d.id}`, 'data-link': '' }, 'Buka →')));
      } catch (er) { apiFail(er); }
    });
  } }, 'Tambahkan ke dokumen');
  const outlineBtn = tool.capability === 'scholar.create_outline' ? h('button.btn.ghost.sm', { type: 'button', onclick: async (e) => {
    if (!projectId) { toast('Pilih proyek dulu.', 'warn'); return; }
    await busy(e.currentTarget, async () => { try { const r = await POST(`${B}/projects/${projectId}/outline/from-text`, { text: editor.value, createDocuments: true }); toast(`Outline disimpan (${r.outline.items.length} bagian, ${r.documentsCreated} dokumen baru).`); loadDocs(); } catch (er) { apiFail(er); } });
  } }, '🗂 Jadikan outline proyek') : null;
  const qa = m.quotas?.scholar_ai;
  const quotaTxt = !S.user ? null : !qa?.enabled ? 'Aksi AI tidak termasuk paket' : qa.remaining == null ? 'Aksi AI tanpa batas' : `${num(qa.remaining)} aksi AI tersisa`;
  stopBtn = h('button.btn.sm.sc-stop.hidden', { type: 'button', onclick: () => ctrl?.abort() }, '■ Stop');
  // "Isi contoh": contoh satu tema untuk kolom kosong agar calon pengguna bisa langsung mencoba.
  // Kolom data/teks milik pengguna (data penelitian, teks yang diolah) TIDAK diisi — AI tidak boleh bekerja dengan data karangan.
  const SAMPLES = { topic: 'Pengaruh literasi digital terhadap prestasi akademik mahasiswa', title: 'Pengaruh Literasi Digital terhadap Prestasi Akademik Mahasiswa',
    points: 'Tingkat literasi digital mahasiswa\nHubungan literasi digital dengan IPK\nKendala akses perangkat dan internet', count: '5', journal: 'Jurnal Pendidikan dan Teknologi Informasi',
    level: 'S1 semester 3', purpose: 'Menjelaskan hubungan literasi digital dengan prestasi belajar', stance: 'Literasi digital perlu menjadi mata kuliah wajib di perguruan tinggi',
    scholarship: 'Beasiswa Unggulan', audience: 'Mahasiswa tingkat akhir', keywords: 'literasi digital, prestasi akademik, mahasiswa', duration: '2 x 45 menit', genre: 'Drama kampus',
    premise: 'Seorang mahasiswa rantau berjuang menyelesaikan skripsi sambil bekerja paruh waktu.', product: 'Aplikasi pengingat tugas kuliah', specs: 'Gratis, sinkron antarperangkat, pengingat tenggat',
    recipient: 'Dosen pembimbing', position: 'Asisten peneliti', instruction: 'Buat rangkuman 5 poin tentang literasi digital mahasiswa.' };
  const OWN_DATA = new Set(['data', 'text']);
  const sample = tool.fields.some((f) => SAMPLES[f.key] || f.type === 'select') ? h('button.sc-link', { type: 'button', onclick: () => {
    let n = 0; let own = 0;
    for (const f of tool.fields) {
      const el = inputs[f.key]; if (!el || el.value) continue;
      if (OWN_DATA.has(f.key)) { own += 1; continue; }
      if (f.type === 'select') { if (el.options.length > 1) { el.selectedIndex = 1; n += 1; } continue; }
      if (SAMPLES[f.key]) { el.value = SAMPLES[f.key]; n += 1; }
    }
    toast(!n ? 'Kolom sudah terisi.' : own ? 'Contoh diisi. Kolom data/teks tetap diisi sendiri dengan data asli Anda.' : 'Contoh diisi — silakan ubah sesuai kebutuhan Anda.');
  } }, '✨ Isi contoh') : null;
  // Pengaturan (tertutup bawaan): bahasa, nada, panjang, model, proyek, referensi otomatis — ringkasannya tampil di judulnya
  const sumTxt = h('span.sc-adv-s');
  syncSum = () => { sumTxt.textContent = [lang.selectedOptions[0]?.text, len.selectedOptions[0]?.text.replace(/\s*\(.*\)/, ''), projectId ? projSel.selectedOptions[0]?.text : null].filter(Boolean).join(' · '); };
  [lang, tone, len, model].forEach((el) => el.addEventListener('change', syncSum)); syncSum();
  const adv = h('details.sc-adv', { open: !!projectId }, h('summary', h('span.sc-fgrp-t', 'Pengaturan'), sumTxt),
    h('div.sc-adv-b', h('div.sc-opts', field('Bahasa', lang), field('Panjang', len)), h('div.sc-opts', field('Nada', tone), S.user && m.models.length ? field('Model', model) : null),
      S.user ? field('Proyek (opsional)', projSel) : null, refInfo, autoRow));
  // aksi lanjutan teks: 3 yang paling sering dipakai tampil, sisanya di menu "Lainnya"
  const more = h('details.sc-menu', h('summary.btn.sm', 'Lainnya ▾'),
    h('div.sc-menu-b', ...[['expand', '⤢ Kembangkan'], ['summarize', '≡ Ringkas'], ['rewrite', '✎ Tulis ulang'], ['simplify', '◌ Sederhanakan']].map(([a, l]) => {
      const b = h('button', { type: 'button', onclick: () => { more.open = false; run(a, more.querySelector('summary')); } }, l); textActs.push(b); return b; })));
  customRow = h('div.sc-custom.hidden', custom, act('custom', 'Jalankan', '.sm'));
  saveBox = h('div.sc-save.hidden', h('span.sc-save-l', 'Simpan ke'), docSel, save, saveHint);
  // judul/topik kosong → isi dari judul proyek (alur: semua langkah membahas judul yang sama)
  const fillFromProject = () => { const p = projects.find((x) => x.id === projectId); if (p) for (const k of ['title', 'topic']) if (inputs[k] && !inputs[k].value) inputs[k].value = p.title; };
  fillFromProject(); projSel.addEventListener('change', () => setTimeout(fillFromProject));
  // posisi alat di alur kategorinya: "Langkah 5 dari 23" + sebelumnya/berikutnya (proyek ikut terbawa)
  const fl = flowSteps(m, tool.category); const pos = fl ? fl.steps.findIndex((s) => s.kind === 'tool' && s.slug === tool.slug) : -1;
  let stepNav = null;
  if (pos >= 0) {
    const cur = fl.steps[pos]; const prev = fl.steps[pos - 1]; const next = fl.steps[pos + 1];
    const nameOf = (s) => (s.kind === 'link' ? s.name : s.slug === tool.slug ? tool.name : (s.label || s.slug));
    const navBtn = (s, dir) => (s ? h('button.sc-stepnav-b', { type: 'button', onclick: () => { const href = stepHref(s, projectId); if (!href) { toast('Pilih proyek dulu untuk langkah ini.', 'warn'); return; } navigate(href); } },
      h('span.sc-stepnav-l', dir < 0 ? '← Sebelumnya' : 'Berikutnya →'), h('b.sc-stepnav-t', { 'data-step': s.kind === 'tool' ? s.slug : s.key }, nameOf(s))) : h('span'));
    stepNav = h('nav.sc-stepnav', { 'aria-label': 'Langkah alur' }, navBtn(prev, -1),
      h('div.sc-stepnav-c', h('b', `Langkah ${cur.n} dari ${fl.steps.length}`), h('span', cur.stage.label)), navBtn(next, 1));
    // nama alat sebelumnya/berikutnya diambil dari katalog (tanpa memblokir tampilan)
    GET(`${PB()}/tools`).then(({ tools: all }) => { const nm = new Map(all.map((t) => [t.slug, t.name])); stepNav.querySelectorAll('[data-step]').forEach((el) => { if (nm.has(el.dataset.step)) el.textContent = nm.get(el.dataset.step); }); }).catch(() => {});
  }
  const view = h('div.page.sc-page',
    stepNav,
    h('div.sc-head', backLink(pos >= 0 ? `/app/scholar?cat=${tool.category}` : '/app/scholar', pos >= 0 ? `Alur ${(m.categories.find((c) => c.key === tool.category) || {}).label || ''}` : 'Semua alat'),
      h('div.sc-head-row', h('i.sc-head-ic', { 'aria-hidden': 'true' }, iconOf(tool)),
        h('div.grow', h('h2', tool.name), h('p', tool.description)), quotaTxt ? h('span.sc-head-q', quotaTxt) : null)),
    tool.locked ? h('div.sc-lock', h('span.sc-lock-ic', scIcon('lock')),
      h('div.grow', h('b', `${tool.name} tersedia di paket yang lebih tinggi`), h('span', 'Formulir bisa dilihat dulu; upgrade untuk menjalankannya.')),
      h('a.btn.primary.sm', { href: S.user ? '/app/subscription' : '/pricing', 'data-link': '' }, 'Lihat paket →')) : null,
    h('div.sc-writer',
      h('form.card.sc-form', { onsubmit: (e) => { e.preventDefault(); run('generate', e.target.querySelector('.btn.primary')); },
        onkeydown: (e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); e.currentTarget.requestSubmit(); } } },
        sample ? h('div.sc-fgrp-h', h('span'), sample) : null, ...fieldEls, adv,
        h('div.sc-genbar', h('button.btn.primary.sc-gen', { type: 'submit', disabled: tool.locked && !!S.user }, '✦ Generate'), S.user ? h('span.sc-kbd', 'Ctrl + Enter') : h('span.sc-genhint', 'Login saat Generate — isian tidak hilang')),
        academic ? h('p.sc-note.sc-trust', '🛡 Referensi hanya dari sumber nyata yang dicek ke Crossref; data penelitian tidak dikarang.') : null),
      h('div.sc-out',
        h('div.sc-outcard',
          h('div.sc-outhead', h('div.row', h('b', 'Hasil'), modeSw), h('div.row', words, status, verSel, stopBtn)),
          actBar = h('div.sc-actions.hidden', act('regenerate', '↻ Ulangi', '', 'Hasilkan versi lain'), act('continue', '→ Lanjutkan'), act('improve', '✓ Perbaiki'), more),
          edWrap,
          customRow,
          h('div.sc-outfoot',
            h('div.sc-tools-l', h('button.btn.ghost.sm', { type: 'button', onclick: () => (editor.value.trim() ? copyText(editor.value) : toast('Belum ada teks.', 'warn')) }, '⧉ Salin'), S.user ? dl : null, outlineBtn),
            saveBox)),
        warnHost)));
  // kembali dari login: pulihkan isian tamu
  const draft = takeDraft(tool.slug);
  if (draft) {
    for (const [k, v] of Object.entries(draft.fields || {})) if (inputs[k] && typeof v === 'string') inputs[k].value = v;
    for (const [el, v] of [[lang, draft.language], [tone, draft.tone], [len, draft.length]]) if (v && [...el.options].some((o) => o.value === v)) el.value = v;
    syncSum(); setTimeout(() => toast('Isian Anda dipulihkan — tekan Generate untuk mulai.'), 60);
  }
  if (S.user) loadDocs().catch(() => {});
  sync();
  return view;
}

// ================================================================ Document Workspace
export async function workspace(ctx) {
  const m = await meta();
  let { project: p, documents: docs } = await GET(`${B}/projects/${ctx.params.id}`);
  let cur = null; let saving = false; let dirty = false; let preview = false;
  const list = h('div.sc-side'); const center = h('div'); const panel = h('div.sc-panel');
  const status = h('span.sc-status', 'Tersimpan');
  const editor = h('textarea.sc-editor', { 'aria-label': 'Isi dokumen', spellcheck: 'true' });
  const titleIn = h('input.sc-title-in', { 'aria-label': 'Judul dokumen', maxlength: 300 });
  const pv = h('div.sc-preview.hidden');
  const setStatus = (t, cls = '') => { status.textContent = t; status.className = `sc-status ${cls}`; };
  async function save(reason = 'autosave') {
    if (!cur || saving || (!dirty && reason === 'autosave')) return;
    saving = true; setStatus('Menyimpan…');
    const content = editor.value; const title = titleIn.value.trim() || cur.title;
    try {
      const r = await PUT(`${B}/documents/${cur.id}`, { content, title, baseVersion: cur.version, reason });
      cur.version = r.version; cur.content = content; cur.title = title; dirty = editor.value !== content;
      setStatus(r.unknownCitations?.length ? `Tersimpan · ${r.unknownCitations.length} sitasi tidak dikenal` : `Tersimpan ${new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}`, r.unknownCitations?.length ? 'bad' : 'ok');
      const d = docs.find((x) => x.id === cur.id); if (d) { d.title = title; d.version = r.version; } renderList();
    } catch (e) {
      if (e.code === 'version_conflict') { setStatus('Konflik versi', 'bad'); conflict(e.details); }
      else { setStatus('Gagal menyimpan — perubahan masih di editor', 'bad'); if (reason !== 'autosave') apiFail(e); }
    } finally { saving = false; }
  }
  function conflict(d) {
    modal({ title: 'Dokumen diubah di tempat lain', body: h('div.col', h('p.muted', 'Versi di server lebih baru dari yang Anda edit (mungkin dari tab atau perangkat lain). Pilih tindakan — tidak ada yang ditimpa tanpa persetujuan Anda.')),
      actions: [{ label: 'Salin teks saya lalu muat versi server', onClick: (close) => { copyText(editor.value); cur.version = d.currentVersion; editor.value = d.content; titleIn.value = d.title; dirty = false; reloadVisual(); setStatus('Versi server dimuat'); close(); } },
        { label: 'Simpan teks saya sebagai versi terbaru', kind: 'primary', onClick: async (close) => { cur.version = d.currentVersion; dirty = true; close(); await save('manual'); } }] });
  }
  const autosave = debounce(() => save('autosave'), 1500);
  editor.addEventListener('input', () => { dirty = true; setStatus('Belum tersimpan…'); autosave(); });
  titleIn.addEventListener('change', () => { dirty = true; save('manual'); });
  editor.addEventListener('keydown', (e) => { if ((e.ctrlKey || e.metaKey) && e.key === 's') { e.preventDefault(); save('manual'); } });
  const beforeUnload = (e) => { if (dirty) { e.preventDefault(); e.returnValue = ''; } };
  window.addEventListener('beforeunload', beforeUnload); onLeave(() => { window.removeEventListener('beforeunload', beforeUnload); if (dirty) save('autosave'); });
  async function open(id) {
    if (dirty) await save('autosave');
    try {
      const { document: d } = await GET(`${B}/documents/${id}`); cur = d; editor.value = d.content; titleIn.value = d.title; dirty = false; reloadVisual(); setStatus('Tersimpan');
      HW.go(`/app/scholar/projects/${p.id}?doc=${d.id}`, true); renderList(); if (preview) renderPreview();
    } catch (e) { fail(e); }
  }
  function renderList() {
    list.replaceChildren(h('div.row.between', h('b.small', 'Dokumen'), h('button.btn.ghost.sm', { title: 'Dokumen baru', onclick: addDoc }, '+')),
      ...docs.map((d) => h(`button.sc-doc${cur?.id === d.id ? '.on' : ''}`, { type: 'button', onclick: () => open(d.id) }, h('span', { style: 'overflow:hidden;text-overflow:ellipsis;white-space:nowrap' }, d.title), h('small', `${num(d.wordCount)}`))),
      p.outline?.items?.length ? h('details', { style: 'margin-top:10px' }, h('summary.small', 'Outline proyek'), h('ol.sc-outline', p.outline.items.map((i) => h('li', i.title, i.children ? h('ul', i.children.map((c) => h('li', c.title))) : null)))) : null);
  }
  async function addDoc() {
    const t = await promptDialog({ title: 'Dokumen baru', label: 'Judul bab/bagian' }); if (!t) return;
    try { const { document: d } = await POST(`${B}/projects/${p.id}/documents`, { title: t, content: `# ${t}\n\n` }); docs.push(d); open(d.id); } catch (e) { apiFail(e); }
  }
  async function renderPreview() {
    if (!cur) return; if (dirty) await save('autosave');
    try {
      const r = await GET(`${B}/documents/${cur.id}/render`);
      pv.replaceChildren(linkCites(mdBox(r.text), r.citations), r.bibliography.length ? h('div', h('h3', 'Daftar Pustaka'), h('div.md.prose', bibList(r.bibliography, r.bibliographyIds))) : null,
        r.unverified.length || r.unknownCitations.length ? h('div.sc-warn', { style: 'margin-top:12px' }, h('b', 'Perlu diperiksa sebelum dikumpulkan'), h('ul', ...r.unverified.map((u) => h('li', `${u.citeKey}: ${V_LABEL[u.verification]} — ${u.title}`)), ...r.unknownCitations.map((k) => h('li', `@${k}: tidak ada di pustaka Anda`)))) : null);
    } catch (e) { pv.replaceChildren(errorState(e, renderPreview)); }
  }
  const pvBtn = h('button.btn.sm', { type: 'button', onclick: () => { if (visual && !preview) visBtn.click(); preview = !preview; pv.classList.toggle('hidden', !preview); editor.classList.toggle('hidden', preview); pvBtn.textContent = preview ? '✎ Edit' : '👁 Pratinjau'; if (preview) renderPreview(); } }, '👁 Pratinjau');
  // Rich Text (Visual): Markdown tetap sumber kebenaran; perubahan visual ditulis balik ke textarea → autosave yang sama
  let visual = false;
  const ve = visualEditor(editor, { onChange: () => { dirty = true; setStatus('Belum tersimpan…'); autosave(); } });
  ve.el.classList.add('hidden');
  function reloadVisual() { if (visual) ve.load(); }
  const visBtn = h('button.btn.sm', { type: 'button', title: 'Ganti mode editor', onclick: () => {
    visual = !visual;
    if (visual) { if (preview) pvBtn.click(); const r = ve.load(); if (r.changesFormat) toast('Sebagian format Markdown (mis. tabel, daftar bersarang) ditampilkan sebagai blok mentah; isinya tidak diubah kecuali Anda mengetik di mode Visual.', 'warn', 8000); }
    ve.el.classList.toggle('hidden', !visual); editor.classList.toggle('hidden', visual); visBtn.textContent = visual ? '⌨ Markdown' : '✎ Visual';
  } }, '✎ Visual');
  function insertAtCursor(text) { if (visual) { ve.insert(text); return; } const s = editor.selectionStart; const e = editor.selectionEnd; editor.setRangeText(text, s, e, 'end'); editor.focus(); dirty = true; autosave(); }
  async function citeDialog() {
    const { references } = await GET(`${B}/references?projectId=${p.id}`);
    if (!references.length) { toast(h('span', 'Proyek belum punya referensi. ', h('a', { href: `/app/scholar/references?project=${p.id}`, 'data-link': '' }, 'Tambah referensi →')), 'warn', 7000); return; }
    const loc = h('input.input', { placeholder: 'Halaman (opsional), mis. 12 atau 12-14', maxlength: 30 });
    const box = h('div.col', field('Lokasi', loc), ...references.map((r) => h('button.sc-ref', { type: 'button', style: 'cursor:pointer;text-align:left', onclick: () => { insertAtCursor(`[@${r.citeKey}${loc.value.trim() ? `, p. ${loc.value.trim()}` : ''}]`); mm.close(); } },
      h('b', r.title), h('div.row', h('code', `@${r.citeKey}`), vBadge(r.verification)), h('span.small.muted', `${authorsText(r.authors)} (${r.year || 't.t.'})`))));
    const mm = modal({ title: 'Sisipkan sitasi', body: box, wide: true, actions: [{ label: 'Tutup' }] });
  }
  async function aiAssist(action) {
    const selText = visual ? '' : editor.value.slice(editor.selectionStart, editor.selectionEnd); // mode Visual: seluruh dokumen
    const text = selText.trim() ? selText : editor.value;
    if (!text.trim()) { toast('Dokumen masih kosong.', 'warn'); return; }
    const toolSlug = { skripsi: 'skripsi-bab', tesis: 'tesis-bab', disertasi: 'disertasi-bab' }[p.docType] || 'lainnya-bebas';
    let instruction = '';
    if (action === 'custom') { instruction = await promptDialog({ title: 'Instruksi untuk AI', label: 'Apa yang harus dilakukan pada teks ini?', multiline: true }); if (!instruction) return; }
    const out = h('textarea.sc-editor', { style: 'min-height:260px', readonly: true }); const st = h('span.sc-status', 'Menghubungi AI…'); const wh = h('div'); let result = null; const ac = new AbortController();
    const mm = modal({ title: `AI: ${{ continue: 'Lanjutkan', expand: 'Kembangkan', improve: 'Perbaiki', simplify: 'Sederhanakan', summarize: 'Ringkas', rewrite: 'Tulis ulang', custom: 'Instruksi khusus' }[action]}${selText.trim() ? ' (teks terpilih)' : ''}`, wide: true, body: h('div.col', out, st, wh), onClose: () => ac.abort(),
      actions: [{ label: 'Batal' }, { label: action === 'continue' ? 'Sisipkan di akhir' : selText.trim() ? 'Ganti teks terpilih' : 'Ganti seluruh dokumen', kind: 'primary', onClick: (close) => {
        if (!result) return false;
        if (action === 'continue') editor.value = `${editor.value.replace(/\s+$/, '')}\n\n${result.text}\n`;
        else if (selText.trim()) { editor.setRangeText(result.text, editor.selectionStart, editor.selectionEnd, 'end'); } else editor.value = result.text;
        dirty = true; reloadVisual(); save('ai'); close(true);
      } }] });
    try {
      result = await runAI('/writer/run', { toolSlug, projectId: p.id, action, text, instruction, fields: {}, language: p.language }, { signal: ac.signal, onStart: (s) => { st.textContent = `Menulis dengan ${s.model.name}…`; }, onDelta: (t) => { out.value += t; } });
      out.value = result.text; st.className = 'sc-status ok'; st.textContent = `Selesai · ${result.model.name}`; wh.replaceChildren(warningsBox(result));
    } catch (e) { if (e.name !== 'AbortError') { st.className = 'sc-status bad'; st.textContent = e.message; } }
    void mm;
  }
  async function versions() {
    if (!cur) return; if (dirty) await save('manual');
    const r = await GET(`${B}/documents/${cur.id}/versions`);
    const view = h('div.sc-preview', { style: 'min-height:200px;max-height:40vh;overflow:auto' }, h('p.muted', 'Pilih versi untuk melihat isinya.')); let chosen = null;
    const items = r.versions.length ? r.versions.map((v) => h('button.sc-doc', { type: 'button', onclick: async (e) => { chosen = v; e.currentTarget.parentNode.querySelectorAll('.sc-doc').forEach((b) => b.classList.remove('on')); e.currentTarget.classList.add('on'); const x = await GET(`${B}/documents/${cur.id}/versions/${v.id}`); view.replaceChildren(mdBox(x.version.content)); } },
      `v${v.version} · ${dt(v.createdAt)}`, h('small', { manual: 'manual', autosave: 'otomatis', ai: 'AI', restore: 'restore' }[v.reason] || v.reason))) : [h('p.muted', 'Belum ada riwayat. Versi tersimpan setiap simpan manual, sisipan AI, atau tiap 10 menit autosave.')];
    modal({ title: `Riwayat versi — ${cur.title}`, wide: true, body: h('div.col', h('div.col', { style: 'gap:2px;max-height:30vh;overflow:auto' }, items), view),
      actions: [{ label: 'Tutup' }, { label: 'Pulihkan versi ini', kind: 'primary', onClick: async (close) => {
        if (!chosen) { toast('Pilih versi dulu.', 'warn'); return false; }
        try { const x = await POST(`${B}/documents/${cur.id}/versions/${chosen.id}/restore`, { baseVersion: cur.version }); cur = x.document; editor.value = cur.content; titleIn.value = cur.title; dirty = false; reloadVisual(); setStatus('Versi dipulihkan', 'ok'); close(); }
        catch (e) { if (e.code === 'version_conflict') conflict(e.details); else apiFail(e); return false; }
      } }] });
  }
  async function exportDoc(format) {
    if (dirty) await save('manual');
    const style = p.citationStyle;
    try {
      const res = await fetch(`/api/v1${B}/projects/${p.id}/export?format=${format}&style=${style}`, { credentials: 'same-origin' });
      if (!res.ok) { const j = await res.json().catch(() => ({})); throw Object.assign(new Error(j.error?.message || 'Ekspor gagal'), { code: j.error?.code }); }
      const unv = Number(res.headers.get('x-unverified-references') || 0);
      download(`${p.title.replace(/[^\p{L}\p{N} _-]/gu, '').slice(0, 80) || 'dokumen'}.${format}`, await res.blob());
      toast(unv ? `Diekspor. ${unv} referensi belum terverifikasi — lihat catatan di akhir dokumen.` : 'Diekspor.', unv ? 'warn' : 'ok', 7000);
    } catch (e) { fail(e); }
  }
  async function renderPanel() {
    try {
      const [{ references }, { papers }] = await Promise.all([GET(`${B}/references?projectId=${p.id}`), GET(`${B}/papers?projectId=${p.id}`)]);
      const bad = references.filter((r) => r.verification !== 'verified').length;
      panel.replaceChildren(
        h('div.card.col', h('div.row.between', h('b', `Referensi (${references.length})`), h('a.small', { href: `/app/scholar/references?project=${p.id}`, 'data-link': '' }, 'Kelola →')),
          bad ? h('div.sc-note', `⚠ ${bad} belum terverifikasi`) : null,
          ...references.slice(0, 8).map((r) => h('div.sc-ref', h('b', r.title), h('div.row', h('code', `@${r.citeKey}`), vBadge(r.verification)))),
          h('button.btn.sm', { onclick: citeDialog }, '+ Sisipkan sitasi')),
        h('div.card.col', h('div.row.between', h('b', `PDF (${papers.length})`), h('a.small', { href: `/app/scholar/library?project=${p.id}`, 'data-link': '' }, 'Library →')),
          ...papers.slice(0, 5).map((x) => h('a.small', { href: `/app/scholar/papers/${x.id}`, 'data-link': '' }, `📄 ${x.title}`))),
        h('div.card.col', h('b', 'Bantuan AI'), h('p.sc-note', 'Bekerja pada teks terpilih, atau seluruh dokumen bila tidak ada pilihan.'),
          h('div.sc-actions', [['continue', 'Lanjutkan'], ['expand', 'Kembangkan'], ['improve', 'Perbaiki'], ['simplify', 'Sederhanakan'], ['summarize', 'Ringkas'], ['rewrite', 'Tulis ulang'], ['custom', 'Instruksi…']].map(([a, l]) => h('button.btn.sm', { type: 'button', onclick: () => aiAssist(a) }, l))),
          h('a.btn.sm', { href: `/app/scholar/chat?project=${p.id}`, 'data-link': '' }, '💬 Chat dengan konteks proyek'),
          // Phase 8: jembatan eksplisit ke HoWhy Chat — konteks (judul + teks terpilih) hanya DIISIKAN ke kotak pesan; pengguna
          // melihat dan memutuskan sendiri untuk mengirimnya. Chat tidak pernah membaca proyek Scholar secara diam-diam.
          h('button.btn.sm', { type: 'button', onclick: () => {
            const sel = visual ? String(getSelection() || '') : editor.value.slice(editor.selectionStart, editor.selectionEnd);
            const prompt = `Konteks dari proyek HoWhy Scholar "${p.title}"${cur ? `, bagian "${cur.title}"` : ''}:\n${(sel.trim() || '(tidak ada teks terpilih)').slice(0, 1500)}\n\nPertanyaan saya: `;
            navigate(`/app/chat?prompt=${encodeURIComponent(prompt)}`);
          } }, '↗ Diskusikan di HoWhy Chat')),
        h('div.card.col', h('b', 'Pemeriksaan'), h('p.sc-note', 'Konsistensi judul ↔ rumusan ↔ tujuan ↔ metode ↔ hasil ↔ kesimpulan, dan kepatuhan pada pedoman kampus.'),
          h('div.sc-actions', h('button.btn.sm', { type: 'button', onclick: (e) => consistency(e.currentTarget) }, '⚖ Cek konsistensi'), h('button.btn.sm', { type: 'button', onclick: guidelineCheck }, '📏 Cek pedoman')),
          h('a.small', { href: `/app/scholar/guidelines?project=${p.id}`, 'data-link': '' }, 'Kelola pedoman kampus →')));
    } catch (e) { panel.replaceChildren(errorState(e, renderPanel)); }
  }
  const STATUS = { konsisten: ['ok', 'Konsisten'], perlu_perbaikan: ['warn', 'Perlu perbaikan'], tidak_konsisten: ['bad', 'Tidak konsisten'], data_kurang: ['', 'Data kurang'], tidak_dinilai: ['', 'Tidak dinilai'],
    sesuai: ['ok', 'Sesuai'], tidak_sesuai: ['bad', 'Tidak sesuai'], tidak_ditemukan: ['bad', 'Tidak ditemukan'], periksa_manual: ['', 'Periksa manual'], tidak_terverifikasi: ['warn', 'Kutipan tidak ditemukan di pedoman'] };
  const stBadge = (st) => h(`span.badge${STATUS[st]?.[0] ? `.${STATUS[st][0]}` : ''}`, STATUS[st]?.[1] || st);
  function showCheck(check) {
    const done = new Set(check.resolved || []);
    const toggle = async (fid, on) => { try { await PATCH(`${B}/checks/${check.id}`, { findingId: fid, resolved: on }); } catch (e) { fail(e); } };
    const finding = (f) => h('div.sc-ref', h('label.row', h('input', { type: 'checkbox', checked: done.has(f.id), onchange: (e) => toggle(f.id, e.target.checked) }), h('b', f.issue || f.rule)),
      f.suggestion ? h('span.small', `Saran: ${f.suggestion}`) : null, f.detail ? h('span.small.muted', f.detail) : null,
      f.quote ? h('span.small.sc-ud', { style: 'font-style:italic' }, `“${f.quote}”`, ' ', h(`span.badge.${f.quoteVerified === false ? 'warn' : 'ok'}`, f.quoteVerified === false ? 'kutipan tidak ditemukan di dokumen' : f.sectionLabel ? `ada di ${f.sectionLabel}` : 'kutipan terverifikasi')) : null,
      f.documentId ? h('button.btn.ghost.sm', { type: 'button', style: 'align-self:flex-start', onclick: (ev) => { ev.target.closest('.overlay')?.remove(); open(f.documentId); } }, 'Buka bab →') : null);
    const body = check.kind === 'consistency'
      ? h('div.col', check.result.summary ? h('p', check.result.summary) : null, ...check.result.pairs.map((pr) => h('div.card.col', h('div.row.between', h('b', pr.label), h('div.row', pr.score != null ? h('span.small', `${pr.score}/100`) : null, stBadge(pr.status))), pr.note ? h('span.sc-note', pr.note) : null, ...pr.findings.map(finding))),
        h('p.sc-note', `🤖 Interpretasi AI (${check.result.model || 'model'}). Setiap kutipan dicek ke isi bab; kutipan yang tidak ditemukan ditandai.`))
      : h('div.col', h('div.row.wrap', ...Object.entries(check.result.summary).map(([k, v]) => h('span.chip', `${k}: ${v}`))), ...check.result.items.map((it) => h('div.col', h('div.row.between', h('span'), stBadge(it.status)), finding(it))));
    modal({ title: check.kind === 'consistency' ? 'Konsistensi skripsi' : 'Kepatuhan pedoman kampus', wide: true, body: h('div', { style: 'max-height:65vh;overflow:auto' }, body), actions: [{ label: 'Tutup' }] });
  }
  async function consistency(btn) {
    if (dirty) await save('manual');
    await busy(btn, async () => { try { const d = await runAI(`/projects/${p.id}/checks/consistency`, {}); showCheck(d.check); } catch (e) { apiFail(e); } });
  }
  async function guidelineCheck() {
    const { guidelines } = await GET(`${B}/guidelines`); const ready = guidelines.filter((g) => g.rules && !g.rules.raw);
    if (!ready.length) { toast(h('span', 'Belum ada pedoman yang sudah dibaca. ', h('a', { href: `/app/scholar/guidelines?project=${p.id}`, 'data-link': '' }, 'Unggah pedoman →')), 'warn', 8000); return; }
    const gs = h('select.input', ready.map((g) => h('option', { value: g.id }, g.title)));
    modal({ title: 'Cek pedoman kampus', body: field('Pedoman', gs), actions: [{ label: 'Batal' }, { label: 'Periksa', kind: 'primary', onClick: async (close) => {
      try { const r = await POST(`${B}/projects/${p.id}/checks/guideline`, { guidelineId: gs.value }); close(); showCheck(r.check); } catch (e) { apiFail(e); return false; }
    } }] });
  }
  const search = h('input.input', { type: 'search', placeholder: 'Cari di proyek…', style: 'max-width:220px', 'aria-label': 'Cari di proyek', onchange: async (e) => {
    const q = e.target.value.trim(); if (q.length < 2) return;
    const { results } = await GET(`${B}/projects/${p.id}/search?q=${encodeURIComponent(q)}`);
    modal({ title: `Hasil "${q}"`, body: results.length ? h('div.col', results.map((r) => h('button.sc-ref', { type: 'button', style: 'cursor:pointer;text-align:left', onclick: (ev) => { ev.target.closest('.overlay')?.remove(); open(r.documentId); } }, h('b', r.title), h('span.small.muted', r.snippet)))) : h('p.muted', 'Tidak ada hasil.'), actions: [{ label: 'Tutup' }] });
  } });
  const settingsBtn = h('button.btn.sm', { onclick: () => projectModal(p, (np) => { p = np; navigate(`/app/scholar/projects/${p.id}`, { replace: true }); }) }, '⚙ Proyek');
  const del = h('button.btn.ghost.sm', { onclick: async () => {
    if (!(await confirmDialog({ title: 'Hapus proyek?', message: 'Semua dokumen dan riwayat versi proyek ini terhapus permanen. Referensi dan PDF tetap ada di pustaka Anda.', danger: true, confirmLabel: 'Hapus proyek' }))) return;
    try { await DEL(`${B}/projects/${p.id}`); dirty = false; toast('Proyek dihapus'); navigate('/app/scholar'); } catch (e) { fail(e); }
  } }, 'Hapus');
  center.append(h('div.sc-bar', titleIn, status), h('div.sc-bar', visBtn, pvBtn, h('button.btn.sm', { onclick: () => save('manual') }, '💾 Simpan'), h('button.btn.sm', { onclick: citeDialog }, '❝ Sitasi'), h('button.btn.sm', { onclick: versions }, '🕘 Versi'),
    h('button.btn.sm', { onclick: () => exportDoc('docx') }, '⬇ DOCX'), h('button.btn.sm', { onclick: () => exportDoc('pdf') }, '⬇ PDF')), editor, ve.el, pv);
  renderList(); renderPanel();
  const want = (ctx.query?.doc); const first = docs.find((d) => d.id === want) || docs[0];
  if (first) open(first.id); else center.replaceChildren(h('div.card', emptyState('📝', 'Belum ada dokumen', 'Tambah bab atau bagian pertama.', h('button.btn.primary', { onclick: addDoc }, '+ Dokumen'))));
  return h('div.page.sc-page', { style: 'max-width:1500px' },
    h('div.page-h.sc-ph', scIcon('pen', 'sc-ph-ic'), h('div', backLink('/app/scholar', 'Scholar'), h('h2.sc-ud', p.title), h('p', `${p.docType} · gaya ${m.styles[p.citationStyle] || p.citationStyle}${p.folder ? ` · 📁 ${p.folder}` : ''}`)),
      h('div.row.wrap', search, h('a.btn.sm', { href: `/app/scholar/tools/${p.docType === 'skripsi' ? 'skripsi-bab' : 'lainnya-bebas'}?project=${p.id}`, 'data-link': '' }, '✦ AI Writer'), settingsBtn, del)),
    h('div.sc-ws', list, center, panel));
}

// ================================================================ Research Library
export async function library(ctx) {
  const m = await meta(); const { projects } = await GET(`${B}/projects`);
  let projectId = (ctx.query?.project) || ''; const chosen = new Set();
  const listBox = h('div.sc-papers'); const resultBox = h('div');
  const projSel = udSel(sel('project', [['', 'Semua PDF'], ...projects.map((p) => [p.id, p.title])], projectId));
  projSel.addEventListener('change', (e) => { projectId = e.target.value; load(); });
  const fileIn = h('input', { type: 'file', accept: 'application/pdf,.pdf', class: 'hidden', onchange: async (e) => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    const fd = new FormData(); fd.append('file', f); if (projectId) fd.append('projectId', projectId);
    await busy(upBtn, async () => { try { const r = await api('POST', `${B}/papers`, fd); toast(r.paper.truncated ? `Diunggah. Hanya ${r.paper.parsedPages} dari ${r.paper.numPages} halaman yang dibaca (batas halaman).` : 'PDF diunggah dan dibaca.', r.paper.truncated ? 'warn' : 'ok', 7000); load(); } catch (er) { apiFail(er); } });
  } });
  const upBtn = h('button.btn.primary', { onclick: () => fileIn.click() }, '⬆ Unggah PDF');
  async function load() {
    listBox.replaceChildren(skeleton(3, 50));
    try {
      const { papers } = await GET(`${B}/papers${qs({ projectId })}`);
      listBox.replaceChildren(...(papers.length ? papers.map((x) => h('div.sc-paper', h('input', { type: 'checkbox', 'aria-label': `Pilih ${x.title}`, checked: chosen.has(x.id), onchange: (e) => { if (e.target.checked) chosen.add(x.id); else chosen.delete(x.id); } }),
        h('div.grow', h('a', { href: `/app/scholar/papers/${x.id}`, 'data-link': '' }, h('h4', x.title)), h('div.row.wrap.small.muted', h('span', authorsText(x.authors)), h('span', `${x.numPages} hlm`), x.truncated ? h('span.badge', `dibaca ${x.parsedPages} hlm`) : null, x.analysis ? h('span.badge.ok', 'Teranalisis') : h('span.badge', 'Belum dianalisis'), x.doi ? h('code', x.doi) : null)),
        h('span.xs.faint', ago(x.createdAt)))) : [h('div.card', emptyState('📄', 'Belum ada PDF', `Unggah jurnal/paper PDF (maks ${Math.round((S.settings['upload.max_bytes'] || 10485760) / 1048576)} MB). Teks dibaca aman di server; PDF hasil scan tanpa teks belum didukung.`, h('button.btn.primary', { onclick: () => fileIn.click() }, 'Unggah PDF pertama')))]));
    } catch (e) { listBox.replaceChildren(errorState(e, load)); }
  }
  const multi = (kind, label) => h('button.btn.sm', { onclick: async (e) => {
    const ids = [...chosen]; const need = { compare: [2, 4], gaps: [1, 6], review: [1, 6], summarize: [1, 1] }[kind];
    if (ids.length < need[0] || ids.length > need[1]) { toast(need[0] === need[1] ? `Pilih tepat ${need[0]} PDF.` : `Pilih ${need[0]}–${need[1]} PDF.`, 'warn'); return; }
    let topic = ''; if (kind === 'review') { topic = await promptDialog({ title: 'Tinjauan pustaka', label: 'Topik / fokus tinjauan', placeholder: 'mis. literasi digital mahasiswa' }) || ''; }
    const out = h('div.md.prose', 'Memproses…');
    resultBox.replaceChildren(h('div.card.col', { style: 'margin-top:14px' }, h('div.row.between', h('b', label), h('button.btn.ghost.sm', { onclick: () => copyText(acc) }, 'Salin')), out));
    let acc = '';
    await busy(e.currentTarget, async () => {
      try {
        const d = await runAI(`/papers/${kind}`, { paperIds: ids, projectId: projectId || null, topic }, { onDelta: (t) => { acc += t; out.innerHTML = renderMarkdown(acc); } });
        acc = d.text; out.innerHTML = renderMarkdown(d.text); out.after(warningsBox(d), h('p.sc-note', `${d.interpretation} Model: ${d.model.name}.`));
      } catch (er) { out.textContent = er.message; apiFail(er); }
    });
  } }, label);
  load();
  return h('div.page.sc-page',
    h('div.page-h.sc-ph', scIcon('file', 'sc-ph-ic'), h('div', backLink('/app/scholar', 'Scholar'), h('h2', 'Research Library'), h('p', 'Unggah PDF jurnal, lalu analisis, ringkas, bandingkan, atau tanyakan isinya.')), h('div.row.wrap', projSel, upBtn, fileIn)),
    h('div.card.row.wrap.mb', h('span.small.muted', 'Untuk PDF yang dipilih:'), multi('summarize', 'Ringkas'), multi('compare', 'Bandingkan (2-4)'), multi('gaps', 'Cari research gap'), multi('review', 'Tinjauan pustaka')),
    listBox, resultBox, h('p.sc-note', { style: 'margin-top:12px' }, `Kuota aksi AI tersisa: ${m.quotas.scholar_ai.remaining ?? '∞'}.`));
}

export async function paper(ctx) {
  let { paper: x, preview } = await GET(`${B}/papers/${ctx.params.id}`);
  const anBox = h('div.sc-an');
  const renderAnalysis = () => {
    const a = x.analysis;
    if (!a) { anBox.replaceChildren(h('p.muted', 'Belum dianalisis. Analisis mengekstrak ringkasan, pertanyaan penelitian, metode, temuan (dengan halaman), keterbatasan, dan research gap.')); return; }
    if (a.parse_failed) { anBox.replaceChildren(h('div.sc-warn', 'Model tidak mengembalikan format terstruktur. Teks apa adanya:'), mdBox(a.summary)); return; }
    const list = (t, arr) => h('div', h('h4', t), arr?.length ? h('ul', arr.map((i) => h('li', typeof i === 'string' ? i : [i.text, i.pages?.length ? h('span.badge', { style: 'margin-left:6px' }, `hlm ${i.pages.join(', ')}`) : null]))) : h('p.muted', 'Tidak disebutkan.'));
    anBox.replaceChildren(h('div.sc-note', `🤖 ${a.note} (${a.model || 'AI'})`), h('h4', 'Ringkasan'), h('p', a.summary), list('Pertanyaan penelitian', a.research_questions), h('h4', 'Metode'), h('p', a.method || 'Tidak disebutkan.'),
      list('Temuan', a.findings), list('Keterbatasan', a.limitations), list('Research gap (interpretasi AI)', a.research_gaps), a.keywords?.length ? h('div.row.wrap', a.keywords.map((k) => h('span.chip', k))) : null);
  };
  renderAnalysis();
  const anBtn = h('button.btn.primary', { onclick: async () => { await busy(anBtn, async () => { try { const d = await runAI(`/papers/${x.id}/analyze`, {}); x.analysis = d.analysis; renderAnalysis(); toast(d.parsed ? 'Analisis selesai' : 'Analisis selesai, tetapi formatnya tidak terstruktur', d.parsed ? 'ok' : 'warn'); } catch (e) { apiFail(e); } }); } }, x.analysis ? '↻ Analisis ulang' : '✦ Analisis PDF');
  const chatBtn = h('button.btn', { onclick: async () => { try { const { chat } = await POST(`${B}/chats`, { paperId: x.id }); navigate(`/app/scholar/chat/${chat.id}`); } catch (e) { apiFail(e); } } }, '💬 Chat dengan PDF ini');
  return h('div.page.sc-page',
    h('div.page-h.sc-ph', scIcon('file', 'sc-ph-ic'), h('div', backLink('/app/scholar/library', 'Research Library'), h('h2.sc-ud', x.title), h('p', `${authorsText(x.authors)} · ${x.numPages} halaman${x.truncated ? ` (dibaca ${x.parsedPages})` : ''}`)),
      h('div.row.wrap', anBtn, chatBtn, h('button.btn.ghost', { onclick: async () => { const t = await promptDialog({ title: 'Ubah judul', label: 'Judul', value: x.title }); if (t) { try { x = (await PATCH(`${B}/papers/${x.id}`, { title: t })).paper; navigate(HW.path(), { replace: true }); } catch (e) { fail(e); } } } }, 'Ubah judul'),
        h('button.btn.danger', { onclick: async () => { if (await confirmDialog({ title: 'Hapus PDF?', message: 'File PDF, analisis, dan chat-nya terhapus. Referensinya tetap ada.', danger: true, confirmLabel: 'Hapus' })) { try { await DEL(`${B}/papers/${x.id}`); navigate('/app/scholar/library'); } catch (e) { fail(e); } } } }, 'Hapus'))),
    h('div.grid.g2', h('div.card', h('h3', 'Analisis'), anBox),
      h('div.card.col', h('h3', 'Metadata (dari file PDF — belum diverifikasi)'), h('div.small', `DOI: ${x.doi || '—'}`), h('div.small', `Kunci sitasi: `, x.citeKey ? h('code', `@${x.citeKey}`) : '—'),
        h('a.btn.sm', { href: '/app/scholar/references', 'data-link': '', style: 'align-self:flex-start' }, 'Periksa & verifikasi di Reference Manager'),
        h('h4', 'Cuplikan halaman awal'), ...preview.map((pg) => h('details', h('summary.small', `Halaman ${pg.page}`), h('pre', { style: 'white-space:pre-wrap;font-size:12.5px;max-height:300px;overflow:auto' }, pg.text))))));
}

// ================================================================ Reference Manager
// Cari (kata kunci / pintar dari judul skripsi) → simpan → verifikasi per-field → kelola → sitasi & ekspor. Semua data dari API
// nyata; status verifikasi & asal data selalu terlihat; data pengguna tidak pernah diganti tanpa pilihan eksplisit.
const STATUS_HELP = {
  verified: 'Judul, penulis, tahun, dan jurnal cocok dengan basis data bibliografi.',
  partial: 'Karya ditemukan, tetapi ada data yang berbeda dari sumber (atau karya ditarik). Lihat detail.',
  unverified: 'Belum dicek ke Crossref/OpenAlex.',
  not_found: 'DOI/judul tidak ditemukan di Crossref maupun OpenAlex.',
  mismatch: 'DOI terdaftar untuk karya lain — kemungkinan DOI salah.',
};
const FIELD_LABEL = { title: 'Judul', authors: 'Penulis', year: 'Tahun', container: 'Jurnal/penerbit', doi: 'DOI', url: 'URL' };
const CHK_LABEL = { match: '✓ Cocok', differs: '⚠ Berbeda', missing: 'Kosong di data Anda', unavailable: 'Tidak ada di sumber', unchecked: 'Tidak dicek' };
const TYPE_LABEL = { article: 'Artikel jurnal', book: 'Buku', chapter: 'Bab buku', conference: 'Prosiding', thesis: 'Skripsi/Tesis', website: 'Situs web', report: 'Laporan', other: 'Lainnya' };
const fmtDate = (d) => (d ? new Date(d).toLocaleString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—');
const provenance = (r) => [O_LABEL[r.origin] || r.origin, r.sourceProvider ? `lewat ${SRC_LABEL[r.sourceProvider] || r.sourceProvider}` : null, r.paperId ? 'dari PDF di Research Library' : null].filter(Boolean).join(' ');
const doiLink = (doi) => (doi ? h('a.sc-doi', { href: `https://doi.org/${doi}`, target: '_blank', rel: 'noopener noreferrer' }, doi) : null);

/** Detail satu referensi (dipakai Reference Manager & sitasi di pratinjau AI Writer). */
export async function refDetail(id, { onChange } = {}) {
  const body = h('div.col.sc-rd', skeleton(4, 16));
  const dlg = modal({ title: 'Detail referensi', wide: true, body, actions: [{ label: 'Tutup' }] });
  let style = 'apa7';
  async function load() {
    let d; try { d = await GET(`${B}/references/${id}${qs({ style })}`); } catch (e) { body.replaceChildren(errorState(e, load)); return; }
    const r = d.reference; const ck = r.check;
    const styleSel = sel('style', [['apa7', 'APA 7'], ['ieee', 'IEEE'], ['mla', 'MLA 9'], ['chicago', 'Chicago'], ['harvard', 'Harvard']], style);
    styleSel.addEventListener('change', (e) => { style = e.target.value; load(); });
    const meta = [['Penulis', authorsText(r.authors)], ['Tahun', r.year || '—'], ['Jenis', TYPE_LABEL[r.type] || r.type], ['Jurnal / buku induk', r.container || '—'],
      ['Volume · Nomor · Halaman', [r.volume && `Vol. ${r.volume}`, r.issue && `No. ${r.issue}`, r.pages && `hlm. ${r.pages}`].filter(Boolean).join(' · ') || '—'], ['Penerbit', r.publisher || '—'],
      ['DOI', r.doi ? doiLink(r.doi) : '—'], ['URL', r.url ? h('a', { href: r.url, target: '_blank', rel: 'noopener noreferrer' }, r.url) : '—'], ['Kunci sitasi', h('code', `@${r.citeKey}`)]];
    // pakai data sumber: hanya field yang berbeda/kosong, dipilih sendiri oleh pengguna
    const sug = ck?.suggestion || {}; const boxes = [];
    const rows = (ck?.checks || []).map((c) => {
      const can = ['differs', 'missing'].includes(c.status) && sug[c.field] != null;
      const box = can ? h('input', { type: 'checkbox', value: c.field, checked: c.status === 'missing', 'aria-label': `Pakai ${FIELD_LABEL[c.field]} dari sumber` }) : null;
      if (box) boxes.push(box);
      return h(`tr.sc-chk-${c.status}`, h('th', FIELD_LABEL[c.field] || c.field), h('td.sc-ud', c.ours == null ? '—' : String(c.ours)), h('td.sc-ud', c.theirs == null ? '—' : String(c.theirs)),
        h('td', h(`span.sc-chk.${c.status}`, CHK_LABEL[c.status] || c.status), c.note ? h('small', ` ${c.note}`) : null), h('td', box));
    });
    const apply = boxes.length ? h('button.btn.sm', { type: 'button', onclick: async (e) => {
      const fields = boxes.filter((b) => b.checked).map((b) => b.value); if (!fields.length) { toast('Pilih field yang ingin disesuaikan.', 'warn'); return; }
      await busy(e.currentTarget, async () => { try { const x = await POST(`${B}/references/${id}/apply-source`, { fields }); toast(`Data disesuaikan: ${x.applied.map((f) => FIELD_LABEL[f] || f).join(', ')}.`, 'ok'); onChange?.(); load(); } catch (er) { apiFail(er); } });
    } }, 'Pakai data sumber untuk field terpilih') : null;
    const reverify = h('button.btn.sm.primary', { type: 'button', onclick: async (e) => { await busy(e.currentTarget, async () => { try { const x = await POST(`${B}/references/${id}/verify`); toast(`${V_LABEL[x.result.status] || x.result.status}: ${x.result.note}`, x.result.status === 'verified' ? 'ok' : 'warn', 9000); onChange?.(); load(); } catch (er) { apiFail(er); } }); } }, 'Verifikasi ulang');
    body.replaceChildren(
      h('div.sc-rd-head', h('h3.sc-ud', r.title), h('div.row.wrap', vBadge(r.verification), srcBadge(r.sourceProvider), r.favorite ? h('span.badge', '★ Favorit') : null)),
      ck?.retracted ? h('div.sc-warn', h('b', '⚠ Karya ini ditarik (retracted).'), ' Jangan dikutip sebagai bukti; AI Writer tidak akan menawarkannya.') : null,
      h('dl.sc-meta', ...meta.flatMap(([k, v]) => [h('dt', k), h(`dd${k === 'Jenis' ? '' : '.sc-ud'}`, v)])),
      h('section.sc-rd-sec', h('h4', 'Status verifikasi'),
        h('p.small', STATUS_HELP[r.verification] || ''), r.verifyNote ? h('p.sc-note', r.verifyNote) : null,
        h('div.sc-rd-facts', h('span', `Dicek terakhir: ${fmtDate(ck?.checkedAt || r.verifiedAt)}`), h('span', `Sumber cek: ${SRC_LABEL[ck?.source || r.verifySource] || ck?.source || r.verifySource || '—'}`),
          ck?.filled?.length ? h('span', `Dilengkapi otomatis (field kosong): ${ck.filled.map((f) => FIELD_LABEL[f] || f).join(', ')}`) : null),
        rows.length ? h('div.sc-tablewrap', h('table.sc-chktable', h('thead', h('tr', h('th', 'Field'), h('th', 'Data Anda'), h('th', 'Data sumber'), h('th', 'Hasil'), h('th', boxes.length ? 'Pakai?' : ''))), h('tbody', rows))) : h('p.small.muted', 'Belum ada hasil cek per-field. Tekan "Verifikasi ulang".'),
        h('div.row.wrap', reverify, apply)),
      h('section.sc-rd-sec', h('h4', 'Asal data'), h('p.small', provenance(r) || '—'), h('p.small.muted', `Ditambahkan ${fmtDate(r.createdAt)}${r.externalId ? ` · ID sumber: ${r.externalId}` : ''}${r.citedBy != null ? ` · dikutip ${num(r.citedBy)}× (menurut sumber)` : ''}`)),
      h('section.sc-rd-sec', h('div.row.between', h('h4', 'Sitasi'), styleSel),
        h('div.sc-citebox', h('span.small.muted', 'Dalam teks'), h('code', d.citation.inText), h('button.btn.ghost.sm', { type: 'button', onclick: () => copyText(d.citation.inText) }, '⧉ Salin')),
        h('div.sc-citebox', h('span.small.muted', 'Daftar pustaka'), h('span.sc-ud', { html: renderMarkdown(d.citation.entry).replace(/^<p>|<\/p>\s*$/g, '') }), h('button.btn.ghost.sm', { type: 'button', onclick: () => copyText(d.citation.entry.replace(/\*/g, '')) }, '⧉ Salin')),
        h('div.sc-citebox', h('span.small.muted', 'Penanda di dokumen'), h('code', `[@${r.citeKey}]`), h('button.btn.ghost.sm', { type: 'button', onclick: () => copyText(`[@${r.citeKey}]`) }, '⧉ Salin'))),
      d.usedIn.length ? h('section.sc-rd-sec', h('h4', `Dikutip di ${d.usedIn.length} dokumen`), h('ul.small', d.usedIn.map((u) => h('li', h('a.sc-ud', { href: `/app/scholar/projects/${u.projectId}`, 'data-link': '', onclick: () => dlg.close() }, `${u.projectTitle} — ${u.title}`), ` (${u.occurrences}×)`)))) : null,
      r.abstract ? h('details.sc-rd-sec', h('summary', 'Abstrak'), h('p.small.sc-ud', r.abstract)) : null,
      h('div.row.wrap.sc-rd-links', d.links.doi ? h('a.btn.sm', { href: d.links.doi, target: '_blank', rel: 'noopener noreferrer' }, '↗ Buka sumber (DOI)') : null,
        !d.links.doi && d.links.url ? h('a.btn.sm', { href: d.links.url, target: '_blank', rel: 'noopener noreferrer' }, '↗ Buka sumber') : null,
        h('a.btn.ghost.sm', { href: d.links.googleScholar, target: '_blank', rel: 'noopener noreferrer' }, '↗ Cari di Google Scholar'),
        h('a.btn.ghost.sm', { href: d.links.garuda, target: '_blank', rel: 'noopener noreferrer' }, '↗ Cari di Garuda'),
        d.links.sinta ? h('a.btn.ghost.sm', { href: d.links.sinta, target: '_blank', rel: 'noopener noreferrer', title: 'Cek peringkat akreditasi jurnal ini di SINTA (dibuka di browser Anda)' }, '↗ Cek jurnal di SINTA') : null));
  }
  load();
  return dlg;
}

/** Hubungkan sitasi dalam teks pratinjau ke detail referensinya (klik → detail). */
function linkCites(root, spans = []) {
  const list = spans.filter((s) => s.text && s.ids?.length).sort((a, b) => b.text.length - a.text.length);
  if (!list.length) return root;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  for (const node of nodes) {
    let text = node.nodeValue; if (!list.some((s) => text.includes(s.text))) continue;
    const frag = document.createDocumentFragment();
    while (text) {
      let best = null; let at = -1;
      for (const s of list) { const i = text.indexOf(s.text); if (i >= 0 && (at < 0 || i < at)) { at = i; best = s; } }
      if (!best) { frag.append(text); break; }
      if (at > 0) frag.append(text.slice(0, at));
      frag.append(h('button.sc-cite', { type: 'button', title: 'Lihat detail referensi', onclick: () => refDetail(best.ids[0]) }, best.text));
      text = text.slice(at + best.text.length);
    }
    node.replaceWith(frag);
  }
  return root;
}
function bibList(entries, ids) {
  return h('ol.sc-biblist', entries.map((b, i) => h('li', ids?.[i] ? h('button.sc-bibitem.sc-ud', { type: 'button', title: 'Lihat detail referensi', onclick: () => refDetail(ids[i]), html: renderMarkdown(b).replace(/^<p>|<\/p>\s*$/g, '') }) : h('span', { html: renderMarkdown(b).replace(/^<p>|<\/p>\s*$/g, '') }))));
}

export async function references(ctx) {
  const m = await meta(); const { projects } = await GET(`${B}/projects`);
  const F = { projectId: ctx.query?.project || '', verification: '', q: '', type: '', source: '', fromYear: '', toYear: '', hasDoi: '', favorite: '', sort: 'updated' };
  let style = 'apa7'; let refs = [];
  const box = h('div.col.sc-rm-list'); const bibBox = h('div'); const summary = h('div.sc-rm-sum');
  const load = async () => {
    box.replaceChildren(skeleton(3, 60));
    try {
      ({ references: refs } = await GET(`${B}/references${qs(F)}`));
      renderSummary();
      box.replaceChildren(...(refs.length ? refs.map(refCard) : [h('div.card', emptyState('🔖', Object.entries(F).some(([k, v]) => v && !['sort', 'projectId'].includes(k)) ? 'Tidak ada referensi yang cocok dengan filter' : 'Belum ada referensi',
        'Cari referensi dari judul skripsi Anda, impor DOI, atau ekstrak daftar pustaka dari DOCX/PDF.', h('button.btn.primary', { type: 'button', onclick: () => searchPanel() }, 'Cari referensi')))]));
      bib();
    } catch (e) { box.replaceChildren(errorState(e, load)); }
  };
  function renderSummary() {
    const n = (s) => refs.filter((r) => r.verification === s).length;
    const chip = (s, label) => h(`button.sc-sumchip.${s}${F.verification === s ? '.on' : ''}`, { type: 'button', title: STATUS_HELP[s], onclick: () => { F.verification = F.verification === s ? '' : s; verSel.value = F.verification; load(); } }, h('b', String(n(s))), label);
    summary.replaceChildren(h('span.small.muted', `${refs.length} referensi`), chip('verified', 'Terverifikasi'), chip('partial', 'Sebagian'), chip('unverified', 'Belum dicek'), chip('not_found', 'Tidak ditemukan'), chip('mismatch', 'Tidak cocok'));
  }
  function refCard(r) {
    const star = h(`button.sc-star${r.favorite ? '.on' : ''}`, { type: 'button', 'aria-label': r.favorite ? 'Hapus dari favorit' : 'Tandai favorit', title: 'Favorit', onclick: async () => {
      try { if (r.favorite) await DEL(`${B}/references/${r.id}/favorite`); else await POST(`${B}/references/${r.id}/favorite`); r.favorite = !r.favorite; star.classList.toggle('on', r.favorite); star.textContent = r.favorite ? '★' : '☆'; } catch (e) { fail(e); }
    } }, r.favorite ? '★' : '☆');
    const vb = h('button.btn.sm', { type: 'button', onclick: async () => { await busy(vb, async () => { try { const x = await POST(`${B}/references/${r.id}/verify`); toast(`${V_LABEL[x.result.status] || x.result.status}: ${x.result.note}`, x.result.status === 'verified' ? 'ok' : 'warn', 9000); load(); } catch (e) { apiFail(e); } }); } }, r.verification === 'unverified' ? 'Verifikasi' : 'Verifikasi ulang');
    const del = async () => {
      if (!(await confirmDialog({ title: 'Hapus referensi?', message: `"${r.title.slice(0, 120)}" dihapus dari pustaka.`, danger: true, confirmLabel: 'Hapus' }))) return;
      try { await DEL(`${B}/references/${r.id}`); toast('Referensi dihapus'); load(); }
      catch (e) { if (e.code === 'reference_in_use' && await confirmDialog({ title: 'Referensi sedang dikutip', message: `${e.message} Sitasi di dokumen akan menjadi "tidak dikenal".`, danger: true, confirmLabel: 'Hapus paksa' })) { await DEL(`${B}/references/${r.id}?force=1`).catch(fail); load(); } else if (e.code !== 'reference_in_use') fail(e); }
    };
    return h(`div.sc-ref.sc-rm-card.v-${r.verification}`,
      h('div.sc-rm-top', h('button.sc-rm-title.sc-ud', { type: 'button', onclick: () => refDetail(r.id, { onChange: load }) }, r.title), star),
      h('span.small.muted', `${authorsText(r.authors)} (${r.year || 't.t.'})${r.container ? ` · ${r.container}` : ''}`),
      h('div.row.wrap.sc-rm-badges', vBadge(r.verification), r.check?.retracted ? h('span.badge.bad', 'Ditarik') : null, h('span.badge.sc-o', TYPE_LABEL[r.type] || r.type), srcBadge(r.sourceProvider), r.doi ? doiLink(r.doi) : h('span.small.muted', 'Tanpa DOI'), h('code', `@${r.citeKey}`)),
      r.verifyNote ? h('span.sc-note', r.verifyNote) : null,
      h('span.small.muted.sc-rm-when', `Asal: ${provenance(r)} · dicek terakhir: ${r.check?.checkedAt || r.verifiedAt ? fmtDate(r.check?.checkedAt || r.verifiedAt) : 'belum pernah'}`),
      h('div.row.wrap', vb, h('button.btn.ghost.sm', { type: 'button', onclick: () => refDetail(r.id, { onChange: load }) }, 'Detail & sitasi'), h('button.btn.ghost.sm', { type: 'button', onclick: () => refModal(r, load) }, 'Edit'), h('button.btn.ghost.sm', { type: 'button', onclick: del }, 'Hapus')));
  }
  async function bib() {
    try {
      const { entries } = await GET(`${B}/references/bibliography${qs({ projectId: F.projectId, style })}`);
      const text = entries.map((e) => e.entry.replace(/\*/g, '')).join('\n');
      bibBox.replaceChildren(h('div.card.col.sc-bib', h('div.sc-bib-h', h('b', `Daftar pustaka (${m.styles[style]})`), styleSel, h('button.btn.ghost.sm', { type: 'button', onclick: () => copyText(text) }, '⧉ Salin semua')),
        entries.length ? h('div.sc-bib-list', entries.map((e) => h('div.sc-bib-row', h('span.sc-ud', { html: renderMarkdown(e.entry).replace(/^<p>|<\/p>\s*$/g, '') }),
          h('div.sc-bib-act', e.verification !== 'verified' ? vBadge(e.verification) : null, h('button.btn.ghost.sm.sc-xs', { type: 'button', title: 'Salin sitasi dalam teks', onclick: () => copyText(e.inText) }, '⧉ ', h('span.sc-ud', e.inText)),
            h('button.btn.ghost.sm.sc-xs', { type: 'button', title: 'Salin entri daftar pustaka', onclick: () => copyText(e.entry.replace(/\*/g, '')) }, '⧉ Entri'))))) : h('p.muted', '—'),
        h('p.sc-note', 'Dibentuk otomatis dari metadata yang tersimpan. Field kosong (volume, nomor, halaman, DOI) tidak pernah ditebak.')));
    } catch (e) { bibBox.replaceChildren(errorState(e, bib)); }
  }
  // ---- filter
  const styleSel = sel('style', Object.entries(m.styles), style); styleSel.addEventListener('change', (e) => { style = e.target.value; bib(); });
  const onF = (k) => (e) => { F[k] = e.target.type === 'checkbox' ? (e.target.checked ? '1' : '') : e.target.value; load(); };
  const projSel = udSel(sel('project', [['', 'Semua proyek'], ...projects.map((p) => [p.id, p.title])], F.projectId)); projSel.addEventListener('change', onF('projectId'));
  const verSel = sel('verification', [['', 'Semua status'], ['verified', 'Terverifikasi'], ['partial', 'Sebagian terverifikasi'], ['unverified', 'Belum diverifikasi'], ['not_found', 'Tidak ditemukan'], ['mismatch', 'Data tidak cocok']], ''); verSel.addEventListener('change', onF('verification'));
  const typeSel = sel('type', [['', 'Semua jenis'], ...Object.entries(TYPE_LABEL)], ''); typeSel.addEventListener('change', onF('type'));
  const srcSel = sel('source', [['', 'Semua asal'], ['openalex', 'OpenAlex'], ['crossref', 'Crossref'], ['semantic_scholar', 'Semantic Scholar'], ['doaj', 'DOAJ'], ['manual', 'Diisi manual'], ['extracted', 'Ekstraksi dokumen'], ['pdf', 'PDF Research Library']], ''); srcSel.addEventListener('change', onF('source'));
  const doiSel = sel('hasDoi', [['', 'DOI: semua'], ['1', 'Ada DOI'], ['0', 'Tanpa DOI']], ''); doiSel.addEventListener('change', onF('hasDoi'));
  const sortSel = sel('sort', [['updated', 'Terbaru diubah'], ['title', 'Judul A–Z'], ['author', 'Penulis A–Z'], ['year_desc', 'Tahun terbaru'], ['year_asc', 'Tahun terlama']], 'updated'); sortSel.addEventListener('change', onF('sort'));
  const yFrom = h('input.input', { type: 'number', name: 'fromYear', placeholder: 'Dari tahun', min: 1000, max: 2100, 'aria-label': 'Dari tahun', onchange: onF('fromYear') });
  const yTo = h('input.input', { type: 'number', name: 'toYear', placeholder: 'Sampai', min: 1000, max: 2100, 'aria-label': 'Sampai tahun', onchange: onF('toYear') });
  const favCb = h('input', { type: 'checkbox', 'aria-label': 'Hanya favorit', onchange: onF('favorite') });
  const search = h('input.input', { type: 'search', placeholder: 'Cari judul, penulis, jurnal, DOI…', 'aria-label': 'Cari di pustaka', oninput: debounce((e) => { F.q = e.target.value.trim(); load(); }, 300) });
  // ---- tindakan
  const importDoi = async () => {
    const doi = await promptDialog({ title: 'Impor dari DOI', label: 'DOI', placeholder: '10.1234/abcd.5678 atau https://doi.org/…' }); if (!doi) return;
    try { const x = await POST(`${B}/references/import-doi`, { doi, projectId: F.projectId || null }); toast(x.duplicate ? x.message : 'Diimpor dari Crossref/OpenAlex dan terverifikasi', x.duplicate ? 'warn' : 'ok'); load(); } catch (e) { apiFail(e); }
  };
  const extractIn = h('input', { type: 'file', accept: '.pdf,.docx,.txt,.md', class: 'hidden', onchange: async (e) => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    const fd = new FormData(); fd.append('file', f);
    let r; try { r = await api('POST', `${B}/references/extract`, fd); } catch (er) { apiFail(er); return; }
    if (!r.found || !r.entries.length) { toast(r.note || 'Tidak ada entri yang terbaca.', 'warn', 7000); return; }
    const boxes = r.entries.map((en) => h('input', { type: 'checkbox', checked: en.confidence !== 'low' && !!en.title, 'aria-label': en.title || 'entri' }));
    const CONF = { high: ['ok', 'yakin'], medium: ['warn', 'cukup'], low: ['bad', 'kurang yakin'] };
    modal({ title: `Daftar pustaka dari ${r.fileName} (${r.entries.length} entri)`, wide: true, body: h('div.col', h('p.sc-note', r.note), h('div.col', { style: 'max-height:55vh;overflow:auto' },
      ...r.entries.map((en, i) => h('label.sc-ref', h('div.row', boxes[i], h('b', en.title || '(judul tidak terbaca)'), h(`span.badge.${CONF[en.confidence][0]}`, CONF[en.confidence][1])),
        h('span.small.muted', `${authorsText(en.authors)} (${en.year || 't.t.'})${en.container ? ` · ${en.container}` : ''}${en.doi ? ` · ${en.doi}` : ''}`), h('span.small', { style: 'font-style:italic' }, en.raw))))),
      actions: [{ label: 'Batal' }, { label: 'Impor terpilih', kind: 'primary', onClick: async (close) => {
        const items = r.entries.filter((en, i) => boxes[i].checked && en.title && en.title.length >= 4);
        if (!items.length) { toast('Pilih minimal satu entri yang judulnya terbaca.', 'warn'); return false; }
        try { const x = await POST(`${B}/references/import-extracted`, { items, projectId: F.projectId || null, fileName: r.fileName }); close(); toast(`${x.imported} referensi diimpor (belum diverifikasi).`); load(); } catch (er) { apiFail(er); return false; }
      } }] });
  } });
  const bulkVerify = async (btn) => {
    const { references: list } = await GET(`${B}/references${qs({ projectId: F.projectId, verification: 'unverified' })}`);
    if (!list.length) { toast('Tidak ada referensi yang belum diverifikasi.'); return; }
    const ids = list.slice(0, 20).map((r) => r.id);
    if (!(await confirmDialog({ title: 'Verifikasi sekaligus', message: `Memeriksa ${ids.length} referensi ke Crossref/OpenAlex (memakai ${ids.length} kuota cek referensi).${list.length > 20 ? ' Maksimal 20 per kali.' : ''}`, confirmLabel: 'Verifikasi' }))) return;
    await busy(btn, async () => { try { const x = await POST(`${B}/references/verify-bulk`, { ids }); const c = (st) => x.results.filter((y) => y.status === st).length;
      toast(`Terverifikasi ${c('verified')}, sebagian ${c('partial')}, tidak ditemukan ${c('not_found')}, tidak cocok ${c('mismatch')}, gagal ${c('error')}.`, c('verified') === x.results.length ? 'ok' : 'warn', 10000); load(); } catch (e) { apiFail(e); } });
  };
  const showDuplicates = async () => {
    const body = h('div.col', skeleton(2, 40));
    const dlg = modal({ title: 'Referensi ganda', wide: true, body, actions: [{ label: 'Tutup' }] });
    const fill = async () => {
      try {
        const { groups } = await GET(`${B}/references/duplicates${qs({ projectId: F.projectId })}`);
        body.replaceChildren(...(groups.length ? [h('p.sc-note', 'Dikelompokkan bila DOI sama, atau judul sangat mirip dengan tahun ±1. Tidak ada yang dihapus otomatis — pilih sendiri yang ingin dibuang.'),
          ...groups.map((g, i) => h('div.card.col.sc-dupgrp', h('b', `Kelompok ${i + 1} (${g.length} referensi)`), ...g.map((r) => h('div.sc-duprow', h('div.col', h('span.sc-ud', r.title), h('span.small.muted', `@${r.citeKey} · ${r.year || 't.t.'} · ${V_LABEL[r.verification] || r.verification}${r.doi ? ` · ${r.doi}` : ''}`)),
            h('div.row', h('button.btn.ghost.sm', { type: 'button', onclick: () => refDetail(r.id, { onChange: load }) }, 'Detail'), h('button.btn.ghost.sm', { type: 'button', onclick: async () => {
              try { await DEL(`${B}/references/${r.id}`); toast('Dihapus'); fill(); load(); } catch (e) { if (e.code === 'reference_in_use') toast(`${e.message}`, 'warn', 8000); else fail(e); }
            } }, 'Hapus'))))))] : [h('div.card', emptyState('✓', 'Tidak ada referensi ganda', 'Setiap karya hanya tersimpan sekali di lingkup ini.'))]));
      } catch (e) { body.replaceChildren(errorState(e, fill)); }
    };
    fill(); return dlg;
  };
  const exportAs = async (format) => {
    try {
      const res = await api('GET', `${B}/references/bibliography/export${qs({ format, projectId: F.projectId, style })}`, undefined, { raw: true });
      const name = decodeURIComponent((/filename\*=UTF-8''([^;]+)/.exec(res.headers.get('content-disposition') || '') || [])[1] || `daftar-pustaka.${format}`);
      download(name, await res.blob());
      const n = Number(res.headers.get('x-unverified-references') || 0);
      toast(n ? `Diunduh. ${n} referensi belum terverifikasi — lihat catatan di akhir berkas.` : 'Daftar pustaka diunduh.', n ? 'warn' : 'ok');
    } catch (e) { apiFail(e); }
  };
  const menu = (label, items) => h('details.sc-menu', h('summary.btn', label), h('div.sc-menu-b', items.map(([t, fn]) => h('button', { type: 'button', onclick: (e) => { e.currentTarget.closest('details').open = false; fn(e); } }, t))));
  // ---- panel pencarian referensi (pintar dari judul / kata kunci) — ditampilkan di halaman
  function searchPanel(prefill = '') {
    const project = projects.find((p) => p.id === F.projectId);
    let smart = true;
    const qi = h('input.input', { value: prefill || project?.title || '', placeholder: 'Tempel judul skripsi Anda, mis. Pengaruh kualitas pelayanan terhadap kepuasan pelanggan', 'aria-label': 'Judul atau kata kunci', autofocus: true });
    const modeBtns = { smart: h('button.on', { type: 'button', onclick: () => setMode(true) }, '✦ Dari judul skripsi'), kw: h('button', { type: 'button', onclick: () => setMode(false) }, 'Kata kunci') };
    const setMode = (s) => { smart = s; modeBtns.smart.classList.toggle('on', s); modeBtns.kw.classList.toggle('on', !s); qi.placeholder = s ? 'Tempel judul skripsi Anda, mis. Pengaruh kualitas pelayanan terhadap kepuasan pelanggan' : 'Kata kunci, mis. digital literacy university students'; };
    const yf = h('input.input', { type: 'number', placeholder: 'Dari tahun', min: 1800, max: 2100, 'aria-label': 'Dari tahun' }); const yt = h('input.input', { type: 'number', placeholder: 'Sampai', min: 1800, max: 2100, 'aria-label': 'Sampai tahun' });
    const srcBoxes = ['openalex', 'crossref', 'semantic_scholar', 'doaj'].map((v) => h('input', { type: 'checkbox', value: v, checked: true, 'aria-label': SRC_LABEL[v] }));
    const sortS = sel('sort', [['quality', 'Paling relevan & berkualitas'], ['recent', 'Terbaru'], ['cited', 'Paling banyak dikutip']], 'quality');
    const prOnly = h('input', { type: 'checkbox', 'aria-label': 'Hanya jurnal & prosiding peer-reviewed' });
    const out = h('div.col.sc-rs-out');
    let last = null; const RF = { type: '', author: '', source: '', doi: '' };
    const btn = h('button.btn.primary', { type: 'button', onclick: () => go() }, scIcon('search', 'sc-btn-ic'), 'Cari');
    qi.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); go(); } });
    async function go() {
      const q = qi.value.trim(); if (q.length < 3) { toast('Tulis judul atau kata kunci (min. 3 huruf).', 'warn'); return; }
      const sources = srcBoxes.filter((c) => c.checked).map((c) => c.value); if (!sources.length) { toast('Pilih minimal satu sumber.', 'warn'); return; }
      const steps = sources.map((s) => h('li', h('span.sc-spin', { 'aria-hidden': 'true' }), `Mencari di ${SRC_LABEL[s]}…`));
      out.replaceChildren(h('div.sc-rs-progress', { role: 'status' }, h('b', smart ? 'Memahami judul & mencari beberapa variasi kata kunci…' : 'Mencari…'), h('ul', steps), h('span.small.muted', 'Biasanya 2–8 detik.')));
      await busy(btn, async () => {
        try {
          last = await POST(`${B}/references/search`, { query: q, smart, limit: 12, fromYear: yf.value ? Number(yf.value) : undefined, toYear: yt.value ? Number(yt.value) : undefined, sources, sort: sortS.value, peerReviewedOnly: prOnly.checked, projectId: F.projectId || null });
          render();
        } catch (e) {
          out.replaceChildren(h('div.card.sc-rs-err', emptyState('⚠', e.code === 'lookup_unavailable' ? 'Layanan referensi sedang gangguan' : e.code === 'rate_limited' ? 'Terlalu banyak pencarian' : 'Pencarian gagal', e.message,
            h('div.row.wrap', h('button.btn', { type: 'button', onclick: () => go() }, 'Coba lagi'), h('a.btn.ghost', { href: `https://scholar.google.com/scholar?q=${encodeURIComponent(q)}`, target: '_blank', rel: 'noopener noreferrer' }, '↗ Buka Google Scholar')))));
          if (e.details?.upgrade) apiFail(e);
        }
      });
    }
    function render() {
      const r = last; const a = r.analysis;
      const fl = r.filtered || {}; const dropped = [[fl.retracted, 'ditarik (retracted)'], [fl.paratext, 'editorial/bukan artikel'], [fl.incomplete, 'data tidak lengkap'], [fl.notPeerReviewed, 'bukan peer-reviewed']].filter(([n]) => n > 0);
      const pass = (it) => (!RF.type || it.type === RF.type) && (!RF.source || (it.sources || [it.source]).includes(RF.source)) && (!RF.doi || (RF.doi === '1' ? !!it.doi : !it.doi))
        && (!RF.author || authorsText(it.authors).toLowerCase().includes(RF.author.toLowerCase()));
      const shown = r.results.filter(pass);
      const typeF = sel('rtype', [['', 'Semua jenis'], ...Object.entries(TYPE_LABEL)], RF.type); typeF.addEventListener('change', (e) => { RF.type = e.target.value; render(); });
      const srcF = sel('rsource', [['', 'Semua database'], ['openalex', 'OpenAlex'], ['crossref', 'Crossref'], ['semantic_scholar', 'Semantic Scholar'], ['doaj', 'DOAJ (jurnal OA)']], RF.source); srcF.addEventListener('change', (e) => { RF.source = e.target.value; render(); });
      const doiF = sel('rdoi', [['', 'DOI: semua'], ['1', 'Ada DOI'], ['0', 'Tanpa DOI']], RF.doi); doiF.addEventListener('change', (e) => { RF.doi = e.target.value; render(); });
      const auF = h('input.input', { type: 'search', placeholder: 'Nama penulis', value: RF.author, 'aria-label': 'Saring nama penulis', oninput: debounce((e) => { RF.author = e.target.value.trim(); render(); }, 250) });
      out.replaceChildren(
        a ? h('div.sc-anl', h('b', 'HoWhy memahami judul Anda sebagai:'), h('dl', ...(a.variables.length ? [h('dt', 'Variabel/topik'), h('dd.sc-ud', a.variables.join(' · '))] : []), ...(a.object ? [h('dt', 'Objek'), h('dd.sc-ud', a.object)] : []),
          ...(a.methods.length ? [h('dt', 'Metode'), h('dd.sc-ud', a.methods.join(', '))] : [])), h('div.row.wrap', h('span.small.muted', 'Kata kunci yang dicari:'), ...(r.queries || []).map((x) => h(`span.badge.sc-ud${x.ok ? '' : '.warn'}`, `${x.query} (${x.ok ? x.count : '×'})`)))) : null,
        h('div.row.wrap.sc-srcst', ...r.sources.map((x) => h(`span.badge${x.ok ? '.ok' : '.warn'}`, { title: x.error || '' }, `${SRC_LABEL[x.source]}: ${x.ok ? `${x.count} hasil` : /429|dijeda/.test(x.error || '') ? 'sedang dibatasi' : 'gagal'}`))),
        r.sources.some((x) => !x.ok) ? h('p.sc-note', `⚠ ${r.sources.filter((x) => !x.ok).map((x) => `${SRC_LABEL[x.source]}: ${x.error}`).join(' · ')}`) : null,
        h('p.sc-note', r.note), dropped.length ? h('p.sc-note', `🛡 Disaring: ${dropped.map(([n, l]) => `${n} ${l}`).join(', ')}.`) : null,
        h('div.sc-rs-filters', typeF, srcF, doiF, auF, h('span.small.muted', `${shown.length} dari ${r.results.length} hasil`)),
        ...(shown.length ? shown.map(resultCard) : [h('div.card', emptyState('🔍', r.results.length ? 'Tidak ada hasil yang cocok dengan filter' : 'Tidak ada hasil', r.results.length ? 'Longgarkan filter di atas.' : 'Coba kata kunci yang lebih umum, bahasa Inggris, atau mode lain.'))]),
        h('div.sc-gs', h('a', { href: r.googleScholar.url, target: '_blank', rel: 'noopener noreferrer' }, '↗ Cari juga di Google Scholar (tab baru)'), r.garuda ? h('a', { href: r.garuda.url, target: '_blank', rel: 'noopener noreferrer', style: 'margin-left:14px' }, '↗ Garuda (jurnal Indonesia)') : null, h('span.small.muted', ' — hasil Google Scholar tidak diambil HoWhy dan tidak dianggap terverifikasi. Impor lewat DOI bila menemukan yang cocok.')));
    }
    function resultCard(it) {
      const save = async (btnEl, verify) => {
        await busy(btnEl, async () => {
          try {
            const x = await POST(`${B}/references/save-search`, { item: it, projectId: F.projectId || null, verify });
            it.inLibrary = { id: x.reference.id, citeKey: x.reference.citeKey, verification: x.reference.verification };
            if (x.duplicate) toast(x.message, 'warn'); else if (x.verify) toast(`${V_LABEL[x.verify.status] || 'Gagal dicek'}: ${x.verify.note}`, x.verify.status === 'verified' ? 'ok' : 'warn', 9000); else toast('Disimpan (belum diverifikasi).');
            render(); load();
          } catch (er) { apiFail(er); }
        });
      };
      const saveBtn = h('button.btn.sm', { type: 'button', onclick: (e) => save(e.currentTarget, false) }, '+ Simpan');
      const saveV = h('button.btn.sm.primary', { type: 'button', onclick: (e) => save(e.currentTarget, true) }, 'Simpan & verifikasi');
      return h('div.sc-ref.sc-rs-card',
        h('div.sc-q-row', h('b', it.title), it.quality ? h(`span.sc-q.${it.quality.tier}`, { title: `Skor ${it.quality.score}/100 dari sinyal sumber (bukan peringkat jurnal)` }, `${Q_LABEL[it.quality.tier]} · ${it.quality.score}`) : null),
        h('span.small.muted', `${authorsText(it.authors)} (${it.year || 't.t.'})${it.container ? ` · ${it.container}` : ''}`),
        it.quality?.reasons?.length ? h('span.sc-q-why', it.quality.reasons.join(' · ')) : null,
        h('div.row.wrap', h('span.badge.sc-o', TYPE_LABEL[it.type] || it.type), ...(it.sources || [it.source]).map((x) => h('span.badge.sc-o', SRC_LABEL[x] || x)), it.doi ? doiLink(it.doi) : h('span.small.muted', 'Tanpa DOI'),
          it.matchedQueries?.length > 1 ? h('span.small.muted', `cocok dengan ${it.matchedQueries.length} variasi kata kunci`) : null),
        it.abstract ? h('details', h('summary.small', 'Abstrak'), h('p.small.sc-ud', it.abstract)) : null,
        it.inLibrary ? h('div.row.wrap', h('span.badge.ok', `✓ Sudah di pustaka (@${it.inLibrary.citeKey})`), vBadge(it.inLibrary.verification), h('button.btn.ghost.sm', { type: 'button', onclick: () => refDetail(it.inLibrary.id, { onChange: load }) }, 'Detail'))
          : h('div.row.wrap', saveV, saveBtn, h('span.small.muted', 'Hasil pencarian belum terverifikasi sampai dicek.')));
    }
    const panel = h('section.card.col.sc-rs',
      h('div.row.between.wrap', h('h3', 'Cari referensi ilmiah'), h('button.btn.ghost.sm', { type: 'button', 'aria-label': 'Tutup pencarian', onclick: () => panelBox.replaceChildren() }, '✕ Tutup')),
      h('div.sc-seg', { role: 'group', 'aria-label': 'Mode pencarian' }, modeBtns.smart, modeBtns.kw),
      h('div.sc-rs-bar', qi, btn),
      h('details.sc-rs-adv', h('summary.small', 'Pengaturan pencarian'), h('div.sc-rs-opts', h('div.row', yf, yt), sortS,
        h('div.row.wrap.small', 'Sumber:', ...srcBoxes.map((c) => h('label.row', c, SRC_LABEL[c.value]))), h('label.row.small', prOnly, 'Hanya jurnal & prosiding peer-reviewed'))),
      h('p.small.muted', `OpenAlex, Crossref, Semantic Scholar & DOAJ. 1 pencarian = 1 kuota cek referensi.${project ? ` Hasil disimpan ke proyek "${project.title}".` : ''}`), out);
    panelBox.replaceChildren(panel); qi.focus();
    if (prefill) go();
  }
  const panelBox = h('div');
  load();
  if (ctx.query?.search) searchPanel(String(ctx.query.search)); else if (ctx.query?.open === 'search') searchPanel();
  return h('div.page.sc-page',
    h('div.page-h.sc-ph', scIcon('bookmark', 'sc-ph-ic'), h('div', backLink('/app/scholar', 'Scholar'), h('h2', 'Reference Manager'), h('p', 'Cari literatur nyata, cek ke Crossref/OpenAlex, lalu kutip. Status & asal setiap referensi selalu terlihat.')),
      h('div.row.wrap.sc-rm-actions', h('button.btn.primary', { type: 'button', onclick: () => searchPanel() }, scIcon('search', 'sc-btn-ic'), 'Cari referensi'),
        menu('+ Tambah ▾', [['Isi manual', () => refModal(null, load, F.projectId)], ['Impor dari DOI', importDoi], ['Ekstrak dari DOCX/PDF', () => extractIn.click()]]), extractIn,
        h('button.btn', { type: 'button', onclick: (e) => bulkVerify(e.currentTarget) }, '✓ Verifikasi yang belum'),
        h('button.btn', { type: 'button', onclick: showDuplicates }, 'Cek duplikat'),
        menu('Ekspor ▾', [['Word (.docx)', () => exportAs('docx')], ['Markdown (.md)', () => exportAs('md')], ['Teks (.txt)', () => exportAs('txt')], ['BibTeX (.bib)', () => exportAs('bib')], ['RIS (.ris) — Mendeley/Zotero', () => exportAs('ris')]]))),
    panelBox,
    h('div.sc-filters.sc-rm-filters', search, projSel, verSel, h('details.sc-rm-more', h('summary.btn.sm', 'Filter lainnya'), h('div.sc-rm-morebox', typeSel, srcSel, doiSel, h('div.row', yFrom, yTo), sortSel, h('label.row.small', favCb, '★ Hanya favorit')))),
    summary, h('div.sc-two', box, bibBox));
}
function refModal(r, done, projectId = '') {
  const a = (r?.authors || []).map((x) => x.literal || `${x.family}${x.given ? `, ${x.given}` : ''}`).join('; ');
  const f = h('form.col', { novalidate: true },
    field('Judul *', h('input.input', { name: 'title', value: r?.title || '', maxlength: 1000, autofocus: true })),
    field('Penulis', h('input.input', { name: 'authors', value: a, placeholder: 'Santoso, Budi; Lestari, Ani' }), { hint: 'Format: Nama Keluarga, Nama Depan — pisahkan dengan titik koma.' }),
    h('div.sc-opts', field('Tahun', h('input.input', { name: 'year', type: 'number', value: r?.year || '', min: 1000, max: 2100 })), field('Jenis', sel('type', Object.entries(TYPE_LABEL), r?.type || 'article'))),
    field('Jurnal / buku induk', h('input.input', { name: 'container', value: r?.container || '', maxlength: 500 })),
    h('div.sc-opts', field('Volume', h('input.input', { name: 'volume', value: r?.volume || '', maxlength: 40 })), field('Nomor', h('input.input', { name: 'issue', value: r?.issue || '', maxlength: 40 })), field('Halaman', h('input.input', { name: 'pages', value: r?.pages || '', maxlength: 40 })), field('Penerbit', h('input.input', { name: 'publisher', value: r?.publisher || '', maxlength: 300 }))),
    field('DOI', h('input.input', { name: 'doi', value: r?.doi || '', maxlength: 255 })), field('URL', h('input.input', { name: 'url', type: 'url', value: r?.url || '', maxlength: 1000 })),
    r ? h('p.sc-note', 'Mengubah judul, penulis, tahun, DOI, atau jurnal mengembalikan status ke "belum diverifikasi".') : h('p.sc-note', 'Isi hanya data yang Anda yakini. Field kosong tidak akan ditebak; tekan Verifikasi setelah disimpan untuk melengkapinya dari Crossref/OpenAlex.'));
  modal({ title: r ? 'Edit referensi' : 'Referensi baru', wide: true, body: f, actions: [{ label: 'Batal' }, { label: 'Simpan', kind: 'primary', onClick: async (close) => {
    const v = Object.fromEntries(new FormData(f)); const body = {};
    for (const [k, val] of Object.entries(v)) { if (k === 'year') body.year = val ? Number(val) : null; else if (val !== '' || r) body[k] = val === '' ? null : val; }
    if (!r && projectId) body.projectId = projectId;
    if (!body.title) { toast('Judul wajib diisi', 'warn'); return false; }
    if (r) { for (const k of Object.keys(body)) { const old = k === 'authors' ? a : r[k] ?? null; if (String(old ?? '') === String(body[k] ?? '')) delete body[k]; } }
    try { if (r) { if (Object.keys(body).length) await PATCH(`${B}/references/${r.id}`, body); } else await POST(`${B}/references`, body); close(true); toast('Referensi disimpan'); done(); }
    catch (e) {
      if (e.code === 'duplicate_reference' && await confirmDialog({ title: 'Referensi sudah ada', message: `${e.message} Tetap simpan sebagai entri terpisah?`, confirmLabel: 'Tetap simpan' })) {
        try { await POST(`${B}/references`, { ...body, allowDuplicate: true }); close(true); toast('Referensi disimpan'); done(); } catch (er) { apiFail(er); }
        return false;
      }
      if (e.code !== 'duplicate_reference') apiFail(e); return false;
    }
  } }] });
}

// ================================================================ Academic Chat
export async function chat(ctx) {
  const m = await meta(); const { chats } = await GET(`${B}/chats`);
  const qp = (k) => ctx.query?.[k] || null;
  if (!ctx.params.id && qp('project')) { try { const { chat: c } = await POST(`${B}/chats`, { projectId: qp('project') }); navigate(`/app/scholar/chat/${c.id}`, { replace: true }); return h('div'); } catch (e) { apiFail(e); } }
  const side = h('div.col', { style: 'gap:4px' }, h('button.btn.primary.sm', { onclick: async () => { try { const { chat: c } = await POST(`${B}/chats`, {}); navigate(`/app/scholar/chat/${c.id}`); } catch (e) { apiFail(e); } } }, '+ Chat baru'),
    ...chats.map((c) => h(`a.sc-doc${c.id === ctx.params.id ? '.on' : ''}`, { href: `/app/scholar/chat/${c.id}`, 'data-link': '' }, h('span', { style: 'overflow:hidden;text-overflow:ellipsis;white-space:nowrap' }, c.title))));
  if (!ctx.params.id) return h('div.page.sc-page', h('div.page-h.sc-ph', scIcon('chat', 'sc-ph-ic'), h('div', backLink('/app/scholar', 'Scholar'), h('h2', 'Chat Akademik'), h('p', 'Tanya isi PDF atau proyek Anda. Fakta dari sumber dipisahkan dari interpretasi AI.'))),
    h('div.sc-chat', h('div.card', side), h('div.card', emptyState('💬', 'Pilih atau mulai chat', 'Chat dari halaman PDF memakai isi PDF itu sebagai sumber; chat dari proyek memakai semua PDF proyek.'))));
  const { chat: c, messages } = await GET(`${B}/chats/${ctx.params.id}`);
  const msgs = h('div.sc-msgs', { 'aria-live': 'polite' });
  const bubble = (role, text, sources = [], meta2 = {}) => h(`div.sc-msg.${role}`, role === 'assistant' ? mdBox(text) : h('div', { style: 'white-space:pre-wrap' }, text),
    sources.length ? h('div.sc-src', h('b', 'Sumber'), ...sources.map((s) => h('div', `[${s.n}] ${s.paperTitle}, hlm. ${s.page}`))) : null,
    meta2.citationsOk === false && meta2.citations?.missing?.length ? h('div.sc-warn', { style: 'margin-top:8px' }, `Nomor sitasi tanpa sumber: ${meta2.citations.missing.join(', ')} — abaikan klaim itu.`) : null);
  messages.forEach((x) => msgs.append(bubble(x.role, x.content, x.sources, x.meta)));
  const ta = h('textarea.input', { placeholder: c.paperId ? 'Tanyakan isi PDF ini…' : 'Tanyakan sesuatu…', maxlength: 8000, 'aria-label': 'Pesan' });
  let ac = null; onLeave(() => ac?.abort());
  const send = async (btn) => {
    const text = ta.value.trim(); if (!text || ac) return; ta.value = '';
    msgs.append(bubble('user', text)); const live = h('div.md.prose', '…'); const wrapEl = h('div.sc-msg.assistant', live); msgs.append(wrapEl); msgs.scrollTop = msgs.scrollHeight;
    let acc = ''; ac = new AbortController();
    try {
      await busy(btn, async () => {
        const d = await runAI(`/chats/${c.id}/messages`, { content: text }, { signal: ac.signal, onDelta: (t) => { acc += t; live.innerHTML = renderMarkdown(acc); msgs.scrollTop = msgs.scrollHeight; } });
        wrapEl.replaceWith(bubble('assistant', d.text, d.sources, { citationsOk: d.citationsOk, citations: { missing: d.invalidCitations } }));
      });
    } catch (e) { wrapEl.replaceWith(h('div.sc-msg.assistant', h('span.sc-status.bad', e.message))); if (e.code) apiFail(e); ta.value = text; }
    finally { ac = null; msgs.scrollTop = msgs.scrollHeight; }
  };
  const btn = h('button.btn.primary', { onclick: () => send(btn) }, 'Kirim');
  ta.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(btn); } });
  setTimeout(() => { msgs.scrollTop = msgs.scrollHeight; }, 0);
  return h('div.page.sc-page', h('div.page-h.sc-ph', scIcon('chat', 'sc-ph-ic'), h('div', backLink('/app/scholar/chat', 'Chat Akademik'), h('h2.sc-ud', c.title), h('p', c.paperId ? 'Sumber: isi PDF ini (per halaman).' : c.projectId ? 'Sumber: PDF dalam proyek.' : 'Tanpa sumber PDF — jawaban adalah pengetahuan umum AI, bukan rujukan.')),
    h('button.btn.ghost.sm', { onclick: async () => { if (await confirmDialog({ title: 'Hapus chat?', message: 'Riwayat chat ini terhapus.', danger: true, confirmLabel: 'Hapus' })) { await DEL(`${B}/chats/${c.id}`).catch(fail); navigate('/app/scholar/chat'); } } }, 'Hapus')),
  h('div.sc-chat', h('div.card', side), h('div.card.col', msgs, h('div.sc-compose', ta, btn), h('p.sc-note', `Aksi AI tersisa: ${m.quotas.scholar_ai.remaining ?? '∞'}`))));
}

// ================================================================ Fast Track Skripsi
export async function fastTrack(ctx) {
  await meta();
  const { projects } = await GET(`${B}/projects`);
  let p = projects.find((x) => x.id === (ctx.query?.project)) || projects.find((x) => x.track === 'fast_skripsi') || null;
  const body = h('div'); const steps = h('div.sc-steps', { role: 'tablist' });
  const STAGES = ['Judul', 'Outline', 'Referensi', 'Draf bab', 'Review & ekspor'];
  let stage = p ? p.stage : 1;
  const setStage = async (s) => { stage = s; if (p && s > p.stage) { try { p = (await PATCH(`${B}/projects/${p.id}`, { stage: s })).project; } catch (e) { fail(e); } } render(); };
  function render() {
    steps.replaceChildren(...STAGES.map((l, i) => h(`button${stage === i + 1 ? '.on' : ''}${p && p.stage > i + 1 ? '.done' : ''}`, { type: 'button', role: 'tab', disabled: !p && i > 0, onclick: () => setStage(i + 1) }, h('b', `TAHAP ${i + 1}`), l)));
    body.replaceChildren(h('div.card', [stage1, stage2, stage3, stage4, stage5][stage - 1]()));
  }
  const miniWriter = (slug, fieldsFn, onDone, label) => {
    const out = h('textarea.sc-editor', { style: 'min-height:260px' }); const st = h('span.sc-status'); const wh = h('div');
    const go = h('button.btn.primary', { onclick: async () => { await busy(go, async () => { out.value = ''; try {
      const d = await runAI('/writer/run', { toolSlug: slug, projectId: p?.id || null, fields: fieldsFn(), length: 'medium' }, { onStart: (s) => { st.textContent = `Menulis dengan ${s.model.name}…`; }, onDelta: (t) => { out.value += t; } });
      out.value = d.text; st.className = 'sc-status ok'; st.textContent = 'Selesai'; wh.replaceChildren(warningsBox(d));
    } catch (e) { st.className = 'sc-status bad'; st.textContent = e.message; apiFail(e); } }); } }, label);
    return { out, el: h('div.col', go, out, st, wh, onDone ? h('button.btn', { onclick: () => onDone(out.value) }, 'Lanjut dengan hasil ini →') : null) };
  }
  function stage1() {
    const topic = h('input.input', { placeholder: 'Topik / minat penelitian', maxlength: 300, value: p?.title && p.title !== 'Skripsi (Fast Track)' ? p.title : '' });
    const method = sel('method', [['', '— metode —'], ...['Kuantitatif', 'Kualitatif', 'Campuran (mixed methods)', 'R&D', 'Studi literatur', 'Eksperimen', 'Studi kasus'].map((x) => [x, x])], '');
    const titleIn = h('input.input', { placeholder: 'Judul skripsi yang dipilih', maxlength: 300, value: p?.title || '' });
    const w = miniWriter('skripsi-judul', () => ({ topic: topic.value, method: method.value, count: 5 }), null, '✦ Usulkan judul');
    const save = h('button.btn.primary', { onclick: async () => {
      const t = titleIn.value.trim(); if (!t) { toast('Isi judul yang dipilih.', 'warn'); return; }
      await busy(save, async () => { try { p = p ? (await PATCH(`${B}/projects/${p.id}`, { title: t })).project : (await POST(`${B}/projects`, { title: t, docType: 'skripsi', track: 'fast_skripsi' })).project; await setStage(2); } catch (e) { apiFail(e); } });
    } }, 'Simpan judul & lanjut →');
    return h('div.col', h('h3', 'Tahap 1 — Tentukan judul'), h('div.sc-opts', field('Topik', topic), field('Metode', method)), w.el, field('Judul terpilih', titleIn), save);
  }
  function stage2() {
    const w = miniWriter('skripsi-outline', () => ({ title: p.title }), async (text) => {
      try { const r = await POST(`${B}/projects/${p.id}/outline/from-text`, { text, createDocuments: false }); toast(`Outline tersimpan (${r.outline.items.length} bab).`); await setStage(3); } catch (e) { apiFail(e); }
    }, '✦ Susun outline Bab 1-5');
    return h('div.col', h('h3', 'Tahap 2 — Outline'), h('p.muted', `Judul: ${p.title}`), w.el);
  }
  function stage3() {
    const list = h('div.col'); const res = h('div.col'); const qi = h('input.input', { placeholder: 'Kata kunci literatur', value: p.title.split(' ').slice(0, 5).join(' ') });
    const load = async () => { const { references: r } = await GET(`${B}/references?projectId=${p.id}`); list.replaceChildren(h('b', `Referensi proyek (${r.length})`), ...r.map((x) => h('div.sc-ref', h('b', x.title), h('div.row', h('code', `@${x.citeKey}`), vBadge(x.verification), h('button.btn.ghost.sm', { onclick: async (e) => { await busy(e.currentTarget, async () => { try { await POST(`${B}/references/${x.id}/verify`); load(); } catch (er) { apiFail(er); } }); } }, 'Verifikasi'))))); };
    const go = h('button.btn.primary', { onclick: async () => { await busy(go, async () => { try { const r = await POST(`${B}/references/search`, { query: qi.value, limit: 8, projectId: p.id });
      res.replaceChildren(...r.results.map((it) => h('div.sc-ref', h('b', it.title), h('span.small.muted', `${authorsText(it.authors)} (${it.year || 't.t.'})`), h('button.btn.sm', { style: 'align-self:flex-start', onclick: async (e) => { try { await POST(`${B}/references/save-search`, { item: it, projectId: p.id }); e.target.textContent = '✓'; e.target.disabled = true; load(); } catch (er) { apiFail(er); } } }, '+ Pakai')))); } catch (e) { apiFail(e); } }); } }, 'Cari');
    load();
    return h('div.col', h('h3', 'Tahap 3 — Kumpulkan referensi nyata'), h('p.muted', 'Referensi dari OpenAlex disimpan sebagai "belum diverifikasi" — tekan Verifikasi untuk mengecek ke CrossRef/OpenAlex. Anda juga bisa unggah PDF di Research Library.'),
      h('div.row', qi, go), res, list, h('button.btn', { onclick: () => setStage(4) }, 'Lanjut ke draf →'));
  }
  function stage4() {
    const host = h('div.col');
    (async () => {
      const { documents } = await GET(`${B}/projects/${p.id}`);
      const docSel = udSel(sel('doc', documents.map((d) => [d.id, d.title]), documents[0]?.id));
      const chap = () => (documents.find((d) => d.id === docSel.value)?.title || 'Bab 1 Pendahuluan');
      const CH = ['Bab 1 Pendahuluan', 'Bab 2 Tinjauan Pustaka', 'Bab 3 Metodologi', 'Bab 4 Hasil dan Pembahasan', 'Bab 5 Kesimpulan dan Saran'];
      const w = miniWriter('skripsi-bab', () => ({ title: p.title, chapter: CH.find((c) => c.slice(0, 5) === chap().slice(0, 5)) || CH[0] }), async (text) => {
        try { const { document: d } = await GET(`${B}/documents/${docSel.value}`); await PUT(`${B}/documents/${d.id}`, { content: `${d.content.replace(/\s+$/, '')}\n\n${text}\n`, baseVersion: d.version, reason: 'ai' }); toast(h('span', 'Draf disimpan ke bab. ', h('a', { href: `/app/scholar/projects/${p.id}?doc=${d.id}`, 'data-link': '' }, 'Edit →'))); } catch (e) { apiFail(e); }
      }, '✦ Tulis draf bab ini');
      host.replaceChildren(field('Bab', docSel), w.el, h('button.btn', { onclick: () => setStage(5) }, 'Lanjut ke review →'));
    })().catch((e) => host.replaceChildren(errorState(e)));
    return h('div.col', h('h3', 'Tahap 4 — Draf per bab'), h('p.muted', 'AI hanya mengutip referensi proyek. Bab 4 tidak akan berisi data karangan — isi data Anda sendiri.'), host);
  }
  function stage5() {
    const host = h('div.col', skeleton(2));
    (async () => {
      const { references: r } = await GET(`${B}/references?projectId=${p.id}`); const bad = r.filter((x) => x.verification !== 'verified');
      host.replaceChildren(bad.length ? h('div.sc-warn', h('b', `${bad.length} referensi belum terverifikasi`), h('ul', bad.map((x) => h('li', `${x.title} — ${V_LABEL[x.verification]}`)))) : h('div.alert', '✓ Semua referensi proyek terverifikasi.'),
        h('div.row.wrap', h('a.btn.primary', { href: `/app/scholar/projects/${p.id}`, 'data-link': '' }, 'Buka workspace untuk edit & ekspor'), h('a.btn', { href: `/app/scholar/references?project=${p.id}`, 'data-link': '' }, 'Periksa referensi')));
    })().catch((e) => host.replaceChildren(errorState(e)));
    return h('div.col', h('h3', 'Tahap 5 — Review & ekspor'), host);
  }
  render();
  return h('div.page.sc-page', h('div.page-h.sc-ph', scIcon('rocket', 'sc-ph-ic'), h('div', backLink('/app/scholar', 'Scholar'), h('h2', 'Fast Track Skripsi'), h('p', p ? `Proyek: ${p.title}` : 'Lima tahap dalam satu proyek: judul → outline → referensi → draf → ekspor.'))), steps, body);
}

// ================================================================ Admin: katalog alat
export async function adminTools() {
  const box = h('div'); const statsBox = h('div.mb');
  async function load() {
    try {
      const [{ tools, categories, capabilities }, st] = await Promise.all([GET(`${B}/admin/tools`), GET(`${B}/admin/stats`)]);
      statsBox.replaceChildren(h('div.grid.g4', ...Object.entries({ Proyek: st.counts.projects, Dokumen: st.counts.documents, Referensi: st.counts.refs, PDF: st.counts.papers }).map(([k, v]) => h('div.card.stat', h('div.l', k), h('div.v', num(v))))),
        st.runs.length ? h('div.tbl-wrap.mt', h('table.tbl', h('thead', h('tr', ['Kemampuan (30 hari)', 'Total', 'Gagal', 'Token', 'Biaya', 'Rata-rata'].map((x) => h('th', x)))), h('tbody', st.runs.map((r) => h('tr', h('td', h('code', r.capability)), h('td', num(r.total)), h('td', num(r.errors)), h('td', num(r.tokens)), h('td', `$${r.costUsd}`), h('td', `${(r.avgMs / 1000).toFixed(1)} dtk`)))))) : null,
        h('p.sc-note', `PDF: ${st.pdf.started} diproses, ${st.pdf.timeouts} timeout, ${st.pdf.oom} melebihi memori, ${st.pdf.failed} gagal (sejak server berjalan).`));
      const catName = Object.fromEntries(categories.map(([k, l]) => [k, l]));
      box.replaceChildren(h('div.row.between.mb', h('h3', { style: 'margin:0' }, `Alat (${tools.length})`), h('button.btn.primary', { onclick: () => toolModal(null, categories, capabilities, load) }, '+ Alat baru')),
        h('div.tbl-wrap', h('table.tbl', h('thead', h('tr', ['Alat', 'Kategori', 'Kemampuan', 'Paket min.', 'Aktif', ''].map((x) => h('th', x)))),
          h('tbody', tools.map((t) => h('tr', h('td', h('b', t.name), h('div.xs.faint', t.slug)), h('td', catName[t.category] || t.category), h('td', h('code.xs', t.capability)), h('td', String(t.minPlanTier)),
            h('td', h('label.switch', h('input', { type: 'checkbox', checked: t.isEnabled, onchange: async (e) => { try { await PATCH(`${B}/admin/tools/${t.id}`, { isEnabled: e.target.checked }); toast(e.target.checked ? 'Alat diaktifkan' : 'Alat dinonaktifkan'); } catch (er) { fail(er); e.target.checked = !e.target.checked; } } }), h('i'))),
            h('td', h('button.btn.ghost.sm', { onclick: () => toolModal(t, categories, capabilities, load) }, 'Edit'))))))));
    } catch (e) { box.replaceChildren(errorState(e, load)); }
  }
  load();
  return h('div.page.sc-page', h('div.page-h.sc-ph', scIcon('gear', 'sc-ph-ic'), h('div', h('h2', 'HoWhy Scholar'), h('p', 'Katalog AI Tools (konfigurasi terstruktur), pemakaian, dan kesehatan pemrosesan PDF.'))), statsBox, box);
}
function toolModal(t, categories, capabilities, done) {
  const f = h('form.col', { novalidate: true },
    h('div.sc-opts', field('Slug', h('input.input', { name: 'slug', value: t?.slug || '', maxlength: 80 })), field('Nama', h('input.input', { name: 'name', value: t?.name || '', maxlength: 120 }))),
    field('Deskripsi', h('input.input', { name: 'description', value: t?.description || '', maxlength: 500 })),
    h('div.sc-opts', field('Kategori', sel('category', categories.map(([k, l]) => [k, l]), t?.category || 'lainnya')), field('Kemampuan Central Brain', sel('capability', capabilities.map((c) => [c, c]), t?.capability || 'scholar.generate_draft')),
      field('Paket minimum (tier)', sel('minPlanTier', [[0, 'Free'], [1, 'Pro'], [2, 'Premium'], [3, 'Ultra']], t?.minPlanTier ?? 0)), field('Urutan', h('input.input', { name: 'sortOrder', type: 'number', value: t?.sortOrder ?? 0 }))),
    field('Instruksi tugas', h('textarea.input', { name: 'instructions', rows: 4, maxlength: 4000 }, t?.instructions || ''), { hint: 'Aturan anti-mengarang ditambahkan otomatis oleh mesin dan tidak bisa dihapus dari sini.' }),
    field('Field input (JSON)', h('textarea.input.mono', { name: 'fields', rows: 8 }, JSON.stringify(t?.fields || [{ key: 'topic', label: 'Topik', type: 'text', required: true, max: 300 }], null, 2)), { hint: 'type: text | textarea | select | number; opsional: required, options, max, min, placeholder.' }),
    h('label.row', h('input', { type: 'checkbox', name: 'isFeatured', checked: t?.featured }), 'Tampilkan sebagai populer'));
  modal({ title: t ? `Edit: ${t.name}` : 'Alat baru', wide: true, body: f, actions: [...(t ? [{ label: 'Hapus', kind: 'danger', onClick: async (close) => { if (!(await confirmDialog({ title: 'Hapus alat?', message: 'Alat bawaan akan muncul lagi saat seed; nonaktifkan bila ingin menyembunyikannya.', danger: true, confirmLabel: 'Hapus' }))) return false; try { await DEL(`${B}/admin/tools/${t.id}`); close(); done(); } catch (e) { fail(e); return false; } } }] : []),
    { label: 'Batal' }, { label: 'Simpan', kind: 'primary', onClick: async (close) => {
      const v = Object.fromEntries(new FormData(f)); let fields;
      try { fields = JSON.parse(v.fields); } catch { toast('JSON field tidak valid', 'err'); return false; }
      const body = { slug: v.slug, name: v.name, description: v.description, category: v.category, capability: v.capability, minPlanTier: Number(v.minPlanTier), sortOrder: Number(v.sortOrder || 0), instructions: v.instructions, fields, isFeatured: !!v.isFeatured };
      try { if (t) await PATCH(`${B}/admin/tools/${t.id}`, body); else await POST(`${B}/admin/tools`, body); close(); toast('Alat disimpan'); done(); }
      catch (e) { toast(e.fields ? Object.entries(e.fields).map(([k, m2]) => `${k}: ${m2}`).join('; ') : e.message, 'err', 8000); return false; }
    } }] });
}

// ================================================================ Pedoman kampus (Campus Guideline Reader)
export async function guidelines(ctx) {
  const { projects } = await GET(`${B}/projects`); const projectId = ctx.query?.project || '';
  const box = h('div.col');
  const ruleRow = (label, r) => (r ? h('div.sc-ref', h('div.row.between', h('b', `${label}: `, h('span.sc-ud', r.value || r.title || r.rule)), h(`span.badge.${r.quoteVerified ? 'ok' : 'warn'}`, r.quoteVerified ? 'kutipan ada di pedoman' : 'kutipan TIDAK ditemukan — tidak dipakai otomatis')), r.quote ? h('span.small.sc-ud', { style: 'font-style:italic' }, `“${r.quote}”`) : null) : null);
  function rulesView(rules) {
    if (!rules) return h('p.muted', 'Belum dibaca. Tekan "Baca aturan" — AI mengekstrak aturan dan setiap aturan wajib menyertakan kutipan dari pedoman.');
    if (rules.raw) return h('div.sc-warn', 'Model tidak mengembalikan format terstruktur. Coba baca ulang.');
    const f = rules.formatting || {};
    return h('div.col', ruleRow('Gaya sitasi', rules.citation_style), ...(rules.required_chapters || []).map((c) => ruleRow('Bab wajib', c)),
      ruleRow('Font', f.font), ruleRow('Ukuran font', f.font_size), ruleRow('Spasi', f.line_spacing), ruleRow('Margin', f.margins), ruleRow('Kertas', f.paper_size), ruleRow('Panjang', rules.length),
      ...(rules.other || []).map((o) => ruleRow('Aturan lain', o)), h('p.sc-note', `🤖 Diekstrak oleh ${rules.model || 'AI'} — selalu cocokkan dengan pedoman asli.`));
  }
  async function load() {
    box.replaceChildren(skeleton(2, 50));
    try {
      const { guidelines: list } = await GET(`${B}/guidelines`);
      box.replaceChildren(...(list.length ? list.map((g) => {
        const rv = h('div', rulesView(g.rules));
        const ex = h('button.btn.sm.primary', { onclick: async () => { await busy(ex, async () => { try { const d = await runAI(`/guidelines/${g.id}/extract`, {}); rv.replaceChildren(rulesView(d.rules)); toast(d.parsed ? 'Aturan dibaca' : 'Format tidak terstruktur', d.parsed ? 'ok' : 'warn'); } catch (e) { apiFail(e); } }); } }, g.rules ? '↻ Baca ulang' : '✦ Baca aturan');
        return h('div.card.col', h('div.row.between', h('div', h('h3', { style: 'margin:0' }, g.title), h('span.small.muted', `${g.fileName} · ${num(g.chars)} karakter · ${ago(g.createdAt)}`)),
          h('div.row', ex, h('button.btn.ghost.sm', { onclick: async () => { if (await confirmDialog({ title: 'Hapus pedoman?', message: g.title, danger: true, confirmLabel: 'Hapus' })) { await DEL(`${B}/guidelines/${g.id}`).catch(fail); load(); } } }, 'Hapus'))), rv);
      }) : [h('div.card', emptyState('📏', 'Belum ada pedoman', 'Unggah pedoman penulisan kampus (PDF/DOCX/TXT). HoWhy membaca aturannya lalu memeriksa proyek Anda — sebagian otomatis (gaya sitasi, bab wajib), sisanya sebagai daftar periksa manual.'))]));
    } catch (e) { box.replaceChildren(errorState(e, load)); }
  }
  const projSel = udSel(sel('project', [['', '— tanpa proyek —'], ...projects.map((p) => [p.id, p.title])], projectId));
  const fileIn = h('input', { type: 'file', accept: '.pdf,.docx,.txt,.md', class: 'hidden', onchange: async (e) => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    const fd = new FormData(); fd.append('file', f); if (projSel.value) fd.append('projectId', projSel.value);
    await busy(upBtn, async () => { try { await api('POST', `${B}/guidelines`, fd); toast('Pedoman diunggah. Tekan "Baca aturan".'); load(); } catch (er) { apiFail(er); } });
  } });
  const upBtn = h('button.btn.primary', { onclick: () => fileIn.click() }, '⬆ Unggah pedoman');
  load();
  return h('div.page.sc-page', h('div.page-h.sc-ph', scIcon('ruler', 'sc-ph-ic'), h('div', backLink('/app/scholar', 'Scholar'), h('h2', 'Pedoman Kampus'), h('p', 'Aturan diekstrak AI dengan kutipan yang dicek ke dokumen asli. Pemeriksaan proyek ada di Workspace → Cek pedoman.')),
    h('div.row.wrap', projSel, upBtn, fileIn)), box);
}
