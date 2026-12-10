import { S, h, POST, GET, PATCH, field, formError, busy, toast, navigate, fail, spinner, modal, promptDialog, download } from '../core.js';

const brand = () => h('a.brand', { href: '/', 'data-link': '' }, h('img', { src: '/demo/howhy/img/howhy-logo.svg', alt: 'HoWhy AI' }), h('span', (S.settings['platform.name'] || 'HoWhy AI').split(' ')[0]));
const pwScore = (p) => { let s = 0; if (p.length >= 8) s++; if (p.length >= 12) s++; if (/[a-z]/.test(p) && /[A-Z]/.test(p)) s++; if (/\d/.test(p)) s++; if (/[^A-Za-z0-9]/.test(p)) s++; return Math.min(4, s); };
function pwInput(name = 'password', label = 'Password', autocomplete = 'new-password') {
  const inp = h('input.input', { name, type: 'password', required: true, autocomplete, minlength: 8, placeholder: 'Min. 8 karakter, huruf & angka' });
  const meter = h('div.pw-meter', h('i')); const txt = h('span.hint', '');
  inp.addEventListener('input', () => { const s = pwScore(inp.value); const i = meter.firstChild; i.style.width = `${(s / 4) * 100}%`; i.style.background = ['#ff5d73', '#ff5d73', '#ffd166', '#4cf0b0', '#4cf0b0'][s]; txt.textContent = inp.value ? ['Sangat lemah', 'Lemah', 'Cukup', 'Kuat', 'Sangat kuat'][s] : ''; });
  const show = h('button.btn.ghost.sm', { type: 'button', style: 'position:absolute;right:4px;top:3px', onclick: () => { inp.type = inp.type === 'password' ? 'text' : 'password'; show.textContent = inp.type === 'password' ? 'Lihat' : 'Sembunyi'; } }, 'Lihat');
  return h('label.field', label, h('div', { style: 'position:relative' }, inp, show), name === 'password' && autocomplete === 'new-password' ? [meter, txt] : null);
}
const card = (...kids) => h('div.card.auth-card.glow', brand(), ...kids);
const safeNext = (next) => (next && next.startsWith('/') && !next.startsWith('//') ? next : '');
const withNext = (path, next) => (safeNext(next) ? `${path}?next=${encodeURIComponent(next)}` : path);
const afterLogin = (user, next) => {
  S.user = user; S.csrf = null;
  const relang = window.HoWhyI18n && user.locale ? window.HoWhyI18n.set(user.locale, { reload: false, source: 'account' }) : false;
  const safe = safeNext(next);
  if ((user.permissions || []).includes('dashboard.admin')) { // akun admin khusus panel admin
    if (user.twoFactor?.required && !user.twoFactor.enabled) { navigate('/2fa-setup', { replace: true }); return; }
    sessionStorage.setItem('howhy.adminWelcome', '1');
    navigate(safe.startsWith('/admin') ? safe : '/admin', { replace: true }); return;
  }
  if (/^\/hologram(\.html)?(\?|$)/.test(safe)) { HW.hard(safe); return; } // halaman terpisah, bukan rute SPA
  if (relang) { HW.hard(safe || '/app'); return; } // muat ulang agar seluruh teks memakai bahasa akun
  navigate(safe || '/app', { replace: true });
};

