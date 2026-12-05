window.DEMO_CONF={"prefix":"/demo/simsurat","pages":{"g":["/login"],"a":["/","/surat-keluar","/surat-keluar/1","/surat-keluar/1/edit","/surat-keluar/2","/surat-keluar/2/edit","/surat-keluar/3","/surat-keluar/3/edit","/surat-keluar/create","/surat-keluar?category_id=1","/surat-keluar?category_id=2","/surat-keluar?category_id=3","/surat-masuk","/surat-masuk/1","/surat-masuk/1/edit","/surat-masuk/2","/surat-masuk/2/edit","/surat-masuk/3","/surat-masuk/3/edit","/surat-masuk/4","/surat-masuk/4/edit","/surat-masuk/5","/surat-masuk/5/edit","/surat-masuk/6","/surat-masuk/6/edit","/surat-masuk/7","/surat-masuk/7/edit","/surat-masuk/create","/surat-masuk?category_id=1","/surat-masuk?category_id=2","/surat-masuk?category_id=3","/surat-masuk?page=2"],"u":["/","/surat-keluar","/surat-keluar/1","/surat-keluar/2","/surat-keluar/3","/surat-keluar?category_id=1","/surat-keluar?category_id=2","/surat-keluar?category_id=3","/surat-masuk","/surat-masuk/1","/surat-masuk/2","/surat-masuk/3","/surat-masuk/4","/surat-masuk/5","/surat-masuk/6","/surat-masuk/7","/surat-masuk?category_id=1","/surat-masuk?category_id=2","/surat-masuk?category_id=3","/surat-masuk?page=2"]},"login":{"path":"^/login$","field":"email","routes":[{"match":"pembaca","tree":"u","to":"/"},{"tree":"a","to":"/"}],"prefill":{"fields":{"email":"admin@simsurat.test","password":"password"},"msg":"Akun demo petugas sudah terisi. Pakai pembaca@simsurat.test untuk peran pembaca."}},"posts":[{"path":"^/logout$","tree":"g","to":"/login","msg":""},{"path":"^/surat-masuk$","to":"/surat-masuk","msg":"Surat tersimpan (versi demo, tidak disimpan)."},{"path":"^/surat-keluar$","to":"/surat-keluar","msg":"Surat tersimpan (versi demo, tidak disimpan)."}]};
/* Demo statis: navigasi antarhalaman rekaman, form disimulasikan. DEMO_CONF disisipkan oleh crawl.py */
(function () {
  var C = window.DEMO_CONF, P = C.prefix, TREES = C.pages;
  var here = location.pathname.slice(P.length + 1).split('/');
  var TREE = here[0] && TREES[here[0]] ? here[0] : Object.keys(TREES)[0];
  var sets = {};
  Object.keys(TREES).forEach(function (t) { sets[t] = new Set(TREES[t]); });

  function normQuery(pairs) {
    var it = pairs.filter(function (p) { return p[1] !== '' && !(p[0] === 'page' && p[1] === '1') && p[0] !== '_token'; });
    it.sort(function (a, b) { return a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : (a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : 0); });
    var u = new URLSearchParams(); it.forEach(function (p) { u.append(p[0], p[1]); });
    return u.toString();
  }
  function qkey(q) {
    return encodeURIComponent(q).replace(/[!'()*]/g, function (c) { return '%' + c.charCodeAt(0).toString(16).toUpperCase(); }).replace(/%/g, '~');
  }
  function lpath(p) { p = p.replace(/\/+/g, '/'); if (p.length > 1 && p.slice(-1) === '/') p = p.slice(0, -1); return p || '/'; }
  function urlOf(tree, path, q, frag) {
    var p = lpath(path).replace(/^\//, '');
    return P + '/' + tree + '/' + (p ? p + '/' : '') + (q ? 'q/' + qkey(q) + '/' : '') + (frag || '');
  }
  function has(tree, path, q) { return sets[tree] && sets[tree].has(lpath(path) + (q ? '?' + q : '')); }
  // URL demo -> {tree, path, q}
  function parse(href) {
    var u = new URL(href, location.href);
    if (u.origin !== location.origin || u.pathname.indexOf(P + '/') !== 0) return null;
    var rest = u.pathname.slice(P.length + 1).split('/').filter(Boolean);
    var tree = rest.shift();
    if (!sets[tree]) return null;
    var q = '', i = rest.indexOf('q');
    if (i >= 0 && i === rest.length - 2) { q = decodeURIComponent(rest[i + 1].replace(/~/g, '%')); rest = rest.slice(0, i); }
    return { tree: tree, path: '/' + rest.join('/'), q: q, hash: u.hash };
  }

  var css = '.demo-toast{position:fixed;left:50%;bottom:22px;transform:translate(-50%,20px);z-index:2147483647;max-width:min(92vw,440px);' +
    'background:#16161d;color:#fff;font:500 14px/1.45 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;padding:12px 16px;border-radius:12px;' +
    'box-shadow:0 10px 30px rgba(0,0,0,.35);opacity:0;transition:opacity .25s,transform .25s;pointer-events:none;text-align:center}' +
    '.demo-toast.on{opacity:1;transform:translate(-50%,0)}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  var tEl, tT;
  function toast(msg) {
    if (!tEl) { tEl = document.createElement('div'); tEl.className = 'demo-toast'; document.body.appendChild(tEl); }
    tEl.textContent = msg; tEl.classList.add('on'); clearTimeout(tT);
    tT = setTimeout(function () { tEl.classList.remove('on'); }, 3200);
  }
  var pending = sessionStorage.getItem('demoToast');
  if (pending) { sessionStorage.removeItem('demoToast'); addEventListener('DOMContentLoaded', function () { setTimeout(function () { toast(pending); }, 300); }); }
  function go(tree, path, q, msg) {
    if (msg) sessionStorage.setItem('demoToast', msg);
    location.href = urlOf(tree, path, q);
  }
  var MISSING = C.missing || 'Halaman ini tidak ikut di versi demo.';
  var SAVED = C.saved || 'Ini versi demo, jadi data tidak benar-benar disimpan.';

  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a || e.defaultPrevented || a.target === '_blank' || e.ctrlKey || e.metaKey) return;
    var t = parse(a.href); if (!t) return;
    if (t.path === parse(location.href).path && t.q === parse(location.href).q && t.tree === TREE && t.hash) return;
    if (!has(t.tree, t.path, t.q)) {
      e.preventDefault();
      // filter/pagination yang tidak terekam -> halaman tanpa query
      if (t.q && has(t.tree, t.path, '')) { go(t.tree, t.path, '', 'Kombinasi filter ini tidak ikut di versi demo, jadi ditampilkan semuanya.'); return; }
      toast(MISSING);
    }
  }, true);

  function rule(list, path) {
    for (var i = 0; list && i < list.length; i++) if (new RegExp(list[i].path).test(path)) return list[i];
    return null;
  }
  document.addEventListener('submit', function (e) {
    var f = e.target; if (!f || f.dataset.demoPass) return;
    var t = parse(f.getAttribute('action') ? f.action : location.href) || parse(location.href);
    var fd = new FormData(f);
    var m = (fd.get('_method') || f.getAttribute('method') || 'GET').toUpperCase();
    e.preventDefault(); e.stopImmediatePropagation();
    if (m === 'GET') {
      var pairs = []; fd.forEach(function (v, k) { if (typeof v === 'string') pairs.push([k, v]); });
      var q = normQuery(pairs);
      if (has(TREE, t.path, q)) return go(TREE, t.path, q);
      // cari rekaman terdekat: semua parameternya cocok dengan pilihan pengunjung, paling banyak yang cocok
      var want = new URLSearchParams(q), best = null, bestN = -1;
      (TREES[TREE] || []).forEach(function (k) {
        var i = k.indexOf('?'); var p = i < 0 ? k : k.slice(0, i);
        if (p !== lpath(t.path)) return;
        var got = new URLSearchParams(i < 0 ? '' : k.slice(i + 1)), ok = true, n = 0;
        got.forEach(function (v, kk) { if (want.get(kk) !== v) ok = false; else n++; });
        if (ok && n > bestN) { best = i < 0 ? '' : k.slice(i + 1); bestN = n; }
      });
      if (best !== null && bestN > 0) return go(TREE, t.path, best, 'Di versi demo, sebagian filter ini belum ikut diterapkan.');
      var r0 = rule(C.search, t.path);
      if (r0 && has(TREE, r0.to, '')) return go(TREE, r0.to, '', r0.msg);
      if (has(TREE, t.path, '')) return go(TREE, t.path, '', 'Kombinasi filter ini tidak ikut di versi demo, jadi ditampilkan semuanya.');
      return toast(MISSING);
    }
    var L = C.login;
    if (L && new RegExp(L.path).test(t.path)) {
      var who = String(fd.get(L.field || 'email') || '').toLowerCase();
      var r = L.routes.find(function (x) { return !x.match || who.indexOf(x.match) >= 0; });
      localStorage.setItem('demoUser', r.tree);
      return go(r.tree, r.to, '', r.msg || null);
    }
    var R = rule(C.posts, t.path);
    if (R) {
      var tree = R.tree || TREE;
      if (R.to && has(tree, R.to, '')) return go(tree, R.to, '', R.msg === undefined ? SAVED : R.msg);
      return toast(R.msg || SAVED);
    }
    toast(SAVED);
  }, true);

  // isi otomatis akun demo di halaman login
  if (C.login && C.login.prefill && new RegExp(C.login.path).test(parse(location.href).path)) {
    addEventListener('DOMContentLoaded', function () {
      var pf = C.login.prefill;
      Object.keys(pf.fields).forEach(function (n) { var i = document.querySelector('[name="' + n + '"]'); if (i && !i.value) i.value = pf.fields[n]; });
      if (pf.msg) setTimeout(function () { toast(pf.msg); }, 400);
    });
  }
  window.DEMO_API = { toast: toast, go: go, has: has, tree: TREE };
})();
