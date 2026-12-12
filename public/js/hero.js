// Home page hero: the showcase deck's collage. Every 4 seconds the next
// screen lifts to the front and its label changes. Stops on hover, keyboard
// focus, a hidden tab or the Pause button; never plays by itself when the
// visitor's device asks for reduced motion (WCAG 2.2.2).
(function () {
  document.documentElement.classList.add("js");
  function start() {
    var root = document.querySelector("[data-carousel]");
    if (!root) return;
    var items = Array.prototype.slice.call(root.querySelectorAll("[data-slide]"));
    var count = root.querySelector("[data-car-count]");
    var cap = root.querySelector("[data-car-cap]");
    var pauseBtn = root.querySelector("[data-car-pause]");
    var i = 0, timer = null, held = false;
    var userPaused = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    function show(n) {
      items[i].classList.remove("is-on");
      i = (n + items.length) % items.length;
      items[i].classList.add("is-on");
      count.textContent = (i + 1) + " of " + items.length;
      if (cap) cap.textContent = items[i].getAttribute("data-cap");
    }
    function sync() {
      clearInterval(timer); timer = null;
      if (!userPaused && !held) timer = setInterval(function () { show(i + 1); }, 4000);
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
