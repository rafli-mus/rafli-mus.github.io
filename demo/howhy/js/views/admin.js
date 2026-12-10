// Admin panel. Every action is enforced server-side by RBAC; the UI only hides what the role cannot do.
import { S, h, GET, POST, PATCH, PUT, DEL, api, qs, toast, fail, busy, modal, confirmDialog, promptDialog, navigate, num, rupiah, dt, ago, stat, barChart, skeleton, emptyState, errorState, pager, table, statusBadge,
  field, formError, can, debounce, FEATURE_LABEL, icon } from '../core.js';

const tabs = (items, initial) => {
  const body = h('div'); const bar = h('div.tabs', { role: 'tablist' }); let cur = initial || items[0][0];
  const draw = (k) => { cur = k; [...bar.children].forEach((b) => b.classList.toggle('on', b.dataset.k === k)); body.replaceChildren(skeleton(4, 30)); const r = items.find((i) => i[0] === k)[2](); Promise.resolve(r).then((n) => body.replaceChildren(n), (e) => body.replaceChildren(errorState(e, () => draw(k)))); };
  items.forEach(([k, label]) => bar.append(h('button', { role: 'tab', 'data-k': k, onclick: () => draw(k) }, label)));
  draw(cur); return h('div', bar, body);
};
const head = (title, sub, ...actions) => h('div.page-h', h('div', h('h2', title), sub && h('p', sub)), h('div.row.wrap', actions));
const sel = (name, opts, value, attrs = {}) => h('select.input', { name, ...attrs }, opts.map(([v, l]) => h('option', { value: v, selected: String(value) === String(v) }, l)));
const bool = (name, value) => h('label.switch', h('input', { type: 'checkbox', name, checked: !!value }), h('i'));
const toolbar = (...els) => h('div.toolbar', els);
const reloadBtn = (fn) => h('button.btn.sm', { onclick: fn }, '↻ Muat ulang');
const jsonView = (o) => h('pre', { style: 'white-space:pre-wrap;word-break:break-all;font-size:12px;background:var(--bg2);padding:12px;border-radius:10px;border:1px solid var(--line);max-height:50vh;overflow:auto' }, typeof o === 'string' ? o : JSON.stringify(o, null, 2));

// ---------------------------------------------------------------- overview
export async function overview() {
  let days = 30; const root = h('div.page');
  const load = async () => {
    root.replaceChildren(skeleton(6, 28));
    try {
      const [d, st] = await Promise.all([GET(`/admin/overview?days=${days}`), GET('/admin/status').catch(() => null)]); const s = d.stats; const lab = d.series.users.map((x) => x.date.slice(5));
      root.replaceChildren(welcome(s, st), head('Ringkasan', 'Kondisi HoWhy hari ini.', h('select.input', { style: 'width:auto', onchange: (e) => { days = +e.target.value; load(); } }, [7, 30, 90].map((n) => h('option', { value: n, selected: n === days }, `${n} hari`)))),
        st ? statusPanel(st) : null,
        h('div.grid.g4.mb', stat('Total pengguna', num(s.totalUsers), `${num(s.newUsers)} baru (30 hari)`), stat('Pengguna aktif', num(s.activeUsers), 'login 30 hari terakhir'), stat('Pelanggan berbayar', num(s.payingCustomers), `${num(s.activeSubscriptions)} langganan aktif`), stat('Total transaksi', num(s.totalTransactions))),
        h('div.grid.g4.mb', stat('Pendapatan bulan ini', rupiah(s.revenueMonth)), stat('Pendapatan total', rupiah(s.revenueTotal)), stat('Pesan AI bulan ini', num(s.aiMessagesMonth), `${num(s.aiTokensMonth)} token`), stat('Estimasi biaya AI', `$${Number(s.aiCostMonthUsd).toFixed(2)}`, 'bulan ini')),
        h('div.grid.g3.mb', h('div.card', h('h3', 'Pendaftar baru'), barChart(d.series.users.map((x) => x.value), lab)), h('div.card', h('h3', 'Pendapatan (Rp)'), barChart(d.series.revenue.map((x) => x.value), lab, 'or')), h('div.card', h('h3', 'Pesan AI'), barChart(d.series.messages.map((x) => x.value), lab, 'gr'))),
        h('div.card', h('h3', 'Pengguna per paket'), d.byPlan.length ? table([{ label: 'Paket', key: 'name' }, { label: 'Pelanggan aktif/trial', num: true, render: (x) => num(x.count) }], d.byPlan) : emptyState('★', 'Belum ada langganan')));
    } catch (e) { root.replaceChildren(errorState(e, load)); }
  };
  load(); return root;
}

// Sambutan admin: salam sesuai waktu, ringkasan singkat hari ini, dan pintasan
function welcome(s, st) {
  const hr = new Date().getHours(); const salam = hr < 11 ? 'Selamat pagi' : hr < 15 ? 'Selamat siang' : hr < 19 ? 'Selamat sore' : 'Selamat malam';
  const first = String(S.user?.name || 'Admin').split(' ')[0];
  const tgl = new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const t = st?.todo || {}; const waiting = (t.openTickets || 0) + (t.newMessages || 0);
  const line = waiting ? `Ada ${waiting} hal yang menunggu kamu hari ini.` : 'Semua aman — tidak ada yang menunggu kamu hari ini.';
  const fresh = sessionStorage.getItem('howhy.adminWelcome') === '1'; sessionStorage.removeItem('howhy.adminWelcome');
  const quick = (href, ic, label) => h('a.aw-q', { href, 'data-link': '' }, icon(ic), label);
  return h(`section.aw${fresh ? '.fresh' : ''}`,
    h('div.aw-txt', h('span.aw-date', tgl), h('h1', `${salam}, ${first} 👋`), h('p', line, ' ', h('span.aw-stat', `${num(s.totalUsers)} pengguna · ${num(s.payingCustomers)} pelanggan berbayar · ${num(s.aiMessagesMonth)} pesan AI bulan ini`))),
    h('div.aw-quick', quick('/admin/payments', 'card', 'Cek pembayaran'), quick('/admin/users', 'users', 'Kelola pengguna'), quick('/admin/plans', 'box', 'Atur paket'), quick('/admin/settings', 'gear', 'Pengaturan')));
}

// Status koneksi & tindak lanjut
function statusPanel(st) {
  const sv = st.services; const t = st.todo;
  const row = (ok, name, note, href) => h(href ? 'a.as-row' : 'div.as-row', href ? { href, 'data-link': '' } : {}, h(`i.as-dot.${ok === true ? 'ok' : ok === 'warn' ? 'warn' : 'off'}`), h('b', name), h('span', note));
  const aiOn = sv.ai.filter((p) => p.enabled && p.key);
  const payOn = sv.payments.filter((p) => p.enabled && p.id !== 'mock');
  const sandbox = sv.payments.some((p) => p.id === 'mock' && p.enabled);
  const todo = [[t.openTickets, 'tiket bantuan terbuka', '/admin/support'], [t.newMessages, 'pesan kontak baru', '/admin/support']].filter(([n]) => n > 0);
  return h('div.as-grid.mb',
    h('div.card.as-card', h('h3', 'Status koneksi'),
      row(sv.database, 'Database', sv.database ? 'Terhubung' : 'Tidak terhubung'),
      row(aiOn.length ? true : false, 'AI', aiOn.length ? aiOn.map((p) => p.name).join(', ') : 'Belum ada API key aktif', '/admin/ai'),
      row(payOn.length ? true : sandbox ? 'warn' : false, 'Pembayaran', payOn.length ? payOn.map((p) => p.label.split(' (')[0]).join(', ') : sandbox ? 'Mode sandbox (uji coba)' : 'Belum ada gateway aktif', '/admin/settings'),
      row(sv.email ? true : 'warn', 'Email', sv.email ? 'SMTP aktif' : 'SMTP belum diatur — email hanya dicatat di log', '/admin/settings'),
      row(sv.voice.tts ? true : 'warn', 'Suara hologram', sv.voice.tts ? `Suara aktif${sv.voice.stt ? ' · input suara aktif' : ''}` : 'TTS belum diatur')),
    h('div.card.as-card', h('h3', 'Perlu ditindaklanjuti'),
      todo.length ? todo.map(([n, l, href]) => h('a.as-todo', { href, 'data-link': '' }, h('b', String(n)), h('span', l), h('em', '→'))) : h('p.as-clear', '✓ Tidak ada yang perlu ditindaklanjuti.')));
}

