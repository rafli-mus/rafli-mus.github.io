// User dashboard pages (everything except chat and billing, which have their own modules).
import { S, h, GET, POST, PATCH, PUT, DEL, api, qs, toast, fail, busy, modal, confirmDialog, promptDialog, navigate, num, dt, ago, bytes, field, formError, stat, bar, skeleton, emptyState, errorState, pager, table, statusBadge, FEATURE_LABEL, PERIOD_LABEL, PLAN_LABEL, MODE_LABEL, debounce, download, icon, avatar } from '../core.js';
import { TOOLS, toolCard } from './public.js';
import { twoFactorCard } from './auth.js';

function apiFail(e) { if (e?.details?.upgrade) toast(h('span', e.message, ' ', h('a', { href: '/app/subscription', 'data-link': '' }, 'Upgrade →')), 'warn', 8000); else fail(e); }

export function quotaRow(q) {
  const label = FEATURE_LABEL[q.feature] || q.feature;
  if (!q.enabled) return h('div.col', { style: 'gap:6px' }, h('div.row.between', h('span', label), h('span.badge', 'Tidak tersedia di paket ini')));
  if (q.feature === 'byok' || q.feature === 'priority_queue') return h('div.row.between', h('span', label), h('span.badge.ok', 'Aktif'));
  return h('div.col', { style: 'gap:6px' }, h('div.row.between', h('span', label), h('span.small.muted', q.limit == null ? `${num(q.used)} terpakai · tanpa batas` : `${num(q.used)} / ${num(q.limit)} ${PERIOD_LABEL[q.period] || ''}`)),
    bar(q.used, q.limit), q.limit != null && q.period !== 'total' ? h('span.xs.faint', `Reset ${dt(q.resetsAt)}`) : null);
}
export const planBadge = (code) => h(`span.badge${code === 'FREE' ? '' : '.pro'}`, PLAN_LABEL[code] || code);

// ---------------------------------------------------------------- overview
export async function overview() {
  const d = await GET('/me/overview'); const sub = d.subscription; const q = Object.fromEntries(d.quotas.map((x) => [x.feature, x]));
  const main = ['chat_messages', 'file_uploads', 'tts_chars', 'web_search'].map((k) => q[k]).filter(Boolean);
  const planCard = h('div.card.glow.col', h('div.row.between', h('span.mono.faint', 'Paket Anda'), planBadge(d.plan.code)), h('div', { style: 'font-size:26px;font-weight:800;color:var(--text-strong)' }, d.plan.name),
    sub ? h('div.small.muted', sub.status === 'trialing' ? `Trial berakhir ${dt(sub.trialEndsAt)}` : sub.cancelAtPeriodEnd ? `Dibatalkan — aktif sampai ${dt(sub.periodEnd)}` : sub.status === 'grace' ? `Masa tenggang sampai ${dt(sub.graceUntil)}` : `Aktif sampai ${dt(sub.periodEnd)}`) : h('div.small.muted', 'Paket gratis dengan batas harian.'),
    h('a.btn.sm' + (d.plan.code === 'FREE' ? '.accent' : ''), { href: '/app/subscription', 'data-link': '', style: 'align-self:flex-start;margin-top:auto' }, d.plan.code === 'FREE' ? 'Upgrade paket' : 'Kelola langganan'));
  const warn = d.quotas.filter((x) => x.enabled && x.limit && x.used / x.limit >= 0.8);
  return h('div.page',
    h('div.page-h', h('div', h('h2', `Halo, ${S.user.name.split(' ')[0]} 👋`), h('p', 'Ringkasan aktivitas dan penggunaan Anda.')), h('a.btn.primary', { href: '/app/chat', 'data-link': '' }, '✦ Chat baru')),
    ...d.announcements.map((a) => h(`div.alert${a.level === 'critical' ? '.bad' : a.level === 'warning' ? '.warn' : ''}.mb`, h('b', a.title), ' — ', a.body)),
    warn.length ? h('div.alert.warn.mb', `Kuota hampir habis: ${warn.map((w) => FEATURE_LABEL[w.feature]).join(', ')}. `, h('a', { href: '/app/subscription', 'data-link': '' }, 'Upgrade untuk menambah kuota.')) : null,
    h('div.grid.g4.mb', stat('Pesan bulan ini', num(d.month.messages)), stat('Token bulan ini', num(d.month.tokensIn + d.month.tokensOut), `${num(d.month.tokensIn)} masuk · ${num(d.month.tokensOut)} keluar`), stat('Percakapan', num(d.conversations)), stat('Model dipakai (30 hari)', num(d.models.length), d.models[0] ? `Teratas: ${d.models[0].name}` : '—')),
    h('div.grid.g3', { style: 'grid-template-columns:1fr 1.4fr' }, planCard, h('div.card.col', h('div.card-h', h('h3', 'Kuota'), h('a.small', { href: '/app/usage', 'data-link': '' }, 'Detail →')), ...main.map(quotaRow))),
    h('div.grid.g2.mt', h('div.card', h('div.card-h', h('h3', 'Percakapan terbaru'), h('a.small', { href: '/app/history', 'data-link': '' }, 'Semua →')),
      d.recent.length ? h('div.col', { style: 'gap:2px' }, d.recent.map((c) => h('a.nav-item', { href: `/app/chat/${c.id}`, 'data-link': '' }, h('span.grow', { style: 'overflow:hidden;text-overflow:ellipsis;white-space:nowrap' }, c.title), h('span.xs.faint', ago(c.lastMessageAt))))) : emptyState('✦', 'Belum ada percakapan', 'Mulai chat pertama Anda.', h('a.btn.primary.sm', { href: '/app/chat', 'data-link': '' }, 'Mulai chat'))),
    h('div.card', h('div.card-h', h('h3', 'Aksi cepat')), h('div.grid.g2', [['/app/chat?mode=writing', '✎', 'Tulis sesuatu'], ['/app/chat?mode=coding', '⌘', 'Bantuan koding'], ['/app/files', '⎘', 'Upload dokumen'], ['/hologram', '◉', 'Hologram Voice']].map(([p, ic, l]) => h('a.card.tool-card', { href: p, ...(p === '/hologram' ? {} : { 'data-link': '' }), style: 'text-decoration:none;padding:14px;display:flex;gap:10px;align-items:center' }, h('span', { style: 'font-size:20px' }, ic), h('b', l)))))));
}

