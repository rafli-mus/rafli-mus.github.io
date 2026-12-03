import { S, h, GET, POST, toast, fail, busy, modal, confirmDialog, navigate, num, rupiah, dt, dateOnly, stat, bar, barChart, skeleton, emptyState, errorState, pager, table, statusBadge, field, onLeave } from '../core.js';
import { planCards, cycleToggle } from './public.js';
import { quotaRow, planBadge } from './app.js';

const GW_HELP = { midtrans: 'DANA, GoPay, QRIS, virtual account, kartu', mock: 'Simulasi (tanpa uang sungguhan)' };
const orderOf = (url) => { try { return new URL(url).searchParams.get('order'); } catch { return null; } };
function goPay(url, gateway) {
  if (gateway === 'mock') { const o = orderOf(url); if (o) { navigate(`/pay/mock?order=${encodeURIComponent(o)}`); return; } }
  location.href = url;
}

// Begitu pembayaran berhasil, paket langsung aktif: halaman menanyakan statusnya ke server beberapa kali.
// Dipakai di halaman Langganan dan Billing History, karena pembeli bisa kembali ke keduanya.
function paymentWatcher(ctx, reload) {
  let watching = false; let left = false; onLeave(() => { left = true; });
  return async (orders) => {
    if (watching || !orders.length) return; watching = true;
    for (let round = ctx.query.order ? 40 : 1; round > 0 && !left; round--) {
      for (const order of orders) {
        const r = await POST(`/billing/transactions/${encodeURIComponent(order)}/sync`).catch(() => null);
        if (r?.status === 'paid') { if (left) return; toast('Pembayaran berhasil. Paketmu sudah aktif.'); ctx.query.order = null; HW.go(HW.path(), true); watching = false; reload(); return; }
      }
      if (round > 1) await new Promise((done) => setTimeout(done, 3000));
    }
  };
}

