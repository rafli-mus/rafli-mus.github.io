// Loader HoWhy sederhana: hanya logo (dipakai saat situs dibuka, masuk HoWhy Chat, dan HoWhy Hologram).
(function (g) {
  const LOGO = '<svg class="ld-logo" viewBox="40 70 432 372" aria-hidden="true"><path d="M70 102H118L282 352H235Z M216 139H264L368 297L323 302Z M267 214H313L233 288L216 262Z M398 128H441L321 409H278Z"/></svg>';
  const LABEL = { boot: 'Memuat HoWhy', chat: 'Membuka HoWhy Chat', holo: 'Membuka HoWhy Hologram' };
  function create(kind) {
    const el = document.createElement('div'); el.className = `ld ld-${kind}`;
    el.setAttribute('role', 'status'); el.setAttribute('aria-label', LABEL[kind] || LABEL.boot);
    el.innerHTML = `<div class="ld-wrap"><span class="ld-spin"></span>${LOGO}</div>`;
    const api = {
      el,
      mount(parent = document.body) { parent.append(el); requestAnimationFrame(() => el.classList.add('on')); return api; },
      done(cb) { el.classList.add('out'); setTimeout(() => { el.remove(); cb?.(); }, 380); },
      kill() { el.remove(); },
    };
    return api;
  }
  g.HoWhyLoader = { create };
}(window));