// ---------------------------------------------------------------- tools
export async function tools() {
  return h('div.page', h('div.page-h', h('div', h('h2', 'AI Tools'), h('p', `${TOOLS.length} alat siap pakai — klik untuk langsung mencoba di chat.`))), h('div.tl-grid', TOOLS.map(toolCard)));
}

// ---------------------------------------------------------------- projects
export async function projects() {
  const box = h('div'); let archived = false;
  const load = async () => {
    box.replaceChildren(skeleton(4, 40));
    try {
      const { projects: list } = await GET(`/workspace/projects${archived ? '?archived=1' : ''}`);
      box.replaceChildren(list.length ? h('div.auto-grid', list.map((p) => h('a.card.tool-card', { href: `/app/projects/${p.id}`, 'data-link': '', style: 'text-decoration:none;color:inherit' }, h('div.row.between', h('h3', { style: 'margin:0' }, p.name), p.archived ? h('span.badge', 'Arsip') : null),
        h('p.muted.small', { style: 'margin:8px 0 12px;min-height:38px' }, p.description || 'Tanpa deskripsi'), h('div.row.small.muted', h('span', `${p.conversations} chat`), h('span', `· ${p.files} file`), h('span.grow'), h('span.xs', ago(p.updatedAt))))))
        : h('div.card', emptyState('▤', archived ? 'Tidak ada proyek arsip' : 'Belum ada proyek', 'Kelompokkan chat dan file dengan instruksi khusus agar AI paham konteks kerja Anda.', archived ? null : h('button.btn.primary', { onclick: create }, 'Buat proyek pertama'))));
    } catch (e) { box.replaceChildren(errorState(e, load)); }
  };
  const create = () => projectModal(null, async () => { await load(); });
  const page = h('div.page', h('div.page-h', h('div', h('h2', 'Projects'), h('p', 'Workspace terpisah dengan instruksi dan file khusus.')), h('div.row', h('button.btn.ghost.sm', { onclick: (e) => { archived = !archived; e.target.textContent = archived ? 'Lihat aktif' : 'Lihat arsip'; load(); } }, 'Lihat arsip'), h('button.btn.primary', { onclick: create }, '+ Proyek baru'))), box);
  load(); return page;
}
function projectModal(p, done) {
  const f = h('form.col', { novalidate: true }, field('Nama proyek', h('input.input', { name: 'name', value: p?.name || '', required: true, maxlength: 150, autofocus: true })), field('Deskripsi', h('input.input', { name: 'description', value: p?.description || '', maxlength: 500 })),
    field('Instruksi proyek', h('textarea.input', { name: 'instructions', rows: 5, placeholder: 'Contoh: Jawab sebagai analis keuangan. Gunakan format tabel bila perlu.' }, p?.instructions || ''), { hint: 'Dikirim ke AI pada setiap chat di proyek ini.' }));
  const m = modal({ title: p ? 'Edit proyek' : 'Proyek baru', body: f, actions: [{ label: 'Batal' }, { label: 'Simpan', kind: 'primary', onClick: async (close) => {
    const v = Object.fromEntries(new FormData(f));
    try { if (p) await PATCH(`/workspace/projects/${p.id}`, v); else await POST('/workspace/projects', v); close(true); toast('Proyek disimpan'); await done(); } catch (e) { if (e.fields) { formError(f, e); return false; } apiFail(e); return false; }
  } }] });
  void m;
}
export async function projectDetail(ctx) {
  const id = ctx.params.id; const { project: p, conversations, files } = await GET(`/workspace/projects/${id}`);
  const up = h('input', { type: 'file', class: 'hidden', onchange: async (e) => { const fd = new FormData(); fd.append('file', e.target.files[0]); fd.append('projectId', id); try { await api('POST', '/workspace/files', fd); toast('File diunggah'); navigate(HW.path(), { replace: true }); } catch (er) { apiFail(er); } } });
  return h('div.page', h('div.page-h', h('div', h('a.small', { href: '/app/projects', 'data-link': '' }, '← Semua proyek'), h('h2', p.name), h('p', p.description || '')),
    h('div.row.wrap', h('button.btn.primary', { onclick: async () => { try { const { conversation } = await POST('/chat/conversations', { projectId: id }); navigate(`/app/chat/${conversation.id}`); } catch (e) { fail(e); } } }, '✦ Chat baru'), h('button.btn', { onclick: () => projectModal(p, () => navigate(HW.path(), { replace: true })) }, 'Edit'),
      h('button.btn', { onclick: async () => { await PATCH(`/workspace/projects/${id}`, { archived: !p.archived }).catch(fail); navigate('/app/projects'); } }, p.archived ? 'Aktifkan' : 'Arsipkan'),
      h('button.btn.danger', { onclick: async () => { if (await confirmDialog({ title: 'Hapus proyek?', message: 'Percakapan dan file tetap ada, hanya dilepas dari proyek ini.', danger: true, confirmLabel: 'Hapus' })) { try { await DEL(`/workspace/projects/${id}`); toast('Proyek dihapus'); navigate('/app/projects'); } catch (e) { fail(e); } } } }, 'Hapus'))),
  p.instructions ? h('div.card.mb', h('h3', 'Instruksi proyek'), h('p.muted', { style: 'white-space:pre-wrap;margin:0' }, p.instructions)) : null,
  h('div.grid.g2', h('div.card', h('h3', `Percakapan (${conversations.length})`), conversations.length ? h('div.col', { style: 'gap:2px' }, conversations.map((c) => h('a.nav-item', { href: `/app/chat/${c.id}`, 'data-link': '' }, h('span.grow', c.title), h('span.xs.faint', ago(c.lastMessageAt))))) : h('p.muted', 'Belum ada percakapan.')),
    h('div.card', h('div.card-h', h('h3', `File (${files.length})`), h('button.btn.sm', { onclick: () => up.click() }, '+ Upload'), up),
      files.length ? h('div.col', { style: 'gap:8px' }, files.map((f) => h('div.row.between', h('span', `📄 ${f.name}`), h('span.xs.faint', bytes(f.size))))) : h('p.muted', 'Belum ada file di proyek ini.'))));
}

