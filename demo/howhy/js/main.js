import { S, h, $, clear, GET, POST, PATCH, route, productSwitcher, defineLayouts, startRouter, toast, themeButton, menu, onLeave, fail, can, canAdmin, refreshUnread, logout, icon, avatar, mustVerify, verifyBanner } from './core.js';
import { holoBackdrop } from './holo.js';
import './motion.js';
import * as pub from './views/public.js';
import * as auth from './views/auth.js';
import * as app from './views/app.js';
import * as chat from './views/chat.js';
import * as billing from './views/billing.js';
import * as admin from './views/admin.js';
import * as scholar from './views/scholar.js';
import * as desktopView from './views/desktop.js';

// Tombol ganti bahasa ID ⇄ EN (pengguna yang login: tersimpan di akun)
export function langButton() {
  const cur = window.HoWhyI18n?.lang || 'id';
  return h('button.btn.ghost.sm.lang-btn', { type: 'button', title: 'Ganti bahasa', 'aria-label': 'Ganti bahasa', onclick: async () => {
    const next = cur === 'en' ? 'id' : 'en';
    if (S.user) { try { await PATCH('/account/profile', { locale: next === 'en' ? 'en-US' : 'id-ID' }); } catch { /* tetap ganti di perangkat ini */ } }
    window.HoWhyI18n?.set(next, { source: S.user ? 'account' : 'manual' });
  } }, h('span.no-i18n', cur === 'en' ? 'EN' : 'ID'));
}
const brandName = () => S.settings['platform.name'] || 'HoWhy AI';
const brand = (href = '/') => h('a.brand', { href, 'data-link': '' }, h('img', { src: S.settings['platform.logo'] ? '/api/v1/public/branding/logo' : '/demo/howhy/img/howhy-logo.svg', alt: brandName() }), h('span', brandName().split(' ')[0]));

// ---------------------------------------------------------------- layouts
const SITE_LINKS = [['/', 'Beranda'], ['/features', 'Fitur'], ['/ai-tools', 'AI Tools'], ['/pricing', 'Harga'], ['/about', 'Tentang'], ['/faq', 'FAQ'], ['/contact', 'Kontak']];
async function loadAnnouncements(host) {
  try { const { announcements } = await GET('/public/announcements'); announcements.forEach((a) => host.append(h(`div.banner.${a.level}`, h('b', a.title + ' — '), a.body))); } catch { /* optional */ }
}
// ---------------------------------------------------------------- footer
function siteFooter() {
  const col = (title, items) => h('div.ft-col', h('h4', title), items.map(([p, l, ext]) => h('a', { href: p, ...(ext ? {} : { 'data-link': '' }) }, l)));
  return h('footer.ft',
    h('div.ft-in',
      h('div.ft-cta', h('div', h('h3', 'Penasaran? Tanyakan saja.'), h('p', 'Mulai gratis, tanpa kartu kredit.')),
        h('div.ft-cta-b', h('a.btn.primary', { href: '/app/chat', 'data-link': '' }, 'Coba HoWhy'), h('a.btn', { href: '/pricing', 'data-link': '' }, 'Lihat paket'))),
      h('div.ft-grid',
        h('div.ft-brand', brand(), h('p', 'Asisten AI yang menjawab bagaimana dan kenapa, lewat chat maupun suara hologram.')),
        col('Produk', [['/app/chat', 'HoWhy Chat'], ['/hologram', 'HoWhy Hologram', 1], ['/ai-tools', 'AI Tools'], ['/pricing', 'Harga']]),
        col('Perusahaan', [['/about', 'Tentang'], ['/features', 'Fitur'], ['/faq', 'FAQ'], ['/contact', 'Kontak']]),
        col('Legal', [['/terms', 'Syarat & Ketentuan'], ['/privacy', 'Kebijakan Privasi']])),
      h('div.ft-bottom', h('span', `© ${new Date().getFullYear()} ${brandName()}. Semua hak dilindungi.`),
        h('span.ft-right', h('span.ft-made', 'Dibuat dengan ', h('b', '❤'), ' di Indonesia'), h('i.ft-sep', '·'), h('a.ft-dev2', { href: 'https://github.com/rafli-mus', target: '_blank', rel: 'noopener noreferrer', title: 'GitHub developer' }, h('code', '</>'), 'GitHub developer')))),
    h('div.ft-word', { 'aria-hidden': 'true' }, 'HoWhy'));
}
const siteLayout = {
  mount(root) {
    const links = h('nav.nav-links', { 'aria-label': 'Menu utama' }, SITE_LINKS.map(([p, l]) => h('a', { href: p, 'data-link': '', 'data-p': p }, l)));
    const burger = h('button.btn.ghost.icon.burger', { 'aria-label': 'Menu', onclick: () => links.classList.toggle('open') }, '☰');
    const cta = h('div.nav-cta');
    const ann = h('div'); const view = h('main#view');
    const fl = (title, items) => h('div', h('h4', title), items.map(([p, l]) => h('a', { href: p, 'data-link': '' }, l)));
    root.append(h('div', { style: 'position:relative' }, h('canvas.bgcanvas#bg'), h('div.scanlines'), h('div', { style: 'position:relative;z-index:1' }, ann,
      h('header.site-nav', h('div.in', brand(), links, cta, burger)), view,
      siteFooter())));
    loadAnnouncements(ann);
    const bg = holoBackdrop($('#bg')); onLeave(() => bg.stop());
    return { view, links, cta, bg };
  },
  update(shell, ctx) {
    shell.links.classList.remove('open');
    shell.links.querySelectorAll('a').forEach((a) => a.classList.toggle('on', a.dataset.p === ctx.path));
    clear(shell.cta).append(langButton(), themeButton(), ...(S.user ? [h('a.btn.primary.sm', { href: canAdmin() ? '/admin' : '/app', 'data-link': '' }, canAdmin() ? 'Admin panel' : 'Dashboard')]
      : [h('a.btn.ghost.sm.hide-m', { href: '/login', 'data-link': '' }, 'Masuk'), h('a.btn.primary.sm', { href: '/register', 'data-link': '' }, 'Daftar gratis')]));
  },
};
const authLayout = {
  mount(root) {
    const view = h('main#view'); root.append(h('div.auth-wrap', h('canvas.bgcanvas#bg'), h('div.scanlines'), h('div', { style: 'position:fixed;top:14px;right:14px;z-index:5;display:flex;gap:6px' }, langButton(), themeButton()), view));
    const bg = holoBackdrop($('#bg')); onLeave(() => bg.stop()); return { view };
  },
};
const bareLayout = { mount(root) { const view = h('main#view'); root.append(view); return { view }; } };
const chatLayout = { mount(root) { const view = h('main#view.chat-view'); root.append(view); return { view }; } };