// Tombol Google / Apple — selalu tampil; aktif setelah admin mengisi kuncinya
const GOOGLE_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#EA4335" d="M12 5.04c1.62 0 3.07.56 4.21 1.65l3.15-3.15C17.45 1.77 14.97.75 12 .75 7.7.75 3.99 3.22 2.18 6.8l3.66 2.84C6.71 7.05 9.14 5.04 12 5.04z"/><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58l3.66 2.84c2.13-1.97 3.36-4.87 3.36-8.66z"/><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09L2.18 7.07C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"/><path fill="#34A853" d="M12 23.25c2.97 0 5.46-.98 7.28-2.66l-3.66-2.84c-1.01.68-2.31 1.09-3.62 1.09-2.86 0-5.29-1.93-6.16-4.53L2.18 17.15C3.99 20.73 7.7 23.25 12 23.25z"/></svg>';
const APPLE_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M16.4 12.6c0-2.6 2.1-3.8 2.2-3.9-1.2-1.8-3.1-2-3.7-2-1.6-.2-3.1.9-3.9.9-.8 0-2-.9-3.4-.9-1.7 0-3.3 1-4.2 2.6-1.8 3.1-.5 7.7 1.3 10.2.9 1.2 1.9 2.6 3.2 2.6 1.3-.1 1.8-.8 3.3-.8 1.6 0 2 .8 3.4.8 1.4 0 2.3-1.3 3.1-2.5 1-1.4 1.4-2.8 1.4-2.9 0 0-2.7-1-2.7-4.1zM13.9 4.9c.7-.9 1.2-2 1-3.2-1 0-2.3.7-3 1.6-.7.8-1.2 2-1.1 3.1 1.2.1 2.4-.6 3.1-1.5z"/></svg>';
const emailOn = () => S.settings['auth.email_login'] !== 'false';
// Formulir email disembunyikan di balik tombol kecil; Google/Apple jadi pilihan utama
function emailToggle(label, form) {
  const wrap = h('div.email-alt.hidden', form);
  const link = h('button.btn.ghost.block.email-alt-btn', { type: 'button', onclick: () => { link.remove(); wrap.classList.remove('hidden'); wrap.querySelector('input')?.focus(); } }, label);
  return [h('div.oauth-or', h('span', 'atau')), link, wrap];
}
function oauthButtons(next) {
  // Tombol selalu tampil; bila kunci penyedia belum diisi admin, klik hanya memberi tahu (tidak error)
  const o = S.caps?.oauth || {};
  const btn = (p, label, svg, name) => { const a = h('a.btn.block.oauth-btn', { href: `/auth/oauth/${p}/start${next ? `?next=${encodeURIComponent(next)}` : ''}`,
    onclick: (e) => { if (!o[p]) { e.preventDefault(); toast(emailOn() ? `Login dengan ${name} belum diaktifkan. Untuk sementara, masuk dengan email.` : `Login dengan ${name} belum diaktifkan. Hubungi admin.`, 'warn'); } } }); const ic = h('span.oi'); ic.innerHTML = svg; a.append(ic, label); return a; };
  // Hanya penyedia yang sudah aktif yang ditampilkan, supaya tidak ada tombol yang berujung penolakan.
  const items = [o.google && btn('google', 'Lanjutkan dengan Google', GOOGLE_SVG, 'Google'), o.apple && btn('apple', 'Lanjutkan dengan Apple', APPLE_SVG, 'Apple')].filter(Boolean);
  return items.length ? h('div.oauth', items) : null;
}
export async function login(ctx) {
  if (ctx.query.oauth_error) setTimeout(() => toast(ctx.query.oauth_error, 'err'), 50);
  const err = h('div.alert.bad.hidden', { role: 'alert' });
  const form = h('form.col', { novalidate: true },
    field('Email', h('input.input', { name: 'email', type: 'email', required: true, autocomplete: 'username' })),
    h('label.field', h('div.row.between', 'Password', h('a.small', { href: '/forgot-password', 'data-link': '' }, 'Lupa password?')), h('input.input', { name: 'password', type: 'password', required: true, autocomplete: 'current-password' })),
    h('label.check', h('input', { type: 'checkbox', name: 'remember' }), 'Ingat saya di perangkat ini'), err,
    h('button.btn.primary.block', { type: 'submit' }, 'Masuk'));
  form.addEventListener('submit', (e) => { e.preventDefault(); err.classList.add('hidden'); busy(form.querySelector('button[type=submit]'), async () => {
    const f = new FormData(form);
    try {
      const r = await POST('/auth/login', { email: f.get('email'), password: f.get('password'), remember: f.get('remember') === 'on' });
      if (r.twoFactor) { wrap.replaceChildren(...codeStep(ctx)); return; }
      afterLogin(r.user, ctx.query.next);
    }
    catch (er) { err.textContent = er.status === 429 ? er.message : er.message; err.classList.remove('hidden'); form.querySelector('[name=password]').value = ''; }
  }); });
  const wrap = h('div');
  // setelah Google/Apple: akun ber-2FA langsung ke langkah kode (tantangan ada di cookie httpOnly)
  if (ctx.query.step === '2fa') { wrap.append(...codeStep(ctx)); return card(wrap); }
  // /login?admin: jalan masuk admin dengan password (tidak ditampilkan ke pengguna)
  if (ctx.query.admin !== undefined) { setTimeout(() => form.email.focus(), 50); wrap.append(h('h2', 'Masuk admin'), h('p.sub', 'Masuk dengan email dan password akun admin.'), form); return card(wrap); }
  wrap.append(h('h2', 'Selamat datang kembali'), h('p.sub', 'Masuk untuk melanjutkan ke HoWhy.'), oauthButtons(ctx.query.next), emailOn() ? emailToggle('Masuk dengan email', form) : null,
    h('p.center.small.muted', { style: 'margin:18px 0 0' }, 'Belum punya akun? ', h('a', { href: withNext('/register', ctx.query.next), 'data-link': '' }, 'Daftar gratis')));
  return card(wrap);
}