// ---------------------------------------------------------------- history
export async function history() {
  let page = 1; let q = ''; let archived = false; const list = h('div');
  const load = async () => {
    list.replaceChildren(skeleton(5, 44));
    try {
      const r = await GET(`/chat/conversations${qs({ page, limit: 20, q, archived: archived ? 1 : '' })}`);
      list.replaceChildren(r.conversations.length ? h('div.col', r.conversations.map((c) => h('div.card.row', { style: 'padding:12px 16px' }, h('a.grow', { href: `/app/chat/${c.id}`, 'data-link': '', style: 'text-decoration:none;color:inherit;min-width:0' },
        h('div', { style: 'font-weight:650;overflow:hidden;text-overflow:ellipsis;white-space:nowrap' }, c.isPinned ? '📌 ' : '', c.title), h('div.xs.faint', `${MODE_LABEL[c.mode] || c.mode} · ${ago(c.lastMessageAt || c.createdAt)}`)),
        h('button.btn.ghost.sm', { title: 'Sematkan', onclick: async () => { await PATCH(`/chat/conversations/${c.id}`, { isPinned: !c.isPinned }).catch(fail); load(); } }, c.isPinned ? 'Lepas pin' : 'Pin'),
        h('button.btn.ghost.sm', { onclick: async () => { await PATCH(`/chat/conversations/${c.id}`, { isArchived: !c.isArchived }).catch(fail); load(); } }, archived ? 'Pulihkan' : 'Arsipkan'),
        h('button.btn.ghost.sm', { onclick: async () => { const r2 = await api('GET', `/chat/conversations/${c.id}/export?format=md`, undefined, { raw: true }).catch(fail); if (r2) download(`${c.title.slice(0, 40)}.md`, await r2.blob()); } }, 'Ekspor'),
        h('button.btn.ghost.sm', { style: 'color:var(--red)', onclick: async () => { if (await confirmDialog({ title: 'Hapus percakapan?', message: `"${c.title}" akan dihapus permanen.`, danger: true, confirmLabel: 'Hapus' })) { await DEL(`/chat/conversations/${c.id}`).catch(fail); load(); } } }, 'Hapus'))),
      pager(r, (p) => { page = p; load(); })) : h('div.card', emptyState('☰', q ? 'Tidak ada hasil' : archived ? 'Arsip kosong' : 'Belum ada percakapan', q ? `Tidak ada percakapan yang cocok dengan "${q}".` : 'Percakapan Anda akan muncul di sini.')));
    } catch (e) { list.replaceChildren(errorState(e, load)); }
  };
  const search = h('input.input.grow', { type: 'search', placeholder: 'Cari judul atau isi percakapan…', 'aria-label': 'Cari' });
  search.addEventListener('input', debounce(() => { q = search.value.trim(); page = 1; load(); }, 350));
  const page_ = h('div.page', h('div.page-h', h('div', h('h2', 'Chat History'), h('p', 'Cari, sematkan, arsipkan, atau ekspor percakapan.')), h('a.btn.primary', { href: '/app/chat', 'data-link': '' }, '✦ Chat baru')),
    h('div.toolbar', search, h('button.btn', { onclick: (e) => { archived = !archived; page = 1; e.target.textContent = archived ? 'Lihat aktif' : 'Lihat arsip'; load(); } }, 'Lihat arsip')), list);
  load(); return page_;
}

