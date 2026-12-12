/* Runs before the page paints, so there is no flash: marks that scripts work,
   applies a saved light or dark choice, and the saved "I run..." choice. */
(function () {
  var d = document.documentElement;
  d.classList.add('js');
  try {
    var t = window.localStorage.getItem('gwn-theme');
    if (t === 'dark' || t === 'light') d.setAttribute('data-theme', t);
  } catch (e) { /* storage blocked: fine */ }
  var w = 'business';
  try {
    var s = window.sessionStorage.getItem('gwn-who');
    if (s === 'firm' || s === 'school' || s === 'secondary') w = s;
  } catch (e) { /* storage blocked: fine */ }
  d.setAttribute('data-who', w);

  document.addEventListener('DOMContentLoaded', function () {
    /* Phone menu: one button opens and closes it. Without scripts the menu simply shows. */
    var btn = document.querySelector('.nav-toggle'), nav = document.getElementById('site-menu');
    if (btn && nav) {
      var word = btn.querySelector('.nav-word');
      btn.hidden = false;
      var set = function (open) {
        btn.setAttribute('aria-expanded', open ? 'true' : 'false');
        nav.classList.toggle('is-open', open);
        if (word) word.textContent = open ? 'Close' : 'Menu';
      };
      btn.addEventListener('click', function () { set(btn.getAttribute('aria-expanded') !== 'true'); });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && btn.getAttribute('aria-expanded') === 'true') { set(false); btn.focus(); } });
    }
    /* Light or dark on pages that have no script of their own (home and box pages handle it themselves). */
    if (document.querySelector('script[src*="/js/home.js"], script[src*="/js/box.js"]')) return;
    var mq = window.matchMedia('(prefers-color-scheme: dark)');
    var isDark = function () { var t = d.getAttribute('data-theme'); return t ? t === 'dark' : mq.matches; };
    var btns = document.querySelectorAll('[data-theme-toggle]');
    var sync = function () { for (var i = 0; i < btns.length; i++) btns[i].setAttribute('aria-pressed', isDark() ? 'true' : 'false'); };
    for (var i = 0; i < btns.length; i++) btns[i].addEventListener('click', function () {
      var next = isDark() ? 'light' : 'dark';
      d.setAttribute('data-theme', next);
      try { window.localStorage.setItem('gwn-theme', next); } catch (e) { /* fine */ }
      sync();
    });
    sync();
  });
})();
