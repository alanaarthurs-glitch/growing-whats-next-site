// Home page carousel: flicks through the work every 5 seconds.
// Stops on hover, keyboard focus or the Pause button; never plays by itself
// when the visitor's device asks for reduced motion (WCAG 2.2.2).
(function () {
  document.documentElement.classList.add("js");
  function start() {
    var root = document.querySelector("[data-carousel]");
    if (!root) return;
    var slides = Array.prototype.slice.call(root.querySelectorAll(".slide"));
    var count = root.querySelector("[data-car-count]");
    var pauseBtn = root.querySelector("[data-car-pause]");
    var i = 0, timer = null, held = false;
    var userPaused = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    slides.forEach(function (s) { s.hidden = false; });
    function show(n) {
      slides[i].classList.remove("is-on");
      slides[i].setAttribute("aria-hidden", "true");
      i = (n + slides.length) % slides.length;
      slides[i].classList.add("is-on");
      slides[i].removeAttribute("aria-hidden");
      count.textContent = (i + 1) + " of " + slides.length;
    }
    slides.forEach(function (s, k) { if (k !== 0) s.setAttribute("aria-hidden", "true"); });
    function tick() { show(i + 1); }
    function sync() {
      clearInterval(timer); timer = null;
      if (!userPaused && !held) timer = setInterval(tick, 5000);
      pauseBtn.textContent = userPaused ? "Play" : "Pause";
      pauseBtn.setAttribute("aria-pressed", userPaused ? "true" : "false");
      count.setAttribute("aria-live", userPaused ? "polite" : "off");
    }
    pauseBtn.addEventListener("click", function () { userPaused = !userPaused; sync(); });
    root.querySelector("[data-car-next]").addEventListener("click", function () { userPaused = true; show(i + 1); sync(); });
    root.querySelector("[data-car-prev]").addEventListener("click", function () { userPaused = true; show(i - 1); sync(); });
    root.addEventListener("mouseenter", function () { held = true; sync(); });
    root.addEventListener("mouseleave", function () { held = false; sync(); });
    root.addEventListener("focusin", function () { held = true; sync(); });
    root.addEventListener("focusout", function (e) { if (!root.contains(e.relatedTarget)) { held = false; sync(); } });
    document.addEventListener("visibilitychange", function () { held = document.hidden; sync(); });
    sync();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