// ---------------------------------------------------------------- verifikasi dua langkah (2FA)
function codeStep(ctx) {
  let recovery = false;
  const err = h('div.alert.bad.hidden', { role: 'alert' });
  const inp = h('input.input.otp-input', { name: 'code', required: true, inputmode: 'numeric', autocomplete: 'one-time-code', maxlength: 6, placeholder: '123456', 'aria-label': 'Kode 6 digit' });
  const lbl = h('span', 'Kode 6 digit');
  const sub = h('p.sub', 'Buka aplikasi autentikator (Google Authenticator, Microsoft Authenticator, dll.) lalu masukkan kodenya.');
  const toggle = h('button.btn.ghost.block', { type: 'button', style: 'margin-top:8px', onclick: () => {
    recovery = !recovery;
    Object.assign(inp, recovery ? { inputMode: 'text', maxLength: 11, placeholder: 'XXXXX-XXXXX', autocomplete: 'off' } : { inputMode: 'numeric', maxLength: 6, placeholder: '123456', autocomplete: 'one-time-code' });
    inp.value = ''; lbl.textContent = recovery ? 'Kode cadangan' : 'Kode 6 digit';
    toggle.textContent = recovery ? 'Pakai kode dari aplikasi' : 'Pakai kode cadangan'; inp.focus();
  } }, 'Pakai kode cadangan');
  const form = h('form.col', { novalidate: true }, h('label.field', lbl, inp), err, h('button.btn.primary.block', { type: 'submit' }, 'Verifikasi'));
  if (!recovery) inp.addEventListener('input', () => { if (!recovery && /^\d{6}$/.test(inp.value)) form.requestSubmit(); });
  form.addEventListener('submit', (e) => { e.preventDefault(); err.classList.add('hidden'); busy(form.querySelector('button[type=submit]'), async () => {
    try {
      const r = await POST('/auth/login/2fa', { code: inp.value.trim() });
      if (r.usedRecovery) toast('Kode cadangan terpakai. Buat kode baru di Keamanan bila sisanya sedikit.', 'warn', 7000);
      afterLogin(r.user, r.next || ctx.query.next);
    } catch (er) {
      if (er.code === 'two_factor_expired' || er.data?.error?.code === 'two_factor_expired') { toast(er.message, 'warn'); navigate('/login', { replace: true }); return; }
      err.textContent = er.message; err.classList.remove('hidden'); inp.value = ''; inp.focus();
    }
  }); });
  setTimeout(() => inp.focus(), 50);
  return [h('h2', 'Verifikasi dua langkah'), sub, form, toggle,
    h('p.center.small.muted', { style: 'margin:14px 0 0' }, h('a', { href: '/login', 'data-link': '' }, '← Kembali ke halaman masuk'))];
}