// ---------------------------------------------------------------- users
export async function users() {
  const f = { q: '', status: '', role: '', plan: '', page: 1 }; const box = h('div');
  const load = async () => {
    box.replaceChildren(skeleton(6, 34));
    try {
      const r = await GET(`/admin/users${qs({ ...f, limit: 20 })}`);
      box.replaceChildren(table([{ label: 'Pengguna', render: (u) => h('a', { href: `/admin/users/${u.id}`, 'data-link': '' }, h('b', u.name), h('div.xs.muted', u.email)) }, { label: 'Role', render: (u) => h(`span.badge${u.role !== 'user' ? '.info' : ''}`, u.role) }, { label: 'Paket', render: (u) => h(`span.badge${u.plan !== 'FREE' ? '.pro' : ''}`, u.plan) },
        { label: 'Status', render: (u) => statusBadge(u.status) }, { label: 'Email', render: (u) => (u.verified ? h('span.badge.ok', 'Terverifikasi') : h('span.badge', 'Belum')) }, { label: 'Login terakhir', render: (u) => ago(u.lastLoginAt) }, { label: 'Daftar', render: (u) => ago(u.createdAt) }], r.users, { empty: 'Tidak ada pengguna yang cocok.' }), pager(r, (p) => { f.page = p; load(); }));
    } catch (e) { box.replaceChildren(errorState(e, load)); }
  };
  const q = h('input.input.grow', { type: 'search', placeholder: 'Cari nama atau email…' }); q.addEventListener('input', debounce(() => { f.q = q.value.trim(); f.page = 1; load(); }, 350));
  const filt = (k, opts) => sel(k, opts, '', { 'aria-label': k, onchange: (e) => { f[k] = e.target.value; f.page = 1; load(); } });
  load();
  return h('div.page', head('Pengguna', 'Kelola akun pengguna.'), toolbar(q, filt('status', [['', 'Semua status'], ['active', 'Aktif'], ['suspended', 'Disuspend'], ['pending_deletion', 'Akan dihapus']]), filt('plan', [['', 'Semua paket'], ['FREE', 'Free'], ['PRO', 'Pro'], ['PREMIUM', 'Premium']]), filt('role', [['', 'Semua role'], ['user', 'user'], ['support', 'support'], ['admin', 'admin'], ['super_admin', 'super_admin']])), box);
}
export async function userDetail(ctx) {
  const id = ctx.params.id; const d = await GET(`/admin/users/${id}`); const u = d.user; const me = S.user;
  const act = (label, fn, cls = '') => h(`button.btn.sm${cls ? '.' + cls : ''}`, { onclick: (e) => busy(e.currentTarget, async () => { try { await fn(); } catch (er) { fail(er); } }) }, label);
  const refresh = () => navigate(HW.path(), { replace: true });
  const editRole = async () => {
    const { roles } = await GET('/admin/security/roles').catch(() => ({ roles: null })); if (!roles) { toast('Anda tidak memiliki izin roles.manage', 'err'); return; }
    const s = sel('roleId', roles.map((r) => [r.id, `${r.name} — ${r.description || ''}`]), u.roleId);
    modal({ title: 'Ubah role', body: field('Role', s), actions: [{ label: 'Batal' }, { label: 'Simpan', kind: 'primary', onClick: async (c) => { await PATCH(`/admin/users/${id}`, { roleId: +s.value }); toast('Role diubah'); c(); refresh(); } }] });
  };
  const grant = () => {
    const p = sel('planCode', [['PRO', 'Pro'], ['PREMIUM', 'Premium'], ['ULTRA', 'Ultra'], ['FREE', 'Free']], 'PRO'); const days = h('input.input', { type: 'number', min: 1, max: 3650, value: 30 });
    modal({ title: 'Berikan paket manual', body: h('div.col', field('Paket', p), field('Durasi (hari)', days), h('p.xs.muted', 'Menggantikan langganan aktif. Dicatat di audit log dan pengguna mendapat notifikasi.')), actions: [{ label: 'Batal' }, { label: 'Berikan', kind: 'primary', onClick: async (c) => { await POST(`/admin/users/${id}/grant`, { planCode: p.value, days: +days.value }); toast('Paket diberikan'); c(); refresh(); } }] });
  };
  const edit = () => {
    const f = h('form.col', field('Nama', h('input.input', { name: 'name', value: u.name })), field('Email', h('input.input', { name: 'email', type: 'email', value: u.email })), h('label.check', h('input', { type: 'checkbox', name: 'verified', checked: u.verified }), 'Email terverifikasi'));
    modal({ title: 'Edit pengguna', body: f, actions: [{ label: 'Batal' }, { label: 'Simpan', kind: 'primary', onClick: async (c) => { try { await PATCH(`/admin/users/${id}`, { name: f.name.value, email: f.email.value, verified: f.verified.checked }); toast('Disimpan'); c(); refresh(); } catch (e) { formError(f, e); return false; } } }] });
  };
  const del = async () => {
    const now = await new Promise((res) => modal({ title: 'Hapus pengguna', body: h('p.muted', 'Hapus terjadwal: akun disembunyikan dan data dihapus setelah 30 hari. Hapus sekarang: data pribadi dihapus permanen (catatan keuangan dianonimkan).'), onClose: (v) => res(v),
      actions: [{ label: 'Batal', value: null }, { label: 'Jadwalkan 30 hari', kind: 'danger', value: false }, { label: 'Hapus sekarang', kind: 'danger', value: true }] }));
    if (now === null || now === undefined) return;
    if (!(await confirmDialog({ title: 'Yakin?', message: `${u.email} — tindakan ini tercatat di audit log.`, danger: true, confirmLabel: 'Ya, hapus' }))) return;
    await DEL(`/admin/users/${id}${now ? '?now=1' : ''}`); toast('Pengguna dihapus'); navigate('/admin/users');
  };
  return h('div.page', h('a.small', { href: '/admin/users', 'data-link': '' }, '← Users'), head(u.name, u.email,
    can('users.update') ? act('Edit', edit) : null, can('subscriptions.manage') ? act('Berikan paket', grant) : null, can('users.update') ? act('Reset akses', async () => { if (await confirmDialog({ title: 'Reset akses?', message: 'Semua sesi dihentikan dan tautan reset password dikirim ke email pengguna.' })) { await POST(`/admin/users/${id}/reset-access`); toast('Tautan reset dikirim'); } }) : null,
    can('roles.manage') ? act('Ubah role', editRole) : null,
    can('users.suspend') && u.status === 'active' ? act('Suspend', async () => { if (await confirmDialog({ title: 'Suspend akun?', message: 'Pengguna langsung keluar dan tidak bisa login.', danger: true, confirmLabel: 'Suspend' })) { await POST(`/admin/users/${id}/suspend`); toast('Disuspend'); refresh(); } }, 'danger') : null,
    can('users.suspend') && u.status === 'suspended' ? act('Aktifkan', async () => { await POST(`/admin/users/${id}/activate`); toast('Diaktifkan'); refresh(); }) : null,
    can('users.delete') && u.id !== me.id ? act('Hapus', del, 'danger') : null),
  h('div.grid.g4.mb', stat('Status', u.status), stat('Role', u.role), stat('Paket', d.plan.name), stat('Sesi aktif', num(d.activeSessions))),
  h('div.grid.g4.mb', stat('Pesan 30 hari', num(d.usage30d.messages)), stat('Token masuk', num(d.usage30d.tokensIn)), stat('Token keluar', num(d.usage30d.tokensOut)), stat('Biaya AI', `$${d.usage30d.costUsd.toFixed(3)}`)),
  h('div.grid.g2', h('div.card', h('h3', 'Langganan'), table([{ label: 'Paket', key: 'plan' }, { label: 'Status', render: (x) => statusBadge(x.status) }, { label: 'Berakhir', render: (x) => dt(x.current_period_end) }], d.subscriptions, { empty: 'Belum ada' })),
    h('div.card', h('h3', 'Transaksi terakhir'), table([{ label: 'Order', render: (x) => h('code.xs', x.order_id) }, { label: 'Jumlah', num: true, render: (x) => rupiah(x.amount) }, { label: 'Status', render: (x) => statusBadge(x.status) }], d.transactions, { empty: 'Belum ada' }))),
  h('div.card.mt', h('h3', 'Aktivitas terakhir'), table([{ label: 'Waktu', render: (x) => dt(x.created_at) }, { label: 'Aksi', render: (x) => h('code.xs', x.action) }, { label: 'IP', key: 'ip' }], d.activity, { empty: 'Belum ada aktivitas' })));
}

// ---------------------------------------------------------------- subscriptions
export async function subscriptions() {
  const f = { q: '', status: '', plan: '', page: 1 }; const box = h('div');
  const load = async () => {
    box.replaceChildren(skeleton(6, 34));
    try { const r = await GET(`/admin/subscriptions${qs({ ...f, limit: 20 })}`);
      box.replaceChildren(table([{ label: 'Pengguna', render: (s) => h('a', { href: `/admin/users/${s.user_id}`, 'data-link': '' }, s.name, h('div.xs.muted', s.email)) }, { label: 'Paket', render: (s) => h('span.badge.pro', s.plan) }, { label: 'Status', render: (s) => statusBadge(s.status) }, { label: 'Siklus', key: 'billing_cycle' },
        { label: 'Dibayar', num: true, render: (s) => rupiah(s.price_paid) }, { label: 'Berakhir', render: (s) => h('span', dt(s.current_period_end), s.cancel_at_period_end ? h('span.badge.warn', { style: 'margin-left:6px' }, 'berhenti') : null) }], r.subscriptions, { empty: 'Tidak ada langganan.' }), pager(r, (p) => { f.page = p; load(); }));
    } catch (e) { box.replaceChildren(errorState(e, load)); }
  };
  const q = h('input.input.grow', { type: 'search', placeholder: 'Cari pengguna…' }); q.addEventListener('input', debounce(() => { f.q = q.value.trim(); f.page = 1; load(); }, 350));
  load(); return h('div.page', head('Langganan', 'Semua langganan pengguna.'), toolbar(q, sel('status', [['', 'Semua status'], ['active', 'Aktif'], ['trialing', 'Trial'], ['grace', 'Masa tenggang'], ['expired', 'Berakhir'], ['cancelled', 'Dibatalkan']], '', { onchange: (e) => { f.status = e.target.value; f.page = 1; load(); } }),
    sel('plan', [['', 'Semua paket'], ['PRO', 'Pro'], ['PREMIUM', 'Premium'], ['ULTRA', 'Ultra']], '', { onchange: (e) => { f.plan = e.target.value; f.page = 1; load(); } })), box);
}

// ---------------------------------------------------------------- payments
export async function payments() {
  return h('div.page', head('Pembayaran', 'Transaksi, invoice, webhook, dan gateway.'), tabs([['tx', 'Transaksi', txTab], ['inv', 'Invoice', invTab], ['hook', 'Webhook log', hookTab], ['gw', 'Gateway', gwTab]]));
}
function txTab() {
  const f = { q: '', status: '', gateway: '', page: 1 }; const box = h('div'); const sum = h('div.xs.muted');
  const load = async () => {
    box.replaceChildren(skeleton(6, 34));
    try { const r = await GET(`/admin/transactions${qs({ ...f, limit: 20 })}`); sum.textContent = `${num(r.total)} transaksi · total lunas pada filter: ${rupiah(r.paidSum)}`;
      box.replaceChildren(table([{ label: 'Tanggal', render: (t) => dt(t.created_at) }, { label: 'Order', render: (t) => h('code.xs', t.order_id) }, { label: 'Pengguna', key: 'email' }, { label: 'Paket', render: (t) => `${t.plan} · ${t.billing_cycle === 'yearly' ? 'thn' : 'bln'}` }, { label: 'Jumlah', num: true, render: (t) => rupiah(t.amount) },
        { label: 'Gateway', render: (t) => `${t.gateway}${t.payment_method ? ` / ${t.payment_method}` : ''}` }, { label: 'Status', render: (t) => statusBadge(t.status) }, { label: '', render: (t) => h('button.btn.ghost.sm', { onclick: () => txDetail(t.id, load) }, 'Detail') }], r.transactions, { empty: 'Tidak ada transaksi.' }), pager(r, (p) => { f.page = p; load(); }));
    } catch (e) { box.replaceChildren(errorState(e, load)); }
  };
  const q = h('input.input.grow', { type: 'search', placeholder: 'Cari order / email…' }); q.addEventListener('input', debounce(() => { f.q = q.value.trim(); f.page = 1; load(); }, 350));
  load();
  return h('div', toolbar(q, sel('status', [['', 'Semua status'], ['pending', 'Menunggu'], ['paid', 'Lunas'], ['failed', 'Gagal'], ['expired', 'Kedaluwarsa'], ['cancelled', 'Dibatalkan'], ['refunded', 'Direfund']], '', { onchange: (e) => { f.status = e.target.value; f.page = 1; load(); } }),
    sel('gateway', [['', 'Semua gateway'], ['midtrans', 'Midtrans'], ['mock', 'Sandbox']], '', { onchange: (e) => { f.gateway = e.target.value; f.page = 1; load(); } })), sum, box);
}
async function txDetail(id, reload) {
  const body = h('div', skeleton(5)); modal({ title: 'Detail transaksi', wide: true, body, actions: [{ label: 'Tutup' }] });
  try {
    const { transaction: t, webhooks } = await GET(`/admin/transactions/${id}`);
    const rows = [['Order', t.order_id], ['Pengguna', `${t.name} <${t.email}>`], ['Paket', `${t.plan} (${t.billing_cycle})`], ['Dasar', rupiah(t.base_amount)], ['Diskon', rupiah(t.discount)], ['Kredit', rupiah(t.credit_applied)], ['Total', rupiah(t.amount)], ['Gateway', `${t.gateway}${t.gateway_ref ? ` · ${t.gateway_ref}` : ''}`], ['Metode', t.payment_method || '—'], ['Dibuat', dt(t.created_at)], ['Dibayar', dt(t.paid_at)], ['Invoice', t.invoice || '—']];
    body.replaceChildren(h('div.row.between.mb', statusBadge(t.status), h('div.row', t.status === 'paid' && can('payments.refund') ? h('button.btn.danger.sm', { onclick: async () => { const note = await promptDialog({ title: 'Refund transaksi', label: 'Alasan refund', multiline: true, confirmLabel: 'Proses refund' }); if (note) { await POST(`/admin/transactions/${id}/refund`, { note }).then((r) => { toast(r.message); document.querySelector('.overlay')?.remove(); reload(); }, fail); } } }, 'Refund') : null)),
    h('dl.kv', rows.flatMap(([k, v]) => [h('dt', k), h('dd', String(v))])), h('h4', { style: 'margin-top:18px' }, 'Webhook terkait'), table([{ label: 'Waktu', render: (x) => dt(x.received_at) }, { label: 'Event', render: (x) => h('code.xs', x.event_id) }, { label: 'Signature', render: (x) => (x.signature_valid ? h('span.badge.ok', 'valid') : h('span.badge.bad', 'tidak valid')) }, { label: 'Status', render: (x) => statusBadge(x.status) }, { label: 'Error', render: (x) => x.error || '—' }], webhooks, { empty: 'Belum ada webhook' }));
  } catch (e) { body.replaceChildren(errorState(e)); }
}
async function invTab() { const r = await GET('/admin/invoices?limit=50'); return table([{ label: 'Nomor', key: 'number' }, { label: 'Pengguna', key: 'email' }, { label: 'Order', render: (x) => h('code.xs', x.order_id) }, { label: 'Jumlah', num: true, render: (x) => rupiah(x.amount) }, { label: 'Status', render: (x) => statusBadge(x.status) }, { label: 'Terbit', render: (x) => dt(x.issued_at) }], r.invoices, { empty: 'Belum ada invoice.' }); }
async function hookTab() { const r = await GET('/admin/webhooks?limit=100'); return table([{ label: 'Diterima', render: (x) => dt(x.received_at) }, { label: 'Gateway', key: 'gateway' }, { label: 'Event', render: (x) => h('code.xs', x.event_id) }, { label: 'Order', render: (x) => x.order_id || '—' }, { label: 'Signature', render: (x) => (x.signature_valid ? h('span.badge.ok', 'valid') : h('span.badge.bad', 'tidak valid')) }, { label: 'Status', render: (x) => statusBadge(x.status) }, { label: 'Error', render: (x) => x.error || '—' }], r.webhooks, { empty: 'Belum ada webhook.' }); }
async function gwTab() {
  const r = await GET('/admin/gateways'); const rec = h('div');
  return h('div', h('div.auto-grid', r.gateways.map((g) => h('div.card', h('div.row.between', h('h3', { style: 'margin:0' }, g.label.split(' (')[0]), g.enabled ? h('span.badge.ok', 'Aktif') : h('span.badge', 'Nonaktif')), h('p.small.muted', g.label),
    g.webhookUrl ? h('div', h('div.xs.faint', 'Webhook URL (daftarkan di dashboard gateway)'), h('code.small', { style: 'word-break:break-all' }, g.webhookUrl)) : null, !g.enabled ? h('p.xs.faint', { style: 'margin-bottom:0' }, 'Atur kunci di System Settings → Pembayaran.') : null))),
  h('div.card.mt', h('div.card-h', h('h3', 'Rekonsiliasi dengan gateway'), h('button.btn.sm', { onclick: (e) => busy(e.currentTarget, async () => { try { const x = await POST('/admin/payments/reconcile'); rec.replaceChildren(h('p', `Dicek ${x.checked} transaksi · ${x.mismatches.length} tidak cocok.`), x.rows.length ? table([{ label: 'Order', key: 'orderId' }, { label: 'Lokal', key: 'local' }, { label: 'Gateway', render: (y) => y.remote || y.error || '—' }, { label: 'Cocok', render: (y) => (y.match ? '✓' : '✕') }], x.rows) : null); } catch (er) { fail(er); } }) }, 'Jalankan')),
    h('p.small.muted', 'Membandingkan status 7 hari terakhir di database dengan status di Midtrans.'), rec));
}