// ---------------------------------------------------------------- files
const kindIcon = { image: '🖼', pdf: '📕', docx: '📘', text: '📄' };
export async function files() {
  let page = 1; let q = ''; const list = h('div'); const meter = h('div');
  const load = async () => {
    list.replaceChildren(skeleton(4, 40));
    try {
      const r = await GET(`/workspace/files${qs({ page, limit: 15, q })}`);
      meter.replaceChildren(h('div.card.mb', h('div.row.between.small', h('span', 'Penyimpanan'), h('span.muted', `${bytes(r.usedBytes)} / ${bytes(r.capBytes)}`)), bar(r.usedBytes, r.capBytes)));
      list.replaceChildren(table([
        { label: 'Nama', render: (f) => h('span', `${kindIcon[f.kind] || '📄'} `, f.name) }, { label: 'Ukuran', render: (f) => bytes(f.size) }, { label: 'Status', render: (f) => statusBadge(f.status) }, { label: 'Diunggah', render: (f) => ago(f.createdAt) },
        { label: '', render: (f) => h('div.row.gap-s', h('button.btn.ghost.sm', { onclick: () => preview(f) }, 'Lihat'), h('a.btn.ghost.sm', { href: `/api/v1/workspace/files/${f.id}/download`, download: f.name }, 'Unduh'),
          h('button.btn.ghost.sm', { style: 'color:var(--red)', onclick: async () => { if (await confirmDialog({ title: 'Hapus file?', message: f.name, danger: true, confirmLabel: 'Hapus' })) { await DEL(`/workspace/files/${f.id}`).catch(fail); load(); } } }, 'Hapus')) }],
      r.files, { empty: 'Belum ada file. Unggah dokumen untuk dianalisis AI.' }), r.total > r.limit ? pager(r, (p) => { page = p; load(); }) : null);
    } catch (e) { list.replaceChildren(errorState(e, load)); }
  };
  async function preview(f) {
    const body = h('div', skeleton(4)); modal({ title: f.name, wide: true, body, actions: [{ label: 'Tutup' }] });
    try {
      const r = await GET(`/workspace/files/${f.id}`);
      body.replaceChildren(f.kind === 'image' ? h('img', { src: `/api/v1/workspace/files/${f.id}/download?inline=1`, alt: f.name, style: 'max-width:100%;border-radius:10px' }) : r.preview ? h('pre', { style: 'white-space:pre-wrap;font-size:13px;max-height:55vh;overflow:auto;background:var(--bg2);padding:12px;border-radius:10px;border:1px solid var(--line)' }, r.preview) : h('p.muted', 'Pratinjau teks tidak tersedia untuk file ini.'));
    } catch (e) { body.replaceChildren(errorState(e)); }
  }
  const input = h('input', { type: 'file', class: 'hidden', accept: '.pdf,.docx,.txt,.md,.csv,.json,.png,.jpg,.jpeg,.webp,.gif', multiple: true });
  const dz = h('div.upload', { tabindex: 0, role: 'button', onclick: () => input.click(), onkeydown: (e) => { if (e.key === 'Enter') input.click(); } }, h('div', { style: 'font-size:28px' }, '⇪'), h('b', 'Tarik file ke sini atau klik untuk memilih'), h('div.small', 'PDF, DOCX, TXT/MD/CSV/JSON, atau gambar (PNG/JPG/WEBP/GIF)'));
  const send = async (fl) => { for (const file of fl) { dz.style.opacity = '.6'; const fd = new FormData(); fd.append('file', file); try { await api('POST', '/workspace/files', fd); toast(`${file.name} diunggah`); } catch (e) { apiFail(e); } } dz.style.opacity = ''; load(); };
  input.addEventListener('change', () => send([...input.files]));
  ['dragenter', 'dragover'].forEach((ev) => dz.addEventListener(ev, (e) => { e.preventDefault(); dz.classList.add('drag'); })); ['dragleave', 'drop'].forEach((ev) => dz.addEventListener(ev, (e) => { e.preventDefault(); dz.classList.remove('drag'); }));
  dz.addEventListener('drop', (e) => send([...e.dataTransfer.files]));
  const search = h('input.input.grow', { type: 'search', placeholder: 'Cari nama file…' }); search.addEventListener('input', debounce(() => { q = search.value.trim(); page = 1; load(); }, 350));
  const pg = h('div.page', h('div.page-h', h('div', h('h2', 'Files'), h('p', 'Dokumen yang bisa dilampirkan ke chat untuk dianalisis.'))), dz, input, h('div.mt', meter), h('div.toolbar', search), list);
  load(); return pg;
}

// ---------------------------------------------------------------- memory
// HoWhy Code: setujui login perangkat, cara pasang, kuota, dan daftar perangkat
export async function code(ctx) {
  const root = h('div.col.gap-l'); const origin = location.origin;
  const cmd = (text) => h('div.code-cmd', h('code', text), h('button.btn.sm', { type: 'button', onclick: () => copyText(text) }, 'Salin'));
  const clientName = (c) => (c === 'vscode' ? 'VS Code' : 'Terminal');
  const approveCard = async (userCode) => {
    const card = h('div.card');
    try {
      const r = await POST('/code/device/lookup', { userCode });
      const act = (path, msg) => async (e) => { e.currentTarget.disabled = true; try { await POST(path, { userCode }); card.replaceChildren(h('h3', msg), h('p.muted', 'Kamu bisa kembali ke aplikasinya.')); load(); HW.go(HW.path(), true); } catch (er) { fail(er); e.target.disabled = false; } };
      card.append(h('h3', 'Hubungkan perangkat ini?'), h('p', clientName(r.client), r.name ? ' · ' : '', r.name || ''), h('div.code-pair', userCode),
        h('p.small.muted', 'Pastikan kode ini sama dengan yang tampil di aplikasimu. Jangan setujui kalau kamu tidak sedang login.'),
        h('div.row.gap', h('button.btn.primary', { type: 'button', onclick: act('/code/device/approve', 'Perangkat terhubung') }, 'Izinkan'), h('button.btn', { type: 'button', onclick: act('/code/device/deny', 'Permintaan ditolak') }, 'Tolak')));
    } catch (e) { card.append(h('div.alert.bad', e.message)); }
    return card;
  };
  const statusBox = h('div.col.gap-l');
  async function load() {
    try {
      const r = await GET('/code/overview'); const q = r.quota;
      const devices = r.devices.length ? h('div.col', r.devices.map((d) => h('div.row.between.code-dev', h('div', h('b', clientName(d.client)), d.name ? h('span.muted', ` · ${d.name}`) : null, h('div.xs.faint', 'Terakhir dipakai: ', d.lastUsedAt ? ago(d.lastUsedAt) : '-')),
        h('button.btn.sm', { type: 'button', onclick: async () => { try { await DEL(`/code/devices/${d.id}`); toast('Perangkat diputuskan'); load(); } catch (e) { fail(e); } } }, 'Putuskan')))) : h('p.muted', 'Belum ada perangkat yang terhubung.');
      statusBox.replaceChildren(
        h('div.card', h('h3', 'Kuota token bulan ini'),
          r.admin ? h('p.muted', 'Akun admin: gratis dan tanpa batas. Terpakai ', num(q.used), ' token.')
            : !q.enabled ? h('p.muted', 'HoWhy Code tersedia mulai paket Premium. ', h('a', { href: '/app/subscription', 'data-link': '' }, 'Lihat paket'))
              : [bar(q.used, q.limit), h('p.small.muted', num(q.used), ' / ', q.limit == null ? 'tanpa batas' : num(q.limit), ' token · Paket ', r.plan),
                r.byokAllowed ? h('p.small.muted', 'Kalau kamu menyimpan API key sendiri, HoWhy Code memakainya dan kuota ini tidak terpotong. ', h('a', { href: '/app/settings', 'data-link': '' }, 'Atur API key')) : null]),
        h('div.card', h('h3', 'Perangkat terhubung'), devices));
    } catch (e) { statusBox.replaceChildren(errorState(e.message)); }
  }
  if (ctx.query.code) root.append(await approveCard(String(ctx.query.code)));
  root.append(h('div', h('h1', 'HoWhy Code'), h('p.muted', 'Agen AI yang mengerjakan kode langsung di folder proyekmu, dari terminal atau VS Code. Setiap perubahan file dan perintah meminta izinmu dulu.')),
    h('div.card', h('h3', 'Terminal'), h('p.small.muted', 'Butuh Node.js 20 atau lebih baru.'), cmd(`npm install -g ${origin}/downloads/howhy-code.tgz`), cmd(`howhy login --server ${origin}`), cmd('howhy')),
    h('div.card', h('h3', 'Ekstensi VS Code'), h('p.small.muted', 'Unduh file ekstensinya, lalu di VS Code buka Extensions → menu ⋯ → Install from VSIX. Isi alamat server di pengaturan howhyCode.serverUrl bila perlu.'), h('a.btn', { href: '/downloads/howhy-code.vsix', download: '' }, 'Unduh ekstensi (.vsix)'), h('div.xs.faint', { style: 'margin-top:8px' }, 'Alamat server: ', origin)),
    statusBox);
  load();
  return h('div.container', root);
}