function shellLayout(kind) {
  return {
    mount(root, ctx) {
      const sidebar = h('aside.sidebar#sidebar', { 'aria-label': 'Navigasi' }); const title = h('h1', '');
      const bell = h('a.btn.ghost.icon', { href: '/app/notifications', 'data-link': '', 'aria-label': 'Notifikasi', style: 'position:relative' }, '🔔');
      const userMenu = menu(h('button.btn.ghost', { 'aria-label': 'Menu akun', style: 'padding:4px 8px' }, avatar(), h('span.hide-m.small', { style: 'margin-left:8px' }, S.user.name)), kind === 'admin' ? [
        { href: '/admin/account', label: '⛨  Keamanan akun' }, { sep: true }, { label: '⎋  Keluar', onClick: logout }] : [
        { href: '/app/settings', label: '⚙  Pengaturan' }, { href: '/app/subscription', label: '★  Langganan' }, { href: '/app/usage', label: '◔  Penggunaan & kuota' }, { href: '/app/billing', label: '▣  Riwayat tagihan' }, { href: '/app/notifications', label: '✉  Notifikasi' }, { href: '/app/security', label: '⛨  Keamanan' }, { href: '/app/help', label: '?  Bantuan' }, ...(canAdmin() && kind === 'app' ? [{ href: '/admin', label: '🛠  Admin panel' }] : []), ...(kind === 'admin' ? [{ href: '/app', label: '⌂  Dashboard pengguna' }] : []), { sep: true },
        { label: '⎋  Keluar', onClick: logout }]);
      const scrim = h('div.scrim.hidden', { onclick: () => toggle(false) });
      const toggle = (open) => { sidebar.classList.toggle('open', open); scrim.classList.toggle('hidden', !open); };
      const banner = h('div');
      const view = h('main#view', { style: 'flex:1;display:flex;flex-direction:column;min-width:0' });
      const mobile = h('nav.mobile-tabs', { 'aria-label': 'Navigasi cepat' });
      root.append(h('div.shell', sidebar, scrim, h('div.main', banner, h('header.topbar', h('button.btn.ghost.icon.side-toggle', { 'aria-label': 'Buka menu', onclick: () => toggle(true) }, '☰'), title, h('div.grow'), kind === 'app' ? productSwitcher({ current: () => HW.path().startsWith('/app/scholar') ? 'scholar' : HW.path().startsWith('/app/code') ? 'code' : HW.path().startsWith('/app/desktop') ? 'desktop' : '' }) : null, themeButton(), kind === 'app' ? bell : null, userMenu), view)), mobile);
      const shell = { view, sidebar, title, toggle, mobile, banner, bell, kind };
      renderSidebar(shell); renderBanner(shell);
      return shell;
    },
    update(shell, ctx) {
      shell.sidebar.querySelectorAll('.nav-item').forEach((a) => a.classList.toggle('on', matchNav(a.dataset.p, ctx.path, a.dataset.exact === '1')));
      shell.mobile.querySelectorAll('a').forEach((a) => a.classList.toggle('on', matchNav(a.dataset.p, ctx.path, a.dataset.exact === '1')));
      shell.toggle(false);
    },
    title(t) { const el = $('.topbar h1'); if (el) el.textContent = t || ''; },
  };
}
const matchNav = (p, path, exact) => (exact ? path === p : path === p || path.startsWith(`${p}/`));