function recoveryBox(codes) {
  const text = `Kode cadangan HoWhy AI (setiap kode hanya bisa dipakai sekali)\n\n${codes.join('\n')}\n`;
  return h('div.col',
    h('div.alert.warn', 'Simpan kode cadangan ini di tempat aman. Kode ini hanya ditampilkan sekali dan dipakai bila HP Anda hilang.'),
    h('div.recovery-grid.mono', codes.map((c) => h('code', c))),
    h('div.row.wrap', { style: 'gap:8px' },
      h('button.btn.sm', { type: 'button', onclick: () => navigator.clipboard?.writeText(text).then(() => toast('Disalin'), () => toast('Gagal menyalin', 'err')) }, 'Salin'),
      h('button.btn.sm', { type: 'button', onclick: () => download('howhy-kode-cadangan.txt', new Blob([text], { type: 'text/plain' })) }, 'Unduh .txt')));
}

// /2fa-setup: pasang 2FA (wajib untuk admin sebelum panel admin terbuka)
export async function setup2fa() {
  const st = await GET('/account/2fa');
  const isAdmin = (S.user?.permissions || []).includes('dashboard.admin');
  const after = () => { if (isAdmin) sessionStorage.setItem('howhy.adminWelcome', '1'); navigate(isAdmin ? '/admin' : '/app/security', { replace: true }); };
  if (st.enabled) return card(h('h2', '2FA sudah aktif'), h('p.sub', 'Akun Anda sudah dilindungi verifikasi dua langkah.'), h('button.btn.primary.block', { onclick: after }, 'Lanjutkan'));
  const box = h('div.col');
  const start = h('button.btn.primary.block', { onclick: (e) => busy(e.currentTarget, async () => {
    try {
      const s = await POST('/account/2fa/setup');
      const err = h('div.alert.bad.hidden', { role: 'alert' });
      const inp = h('input.input.otp-input', { name: 'code', inputmode: 'numeric', autocomplete: 'one-time-code', maxlength: 6, placeholder: '123456', required: true });
      const form = h('form.col', { novalidate: true }, h('label.field', 'Masukkan kode 6 digit dari aplikasi', inp), err, h('button.btn.primary.block', { type: 'submit' }, 'Aktifkan 2FA'));
      form.addEventListener('submit', (ev) => { ev.preventDefault(); err.classList.add('hidden'); busy(form.querySelector('button[type=submit]'), async () => {
        try {
          const r = await POST('/account/2fa/confirm', { code: inp.value.trim() });
          if (S.user) S.user.twoFactor = { ...(S.user.twoFactor || {}), enabled: true };
          box.replaceChildren(h('h3', '2FA aktif ✓'), recoveryBox(r.recoveryCodes), h('button.btn.primary.block', { style: 'margin-top:12px', onclick: after }, 'Saya sudah menyimpannya, lanjutkan'));
        } catch (er) { err.textContent = er.message; err.classList.remove('hidden'); inp.value = ''; inp.focus(); }
      }); });
      box.replaceChildren(
        h('ol.small.setup-steps', h('li', 'Pasang aplikasi autentikator di HP (Google Authenticator, Microsoft Authenticator, atau 2FAS).'), h('li', 'Pindai kode QR di bawah dengan aplikasi itu.'), h('li', 'Masukkan kode 6 digit yang muncul.')),
        h('div.center', h('img.qr-2fa', { src: s.qr, alt: 'Kode QR 2FA', width: 200, height: 200 })),
        h('details.small', h('summary', 'Tidak bisa memindai? Masukkan kode manual'), h('code.mono.secret-2fa', s.secret.replace(/(.{4})/g, '$1 ').trim())),
        form);
      setTimeout(() => inp.focus(), 50);
    } catch (er) { fail(er); }
  }) }, 'Mulai pasang 2FA');
  box.append(start);
  return card(h('h2', 'Verifikasi dua langkah'),
    h('p.sub', st.required ? 'Akun admin wajib memakai verifikasi dua langkah sebelum membuka panel admin.' : 'Tambahkan lapisan keamanan: selain password, masuk juga butuh kode dari HP Anda.'),
    box, h('p.center.small.muted', { style: 'margin:14px 0 0' }, h('a', { href: '#', onclick: async (e) => { e.preventDefault(); await POST('/auth/logout').catch(() => {}); S.user = null; navigate('/login', { replace: true }); } }, 'Keluar')));
}