// ---------------------------------------------------------------- plans & coupons
export async function plans() { return h('div.page', head('Paket & Kupon', 'Harga, kuota, dan kupon — perubahan berlaku langsung.'), tabs([['plans', 'Paket & kuota', plansTab], ['coupons', 'Kupon', couponsTab]])); }
async function plansTab() {
  const { plans: list, catalog } = await GET('/admin/plans'); const box = h('div.col.gap-l');
  const reload = async () => { box.replaceChildren(await plansTab()); };
  const planForm = (p) => {
    const f = h('form.col', { novalidate: true },
      h('div.grid.g2', field('Kode', h('input.input', { name: 'code', value: p?.code || '', disabled: !!p, placeholder: 'TEAM' })), field('Nama', h('input.input', { name: 'name', value: p?.name || '' }))), field('Deskripsi', h('input.input', { name: 'description', value: p?.description || '' })),
      h('div.grid.g2', field('Harga bulanan (Rp)', h('input.input', { name: 'priceMonthly', type: 'number', min: 0, value: p?.priceMonthly ?? 0 })), field('Harga tahunan (Rp)', h('input.input', { name: 'priceYearly', type: 'number', min: 0, value: p?.priceYearly ?? 0 }))),
      h('div.grid.g3', field('Level (tier)', h('input.input', { name: 'tier', type: 'number', min: 0, max: 9, value: p?.tier ?? 1 })), field('Trial (hari)', h('input.input', { name: 'trialDays', type: 'number', min: 0, max: 90, value: p?.trialDays ?? 0 })), field('Masa tenggang (hari)', h('input.input', { name: 'graceDays', type: 'number', min: 0, max: 30, value: p?.graceDays ?? 3 }))),
      h('div.row.wrap.gap-l', h('label.row', bool('isActive', p ? p.isActive : true), 'Aktif'), h('label.row', bool('isPublic', p ? p.isPublic : true), 'Tampil di halaman harga'), field('Urutan', h('input.input', { name: 'sortOrder', type: 'number', value: p?.sortOrder ?? 99, style: 'width:90px' }))));
    const val = () => { const v = Object.fromEntries(new FormData(f)); const o = { name: v.name, description: v.description || null, priceMonthly: +v.priceMonthly, priceYearly: +v.priceYearly, tier: +v.tier, trialDays: +v.trialDays, graceDays: +v.graceDays, sortOrder: +v.sortOrder, isActive: f.isActive.checked, isPublic: f.isPublic.checked }; if (!p) o.code = v.code; return o; };
    modal({ title: p ? `Edit paket ${p.code}` : 'Paket baru', wide: true, body: f, actions: [{ label: 'Batal' }, { label: 'Simpan', kind: 'primary', onClick: async (c) => { try { if (p) await PATCH(`/admin/plans/${p.id}`, val()); else await POST('/admin/plans', val()); toast('Paket disimpan'); c(); reload(); } catch (e) { formError(f, e); return false; } } }] });
  };
  const featForm = (p) => {
    const rows = Object.keys(catalog).map((k) => { const cur = p.features.find((x) => x.key === k) || { enabled: false, limit: 0, period: 'month' }; return { k, cur, en: h('input', { type: 'checkbox', checked: cur.enabled }), lim: h('input.input', { type: 'number', min: 0, value: cur.limit ?? '', placeholder: '∞', style: 'width:110px' }), per: sel('p', [['day', 'per hari'], ['month', 'per bulan'], ['total', 'total']], cur.period) }; });
    modal({ title: `Fitur & kuota — ${p.name}`, wide: true, body: h('div', h('p.small.muted', 'Kosongkan batas = tanpa batas. Kuota diperiksa di server pada setiap permintaan, berlaku langsung bagi semua pengguna paket ini.'),
      h('div.tbl-wrap', h('table.tbl', h('thead', h('tr', h('th', 'Fitur'), h('th', 'Aktif'), h('th', 'Batas'), h('th', 'Periode'))), h('tbody', rows.map((r) => h('tr', h('td', FEATURE_LABEL[r.k] || r.k), h('td', r.en), h('td', r.lim), h('td', r.per))))))),
    actions: [{ label: 'Batal' }, { label: 'Simpan kuota', kind: 'primary', onClick: async (c) => { await PUT(`/admin/plans/${p.id}/features`, { features: rows.map((r) => ({ key: r.k, enabled: r.en.checked, limit: r.lim.value === '' ? null : Math.max(0, +r.lim.value), period: r.per.value })) }); toast('Kuota disimpan'); c(); reload(); } }] });
  };
  box.append(h('div.right', can('plans.manage') ? h('button.btn.primary', { onclick: () => planForm(null) }, '+ Paket baru') : null), h('div.auto-grid', list.map((p) => h('div.card.col', h('div.row.between', h('h3', { style: 'margin:0' }, p.name), h('span.badge.pro', p.code)),
    h('div', { style: 'font-size:22px;font-weight:800;color:var(--text-strong)' }, p.priceMonthly ? rupiah(p.priceMonthly) : 'Gratis', p.priceMonthly ? h('small.muted', ' /bln') : null), h('div.small.muted', `${rupiah(p.priceYearly)} /thn · trial ${p.trialDays}h · tenggang ${p.graceDays}h`),
    h('div.row.wrap', p.isActive ? h('span.badge.ok', 'Aktif') : h('span.badge.bad', 'Nonaktif'), p.isPublic ? h('span.badge', 'Publik') : h('span.badge', 'Tersembunyi'), h('span.badge.info', `${p.subscribers} pelanggan`)),
    h('div.row', { style: 'margin-top:auto' }, h('button.btn.sm', { onclick: () => planForm(p) }, 'Edit'), h('button.btn.sm', { onclick: () => featForm(p) }, 'Kuota & fitur'),
      p.code !== 'FREE' && !p.subscribers ? h('button.btn.ghost.sm', { style: 'color:var(--red)', onclick: async () => { if (await confirmDialog({ title: 'Hapus paket?', message: p.name, danger: true, confirmLabel: 'Hapus' })) await DEL(`/admin/plans/${p.id}`).then(() => { toast('Dihapus'); reload(); }, fail); } }, 'Hapus') : null)))));
  return box;
}
async function couponsTab() {
  const { coupons } = await GET('/admin/coupons'); const { plans: pl } = await GET('/admin/plans'); const box = h('div'); const reload = async () => { box.replaceChildren(await couponsTab()); };
  const create = () => {
    const f = h('form.col', field('Kode', h('input.input', { name: 'code', placeholder: 'HEMAT20', style: 'text-transform:uppercase' })), h('div.grid.g2', field('Tipe', sel('discountType', [['percent', 'Persen (%)'], ['fixed', 'Nominal (Rp)']], 'percent')), field('Nilai', h('input.input', { name: 'discountValue', type: 'number', min: 1, value: 10 }))),
      h('div.grid.g2', field('Berlaku untuk', sel('planId', [['', 'Semua paket'], ...pl.map((p) => [p.id, p.name])], '')), field('Maks. pemakaian', h('input.input', { name: 'maxRedemptions', type: 'number', min: 1, placeholder: '∞' }))), field('Berlaku sampai', h('input.input', { name: 'validUntil', type: 'datetime-local' })));
    modal({ title: 'Kupon baru', body: f, actions: [{ label: 'Batal' }, { label: 'Buat', kind: 'primary', onClick: async (c) => { const v = Object.fromEntries(new FormData(f)); try { await POST('/admin/coupons', { code: v.code, discountType: v.discountType, discountValue: +v.discountValue, ...(v.planId ? { planId: +v.planId } : {}), ...(v.maxRedemptions ? { maxRedemptions: +v.maxRedemptions } : {}), ...(v.validUntil ? { validUntil: new Date(v.validUntil).toISOString() } : {}) }); toast('Kupon dibuat'); c(); reload(); } catch (e) { formError(f, e); return false; } } }] });
  };
  box.append(h('div.right.mb', h('button.btn.primary', { onclick: create }, '+ Kupon baru')), table([{ label: 'Kode', render: (c) => h('code', c.code) }, { label: 'Diskon', render: (c) => (c.discount_type === 'percent' ? `${c.discount_value}%` : rupiah(c.discount_value)) }, { label: 'Paket', render: (c) => pl.find((p) => p.id === c.plan_id)?.name || 'Semua' },
    { label: 'Terpakai', render: (c) => `${c.redeemed_count}${c.max_redemptions ? ` / ${c.max_redemptions}` : ''}` }, { label: 'Sampai', render: (c) => (c.valid_until ? dt(c.valid_until) : '—') }, { label: 'Aktif', render: (c) => h('label.switch', h('input', { type: 'checkbox', checked: !!c.is_active, onchange: async (e) => { await PATCH(`/admin/coupons/${c.id}`, { isActive: e.target.checked }).catch((er) => { fail(er); e.target.checked = !e.target.checked; }); } }), h('i')) },
    { label: '', render: (c) => h('button.btn.ghost.sm', { style: 'color:var(--red)', onclick: async () => { if (await confirmDialog({ title: 'Hapus kupon?', message: c.code, danger: true, confirmLabel: 'Hapus' })) await DEL(`/admin/coupons/${c.id}`).then(reload, fail); } }, 'Hapus') }], coupons, { empty: 'Belum ada kupon.' }));
  return box;
}

