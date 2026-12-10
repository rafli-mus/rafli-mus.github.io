// AI Chat: conversation list, streaming replies (SSE), markdown, model/mode controls, attachments, stop/regenerate/edit/export.
import { S, h, GET, POST, PATCH, DEL, api, stream, MODE_LABEL, toast, fail, modal, confirmDialog, promptDialog, navigate, onLeave, skeleton, errorState, debounce, copyText, download, bytes, initials, qs, menu, logout, canAdmin, toggleTheme, avatar, mustVerify, verifyBanner, verifyWarn, productSwitcher } from '../core.js';
import { mdEl, setMd } from '../md.js';
import { TOOLS } from './public.js';
// Kartu AI Tools: id preset → judul & ikon untuk chip alat aktif (hologram dibuka di halamannya sendiri).
const PRESETS = new Map(TOOLS.filter((x) => x[6] && x[0] !== 'voice').map((x) => [x[6], { icon: x[1], title: x[2] }]));

const SUGGEST = [['Bagaimana cara kerja internet?', 'Bagaimana cara kerja internet? Jelaskan dengan analogi sederhana.'], ['Kenapa langit berwarna biru?', 'Kenapa langit berwarna biru? Jelaskan singkat.'], ['Bagaimana menulis email profesional?', 'Bagaimana cara menulis email profesional untuk minta perpanjangan deadline? Beri contoh.'], ['Kenapa kode saya error?', 'Kenapa async function saya mengembalikan Promise pending?']];