export async function memory() {
  const box = h('div');
  const load = async () => {
    try {
      const r = await GET('/workspace/memories');
      const add = h('form.row', { novalidate: true }, h('input.input.grow', { name: 'content', placeholder: 'Contoh: Saya seorang desainer UI di Jakarta dan suka jawaban singkat.', maxlength: 1000 }), h('button.btn.primary', { type: 'submit' }, 'Simpan'));
      add.addEventListener('submit', (e) => { e.preventDefault(); const v = add.content.value.trim(); if (v.length < 2) return; busy(add.querySelector('button'), async () => { try { await POST('/workspace/memories', { content: v }); add.reset(); load(); } catch (er) { apiFail(er); } }); });
      // Saklar belajar otomatis: mematikan pembelajaran dari chat tanpa menghapus memori yang sudah ada.
      const auto = h('input', { type: 'checkbox', checked: r.autoMemory !== false, 'aria-label': 'Belajar otomatis dari percakapan' });
      auto.addEventListener('change', async () => { try { await PUT('/workspace/memories/settings', { autoMemory: auto.checked }); toast(auto.checked ? 'Belajar otomatis aktif' : 'Belajar otomatis dimatikan', 'ok'); } catch (er) { auto.checked = !auto.checked; apiFail(er); } });
      // Phase 8: izin memakai memori di produk lain (Scholar, Hologram Desktop); HoWhy Code tidak pernah memakai memori
      const cross = h('input', { type: 'checkbox', checked: r.crossProduct !== false, 'aria-label': 'Pakai memori di Scholar dan Hologram Desktop' });
      cross.addEventListener('change', async () => { try { await PUT('/workspace/memories/settings', { crossProduct: cross.checked }); toast(cross.checked ? 'Memori dipakai juga di Scholar & Hologram' : 'Memori hanya dipakai di Chat', 'ok'); } catch (er) { cross.checked = !cross.checked; apiFail(er); } });
      const exportBtn = h('button.btn.ghost.sm', { type: 'button', onclick: async () => { try { const res = await api('GET', '/workspace/memories/export', undefined, { raw: true }); download('howhy-memori.json', await res.blob()); } catch (er) { fail(er); } } }, 'Ekspor JSON');
      const origin = (m) => (m.origin ? h('div.xs.faint', { style: 'margin-top:2px' }, 'Dari ', m.origin.conversationId ? h('a', { href: `/app/chat/${m.origin.conversationId}`, 'data-link': '' }, m.origin.conversationTitle || 'percakapan') : 'percakapan', m.origin.excerpt ? ` — “${m.origin.excerpt.slice(0, 120)}${m.origin.excerpt.length > 120 ? '…' : ''}”` : '') : null);
      box.replaceChildren(!r.enabled ? h('div.alert.warn.mb', 'Memory tidak tersedia di paket Anda. ', h('a', { href: '/app/subscription', 'data-link': '' }, 'Upgrade')) : null,
        h('div.card.mb', h('div.card-h', h('h3', 'Tambah memory'), h('span.small.muted', `${r.memories.length}${r.limit != null ? ` / ${r.limit}` : ''} item`)), add, h('p.xs.faint', { style: 'margin:10px 0 0' }, 'AI menggunakan memory ini untuk mengenal preferensi Anda. Jangan simpan data sensitif seperti password.'),
          h('div.row.wrap', { style: 'margin-top:12px;gap:12px;align-items:center' }, h('label.row', { style: 'gap:8px;align-items:center' }, auto, h('span.small', 'Belajar otomatis dari percakapan')), h('label.row', { style: 'gap:8px;align-items:center' }, cross, h('span.small', 'Pakai juga di Scholar & Hologram Desktop')), h('span.grow'), r.memories.length ? exportBtn : null)),
        r.memories.length ? h('div.col', r.memories.map((m) => h('div.card.row', { style: 'padding:12px 16px' }, h('div.grow', h('div', m.content), h('div.xs.faint', `${m.source === 'manual' ? 'Manual' : 'Otomatis'} · ${ago(m.updatedAt)}`), origin(m)),
          h('button.btn.ghost.sm', { onclick: async () => { const v = await promptDialog({ title: 'Edit memory', label: 'Isi memory', value: m.content, multiline: true }); if (v) { await PATCH(`/workspace/memories/${m.id}`, { content: v }).catch(apiFail); load(); } } }, 'Edit'),
          h('button.btn.ghost.sm', { style: 'color:var(--red)', onclick: async () => { await DEL(`/workspace/memories/${m.id}`).catch(fail); load(); } }, 'Hapus'))))
          : h('div.card', emptyState('✧', 'Belum ada memory', 'Tambahkan hal yang perlu diingat AI tentang Anda.')),
        r.memories.length ? h('div.right.mt', h('button.btn.danger.sm', { onclick: async () => { if (await confirmDialog({ title: 'Hapus semua memory?', message: 'Tindakan ini tidak dapat dibatalkan.', danger: true, confirmLabel: 'Hapus semua' })) { await DEL('/workspace/memories').catch(fail); load(); } } }, 'Hapus semua')) : null);
    } catch (e) { box.replaceChildren(errorState(e, load)); }
  };
  load(); return h('div.page', h('div.page-h', h('div', h('h2', 'Memory'), h('p', 'Hal yang diingat AI untuk membuat jawaban lebih personal.'))), box);
}

