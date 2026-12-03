(function () {
  try {
    var t = localStorage.getItem('howhy_theme');
    if (t !== 'light' && t !== 'dark') t = 'dark'; // the hologram identity is dark-first; users can switch and the choice is remembered
    document.documentElement.setAttribute('data-theme', t);
  } catch (e) { document.documentElement.setAttribute('data-theme', 'dark'); }
})();