// Kartu di halaman Keamanan
export function twoFactorCard() {
  const body = h('div', spinner());
  async function load() {
    try {
      const st = await GET('/account/2fa');
      const ask = (title) => promptDialog({ title, label: 'Kode 6 digit dari aplikasi, atau kode cadangan', confirmLabel: 'Lanjutkan' });
      body.replaceChildren(st.enabled
        ? h('div.col', h('p', h('span.badge.ok', 'Aktif'), ' ', h('span.muted.small', `Sisa kode cadangan: ${st.recoveryCodesLeft}`)),
          h('div.row.wrap', { style: 'gap:8px' },
            h('button.btn.sm', { onclick: async () => { const code = await ask('Buat ulang kode cadangan'); if (!code) return;
              try { const r = await POST('/account/2fa/recovery-codes', { code }); modal({ title: 'Kode cadangan baru', body: recoveryBox(r.recoveryCodes), actions: [{ label: 'Selesai', kind: 'primary' }] }); load(); } catch (er) { fail(er); } } }, 'Buat ulang kode cadangan'),
            st.required ? null : h('button.btn.ghost.sm', { style: 'color:var(--red)', onclick: async () => { const code = await ask('Matikan 2FA'); if (!code) return;
              try { await POST('/account/2fa/disable', { code }); toast('2FA dimatikan'); load(); } catch (er) { fail(er); } } }, 'Matikan 2FA')))
        : h('div.col', h('p.muted', 'Belum aktif. Selain password, masuk juga akan meminta kode dari aplikasi autentikator di HP Anda.'),
          h('div', h('a.btn.primary.sm', { href: '/2fa-setup', 'data-link': '' }, 'Pasang 2FA'))));
    } catch (er) { body.replaceChildren(h('p.muted', er.message)); }
  }
  load();
  return h('div.card', h('h3', 'Verifikasi dua langkah (2FA)'), body);
}