// ---------------------------------------------------------------- AI management
export async function ai() { return h('div.page', head('AI', 'Provider, model, dan pemakaian AI.'), tabs([['prov', 'Provider', provTab], ['models', 'Model', modelsTab], ['ollama', 'Ollama (lokal)', ollamaTab], ['usage', 'Pemakaian', aiUsageTab]])); }
// Phase 3B: Ollama opsional — status, model terpasang, daftarkan (tanpa unduh otomatis)
async function ollamaTab() {
  const box = h('div');
  const load = async (fresh) => {
    box.replaceChildren(skeleton(3, 30));
    try {
      const d = await GET(`/admin/ai/ollama${fresh ? '?fresh=1' : ''}`); const st = d.status; const reg = new Set(d.registered.map((m) => m.name));
      box.replaceChildren(
        h('div.alert.mb', 'Opsional. HoWhy TIDAK pernah mengunduh model. Pasang Ollama dan model sendiri (mis. ', h('code', 'ollama pull qwen2.5:3b'), '), nyalakan penyedia di tab Provider, lalu daftarkan model di sini. Default & level Central Brain tidak berubah; biaya model lokal dicatat 0.'),
        h('div.card.col.mb', h('div.row.between', h('h3', { style: 'margin:0' }, 'Server Ollama'), h('span', { class: `badge ${st.up ? 'ok' : ''}` }, st.up ? `Hidup · v${st.version || '?'}` : 'Tidak terjangkau')),
          h('div.small.muted', `${st.baseUrl} · penyedia ${d.provider?.enabled ? 'aktif' : 'nonaktif'}`), st.error ? h('div.xs', { style: 'color:var(--red)' }, st.error) : null,
          h('button.btn.sm', { style: 'align-self:flex-start', onclick: () => load(true) }, 'Periksa ulang')),
        h('div.card.col', h('h3', `Model terpasang (${st.models.length})`), st.models.length ? h('div.col', st.models.map((m) => h('div.row.between', h('div', h('b', m.name), h('div.xs.faint', [m.parameterSize, m.quantization, m.sizeGB ? `${m.sizeGB} GB` : null, m.capabilities.vision ? 'vision' : null].filter(Boolean).join(' · '))),
          reg.has(m.name) ? h('span.badge.ok', 'Terdaftar') : h('button.btn.sm', { onclick: async (e) => { await busy(e.currentTarget, async () => { try { await POST('/admin/ai/ollama/models', { name: m.name }); toast('Model didaftarkan'); load(true); } catch (er) { fail(er); } }); } }, 'Daftarkan'))))
            : h('p.muted', st.up ? 'Belum ada model terpasang di Ollama.' : 'Nyalakan Ollama untuk melihat model.')));
    } catch (e) { box.replaceChildren(errorState(e, () => load(true))); }
  };
  load(false); return box;
}
async function provTab() {
  const { providers } = await GET('/admin/ai/providers'); const box = h('div'); const reload = async () => { box.replaceChildren(await provTab()); };
  box.append(h('div.alert.mb', 'API key disimpan terenkripsi dan tidak pernah ditampilkan kembali. Key dari environment (.env) tetap bisa dipakai bila key admin kosong.'),
    h('div.auto-grid', providers.map((p) => h('div.card.col', h('div.row.between', h('h3', { style: 'margin:0' }, p.name), h('label.switch', h('input', { type: 'checkbox', checked: p.enabled, onchange: async (e) => { await PATCH(`/admin/ai/providers/${p.id}`, { enabled: e.target.checked }).then(() => toast(e.target.checked ? 'Provider diaktifkan' : 'Provider dinonaktifkan'), (er) => { fail(er); e.target.checked = !e.target.checked; }); } }), h('i'))),
      h('div.small.muted', { style: 'word-break:break-all' }, p.baseUrl), h('div.row.wrap', p.keyConfigured ? h('span.badge.ok', `Key aktif (${p.keySource === 'admin' ? 'dari admin' : 'dari .env'})`) : h('span.badge.bad', 'Belum ada key'), p.health ? statusBadge(p.health) : null),
      p.lastError ? h('div.xs', { style: 'color:var(--red)' }, p.lastError) : null, p.lastCheckedAt ? h('div.xs.faint', `Dicek ${ago(p.lastCheckedAt)}`) : null,
      h('div.row.wrap', { style: 'margin-top:auto' }, h('button.btn.sm', { onclick: async () => { const k = await promptDialog({ title: `API key ${p.name}`, label: 'Tempel API key baru', type: 'password' }); if (k) await PATCH(`/admin/ai/providers/${p.id}`, { apiKey: k }).then(() => { toast('Key disimpan'); reload(); }, fail); } }, p.keyConfigured ? 'Ganti key' : 'Atur key'),
        p.keySource === 'admin' ? h('button.btn.ghost.sm', { style: 'color:var(--red)', onclick: async () => { await PATCH(`/admin/ai/providers/${p.id}`, { apiKey: null }).then(() => { toast('Key dihapus'); reload(); }, fail); } }, 'Hapus key') : null,
        h('button.btn.sm', { onclick: (e) => busy(e.currentTarget, async () => { try { const r = await POST(`/admin/ai/providers/${p.id}/health`); toast(r.status === 'healthy' ? `Sehat (${r.latencyMs} ms)` : `Bermasalah: ${r.error || r.status}`, r.status === 'healthy' ? 'ok' : 'err', 7000); reload(); } catch (er) { fail(er); } }) }, 'Cek koneksi'),
        h('button.btn.ghost.sm', { onclick: async () => { const u = await promptDialog({ title: 'Base URL', label: 'Endpoint API', value: p.baseUrl }); if (u) await PATCH(`/admin/ai/providers/${p.id}`, { baseUrl: u }).then(() => { toast('Disimpan'); reload(); }, fail); } }, 'Base URL'))))));
  return box;
}
async function modelsTab() {
  const [{ models }, { providers }] = await Promise.all([GET('/admin/ai/models'), GET('/admin/ai/providers')]); const box = h('div'); const reload = async () => { box.replaceChildren(await modelsTab()); };
  const form = (m) => {
    const f = h('form.col', { novalidate: true }, h('div.grid.g2', field('Provider', sel('providerId', providers.map((p) => [p.id, p.name]), m?.providerId, { disabled: !!m })), field('Nama tampilan', h('input.input', { name: 'displayName', value: m?.displayName || '' }))),
      field('Model key (ID di API provider)', h('input.input', { name: 'modelKey', value: m?.modelKey || '', placeholder: 'gemini-2.5-flash' })),
      h('div.grid.g3', field('Harga input / 1M token ($)', h('input.input', { name: 'inputCost', type: 'number', step: '0.01', min: 0, value: m?.inputCost ?? 0 })), field('Harga output / 1M token ($)', h('input.input', { name: 'outputCost', type: 'number', step: '0.01', min: 0, value: m?.outputCost ?? 0 })), field('Min. tier paket', sel('minPlanTier', [[0, 'Free'], [1, 'Pro'], [2, 'Premium']], m?.minPlanTier ?? 0))),
      h('div.grid.g2', field('Jendela konteks (token, kosongkan bila tidak tahu)', h('input.input', { name: 'contextWindow', type: 'number', min: 0, step: 1, value: m?.contextWindow ?? '' })), field('Kecepatan', sel('latencyClass', [['', 'Tidak diketahui'], ['fast', 'Cepat'], ['medium', 'Sedang'], ['slow', 'Lambat']], m?.capabilities?.latencyClass || ''))),
      h('div.row.wrap.gap-l', h('label.check', h('input', { type: 'checkbox', name: 'vision', checked: m?.capabilities?.vision }), 'Mendukung gambar'), h('label.check', { title: 'Matikan bila model ini sering salah memakai format alat HoWhy (hasil benchmark).' }, h('input', { type: 'checkbox', name: 'tools', checked: m?.capabilities?.tools !== false }), 'Bisa memakai alat'), h('label.check', h('input', { type: 'checkbox', name: 'isEnabled', checked: m ? m.isEnabled : true }), 'Aktif'), h('label.check', h('input', { type: 'checkbox', name: 'isDefault', checked: m?.isDefault }), 'Default')));
    modal({ title: m ? 'Edit model' : 'Model baru', wide: true, body: f, actions: [{ label: 'Batal' }, { label: 'Simpan', kind: 'primary', onClick: async (c) => {
      const v = Object.fromEntries(new FormData(f)); const body = { displayName: v.displayName, modelKey: v.modelKey, inputCost: +v.inputCost, outputCost: +v.outputCost, minPlanTier: +v.minPlanTier, capabilities: { ...Object.fromEntries(['json', 'maxOutput', 'languages'].filter((k) => m?.capabilities?.[k] !== undefined).map((k) => [k, m.capabilities[k]])), text: true, streaming: true, vision: f.vision.checked, tools: f.tools.checked, ...(v.latencyClass ? { latencyClass: v.latencyClass } : {}) }, contextWindow: v.contextWindow ? Math.floor(+v.contextWindow) : null, isEnabled: f.isEnabled.checked, isDefault: f.isDefault.checked };
      try { if (m) await PATCH(`/admin/ai/models/${m.id}`, body); else await POST('/admin/ai/models', { ...body, providerId: +v.providerId }); toast('Model disimpan'); c(); reload(); } catch (e) { formError(f, e); return false; } } }] });
  };
  box.append(h('div.right.mb', h('button.btn.primary', { onclick: () => form(null) }, '+ Model baru')), table([{ label: 'Model', render: (m) => h('span', h('b', m.displayName), m.isDefault ? h('span.badge.info', { style: 'margin-left:6px' }, 'default') : null, h('div.xs.muted', `${m.provider} · ${m.modelKey}`)) }, { label: 'Tier', render: (m) => ['Free', 'Pro', 'Premium'][m.minPlanTier] || m.minPlanTier }, { label: 'Vision', render: (m) => (m.capabilities.vision ? '✓' : '—') },
    { label: 'In / Out ($/1M)', render: (m) => `${m.inputCost} / ${m.outputCost}` }, { label: 'Aktif', render: (m) => h('label.switch', h('input', { type: 'checkbox', checked: m.isEnabled, onchange: async (e) => { await PATCH(`/admin/ai/models/${m.id}`, { isEnabled: e.target.checked }).catch((er) => { fail(er); e.target.checked = !e.target.checked; }); } }), h('i')) },
    { label: '', render: (m) => h('div.row.gap-s', h('button.btn.ghost.sm', { onclick: () => form(m) }, 'Edit'), h('button.btn.ghost.sm', { style: 'color:var(--red)', onclick: async () => { if (await confirmDialog({ title: 'Hapus model?', message: m.displayName, danger: true, confirmLabel: 'Hapus' })) await DEL(`/admin/ai/models/${m.id}`).then(reload, fail); } }, 'Hapus')) }], models, { empty: 'Belum ada model.' }));
  return box;
}
// Biaya harian 14 hari dari /admin/ai/budget (dijumlah lintas penyedia); hari tanpa pemakaian bernilai 0.
function costDaily(b) {
  if (!b) return h('p.small.muted', 'Data biaya tidak tersedia.');
  const days = Array.from({ length: 14 }, (_, i) => new Date(Date.now() - (13 - i) * 864e5).toISOString().slice(0, 10));
  const sum = Object.fromEntries(days.map((d) => [d, 0])); for (const r of b.daily) if (r.date in sum) sum[r.date] += r.costUsd;
  return h('div', barChart(days.map((d) => Math.round(sum[d] * 100) / 100), days.map((d) => d.slice(5))),
    h('p.xs.faint', `Total 14 hari: $${days.reduce((s, d) => s + sum[d], 0).toFixed(2)}${b.budgetUsd ? ` · anggaran harian $${b.budgetUsd}` : ''}`));
}
async function aiUsageTab() {
  const [d, q, b] = await Promise.all([GET('/admin/ai/usage?days=30'), GET('/admin/ai/quality?days=30').catch(() => ({ models: [] })), GET('/admin/ai/budget').catch(() => null)]);
  const budget = b ? h('div.grid.g3.mb', stat('Biaya AI hari ini', `$${b.todayUsd.toFixed(2)}`), stat('Anggaran harian', b.budgetUsd ? `$${b.budgetUsd}` : 'Tanpa batas'),
    stat('Mode hemat', b.economy ? 'AKTIF — jawaban memakai AI cepat' : 'Tidak aktif')) : null;
  // Kualitas per model (Evaluation Engine): penilaian pengguna, cadangan, jawaban terhenti, ditandai pemeriksa, latensi.
  const quality = h('div.card.mb', h('h3', 'Kualitas per model (30 hari)'), h('p.xs.faint', 'Kepuasan = 👍 / (👍 + 👎). Latensi dan "ditandai" hanya dari jawaban jalur Central Brain.'),
    table([{ label: 'Model', key: 'model' }, { label: 'Jawaban', num: true, render: (x) => num(x.answers) }, { label: '👍', num: true, render: (x) => num(x.up) }, { label: '👎', num: true, render: (x) => num(x.down) },
      { label: 'Kepuasan', num: true, render: (x) => (x.satisfaction == null ? '—' : `${x.satisfaction}%`) }, { label: 'Cadangan', num: true, render: (x) => num(x.fallbacks) }, { label: 'Dihentikan', num: true, render: (x) => num(x.stopped) },
      { label: 'Ditandai', num: true, render: (x) => num(x.flagged) }, { label: 'Latensi model', num: true, render: (x) => (x.avgModelMs == null ? '—' : `${num(x.avgModelMs)} ms`) }], q.models, { empty: 'Belum ada jawaban' }));
  return h('div', h('div.grid.g3.mb', stat('Token masuk (30 hari)', num(d.totals.tokensIn)), stat('Token keluar (30 hari)', num(d.totals.tokensOut)), stat('Estimasi biaya', `$${d.totals.costUsd.toFixed(2)}`)), budget, quality,
    h('div.grid.g2.mb', h('div.card', h('h3', 'Token per hari'), barChart(d.daily.map((x) => x.value), d.daily.map((x) => x.date.slice(5)))),
      h('div.card', h('h3', 'Biaya AI per hari (USD, 14 hari)'), costDaily(b))),
    h('div.grid.g2', h('div', h('h3', 'Per model'), table([{ label: 'Model', render: (x) => `${x.model} (${x.provider})` }, { label: 'Request', num: true, render: (x) => num(x.requests) }, { label: 'Token', num: true, render: (x) => num(x.tokensIn + x.tokensOut) }, { label: 'Biaya', num: true, render: (x) => `$${x.costUsd.toFixed(3)}` }], d.byModel, { empty: 'Belum ada pemakaian' })),
      h('div', h('h3', 'Pengguna teratas'), table([{ label: 'Email', key: 'email' }, { label: 'Pesan', num: true, render: (x) => num(x.requests) }, { label: 'Token', num: true, render: (x) => num(x.tokens) }, { label: 'Biaya', num: true, render: (x) => `$${x.costUsd.toFixed(3)}` }], d.topUsers, { empty: 'Belum ada pemakaian' }))));
}