// ---------------------------------------------------------------- subscription
export async function subscription(ctx) {
  let cycle = 'monthly'; const root = h('div.page');
  const watchPayments = paymentWatcher(ctx, () => load());
  const load = async () => {
    root.replaceChildren(skeleton(6, 26));
    try {
      const [ov, { plans }] = await Promise.all([GET('/billing/overview'), GET('/public/plans')]);
      const sub = ov.subscription; const cur = ov.plan.code; const pending = ov.recent.filter((t) => t.status === 'pending');
      const status = !sub ? h('span.muted', 'Paket gratis') : sub.status === 'trialing' ? h('span', statusBadge('trialing'), ` berakhir ${dt(sub.trialEndsAt)}`) : sub.status === 'grace' ? h('span', statusBadge('grace'), ` sampai ${dt(sub.graceUntil)}`) : sub.cancelAtPeriodEnd ? h('span', h('span.badge.warn', 'Dibatalkan'), ` aktif sampai ${dt(sub.periodEnd)}`) : h('span', statusBadge('active'), ` perpanjangan ${dt(sub.periodEnd)}`);
      const actions = h('div.row.wrap');
      if (sub && sub.status !== 'trialing' && sub.cancelAtPeriodEnd) actions.append(h('button.btn', { onclick: (e) => busy(e.currentTarget, async () => { await POST('/billing/resume').then(() => { toast('Pembatalan dibatalkan.'); load(); }, fail); }) }, 'Lanjutkan langganan'));
      else if (sub) actions.append(h('button.btn.danger', { onclick: async () => { if (await confirmDialog({ title: sub.status === 'trialing' ? 'Hentikan trial?' : 'Batalkan langganan?', message: sub.status === 'trialing' ? 'Trial dihentikan sekarang dan akun kembali ke paket Free.' : `Paket tetap aktif sampai ${dt(sub.periodEnd)}, setelah itu otomatis kembali ke Free. Anda bisa melanjutkan kapan saja sebelum itu.`, danger: true, confirmLabel: 'Ya, batalkan' })) { await POST('/billing/cancel').then(() => { toast('Langganan dibatalkan.'); load(); }, fail); } } }, sub.status === 'trialing' ? 'Hentikan trial' : 'Batalkan langganan'));
      root.replaceChildren(
        h('div.page-h', h('div', h('h2', 'Subscription'), h('p', 'Kelola paket, pembayaran, dan kuota Anda.'))),
        ctx.query.order ? h('div.alert.ok.mb', `Sedang mengecek pembayaran order ${ctx.query.order}. Paket aktif otomatis begitu pembayaran berhasil.`) : null,
        h('div.card.glow.mb', h('div.row.between.wrap', h('div', h('div.mono.faint', 'Paket saat ini'), h('div.row', { style: 'margin-top:6px' }, h('span', { style: 'font-size:28px;font-weight:800;color:var(--text-strong)' }, ov.plan.name), planBadge(cur)), h('div.small', { style: 'margin-top:6px' }, status)), actions)),
        pending.length ? h('div.alert.warn.mb', h('b', 'Ada pembayaran yang belum selesai'), ...pending.map((t) => h('div.row.wrap', { style: 'margin-top:8px' }, h('span', `${t.planName} · ${rupiah(t.amount)} · ${t.orderId}`), h('span.grow'), t.checkoutUrl ? h('button.btn.sm.primary', { onclick: () => goPay(t.checkoutUrl, t.gateway) }, 'Lanjutkan bayar') : null,
          h('button.btn.sm.ghost', { onclick: async () => { await POST(`/billing/transactions/${t.orderId}/cancel`).then(() => { toast('Transaksi dibatalkan'); load(); }, fail); } }, 'Batalkan')))) : null,
        h('div.center.mb', cycleToggle(cycle, (v) => { cycle = v; load(); })),
        planCards(plans, cycle, { current: cur, ctaLabel: (p) => (p.code === 'FREE' ? 'Turun ke Free' : cur === 'FREE' ? `Pilih ${p.name}` : p.tier > (plans.find((x) => x.code === cur)?.tier ?? 0) ? `Upgrade ke ${p.name}` : cur === p.code ? 'Perpanjang' : `Pindah ke ${p.name}`),
          onSelect: (p) => (p.code === 'FREE' ? (sub ? actions.querySelector('.btn.danger')?.click() || toast('Tidak ada langganan berbayar.', 'warn') : toast('Anda sudah di paket Free.', 'warn')) : checkoutDialog(p, cycle, ov, load)) }),
        trialRow(plans, ov, load),
        h('div.card.mt-l', h('h3', 'Kuota paket Anda'), h('div.col.gap-l', ov.quotas.map(quotaRow))));
      watchPayments([...new Set([ctx.query.order, ...pending.map((t) => t.orderId)].filter(Boolean))]);
    } catch (e) { root.replaceChildren(errorState(e, load)); }
  };
  load(); return root;
}
function trialRow(plans, ov, reload) {
  const t = plans.filter((p) => p.trial_days > 0); if (ov.trialUsed || ov.subscription || !t.length) return null;
  return h('div.card.mt.row.wrap', h('div.grow', h('b', 'Coba gratis dulu'), h('div.small.muted', 'Trial hanya bisa dipakai sekali per akun, tanpa kartu kredit.')), ...t.map((p) => h('button.btn.accent', { onclick: (e) => busy(e.currentTarget, async () => { try { await POST('/billing/trial', { planCode: p.code }); toast(`Trial ${p.name} ${p.trial_days} hari dimulai!`); reload(); } catch (er) { fail(er); } }) }, `Mulai trial ${p.name} (${p.trial_days} hari)`)));
}
function checkoutDialog(plan, cycle, ov, reload) {
  const st = { coupon: '', q: null }; const sum = h('div.card', { style: 'padding:14px' }); const err = h('div.err');
  const gws = ov.gateways.filter((g) => g.id !== 'mock' || true);
  const opts = []; for (const g of gws) {
    if (g.id === 'mock') opts.push(['mock', 'Simulasi — tanpa uang sungguhan']);
    else opts.push([g.id, `Bayar otomatis (${g.label.split(' (')[0]}) — ${GW_HELP[g.id] || ''}`]); }
  const gw = h('select.input', { 'aria-label': 'Metode pembayaran' }, opts.map(([v, l]) => h('option', { value: v }, l)));
  const coupon = h('input.input', { placeholder: 'Kode kupon (opsional)', style: 'text-transform:uppercase' });
  async function quote() {
    sum.replaceChildren(skeleton(3, 18)); err.textContent = '';
    try { st.q = await POST('/billing/quote', { planCode: plan.code, cycle, ...(st.coupon ? { couponCode: st.coupon } : {}) }); } catch (e) { st.q = null; err.textContent = e.message; if (st.coupon) { st.coupon = ''; coupon.value = ''; return quote(); } sum.replaceChildren(h('p.muted', 'Gagal menghitung harga.')); return; }
    const q = st.q; const row = (l, v, cls) => h('div.row.between', { style: 'padding:4px 0' }, h('span.muted', l), h(`span${cls ? '.' + cls : ''}`, v));
    sum.replaceChildren(row(`${q.planName} (${cycle === 'yearly' ? 'tahunan' : 'bulanan'})`, rupiah(q.base)), q.discount ? row(`Diskon ${q.coupon || ''}`, `− ${rupiah(q.discount)}`, 'ok') : null, q.credit ? row('Kredit sisa paket lama', `− ${rupiah(q.credit)}`, 'ok') : null,
      h('hr.sep', { style: 'margin:8px 0' }), h('div.row.between', h('b', 'Total'), h('b', { style: 'font-size:20px' }, rupiah(q.amount))), q.kind === 'upgrade' ? h('div.xs.faint', 'Upgrade berlaku langsung; sisa nilai paket lama dikreditkan.') : q.kind === 'downgrade' ? h('div.xs.faint', 'Paket lama berakhir saat pembayaran diterima; sisa nilainya dikreditkan.') : q.kind === 'renewal' ? h('div.xs.faint', 'Perpanjangan ditambahkan setelah masa aktif saat ini.') : null);
  }
  modal({ title: `Berlangganan ${plan.name}`, body: h('div.col', sum, h('div.row', coupon, h('button.btn', { type: 'button', onclick: () => { st.coupon = coupon.value.trim().toUpperCase(); quote(); } }, 'Pakai')), err, field('Metode pembayaran', gw),
    ov.gateways.some((g) => g.id === 'mock') ? h('div.alert.xs', 'Mode sandbox aktif: pembayaran hanya simulasi, tanpa uang sungguhan.') : null),
  actions: [{ label: 'Batal' }, { label: 'Lanjut bayar', kind: 'primary', onClick: async (close) => {
    if (!ov.gateways.length) { toast('Belum ada metode pembayaran yang aktif. Hubungi admin.', 'err'); return false; }
    try {
      const gwId = gw.value;
      const r = await POST('/billing/checkout', { planCode: plan.code, cycle, gateway: gwId, ...(st.coupon ? { couponCode: st.coupon } : {}) });
      close();
      if (r.activated) { toast(`Paket ${plan.name} aktif!`); reload(); return; }
      goPay(r.checkoutUrl, gwId);
    } catch (e) { fail(e); return false; }
  } }] });
  if (!ov.gateways.length) err.textContent = 'Belum ada metode pembayaran aktif.';
  quote();
}