export async function register(ctx = { query: {} }) {
  const next = safeNext(ctx.query?.next);
  if (S.settings['security.registration_open'] === 'false') return card(h('h2', 'Pendaftaran ditutup'), h('p.sub', 'Pendaftaran akun baru sedang tidak dibuka. Silakan coba lagi nanti.'), h('a.btn.block', { href: '/login', 'data-link': '' }, 'Masuk'));
  const box = h('div');
  const form = h('form.col', { novalidate: true },
    field('Nama lengkap', h('input.input', { name: 'name', required: true, autocomplete: 'name' })), field('Email', h('input.input', { name: 'email', type: 'email', required: true, autocomplete: 'email' })), pwInput(),
    h('label.check', h('input', { type: 'checkbox', name: 'terms', required: true }), h('span', 'Saya setuju dengan ', h('a', { href: '/terms', target: '_blank' }, 'Syarat & Ketentuan'), ' dan ', h('a', { href: '/privacy', target: '_blank' }, 'Kebijakan Privasi'))),
    h('button.btn.primary.block', { type: 'submit' }, 'Buat akun'));
  form.addEventListener('submit', (e) => { e.preventDefault();
    if (!form.terms.checked) { toast('Setujui Syarat & Ketentuan untuk melanjutkan.', 'warn'); return; }
    busy(form.querySelector('button[type=submit]'), async () => {
      const f = Object.fromEntries(new FormData(form));
      try {
        await POST('/auth/register', { name: f.name, email: f.email, password: f.password, locale: window.HoWhyI18n?.guess() });
        const r = await POST('/auth/login', { email: f.email, password: f.password });
        S.user = r.user; S.csrf = null;
        box.replaceChildren(h('div.center', h('div', { style: 'font-size:46px' }, '✉'), h('h2', 'Cek email Anda'), h('p.muted', `Kami mengirim tautan verifikasi ke ${f.email}. Verifikasi diperlukan untuk memakai fitur AI.`),
          h('button.btn.primary.block', { onclick: () => navigate(withNext('/onboarding', next), { replace: true }) }, 'Lanjutkan'),
          h('button.btn.ghost.block', { style: 'margin-top:8px', onclick: async (ev) => { ev.target.disabled = true; try { await POST('/auth/resend-verification'); toast('Email verifikasi dikirim ulang.'); } catch (er) { fail(er); } setTimeout(() => { ev.target.disabled = false; }, 30000); } }, 'Kirim ulang email')));
      } catch (er) { formError(form, er); }
    }); });
  box.append(h('h2', 'Buat akun gratis'), h('p.sub', 'Mulai dalam hitungan detik. Tanpa kartu kredit.'), oauthButtons(next),
    h('p.xs.faint.center', { style: 'margin:10px 0 0' }, 'Dengan melanjutkan, kamu setuju dengan ', h('a', { href: '/terms', target: '_blank' }, 'Syarat & Ketentuan'), ' dan ', h('a', { href: '/privacy', target: '_blank' }, 'Kebijakan Privasi'), '.'),
    emailOn() ? emailToggle('Daftar dengan email', form) : null,
    h('p.center.small.muted', { style: 'margin:18px 0 0' }, 'Sudah punya akun? ', h('a', { href: withNext('/login', next), 'data-link': '' }, 'Masuk')));
  return card(box);
}

export async function forgot() {
  const box = h('div'); const form = h('form.col', { novalidate: true }, field('Email akun', h('input.input', { name: 'email', type: 'email', required: true, autofocus: true, autocomplete: 'email' })), h('button.btn.primary.block', { type: 'submit' }, 'Kirim tautan reset'));
  form.addEventListener('submit', (e) => { e.preventDefault(); busy(form.querySelector('button'), async () => {
    try { await POST('/auth/forgot-password', { email: form.email.value }); box.replaceChildren(h('div.center', h('div', { style: 'font-size:46px' }, '✉'), h('h2', 'Periksa email Anda'), h('p.muted', 'Jika email terdaftar, tautan reset password sudah dikirim. Tautan berlaku 1 jam.'), h('a.btn.block', { href: '/login', 'data-link': '' }, 'Kembali ke login'))); }
    catch (er) { formError(form, er); }
  }); });
  box.append(h('h2', 'Lupa password?'), h('p.sub', 'Masukkan email akun Anda. Kami akan mengirim tautan untuk membuat password baru.'), form, h('p.center.small', { style: 'margin:18px 0 0' }, h('a', { href: '/login', 'data-link': '' }, '← Kembali ke login')));
  return card(box);
}

