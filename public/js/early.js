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
    if (s === 'firm' || s === 'school') w = s;
  } catch (e) { /* storage blocked: fine */ }
  d.setAttribute('data-who', w);
})();