const ICO = {"edit":"<path d=\"M12 20h9\"/><path d=\"M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z\"/>","search":"<circle cx=\"11\" cy=\"11\" r=\"7\"/><path d=\"m20 20-3.5-3.5\"/>","holo":"<circle cx=\"12\" cy=\"9\" r=\"4\"/><path d=\"M5 21a7 7 0 0 1 14 0\"/><path d=\"M3 9h2M19 9h2\"/>","folder":"<path d=\"M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z\"/>","file":"<path d=\"M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8Z\"/><path d=\"M14 3v5h5\"/>","gear":"<circle cx=\"12\" cy=\"12\" r=\"3\"/><path d=\"M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z\"/>","star":"<path d=\"m12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9Z\"/>","chart":"<path d=\"M3 3v18h18\"/><path d=\"M7 15l4-4 3 3 5-6\"/>","receipt":"<path d=\"M5 3h14v18l-3-2-2 2-2-2-2 2-2-2-3 2Z\"/><path d=\"M9 8h6M9 12h6\"/>","bell":"<path d=\"M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9\"/><path d=\"M10.3 21a1.9 1.9 0 0 0 3.4 0\"/>","help":"<circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M12 17h.01\"/>","shield":"<path d=\"M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z\"/>","theme":"<circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"M12 3v18a9 9 0 0 0 0-18Z\" fill=\"currentColor\"/>","out":"<path d=\"M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4\"/><path d=\"m16 17 5-5-5-5M21 12H9\"/>"};
const ico = (n) => { const sp = h('span.ic'); sp.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ICO[n]}</svg>`; return sp; };
ICO.globe = '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>';
const mi = (n, t) => h('span.mi', ico(n), h('span', t));
// Label kecil di atas jawaban: alat yang dipilih otomatis (+ pencarian web bila dipakai)
const toolTag = (t) => h('div.tool-tag', { title: 'Alat dipilih otomatis oleh HoWhy' }, h('i'), t.label, t.web ? ' · cari di web' : '');
const LEVEL_LABEL = { fast: 'Cepat', smart: 'Pintar', deep: 'Mendalam' };
export async function chatPage(ctx) {
  const st = { convId: ctx.params.id || null, conv: null, messages: [], models: [], plan: 'FREE', modelId: null, mode: 'auto', temperature: 0.7,
    webSearch: false, deepResearch: false, imageGen: false, files: [], sending: false, abort: null, list: [], listQ: '', listLoaded: false };
  let ent = null; const guest = !S.user;
  if (!guest) try {
    const [mods, ov] = await Promise.all([GET('/chat/models'), GET('/billing/overview')]);
    st.models = mods.models; st.plan = mods.plan; ent = Object.fromEntries(ov.quotas.map((q) => [q.feature, q]));
    st.modelId = (st.models.find((m) => m.isDefault && !m.locked && m.configured) || st.models.find((m) => !m.locked && m.configured) || {}).id || null;
  } catch (e) { return h('div.page', errorState(e, () => navigate(HW.path() + HW.search()))); }

  // ----- DOM
  const list = h('div.chat-list'); const msgsIn = h('div.msgs-in'); const msgsEl = h('div.msgs', msgsIn); const head = h('div.chat-head');
  const ta = h('textarea', { rows: 1, spellcheck: 'false', autocorrect: 'off', autocapitalize: 'sentences', 'data-gramm': 'false', 'data-gramm_editor': 'false', 'data-enable-grammarly': 'false', 'writingsuggestions': 'false', placeholder: 'Tanya HoWhy', 'aria-label': 'Pesan' });
  const chips = h('div.row.wrap'); const sendBtn = h('button.btn.primary.icon.send', { type: 'button', 'aria-label': 'Kirim', title: 'Kirim' }, '➤');
  const fileIn = h('input', { type: 'file', class: 'hidden', accept: '.pdf,.docx,.pptx,.xlsx,.zip,.txt,.md,.csv,.json,.log,.xml,.yml,.yaml,.css,.js,.ts,.jsx,.tsx,.py,.php,.java,.c,.h,.cpp,.cs,.go,.rs,.rb,.kt,.swift,.sql,.sh,.ini,.tex,.png,.jpg,.jpeg,.webp,.gif' });
  const tools = h('div.comp-row'); const sugHost = h('div.sug-host'); const plusHost = h('div.comp-plus'); const subRow = h('div.comp-sub');
  const logo = S.settings['platform.logo'] ? '/api/v1/public/branding/logo' : '/demo/howhy/img/howhy-logo.svg';
  const searchIn = h('input.input.side-search', { type: 'search', placeholder: 'Cari percakapan…', 'aria-label': 'Cari percakapan', hidden: true, oninput: debounce((e) => { st.listQ = e.target.value.trim(); loadList(); }, 300) });
  const link = (href, ic, label, spa = true) => h('a.side-link', { href, ...(spa ? { 'data-link': '' } : {}) }, ico(ic), label);
  const userBtn = guest ? h('div.side-guest', h('p', 'Masuk untuk menyimpan percakapan dan mengirim pesan.'), h('a.btn.primary.block', { href: `/login?next=${encodeURIComponent('/app/chat')}`, 'data-link': '' }, 'Masuk'), h('a.btn.block', { href: '/register', 'data-link': '' }, 'Daftar gratis')) : menu(h('button.side-user', { type: 'button', 'aria-label': 'Menu akun' }, avatar(), h('span.nm', S.user.name), h('span.ch', '⋯')), [
    { href: '/app/settings', label: mi('gear', 'Pengaturan') }, { href: '/app/subscription', label: mi('star', 'Langganan') }, { href: '/app/usage', label: mi('chart', 'Penggunaan & kuota') }, { href: '/app/billing', label: mi('receipt', 'Riwayat tagihan') },
    { href: '/app/notifications', label: mi('bell', 'Notifikasi') }, { href: '/app/help', label: mi('help', 'Bantuan') }, ...(canAdmin() ? [{ href: '/admin', label: mi('shield', 'Admin panel') }] : []), { sep: true },
    { label: mi('theme', 'Ganti tema'), onClick: toggleTheme }, { label: mi('globe', window.HoWhyI18n?.lang === 'en' ? 'Bahasa Indonesia' : 'English'), onClick: async () => { const next = window.HoWhyI18n?.lang === 'en' ? 'id' : 'en'; try { await PATCH('/account/profile', { locale: next === 'en' ? 'en-US' : 'id-ID' }); } catch { /* tetap ganti */ } window.HoWhyI18n?.set(next, { source: 'account' }); } }, { label: mi('out', 'Keluar'), onClick: logout }]);
  if (!guest) userBtn.querySelector('.menu-pop').prepend(h('div.mp-head', S.user.email || ''));
  const side = h('aside.chat-side',
    h('div.side-brand', h('a', { href: S.user ? '/app/chat' : '/', 'data-link': '', class: 'brand' }, h('img', { src: logo, alt: '' }), h('span', (S.settings['platform.name'] || 'HoWhy AI').split(' ')[0]))),
    h('div.side-nav', h('button.side-link.new', { type: 'button', onclick: () => newChat() }, ico('edit'), 'Percakapan baru'),
      h('button.side-link', { type: 'button', onclick: () => { searchIn.hidden = !searchIn.hidden; if (!searchIn.hidden) searchIn.focus(); else if (st.listQ) { searchIn.value = ''; st.listQ = ''; loadList(); } } }, ico('search'), 'Cari'), searchIn,
      guest ? null : h('div.side-prod', productSwitcher({ current: 'chat', align: 'left' }), h('span.small.muted', 'Produk HoWhy')), link('/hologram', 'holo', 'Hologram', false), link('/app/scholar', 'edit', 'Scholar'), link('/app/projects', 'folder', 'Proyek'), link('/app/files', 'file', 'File')),
    h('div.side-label', 'Terbaru'), list, h('div.side-foot', userBtn));
  const scrim = h('div.scrim.hidden', { style: 'z-index:57', onclick: () => toggleSide(false) });
  const toggleSide = (o) => { side.classList.toggle('open', o); scrim.classList.toggle('hidden', !o); };
  // Kanvas: panel samping untuk mengedit jawaban dan memintanya direvisi.
  const canvasText = h('textarea.canvas-text', { spellcheck: 'false', 'aria-label': 'Isi kanvas' });
  const canvasAsk = h('input.input', { placeholder: 'Minta perubahan, mis. buat lebih singkat', 'aria-label': 'Instruksi revisi', onkeydown: (e) => { if (e.key === 'Enter') { e.preventDefault(); reviseCanvas(); } } });
  const canvas = h('aside.canvas', { hidden: true, 'aria-label': 'Kanvas' },
    h('div.canvas-head', h('b', 'Kanvas'), h('div.row', h('button.btn.ghost.sm', { type: 'button', onclick: () => copyText(canvasText.value) }, 'Salin'), h('button.btn.ghost.sm', { type: 'button', onclick: () => download('kanvas.md', new Blob([canvasText.value], { type: 'text/markdown' })) }, 'Unduh'), h('button.btn.ghost.sm', { type: 'button', 'aria-label': 'Tutup kanvas', onclick: () => toggleCanvas(false) }, '✕'))),
    canvasText, h('div.canvas-foot', canvasAsk, h('button.btn.primary.sm', { type: 'button', onclick: () => reviseCanvas() }, 'Revisi')));
  const toggleCanvas = (open) => { canvas.hidden = !open; root.classList.toggle('has-canvas', open); };
  const openCanvas = (text) => { canvasText.value = text; toggleCanvas(true); canvasText.focus(); };
  async function reviseCanvas() {
    const ask = canvasAsk.value.trim(); if (!ask || st.sending || !st.convId) return;
    const content = `Perbarui dokumen berikut sesuai instruksi. Balas HANYA dengan dokumen lengkap hasil revisi, tanpa penjelasan.\n\nInstruksi: ${ask}\n\n<dokumen>\n${canvasText.value}\n</dokumen>`;
    if (content.length > 8000) { toast('Dokumen terlalu panjang untuk direvisi sekaligus.', 'warn'); return; }
    canvasAsk.value = '';
    await run(`/chat/conversations/${st.convId}/messages`, { content, temperature: st.temperature, mode: sendMode() }, { userText: `Revisi kanvas: ${ask}` });
    const last = st.messages.at(-1); if (last?.role === 'assistant' && last.content) canvasText.value = last.content;
  }
  const root = h('div.chat', canvas, side, scrim, h('section.chat-main', head, mustVerify() ? verifyBanner() : null, msgsEl, h('div.composer', h('div.composer-in', h('div.comp-box', chips, h('div.comp-line', plusHost, ta, tools)), subRow, sugHost, h('div.xs.faint.center.disclaimer', { style: 'margin-top:6px' }, 'HoWhy dapat keliru. Periksa informasi penting.')))));

  // ----- helpers
  const scroll = (force) => { const near = msgsEl.scrollHeight - msgsEl.scrollTop - msgsEl.clientHeight < 140; if (force || near) msgsEl.scrollTop = msgsEl.scrollHeight; };
  const grow = () => { ta.style.height = 'auto'; ta.style.height = `${Math.min(200, ta.scrollHeight)}px`; };
  ta.addEventListener('input', grow);
  ta.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); send(); } });
  sendBtn.addEventListener('click', () => (st.sending ? stop() : send()));

  async function loadList() {
    try {
      const r = await GET(`/chat/conversations${qs({ limit: 50, q: st.listQ, mode: 'all' })}`); st.list = r.conversations; st.listLoaded = true; drawList();
    } catch (e) { list.replaceChildren(errorState(e, loadList)); }
  }
  function drawList() {
    list.replaceChildren(st.list.length ? st.list.map((c) => h(`div.conv${c.id === st.convId ? '.on' : ''}`, { onclick: () => { toggleSide(false); open(c.id); } },
      h('span.t', c.isPinned ? '📌 ' : '', c.mode === 'voice' ? '🎙 ' : '', c.title), h('span.acts', h('button', { title: 'Ganti nama', onclick: async (e) => { e.stopPropagation(); const v = await promptDialog({ title: 'Ganti nama', label: 'Judul percakapan', value: c.title }); if (v) { await PATCH(`/chat/conversations/${c.id}`, { title: v }).catch(fail); if (c.id === st.convId && st.conv) { st.conv.title = v; drawHead(); } loadList(); } } }, '✎'),
        h('button', { title: 'Arsipkan', onclick: async (e) => { e.stopPropagation(); await PATCH(`/chat/conversations/${c.id}`, { isArchived: true }).catch(fail); if (c.id === st.convId) newChat(); else loadList(); } }, '▣'),
        h('button', { title: 'Hapus', onclick: async (e) => { e.stopPropagation(); if (await confirmDialog({ title: 'Hapus percakapan?', message: `"${c.title}" akan dihapus permanen.`, danger: true, confirmLabel: 'Hapus' })) { await DEL(`/chat/conversations/${c.id}`).catch(fail); if (c.id === st.convId) newChat(); else loadList(); } } }, '🗑')))) : h('p.small.faint.center', { style: 'padding:20px' }, st.listQ ? 'Tidak ada hasil' : 'Belum ada percakapan'));
  }
  const pushUrl = (id) => HW.go(id ? `/app/chat/${id}` : '/app/chat', true);

  function drawHead() {
    head.replaceChildren(h('button.btn.ghost.icon.side-toggle', { 'aria-label': 'Daftar percakapan', onclick: () => toggleSide(true) }, '☰'), h('b.grow', { style: 'overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:80px' }, st.convId ? (st.conv?.title || 'Percakapan baru') : ''),
      st.convId ? h('button.btn.ghost.sm', { onclick: shareDialog }, 'Bagikan') : null, st.convId ? h('button.btn.ghost.sm', { onclick: exportDialog }, 'Ekspor') : null);
    if (st.toolsDrawn) drawTools();
  }
  function tempDialog() {
    const out = h('b', String(st.temperature)); const r = h('input', { type: 'range', min: 0, max: 1.5, step: 0.1, value: st.temperature, style: 'width:100%', oninput: () => { out.textContent = r.value; } });
    modal({ title: 'Kreativitas (temperature)', body: h('div', h('p.muted.small', 'Rendah = fokus dan konsisten. Tinggi = lebih kreatif dan bervariasi.'), r, h('div.row.between.small.muted', h('span', '0 Presisi'), out, h('span', '1.5 Kreatif'))),
      actions: [{ label: 'Batal' }, { label: 'Terapkan', kind: 'primary', onClick: async (close) => { st.temperature = +r.value; if (st.convId) await PATCH(`/chat/conversations/${st.convId}`, { settings: { temperature: st.temperature } }).catch(() => {}); drawHead(); close(); } }] });
  }
  async function shareDialog() {
    let url; try { ({ url } = await POST(`/chat/conversations/${st.convId}/share`)); } catch (e) { fail(e); return; }
    modal({ title: 'Bagikan percakapan', body: h('div.col', h('p.muted.small', 'Siapa pun yang punya link ini bisa membaca percakapan sampai pesan terakhir saat ini, tanpa perlu login. Pesan berikutnya tetap pribadi.'),
      h('div.share-link', h('input.input', { value: url, readonly: true, 'aria-label': 'Link percakapan', onfocus: (e) => e.target.select() }), h('button.btn.primary', { type: 'button', onclick: () => copyText(url) }, 'Salin'))),
      actions: [{ label: 'Hentikan berbagi', onClick: async (close) => { try { await DEL(`/chat/conversations/${st.convId}/share`); toast('Link dihentikan.'); close(); } catch (e) { fail(e); } } }, { label: 'Tutup' }] });
  }
  function exportDialog() {
    modal({ title: 'Ekspor percakapan', body: h('div.col', ['md', 'txt', 'json'].map((f) => h('button.btn', { onclick: async (e) => { try { const res = await api('GET', `/chat/conversations/${st.convId}/export?format=${f}`, undefined, { raw: true }); download(`${(st.conv?.title || 'chat').slice(0, 40)}.${f}`, await res.blob()); e.target.closest('.overlay').remove(); } catch (er) { fail(er); } } }, `Unduh .${f}`))), actions: [{ label: 'Tutup' }] });
  }

  function drawTools() {
    const ws = ent?.web_search; const dr = ent?.deep_research;
    const tog = (label, key, quota, tip) => {
      const unavailable = !quota?.enabled; const b = h(`button.chip.tog${st[key] ? '.on' : ''}`, { type: 'button', title: unavailable ? `${tip} — tidak tersedia di paket ${st.plan}` : tip,
        onclick: () => { if (unavailable) { toast(`${label} tersedia di paket yang lebih tinggi.`, 'warn'); return; } st[key] = !st[key]; if (key === 'deepResearch' && st[key]) { st.webSearch = true; } drawTools(); } }, unavailable ? '🔒 ' : '', label); return b;
    };
    st.toolsDrawn = true;
    plusHost.replaceChildren(h('button.btn.ghost.icon.plus', { type: 'button', title: 'Lampirkan file', 'aria-label': 'Lampirkan file', onclick: () => (guest ? navigate(`/login?next=${encodeURIComponent('/app/chat')}`) : fileIn.click()) }, '+'), fileIn);
    tools.replaceChildren(guest ? '' : h('span.brain-pill', 'HoWhy Otomatis'), sendBtn);
    const presetChip = st.preset && PRESETS.has(st.preset) ? h('button.chip.tog.on', { type: 'button', title: 'Alat aktif — klik untuk kembali ke HoWhy Otomatis', onclick: () => { st.preset = null; drawTools(); } }, `${PRESETS.get(st.preset).icon} ${PRESETS.get(st.preset).title} ✕`) : null;
    const modeChip = st.mode !== 'auto' ? h('button.chip.tog.on', { type: 'button', title: 'Klik untuk kembali ke mode otomatis', onclick: () => { st.mode = 'auto'; drawTools(); } }, `${MODE_LABEL[st.mode] || st.mode} ✕`) : null;
    if (guest) subRow.replaceChildren(); else subRow.replaceChildren(...[...(S.caps?.search ? [tog('◎ Web', 'webSearch', ws, 'Cari di web dan sertakan sumber'), tog('◇ Riset', 'deepResearch', dr, 'Riset mendalam dengan sumber bernomor')] : []), S.caps?.image ? tog('▧ Gambar', 'imageGen', ent?.image_generation, 'Buat gambar dari tulisanmu') : null, presetChip, modeChip].filter(Boolean));
    sendBtn.textContent = st.sending ? '■' : '➤'; sendBtn.title = st.sending ? 'Hentikan' : 'Kirim'; sendBtn.setAttribute('aria-label', sendBtn.title);
    chips.replaceChildren(...st.files.map((f, i) => h('span.chip', f.status === 'uploading' ? h('span.spinner') : '📄', ` ${f.name} `, h('span.faint', bytes(f.size || 0)), h('button', { 'aria-label': 'Hapus lampiran', onclick: () => { st.files.splice(i, 1); drawTools(); } }, '✕'))));
  }
  fileIn.addEventListener('change', async () => {
    const file = fileIn.files[0]; fileIn.value = ''; if (!file) return;
    const item = { name: file.name, size: file.size, status: 'uploading' }; st.files.push(item); drawTools();
    const fd = new FormData(); fd.append('file', file);
    try { const r = await api('POST', '/workspace/files', fd); Object.assign(item, { id: r.file.id, status: 'ready', kind: r.file.kind }); }
    catch (e) { st.files.splice(st.files.indexOf(item), 1); if (e.details?.upgrade) toast(h('span', e.message, ' ', h('a', { href: '/app/subscription', 'data-link': '' }, 'Upgrade →')), 'warn', 8000); else fail(e); }
    drawTools();
  });

  // ----- messages
  // Jawaban hologram tersimpan dengan penanda [[DETAIL]]/[[CHAT]]; di chat cukup ditampilkan sebagai teks biasa.
  const cleanVoice = (t) => (st.conv?.mode === 'voice' ? String(t || '').replace(/\[\[CHAT\]\]/gi, '').replace(/\s*\[\[DETAIL\]\]\s*/gi, '\n\n').trim() : (t || ''));
  // Percakapan hologram yang diteruskan di chat dijawab dengan gaya chat, bukan gaya ucapan.
  const sendMode = () => (st.conv?.mode === 'voice' && st.mode === 'auto' ? 'chat' : st.mode);
  function msgNode(m, i) {
    if (m.role === 'user') {
      return h('div.msg.user', { 'data-id': m.id }, h('div.av', initials(S.user?.name || 'Kamu')), h('div.body', m.attachments?.length ? h('div.row.wrap', { style: 'margin-bottom:6px' }, m.attachments.map((a) => h('span.chip', `📄 ${a.name}`))) : null,
        h('div.bubble', m.content), h('div.tools', h('button', { onclick: () => copyText(m.content) }, 'Salin'), h('button', { disabled: st.sending, onclick: () => editMsg(m) }, 'Edit'))));
    }
    const meta = m.meta || {}; const shown = cleanVoice(m.content);
    const fileUrl = meta.image ? `/api/v1/workspace/files/${encodeURIComponent(meta.image.id)}/download` : null;
    const md = meta.image ? h('a', { href: `${fileUrl}?inline=1`, target: '_blank', rel: 'noopener' }, h('img.gen-img', { src: `${fileUrl}?inline=1`, alt: 'Gambar buatan AI', loading: 'lazy' })) : mdEl(shown);
    const last = i === st.messages.length - 1; const real = typeof m.id === 'number';
    // Penilaian jawaban: klik lagi untuk membatalkan.
    const rate = (v) => async (e) => { const next = m.rating === v ? 0 : v; try { await POST(`/chat/messages/${m.id}/feedback`, { rating: next }); m.rating = next || undefined; e.target.closest('.tools').querySelectorAll('.rate').forEach((b) => b.classList.toggle('on', Number(b.dataset.v) === m.rating)); if (next) toast(next > 0 ? 'Terima kasih atas penilaiannya' : 'Terima kasih, masukanmu kami catat'); } catch (er) { fail(er); } };
    const check = meta.verification?.selfCheck;
    return h('div.msg.assistant', { 'data-id': m.id }, h('div.av', 'A'), h('div.body', meta.tool ? toolTag(meta.tool) : null, md, m.status === 'stopped' ? h('div.xs.faint', '— dihentikan —') : null,
      meta.sources?.length ? h('div.sources', meta.sources.map((s, n) => h('a', { href: s.url, target: '_blank', rel: 'noopener noreferrer nofollow', title: s.title }, `[${n + 1}] ${s.title || s.url}`))) : null,
      check?.ok === false && check.issues?.length ? h('div.xs.faint.check-note', { role: 'note' }, 'Pemeriksaan otomatis menemukan kemungkinan masalah: ', check.issues.join('; ')) : null,
      // Cek Fakta: vonis yang tidak didukung sumber bernomor ditandai jelas (teks jawaban tidak diubah).
      meta.factCheck ? h('div.xs.check-note', { role: 'note' }, meta.factCheck.verdict ? `Vonis: ${meta.factCheck.verdict}` : 'Vonis tidak terbaca',
        meta.factCheck.supported ? ` · didukung ${meta.factCheck.cited.length} sumber` : ' · ⚠ belum didukung sumber yang valid', meta.factCheck.searched ? '' : ' · tanpa pencarian web') : null,
      // Usulan memori dari jawaban: tidak pernah disimpan tanpa persetujuan pengguna.
      meta.memoryProposals?.length ? h('div.mem-proposals', meta.memoryProposals.map((p) => { const row = h('div.mem-prop', h('span.small', `Ingat: “${p}”?`), h('button.btn.ghost.sm', { type: 'button', onclick: async () => { try { await POST('/workspace/memories', { content: p, ...(st.convId ? { conversationId: st.convId } : {}) }); row.replaceChildren(h('span.small.muted', 'Disimpan ke memori ✓')); } catch (er) { fail(er); } } }, 'Simpan'), h('button.btn.ghost.sm', { type: 'button', onclick: () => row.remove() }, 'Abaikan')); return row; })) : null,
      h('div.tools', meta.image ? h('a', { href: fileUrl, download: meta.image.name }, h('button', { type: 'button' }, 'Unduh')) : h('button', { onclick: () => copyText(shown) }, 'Salin'), meta.image ? null : h('button', { onclick: () => openCanvas(shown) }, 'Kanvas'), last ? h('button', { disabled: st.sending, onclick: regenerate }, 'Buat ulang') : null,
        real ? h('button.rate', { type: 'button', class: m.rating === 1 ? 'rate on' : 'rate', 'data-v': '1', title: 'Jawaban membantu', 'aria-label': 'Jawaban membantu', onclick: rate(1) }, '👍') : null,
        real ? h('button.rate', { type: 'button', class: m.rating === -1 ? 'rate on' : 'rate', 'data-v': '-1', title: 'Jawaban kurang membantu', 'aria-label': 'Jawaban kurang membantu', onclick: rate(-1) }, '👎') : null),
      last && meta.suggestions?.length ? h('div.follow-ups', meta.suggestions.map((q) => h('button.chip', { type: 'button', disabled: st.sending, onclick: () => { ta.value = q; grow(); send(); } }, q))) : null,
      (m.tokensIn || m.tokensOut) ? h('div.meta', `HoWhy${LEVEL_LABEL[meta.brain?.level] ? ` · ${LEVEL_LABEL[meta.brain.level]}` : ''}`) : null));
  }
  function drawMessages() {
    if (!st.messages.length) {
      root.classList.add('is-empty');
      msgsIn.replaceChildren(h('div.hello', h('h2', h('img.hw-mark', { src: logo, alt: '' }), h('span', guest ? 'Halo, apa kabar?' : `Halo, ${S.user.name}`)),
        void 0));
      sugHost.replaceChildren(!guest && !st.models.some((m) => !m.locked && m.configured) ? h('p.hw-note', 'Otak AI belum aktif — admin perlu memasang API key di panel admin.') : '', h('div.suggest', { hidden: true }, SUGGEST.map(([t, p]) => h('button', { onclick: () => { ta.value = p; grow(); ta.focus(); } }, h('b', t), h('div.small.muted', { style: 'margin-top:4px' }, p)))));
      return;
    }
    root.classList.remove('is-empty'); sugHost.replaceChildren(); msgsIn.replaceChildren(...st.messages.map(msgNode));
  }

  async function open(id) {
    if (st.sending) { toast('Tunggu balasan selesai atau hentikan dulu.', 'warn'); return; }
    st.convId = id; st.files = []; pushUrl(id); drawList(); msgsIn.replaceChildren(skeleton(5, 40));
    try {
      const r = await GET(`/chat/conversations/${id}`); st.conv = r.conversation; st.messages = r.messages; st.mode = 'auto'; if (r.conversation.modelId && st.models.some((m) => m.id === r.conversation.modelId && !m.locked)) st.modelId = r.conversation.modelId; st.temperature = r.conversation.settings?.temperature ?? 0.7;
      drawHead(); drawTools(); drawMessages(); scroll(true);
    } catch (e) { msgsIn.replaceChildren(errorState(e, () => open(id))); if (e.status === 404) { st.convId = null; pushUrl(null); } }
  }
  function newChat() { if (st.sending) { toast('Tunggu balasan selesai atau hentikan dulu.', 'warn'); return; } st.convId = null; st.conv = null; st.mode = 'auto'; st.preset = null; st.messages = []; st.files = []; pushUrl(null); drawHead(); drawTools(); drawMessages(); drawList(); toggleSide(false); ta.focus(); }

  async function ensureConv() {
    if (st.convId) return st.convId;
    const { conversation } = await POST('/chat/conversations', { mode: 'chat' });
    st.convId = conversation.id; st.conv = conversation; pushUrl(conversation.id); return conversation.id;
  }
  function setSending(v) { st.sending = v; ta.disabled = false; drawTools(); document.querySelectorAll('.msg .tools button').forEach((b) => { if (/Edit|Buat ulang/.test(b.textContent)) b.disabled = v; }); }

  // Shared streaming driver for send / regenerate / edit.
  async function run(path, body, { userText, optimistic = true, replaceFrom } = {}) {
    st.sending = true; st.abort = new AbortController(); root.classList.add('thinking');
    let aNode; let aMd; let text = ''; let raf = 0; let status = null; let sources = null; let finished = false; let failure = null;
    const retryable = (code) => !['quota_exceeded', 'feature_unavailable', 'model_locked', 'email_unverified', 'validation', 'bad_request', 'not_found', 'busy'].includes(code);
    // Galat 'network' = permintaan tidak sampai ke server, jadi pesannya belum tersimpan: Coba lagi mengirim ulang permintaan yang
    // sama persis. Tanpa ini, regenerate menjawab ulang pesan SEBELUMNYA dan pertanyaan pengguna hilang (uji antarmuka S6, 12 Nov 2026).
    const again = (code) => (code === 'network' ? () => run(path, body, { userText, optimistic: !st.messages.some((m) => m.id === 'tmp-u'), replaceFrom }) : retry);
    const withRetry = (node, code) => (retryable(code) ? h('div', node, h('button.btn.ghost.sm', { type: 'button', style: 'margin-top:8px', onclick: (e) => { e.target.closest('.msg')?.remove(); again(code)(); } }, 'Coba lagi')) : node);
    const showFail = (node, code) => { failure = withRetry(node, code); aMd.replaceWith(failure); };
    if (optimistic && userText != null) { if (!st.messages.length) { msgsIn.replaceChildren(); root.classList.remove('is-empty'); } st.messages.push({ id: 'tmp-u', role: 'user', content: userText, attachments: st.files.filter((f) => f.id).map((f) => ({ name: f.name })), meta: {} }); msgsIn.append(msgNode(st.messages.at(-1), st.messages.length - 1)); }
    aMd = mdEl(''); const stat = h('div.small.muted', h('span.typing', h('i'), h('i'), h('i')));
    aNode = h('div.msg.assistant', h('div.av', 'A'), h('div.body', stat, aMd)); msgsIn.append(aNode); scroll(true); setSending(true);
    const paint = () => { raf = 0; setMd(aMd, text); scroll(false); };
    try {
      await stream(path, body, {
        start: (d) => { if (d.conversationId && !st.convId) st.convId = d.conversationId; if (d.tool) aNode.querySelector('.body').prepend(toolTag(d.tool)); },
        status: (d) => { status = d.text; stat.replaceChildren(h('span.typing', h('i'), h('i'), h('i')), ` ${status}`); },
        sources: (d) => { sources = d.sources; },
        tool: (d) => { const label = { web_search: 'Mencari di web', read_url: 'Membaca link', calc: 'Menghitung', read_document: 'Membaca dokumen', table_stats: 'Menghitung tabel', remember: 'Mencatat usulan memori' }[d.name] || 'Memakai alat'; if (!text) stat.replaceChildren(h('span.typing', h('i'), h('i'), h('i')), ` ${label}${d.status === 'error' ? ' (gagal, lanjut)' : ''}…`); },
        fallback: (d) => { if (!text) stat.replaceChildren(h('span.typing', h('i'), h('i'), h('i')), ` Beralih ke ${d.to}…`); },
        delta: (d) => { if (!text) stat.remove(); text += d.text; if (!raf) raf = requestAnimationFrame(paint); },
        done: () => { finished = true; }, stopped: () => { finished = true; },
        error: (d) => { finished = true; stat.remove(); showFail(h('div.alert.bad', { role: 'alert' }, d.message || 'Terjadi kesalahan', d.details?.upgrade ? [' ', h('a', { href: '/app/subscription', 'data-link': '' }, 'Upgrade →')] : null), d.code); },
      }, st.abort.signal);
    } catch (e) {
      stat.remove();
      if (e.code === 'email_unverified') { if (S.user) S.user.mustVerify = true; verifyWarn(); }
      if (e.name !== 'AbortError') { showFail(h('div.alert.bad', { role: 'alert' }, e.message, e.details?.upgrade || e.code === 'quota_exceeded' || e.code === 'feature_unavailable' ? [' ', h('a', { href: '/app/subscription', 'data-link': '' }, 'Upgrade paket →')] : null), e.code); if (e.status === 401) return; }
    } finally {
      if (raf) cancelAnimationFrame(raf); if (text) setMd(aMd, text); root.classList.remove('thinking');
      st.sending = false; st.abort = null; void finished; void sources; void replaceFrom;
      // Reload persisted messages so ids/meta (sources, tokens) are accurate and Edit/Regenerate use real ids.
      try { const r = await GET(`/chat/conversations/${st.convId}`); st.conv = r.conversation; st.messages = r.messages; drawMessages(); drawHead();
        // Gagal berarti tidak ada jawaban tersimpan, jadi pesan errornya dipasang lagi setelah percakapan dimuat ulang.
        if (failure) msgsIn.append(h('div.msg.assistant', h('div.av', 'A'), h('div.body', failure)));
        scroll(true); } catch { aNode.querySelector('.tools')?.remove(); }
      drawTools(); loadList(); refreshQuota();
    }
  }
  async function refreshQuota() { try { const ov = await GET('/billing/overview'); ent = Object.fromEntries(ov.quotas.map((q) => [q.feature, q])); drawTools(); } catch { /* ignore */ } }

  async function send() {
    const content = ta.value.trim(); if (st.sending) return; if (!content && !st.files.length) return;
    if (guest) { toast('Masuk dulu untuk mengirim pesan — pertanyaanmu tetap tersimpan.', 'warn'); navigate(`/login?next=${encodeURIComponent(`/app/chat?prompt=${encodeURIComponent(content)}`)}`); return; }
    if (mustVerify()) { verifyWarn(); return; } // pesan tetap di kotak ketik
    if (st.files.some((f) => f.status === 'uploading')) { toast('Tunggu upload selesai.', 'warn'); return; }
    if (!st.modelId) { toast('Belum ada model AI yang tersedia. Hubungi admin.', 'err'); return; }
    let id; try { id = await ensureConv(); } catch (e) { fail(e); return; }
    const body = { content, temperature: st.temperature, mode: sendMode(), ...(st.imageGen ? { imageGen: true } : {}), ...(st.webSearch ? { webSearch: true } : {}), ...(st.deepResearch ? { deepResearch: true } : {}), ...(st.preset ? { preset: st.preset } : {}), ...(st.files.length ? { fileIds: st.files.filter((f) => f.id).map((f) => f.id) } : {}) };
    const files = st.files; st.files = []; st.imageGen = false; ta.value = ''; grow(); if (!st.conv?.title || st.conv.title === 'Percakapan baru') { /* title is generated server-side after first message */ }
    drawHead(); await run(`/chat/conversations/${id}/messages`, body, { userText: content || `(${files.length} file)` });
  }
  async function stop() { try { if (st.convId) await POST(`/chat/conversations/${st.convId}/stop`); } catch { /* ignore */ } setTimeout(() => st.abort?.abort(), 1500); }
  async function regenerate() { if (st.sending) return; const last = st.messages.pop(); drawMessages(); await run(`/chat/conversations/${st.convId}/regenerate`, { temperature: st.temperature, mode: sendMode(), ...(last?.meta?.image ? { imageGen: true } : {}), ...(st.preset ? { preset: st.preset } : {}) }, { optimistic: false }); }
  // Coba lagi setelah gagal: pesan pengguna sudah tersimpan, jadi cukup minta jawaban ulang tanpa menghapus apa pun di layar.
  async function retry() { if (st.sending || !st.convId) return; await run(`/chat/conversations/${st.convId}/regenerate`, { temperature: st.temperature, mode: sendMode(), ...(st.preset ? { preset: st.preset } : {}) }, { optimistic: false }); }
  async function editMsg(m) {
    const v = await promptDialog({ title: 'Edit pesan', label: 'Pesan akan dikirim ulang dan balasan sesudahnya diganti', value: m.content, multiline: true, confirmLabel: 'Kirim ulang' }); if (!v) return;
    const idx = st.messages.findIndex((x) => x.id === m.id); st.messages = st.messages.slice(0, idx); drawMessages();
    await run(`/chat/conversations/${st.convId}/messages`, { content: v, editMessageId: m.id, temperature: st.temperature, mode: sendMode() }, { userText: v });
  }

  // Kartu AI Tools membuka chat dengan alatnya sudah aktif.
  function applyTool(t) {
    if (guest || !t || t === 'chat') return;
    if (t === 'web' || t === 'research') {
      const name = t === 'web' ? 'Pencarian web' : 'Deep Research';
      if (!ent?.[t === 'web' ? 'web_search' : 'deep_research']?.enabled) { toast(`${name} tersedia di paket yang lebih tinggi.`, 'warn'); return; }
      if (!S.caps?.search) { toast(`${name} belum diaktifkan di server ini.`, 'warn'); return; }
      st.webSearch = true; st.deepResearch = t === 'research'; drawTools(); return;
    }
    if (t === 'image') {
      if (!ent?.image_generation?.enabled) { toast('Buat gambar tersedia di paket yang lebih tinggi.', 'warn'); return; }
      if (!S.caps?.image) { toast('Buat gambar belum diaktifkan di server ini.', 'warn'); return; }
      st.imageGen = true; drawTools(); return;
    }
    if (MODE_LABEL[t]) { st.mode = t; drawTools(); }
  }

  // ----- boot
  drawHead(); drawTools(); drawMessages(); if (guest) list.replaceChildren(h('p.small.faint', { style: 'padding:10px' }, 'Riwayat chat muncul setelah masuk.')); else loadList();
  if (st.convId) open(st.convId);
  else if (ctx.query.prompt) { ta.value = ctx.query.prompt; grow(); applyTool(ctx.query.tool); if (!guest && PRESETS.has(ctx.query.preset)) { st.preset = ctx.query.preset; drawTools(); } }
  setTimeout(() => { grow(); ta.focus(); }, 50); // tinggi baru bisa dihitung setelah halaman terpasang
  onLeave(() => { if (st.sending) st.abort?.abort(); });
  ctx.keepScroll = true;
  return root;
}