export async function reset(ctx) {
  const token = ctx.query.token;
  if (!token) return card(h('h2', 'Tautan tidak valid'), h('p.sub', 'Tautan reset password tidak lengkap. Minta tautan baru.'), h('a.btn.primary.block', { href: '/forgot-password', 'data-link': '' }, 'Minta tautan baru'));
  const form = h('form.col', { novalidate: true }, pwInput('password', 'Password baru'), h('button.btn.primary.block', { type: 'submit' }, 'Simpan password baru'));
  form.addEventListener('submit', (e) => { e.preventDefault(); busy(form.querySelector('button'), async () => {
    try { await POST('/auth/reset-password', { token, password: form.password.value }); toast('Password berhasil diubah. Silakan login.'); S.user = null; navigate('/login', { replace: true }); } catch (er) { formError(form, er); }
  }); });
  return card(h('h2', 'Buat password baru'), h('p.sub', 'Semua sesi login lama akan dihentikan demi keamanan.'), form);
}

export async function verify(ctx) {
  const token = ctx.query.token; const box = h('div.center', h('div', { style: 'padding:30px' }, spinner()), h('p.muted', 'Memverifikasi email…'));
  const done = (ok, msg) => box.replaceChildren(h('div', { style: 'font-size:46px' }, ok ? '✓' : '⚠'), h('h2', ok ? 'Email terverifikasi' : 'Verifikasi gagal'), h('p.muted', msg),
    h('a.btn.primary.block', { href: S.user ? '/app' : '/login', 'data-link': '' }, S.user ? 'Ke Dashboard' : 'Masuk'),
    !ok && S.user ? h('button.btn.block', { style: 'margin-top:8px', onclick: async () => { try { await POST('/auth/resend-verification'); toast('Email verifikasi baru dikirim.'); } catch (er) { fail(er); } } }, 'Kirim ulang tautan') : null);
  if (!token) done(false, 'Tautan tidak lengkap.');
  else POST('/auth/verify-email', { token }).then(async () => { if (S.user) { try { S.user = (await GET('/auth/me')).user; } catch { /* ignore */ } } done(true, 'Terima kasih! Semua fitur kini aktif.'); }, (er) => done(false, er.message));
  return card(box);
}

export async function onboarding(ctx = { query: {} }) {
  const next = safeNext(ctx.query?.next);
  const goals = ['Menulis & konten', 'Coding', 'Riset & belajar', 'Analisis dokumen', 'Terjemahan', 'Asisten suara'];
  const picked = new Set(); let step = 0;
  const box = h('div'); const draw = () => {
    const finish = async (btn) => busy(btn, async () => { try { await PATCH('/account/profile', { bio: picked.size ? `Minat: ${[...picked].join(', ')}` : null }); await POST('/account/onboarding/complete'); S.user.onboardingCompleted = true; navigate(next || '/app/chat', { replace: true }); } catch (er) { fail(er); } });
    const steps = [
      [h('h2', `Halo, ${S.user.name.split(' ')[0]}! 👋`), h('p.sub', 'Selamat datang di HoWhy AI. Mari siapkan workspace Anda dalam 2 langkah singkat.'), h('button.btn.primary.block', { onclick: () => { step = 1; draw(); } }, 'Mulai')],
      [h('h2', 'Apa yang ingin Anda kerjakan?'), h('p.sub', 'Pilih satu atau lebih. Anda bisa mengubahnya kapan saja di Profile Settings.'),
        h('div.row.wrap', { style: 'justify-content:center;margin-bottom:20px' }, goals.map((g) => { const b = h(`button.chip.tog${picked.has(g) ? '.on' : ''}`, { type: 'button', onclick: () => { picked.has(g) ? picked.delete(g) : picked.add(g); b.classList.toggle('on'); } }, g); return b; })),
        h('button.btn.primary.block', { onclick: (e) => finish(e.currentTarget) }, 'Selesai & mulai chat'), h('button.btn.ghost.block', { style: 'margin-top:8px', onclick: (e) => finish(e.currentTarget) }, 'Lewati')],
    ];
    box.replaceChildren(...steps[step]);
  };
  draw();
  return card(box);
}
