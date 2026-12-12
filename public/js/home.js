/* Growing What's Next: the home page script.
   Plain JavaScript, no libraries, nothing sent anywhere (the site's security
   policy blocks it: connect-src 'none'). Every tool is an extra: with
   JavaScript off, every word is still on the page.
   Browser storage: sessionStorage only (cleared when the tab closes) for the
   "I run..." choice and the three-question answers; localStorage for the light
   or dark choice only. */
(function () {
  'use strict';

  var doc = document, root = doc.documentElement, body = doc.body;
  var NS = 'http://www.w3.org/2000/svg';
  var mqReduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var mqFine = window.matchMedia('(hover: hover) and (pointer: fine)');
  var mqPhone = window.matchMedia('(max-width: 720px)');
  var mqStack = window.matchMedia('(max-width: 960px)');
  var reduced = mqReduce.matches;
  if (mqReduce.addEventListener) mqReduce.addEventListener('change', function (e) { reduced = e.matches; });
  root.classList.add('js', 'ready');

  /* ---------- helpers ---------- */
  function $(s, c) { return (c || doc).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || doc).querySelectorAll(s)); }
  function clamp(n, a, b) { return Math.min(b, Math.max(a, n)); }
  function ease(t) { return t * t * (3 - 2 * t); }
  function el(tag, cls, text) { var e = doc.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function svgEl(tag, attrs) { var e = doc.createElementNS(NS, tag); for (var k in attrs) if (Object.prototype.hasOwnProperty.call(attrs, k)) e.setAttribute(k, attrs[k]); return e; }
  function ssGet(k) { try { return window.sessionStorage.getItem(k); } catch (e) { return null; } }
  function ssSet(k, v) { try { window.sessionStorage.setItem(k, v); } catch (e) { /* storage blocked: fine */ } }
  function lsGet(k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { window.localStorage.setItem(k, v); } catch (e) { /* storage blocked: fine */ } }
  function safe(fn) { try { fn(); } catch (e) { if (window.console) console.error(e); } }

  /* one scroll listener, one frame */
  var scrollFns = [], ticking = false;
  function runScroll() { ticking = false; for (var i = 0; i < scrollFns.length; i++) safe(scrollFns[i]); }
  function onScroll() { if (!ticking) { ticking = true; window.requestAnimationFrame(runScroll); } }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);

  var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (en) {
    en.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } });
  }, { threshold: 0.15, rootMargin: '0px 0px -6% 0px' }) : null;
  function reveal(n) { if (io && !reduced) io.observe(n); else n.classList.add('is-in'); }

  /* ---------- the words for each kind of visitor ---------- */
  var WHO = {
    business: {
      pile: [['Quote for a new enquiry', 'tonight'], ['Chase the invoice from last month', 'overdue'], ['Reply to three emails', 'tonight'], ['Ask a happy client for a review', 'this week'], ['Plan a post', 'this week'], ['Answer a question from the team', 'today']],
      now: "Up early, work all day, inbox and quotes at night, falling into bed thinking about what's been forgotten.",
      after: 'The day starts with a clear list, the helpers have drafted the admin, a quick check and it goes out, and the evening belongs to you.'
    },
    firm: {
      pile: [['Type up the RAMS for Monday', 'tonight'], ['Job report from site', 'tonight'], ['Whose ticket runs out this month?', 'check'], ['Variation to add to the invoice', 'overdue'], ['Kit inspection due', 'today'], ['Ring round for job updates', 'today']],
      now: 'Ringing round to find out how jobs are going, managers typing reports at night, invoices going out late.',
      after: "One look shows every job and every person, reports are done before managers leave site, and invoices go out when the job's signed off."
    },
    school: {
      pile: [['Plan Friday afternoon PSHE', 'Friday'], ['Find something the children will enjoy', 'this week'], ['Evidence for the governors', 'this term'], ['Money lesson for Year 4', 'next week'], ['Reading that isn\'t a chore', 'every day'], ['Something families can do at home', 'this term']],
      now: 'Friday afternoon PSHE with fidgety children watching the clock.',
      after: 'The aim: a ready Wobbleton Island session on feelings or money, so Friday afternoon is planned before Friday.'
    },
    secondary: {
      pile: [['Write 30 end-of-term reports', 'this week'], ['Reply to parent emails', 'tonight'], ['Newsletter for Friday', 'Friday'], ['Letter home about the trip', 'today'], ['Update the behaviour policy', 'this term'], ['Minutes from the department meeting', 'today']],
      now: 'Teaching all day, then reports, parent emails and policy updates at the kitchen table.',
      after: 'The helpers draft the letters, reports and newsletters, a member of staff checks them, and the evening goes back to the teacher.'
    }
  };
  var current = 'business';
  var whoListeners = [];

  /* ---------- day and night ---------- */
  function initTheme() {
    var btns = $$('[data-theme-toggle]');
    var saved = lsGet('gwn-theme');
    if (saved === 'dark' || saved === 'light') root.setAttribute('data-theme', saved);
    var mq = window.matchMedia('(prefers-color-scheme: dark)');
    function isDark() { var t = root.getAttribute('data-theme'); return t ? t === 'dark' : mq.matches; }
    function sync() {
      btns.forEach(function (b) {
        b.setAttribute('aria-pressed', isDark() ? 'true' : 'false');
      });
      $$('meta[name="theme-color"]').forEach(function (m) { m.setAttribute('content', isDark() ? '#141D18' : '#E3EAE1'); });
    }
    sync();
    btns.forEach(function (b) { b.addEventListener('click', function () {
      var next = isDark() ? 'light' : 'dark';
      root.setAttribute('data-theme', next); lsSet('gwn-theme', next); sync();
    }); });
    if (mq.addEventListener) mq.addEventListener('change', sync);
  }

  /* ---------- headline arrives word by word ---------- */
  function initRise() {
    $$('.rise').forEach(function (h) {
      var full = h.textContent.trim(), words = full.split(/\s+/), acc = (h.getAttribute('data-accent') || '').toLowerCase();
      h.textContent = '';
      h.appendChild(el('span', 'sr-only', full));
      var vis = el('span'); vis.setAttribute('aria-hidden', 'true'); h.appendChild(vis);
      words.forEach(function (w, i) {
        var s = el('span', 'w', w); s.style.setProperty('--i', i);
        if (acc && w.replace(/[^a-z]/gi, '').toLowerCase() === acc) s.classList.add('acc');
        vis.appendChild(s); if (i < words.length - 1) vis.appendChild(doc.createTextNode(' '));
      });
      if (reduced) h.classList.add('is-in'); else window.requestAnimationFrame(function () { window.requestAnimationFrame(function () { h.classList.add('is-in'); }); });
    });
  }

  /* ---------- "I run..." ---------- */
  function initChooser() {
    var chips = $$('.chooser .chip'), collage = null;
    function choose(who, save) {
      if (!WHO[who]) return;
      current = who;
      root.setAttribute('data-who', who);
      chips.forEach(function (c) { c.setAttribute('aria-pressed', String(c.getAttribute('data-who') === who)); });
      $$('[data-for]').forEach(function (d) { d.hidden = d.getAttribute('data-for') !== who; });
      var prob = $('#problem'); if (prob) prob.setAttribute('aria-labelledby', who === 'business' ? 'problem-h' : 'problem-h-' + who);
      if (collage) collage.setAttribute('data-focus', who);
      if (save) ssSet('gwn-who', who);
      whoListeners.forEach(function (fn) { safe(function () { fn(who); }); });
    }
    chips.forEach(function (c) { c.addEventListener('click', function () { choose(c.getAttribute('data-who'), true); }); });
    var saved = ssGet('gwn-who');
    choose(WHO[saved] ? saved : 'business', false);
  }

  /* ---------- the first screen ----------
     The colour bloom and the rose are CSS only, so they work without scripts
     and stay still for anyone whose device asks for less motion. */
  function initHero() { }

  /* ---------- the film, lower down (Alana's C3, 12 Dec 2026) ----------
     1. "grow." with the film playing inside the letters. Muted, plays only while
        on screen, one press from stopping, and still (the poster) when the
        visitor asks for less motion or has data saver on.
     2. The full film opens out as it scrolls into view and plays quietly once
        most of it is on screen. Only one of the two plays at a time. */
  var saveData = !!(navigator.connection && navigator.connection.saveData);
  var filmPlaying = false;
  var lettersSync = function () {};
  function initLetters() {
    var box = $('[data-letters]'), v = box ? $('video', box) : null, btn = $('[data-letters-toggle]');
    /* the Wobbleton map inside the letters loads only when it's nearly on screen */
    if (box && !v) {
      if (!('IntersectionObserver' in window)) { box.classList.add('is-near'); return; }
      var near = new IntersectionObserver(function (en) { if (en[0].isIntersecting) { box.classList.add('is-near'); near.disconnect(); } }, { rootMargin: '800px 0px' });
      near.observe(box); return;
    }
    if (!v) return;
    var label = btn ? $('[data-letters-label]', btn) : null;
    var userPaused = false, onScreen = false;
    v.muted = true;
    if (reduced || saveData) return; // the poster stays inside the letters: the still version
    function sync() {
      if (!btn) return;
      btn.setAttribute('data-paused', v.paused ? 'true' : 'false');
      if (label) label.textContent = v.paused ? 'Play the moving word' : 'Pause the moving word';
    }
    lettersSync = function () {
      var want = onScreen && !userPaused && !filmPlaying && !doc.hidden && !reduced;
      if (want && v.paused) {
        if (v.preload === 'none') v.preload = 'auto';
        var p = v.play(); if (p && p.catch) p.catch(function () { sync(); });
      } else if (!want && !v.paused) v.pause();
    };
    if (btn) {
      btn.hidden = false;
      btn.addEventListener('click', function () {
        userPaused = !v.paused;
        lettersSync();
        window.setTimeout(sync, 60);
      });
    }
    v.addEventListener('play', sync); v.addEventListener('pause', sync);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) { en.forEach(function (e) { onScreen = e.isIntersecting; lettersSync(); }); }, { threshold: 0.3 }).observe(box);
    }
    doc.addEventListener('visibilitychange', function () { lettersSync(); });
    if (mqReduce.addEventListener) mqReduce.addEventListener('change', function (e) { if (e.matches) { userPaused = true; v.pause(); } });
    sync();
  }

  function initFilm() {
    var v = $('[data-hero-film]'), stage = $('[data-stage]'), btn = $('[data-film-toggle]');
    if (!v || !stage) return;
    var label = btn ? $('[data-film-label]', btn) : null;
    var userPaused = false;
    v.muted = true; v.removeAttribute('controls');
    function sync() {
      filmPlaying = !v.paused;
      lettersSync();
      if (!btn) return;
      btn.setAttribute('data-paused', v.paused ? 'true' : 'false');
      if (label) label.textContent = v.paused ? 'Play the film' : 'Pause the film';
    }
    function play() { var p = v.play(); if (p && p.catch) p.catch(function () { sync(); }); }
    if (btn) {
      btn.hidden = false;
      btn.addEventListener('click', function () {
        if (v.paused) { userPaused = false; play(); } else { userPaused = true; v.pause(); }
      });
    }
    v.addEventListener('play', sync); v.addEventListener('pause', sync);
    if (reduced || saveData || window.matchMedia('(max-width: 720px)').matches) userPaused = true; // phones: wait for a tap, to save data
    sync();
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) {
        en.forEach(function (e) {
          if (e.intersectionRatio < 0.6) { if (!v.paused) v.pause(); }
          else if (!userPaused && v.paused) play();
        });
      }, { threshold: [0, 0.6, 1] }).observe(v);
    }
    doc.addEventListener('visibilitychange', function () { if (doc.hidden && !v.paused) v.pause(); });
    if (mqReduce.addEventListener) mqReduce.addEventListener('change', function (e) { if (e.matches) { userPaused = true; v.pause(); } });
    // it opens out as it scrolls into view
    if (reduced) return;
    var frame = $('.stage-frame', stage);
    scrollFns.push(function () {
      var r = frame.getBoundingClientRect(), vh = window.innerHeight;
      if (r.bottom < -vh || r.top > vh * 1.5) return;
      stage.style.setProperty('--open', ease(clamp((vh - r.top) / (vh * 0.75), 0, 1)).toFixed(3));
    });
  }

  /* ---------- stacking cards: each piece of work slides up over the last ---------- */
  function initStackCards() {
    var mq = window.matchMedia('(min-width: 961px) and (min-height: 700px)');
    var cards = $$('.build .case');
    if (!cards.length) return;
    scrollFns.push(function () {
      var live = cards.filter(function (c) { return c.offsetParent !== null; });
      live.forEach(function (c, i) {
        var next = live[i + 1];
        if (!mq.matches || reduced || !next) { c.style.setProperty('--sink', '0'); return; }
        var r = c.getBoundingClientRect(), n = next.getBoundingClientRect();
        var tall = r.height > window.innerHeight - 60; c.classList.toggle('tall', tall); if (tall) { c.style.setProperty('--sink', '0'); return; }
        if (r.top > window.innerHeight) { c.style.setProperty('--sink', '0'); return; }
        c.style.setProperty('--sink', clamp(1 - (n.top - r.top) / Math.max(r.height, 1), 0, 1).toFixed(3));
      });
    });
  }

  /* ---------- one word that turns ---------- */
  function initTurn() {
    var timer = 0;
    function start() {
      window.clearInterval(timer);
      var visible = $$('.turn').filter(function (t) { return t.offsetParent !== null; })[0];
      if (!visible || reduced) return;
      var words = visible.getAttribute('data-turn').split('|'), i = 0;
      visible.textContent = words[0];
      timer = window.setInterval(function () {
        var r = visible.getBoundingClientRect();
        if (doc.hidden || reduced || r.bottom < 0 || r.top > window.innerHeight) return;
        visible.classList.add('is-out');
        window.setTimeout(function () { i = (i + 1) % words.length; visible.textContent = words[i]; visible.classList.remove('is-out'); }, 350);
      }, 2600);
    }
    whoListeners.push(start);
    start();
  }

  /* ---------- the pile of jobs tidies as you scroll ---------- */
  function initStory() {
    var pile = $('[data-pile]'), track = $('.story-track');
    if (!pile || !track) return;
    var list = $('.pile-cards', pile);
    var SPREAD = [[-16, 2, -3.5], [22, -2, 3], [-8, 3, -2], [28, 1, 4], [-22, -2, -3], [12, 2, 2.5]];
    function build(who) {
      list.textContent = '';
      WHO[who].pile.forEach(function (it, i) {
        var li = el('li');
        var s = SPREAD[i % SPREAD.length];
        li.style.setProperty('--dx', s[0] + 'px'); li.style.setProperty('--dy', s[1] + 'px'); li.style.setProperty('--rot', s[2] + 'deg');
        var box = el('span', 'box'), sv = svgEl('svg', { viewBox: '0 0 22 22' });
        sv.appendChild(svgEl('path', { d: 'M5 11.5l4 4 8-9', pathLength: '1' })); box.appendChild(sv);
        li.appendChild(box); li.appendChild(el('span', '', it[0])); li.appendChild(el('span', 'when', it[1]));
        list.appendChild(li);
      });
      setTidy(lastTidy);
    }
    var lastTidy = 0;
    function setTidy(t) {
      lastTidy = t;
      pile.style.setProperty('--tidy', t.toFixed(3));
      $$('li', list).forEach(function (li, i) { li.style.setProperty('--tick', clamp((t - 0.35 - i * 0.08) / 0.25, 0, 1).toFixed(3)); });
    }
    whoListeners.push(build);
    build(current);
    if (reduced) { setTidy(1); return; }
    var animated = false;
    scrollFns.push(function () {
      if (mqStack.matches) {
        if (animated) return;
        var r = pile.getBoundingClientRect();
        if (r.top < window.innerHeight * 0.7 && r.bottom > 0) {
          animated = true; var t0 = null;
          window.requestAnimationFrame(function step(ts) { if (t0 === null) t0 = ts; var p = clamp((ts - t0 - 200) / 1600, 0, 1); setTidy(ease(p)); if (p < 1) window.requestAnimationFrame(step); });
        }
        return;
      }
      var tr = track.getBoundingClientRect(), span = tr.height - window.innerHeight;
      if (span <= 0) { setTidy(1); return; }
      setTidy(ease(clamp((-tr.top - span * 0.15) / (span * 0.7), 0, 1)));
    });
  }

  /* ---------- line icons that draw themselves ---------- */
  var ICONS = {
    check: [['path', { d: 'M2.5 12s3.5-6.5 9.5-6.5S21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z' }], ['circle', { cx: 12, cy: 12, r: 2.8 }]],
    key: [['circle', { cx: 8, cy: 12, r: 4 }], ['path', { d: 'M12 12h9M18 12v3.5M21 12v2.5' }]],
    beside: [['rect', { x: 3, y: 5, width: 7.5, height: 14, rx: 1.5 }], ['rect', { x: 13.5, y: 5, width: 7.5, height: 14, rx: 1.5 }], ['path', { d: 'M6 9.5h1.5M16.5 9.5h1.5' }]],
    tick: [['circle', { cx: 12, cy: 12, r: 9 }], ['path', { d: 'M8 12.5l3 3 5-6' }]],
    lock: [['rect', { x: 5, y: 10.5, width: 14, height: 10, rx: 2 }], ['path', { d: 'M8 10.5V7.5a4 4 0 0 1 8 0v3' }]],
    review: [['circle', { cx: 10.5, cy: 10.5, r: 6 }], ['path', { d: 'M15 15l5.5 5.5M8 10.5h5' }]],
    offload: [['path', { d: 'M3.5 7.5h6l2 2h9v10h-17z' }], ['path', { d: 'M12 17v-5M9.8 14.2L12 12l2.2 2.2' }]],
    voice: [['path', { d: 'M4 5.5h16v10.5H10l-4.5 3.5V16H4z' }], ['path', { d: 'M8 10.8h8M8 13h5' }]],
    team: [['circle', { cx: 7, cy: 9, r: 2.5 }], ['circle', { cx: 17, cy: 9, r: 2.5 }], ['circle', { cx: 12, cy: 7, r: 2.5 }], ['path', { d: 'M3 19c.6-3 2.2-4.5 4-4.5s3.4 1.5 4 4.5M13 19c.6-3 2.2-4.5 4-4.5s3.4 1.5 4 4.5' }]],
    step: [['path', { d: 'M4 20h16M7 20V9l5-4 5 4v11' }], ['path', { d: 'M10.5 20v-5h3v5' }]]
  };
  function makeIcon(name) {
    var svg = svgEl('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true', focusable: 'false' });
    (ICONS[name] || []).forEach(function (s) { var a = {}; for (var k in s[1]) a[k] = s[1][k]; a.pathLength = '1'; svg.appendChild(svgEl(s[0], a)); });
    return svg;
  }
  function initIcons() { $$('[data-icon]').forEach(function (slot) { slot.appendChild(makeIcon(slot.getAttribute('data-icon'))); reveal(slot); }); }

  /* ---------- ROOTS: roots grow as you scroll ---------- */
  var STAGES = [
    ['Review', 'We look at your week, job by job, and find every repeat task and the hours it costs you.', 'review'],
    ['Offload', 'Everything that lives in your head goes into your own Business Brain, so AI knows your business.', 'offload'],
    ['Own voice', 'Your voice and your offer are written down, so every draft sounds like you, not like a robot.', 'voice'],
    ['Team up', 'Your own team of AI helpers is built with you, drafting quotes, follow-ups, review requests and posts. For a firm, it can be a site app.', 'team'],
    ['Step back', 'Support until the helpers are simply how the business runs, and you step back from holding every piece.', 'step']
  ];
  var showStage = function () {};
  function initRoots() {
    var tree = $('#tree');
    if (!tree) return;
    var paths = $$('.root', tree), tips = $$('.tip', tree), btns = tips.map(function (t) { return $('button', t); });
    var ico = $('#p-ico');
    paths.forEach(function (p) { var L = p.getTotalLength(); p.style.strokeDasharray = L; p.style.strokeDashoffset = reduced ? 0 : L; p.setAttribute('data-len', L); });
    var shown = false;
    function grow() {
      var r = tree.getBoundingClientRect(), vh = window.innerHeight;
      if (r.bottom < -vh || r.top > vh * 1.5) return;
      var prog = reduced ? 1 : clamp((vh * 0.85 - r.top) / (r.height * 0.9), 0, 1);
      paths.forEach(function (p, i) {
        var start = i < 5 ? i * 0.12 : 0.45 + (i - 5) * 0.07, span = i < 5 ? 0.45 : 0.3;
        p.style.strokeDashoffset = (1 - clamp((prog - start) / span, 0, 1)) * parseFloat(p.getAttribute('data-len'));
      });
      tips.forEach(function (t, i) { if (shown || reduced || prog > i * 0.12 + 0.3) t.classList.add('on'); });
    }
    scrollFns.push(grow); grow();
    showStage = function (i, focus, quiet) {
      var live = $('.stage-panel');
      if (quiet && live) { live.setAttribute('aria-live', 'off'); window.setTimeout(function () { live.setAttribute('aria-live', 'polite'); }, 400); }
      btns.forEach(function (b, j) { b.setAttribute('aria-pressed', String(j === i)); });
      paths.forEach(function (p, j) { p.classList.toggle('is-hot', j === i); });
      $('#p-stage').textContent = 'Stage ' + (i + 1) + ' of 5';
      $('#p-title').textContent = STAGES[i][0];
      $('#p-text').textContent = STAGES[i][1];
      if (ico) { ico.textContent = ''; ico.classList.remove('is-in'); ico.appendChild(makeIcon(STAGES[i][2])); window.requestAnimationFrame(function () { window.requestAnimationFrame(function () { ico.classList.add('is-in'); }); }); }
      if (focus) btns[i].focus();
    };
    btns.forEach(function (b, i) {
      b.addEventListener('click', function () { showStage(i); });
      b.addEventListener('keydown', function (e) {
        var n = null;
        if (e.key === 'ArrowDown' || e.key === 'ArrowRight') n = (i + 1) % 5;
        else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') n = (i + 4) % 5;
        else if (e.key === 'Home') n = 0; else if (e.key === 'End') n = 4;
        if (n === null) return;
        e.preventDefault(); showStage(n, true);
      });
      b.addEventListener('focus', function () { shown = true; tips.forEach(function (t) { t.classList.add('on'); }); });
    });
    showStage(0);
    // the phone deck: keep count of which card is showing
    var deck = $('[data-deck]'), count = $('[data-deck-count]');
    if (deck && count) {
      var cards = $$('li', deck), st = 0;
      deck.addEventListener('scroll', function () {
        window.clearTimeout(st);
        st = window.setTimeout(function () {
          var mid = deck.scrollLeft + deck.clientWidth / 2, best = 0, bd = 1e9;
          cards.forEach(function (c, i) { var d = Math.abs(c.offsetLeft + c.offsetWidth / 2 - mid); if (d < bd) { bd = d; best = i; } });
          count.textContent = (best + 1) + ' of 5' + (best < 4 ? ' · swipe for more' : '');
        }, 60);
      }, { passive: true });
    }
  }

  /* ---------- before and after ---------- */
  function setPct(inp) { var mn = parseFloat(inp.min) || 0, mx = parseFloat(inp.max) || 100; inp.style.setProperty('--pct', (((parseFloat(inp.value) - mn) / (mx - mn)) * 100).toFixed(1) + '%'); }
  function initBA() {
    var ba = $('[data-ba]'), inp = $('#ba-range');
    if (!ba || !inp) return;
    var stage = $('.ba-stage', ba);
    function set(v) {
      ba.style.setProperty('--p', v); setPct(inp);
      inp.setAttribute('aria-valuetext', v < 35 ? 'Mostly now' : v > 65 ? 'Mostly with your helpers' : 'Halfway between now and with your helpers');
    }
    inp.addEventListener('input', function () { set(parseFloat(inp.value)); });
    set(parseFloat(inp.value));
    var dragging = false;
    function fromPointer(e) { var r = stage.getBoundingClientRect(); inp.value = Math.round(clamp((e.clientX - r.left) / r.width * 100, 0, 100)); set(parseFloat(inp.value)); }
    var x0 = 0, y0 = 0, pending = false;
    stage.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (e.pointerType === 'touch') { pending = true; x0 = e.clientX; y0 = e.clientY; return; }
      dragging = true; fromPointer(e);
    });
    stage.addEventListener('pointermove', function (e) {
      if (pending) { var dx = Math.abs(e.clientX - x0), dy = Math.abs(e.clientY - y0); if (dx > 8 && dx > dy) { pending = false; dragging = true; } else if (dy > 8) pending = false; }
      if (dragging) fromPointer(e);
    });
    ['pointerup', 'pointercancel'].forEach(function (t) { stage.addEventListener(t, function () { pending = false; }); });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (t) { stage.addEventListener(t, function () { dragging = false; }); });
    var baH = $('#ba-h'), baH0 = baH ? baH.textContent : '';
    whoListeners.push(function (who) {
      $('[data-ba-now]').textContent = WHO[who].now; $('[data-ba-after]').textContent = WHO[who].after;
      if (baH) baH.textContent = who === 'school' ? 'Drag across to see the same week, with Wobbleton Island in it.' : baH0;
    });
  }

  /* ---------- the calculator and its dial ---------- */
  function initCalc() {
    var box = $('[data-calc]');
    if (!box) return;
    var eve = $('#c-eve'), hrs = $('#c-hrs'), rate = $('#c-rate');
    var outs = { eve: $('[data-out="eve"]'), hrs: $('[data-out="hrs"]'), rate: $('[data-out="rate"]') };
    var res = { week: $('[data-res="week"]'), year: $('[data-res="year"]'), value: $('[data-res="value"]') };
    var dial = $('[data-dial]'), sentence = $('#calc-sentence');
    var START = sentence.textContent, DASH = '–', touched = false, shown = { week: 0, year: 0, value: 0 }, rafs = {}, sTimer = 0;
    function fmtN(n) { return Math.round(n).toLocaleString('en-GB'); }
    function fmtH(v) { var r = Math.round(v * 10) / 10; return r % 1 ? r.toFixed(1) : String(r); }
    function tween(key, to, fmt) {
      if (rafs[key]) window.cancelAnimationFrame(rafs[key]);
      var from = shown[key], node = res[key];
      if (reduced || from === to) { shown[key] = to; node.textContent = fmt(to); return; }
      var t0 = null;
      function step(ts) { if (t0 === null) t0 = ts; var p = clamp((ts - t0) / 450, 0, 1), v = from + (to - from) * ease(p); shown[key] = v; node.textContent = fmt(v); if (p < 1) rafs[key] = window.requestAnimationFrame(step); else { shown[key] = to; rafs[key] = 0; } }
      rafs[key] = window.requestAnimationFrame(step);
    }
    function update() {
      [eve, hrs, rate].forEach(setPct);
      var e0 = parseFloat(eve.value), h0 = parseFloat(hrs.value), r0 = parseFloat(rate.value);
      outs.eve.textContent = String(e0); outs.hrs.textContent = fmtH(h0); outs.rate.textContent = '£' + r0;
      var e = parseFloat(eve.value), h = parseFloat(hrs.value), r = parseFloat(rate.value);
      var week = e * h, year = week * 46, value = year * r;
      tween('week', week, fmtH); tween('year', year, fmtN); tween('value', value, function (v) { return '£' + fmtN(v); });
      dial.style.strokeDashoffset = String(1 - clamp(year / 1000, 0, 1));
      var cc = $('[data-calc-cta]'); if (cc) { cc.hidden = false; var ca = $('a', cc); if (ca) ca.textContent = touched && year > 0 ? 'Book a free call about my ' + fmtN(year) + ' hours' : 'Book a free 30-minute call'; }
      window.clearTimeout(sTimer);
      sTimer = window.setTimeout(function () {
        sentence.textContent = !touched
          ? 'With these example numbers, about ' + fmtN(year) + ' hours a year go on the back office in the evenings. Move the sliders to use your own.'
          : year === 0
          ? "From your numbers, the back office isn't taking your evenings. That's worth protecting."
          : 'From your numbers, about ' + fmtN(year) + ' hours a year go on the back office in your evenings. At your own rate, that time is worth about £' + fmtN(value) + '.';
      }, 500);
    }
    [eve, hrs, rate].forEach(function (i) { i.addEventListener('input', function () { touched = true; update(); }); });
    update();
  }

  /* ---------- the offer stack opens ---------- */
  function initStack() {
    $$('[data-stack] button[aria-controls]').forEach(function (b) {
      var body = doc.getElementById(b.getAttribute('aria-controls'));
      if (b.getAttribute('aria-expanded') !== 'true') body.hidden = true;
      b.addEventListener('click', function () { var open = b.getAttribute('aria-expanded') === 'true'; b.setAttribute('aria-expanded', String(!open)); body.hidden = open; });
    });
  }
  function openStackItem(i) {
    $$('[data-stack] li').forEach(function (li) {
      var match = parseInt(li.getAttribute('data-stage-item'), 10) === i;
      li.classList.toggle('is-match', match);
      var tag = $('.match-tag', li); if (tag) tag.remove();
      if (!match) { var ob = $('button', li); ob.setAttribute('aria-expanded', 'false'); doc.getElementById(ob.getAttribute('aria-controls')).hidden = true; }
      if (match) {
        var b = $('button', li); b.setAttribute('aria-expanded', 'true'); doc.getElementById(b.getAttribute('aria-controls')).hidden = false;
        $('.st', li).appendChild(el('span', 'match-tag', 'Where we\'d start'));
      }
    });
  }

  /* ---------- where are you now? ---------- */
  var FOCUS = {
    quotes: 'quotes and replies', invoices: 'invoice chasing', paperwork: 'site paperwork and tickets', posts: 'posts and review requests'
  };
  function pickStage(s) {
    if (s.q2 === 'all') return 1;
    if (s.q3 === 'bland') return 2;
    if (s.q3 === 'daily' && s.q2 === 'written') return 3;
    return 0;
  }
  var WHY = [
    "We'd start by looking at your week, job by job, so the first helper goes where it saves you most.",
    "Most of the business lives in your head, so we'd get it out and into your own Business Brain first. Every helper after that knows your business.",
    "Bland answers come from a blank start. We'd write down your voice and your offer first, so every draft sounds like you.",
    "You're already using AI and your way of working is written down, so we can go straight to building your helpers."
  ];
  function initCheck() {
    var form = $('#selfcheck'), out = $('#check-out');
    if (!form || !out) return;
    var remember = $('[data-remember]'), bar = $('[data-bar-cta]');
    var calls = $$('[data-cta-call]');
    var state = {};
    try { state = JSON.parse(ssGet('gwn-check') || '{}') || {}; } catch (e) { state = {}; }

    function render(scroll) {
      out.textContent = '';
      var done = state.q1 && state.q2 && state.q3;
      if (!done) { if (remember) remember.hidden = true; return; }
      var i = pickStage(state), name = STAGES[i][0], focus = FOCUS[state.q1];
      var card = el('div', 'result');
      card.appendChild(el('p', 'r-stage', 'Where we\'d start: stage ' + (i + 1) + ' of 5'));
      card.appendChild(el('h3', '', name));
      card.appendChild(el('p', '', WHY[i]));
      card.appendChild(el('p', '', 'Your first helper would take on your ' + focus + '.'));
      var row = el('p', 'ctas');
      var a = el('a', 'btn', 'Book my free call: start with ' + name);
      a.href = calls[0] ? calls[0].getAttribute('href') : '#call'; a.setAttribute('data-main-cta', '');
      var plan = el('button', 'btn-ghost', 'Save my plan as a picture'); plan.type = 'button';
      row.appendChild(a); row.appendChild(plan); card.appendChild(row);
      var note = el('p', 'plan-note small', 'The picture is made on your device. Nothing is sent anywhere.');
      note.setAttribute('aria-live', 'polite'); card.appendChild(note);
      plan.addEventListener('click', function () { makePlan(i, focus, note); });
      out.appendChild(card);
      if (remember) { remember.textContent = 'You said most of your week goes on ' + focus + '. We\'d start with ' + name + '.'; remember.hidden = false; }
      if (bar) { bar.setAttribute('data-call-text', 'Free call: start with ' + name); if (!bar.hasAttribute('data-school')) bar.textContent = 'Free call: start with ' + name; }
      calls.forEach(function (c) { if (c.closest('.calc-cta') || c.closest('[data-for="secondary"], [data-for="school"]')) return; c.setAttribute('data-call-text', 'Book a free call: start with ' + name); if (!c.hasAttribute('data-school')) c.textContent = 'Book a free call: start with ' + name; });
      openStackItem(i);
      showStage(i, false, true);
      initMagnetic(a);
      if (scroll && !reduced) card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
    ['q1', 'q2', 'q3'].forEach(function (q) { if (!state[q]) return; var r = $('input[name="' + q + '"][value="' + state[q] + '"]', form); if (r) r.checked = true; });
    form.addEventListener('change', function (e) {
      if (!e.target || !e.target.name) return;
      state[e.target.name] = e.target.value; ssSet('gwn-check', JSON.stringify(state));
      render(true);
    });
    form.addEventListener('submit', function (e) { e.preventDefault(); });
    render(false);
  }

  /* make my plan: draw the card on a canvas and save it as a picture */
  function makePlan(start, focus, note) {
    var W = 1080, H = 1520, c = doc.createElement('canvas'); c.width = W; c.height = H;
    var ctx = c.getContext('2d');
    var serif = '"Instrument Serif", Georgia, serif', sans = '"Figtree", "Segoe UI", sans-serif';
    function wrap(text, x, y, maxW, lh) {
      var words = text.split(' '), line = '', yy = y;
      for (var i = 0; i < words.length; i++) { var t = line ? line + ' ' + words[i] : words[i]; if (ctx.measureText(t).width > maxW && line) { ctx.fillText(line, x, yy); line = words[i]; yy += lh; } else line = t; }
      if (line) { ctx.fillText(line, x, yy); yy += lh; }
      return yy;
    }
    function draw() {
      ctx.fillStyle = '#FBFCFA'; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = '#C6D2C2'; ctx.lineWidth = 2; ctx.strokeRect(48, 48, W - 96, H - 96);
      ctx.fillStyle = '#47534B'; ctx.font = '600 26px ' + sans; if ('letterSpacing' in ctx) ctx.letterSpacing = '5px';
      ctx.fillText("GROWING WHAT'S NEXT", 110, 140); if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
      ctx.fillStyle = '#1C2420'; ctx.font = '400 92px ' + serif;
      var y = wrap('My ROOTS plan', 110, 250, W - 220, 100);
      ctx.fillStyle = '#47534B'; ctx.font = '400 32px ' + sans;
      y = wrap('First helper: ' + focus + '.', 110, y + 6, W - 220, 42) + 30;
      STAGES.forEach(function (s, i) {
        var on = i === start;
        ctx.fillStyle = on ? '#7A1F3D' : '#1C2420';
        ctx.beginPath(); ctx.arc(140, y + 4, 30, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#FFFFFF'; ctx.font = '400 34px ' + serif; ctx.textAlign = 'center'; ctx.fillText(s[0].charAt(0), 140, y + 16); ctx.textAlign = 'left';
        ctx.fillStyle = on ? '#7A1F3D' : '#1C2420'; ctx.font = '400 46px ' + serif;
        ctx.fillText(s[0] + (on ? '  ·  start here' : ''), 196, y + 18);
        ctx.fillStyle = '#47534B'; ctx.font = '400 26px ' + sans;
        y = wrap(s[1], 196, y + 58, W - 320, 34) + 30;
      });
      ctx.fillStyle = '#47534B'; ctx.font = '400 26px ' + sans;
      wrap("This plan describes the steps. It isn't a promise of results.", 110, Math.max(y + 24, H - 150), W - 220, 36);
      c.toBlob(function (blob) {
        if (!blob) { note.textContent = "Your browser couldn't make the picture. A screenshot works just as well."; return; }
        var url = URL.createObjectURL(blob), a = doc.createElement('a');
        a.href = url; a.download = 'my-roots-plan.png'; body.appendChild(a); a.click(); a.remove();
        window.setTimeout(function () { URL.revokeObjectURL(url); }, 3000);
        note.textContent = 'Saved as a picture on your device. Nothing was sent anywhere.';
      }, 'image/png');
    }
    if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(draw); else draw();
  }

  /* ---------- what happens next: a line that fills, steps that open ---------- */
  function initTimeline() {
    var ol = $('[data-timeline]');
    if (!ol) return;
    var steps = $$('.tl-step', ol);
    steps.forEach(function (li, i) {
      var h = $('.tl-h', li), b = $('.tl-body', li);
      var btn = el('button', 'tl-btn'); btn.type = 'button'; btn.appendChild(el('span', '', h.textContent));
      b.id = 'tl-body-' + i; btn.setAttribute('aria-controls', b.id);
      var open = i === 0; btn.setAttribute('aria-expanded', String(open)); b.hidden = !open;
      h.textContent = ''; h.appendChild(btn);
      btn.addEventListener('click', function () { var o = btn.getAttribute('aria-expanded') === 'true'; btn.setAttribute('aria-expanded', String(!o)); b.hidden = o; });
    });
    scrollFns.push(function () {
      var r = ol.getBoundingClientRect(), vh = window.innerHeight;
      if (r.bottom < -vh || r.top > vh * 1.5) return;
      var line = vh * 0.6;
      ol.style.setProperty('--fill', clamp((line - r.top) / r.height, 0, 1).toFixed(3));
      steps.forEach(function (s) { s.classList.toggle('is-reached', s.getBoundingClientRect().top < line); });
    });
  }

  /* ---------- photos: wipe in, gentle depth ---------- */
  function initPhotos() {
    /* watch the picture's box, not the picture: a picture clipped to nothing never counts as on screen */
    $$('[data-reveal-img]').forEach(function (n) {
      if (!io || reduced) { n.classList.add('is-in'); return; }
      var o = new IntersectionObserver(function (en) { if (en[0].isIntersecting) { n.classList.add('is-in'); o.disconnect(); } }, { threshold: 0.15, rootMargin: '0px 0px -6% 0px' });
      o.observe(n.parentElement || n);
    });
    var ph = $('[data-photo]'), img = ph ? $('img', ph) : null;
    if (!img || reduced) return;
    scrollFns.push(function () {
      var r = ph.getBoundingClientRect(), vh = window.innerHeight;
      if (r.bottom < 0 || r.top > vh) return;
      img.style.setProperty('--par', clamp(((r.top + r.height / 2 - vh / 2) / vh) * -30, -20, 20).toFixed(1) + 'px');
    });
  }

  /* ---------- questions: filter by worry ---------- */
  function initFaq() {
    var bar = $('[data-filters]'), list = $('[data-faq]');
    if (!bar || !list) return;
    var chips = $$('[data-filter]', bar), items = $$('.qa', list), empty = $('[data-faq-empty]');
    chips.forEach(function (c) { c.addEventListener('click', function () {
      var f = c.getAttribute('data-filter'), n = 0;
      chips.forEach(function (o) { o.setAttribute('aria-pressed', String(o === c)); });
      items.forEach(function (q) { var show = f === 'all' || q.getAttribute('data-cat') === f; q.hidden = !show; if (show) n++; });
      if (empty) empty.hidden = n > 0;
    }); });
  }

  /* ---------- background mood between sections ---------- */
  function initMood() {
    var secs = $$('[data-mood]');
    if (!secs.length || !('IntersectionObserver' in window)) return;
    var mo = new IntersectionObserver(function (en) {
      en.forEach(function (e) { if (!e.isIntersecting) return; var m = e.target.getAttribute('data-mood'); if (m === 'bone' || m === 'warm') body.setAttribute('data-mood', m); });
    }, { rootMargin: '-45% 0px -45% 0px', threshold: 0 });
    secs.forEach(function (s) { mo.observe(s); });
  }

  /* ---------- reading progress ---------- */
  function initProgress() {
    var bar = $('.progress span');
    if (!bar) return;
    scrollFns.push(function () { var h = root.scrollHeight - window.innerHeight; bar.style.transform = 'scaleX(' + (h > 0 ? clamp(window.scrollY / h, 0, 1) : 0).toFixed(4) + ')'; });
  }

  /* ---------- chapter guide ---------- */
  function initChapters() {
    var secs = $$('[data-chapter]');
    if (secs.length < 3 || !window.matchMedia('(min-width: 961px)').matches) return;
    var nav = el('nav', 'chapters'); nav.setAttribute('aria-label', 'Chapters');
    var btn = el('button', 'chapters-btn', secs[0].getAttribute('data-chapter'));
    btn.type = 'button'; btn.setAttribute('aria-expanded', 'false'); btn.setAttribute('aria-controls', 'chapters-list');
    var ul = el('ul', 'chapters-list'); ul.id = 'chapters-list'; ul.hidden = true;
    var links = secs.map(function (s) {
      var li = el('li'), a = el('a', '', s.getAttribute('data-chapter')); a.href = '#' + s.id;
      a.addEventListener('click', function (e) { e.preventDefault(); close(false); s.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' }); s.setAttribute('tabindex', '-1'); s.focus({ preventScroll: true }); });
      li.appendChild(a); ul.appendChild(li); return a;
    });
    nav.appendChild(btn); nav.appendChild(ul); body.appendChild(nav);
    function close(refocus) { ul.hidden = true; btn.setAttribute('aria-expanded', 'false'); if (refocus) btn.focus(); }
    btn.addEventListener('click', function () { if (ul.hidden) { ul.hidden = false; btn.setAttribute('aria-expanded', 'true'); } else close(false); });
    nav.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !ul.hidden) { e.stopPropagation(); close(true); } });
    doc.addEventListener('click', function (e) { if (!ul.hidden && !nav.contains(e.target)) close(false); });
    var cur = -1;
    scrollFns.push(function () {
      var vh = window.innerHeight, best = 0;
      secs.forEach(function (s, i) { var shown = s.offsetParent !== null; links[i].parentNode.hidden = !shown; if (shown && s.getBoundingClientRect().top <= vh * 0.4) best = i; });
      var end = $('#call'), nearEnd = end && end.getBoundingClientRect().top < vh * 0.9;
      nav.classList.toggle('is-on', window.scrollY > Math.max(360, vh * 0.5) && !nearEnd);
      if (best !== cur) { cur = best; btn.textContent = secs[best].getAttribute('data-chapter'); links.forEach(function (a, i) { if (i === best) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); }); }
    });
  }

  /* ---------- school visitors: the close asks for a demo ---------- */
  function initSchoolClose() {
    var demo = $('.answer [data-for="school"] .btn'), note = $('[data-close-note]');
    if (!demo) return;
    var demoHref = demo.getAttribute('href') || '';
    var addr = demoHref.replace(/^mailto:/, '').split('?')[0];
    var btns = $$('[data-cta-call]').filter(function (b) { return !b.closest('.calc-cta'); });
    btns.forEach(function (b) { b.setAttribute('data-orig-href', b.getAttribute('href')); b.setAttribute('data-orig-text', b.textContent); });
    var noteText = note ? note.textContent : '';
    var onWho = function (who) {
      btns.forEach(function (b) {
        if (who === 'school') { b.setAttribute('href', demoHref); b.textContent = 'Ask for a school demo'; b.setAttribute('data-school', ''); }
        else { b.setAttribute('href', b.getAttribute('data-orig-href')); b.removeAttribute('data-school'); b.textContent = b.getAttribute('data-call-text') || b.getAttribute('data-orig-text'); }
      });
      if (note) note.textContent = who === 'school' ? 'Opens your email to ' + addr + '.' : noteText;
    };
    whoListeners.push(onWho); onWho(current);
  }

  /* ---------- the phone bar ---------- */
  function initBar() {
    var bar = $('[data-bar]'), link = bar ? $('a', bar) : null;
    if (!bar) return;
    if (link) {
      var callHref = link.getAttribute('href'), callText = link.textContent;
      var demo = $('.answer [data-for="school"] .btn');
      var onWho = function (who) {
        if (who === 'school' && demo) { link.setAttribute('href', demo.getAttribute('href')); link.textContent = 'Ask for a school demo'; link.setAttribute('data-school', ''); }
        else { link.setAttribute('href', callHref); link.removeAttribute('data-school'); link.textContent = link.getAttribute('data-call-text') || callText; }
      };
      whoListeners.push(onWho);
      onWho(current);
    }
    var seen = new Map();
    function update() {
      var any = false; seen.forEach(function (v, k) { if (v && k.isConnected) any = true; });
      var on = mqPhone.matches && !any;
      bar.classList.toggle('is-on', on);
      bar.setAttribute('aria-hidden', String(!on));
      if (link) link.tabIndex = on ? 0 : -1;
    }
    if ('IntersectionObserver' in window) {
      var o = new IntersectionObserver(function (en) { en.forEach(function (e) { seen.set(e.target, e.isIntersecting); }); update(); });
      $$('[data-main-cta]').forEach(function (c) { o.observe(c); });
      // buttons added later (the self-check result) are watched too
      new MutationObserver(function () { $$('[data-main-cta]').forEach(function (c) { if (!seen.has(c)) { seen.set(c, false); o.observe(c); } }); }).observe($('#check-out'), { childList: true });
    }
    scrollFns.push(update); update();
  }

  /* ---------- magnetic main buttons ---------- */
  function initMagnetic(only) {
    if (reduced || !mqFine.matches) return;
    (only ? [only] : $$('[data-main-cta], .theme-btn')).forEach(function (b) {
      b.addEventListener('pointermove', function (e) {
        if (e.pointerType !== 'mouse') return;
        var r = b.getBoundingClientRect();
        b.style.setProperty('--tx', clamp((e.clientX - (r.left + r.width / 2)) * 0.12, -5, 5).toFixed(1) + 'px');
        b.style.setProperty('--ty', clamp((e.clientY - (r.top + r.height / 2)) * 0.18, -5, 5).toFixed(1) + 'px');
      });
      b.addEventListener('pointerleave', function () { b.style.setProperty('--tx', '0px'); b.style.setProperty('--ty', '0px'); });
    });
  }

  /* ---------- the custom cursor: mouse only, normal cursor if anything fails ---------- */
  function initCursor() {
    if (reduced || !mqFine.matches) return;
    var c = $('.cursor'); if (!c) return;
    var dot = $('.cursor-dot', c), ring = $('.cursor-ring', c), word = $('.cursor-word', c);
    var x = -100, y = -100, rx = -100, ry = -100, running = false;
    function loop() {
      rx += (x - rx) * 0.2; ry += (y - ry) * 0.2;
      dot.style.transform = 'translate(' + x + 'px,' + y + 'px)';
      ring.style.transform = 'translate(' + rx.toFixed(1) + 'px,' + ry.toFixed(1) + 'px)';
      if (Math.abs(x - rx) > 0.1 || Math.abs(y - ry) > 0.1) window.requestAnimationFrame(loop); else running = false;
    }
    doc.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') { root.classList.remove('has-cursor'); return; }
      root.classList.add('has-cursor');
      x = e.clientX; y = e.clientY;
      if (!running) { running = true; window.requestAnimationFrame(loop); }
      var t = e.target && e.target.closest ? e.target.closest('[data-cursor-label], a, button, summary, label, input[type="range"]') : null;
      var lab = t ? (t.closest('[data-cursor-label]') || t).getAttribute('data-cursor-label') : '';
      c.classList.toggle('is-big', !!t && !lab);
      c.classList.toggle('has-word', !!lab);
      word.textContent = lab || '';
    }, { passive: true });
    root.addEventListener('mouseleave', function () { root.classList.remove('has-cursor'); });
    window.addEventListener('mouseout', function (e) { if (!e.relatedTarget) root.classList.remove('has-cursor'); });
    window.addEventListener('blur', function () { root.classList.remove('has-cursor'); });
  }

  /* ---------- sections fade up as they arrive ---------- */
  function initFades() {
    $$('main section .label, main section h2, main section .lead, .calc-results, .control-list li, .notyet-ways p').forEach(function (n) {
      if (n.closest('.hero')) return;
      n.classList.add('fade'); reveal(n);
    });
    if (!window.matchMedia('(min-width: 961px) and (min-height: 700px)').matches) {
      $$('.build .case').forEach(function (n) { n.classList.add('fade'); reveal(n); });
    }
  }

  /* ---------- start ---------- */
  safe(initTheme);
  safe(initRise);
  safe(initHero);
  safe(initLetters);
  safe(initFilm);
  safe(initStackCards);
  safe(initIcons);
  safe(initRoots);
  safe(initStory);
  safe(initBA);
  safe(initTurn);
  safe(initChooser);
  safe(initCalc);
  safe(initStack);
  safe(initCheck);
  safe(initTimeline);
  safe(initPhotos);
  safe(initFaq);
  safe(initMood);
  safe(initProgress);
  safe(initChapters);
  safe(initSchoolClose);
  safe(initBar);
  safe(function () { initMagnetic(); });
  safe(initCursor);
  safe(initFades);
  onScroll();
})();