// ---------------------------------------------------------------- content
export async function content() { return h('div.page', head('Konten', 'Halaman, FAQ, dan pengumuman.'), tabs([['pages', 'Halaman', pagesTab], ['faq', 'FAQ', faqTab], ['ann', 'Pengumuman', annTab]])); }
async function pagesTab() {
  const { pages } = await GET('/admin/content/pages'); const box = h('div'); const reload = async () => { box.replaceChildren(await pagesTab()); };
  const edit = async (slug) => {
    const p = slug ? (await GET(`/admin/content/pages/${slug}`)).page : null;
    const f = h('form.col', { novalidate: true }, h('div.grid.g2', field('Slug (URL)', h('input.input', { name: 'slug', value: p?.slug || '', disabled: !!p, placeholder: 'kebijakan-refund' })), field('Jenis', sel('kind', [['page', 'Halaman'], ['blog', 'Blog']], p?.kind || 'page'))), field('Judul', h('input.input', { name: 'title', value: p?.title || '' })), field('Ringkasan', h('input.input', { name: 'excerpt', value: p?.excerpt || '' })),
      field('Isi (Markdown)', h('textarea.input', { name: 'body', rows: 14, style: 'font-family:var(--mono);font-size:13px' }, p?.body || '')), h('label.check', h('input', { type: 'checkbox', name: 'isPublished', checked: p ? p.is_published : true }), 'Terbitkan'));
    modal({ title: p ? `Edit: ${p.title}` : 'Halaman baru', wide: true, body: f, actions: [{ label: 'Batal' }, { label: 'Simpan', kind: 'primary', onClick: async (c) => { const v = Object.fromEntries(new FormData(f)); try { await PUT(`/admin/content/pages/${p?.slug || v.slug}`, { kind: v.kind, title: v.title, excerpt: v.excerpt || null, body: v.body, isPublished: f.isPublished.checked }); toast('Tersimpan'); c(); reload(); } catch (e) { formError(f, e); return false; } } }] });
  };
  box.append(h('div.right.mb', h('button.btn.primary', { onclick: () => edit(null) }, '+ Halaman baru')), table([{ label: 'Judul', render: (p) => h('span', h('b', p.title), h('div.xs.muted', `/${p.kind === 'blog' ? 'p' : ''}${p.kind === 'blog' ? '/' : ''}${p.slug}`)) }, { label: 'Jenis', key: 'kind' }, { label: 'Status', render: (p) => (p.is_published ? h('span.badge.ok', 'Terbit') : h('span.badge', 'Draft')) }, { label: 'Diperbarui', render: (p) => ago(p.updated_at) },
    { label: '', render: (p) => h('div.row.gap-s', h('button.btn.ghost.sm', { onclick: () => edit(p.slug) }, 'Edit'), !['terms', 'privacy', 'about'].includes(p.slug) ? h('button.btn.ghost.sm', { style: 'color:var(--red)', onclick: async () => { if (await confirmDialog({ title: 'Hapus halaman?', message: p.title, danger: true, confirmLabel: 'Hapus' })) await DEL(`/admin/content/pages/${p.slug}`).then(reload, fail); } }, 'Hapus') : null) }], pages));
  return box;
}
async function faqTab() {
  const { faqs } = await GET('/admin/content/faqs'); const box = h('div'); const reload = async () => { box.replaceChildren(await faqTab()); };
  const edit = (x) => {
    const f = h('form.col', field('Pertanyaan', h('input.input', { name: 'question', value: x?.question || '' })), field('Jawaban', h('textarea.input', { name: 'answer', rows: 6 }, x?.answer || '')), h('div.row', field('Urutan', h('input.input', { name: 'sortOrder', type: 'number', value: x?.sort_order ?? 0, style: 'width:100px' })), h('label.check', h('input', { type: 'checkbox', name: 'isPublished', checked: x ? !!x.is_published : true }), 'Tampilkan')));
    modal({ title: x ? 'Edit FAQ' : 'FAQ baru', body: f, actions: [{ label: 'Batal' }, { label: 'Simpan', kind: 'primary', onClick: async (c) => { const v = Object.fromEntries(new FormData(f)); const b = { question: v.question, answer: v.answer, sortOrder: +v.sortOrder, isPublished: f.isPublished.checked }; try { if (x) await PUT(`/admin/content/faqs/${x.id}`, b); else await POST('/admin/content/faqs', b); toast('Tersimpan'); c(); reload(); } catch (e) { formError(f, e); return false; } } }] });
  };
  box.append(h('div.right.mb', h('button.btn.primary', { onclick: () => edit(null) }, '+ FAQ baru')), table([{ label: '#', key: 'sort_order' }, { label: 'Pertanyaan', key: 'question' }, { label: 'Status', render: (x) => (x.is_published ? h('span.badge.ok', 'Tampil') : h('span.badge', 'Sembunyi')) }, { label: '', render: (x) => h('div.row.gap-s', h('button.btn.ghost.sm', { onclick: () => edit(x) }, 'Edit'), h('button.btn.ghost.sm', { style: 'color:var(--red)', onclick: async () => { await DEL(`/admin/content/faqs/${x.id}`).then(reload, fail); } }, 'Hapus')) }], faqs));
  return box;
}
async function annTab() {
  const { announcements } = await GET('/admin/announcements'); const box = h('div'); const reload = async () => { box.replaceChildren(await annTab()); };
  const create = () => {
    const f = h('form.col', field('Judul', h('input.input', { name: 'title' })), field('Isi pengumuman', h('textarea.input', { name: 'body', rows: 4 })), h('div.grid.g3', field('Level', sel('level', [['info', 'Info'], ['warning', 'Peringatan'], ['critical', 'Penting']], 'info')), field('Mulai', h('input.input', { name: 'startsAt', type: 'datetime-local' })), field('Selesai', h('input.input', { name: 'endsAt', type: 'datetime-local' }))), h('label.check', h('input', { type: 'checkbox', name: 'notifyUsers' }), 'Kirim juga sebagai notifikasi ke semua pengguna aktif'));
    modal({ title: 'Pengumuman baru', wide: true, body: f, actions: [{ label: 'Batal' }, { label: 'Terbitkan', kind: 'primary', onClick: async (c) => { const v = Object.fromEntries(new FormData(f)); try { const r = await POST('/admin/announcements', { title: v.title, body: v.body, level: v.level, notifyUsers: f.notifyUsers.checked, ...(v.startsAt ? { startsAt: new Date(v.startsAt).toISOString() } : {}), ...(v.endsAt ? { endsAt: new Date(v.endsAt).toISOString() } : {}) }); toast(r.notified ? `Diterbitkan & ${r.notified} notifikasi dikirim` : 'Diterbitkan'); c(); reload(); } catch (e) { formError(f, e); return false; } } }] });
  };
  box.append(h('div.right.mb', h('button.btn.primary', { onclick: create }, '+ Pengumuman')), table([{ label: 'Judul', render: (a) => h('span', h('b', a.title), h('div.xs.muted', a.body.slice(0, 90))) }, { label: 'Level', render: (a) => h(`span.badge.${a.level === 'critical' ? 'bad' : a.level === 'warning' ? 'warn' : 'info'}`, a.level) }, { label: 'Periode', render: (a) => `${a.starts_at ? dt(a.starts_at) : 'sekarang'} → ${a.ends_at ? dt(a.ends_at) : '∞'}` },
    { label: 'Aktif', render: (a) => h('label.switch', h('input', { type: 'checkbox', checked: !!a.is_active, onchange: async (e) => { await PATCH(`/admin/announcements/${a.id}`, { isActive: e.target.checked }).catch(fail); } }), h('i')) }, { label: '', render: (a) => h('button.btn.ghost.sm', { style: 'color:var(--red)', onclick: async () => { await DEL(`/admin/announcements/${a.id}`).then(reload, fail); } }, 'Hapus') }], announcements, { empty: 'Belum ada pengumuman.' }));
  return box;
}