// ---------------------------------------------------------------- usage
export async function usage() {
  let days = 30; const root = h('div.page');
  const load = async () => {
    root.replaceChildren(skeleton(6, 26));
    try {
      const d = await GET(`/me/usage?days=${days}`);
      const labels = d.daily.map((x) => x.date.slice(5));
      root.replaceChildren(h('div.page-h', h('div', h('h2', 'Usage & Limits'), h('p', `Paket ${d.plan.name}. Kuota dihitung ketat di server.`)), h('select.input', { style: 'width:auto', 'aria-label': 'Rentang', onchange: (e) => { days = +e.target.value; load(); } }, [7, 30, 90].map((n) => h('option', { value: n, selected: n === days }, `${n} hari terakhir`)))),
        h('div.grid.g2', h('div.card', h('h3', 'Kuota'), h('div.col.gap-l', d.quotas.map(quotaRow))), h('div.col.gap-l',
          h('div.card', h('h3', 'Pesan per hari'), d.daily.length ? barChart(d.daily.map((x) => x.messages), labels) : emptyState('◔', 'Belum ada aktivitas')),
          h('div.card', h('h3', 'Token per hari'), d.daily.length ? barChart(d.daily.map((x) => x.tokens), labels, 'or') : emptyState('◔', 'Belum ada aktivitas')))),
        h('h3', { style: 'margin:26px 0 12px' }, 'Rincian per fitur'), table([{ label: 'Fitur', render: (x) => ({ chat: 'AI Chat', file_upload: 'Upload file', tts: 'Suara hologram', search: 'Pencarian web', document_analysis: 'Analisis dokumen', deep_research: 'Deep Research' })[x.feature] || x.feature }, { label: 'Jumlah', num: true, render: (x) => num(x.count) }, { label: 'Token', num: true, render: (x) => num(x.tokens) }, { label: 'Ukuran', num: true, render: (x) => (x.bytes ? `${(x.bytes / 1048576).toFixed(2)} MB` : '—') }], d.byFeature, { empty: 'Belum ada pemakaian pada rentang ini.' }));
    } catch (e) { root.replaceChildren(errorState(e, load)); }
  };
  load(); return root;
}