// ---------------------------------------------------------------- notifications
const NOTE_ICON = { payment_success: '✓', payment_failed: '✕', quota_warning: '◔', quota_exhausted: '⛔', subscription_expiring: '⏳', subscription_expired: '⌛', subscription_grace: '⚠', password_changed: '🔒', ticket_reply: '💬', announcement: '📢', trial_started: '★' };
export async function notifications() {
  const box = h('div'); let page = 1;
  const load = async () => {
    try {
      const r = await GET(`/me/notifications?page=${page}&limit=20`); S.unread = r.unread;
      box.replaceChildren(r.notifications.length ? h('div.col', r.notifications.map((n) => h('div.card.row', { style: `padding:12px 16px;${n.read ? 'opacity:.7' : 'border-color:var(--line2)'}` }, h('span', { style: 'font-size:20px;width:28px;text-align:center' }, NOTE_ICON[n.type] || '•'),
        h('div.grow', h('div', { style: 'font-weight:650' }, n.title), h('div.small.muted', n.body), h('div.xs.faint', ago(n.createdAt))), !n.read ? h('span.badge.info', 'Baru') : null,
        h('button.btn.ghost.sm', { 'aria-label': 'Hapus', onclick: async () => { await DEL(`/me/notifications/${n.id}`).catch(fail); load(); } }, '✕'))), r.unread + r.notifications.length > 20 ? pager({ page, limit: 20, total: r.notifications.length === 20 ? page * 20 + 1 : (page - 1) * 20 + r.notifications.length }, (p) => { page = p; load(); }) : null)
        : h('div.card', emptyState('✉', 'Belum ada notifikasi', 'Info pembayaran, kuota, dan langganan akan muncul di sini.')));
      const c = document.querySelector('#unread'); if (c) { c.textContent = String(r.unread); c.hidden = !r.unread; }
    } catch (e) { box.replaceChildren(errorState(e, load)); }
  };
  load();
  return h('div.page', h('div.page-h', h('div', h('h2', 'Notifications'), h('p', 'Pemberitahuan akun, pembayaran, dan kuota.')), h('button.btn', { onclick: async () => { await POST('/me/notifications/read', { all: true }).catch(fail); load(); } }, 'Tandai semua dibaca')), box);
}

// ---------------------------------------------------------------- profile settings
export async function settings() {
  const { profile: p } = await GET('/account/profile');
  if (p.avatar_url && S.user) S.user.avatarUrl = p.avatar_url;
  const isDark = () => document.documentElement.getAttribute('data-theme') !== 'light';
  // ----- kartu identitas + foto profil
  const avBox = h('div.st-av'); const fileIn = h('input', { type: 'file', accept: 'image/png,image/jpeg,image/webp', hidden: true });
  const drawAv = () => { avBox.replaceChildren(avatar(S.user, '.xl'), h('button.st-cam', { type: 'button', title: 'Ganti foto', 'aria-label': 'Ganti foto', onclick: () => fileIn.click() }, icon('camera'))); };
  const delBtn = h('button.btn.ghost.sm', { type: 'button', onclick: async () => { try { await api('DELETE', '/account/avatar'); S.user.avatarUrl = null; drawAv(); syncAvatars(); delBtn.hidden = true; toast('Foto profil dihapus.'); } catch (e) { fail(e); } } }, icon('trash'), 'Hapus');
  delBtn.hidden = !S.user.avatarUrl;
  const syncAvatars = () => document.querySelectorAll('.topbar .menu > button .avatar, .side-user .avatar').forEach((el) => el.replaceWith(avatar()));
  fileIn.addEventListener('change', async () => {
    const f = fileIn.files[0]; fileIn.value = ''; if (!f) return;
    if (f.size > 3 * 1024 * 1024) { toast('Ukuran foto maksimal 3 MB.', 'warn'); return; }
    avBox.classList.add('busy'); const fd = new FormData(); fd.append('file', f);
    try { const r = await api('POST', '/account/avatar', fd); S.user.avatarUrl = r.avatarUrl; drawAv(); syncAvatars(); delBtn.hidden = false; toast('Foto profil diperbarui.'); }
    catch (e) { fail(e); } finally { avBox.classList.remove('busy'); }
  });
  drawAv();
  const nameEl = h('h2.st-name', p.name);
  const hero = h('section.st-hero', avBox, fileIn, h('div.st-id', nameEl, h('div.st-mail', p.email), h('div.st-acts', h('button.btn.sm', { type: 'button', onclick: () => fileIn.click() }, icon('camera'), 'Ganti foto'), delBtn)));

  // ----- formulir
  const sec = (ic, title, desc, ...body) => h('section.st-sec', h('header', icon(ic), h('div', h('h3', title), h('p', desc))), h('div.st-body', ...body));
  const form = h('form.st-form', { novalidate: true },
    sec('user', 'Profil', 'Nama yang dipakai HoWhy untuk menyapa Anda.',
      field('Nama', h('input.input', { name: 'name', value: p.name, required: true, maxlength: 120 })),
      field('Email', h('input.input', { value: p.email, disabled: true }), { hint: 'Email tidak dapat diubah dari sini.' }),
      field('Bio', h('textarea.input', { name: 'bio', rows: 3, maxlength: 500, placeholder: 'Ceritakan sedikit tentang Anda (opsional).' }, p.bio || ''))),
    sec('brain', 'Personalisasi HoWhy', 'Atur cara HoWhy berbicara dan menjawab untuk Anda.',
      h('div.grid.g2', field('Bahasa', h('select.input', { name: 'locale' }, [['id-ID', 'Bahasa Indonesia'], ['en-US', 'English']].map(([v, l]) => h('option', { value: v, selected: p.locale === v }, l)))),
        field('Zona waktu', h('input.input', { name: 'timezone', value: p.timezone || 'Asia/Jakarta', maxlength: 64 }))),
      field('Instruksi kustom', h('textarea.input', { name: 'custom_instructions', rows: 5, maxlength: 4000, placeholder: 'Contoh: Jawab singkat dan santai. Saya mahasiswa Teknik Informatika.' }, p.custom_instructions || ''), { hint: 'Ditambahkan ke setiap percakapan Anda.' })),
    h('div.st-save', h('span.st-hint', 'Perubahan belum disimpan'), h('button.btn.primary', { type: 'submit' }, 'Simpan perubahan')));
  const saveBar = form.querySelector('.st-save');
  form.addEventListener('input', () => saveBar.classList.add('dirty'));
  form.addEventListener('submit', (e) => { e.preventDefault(); busy(form.querySelector('.st-save button'), async () => {
    const v = Object.fromEntries(new FormData(form));
    try { await PATCH('/account/profile', { name: v.name, bio: v.bio || null, locale: v.locale, timezone: v.timezone, custom_instructions: v.custom_instructions || null }); S.user.name = v.name; S.user.locale = v.locale; if (window.HoWhyI18n?.set(v.locale, { source: 'account' })) return; nameEl.textContent = v.name; saveBar.classList.remove('dirty'); toast('Pengaturan disimpan.'); }
    catch (er) { formError(form, er); }
  }); });
  return h('div.page.st-page', hero, form);
}