// ---------------------------------------------------------------- support
export async function support() { return h('div.page', head('Bantuan', 'Tiket pengguna dan pesan kontak.'), tabs([['tickets', 'Tiket', ticketsTab], ['contact', 'Pesan kontak', contactTab]])); }
async function ticketsTab() {
  let status = ''; const box = h('div');
  const load = async () => {
    box.replaceChildren(skeleton(4, 34));
    try { const { tickets } = await GET(`/admin/tickets${qs({ status })}`);
      box.replaceChildren(table([{ label: '#', render: (t) => `#${t.id}` }, { label: 'Subjek', key: 'subject' }, { label: 'Pengguna', key: 'email' }, { label: 'Prioritas', render: (t) => h(`span.badge${t.priority === 'high' ? '.bad' : ''}`, t.priority) }, { label: 'Status', render: (t) => statusBadge(t.status) }, { label: 'Diperbarui', render: (t) => ago(t.updated_at) }, { label: '', render: (t) => h('button.btn.sm', { onclick: () => openTicket(t.id, load) }, 'Buka') }], tickets, { empty: 'Tidak ada tiket.' }));
    } catch (e) { box.replaceChildren(errorState(e, load)); }
  };
  load(); return h('div', toolbar(sel('status', [['', 'Semua'], ['open', 'Terbuka'], ['pending', 'Menunggu pengguna'], ['resolved', 'Selesai'], ['closed', 'Ditutup']], '', { onchange: (e) => { status = e.target.value; load(); } })), box);
}
async function openTicket(id, reload) {
  const body = h('div', skeleton(4)); modal({ title: `Tiket #${id}`, wide: true, body, actions: [{ label: 'Tutup' }] });
  const draw = async () => {
    try {
      const { ticket: t, replies } = await GET(`/admin/tickets/${id}`); const msg = h('textarea.input', { rows: 4, placeholder: 'Balasan untuk pengguna…' }); const st = sel('status', [['pending', 'Menunggu pengguna'], ['open', 'Tetap terbuka'], ['resolved', 'Selesai'], ['closed', 'Tutup']], 'pending');
      body.replaceChildren(h('div.row.between.mb', h('div', h('b', t.subject), h('div.xs.muted', `${t.name} <${t.email}>`)), statusBadge(t.status)), h('div.card.mb', { style: 'white-space:pre-wrap' }, t.message), ...replies.map((r) => h('div.card.mb', { style: r.is_staff ? 'border-color:var(--blue)' : '' }, h('div.xs.faint', `${r.is_staff ? 'Staf' : 'Pengguna'} · ${dt(r.created_at)}`), h('div', { style: 'white-space:pre-wrap' }, r.message))),
        h('div.col', msg, h('div.row', st, h('button.btn.primary', { onclick: (e) => busy(e.currentTarget, async () => { if (msg.value.trim()) { await POST(`/admin/tickets/${id}/reply`, { message: msg.value.trim(), status: st.value }).then(() => { toast('Balasan terkirim'); draw(); reload?.(); }, fail); } }) }, 'Kirim balasan'))));
    } catch (e) { body.replaceChildren(errorState(e)); }
  };
  draw();
}
async function contactTab() {
  const { messages } = await GET('/admin/contact-messages'); const box = h('div'); const reload = async () => { box.replaceChildren(await contactTab()); };
  box.append(table([{ label: 'Tanggal', render: (m) => dt(m.created_at) }, { label: 'Pengirim', render: (m) => h('span', m.name, h('div.xs.muted', m.email)) }, { label: 'Pesan', render: (m) => h('div', { style: 'max-width:420px;white-space:pre-wrap' }, m.message) }, { label: 'Status', render: (m) => (m.handled_at ? h('span.badge.ok', 'Ditangani') : h('span.badge.warn', 'Baru')) },
    { label: '', render: (m) => h('div.row.gap-s', h('a.btn.ghost.sm', { href: `mailto:${m.email}?subject=Re: Pesan Anda ke ${S.settings['platform.name'] || 'HoWhy AI'}` }, 'Balas'), !m.handled_at ? h('button.btn.ghost.sm', { onclick: async () => { await POST(`/admin/contact-messages/${m.id}/handled`).then(reload, fail); } }, 'Tandai selesai') : null) }], messages, { empty: 'Belum ada pesan.' }));
  return box;
}