// ---------------------------------------------------------------- billing history
export async function history(ctx) {
  let page = 1; const box = h('div');
  const watchPayments = paymentWatcher(ctx, () => load());
  const load = async () => {
    box.replaceChildren(skeleton(5, 34));
    try {
      const r = await GET(`/billing/transactions?page=${page}&limit=15`);
      box.replaceChildren(table([{ label: 'Tanggal', render: (t) => dt(t.createdAt) }, { label: 'Order', render: (t) => h('code.small', t.orderId) }, { label: 'Paket', render: (t) => `${t.planName} · ${t.cycle === 'yearly' ? 'tahunan' : 'bulanan'}` }, { label: 'Jumlah', num: true, render: (t) => rupiah(t.amount) },
        { label: 'Metode', render: (t) => t.method || t.gateway }, { label: 'Status', render: (t) => statusBadge(t.status) },
        { label: '', render: (t) => h('div.row.gap-s', t.invoice ? h('a.btn.ghost.sm', { href: `/app/billing/invoice/${t.invoice}`, 'data-link': '' }, 'Invoice') : null, t.status === 'pending' && t.checkoutUrl ? h('button.btn.sm.primary', { onclick: () => goPay(t.checkoutUrl, t.gateway) }, 'Bayar') : null,
          t.status === 'pending' ? h('button.btn.ghost.sm', { onclick: async () => { await POST(`/billing/transactions/${t.orderId}/cancel`).then(() => { toast('Dibatalkan'); load(); }, fail); } }, 'Batalkan') : null) }], r.transactions, { empty: 'Belum ada transaksi.' }),
      r.total > r.limit ? pager(r, (p) => { page = p; load(); }) : null);
      watchPayments([...new Set([ctx.query.order, ...r.transactions.filter((t) => t.status === 'pending').map((t) => t.orderId)].filter(Boolean))]);
    } catch (e) { box.replaceChildren(errorState(e, load)); }
  };
  load(); return h('div.page', h('div.page-h', h('div', h('h2', 'Billing History'), h('p', 'Semua transaksi dan invoice Anda.'))), box);
}
export async function invoice(ctx) {
  const { invoice: i } = await GET(`/billing/invoices/${encodeURIComponent(ctx.params.number)}`);
  const row = (l, v, cls) => h('tr', h('td', l), h(`td.num${cls ? '.' + cls : ''}`, v));
  return h('div.page', h('div.row.between.no-print.mb', h('a.small', { href: '/app/billing', 'data-link': '' }, '← Billing History'), h('button.btn.primary', { onclick: () => window.print() }, '🖨 Cetak / Simpan PDF')),
    h('div.invoice', h('div.row.between', h('div', h('h2', 'INVOICE'), h('div', i.number)), h('div.right', h('b', i.seller), h('div', { style: 'white-space:pre-line;font-size:13px' }, i.sellerAddress || ''))), h('hr'),
      h('div.row.between', h('div', h('b', 'Ditagihkan kepada'), h('div', i.customer), h('div', i.email)), h('div.right', h('div', `Tanggal: ${dateOnly(i.paidAt || i.issuedAt)}`), h('div', `Order: ${i.orderId}`), h('div', `Status: ${i.status === 'paid' ? 'LUNAS' : i.status.toUpperCase()}`), h('div', `Metode: ${i.method || '—'}`))),
      h('table', h('thead', h('tr', h('th', 'Deskripsi'), h('th.num', 'Jumlah'))), h('tbody', row(`Langganan ${i.plan} (${i.cycle === 'yearly' ? 'tahunan' : 'bulanan'})`, rupiah(i.base)), i.discount ? row('Diskon', `− ${rupiah(i.discount)}`) : null, i.credit ? row('Kredit sisa paket sebelumnya', `− ${rupiah(i.credit)}`) : null, h('tr', h('td', h('b', 'Total dibayar')), h('td.num', h('b', rupiah(i.amount)))))),
      h('p', { style: 'font-size:12px;color:#555' }, 'Dokumen ini dibuat otomatis oleh sistem dan sah tanpa tanda tangan.')));
}