// ---------------------------------------------------------------- security
export async function security() {
  const sessionsBox = h('div'); const historyBox = h('div'); const keysBox = h('div');
  const pw = h('form.col', { novalidate: true, style: 'max-width:420px' }, field('Password saat ini', h('input.input', { name: 'currentPassword', type: 'password', required: true, autocomplete: 'current-password' })), field('Password baru', h('input.input', { name: 'newPassword', type: 'password', required: true, autocomplete: 'new-password' }), { hint: 'Min. 8 karakter, mengandung huruf dan angka.' }), h('div', h('button.btn.primary', { type: 'submit' }, 'Ubah password')));
  pw.addEventListener('submit', (e) => { e.preventDefault(); busy(pw.querySelector('button'), async () => { try { await POST('/account/change-password', Object.fromEntries(new FormData(pw))); pw.reset(); toast('Password diubah. Sesi lain dihentikan.'); loadSessions(); } catch (er) { formError(pw, er); } }); });
  async function loadSessions() {
    try {
      const { sessions } = await GET('/account/sessions');
      sessionsBox.replaceChildren(table([{ label: 'Perangkat', render: (s) => h('span', (s.user_agent || 'Tidak diketahui').slice(0, 60), s.current ? h('span.badge.ok', { style: 'margin-left:8px' }, 'Saat ini') : null) }, { label: 'IP', key: 'ip' }, { label: 'Terakhir aktif', render: (s) => ago(s.last_seen_at || s.created_at) },
        { label: '', render: (s) => (s.current ? null : h('button.btn.ghost.sm', { style: 'color:var(--red)', onclick: async () => { await DEL(`/account/sessions/${s.id}`).catch(fail); loadSessions(); } }, 'Cabut')) }], sessions),
      sessions.length > 1 ? h('div.mt', h('button.btn.sm', { onclick: async () => { if (await confirmDialog({ title: 'Keluar dari semua perangkat?', message: 'Anda juga akan keluar dari perangkat ini.', confirmLabel: 'Keluar semua' })) { await POST('/auth/logout-all').catch(fail); S.user = null; S.csrf = null; navigate('/login'); } } }, 'Keluar dari semua perangkat')) : null);
    } catch (e) { sessionsBox.replaceChildren(errorState(e, loadSessions)); }
  }
  async function loadHistory() { try { const { history } = await GET('/me/login-history'); historyBox.replaceChildren(table([{ label: 'Waktu', render: (x) => dt(x.created_at) }, { label: 'Aktivitas', render: (x) => h('span', x.action === 'auth.login' ? 'Login berhasil' : x.action === 'auth.login_failed' ? h('span', { style: 'color:var(--red)' }, 'Login gagal') : 'Logout') }, { label: 'IP', key: 'ip' }], history, { empty: 'Belum ada riwayat' })); } catch (e) { historyBox.replaceChildren(errorState(e, loadHistory)); } }
  async function loadKeys() {
    try {
      const r = await GET('/workspace/api-keys');
      keysBox.replaceChildren(!r.enabled ? h('div.alert.warn', 'API key sendiri (BYOK) tersedia di paket Pro dan Premium. ', h('a', { href: '/app/subscription', 'data-link': '' }, 'Upgrade')) : h('div.col', r.providers.map((pr) => h('div.row', h('b', { style: 'width:130px' }, pr.name), h('span.grow.small.muted', pr.hasKey ? `Tersimpan (…${pr.last4}) — terenkripsi, tidak dapat dilihat lagi` : 'Belum diatur'),
        h('button.btn.sm', { onclick: async () => { const v = await promptDialog({ title: `API key ${pr.name}`, label: 'Tempel API key (disimpan terenkripsi)', type: 'password', confirmLabel: 'Simpan' }); if (v) { try { await PUT(`/workspace/api-keys/${pr.provider}`, { key: v }); toast('API key disimpan'); loadKeys(); } catch (e) { apiFail(e); } } } }, pr.hasKey ? 'Ganti' : 'Tambah'),
        pr.hasKey ? h('button.btn.ghost.sm', { style: 'color:var(--red)', onclick: async () => { await DEL(`/workspace/api-keys/${pr.provider}`).catch(fail); loadKeys(); } }, 'Hapus') : null))));
    } catch (e) { keysBox.replaceChildren(errorState(e, loadKeys)); }
  }
  loadSessions(); loadHistory(); loadKeys();
  const del = h('button.btn.danger', { onclick: () => {
    const inp = h('input.input', { type: 'password', placeholder: 'Password Anda', autocomplete: 'current-password', autofocus: true });
    modal({ title: 'Hapus akun?', body: h('div', h('p.muted', 'Akun dijadwalkan dihapus. Data pribadi (chat, file, memory) dihapus permanen setelah 30 hari; catatan pembayaran disimpan sesuai kewajiban hukum. Anda akan langsung keluar.'), field('Konfirmasi dengan password', inp)),
      actions: [{ label: 'Batal' }, { label: 'Hapus akun saya', kind: 'danger', onClick: async (close) => { try { await POST('/account/delete', { password: inp.value }); close(); S.user = null; S.csrf = null; navigate('/'); toast('Akun dijadwalkan untuk dihapus.'); } catch (e) { fail(e); return false; } } }] });
  } }, 'Hapus akun saya');
  return h('div.page', h('div.page-h', h('div', h('h2', 'Security Settings'), h('p', 'Password, sesi login, API key, dan penghapusan akun.'))),
    h('div.col.gap-l', h('div.card', h('h3', 'Ubah password'), pw), twoFactorCard(), h('div.card', h('h3', 'Sesi aktif'), sessionsBox), h('div.card', h('h3', 'API key sendiri (BYOK)'), h('p.muted.small', 'Gunakan kunci milik Anda agar pemakaian ditagihkan ke penyedia langsung. Kunci tidak pernah ditampilkan kembali.'), keysBox),
      h('div.card', h('h3', 'Riwayat login'), historyBox), h('div.card', { style: 'border-color:rgba(255,93,115,.4)' }, h('h3', { style: 'color:var(--red)' }, 'Zona berbahaya'), h('p.muted', 'Menghapus akun bersifat permanen setelah masa tenggang 30 hari.'), del)));
}