// ---------------------------------------------------------------- system settings
// Pengaturan dibuat ramah: dikelompokkan per tujuan, dengan penjelasan & panduan singkat.
// [label, penjelasan, jenis tampilan opsional: 'mb' | 'area' | ['pilihan', ...]]
const SET = {
  'platform.name': ['Nama aplikasi', 'Muncul di judul tab browser, email, dan invoice.'],
  'platform.tagline': ['Slogan singkat', 'Satu kalimat pendek tentang HoWhy.'],
  'platform.description': ['Deskripsi', 'Dipakai untuk mesin pencari (Google) dan pratinjau saat link dibagikan.', 'area'],
  'platform.support_email': ['Email bantuan', 'Alamat yang dihubungi pengguna kalau butuh bantuan.'],
  'platform.address': ['Alamat usaha', 'Dicetak di invoice pembayaran.', 'area'],
  'landing.cta_primary': ['Teks tombol daftar', 'Tulisan pada tombol ajakan mendaftar, misalnya "Mulai gratis".'],
  'payments.midtrans.server_key': ['Server Key', 'Dashboard Midtrans → Settings → Access Keys.'],
  'payments.midtrans.production': ['Mode uang sungguhan', 'Matikan selama uji coba. Nyalakan saat siap menerima pembayaran asli.'],
  'payments.verify_with_api': ['Cek ulang ke gateway', 'Disarankan tetap nyala: status lunas dicek ulang langsung ke Midtrans.'],
  'auth.email_login': ['Izinkan masuk & daftar dengan email', 'Matikan setelah Google/Apple aktif: pengguna hanya melihat tombol Google & Apple. Akun admin tetap bisa masuk dengan password di /login?admin.'],
  'auth.google.client_id': ['Client ID', 'Contoh: 1234-abcd.apps.googleusercontent.com'],
  'auth.google.client_secret': ['Client Secret', ''],
  'auth.apple.client_id': ['Services ID', 'Contoh: com.howhy.login'],
  'auth.apple.team_id': ['Team ID', '10 karakter, ada di pojok kanan atas akun Apple Developer.'],
  'auth.apple.key_id': ['Key ID', 'ID dari kunci "Sign in with Apple" yang kamu buat.'],
  'auth.apple.private_key': ['Isi file kunci (.p8)', 'Buka file .p8 dengan Notepad, salin semua isinya (termasuk baris BEGIN/END), lalu tempel di sini.', 'area'],
  'email.brevo_key': ['API key Brevo', 'Bila diisi, email dikirim lewat Brevo dan pengaturan SMTP diabaikan.'],
  'smtp.host': ['Server email (SMTP host)', 'Gmail: smtp.gmail.com'],
  'smtp.port': ['Port', 'Gmail: 587'],
  'smtp.user': ['Email pengirim', 'Alamat Gmail yang dipakai untuk mengirim.'],
  'smtp.pass': ['Password aplikasi', 'Bukan password Gmail biasa — buat "App Password" di akun Google.'],
  'smtp.from': ['Nama & alamat pengirim', 'Harus alamat yang sudah diverifikasi di Brevo. Contoh: HoWhy AI <halo@domainmu.com>'],
  'notify.email_enabled': ['Kirim email notifikasi', 'Matikan untuk menghentikan semua email notifikasi.'],
  'notify.email_quota': ['Email saat kuota hampir habis', ''],
  'notify.email_billing': ['Email pembayaran & invoice', ''],
  'search.provider': ['Layanan pencarian web', 'Dipakai fitur "Cari di Web" dan Deep Research.', ['', 'tavily', 'serper', 'brave', 'serpapi']],
  'search.key': ['API key pencarian', 'Dari layanan yang dipilih di atas.'],
  'tts.provider': ['Layanan suara', 'Untuk suara HoWhy Hologram. Kosongkan untuk memakai pengaturan di file .env.'],
  'tts.elevenlabs_key': ['API key ElevenLabs', 'Dari elevenlabs.io → Profile → API Keys.'],
  'tts.elevenlabs_voice': ['ID suara ElevenLabs', 'Suara yang dipakai hologram.'],
  'ai.fallback_enabled': ['Pindah otomatis kalau AI error', 'Kalau satu penyedia AI gagal, HoWhy mencoba penyedia lain.'],
  'ai.budget_daily_usd': ['Anggaran AI harian (USD)', '0 = tanpa batas. Bila biaya hari ini mencapai angka ini, jawaban pintar/mendalam otomatis memakai AI cepat (mode hemat) sampai besok.'],
  'ai.anomaly_daily_usd': ['Peringatan pemakaian per pengguna (USD/hari)', '0 = mati. Admin mendapat notifikasi bila satu pengguna melewati angka ini dalam sehari. Pengguna tidak diblokir.'],
  'brain.fast': ['Level Cepat', 'ID model untuk pertanyaan ringan, urut dari yang diutamakan, pisahkan dengan koma. Kosongkan untuk memakai bawaan.'],
  'brain.smart': ['Level Pintar', 'ID model untuk menulis, analisis, dan coding biasa. Dipakai selama kuota Jawaban Pintar masih ada.'],
  'brain.deep': ['Level Mendalam', 'ID model untuk riset dan masalah sulit. Dipakai selama kuota Jawaban Mendalam masih ada.'],
  'code.models': ['Model untuk HoWhy Code', 'ID model yang ditanggung kuota, pisahkan dengan koma. Kosongkan untuk memakai bawaan (gemini-3.1-flash-lite,claude-haiku-5-5). Model mahal tetap bisa dipakai admin atau pengguna dengan API key sendiri.'],
  'ai.max_input_chars': ['Panjang pertanyaan maksimal', 'Dalam jumlah huruf.'],
  'ai.max_output_tokens': ['Panjang jawaban maksimal', 'Dalam token (± ¾ kata per token).'],
  'ai.history_messages': ['Ingatan percakapan', 'Berapa pesan terakhir yang ikut dikirim ke AI.'],
  'ai.doc_chars': ['Isi dokumen yang dibaca', 'Batas huruf dari dokumen yang dikirim ke AI.'],
  'ai.max_concurrency': ['Jawaban bersamaan', 'Berapa jawaban AI yang boleh diproses sekaligus.'],
  'security.registration_open': ['Pendaftaran akun baru dibuka', 'Matikan untuk menutup pendaftaran sementara.'],
  'security.require_verified_email': ['Wajib verifikasi email', 'Pengguna harus klik link di email sebelum memakai AI & upload.'],
  'security.maintenance_mode': ['Mode perbaikan (maintenance)', 'Situs ditutup sementara untuk pengguna; admin tetap bisa masuk.'],
  'security.maintenance_message': ['Pesan saat perbaikan', 'Ditampilkan ke pengguna selama mode perbaikan.', 'area'],
  'rate.api_per_minute': ['Batas permintaan per menit (per IP)', 'Melindungi server dari spam.'],
  'rate.chat_per_minute': ['Batas chat per menit (per pengguna)', ''],
  'upload.max_bytes': ['Ukuran file maksimal', 'Per file, dalam MB.', 'mb'],
  'upload.user_quota_bytes': ['Penyimpanan per pengguna', 'Total semua file milik satu pengguna, dalam MB.', 'mb'],
};
const SECTIONS = [
  { id: 'pay', ic: 'card', t: 'Pembayaran', d: 'Pembayaran paket lewat payment gateway, otomatis dan tanpa konfirmasi manual.',
    guide: ['Pembeli klik bayar, lalu memilih DANA, GoPay, QRIS, atau virtual account di halaman Midtrans. Nominal terisi otomatis dan paket langsung aktif.', 'Daftar di Midtrans, salin Server Key ke bawah, lalu daftarkan alamat webhook setelah situs online.'],
    blocks: [['Payment gateway (otomatis)', 'Paket langsung aktif tanpa perlu kamu cek.', [], 'gateway'],
      ['Lanjutan', '', ['payments.verify_with_api']]] }, // pembayaran simulasi: otomatis mati di production (Phase 5.6), tidak bisa dinyalakan dari sini
  { id: 'login', ic: 'user', t: 'Login Google & Apple', d: 'Pengguna bisa masuk dengan satu klik. Tombolnya muncul otomatis di halaman Masuk & Daftar setelah kunci diisi.',
    guide: [`<b>Google:</b> buka console.cloud.google.com → APIs & Services → Credentials → Create Credentials → <b>OAuth client ID</b> (Web application). Isi <i>Authorized redirect URI</i> dengan <b>${location.origin}/auth/oauth/google/callback</b>, lalu salin Client ID & Client Secret ke bawah.`,
      `<b>Apple:</b> perlu akun Apple Developer (berbayar). Buat <b>Services ID</b> dengan Sign in with Apple, isi Return URL <b>${location.origin}/auth/oauth/apple/callback</b> (harus domain HTTPS, bukan localhost), lalu buat <b>Key</b> Sign in with Apple dan unduh file .p8.`,
      'Akun yang emailnya sama otomatis tersambung — pengguna lama cukup klik Google/Apple dengan email yang sama.', `Setelah Google/Apple jalan, matikan <b>Izinkan masuk & daftar dengan email</b>. Kamu (admin) tetap masuk lewat <b>${location.origin}/login?admin</b>.`],
    blocks: [['Cara masuk', '', ['auth.email_login']], ['Google', '', ['auth.google.client_id', 'auth.google.client_secret']], ['Apple', '', ['auth.apple.client_id', 'auth.apple.team_id', 'auth.apple.key_id', 'auth.apple.private_key']]] },
  { id: 'mail', ic: 'pen', t: 'Email', d: 'Email verifikasi, reset password, dan invoice.', test: true,
    guide: ['Daftar gratis di <b>brevo.com</b>, lalu verifikasi alamat pengirim di <b>Senders</b>.', 'Buat key di <b>SMTP &amp; API → API Keys</b>.', 'Isi <b>API key Brevo</b> dan <b>Nama &amp; alamat pengirim</b>. Simpan, lalu klik <b>Kirim email uji</b>.', 'Hosting seperti Railway paket non-Pro memblokir SMTP, jadi pakai Brevo di sana.'],
    blocks: [['Pengiriman (Brevo)', '', ['email.brevo_key', 'smtp.from']], ['SMTP (opsional)', '', ['smtp.host', 'smtp.port', 'smtp.user', 'smtp.pass']], ['Notifikasi', '', ['notify.email_enabled', 'notify.email_quota', 'notify.email_billing']]] },
  { id: 'ai', ic: 'spark', t: 'AI & Suara', d: 'Pencarian web, suara hologram, dan batas jawaban AI.', note: 'API key Gemini, Claude, ChatGPT, dan OpenRouter diatur di menu AI.',
    blocks: [['Pencarian web', '', ['search.provider', 'search.key']], ['Suara hologram', '', ['tts.provider', 'tts.elevenlabs_key', 'tts.elevenlabs_voice']], ['HoWhy Brain', 'HoWhy memilih otomatis level yang pas untuk tiap pesan.', ['brain.fast', 'brain.smart', 'brain.deep']], ['HoWhy Code', '', ['code.models']], ['Batas biaya', 'Melindungi tagihan AI platform. Pengguna tidak perlu memasukkan API key sendiri.', ['ai.budget_daily_usd', 'ai.anomaly_daily_usd']], ['Batas jawaban AI', 'Biarkan default kalau ragu.', ['ai.fallback_enabled', 'ai.max_input_chars', 'ai.max_output_tokens', 'ai.history_messages', 'ai.doc_chars', 'ai.max_concurrency']]] },
  { id: 'access', ic: 'shield', t: 'Akses & Keamanan', d: 'Pendaftaran, verifikasi, dan mode perbaikan.',
    blocks: [['Pendaftaran', '', ['security.registration_open', 'security.require_verified_email']], ['Mode perbaikan', '', ['security.maintenance_mode', 'security.maintenance_message']], ['Batas upload', '', ['upload.max_bytes', 'upload.user_quota_bytes']], ['Perlindungan spam', '', ['rate.api_per_minute', 'rate.chat_per_minute']]] },
  { id: 'gen', ic: 'home', t: 'Umum', d: 'Nama, kontak, dan logo.', brand: true,
    blocks: [['Identitas', '', ['platform.name', 'platform.tagline', 'platform.description', 'landing.cta_primary']], ['Kontak', '', ['platform.support_email', 'platform.address']]] },
];
export async function systemSettings(ctx) {
  const [r, st] = await Promise.all([GET('/admin/settings'), GET('/admin/status').catch(() => null)]);
  const byKey = Object.fromEntries(r.settings.map((x) => [x.key, x])); const inputs = {};
  const MB = 1048576;
  const bar = h('div.ad-save.hidden', h('span', 'Ada perubahan yang belum disimpan.'), h('button.btn.primary', { onclick: (e) => save(e.currentTarget) }, 'Simpan'));
  const dirty = () => bar.classList.toggle('hidden', !Object.keys(collect()).length);
  const fieldOf = (key) => {
    const x = byKey[key]; if (!x) return null; const [label, help, kind] = SET[key] || [key, ''];
    let inp, ctl;
    if (x.type === 'bool') {
      inp = h('input', { type: 'checkbox', checked: x.value === 'true', onchange: dirty });
      ctl = h('label.ad-sw', inp, h('i'));
      return (inputs[key] = { inp, x, kind: 'bool' }, h('div.ad-f.ad-row', h('div', h('b', label), help && h('p', help)), ctl));
    }
    if (x.secret && kind === 'area') { inp = h('textarea.input', { rows: 4, placeholder: x.value ? 'Tersimpan — tempel hanya kalau ingin mengganti' : '-----BEGIN PRIVATE KEY-----', autocomplete: 'off', spellcheck: 'false', oninput: dirty }); }
    else if (x.secret) { inp = h('input.input', { type: 'password', placeholder: x.value ? 'Tersimpan — isi hanya kalau ingin mengganti' : 'Tempel di sini', autocomplete: 'new-password', oninput: dirty }); }
    else if (Array.isArray(kind)) { inp = h('select.input', { onchange: dirty }, kind.map((o) => h('option', { value: o, selected: (x.value || '') === o }, o || '— tidak dipakai —'))); }
    else if (kind === 'area') { inp = h('textarea.input', { rows: 3, oninput: dirty }, x.value || ''); }
    else if (kind === 'mb') { inp = h('input.input', { type: 'number', min: 1, step: 1, value: x.value ? Math.round(Number(x.value) / MB) : '', oninput: dirty }); }
    else { inp = h('input.input', { type: x.type === 'int' ? 'number' : 'text', value: x.value ?? '', oninput: dirty }); }
    inputs[key] = { inp, x, kind };
    return h('div.ad-f', h('div.ad-lab', h('b', label), x.secret && h(`span.ad-chip${x.value ? '.ok' : ''}`, x.value ? '✓ Tersimpan' : 'Belum diisi')), inp, help && h('p', help));
  };
  const collect = () => { const out = {}; for (const [k, { inp, x, kind }] of Object.entries(inputs)) {
    if (kind === 'bool') { const v = inp.checked ? 'true' : 'false'; if (v !== (x.value || 'false')) out[k] = v; }
    else if (x.secret) { if (inp.value !== '') out[k] = inp.value; }
    else if (kind === 'mb') { const v = inp.value === '' ? '' : String(Math.round(Number(inp.value) * MB)); if (v !== (x.value ?? '') && v !== '') out[k] = v; }
    else if (inp.value !== (x.value ?? '')) out[k] = inp.value; } return out; };
  const save = (btn) => busy(btn, async () => {
    const out = collect(); if (!Object.keys(out).length) { toast('Tidak ada perubahan.', 'warn'); return; }
    try { const res = await PUT('/admin/settings', { settings: out }); toast(`${res.changed.length} pengaturan disimpan`);
      Object.entries(out).forEach(([k, v]) => { byKey[k].value = byKey[k].secret ? (v ? 'x' : '') : v; }); draw(); } catch (e) { fail(e); }
  });
  const brandRow = (kind) => { const file = h('input', { type: 'file', accept: 'image/png,image/jpeg,image/webp,.ico', class: 'hidden', onchange: async (e) => { const fd = new FormData(); fd.append('file', e.target.files[0]); try { await api('POST', `/admin/branding/${kind}`, fd); toast(`${kind === 'logo' ? 'Logo' : 'Favicon'} diperbarui. Muat ulang halaman untuk melihat.`); } catch (er) { fail(er); } } });
    return h('div.ad-f.ad-row', h('div', h('b', kind === 'logo' ? 'Logo' : 'Ikon tab browser (favicon)'), h('p', 'PNG, JPG, WEBP, atau ICO.')), h('button.btn.sm', { onclick: () => file.click() }, 'Unggah'), file); };
  const statusOf = (id) => { if (!st) return null; const sv = st.services;
    if (id === 'pay') { const on = sv.payments.filter((p) => p.enabled && p.id !== 'mock'); return on.length ? ['ok', `Aktif: ${on.map((p) => p.label.split(' (')[0]).join(', ')}`] : ['warn', 'Belum ada cara bayar sungguhan — masih simulasi']; }
    if (id === 'login') { const g = byKey['auth.google.client_id']?.value && byKey['auth.google.client_secret']?.value; const a = ['auth.apple.client_id', 'auth.apple.team_id', 'auth.apple.key_id', 'auth.apple.private_key'].every((k) => byKey[k]?.value);
      return g || a ? ['ok', `Aktif: ${[g && 'Google', a && 'Apple'].filter(Boolean).join(', ')}`] : ['warn', 'Belum diatur — tombol Google/Apple belum muncul']; }
    if (id === 'mail') return sv.email ? ['ok', 'Email aktif'] : ['warn', 'Belum diatur — email belum benar-benar terkirim'];
    if (id === 'ai') return sv.voice.tts ? ['ok', 'Suara hologram aktif'] : ['warn', 'Suara hologram belum diatur'];
    return null; };
  const gatewayFields = () => [...['payments.midtrans.server_key', 'payments.midtrans.production'].map(fieldOf).filter(Boolean),
    h('p.ad-bd', 'Setelah situs online, isi Payment Notification URL di dashboard Midtrans dengan ', h('code', `${location.origin}/api/webhooks/midtrans`), '.')];
  let cur = (ctx?.query?.tab && SECTIONS.some((x) => x.id === ctx.query.tab)) ? ctx.query.tab : 'pay';
  const nav = h('nav.ad-nav'); const panel = h('div.ad-panel');
  const draw = () => {
    Object.keys(inputs).forEach((k) => delete inputs[k]);
    nav.replaceChildren(...SECTIONS.map((sec) => { const stt = statusOf(sec.id); return h(`button${sec.id === cur ? '.on' : ''}`, { type: 'button', onclick: () => { if (Object.keys(collect()).length && !confirm('Perubahan belum disimpan. Pindah bagian tanpa menyimpan?')) return; cur = sec.id; draw(); } }, icon(sec.ic), h('span', sec.t), stt && h(`i.ad-dot.${stt[0]}`)); }));
    const sec = SECTIONS.find((x) => x.id === cur); const stt = statusOf(sec.id);
    panel.replaceChildren(
      h('div.ad-head', h('div', h('h2', sec.t), h('p', sec.d)), stt && h(`span.ad-status.${stt[0]}`, stt[1])),
      sec.guide && h('div.ad-guide', h('b', 'Cara mengatur'), h('ol', sec.guide.map((g) => { const li = h('li'); li.innerHTML = g; return li; }))),
      sec.note && h('p.ad-note', sec.note, ' ', h('a', { href: '/admin/ai', 'data-link': '' }, 'Buka menu AI →')),
      sec.brand && h('div.card.ad-block', h('h3', 'Logo'), brandRow('logo'), brandRow('favicon')),
      ...sec.blocks.map(([t, d, keys, extra]) => h('div.card.ad-block', h('h3', t), d && h('p.ad-bd', d), ...(extra === 'gateway' ? gatewayFields() : keys.map(fieldOf).filter(Boolean)))),
      sec.test && h('div.ad-actions', h('button.btn', { onclick: (e) => busy(e.currentTarget, async () => { try { const x = await POST('/admin/settings/test-email'); toast(x.message || 'Email uji terkirim — cek kotak masukmu.'); } catch (er) { fail(er); } }) }, '✉ Kirim email uji')),
      h('div.ad-actions', h('button.btn.primary', { onclick: (e) => save(e.currentTarget) }, 'Simpan perubahan')));
    dirty();
  };
  draw();
  return h('div.page', head('Pengaturan', 'Atur HoWhy tanpa menyentuh kode. Rahasia (API key, password) disimpan terenkripsi.'), h('div.ad-wrap', nav, panel), bar);
}