const USER_NAV = [
  ['', [['/app/chat', 'Chat', 'chat'], ['/app/scholar', 'Scholar', 'pen'], ['/app/projects', 'Proyek', 'folder'], ['/app/files', 'File', 'file'], ['/app/memory', 'Memory', 'memory'], ['/app/code', 'HoWhy Code', 'code']]],
  ['Akun', [['/app/overview', 'Ringkasan', 'home'], ['/app/subscription', 'Langganan', 'star'], ['/app/settings', 'Pengaturan', 'gear']]],
];
const ADMIN_NAV = [
  ['', [['/admin', 'Ringkasan', 'home', 1, 'users.read'], ['/admin/users', 'Pengguna', 'users', 0, 'users.read'], ['/admin/subscriptions', 'Langganan', 'star', 0, 'subscriptions.read'], ['/admin/payments', 'Pembayaran', 'card', 0, 'payments.read'],
    ['/admin/plans', 'Paket & Kupon', 'box', 0, 'plans.manage'], ['/admin/ai', 'AI', 'spark', 0, 'ai.manage'], ['/admin/code', 'HoWhy Code', 'code', 0, 'ai.manage'], ['/admin/scholar', 'Scholar', 'pen', 0, 'ai.manage'], ['/admin/content', 'Konten', 'pen', 0, 'content.manage'], ['/admin/support', 'Bantuan', 'help', 0, 'support.manage'],
    ['/admin/settings', 'Pengaturan', 'gear', 0, 'settings.manage'], ['/admin/security', 'Keamanan', 'shield', 0, 'audit.read']]],
];
function renderSidebar(shell) {
  const groups = shell.kind === 'admin' ? ADMIN_NAV : USER_NAV; const sb = clear(shell.sidebar);
  sb.append(brand(shell.kind === 'admin' ? '/admin' : '/app/chat'), shell.kind === 'app' ? h('a.btn.primary.block', { href: '/app/chat', 'data-link': '', style: 'margin:0 0 10px' }, '+ Percakapan baru') : null, shell.kind === 'admin' ? h('div.badge.pro', { style: 'margin:-8px 10px 6px;align-self:flex-start' }, 'ADMIN') : null);
  for (const [grp, items] of groups) {
    const vis = items.filter((i) => !i[4] || can(i[4])); if (!vis.length) continue;
    if (grp) sb.append(h('div.grp', grp));
    vis.forEach(([p, l, ic, exact]) => sb.append(h('a.nav-item', { href: p, 'data-link': '', 'data-p': p, 'data-exact': exact ? '1' : '0' }, icon(ic), l, p === '/app/notifications' ? h('span.cnt#unread', { hidden: !S.unread }, String(S.unread || '')) : null)));
  }
  sb.append(h('div.side-foot', shell.kind === 'app' ? h('a.nav-item', { href: '/hologram' }, icon('holo'), 'Hologram') : null, shell.kind === 'app' && canAdmin() ? h('a.nav-item', { href: '/admin', 'data-link': '' }, icon('shield'), 'Admin panel') : null,
    shell.kind === 'admin' ? h('a.nav-item', { href: '/', 'data-link': '' }, icon('link'), 'Lihat situs') : null));
  const tabs = shell.kind === 'app' ? [['/app/chat', 'Chat', '✦'], ['/app/scholar', 'Scholar', '✎'], ['/app/projects', 'Proyek', '▤'], ['/app/files', 'File', '⎘'], ['/app/settings', 'Akun', '⚙']]
    : [['/admin', 'Ringkasan', '⌂', 1], ['/admin/users', 'Pengguna', '☺'], ['/admin/payments', 'Bayar', '▣'], ['/admin/ai', 'AI', '✦'], ['/admin/settings', 'Atur', '⚙']];
  clear(shell.mobile).append(...tabs.map(([p, l, ic, ex]) => h('a', { href: p, 'data-link': '', 'data-p': p, 'data-exact': ex ? '1' : '0' }, h('b', ic), l)));
}
async function renderBanner(shell) {
  if (shell.kind === 'admin' && can('ai.manage')) {
    GET('/admin/ai/alerts').then(({ alerts }) => alerts.forEach((a) => shell.banner.append(h('div.banner.critical', { role: 'alert' }, `⚠ ${a.message} `, h('a', { href: '/admin/ai', 'data-link': '' }, 'Buka pengaturan AI'))))).catch(() => {});
  }
  if (shell.kind !== 'app') return;
  if (mustVerify()) shell.banner.append(verifyBanner());
  refreshUnread();
}
defineLayouts({ site: siteLayout, auth: authLayout, bare: bareLayout, chat: chatLayout, app: shellLayout('app'), admin: shellLayout('admin') });
/* demo: service worker dimatikan */ // agar bisa dipasang seperti aplikasi