// ---------------------------------------------------------------- help & support
export async function help() {
  const faqBox = h('div.faq'); const tickets = h('div'); const rootEl = h('div');
  const loadTickets = async () => { try { const { tickets: t } = await GET('/me/support/tickets'); tickets.replaceChildren(table([{ label: '#', render: (x) => `#${x.id}` }, { label: 'Subjek', key: 'subject' }, { label: 'Status', render: (x) => statusBadge(x.status) }, { label: 'Diperbarui', render: (x) => ago(x.updatedAt) },
    { label: '', render: (x) => h('button.btn.ghost.sm', { onclick: () => openTicket(x.id) }, 'Buka') }], t, { empty: 'Belum ada tiket' })); } catch (e) { tickets.replaceChildren(errorState(e, loadTickets)); } };
  async function openTicket(id) {
    const body = h('div', skeleton(4)); const m = modal({ title: `Tiket #${id}`, wide: true, body, actions: [{ label: 'Tutup' }] }); void m;
    const draw = async () => {
      try {
        const { ticket, replies } = await GET(`/me/support/tickets/${id}`); const reply = h('textarea.input', { rows: 3, placeholder: 'Tulis balasan…' });
        body.replaceChildren(h('div.row.between.mb', h('b', ticket.subject), statusBadge(ticket.status)), h('div.card.mb', { style: 'white-space:pre-wrap' }, ticket.message),
          ...replies.map((r) => h('div.card.mb', { style: r.staff ? 'border-color:var(--blue)' : '' }, h('div.xs.faint', `${r.staff ? 'Tim support' : 'Anda'} · ${dt(r.createdAt)}`), h('div', { style: 'white-space:pre-wrap' }, r.message))),
          ticket.status !== 'closed' ? h('div.col', reply, h('div.row', h('button.btn.primary', { onclick: (e) => busy(e.currentTarget, async () => { if (reply.value.trim()) { await POST(`/me/support/tickets/${id}/replies`, { message: reply.value.trim() }).catch(fail); draw(); loadTickets(); } }) }, 'Kirim balasan'), h('button.btn.ghost', { onclick: async () => { await POST(`/me/support/tickets/${id}/close`).catch(fail); draw(); loadTickets(); } }, 'Tutup tiket'))) : h('p.muted', 'Tiket ini sudah ditutup.'));
      } catch (e) { body.replaceChildren(errorState(e)); }
    };
    draw();
  }
  const form = h('form.col', { novalidate: true }, field('Subjek', h('input.input', { name: 'subject', required: true, maxlength: 200 })), field('Prioritas', h('select.input', { name: 'priority' }, [['normal', 'Normal'], ['low', 'Rendah'], ['high', 'Tinggi']].map(([v, l]) => h('option', { value: v }, l)))),
    field('Pesan', h('textarea.input', { name: 'message', rows: 5, required: true, placeholder: 'Jelaskan masalah Anda (min. 10 karakter). Sertakan nomor order bila terkait pembayaran.' })), h('div', h('button.btn.primary', { type: 'submit' }, 'Kirim tiket')));
  form.addEventListener('submit', (e) => { e.preventDefault(); busy(form.querySelector('button'), async () => { try { await POST('/me/support/tickets', Object.fromEntries(new FormData(form))); form.reset(); toast('Tiket dikirim'); loadTickets(); } catch (er) { formError(form, er); } }); });
  GET('/public/faqs').then(({ faqs }) => faqBox.replaceChildren(...faqs.map((f) => h('details', h('summary', f.question), h('p', f.answer))))).catch(() => {});
  loadTickets();
  rootEl.append(h('div.grid.g2', h('div.card', h('h3', 'Buat tiket support'), form), h('div.card', h('h3', 'FAQ'), faqBox)), h('h3', { style: 'margin:26px 0 12px' }, 'Tiket Anda'), tickets);
  return h('div.page', h('div.page-h', h('div', h('h2', 'Help & Support'), h('p', 'Butuh bantuan? Cek FAQ atau hubungi tim kami.'))), rootEl);
}