// ---------------------------------------------------------------- security
export async function security() { return h('div.page', head('Keamanan', 'Peran admin, izin, dan catatan aktivitas.'), tabs([...(can('roles.manage') ? [['roles', 'Role & izin', rolesTab]] : []), ['errors', 'Error server', errorsTab], ['audit', 'Audit log', auditTab], ...(can('settings.manage') ? [['backup', 'Backup', backupTab]] : [])])); }
function errorsTab() {
  let status = 'open'; const box = h('div');
  const load = async () => {
    box.replaceChildren(skeleton(4, 28));
    try {
      const r = await GET(`/admin/security/errors?status=${status}`);
      const pick = h('div.row.between.mb', h('p.muted.small', { style: 'margin:0' }, `Error server dikelompokkan per jenis. Admin mendapat email paling sering sekali per 6 jam untuk error yang sama. Belum selesai: ${r.open}.`),
        h('select.input', { style: 'max-width:180px', onchange: (e) => { status = e.target.value; load(); } }, h('option', { value: 'open', selected: status === 'open' }, 'Belum selesai'), h('option', { value: 'resolved', selected: status === 'resolved' }, 'Sudah selesai')));
      const detail = (x) => modal({ title: x.event, wide: true, body: h('div.col', h('p', h('b', `${x.method || ''} ${x.route || ''}`)), h('p', x.message || '-'),
        h('p.small.muted', `${x.occurrences}× · pertama ${dt(x.first_seen_at)} · terakhir ${dt(x.last_seen_at)} · ID permintaan ${x.last_request_id || '-'}`),
        x.stack ? h('pre.small', { style: 'white-space:pre-wrap;max-height:320px;overflow:auto' }, x.stack) : null), actions: [{ label: 'Tutup' }] });
      box.replaceChildren(pick, r.errors.length ? table([
        { label: 'Error', render: (x) => h('div', h('b', x.event), h('div.small.muted', `${x.method || ''} ${x.route || ''}`), h('div.small', String(x.message || '').slice(0, 140))) },
        { label: 'Jumlah', render: (x) => `${x.occurrences}×` }, { label: 'Terakhir', render: (x) => dt(x.last_seen_at) },
        { label: '', render: (x) => h('div.row.gap-s', h('button.btn.ghost.sm', { onclick: () => detail(x) }, 'Detail'),
          x.resolved_at ? null : h('button.btn.sm', { onclick: async (e) => { e.target.disabled = true; try { await POST(`/admin/security/errors/${x.id}/resolve`); load(); } catch (er) { fail(er); e.target.disabled = false; } } }, 'Selesai')) },
      ], r.errors) : emptyState('✓', status === 'open' ? 'Tidak ada error yang belum selesai' : 'Belum ada error yang ditandai selesai', ''));
    } catch (er) { box.replaceChildren(errorState(er, load)); }
  };
  load(); return box;
}
async function backupTab() {
  const box = h('div'); const size = (n) => `${(n / 1024).toFixed(0)} KB`;
  const draw = (backups) => box.replaceChildren(backups.length ? table([{ label: 'File', key: 'name' }, { label: 'Ukuran', render: (b) => size(b.size) }, { label: 'Dibuat', render: (b) => dt(b.createdAt) }, { label: '', render: (b) => h('button.btn.sm', { onclick: async () => { try { const res = await api('GET', `/admin/backups/${encodeURIComponent(b.name)}`, undefined, { raw: true }); const a = h('a', { href: URL.createObjectURL(await res.blob()), download: b.name }); document.body.append(a); a.click(); a.remove(); } catch (e) { fail(e); } } }, 'Unduh') }], backups) : emptyState('▤', 'Belum ada backup', 'Backup otomatis dibuat sekali sehari.'));
  const first = await GET('/admin/backups'); draw(first.backups);
  const o = first.offsite || {};
  const offNote = !o.configured ? h('div.alert.warn.mb', '⚠ Backup baru tersimpan di server ini saja. Isi BACKUP_S3_ENDPOINT, BACKUP_S3_BUCKET, BACKUP_S3_ACCESS_KEY, dan BACKUP_S3_SECRET_KEY (mis. Cloudflare R2, gratis 10 GB) agar salinan harian juga dikirim ke luar server.')
    : h(`div.alert.${o.last?.ok ? 'ok' : o.last ? 'bad' : 'warn'}.mb`, `☁ Salinan luar server: ${o.target}. `, o.last ? (o.last.ok ? `Terakhir berhasil ${dt(o.last.at)}.` : `Terakhir GAGAL ${dt(o.last.at)}: ${o.last.error}`) : 'Belum ada salinan (dikirim bersama backup harian berikutnya).');
  const encNote = first.encrypted ? h('div.alert.ok.mb', '🔒 Backup baru dienkripsi (AES-256-GCM, BACKUP_ENCRYPTION_KEY). Simpan kuncinya di tempat terpisah — tanpa kunci, backup tidak bisa dipulihkan.')
    : h('div.alert.warn.mb', '⚠ Backup belum dienkripsi. Isi variabel lingkungan BACKUP_ENCRYPTION_KEY (minimal 16 karakter, berbeda dari APP_SECRET) lalu mulai ulang server.');
  return h('div', encNote, offNote, h('div.row.between.mb', h('p.muted.small', { style: 'margin:0' }, 'Dibuat otomatis sekali sehari, 7 terakhir disimpan. Unduh sesekali dan simpan di tempat lain, karena isinya data seluruh pengguna.'),
    h('button.btn.primary.sm', { onclick: (e) => busy(e.target, async () => { try { const r = await POST('/admin/backups'); draw(r.backups); if (r.offsiteError) toast(`Backup dibuat, tapi salinan luar server gagal: ${r.offsiteError}`, 'warn', 8000); else toast(r.offsite?.configured ? 'Backup dibuat dan disalin ke luar server.' : 'Backup dibuat.'); } catch (er) { fail(er); } }) }, 'Buat sekarang')), box);
}
async function rolesTab() {
  const { roles, permissions } = await GET('/admin/security/roles'); const box = h('div'); const reload = async () => { box.replaceChildren(await rolesTab()); };
  const form = (r) => {
    const name = h('input.input', { value: r?.name || '', disabled: !!r, placeholder: 'finance' }); const desc = h('input.input', { value: r?.description || '' });
    const checks = permissions.map((p) => ({ p, el: h('input', { type: 'checkbox', checked: r?.permissions.includes(p.name), disabled: r?.name === 'super_admin' }) }));
    modal({ title: r ? `Role: ${r.name}` : 'Role baru', wide: true, body: h('div.col', field('Nama', name), field('Deskripsi', desc), h('div.grid.g2', checks.map(({ p, el }) => h('label.check', el, h('span', h('code.xs', p.name), h('div.xs.muted', p.description)))))),
      actions: [{ label: 'Batal' }, ...(r?.name === 'super_admin' ? [] : [{ label: 'Simpan', kind: 'primary', onClick: async (c) => { const perms = checks.filter((x) => x.el.checked).map((x) => x.p.name); try { if (r) await PUT(`/admin/security/roles/${r.id}`, { description: desc.value || null, permissions: perms }); else await POST('/admin/security/roles', { name: name.value, description: desc.value || null, permissions: perms }); toast('Role disimpan — berlaku langsung'); c(); reload(); } catch (e) { fail(e); return false; } } }])] });
  };
  box.append(h('div.right.mb', h('button.btn.primary', { onclick: () => form(null) }, '+ Role baru')), table([{ label: 'Role', render: (r) => h('span', h('b', r.name), r.isSystem ? h('span.badge', { style: 'margin-left:6px' }, 'sistem') : null, h('div.xs.muted', r.description || '')) }, { label: 'Pengguna', num: true, render: (r) => num(r.users) }, { label: 'Izin', render: (r) => h('span.small.muted', r.name === 'super_admin' ? 'Semua izin' : `${r.permissions.length} izin`) },
    { label: '', render: (r) => h('div.row.gap-s', h('button.btn.ghost.sm', { onclick: () => form(r) }, r.name === 'super_admin' ? 'Lihat' : 'Edit'), !r.isSystem ? h('button.btn.ghost.sm', { style: 'color:var(--red)', onclick: async () => { if (await confirmDialog({ title: 'Hapus role?', message: r.name, danger: true, confirmLabel: 'Hapus' })) await DEL(`/admin/security/roles/${r.id}`).then(reload, fail); } }, 'Hapus') : null) }], roles));
  return box;
}
function auditTab() {
  const f = { scope: '', q: '', page: 1 }; const box = h('div');
  const load = async () => {
    box.replaceChildren(skeleton(6, 28));
    try { const r = await GET(`/admin/security/audit${qs({ ...f, limit: 30 })}`);
      box.replaceChildren(table([{ label: 'Waktu', render: (x) => dt(x.created_at) }, { label: 'Aktor', render: (x) => x.actor || 'sistem' }, { label: 'Aksi', render: (x) => h('code.xs', x.action) }, { label: 'Entitas', render: (x) => (x.entity_type ? `${x.entity_type}${x.entity_id ? ` #${x.entity_id}` : ''}` : '—') }, { label: 'IP', key: 'ip' },
        { label: 'Detail', render: (x) => (x.meta ? h('button.btn.ghost.sm', { onclick: () => modal({ title: x.action, body: jsonView(x.meta), actions: [{ label: 'Tutup' }] }) }, 'Lihat') : '—') }], r.logs, { empty: 'Tidak ada catatan.' }), pager(r, (p) => { f.page = p; load(); }));
    } catch (e) { box.replaceChildren(errorState(e, load)); }
  };
  const q = h('input.input.grow', { type: 'search', placeholder: 'Cari email aktor atau IP…' }); q.addEventListener('input', debounce(() => { f.q = q.value.trim(); f.page = 1; load(); }, 350));
  load(); return h('div', toolbar(q, sel('scope', [['', 'Semua'], ['admin', 'Aksi admin'], ['login', 'Login & logout']], '', { onchange: (e) => { f.scope = e.target.value; f.page = 1; load(); } }), reloadBtn(load)), box);
}
