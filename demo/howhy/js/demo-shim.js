/* HoWhy AI — MODE DEMO untuk portofolio.
   Tidak ada server: semua panggilan /api/... dijawab di browser ini.
   Jawaban AI disimulasikan (bukan model AI sungguhan). Data hanya tersimpan di tab ini. */
(function () {
  'use strict';
  const BASE = '/demo/howhy/';
  const FX = window.__HW_FIXTURES || {};
  const SS = window.sessionStorage;
  const EMBED = (() => { try { return window.top !== window; } catch { return true; } })();

  // ------------------------------------------------------------ routing (hash) — supaya bisa jalan di GitHub Pages
  const cur = () => { const h = decodeURIComponent(location.hash.replace(/^#/, '')); return h.startsWith('/') ? h : '/'; };
  const HW = window.HW = {
    BASE,
    path() { return cur().split('?')[0] || '/'; },
    search() { const h = cur(); const i = h.indexOf('?'); return i < 0 ? '' : h.slice(i); },
    // di dalam iframe (kartu portofolio) jangan menambah riwayat, supaya tombol kembali HP tidak "terjebak" di demo
    go(p, replace) { history[replace || EMBED ? 'replaceState' : 'pushState']({}, '', BASE + '#' + p); },
    hard(p) {
      p = p || '/';
      if (/^\/hologram/.test(p)) { location.href = BASE + 'hologram.html'; return; }
      location.href = BASE + '?r=' + Date.now() + '#' + p;
    },
  };
  // tautan khusus yang tidak ditangani router SPA
  document.addEventListener('click', (e) => {
    const a = e.target.closest && e.target.closest('a[href]'); if (!a) return;
    const href = a.getAttribute('href');
    if (href === '/hologram') { e.preventDefault(); location.href = BASE + 'hologram.html'; }
    else if (location.pathname.endsWith('hologram.html') && href.startsWith('/') && !href.startsWith(BASE) && !href.startsWith('/api/')) { e.preventDefault(); location.href = BASE + '#' + (href === '/app' ? '/app/chat' : href); }
    else if (href.startsWith('/auth/oauth/')) { e.preventDefault(); e.stopPropagation(); demoToast('Login Google/Apple tidak tersedia di demo — pakai email apa saja.'); }
    else if (href.startsWith('/api/') || href.startsWith('/downloads/')) { e.preventDefault(); e.stopPropagation(); demoToast('Unduhan tidak tersedia di demo.'); }
  }, true);

  // ------------------------------------------------------------ state demo
  const load = (k, d) => { try { return JSON.parse(SS.getItem('hw_' + k)) ?? d; } catch { return d; } };
  const save = (k, v) => { try { SS.setItem('hw_' + k, JSON.stringify(v)); } catch { /* penuh */ } };
  const st = {
    get user() { return load('user', null); }, set user(v) { save('user', v); },
    get convs() { return load('convs', []); }, set convs(v) { save('convs', v); },
    get msgs() { return load('msgs', {}); }, set msgs(v) { save('msgs', v); },
  };
  const BASE_USER = (FX['auth/me'] && FX['auth/me'].user) || { id: 'demo', name: 'Pengunjung Demo', email: 'demo@howhy.app', role: 'user', emailVerified: true, mustVerify: false, permissions: [], avatarUrl: null, locale: 'id-ID' };
  const now = () => new Date().toISOString();
  const uid = () => 'd' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

  // ------------------------------------------------------------ jawaban AI simulasi
  const A = {
    internet: `Bayangkan internet seperti **jaringan jalan dan kantor pos raksasa** 📮

1. **Data dipecah jadi paket.** Saat kamu membuka sebuah situs, permintaanmu dipotong kecil-kecil — seperti surat panjang yang dikirim dalam banyak amplop.
2. **Tiap paket punya alamat (IP address).** Router di sepanjang jalan membaca alamat itu dan meneruskan paket lewat rute yang paling lancar.
3. **DNS = buku telepon.** Kamu mengetik \`google.com\`, DNS menerjemahkannya jadi alamat angka seperti \`142.250.4.100\`.
4. **Paket disusun ulang.** Di tujuan, protokol **TCP** memastikan semua amplop sampai dan urut; yang hilang diminta kirim ulang.

| Lapisan | Analogi | Contoh |
|---|---|---|
| Aplikasi | Isi surat | HTTP, email |
| Transport | Nomor urut amplop | TCP, UDP |
| Network | Alamat rumah | IP |
| Fisik | Jalan raya | Kabel, Wi-Fi, fiber |

Jadi kenapa kadang lemot? Biasanya karena salah satu "jalan" macet atau paketnya harus menempuh rute yang jauh.`,
    langit: `Karena **hamburan Rayleigh** 🌤️

Cahaya matahari terlihat putih, padahal isinya semua warna. Saat masuk ke atmosfer, cahaya menabrak molekul udara yang sangat kecil. Molekul ini menghamburkan cahaya **berpanjang gelombang pendek** jauh lebih kuat:

$$I \\propto \\frac{1}{\\lambda^4}$$

Biru (λ ≈ 450 nm) dihamburkan sekitar **5,5× lebih banyak** daripada merah (λ ≈ 700 nm), sehingga cahaya biru datang ke mata kita dari segala arah langit.

**Kenapa tidak ungu?** Ungu memang terhambur lebih kuat lagi, tapi sebagian diserap di atmosfer atas dan mata kita jauh lebih peka terhadap biru.

**Kenapa senja jadi oranye?** Saat matahari rendah, cahayanya menempuh atmosfer lebih tebal — birunya sudah habis terhambur di jalan, tinggal merah dan oranye yang sampai.`,
    email: `Ini contoh email yang sopan dan jelas 👇

**Subjek:** Permohonan Perpanjangan Deadline Laporan Proyek X

> Yth. Bapak/Ibu [Nama],
>
> Semoga Bapak/Ibu dalam keadaan baik. Saya ingin memohon perpanjangan waktu pengumpulan **Laporan Proyek X** yang semula dijadwalkan **Jumat, 5 Desember**, menjadi **Senin, 8 Desember**.
>
> Saat ini laporan sudah sekitar 80% selesai. Tambahan waktu ini saya perlukan untuk melengkapi analisis data agar hasilnya lebih akurat. Bagian yang sudah selesai dapat saya kirimkan lebih dulu bila diperlukan.
>
> Terima kasih atas pengertian Bapak/Ibu.
>
> Hormat saya,
> [Nama Anda]

**Tips:**
- Ajukan **sebelum** deadline, bukan sesudahnya.
- Sebutkan tanggal baru yang spesifik.
- Tunjukkan progres agar terlihat bertanggung jawab.`,
    promise: `Itu terjadi karena **fungsi \`async\` selalu mengembalikan Promise** — nilainya baru tersedia setelah di-\`await\`.

\`\`\`js
async function ambilData() {
  const res = await fetch('/api/user');
  return res.json();
}

const data = ambilData();
console.log(data); // ❌ Promise { <pending> }
\`\`\`

**Perbaikannya:** tunggu hasilnya dengan \`await\` (di dalam fungsi async) atau \`.then()\`:

\`\`\`js
// cara 1
const data = await ambilData();
console.log(data); // ✅ { name: "Rafli", ... }

// cara 2
ambilData().then((data) => console.log(data));
\`\`\`

**Kenapa begitu?** \`fetch\` butuh waktu (jaringan). JavaScript tidak berhenti menunggu, jadi yang langsung kamu dapat adalah "janji" (Promise) bahwa datanya akan datang nanti.`,
    howhy: `Halo! Aku **HoWhy AI** 👋 — asisten yang fokus menjawab **bagaimana** dan **kenapa**.

Ada dua cara memakaiku:
- 💬 **HoWhy Chat** — untuk kerja serius: riset, coding, menulis, menganalisis dokumen.
- 🧑‍🚀 **HoWhy Hologram** — ngobrol pakai suara dengan wajah hologram.

> ⚠️ Kamu sedang membuka **versi demo** di portofolio Rafli. Jawabanku di sini **disimulasikan** — versi aslinya terhubung ke model AI seperti Gemini, Claude, dan GPT.

Coba tanyakan: *"Kenapa langit berwarna biru?"* atau *"Bagaimana cara kerja internet?"*`,
    pembuat: `Aku dibuat oleh **Rafli Musthofa**, mahasiswa **Program Studi Teknik Informatika** 👨‍💻

Kalau mau kenalan atau lihat karya-karya lainnya, mampir ke portofolionya:
🔗 [rafli-mus.github.io](https://rafli-mus.github.io)`,
    salam: `Halo juga! 😊 Aku HoWhy. Mau tanya apa hari ini? Aku paling suka pertanyaan yang diawali **"bagaimana"** atau **"kenapa"**.

_(Ini versi demo — jawabannya disimulasikan.)_`,
    fallback: (q) => `Pertanyaan bagus: **"${q.length > 90 ? q.slice(0, 90) + '…' : q}"**

Di **versi demo** ini aku belum terhubung ke model AI sungguhan, jadi belum bisa menjawab pertanyaan bebas 🙏 Versi aslinya memakai Gemini, Claude, dan GPT — lengkap dengan pencarian web, analisis dokumen, dan memori.

Yang bisa kamu coba di demo:
- *Bagaimana cara kerja internet?*
- *Kenapa langit berwarna biru?*
- *Bagaimana menulis email profesional?*
- *Kenapa async function saya mengembalikan Promise pending?*
- Hitungan sederhana, misalnya *berapa 128 * 46 + 12?*`,
  };
  function calc(q) {
    const m = q.replace(/[×x]/g, '*').replace(/[÷:]/g, '/').replace(/,/g, '.').match(/[-+*/().\d\s^%]{3,}/g);
    if (!m) return null;
    const expr = m.sort((a, b) => b.length - a.length)[0].trim();
    if (!/\d\s*[-+*/^%]\s*[\d(]/.test(expr) || !/^[-+*/().\d\s^%]+$/.test(expr)) return null;
    let v; try { v = Function('"use strict";return (' + expr.replace(/\^/g, '**') + ')')(); } catch { return null; }
    if (typeof v !== 'number' || !isFinite(v)) return null;
    const out = Math.round(v * 1e6) / 1e6;
    return `Hasilnya:\n\n$$${expr.replace(/\*/g, '\\times ').replace(/\//g, '\\div ')} = ${out.toLocaleString('id-ID')}$$\n\nUrutan pengerjaan: kurung → pangkat → kali/bagi → tambah/kurang. 🧮`;
  }
  const isCreator = (t) => /\b(pembuat|pencipta|pengembang|developer|creator|founder|maker)(mu|nya)?\b/.test(t)
    || (/(buat|bikin|cipta|kembang|made|create|built|develop)/.test(t) && /\b(siapa|who)\b/.test(t) && /\b(kamu|kau|anda|howhy|you|mu)\b|\wmu\b/.test(t));
  function answer(q) {
    const t = q.toLowerCase();
    if (isCreator(t)) return A.pembuat;
    const c = calc(q); if (c) return c;
    if (/internet/.test(t)) return A.internet;
    if (/langit|biru|rayleigh/.test(t)) return A.langit;
    if (/email|surel|deadline/.test(t)) return A.email;
    if (/promise|async|await|pending|error|kode|code/.test(t)) return A.promise;
    if (/howhy|siapa kamu|kamu siapa|apa itu/.test(t)) return A.howhy;
    if (/^(halo|hai|hi|hello|hey|pagi|siang|sore|malam|assalam|p\b)/.test(t.trim())) return A.salam;
    return A.fallback(q.trim());
  }
  const voice = (q) => {
    const t = q.toLowerCase(); const c = calc(q);
    if (isCreator(t)) return { reply: 'Aku dibuat oleh Rafli Musthofa, mahasiswa Teknik Informatika. Link portofolionya ada di layar ya.', detail: A.pembuat };
    if (c) return { reply: 'Hasilnya sudah aku tampilkan di layar ya.', detail: c };
    if (/langit|biru/.test(t)) return { reply: 'Langit biru karena cahaya biru paling banyak dihamburkan oleh molekul udara. Ini disebut hamburan Rayleigh.', detail: A.langit };
    if (/internet/.test(t)) return { reply: 'Internet bekerja seperti kantor pos raksasa: data dipecah jadi paket kecil, diberi alamat, lalu dikirim lewat banyak router sampai tujuan.', detail: A.internet };
    if (/^(halo|hai|hi|hello|hey|pagi|siang|sore|malam|assalam)/.test(t.trim())) return { reply: 'Halo! Aku HoWhy. Ini versi demo, jadi jawabanku masih simulasi. Coba tanya kenapa langit berwarna biru.' };
    return { reply: 'Ini versi demo, jadi aku belum terhubung ke otak AI sungguhan. Coba tanya kenapa langit berwarna biru, atau bagaimana cara kerja internet.' };
  };

  // ------------------------------------------------------------ helper respons
  const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json' } });
  const err = (status, code, message) => json({ error: { code, message } }, status);
  const unauth = () => err(401, 'unauthorized', 'Silakan login terlebih dahulu');
  const demoMsg = (m) => json({ message: m || 'Mode demo: perubahan tidak benar-benar disimpan.' });
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const convOut = (c) => ({ id: c.id, title: c.title, mode: c.mode || 'chat', shareUrl: null, projectId: null, modelId: c.modelId ?? 1, isArchived: !!c.isArchived, isPinned: !!c.isPinned, settings: {}, lastMessageAt: c.lastMessageAt || null, createdAt: c.createdAt });
  const MODELS = { models: [
    { id: 1, key: 'gemini-flash-lite', name: 'Gemini Flash Lite', provider: 'gemini', providerName: 'Google Gemini', capabilities: { text: true, vision: true, streaming: true }, minTier: 0, locked: false, configured: true, isDefault: true },
    { id: 3, key: 'claude-haiku', name: 'Claude Haiku', provider: 'anthropic', providerName: 'Anthropic', capabilities: { text: true, vision: true, streaming: true }, minTier: 0, locked: false, configured: true, isDefault: false },
    { id: 5, key: 'claude-sonnet', name: 'Claude Sonnet', provider: 'anthropic', providerName: 'Anthropic', capabilities: { text: true, vision: true, streaming: true }, minTier: 1, locked: true, configured: true, isDefault: false },
  ], plan: 'FREE' };

  function sse(convId, userText, replaceFrom) {
    const enc = new TextEncoder(); const all = st.msgs; const list = all[convId] || [];
    if (replaceFrom != null) list.splice(replaceFrom);
    if (userText != null) list.push({ id: Date.now(), role: 'user', content: userText, status: 'complete', attachments: [], meta: {}, modelId: 1, tokensIn: 0, tokensOut: 0, createdAt: now() });
    const q = [...list].reverse().find((m) => m.role === 'user')?.content || '';
    all[convId] = list; st.msgs = all;
    const text = answer(q);
    let stopped = false; HW._stop = () => { stopped = true; };
    const body = new ReadableStream({
      async start(ctl) {
        const send = (ev, d) => ctl.enqueue(enc.encode(`event: ${ev}\ndata: ${JSON.stringify(d)}\n\n`));
        send('start', { conversationId: convId, model: { id: 1, name: 'Gemini Flash Lite' }, brain: { level: 'fast' } });
        send('status', { text: 'Berpikir…' }); await wait(650);
        let out = ''; const parts = text.match(/[^\s]+\s*/g) || [text];
        for (let i = 0; i < parts.length && !stopped; i += 2) { const chunk = parts.slice(i, i + 2).join(''); out += chunk; send('delta', { text: chunk }); await wait(28); }
        const l2 = st.msgs; const L = l2[convId] || [];
        L.push({ id: Date.now() + 1, role: 'assistant', content: out, status: stopped ? 'stopped' : 'complete', attachments: [], meta: { demo: true }, modelId: 1, tokensIn: 0, tokensOut: 0, createdAt: now() });
        l2[convId] = L; st.msgs = l2;
        const cs = st.convs; const c = cs.find((x) => x.id === convId);
        if (c) { if (!c.title || c.title === 'Percakapan baru') c.title = q.slice(0, 48) + (q.length > 48 ? '…' : ''); c.lastMessageAt = now(); st.convs = cs; }
        send(stopped ? 'stopped' : 'done', { messageId: Date.now(), tokensIn: 0, tokensOut: 0, meta: {} });
        ctl.close();
      },
    });
    return new Response(body, { status: 200, headers: { 'content-type': 'text/event-stream' } });
  }

  // ------------------------------------------------------------ HoWhy Scholar (katalog dari demo-scholar.js)
  function scholarGet(key, query) {
    if (/\/tools$/.test(key) && FX[key]) {
      const cat = query.get('category'); const q = (query.get('q') || '').toLowerCase();
      let tools = FX[key].tools;
      if (cat) tools = tools.filter((t) => t.category === cat);
      if (q) tools = tools.filter((t) => (t.name + ' ' + t.description).toLowerCase().includes(q));
      if (query.get('favorites') === '1') tools = [];
      return json({ tools });
    }
    if (FX[key]) return json(FX[key]);
    const dasar = key.split('/').slice(0, 2).join('/');
    if (FX[dasar] && key.split('/').length === 2) return json(FX[dasar]);
    return err(404, 'demo', 'Tidak tersedia di versi demo.');
  }

  // ------------------------------------------------------------ router API palsu
  async function handle(method, path, query, body) {
    const u = st.user;
    // hologram (endpoint lama)
    if (path === '/api/health') return json({ ok: true, tts: false, stt: false, user: u ? { name: u.name, locale: 'id-ID', mustVerify: false } : null });
    if (path === '/api/chat') {
      const m = (body && body.messages) || []; const last = (m[m.length - 1] || {}).content || '';
      await wait(700); return json({ ...voice(last), meta: { agent: 'demo' } });
    }
    if (path === '/api/tts' || path === '/api/stt') return err(503, 'demo', 'Suara premium tidak tersedia di demo.');
    if (!path.startsWith('/api/v1/')) return err(404, 'not_found', 'Tidak ditemukan');
    const p = path.slice(7);

    if (p === '/auth/csrf') return json({ csrfToken: 'demo' });
    if (p === '/auth/me' || p === '/auth/session') return u ? json({ user: u }) : unauth();
    if (p === '/auth/login' && method === 'POST') {
      const user = st.user || { ...BASE_USER, onboardingCompleted: true };
      if (body && body.email) user.email = String(body.email).slice(0, 80);
      st.user = user; await wait(300); return json({ user });
    }
    if (p === '/auth/register' && method === 'POST') {
      st.user = { ...BASE_USER, name: (body && body.name) || BASE_USER.name, email: (body && body.email) || BASE_USER.email, onboardingCompleted: false };
      await wait(300); return json({ message: 'Registrasi berhasil (demo).' });
    }
    if (p === '/auth/logout' || p === '/auth/logout-all') { st.user = null; return json({ message: 'Berhasil keluar' }); }
    if (p.startsWith('/auth/')) return demoMsg('Mode demo: email tidak benar-benar dikirim.');
    if (p === '/public/contact') return demoMsg('Pesan terkirim (demo — tidak benar-benar dikirim).');
    if (p === '/public/settings' || p === '/public/faqs' || p === '/public/plans' || p === '/public/announcements') return json(FX[p.slice(1)]);
    if (p.startsWith('/public/pages/')) { const f = FX['public/pages/' + p.split('/').pop()]; return f ? json(f) : err(404, 'not_found', 'Halaman tidak ditemukan'); }
    if (method === 'GET' && p.startsWith('/public/scholar/')) return scholarGet(p.slice(1), query);
    if (p.startsWith('/public/')) return err(404, 'not_found', 'Tidak tersedia di demo');

    if (!u) return unauth();
    if (p === '/account/onboarding/complete') { st.user = { ...u, onboardingCompleted: true }; return json({ message: 'Onboarding selesai' }); }
    if (p === '/account/profile' && method === 'GET') { const f = JSON.parse(JSON.stringify(FX['account/profile'])); f.profile.name = u.name; f.profile.email = u.email; return json(f); }
    if (p === '/account/profile' && method === 'PATCH') { st.user = { ...u, name: (body && body.name) || u.name }; return demoMsg('Profil diperbarui (demo).'); }

    // chat
    if (p === '/chat/models') return json(MODELS);
    if (p === '/chat/conversations' && method === 'GET') {
      let cs = st.convs.filter((c) => !!c.isArchived === (query.get('archived') === '1'));
      const s = (query.get('q') || '').toLowerCase(); if (s) cs = cs.filter((c) => (c.title || '').toLowerCase().includes(s));
      cs.sort((a, b) => (b.isPinned - a.isPinned) || String(b.lastMessageAt || b.createdAt).localeCompare(String(a.lastMessageAt || a.createdAt)));
      return json({ conversations: cs.map(convOut), total: cs.length, page: 1, limit: 20 });
    }
    if (p === '/chat/conversations' && method === 'POST') {
      const c = { id: uid(), title: (body && body.title) || 'Percakapan baru', mode: (body && body.mode) || 'chat', createdAt: now(), lastMessageAt: null, modelId: 1 };
      st.convs = [c, ...st.convs]; return json({ conversation: convOut(c) }, 201);
    }
    let m = p.match(/^\/chat\/conversations\/([^/]+)(\/[a-z]+)?$/);
    if (m) {
      const id = m[1], sub = m[2] || ''; const cs = st.convs; const c = cs.find((x) => x.id === id);
      if (!c) return err(404, 'not_found', 'Percakapan tidak ditemukan');
      if (!sub && method === 'GET') return json({ conversation: convOut(c), messages: st.msgs[id] || [] });
      if (!sub && method === 'PATCH') { Object.assign(c, { title: body?.title ?? c.title, isPinned: body?.isPinned ?? c.isPinned, isArchived: body?.isArchived ?? c.isArchived }); st.convs = cs; return json({ conversation: convOut(c) }); }
      if (!sub && method === 'DELETE') { st.convs = cs.filter((x) => x.id !== id); const all = st.msgs; delete all[id]; st.msgs = all; return json({ message: 'Dihapus' }); }
      if (sub === '/messages' && method === 'POST') {
        let cut = null; if (body?.editMessageId != null) { const i = (st.msgs[id] || []).findIndex((x) => x.id === body.editMessageId); if (i >= 0) cut = i; }
        return sse(id, String(body?.content || '').slice(0, 4000), cut);
      }
      if (sub === '/regenerate' && method === 'POST') { const L = st.msgs[id] || []; const cut = L.length && L[L.length - 1].role === 'assistant' ? L.length - 1 : null; return sse(id, null, cut); }
      if (sub === '/stop') { HW._stop && HW._stop(); return json({ message: 'Dihentikan' }); }
      if (sub === '/share') return err(403, 'demo', 'Berbagi percakapan tidak tersedia di demo.');
    }
    m = p.match(/^\/chat\/conversations\/([^/]+)\/messages\/(\d+)\/(edit|regenerate)$/);
    if (m) return sse(m[1], String(body?.content || ''), null);

    // verifikasi dua langkah: status saja; pemasangan butuh server
    if (p === '/account/2fa' && method === 'GET') return json({ enabled: false, required: false, recoveryCodesLeft: 0 });
    if (p.startsWith('/account/2fa/')) return err(403, 'demo', 'Verifikasi dua langkah tidak tersedia di versi demo.');

    // HoWhy Scholar: katalog asli (85 alat) bisa dijelajahi; menjalankan AI & menyimpan butuh server
    if (p.startsWith('/scholar/')) {
      if (method === 'GET') return scholarGet(p.slice(1), query);
      return err(403, 'demo', 'HoWhy Scholar butuh server — di demo hanya katalog alatnya yang bisa dijelajahi. Coba HoWhy Chat untuk jawaban simulasi.');
    }

    // data akun lainnya: rekaman asli dari server HoWhy (akun baru, paket Free)
    if (method === 'GET') {
      const key = (p.slice(1) + (query.toString() ? '?' + query.toString() : ''));
      const hit = FX[key] || FX[p.slice(1)] || FX[Object.keys(FX).find((k) => k.split('?')[0] === p.slice(1))];
      if (hit) return json(hit);
      return err(404, 'demo', 'Fitur ini tidak tersedia di versi demo.');
    }
    if (p.startsWith('/workspace/files') || p.startsWith('/billing/checkout') || p.startsWith('/billing/trial')) return err(403, 'demo', 'Fitur ini tidak tersedia di versi demo.');
    return demoMsg();
  }

  const realFetch = window.fetch.bind(window);
  window.fetch = async function (input, init = {}) {
    const url = new URL(typeof input === 'string' ? input : input.url, location.href);
    if (url.origin !== location.origin || !url.pathname.startsWith('/api/')) return realFetch(input, init);
    const method = (init.method || 'GET').toUpperCase();
    let body = null; if (typeof init.body === 'string') { try { body = JSON.parse(init.body); } catch { body = null; } }
    try { return await handle(method, url.pathname, url.searchParams, body); }
    catch (e) { console.warn('[demo]', e); return err(500, 'demo', 'Terjadi kesalahan di mode demo.'); }
  };

  // ------------------------------------------------------------ label DEMO
  function demoToast(t) {
    const el = document.createElement('div'); el.className = 'hw-demo-toast'; el.textContent = t; document.body.append(el);
    setTimeout(() => el.remove(), 3200);
  }
  HW.toast = demoToast;
  const css = document.createElement('style');
  css.textContent = `.hw-demo-badge{position:fixed;z-index:99999;left:50%;transform:translateX(-50%);top:4px;opacity:.85;font:600 8.5px/1 ui-monospace,monospace;letter-spacing:.12em;color:#ffd37a;background:rgba(20,16,4,.82);border:1px solid rgba(255,211,122,.35);padding:4px 8px;border-radius:999px;white-space:nowrap;pointer-events:none;backdrop-filter:blur(6px)}
.hw-demo-toast{position:fixed;z-index:99999;left:50%;top:16px;transform:translateX(-50%);max-width:90vw;font:500 13px/1.4 system-ui,sans-serif;color:#fff;background:#1d1d24;border:1px solid #333;padding:10px 14px;border-radius:10px;box-shadow:0 8px 30px rgba(0,0,0,.4)}`;
  document.head.append(css);
  // tanpa label melayang; saat dibuka layar penuh cukup pemberitahuan singkat sekali
  if (!EMBED) addEventListener('load', () => { try { if (SS.getItem('hw_noted')) return; SS.setItem('hw_noted', '1'); } catch { /* abaikan */ } setTimeout(() => demoToast('Mode demo — jawaban AI di sini disimulasikan.'), 900); });
}());
