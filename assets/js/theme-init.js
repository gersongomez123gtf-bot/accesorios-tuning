/* Aplica el tema guardado antes del primer pintado para evitar destellos. */
(function () {
  'use strict';
  var KEY = 'accesorios-tuning-theme';
  var theme = null;
  try {
    var stored = window.localStorage.getItem(KEY);
    if (stored === 'light' || stored === 'dark') {
      theme = stored;
    }
  } catch (error) {
    theme = null;
  }
  if (!theme) {
    theme = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  document.documentElement.setAttribute('data-theme', theme);
})();