// ---------------------------------------------------------------- routes
const A = { layout: 'app', auth: true };
route('/', pub.home); route('/features', pub.features, { title: 'Fitur' }); route('/ai-tools', pub.aiTools, { title: 'AI Tools' }); route('/pricing', pub.pricing, { title: 'Harga' });
route('/share/:token', pub.shared, { title: 'Percakapan dibagikan' }); route('/about', pub.about, { title: 'Tentang' }); route('/faq', pub.faq, { title: 'FAQ' }); route('/contact', pub.contact, { title: 'Kontak' });
route('/terms', pub.page('terms'), { title: 'Syarat & Ketentuan' }); route('/privacy', pub.page('privacy'), { title: 'Kebijakan Privasi' }); route('/p/:slug', pub.dynamicPage);
route('/login', auth.login, { layout: 'auth', guest: true, title: 'Masuk' }); route('/register', auth.register, { layout: 'auth', guest: true, title: 'Daftar' });
route('/forgot-password', auth.forgot, { layout: 'auth', guest: true, title: 'Lupa password' }); route('/reset-password', auth.reset, { layout: 'auth', title: 'Reset password' });
route('/verify-email', auth.verify, { layout: 'auth', title: 'Verifikasi email' }); route('/2fa-setup', auth.setup2fa, { layout: 'auth', auth: true, skipOnboarding: true, title: 'Verifikasi dua langkah' }); route('/onboarding', auth.onboarding, { layout: 'auth', auth: true, skipOnboarding: true, title: 'Selamat datang' });
const C = { layout: 'chat', auth: true, title: 'Chat' };
route('/app', chat.chatPage, C); route('/app/chat', chat.chatPage, { layout: 'chat', title: 'Chat' }); route('/app/chat/:id', chat.chatPage, C); route('/app/overview', app.overview, { ...A, title: 'Ringkasan' });
route('/app/tools', app.tools, { ...A, title: 'Explore AI Tools' }); route('/app/projects', app.projects, { ...A, title: 'Projects' }); route('/app/projects/:id', app.projectDetail, { ...A, title: 'Project' });
route('/app/code', app.code, { ...A, skipOnboarding: true, title: 'HoWhy Code' }); route('/app/history', app.history, { ...A, title: 'Chat History' }); route('/app/files', app.files, { ...A, title: 'Files' }); route('/app/memory', app.memory, { ...A, title: 'Memory' });
route('/app/subscription', billing.subscription, { ...A, title: 'Subscription' }); route('/app/usage', billing.usage, { ...A, title: 'Usage & Limits' });
route('/app/billing', billing.history, { ...A, title: 'Billing History' }); route('/app/billing/invoice/:number', billing.invoice, { ...A, title: 'Invoice' });
route('/app/notifications', app.notifications, { ...A, title: 'Notifications' }); route('/app/settings', app.settings, { ...A, title: 'Pengaturan' });
route('/app/security', app.security, { ...A, title: 'Security Settings' }); route('/admin/code', app.code, { layout: 'admin', auth: true, perm: 'dashboard.admin', title: 'HoWhy Code' }); route('/admin/account', app.security, { layout: 'admin', auth: true, perm: 'dashboard.admin', title: 'Keamanan akun' }); route('/app/help', app.help, { ...A, title: 'Help & Support' });
// Phase 6: HoWhy Scholar
// Dashboard & AI Writer bisa dibuka tamu (layout situs); login baru diminta saat menekan Generate
const SG = { layout: () => (S.user ? 'app' : 'site'), guestOk: true };
route('/app/scholar', scholar.dashboard, { ...SG, title: 'HoWhy Scholar' }); route('/app/scholar/tools/:slug', scholar.writer, { ...SG, title: 'AI Writer' });
route('/app/scholar/projects/:id', scholar.workspace, { ...A, title: 'Workspace' }); route('/app/scholar/library', scholar.library, { ...A, title: 'Research Library' });
route('/app/scholar/papers/:id', scholar.paper, { ...A, title: 'Paper' }); route('/app/scholar/references', scholar.references, { ...A, title: 'Reference Manager' });
route('/app/scholar/chat', scholar.chat, { ...A, title: 'Chat Akademik' }); route('/app/scholar/chat/:id', scholar.chat, { ...A, title: 'Chat Akademik' });
route('/app/scholar/fast-track', scholar.fastTrack, { ...A, title: 'Fast Track Skripsi' }); route('/app/scholar/guidelines', scholar.guidelines, { ...A, title: 'Pedoman Kampus' }); route('/app/desktop', desktopView.desktop, { ...A, skipOnboarding: true, title: 'Hologram Desktop' }); route('/admin/desktop', desktopView.desktop, { layout: 'admin', auth: true, perm: 'dashboard.admin', title: 'Hologram Desktop' }); route('/admin/scholar', scholar.adminTools, { layout: 'admin', auth: true, perm: 'ai.manage', title: 'Scholar' });
route('/pay/mock', billing.mockPay, { layout: 'bare', auth: true, title: 'Pembayaran Sandbox' });
const AD = (perm) => ({ layout: 'admin', auth: true, perm, title: 'Admin' });
route('/admin', admin.overview, AD('users.read')); route('/admin/users', admin.users, AD('users.read')); route('/admin/users/:id', admin.userDetail, AD('users.read'));
route('/admin/subscriptions', admin.subscriptions, AD('subscriptions.read')); route('/admin/payments', admin.payments, AD('payments.read')); route('/admin/plans', admin.plans, AD('plans.manage'));
route('/admin/ai', admin.ai, AD('ai.manage')); route('/admin/content', admin.content, AD('content.manage')); route('/admin/support', admin.support, AD('support.manage'));
route('/admin/settings', admin.systemSettings, AD('settings.manage')); route('/admin/security', admin.security, AD('audit.read'));
route('/hologram', async () => { if (canAdmin()) navigate('/admin', { replace: true }); else HW.hard('/hologram'); return null; }, { title: 'HoWhy Hologram' });
route('*', pub.notFound, { notFound: true, title: 'Tidak ditemukan' });

// ---------------------------------------------------------------- boot
(async function boot() {
  const root = $('#app'); clear(root);
  try { const r = await GET('/public/settings'); S.settings = r.settings; S.caps = r.capabilities; } catch { /* offline: render with defaults */ }
  try { S.user = (await GET('/auth/session')).user; } catch { S.user = null; }
  // bahasa antarmuka mengikuti akun (tamu: bahasa browser / pilihan terakhir)
  if (window.HoWhyI18n) { if (S.user?.locale) window.HoWhyI18n.set(S.user.locale, { reload: false, source: 'account' }); else if (!S.user) window.HoWhyI18n.signedOut(); }
  if (S.settings['platform.name']) document.title = S.settings['platform.name'];
  if (S.settings['platform.favicon']) $('#favicon').setAttribute('href', '/api/v1/public/branding/favicon');
  await startRouter(root);
})();