// ---------------------------------------------------------------- sandbox payment page
export async function mockPay(ctx) {
  const order = ctx.query.order; const box = h('div.card.glow', { style: 'width:min(460px,100%)' });
  const load = async () => {
    try {
      const { transaction: t } = await GET(`/billing/mock/${encodeURIComponent(order)}`);
      const done = t.status !== 'pending'; const act = (result, label, cls) => h(`button.btn.${cls}.block`, { disabled: done, onclick: (e) => busy(e.currentTarget, async () => { try { const r = await POST(`/billing/mock/${encodeURIComponent(order)}/simulate`, { result }); if (result === 'paid') { toast('Pembayaran sandbox berhasil — paket aktif!'); navigate('/app/subscription'); } else { toast(`Simulasi ${label.toLowerCase()} dikirim.`, 'warn'); load(); } void r; } catch (er) { fail(er); } }) }, label);
      box.replaceChildren(h('div.badge.warn', { style: 'margin-bottom:14px' }, 'MODE SANDBOX — tidak ada uang sungguhan'), h('h2', { style: 'font-size:22px' }, 'Simulasi pembayaran'), h('p.muted.small', 'Tombol di bawah mengirim webhook bertanda tangan ke server — jalur yang sama dengan gateway sungguhan.'),
        h('div.card.mb', h('div.row.between', h('span.muted', 'Paket'), h('b', t.planName)), h('div.row.between', h('span.muted', 'Order'), h('code.small', t.orderId)), h('div.row.between', h('span.muted', 'Total'), h('b', { style: 'font-size:20px' }, rupiah(t.amount))), h('div.row.between', h('span.muted', 'Status'), statusBadge(t.status))),
        h('div.col', act('paid', 'Bayar sekarang (sukses)', 'primary'), act('failed', 'Simulasikan gagal', 'danger'), act('expired', 'Simulasikan kedaluwarsa', ''), h('a.btn.ghost.block', { href: '/app/subscription', 'data-link': '' }, '← Kembali')));
    } catch (e) { box.replaceChildren(errorState(e), h('a.btn.block', { href: '/app/subscription', 'data-link': '' }, 'Kembali')); }
  };
  if (!order) return h('div.auth-wrap', h('div.card', h('p', 'Order tidak valid.'), h('a.btn', { href: '/app/subscription', 'data-link': '' }, 'Kembali')));
  load(); return h('div.auth-wrap', box);
}
