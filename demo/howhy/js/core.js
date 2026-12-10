// Core helpers: DOM builder, API client, router, toasts/modals, formatters. No dependencies, no inline scripts (strict CSP).
export const S = { user: null, settings: {}, caps: {}, csrf: null, unread: 0 };

// ---------------------------------------------------------------- DOM
// Make append/prepend/replaceChildren tolerant: nested arrays are flattened and null/false are skipped (instead of printing "null").
for (const m of ['append', 'prepend', 'replaceChildren']) {
  const orig = Element.prototype[m];
  Element.prototype[m] = function (...a) { return orig.apply(this, a.flat(Infinity).filter((x) => x != null && x !== false)); };
}
// h('div.card#id', {onclick, class:'x', style:{...}, html:'<b>trusted</b>'}, child, [children], 'text')
export function h(sel, attrs, ...kids) {
  if (attrs && (attrs.nodeType || typeof attrs === 'string' || Array.isArray(attrs) || typeof attrs !== 'object')) { kids.unshift(attrs); attrs = null; }
  const m = /^([a-z0-9-]*)((?:[.#][\w-]+)*)$/i.exec(sel) || [];
  const el = document.createElement(m[1] || 'div');
  for (const part of (m[2] || '').match(/[.#][\w-]+/g) || []) { if (part[0] === '.') el.classList.add(part.slice(1)); else el.id = part.slice(1); }
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.classList.add(...String(v).split(/\s+/).filter(Boolean));
    else if (k === 'style') { if (typeof v === 'string') el.style.cssText = v; else Object.assign(el.style, v); }
    else if (k === 'html') el.innerHTML = v;
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === 'value') el.value = v;
    else if (k === 'checked' || k === 'disabled' || k === 'selected' || k === 'hidden' || k === 'required') el[k] = !!v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  const add = (c) => { if (c == null || c === false) return; if (Array.isArray(c)) c.forEach(add); else el.append(c.nodeType ? c : document.createTextNode(String(c))); };
  kids.forEach(add);
  return el;
}
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const clear = (el) => { while (el.firstChild) el.removeChild(el.firstChild); return el; };
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const debounce = (fn, ms = 300) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };

// ---------------------------------------------------------------- formatting
const TZ = 'Asia/Jakarta';
export const rupiah = (n) => `Rp${Number(n || 0).toLocaleString('id-ID')}`;
// Harga paket ditampilkan dalam dolar gaya .99 (dihitung dari harga Rupiah; tagihan tetap diproses dalam Rupiah)
export const USD_RATE = 16500;
export const toUsd = (idr) => (Number(idr) > 0 ? Math.max(0.99, Math.ceil(Number(idr) / USD_RATE) - 0.01) : 0);
export const usd = (idr) => `$${toUsd(idr).toFixed(2)}`;
export const num = (n) => Number(n || 0).toLocaleString('id-ID');
export const dt = (d) => (d ? new Date(d).toLocaleString('id-ID', { timeZone: TZ, day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—');
export const dateOnly = (d) => (d ? new Date(d).toLocaleDateString('id-ID', { timeZone: TZ, day: 'numeric', month: 'long', year: 'numeric' }) : '—');
export function ago(d) {
  if (!d) return '—'; const s = Math.max(0, (Date.now() - new Date(d)) / 1000);
  if (s < 60) return 'baru saja'; if (s < 3600) return `${Math.floor(s / 60)} mnt lalu`; if (s < 86400) return `${Math.floor(s / 3600)} jam lalu`;
  if (s < 604800) return `${Math.floor(s / 86400)} hari lalu`; return dateOnly(d);
}
export const bytes = (n) => { n = Number(n || 0); if (n < 1024) return `${n} B`; if (n < 1048576) return `${(n / 1024).toFixed(1)} KB`; if (n < 1073741824) return `${(n / 1048576).toFixed(1)} MB`; return `${(n / 1073741824).toFixed(2)} GB`; };
export const ICONS = {"code":"<path d=\"m8 7-5 5 5 5\"/><path d=\"m16 7 5 5-5 5\"/>","search":"<circle cx=\"11\" cy=\"11\" r=\"7\"/><path d=\"m20 20-3.5-3.5\"/>","chat":"<path d=\"M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12Z\"/>","folder":"<path d=\"M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z\"/>","file":"<path d=\"M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8Z\"/><path d=\"M14 3v5h5\"/>","memory":"<path d=\"M12 3a6 6 0 0 0-6 6c0 2.2 1.2 3.5 2 4.5V17h8v-3.5c.8-1 2-2.3 2-4.5a6 6 0 0 0-6-6Z\"/><path d=\"M9.5 21h5\"/>","home":"<path d=\"M3 11 12 4l9 7\"/><path d=\"M5 10v10h14V10\"/>","star":"<path d=\"m12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9Z\"/>","gear":"<circle cx=\"12\" cy=\"12\" r=\"3\"/><path d=\"M12 2v3M12 19v3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1 7 17M17 7l2.1-2.1\"/>","holo":"<circle cx=\"12\" cy=\"9\" r=\"4\"/><path d=\"M5 21a7 7 0 0 1 14 0\"/><path d=\"M3 9h2M19 9h2\"/>","shield":"<path d=\"M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z\"/>","link":"<path d=\"M7 17 17 7M9 7h8v8\"/>","users":"<circle cx=\"9\" cy=\"8\" r=\"3.5\"/><path d=\"M2.5 20a6.5 6.5 0 0 1 13 0\"/><path d=\"M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6 6 0 0 1 3.5 6\"/>","card":"<rect x=\"3\" y=\"5\" width=\"18\" height=\"14\" rx=\"2\"/><path d=\"M3 10h18\"/>","box":"<path d=\"M21 8 12 3 3 8v8l9 5 9-5Z\"/><path d=\"m3 8 9 5 9-5M12 13v8\"/>","spark":"<path d=\"M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6\"/>","pen":"<path d=\"M12 20h9\"/><path d=\"M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z\"/>","help":"<circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M12 17h.01\"/>","camera":"<path d=\"M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1Z\"/><circle cx=\"12\" cy=\"13.5\" r=\"3.5\"/>","user":"<circle cx=\"12\" cy=\"8\" r=\"4\"/><path d=\"M4 21a8 8 0 0 1 16 0\"/>","brain":"<path d=\"M9 4a3 3 0 0 0-3 3 3 3 0 0 0-2 5 3 3 0 0 0 2 5 3 3 0 0 0 3 3h0a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2Z\"/><path d=\"M15 4a3 3 0 0 1 3 3 3 3 0 0 1 2 5 3 3 0 0 1-2 5 3 3 0 0 1-3 3h0a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z\"/>","palette":"<circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"M12 3a9 9 0 0 0 0 18c1.5 0 2-1 2-2s-1-1.5-1-2.5S14 15 15 15h2a4 4 0 0 0 4-4c0-4.4-4-8-9-8Z\"/><circle cx=\"7.5\" cy=\"11\" r=\"1\"/><circle cx=\"10\" cy=\"7.5\" r=\"1\"/><circle cx=\"14.5\" cy=\"7.5\" r=\"1\"/>","moon":"<path d=\"M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z\"/>","sun":"<circle cx=\"12\" cy=\"12\" r=\"4\"/><path d=\"M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4\"/>","trash":"<path d=\"M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14\"/>"};
export const icon = (n) => { const sp = document.createElement('span'); sp.className = 'ic'; sp.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n] || ''}</svg>`; return sp; };
// Avatar pengguna: foto bila ada, kalau tidak inisial nama.
export const avatar = (u = S.user, cls = '') => (u?.avatarUrl ? h(`img.avatar.photo${cls}`, { src: u.avatarUrl, alt: '' }) : h(`span.avatar${cls}`, initials(u?.name)));
export const initials = (n) => String(n || '?').trim().split(/\s+/).slice(0, 2).map((x) => x[0]).join('').toUpperCase() || '?';
export const PLAN_LABEL = { FREE: 'Free', PRO: 'Pro', PREMIUM: 'Premium', ULTRA: 'Ultra' };
export const FEATURE_LABEL = {
  chat_messages: 'Pesan AI Chat', file_uploads: 'Upload file', memory_items: 'Memory', tts_chars: 'Suara hologram (karakter)', document_analysis: 'Analisis PDF/dokumen',
  deep_research: 'Deep Research', web_search: 'Pencarian web', priority_queue: 'Antrian prioritas', image_understanding: 'Analisis gambar', byok: 'API key sendiri (BYOK)', projects: 'Project Workspace', image_generation: 'Buat gambar', code_tokens: 'HoWhy Code (token)', smart_messages: 'Jawaban Pintar', deep_messages: 'Jawaban Mendalam',
  scholar_ai: 'HoWhy Scholar (aksi AI)', reference_lookups: 'Cek & cari referensi', scholar_projects: 'Proyek Scholar', desktop_turns: 'Hologram Desktop (langkah AI)',
};
export const PERIOD_LABEL = { day: 'per hari', month: 'per bulan', total: 'total' };
export const MODE_LABEL = { chat: 'AI Chat', writing: 'Writing Assistant', coding: 'Coding Assistant', translate: 'Translation', summarize: 'Summarizer', document: 'Document Analyzer', research: 'Deep Research' };
export function statusBadge(status) {
  const map = { paid: 'ok', active: 'ok', ready: 'ok', processed: 'ok', resolved: 'ok', pending: 'warn', trialing: 'info', grace: 'warn', open: 'info', processing: 'warn', failed: 'bad', expired: 'bad', cancelled: 'bad',
    refunded: 'warn', suspended: 'bad', pending_deletion: 'bad', closed: '', healthy: 'ok', down: 'bad', unknown: '', ignored: '' };
  const label = { paid: 'Lunas', active: 'Aktif', pending: 'Menunggu', trialing: 'Trial', grace: 'Masa tenggang', failed: 'Gagal', expired: 'Kedaluwarsa', cancelled: 'Dibatalkan', refunded: 'Direfund',
    suspended: 'Disuspend', pending_deletion: 'Akan dihapus', open: 'Terbuka', closed: 'Ditutup', resolved: 'Selesai', ready: 'Siap', processing: 'Diproses' }[status] || status;
  return h(`span.badge${map[status] ? '.' + map[status] : ''}`, label);
}

// ---------------------------------------------------------------- API
export class ApiError extends Error {
  constructor(status, body) {
    const e = body && body.error; const msg = (e && typeof e === 'object' ? e.message : e) || body?.message || `Permintaan gagal (${status})`;
    super(msg); this.status = status; this.code = (e && e.code) || body?.code || 'error'; this.details = (e && e.details) || body?.details || null; this.fields = (e && e.fields) || null;
  }
}
// Galat jaringan (offline, server mati) → pesan yang bisa dibaca pengguna, bukan "Failed to fetch" mentah dari browser.
// Ditemukan di uji antarmuka S6 (12 Nov 2026). Pembatalan (AbortError, tombol berhenti) tetap diteruskan apa adanya.
// code 'network' = permintaan tidak pernah sampai ke server (pesan belum tersimpan); 'network_stream' = putus di tengah jawaban.
const netError = (e, message = 'Tidak dapat terhubung ke server. Periksa koneksi internet Anda.', code = 'network') => (e?.name === 'AbortError' || e instanceof ApiError ? e : new ApiError(0, { error: { code, message } }));
async function ensureCsrf(force) {
  if (S.csrf && !force) return S.csrf;
  try {
    const r = await fetch('/api/v1/auth/csrf', { credentials: 'same-origin' });
    S.csrf = (await r.json()).csrfToken; return S.csrf;
  } catch (e) { throw netError(e); }
}
export async function api(method, path, body, opts = {}) {
  const url = path.startsWith('/') ? `/api/v1${path}` : path;
  for (let attempt = 0; attempt < 2; attempt++) {
    const headers = { accept: 'application/json' };
    if (method !== 'GET') headers['x-csrf-token'] = await ensureCsrf(attempt > 0);
    let payload;
    if (body instanceof FormData) payload = body; else if (body !== undefined && method !== 'GET') { headers['content-type'] = 'application/json'; payload = JSON.stringify(body); }
    let res;
    try { res = await fetch(url, { method, headers, body: payload, credentials: 'same-origin', signal: opts.signal }); }
    catch (e) { if (e.name === 'AbortError') throw e; throw new ApiError(0, { error: { code: 'network', message: 'Tidak dapat terhubung ke server. Periksa koneksi internet Anda.' } }); }
    if (opts.raw && res.ok) return res;
    let data = null; const ct = res.headers.get('content-type') || '';
    if (ct.includes('json')) { try { data = await res.json(); } catch { /* empty */ } }
    if (res.ok) return data;
    if (res.status === 403 && attempt === 0 && /csrf/i.test(JSON.stringify(data || {}))) continue; // token expired: refetch once
    const err = new ApiError(res.status, data);
    // admin belum memasang 2FA (wajib): arahkan ke halaman pemasangan, bukan galat mentah
    if (res.status === 403 && err.code === 'two_factor_setup_required' && S.user && HW.path() !== '/2fa-setup') navigate('/2fa-setup', { replace: true });
    if (res.status === 401 && S.user && !opts.quiet401) { S.user = null; toast('Sesi Anda berakhir. Silakan login kembali.', 'warn'); navigate(`/login?next=${encodeURIComponent(HW.path())}`, { replace: true }); }
    throw err;
  }
}
export const GET = (p, o) => api('GET', p, undefined, o);
export const POST = (p, b, o) => api('POST', p, b ?? {}, o);
export const PATCH = (p, b, o) => api('PATCH', p, b ?? {}, o);
export const PUT = (p, b, o) => api('PUT', p, b ?? {}, o);
export const DEL = (p, o) => api('DELETE', p, undefined, o);
export const qs = (o) => { const p = new URLSearchParams(); for (const [k, v] of Object.entries(o)) if (v !== '' && v != null) p.set(k, v); const s = p.toString(); return s ? `?${s}` : ''; };

// Streams a chat reply (Server-Sent Events over fetch POST). Calls on[event](data). Resolves when the stream ends.
export async function stream(path, body, on, signal) {
  const token = await ensureCsrf();
  let res;
  try {
    res = await fetch(`/api/v1${path}`, { method: 'POST', credentials: 'same-origin', signal,
      headers: { 'content-type': 'application/json', accept: 'text/event-stream', 'x-csrf-token': token }, body: JSON.stringify(body) });
  } catch (e) { throw netError(e); }
  if (!res.ok || !(res.headers.get('content-type') || '').includes('text/event-stream')) {
    let data = null; try { data = await res.json(); } catch { /* empty */ }
    if (res.status === 401 && S.user) { S.user = null; navigate('/login', { replace: true }); }
    throw new ApiError(res.status, data);
  }
  const reader = res.body.getReader(); const dec = new TextDecoder(); let buf = '';
  for (;;) {
    let rd;
    try { rd = await reader.read(); } catch (e) { throw netError(e, 'Koneksi terputus saat menerima jawaban. Periksa internet Anda lalu coba lagi.', 'network_stream'); }
    const { done, value } = rd; if (done) break;
    buf += dec.decode(value, { stream: true });
    let i;
    while ((i = buf.indexOf('\n\n')) >= 0) {
      const chunk = buf.slice(0, i); buf = buf.slice(i + 2);
      let ev = 'message'; let data = '';
      for (const line of chunk.split('\n')) { if (line.startsWith('event:')) ev = line.slice(6).trim(); else if (line.startsWith('data:')) data += line.slice(5).trim(); }
      if (!data) continue;
      let parsed; try { parsed = JSON.parse(data); } catch { continue; }
      if (on[ev]) on[ev](parsed);
    }
  }
}

// ---------------------------------------------------------------- toasts, modals
// Notifikasi di atas tengah: ikon (centang / segitiga peringatan), pesan, tombol tutup, bar waktu.
const TOAST_ICON = { ok: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="m8 12.5 2.6 2.6L16 9.6"/></svg>', warn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M10.3 3.9 2.4 17.6A2 2 0 0 0 4.1 20.6h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/><path d="M12 9.5v4.2M12 17h.01"/></svg>', err: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M10.3 3.9 2.4 17.6A2 2 0 0 0 4.1 20.6h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/><path d="M12 9.5v4.2M12 17h.01"/></svg>' };
export function toast(msg, kind = 'ok', ms = 4200) {
  const host = $('#toasts'); if (!host) return;
  const ic = h('span.ti'); ic.innerHTML = TOAST_ICON[kind] || TOAST_ICON.ok;
  const close = h('button.tx', { type: 'button', 'aria-label': 'Tutup' }, '✕');
  const t = h(`div.toast.${kind}`, { role: kind === 'err' ? 'alert' : 'status' }, ic, h('div.tm', msg), close);
  t.style.setProperty('--ms', `${ms}ms`);
  const bye = () => { if (t.dataset.out) return; t.dataset.out = '1'; t.classList.add('out'); setTimeout(() => t.remove(), 260); };
  close.onclick = bye;
  [...host.children].slice(0, -2).forEach((x) => x.remove()); // maksimal 3 sekaligus
  host.append(t); let timer = setTimeout(bye, ms);
  t.onmouseenter = () => { clearTimeout(timer); t.classList.add('hold'); };
  t.onmouseleave = () => { t.classList.remove('hold'); timer = setTimeout(bye, 1500); };
}
export const fail = (e, fallback) => { if (e && e.name === 'AbortError') return; toast(e?.message || fallback || 'Terjadi kesalahan', 'err', 6000); };
export function modal({ title, body, actions = [], wide = false, onClose } = {}) {
  const prev = document.activeElement;
  const close = (v) => { ov.remove(); document.removeEventListener('keydown', onKey); prev?.focus?.(); onClose?.(v); };
  const onKey = (e) => { if (e.key === 'Escape') close(); };
  const box = h(`div.modal${wide ? '.wide' : ''}`, { role: 'dialog', 'aria-modal': 'true', 'aria-label': title || 'Dialog' },
    title && h('h3', title), body, actions.length ? h('div.actions', actions.map((a) => h(`button.btn${a.kind ? '.' + a.kind : ''}`, {
      type: 'button', onclick: async (ev) => { if (a.onClick) { const b = ev.currentTarget; b.setAttribute('aria-busy', 'true'); b.disabled = true; try { const r = await a.onClick(close); if (r === false) { b.disabled = false; b.removeAttribute('aria-busy'); } } catch (e) { fail(e); b.disabled = false; b.removeAttribute('aria-busy'); } } else close(a.value); } }, a.label))) : null);
  const ov = h('div.overlay', { onmousedown: (e) => { if (e.target === ov) close(); } }, box);
  document.body.append(ov); document.addEventListener('keydown', onKey);
  setTimeout(() => (box.querySelector('[autofocus],input,textarea,select') || box.querySelector('.btn.primary,.btn'))?.focus(), 30);
  return { close, el: box };
}
export const confirmDialog = ({ title = 'Konfirmasi', message, confirmLabel = 'Ya, lanjutkan', danger = false, cancelLabel = 'Batal' }) =>
  new Promise((res) => modal({ title, body: h('p.muted', message), onClose: (v) => res(v === true),
    actions: [{ label: cancelLabel, value: false }, { label: confirmLabel, kind: danger ? 'danger' : 'primary', value: true }] }));
export const promptDialog = ({ title, label, value = '', placeholder = '', multiline = false, confirmLabel = 'Simpan', type = 'text' }) =>
  new Promise((res) => {
    const inp = multiline ? h('textarea.input', { placeholder, rows: 5 }, value) : h('input.input', { value, placeholder, type, autofocus: true });
    modal({ title, body: h('label.field', label, inp), onClose: (v) => res(v === undefined || v === false ? null : v),
      actions: [{ label: 'Batal', value: false }, { label: confirmLabel, kind: 'primary', onClick: (close) => { if (!inp.value.trim() && type !== 'password') return false; close(inp.value.trim()); } }] });
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !multiline) e.target.closest('.modal').querySelector('.btn.primary').click(); });
  });

export function menu(trigger, items) {
  const pop = h('div.menu-pop', items.map((it) => (it.sep ? h('hr.sep', { style: 'margin:6px 0' }) : it.href ? h('a', { href: it.href, 'data-link': '' }, it.label) : h('button', { type: 'button', onclick: () => { pop.classList.add('hidden'); it.onClick?.(); } }, it.label))));
  const wrap = h('div.menu', trigger, pop); pop.classList.add('hidden');
  trigger.addEventListener('click', (e) => { e.stopPropagation(); pop.classList.toggle('hidden'); });
  document.addEventListener('click', () => pop.classList.add('hidden'));
  pop.addEventListener('click', () => pop.classList.add('hidden'));
  return wrap;
}

// ---------------------------------------------------------------- UI building blocks
export const spinner = () => h('span.spinner');
export const skeleton = (rows = 4, height = 18) => h('div.col', Array.from({ length: rows }, (_, i) => h('div.skel', { style: { height: `${height}px`, width: `${100 - (i % 3) * 14}%` } })));
export const emptyState = (icon, title, text, action) => h('div.empty', h('div.ic', icon), h('h3', title), text && h('p', text), action);
export const errorState = (e, retry) => h('div.empty', h('div.ic', '⚠'), h('h3', 'Gagal memuat'), h('p', e?.message || 'Terjadi kesalahan'), retry && h('button.btn', { onclick: retry }, 'Coba lagi'));
export function pager({ page, limit, total }, go) {
  const pages = Math.max(1, Math.ceil(total / limit));
  return h('div.pager', h('span', `${num(total)} data · halaman ${page} / ${pages}`),
    h('div.row', h('button.btn.sm', { disabled: page <= 1, onclick: () => go(page - 1) }, '← Sebelumnya'), h('button.btn.sm', { disabled: page >= pages, onclick: () => go(page + 1) }, 'Berikutnya →')));
}
export function table(cols, rows, { empty = 'Belum ada data' } = {}) {
  if (!rows.length) return h('div.card', emptyState('∅', empty));
  return h('div.tbl-wrap', h('table.tbl', h('thead', h('tr', cols.map((c) => h(`th${c.num ? '.num' : ''}`, c.label)))),
    h('tbody', rows.map((r) => h('tr', cols.map((c) => h(`td${c.num ? '.num' : ''}`, c.render ? c.render(r) : r[c.key] ?? '—')))))));
}
export function stat(label, value, sub) { return h('div.card.stat', h('div.l', label), h('div.v', value), sub && h('div.s', sub)); }
export function bar(used, limit) {
  const pct = limit == null ? 0 : limit === 0 ? 100 : Math.min(100, Math.round((used / limit) * 100));
  return h(`div.bar${pct >= 100 ? '.bad' : pct >= 80 ? '.warn' : ''}`, { role: 'progressbar', 'aria-valuenow': pct, 'aria-valuemin': 0, 'aria-valuemax': 100 }, h('i', { style: { width: `${limit == null ? 3 : pct}%` } }));
}
export function barChart(values, labels, cls = '') {
  const max = Math.max(1, ...values);
  return h(`div.mini-chart${cls ? '.' + cls : ''}`, values.map((v, i) => h('i', { title: `${labels?.[i] ?? i}: ${num(v)}`, style: { height: `${Math.max(2, (v / max) * 100)}%` } })));
}
export function field(label, input, { hint, error } = {}) { return h('label.field', label, input, hint && h('span.hint', hint), error && h('span.err', error)); }
export function formError(form, e) {
  $$('.err.live', form).forEach((n) => n.remove());
  let shown = false;
  for (const [k, msg] of Object.entries(e?.fields || {})) {
    const inp = form.querySelector(`[name="${k}"]`);
    if (inp) { (inp.closest('label') || inp.parentElement).append(h('span.err.live', msg)); shown = true; }
  }
  if (!shown || !e?.fields) toast(e?.message || 'Terjadi kesalahan', 'err', 6000);
}
// Wraps an async action so the button is disabled with a spinner meanwhile (prevents double submit).
export async function busy(btn, fn) {
  if (btn.getAttribute('aria-busy') === 'true') return;
  const html = btn.innerHTML; btn.setAttribute('aria-busy', 'true'); btn.disabled = true; btn.prepend(spinner(), ' ');
  try { return await fn(); } finally { btn.disabled = false; btn.removeAttribute('aria-busy'); btn.innerHTML = html; }
}
export function copyText(text) {
  const done = () => toast('Disalin ke clipboard');
  if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).then(done, () => fallback()); else fallback();
  function fallback() { const t = h('textarea', { style: 'position:fixed;opacity:0' }, text); document.body.append(t); t.select(); try { document.execCommand('copy'); done(); } catch { toast('Gagal menyalin', 'err'); } t.remove(); }
}
export function download(name, blob) { const a = h('a', { href: URL.createObjectURL(blob), download: name }); document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); }

// ---------------------------------------------------------------- theme
export const theme = () => document.documentElement.getAttribute('data-theme');
export function toggleTheme() {
  const next = theme() === 'dark' ? 'light' : 'dark'; document.documentElement.setAttribute('data-theme', next);
  try { localStorage.setItem('howhy_theme', next); } catch { /* private mode */ }
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', next === 'dark' ? '#000000' : '#ffffff');
}
export const themeButton = () => { const b = h('button.btn.ghost.icon', { type: 'button', 'aria-label': 'Ganti tema', title: 'Ganti tema', onclick: () => { toggleTheme(); b.textContent = theme() === 'dark' ? '☀' : '☾'; } }, theme() === 'dark' ? '☀' : '☾'); return b; };

// ---------------------------------------------------------------- router
const routes = []; let layouts = {}; let current = { layout: null, ctx: null, cleanups: [] }; let rootEl; let renderToken = 0;
export function defineLayouts(l) { layouts = l; }
export function route(pattern, view, opts = {}) {
  const keys = []; const re = new RegExp(`^${pattern.replace(/\/:([\w]+)(\?)?/g, (_, k, opt) => { keys.push(k); return opt ? '(?:/([^/]+))?' : '/([^/]+)'; }).replace(/\*$/, '(.*)')}/?$`);
  routes.push({ re, keys, view, opts });
}
export function navigate(path, { replace = false } = {}) {
  if (path === HW.path() + HW.search()) { renderRoute(); return; }
  HW.go(path, replace); renderRoute();
}
export const onLeave = (fn) => current.cleanups.push(fn);
export function startRouter(root) {
  rootEl = root;
  window.addEventListener('popstate', renderRoute);
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a'); if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || a.target === '_blank' || a.hasAttribute('download')) return;
    const href = a.getAttribute('href'); if (!href || !href.startsWith('/') || href.startsWith('//') || href.startsWith('/api/') || href.startsWith('/auth/oauth/') || href === '/hologram') return;
    e.preventDefault(); navigate(href);
  });
  return renderRoute();
}
export async function renderRoute() {
  const token = ++renderToken; const path = HW.path(); const query = Object.fromEntries(new URLSearchParams(HW.search()));
  let hit = null;
  for (const r of routes) { const m = r.re.exec(path); if (m) { hit = { r, params: Object.fromEntries(r.keys.map((k, i) => [k, m[i + 1] ? decodeURIComponent(m[i + 1]) : undefined])) }; break; } }
  if (!hit) hit = { r: routes.find((x) => x.opts.notFound), params: {} };
  const { r, params } = hit; const o = { ...r.opts };
  // layout boleh berupa fungsi (mis. Scholar: tamu → layout situs publik, pengguna login → layout aplikasi)
  if (typeof o.layout === 'function') o.layout = o.layout();
  if (o.auth && !S.user) { navigate(`/login?next=${encodeURIComponent(path + HW.search())}`, { replace: true }); return; }
  // HoWhy Code boleh dipakai admin, halamannya ada di dalam panel admin
  if (S.user && can('dashboard.admin') && path === '/app/code') { navigate(`/admin/code${HW.search()}`, { replace: true }); return; }
  if (S.user && can('dashboard.admin') && path === '/app/desktop') { navigate(`/admin/desktop${HW.search()}`, { replace: true }); return; }
  // Akun admin khusus panel admin: fitur pengguna (chat, dashboard, onboarding) dialihkan ke /admin
  if (S.user && can('dashboard.admin') && (path === '/app' || path.startsWith('/app/') || path === '/onboarding')) { navigate('/admin', { replace: true }); return; }
  // Pengguna yang sudah login tetap di dalam aplikasi; halaman publik baru bisa dibuka setelah keluar (kecuali halaman legal)
  if (S.user && !can('dashboard.admin') && (o.layout || 'site') === 'site' && !o.notFound && !/^\/(terms|privacy|p\/|hologram)/.test(path)) { navigate('/app/chat', { replace: true }); return; }
  if (o.guest && S.user) { navigate(query.next && query.next.startsWith('/') && !query.next.startsWith('//') ? query.next : '/app', { replace: true }); return; }
  if (o.perm && !(S.user?.permissions || []).includes(o.perm)) { toast('Anda tidak memiliki akses ke halaman itu.', 'err'); navigate('/app', { replace: true }); return; }
  if ((o.auth || o.guestOk) && S.user && !S.user.onboardingCompleted && !o.skipOnboarding && !path.startsWith('/admin')) { navigate('/onboarding', { replace: true }); return; }
  current.cleanups.forEach((f) => { try { f(); } catch { /* ignore */ } }); current.cleanups = [];
  const layoutName = o.layout || 'site';
  const ctx = { params, query, path, setTitle: (t) => { document.title = t ? `${t} — ${S.settings['platform.name'] || 'HoWhy AI'}` : (S.settings['platform.name'] || 'HoWhy AI'); layouts[layoutName]?.title?.(t); } };
  if (current.layout !== layoutName || !current.shell) { clear(rootEl); current.shell = layouts[layoutName].mount(rootEl, ctx); current.layout = layoutName; }
  layouts[layoutName].update?.(current.shell, ctx, o);
  const view = current.shell.view; clear(view); view.append(h('div.page', { style: 'padding-top:40px' }, skeleton(5, 22)));
  ctx.setTitle(o.title || '');
  document.dispatchEvent(new CustomEvent('route:start', { detail: { layout: layoutName, path } }));
  try {
    const out = await r.view(ctx);
    if (token !== renderToken) return;
    clear(view); if (out) view.append(out);
    if (!ctx.keepScroll) window.scrollTo(0, 0);
  } catch (e) {
    if (token !== renderToken) return;
    clear(view); view.append(h('div.page', errorState(e, () => renderRoute())));
  }
  document.dispatchEvent(new CustomEvent('route:done', { detail: { layout: layoutName, path } }));
}

// ---------------------------------------------------------------- session helpers shared by layouts and views
export const can = (p) => (S.user?.permissions || []).includes(p);
export const canAdmin = () => can('dashboard.admin');
export async function refreshUnread() {
  if (!S.user) return;
  try { const r = await GET('/me/notifications?limit=1', { quiet401: true }); S.unread = r.unread; const c = $('#unread'); if (c) { c.textContent = String(r.unread); c.hidden = !r.unread; } } catch { /* ignore */ }
}
// ----- email belum terverifikasi: banner di atas & dialog saat mencoba memakai AI
export const mustVerify = () => Boolean(S.user && S.user.mustVerify);
async function resendVerify() { try { await POST('/auth/resend-verification'); toast('Email verifikasi dikirim ulang. Cek inbox (dan folder spam).'); return true; } catch (e) { fail(e); return false; } }
export function verifyBanner() {
  return h('div.banner.warning', { role: 'status' }, 'Email kamu belum terverifikasi. Buka link di email untuk mulai memakai chat, hologram, dan upload. ',
    h('button.btn.sm', { type: 'button', style: 'margin-left:8px', onclick: async (e) => { e.currentTarget.disabled = true; const b = e.currentTarget; if (!(await resendVerify())) b.disabled = false; } }, 'Kirim ulang email'));
}
export function verifyWarn() {
  modal({ title: 'Verifikasi email dulu', body: h('p', 'Pesanmu belum bisa dikirim karena email ', h('b', S.user?.email || ''), ' belum terverifikasi. Buka link verifikasi yang kami kirim ke inbox (cek juga folder spam), lalu coba lagi.'),
    actions: [{ label: 'Nanti' }, { label: 'Kirim ulang email', kind: 'primary', onClick: async (close) => { if (await resendVerify()) close(); else return false; } }] });
}
export async function logout() {
  try { await POST('/auth/logout'); } catch { /* already logged out */ }
  S.user = null; S.csrf = null;
  if (window.HoWhyI18n?.signedOut()) { HW.hard('/'); return; } // kembali ke bahasa tamu
  navigate('/'); toast('Anda telah keluar.');
}

// ---------------------------------------------------------------- Product Switcher (Phase 6 final)
// Status produk diambil dari server (/me/products): aktif, terkunci paket, dinonaktifkan admin, atau belum tersedia.
const PRODUCT_ICON = { chat: '✦', scholar: '✎', hologram: '◉', desktop: '▣', code: '⌘' };
const PRODUCT_NOTE = { locked: 'Terkunci', disabled: 'Dinonaktifkan', unavailable: 'Belum tersedia' };
export function productSwitcher({ current = '', align = 'right' } = {}) {
  const pop = h(`div.prod-pop.hidden${align === 'left' ? '.left' : ''}`, { role: 'menu', 'aria-label': 'Produk HoWhy' });
  const btn = h('button.btn.ghost.icon.prod-btn', { type: 'button', 'aria-label': 'Pindah produk', title: 'Produk HoWhy', 'aria-haspopup': 'menu', 'aria-expanded': 'false' }, '▦');
  const wrap = h('div.prod-sw', btn, pop);
  let loaded = false;
  const render = (products) => { const cur = typeof current === 'function' ? current() : current; pop.replaceChildren(h('div.prod-h', 'Produk HoWhy'), ...products.map((p) => {
    const usable = p.status === 'active' || p.status === 'locked';
    const attrs = { role: 'menuitem', class: `prod-item${p.key === cur ? ' on' : ''}${usable ? '' : ' off'}`, ...(usable ? { href: p.href, ...(p.spa === false ? {} : { 'data-link': '' }) } : { 'aria-disabled': 'true', tabindex: '-1' }) };
    return h(usable ? 'a' : 'div', attrs, h('b.prod-ic', PRODUCT_ICON[p.key] || '•'), h('span.prod-n', p.name, p.note ? h('small', p.note) : null),
      p.status !== 'active' ? h('span.badge', PRODUCT_NOTE[p.status] || p.status) : p.key === cur ? h('span.badge.ok', 'Di sini') : null);
  })); };
  btn.addEventListener('click', async (e) => {
    e.stopPropagation(); const open = pop.classList.toggle('hidden') === false; btn.setAttribute('aria-expanded', String(open));
    if (open && loaded) render(loaded); if (open && !loaded) { pop.replaceChildren(h('div.prod-h', 'Memuat…')); try { loaded = (await GET('/me/products')).products; render(loaded); } catch (er) { pop.replaceChildren(h('div.prod-h', er.message)); } }
  });
  document.addEventListener('click', () => { pop.classList.add('hidden'); btn.setAttribute('aria-expanded', 'false'); });
  pop.addEventListener('click', () => pop.classList.add('hidden'));
  return wrap;
}
