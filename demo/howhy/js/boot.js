// Tampilkan loader HoWhy selagi aplikasi dimuat (file terpisah karena CSP melarang skrip inline)
window.__boot = window.HoWhyLoader ? window.HoWhyLoader.create(/^\/app(\/chat|$)/.test(HW.path()) ? 'chat' : 'boot').mount() : null;
