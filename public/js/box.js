/* Business in a Box pages: the small amount of script they use.
   One file, plain JavaScript, no libraries, nothing sent anywhere (the site's
   security policy blocks it: connect-src 'none'). Everything here is an extra:
   with JavaScript off, every word is still on the page.
   Browser storage used: sessionStorage (cleared when the tab closes) for the
   first name, the self-check answers and the checklist ticks; localStorage for
   the light or dark choice only. */
(function () {
  'use strict';

  var doc = document;
  var root = doc.documentElement;
  var body = doc.body;
  var NS = 'http://www.w3.org/2000/svg';
  var page = body.getAttribute('data-page');
  var mqReduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var mqFine = window.matchMedia('(hover: hover) and (pointer: fine)');
  var mqPhone = window.matchMedia('(max-width: 859px)');
  var reduced = mqReduce.matches;
  if (mqReduce.addEventListener) mqReduce.addEventListener('change', function (e) { reduced = e.matches; });

  root.classList.add('js');

  /* ---------- helpers ---------- */
  function $(s, c) { return (c || doc).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || doc).querySelectorAll(s)); }
  function clamp(n, a, b) { return Math.min(b, Math.max(a, n)); }
  function mod(n, m) { return ((n % m) + m) % m; }
  function el(tag, cls, text) {
    var e = doc.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function svgEl(tag, attrs) {
    var e = doc.createElementNS(NS, tag);
    for (var k in attrs) if (Object.prototype.hasOwnProperty.call(attrs, k)) e.setAttribute(k, attrs[k]);
    return e;
  }
  function ssGet(k) { try { return window.sessionStorage.getItem(k); } catch (e) { return null; } }
  function ssSet(k, v) { try { window.sessionStorage.setItem(k, v); } catch (e) { /* storage blocked: fine */ } }
  function lsGet(k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { window.localStorage.setItem(k, v); } catch (e) { /* storage blocked: fine */ } }
  function safe(fn) { try { fn(); } catch (e) { if (window.console) console.error(e); } }
  function ease(t) { return t * t * (3 - 2 * t); }

  /* ---------- scroll loop: one passive listener, one frame ---------- */
  var scrollFns = [];
  var ticking = false;
  function runScroll() { ticking = false; for (var i = 0; i < scrollFns.length; i++) safe(scrollFns[i]); }
  function onScroll() { if (!ticking) { ticking = true; window.requestAnimationFrame(runScroll); } }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);

  /* ---------- reveal when scrolled into view ---------- */
  var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' }) : null;
  function reveal(node) { if (io) io.observe(node); else node.classList.add('is-in'); }

  /* ---------- 20. day and night ---------- */
  function initTheme() {
    var btns = $$('[data-theme-toggle]');
    var saved = lsGet('gwn-theme');
    if (saved === 'dark' || saved === 'light') root.setAttribute('data-theme', saved);
    var mq = window.matchMedia('(prefers-color-scheme: dark)');
    function isDark() {
      var t = root.getAttribute('data-theme');
      return t ? t === 'dark' : mq.matches;
    }
    function sync() {
      btns.forEach(function (b) { b.setAttribute('aria-pressed', isDark() ? 'true' : 'false'); });
      var m = $('meta[name="theme-color"]');
      if (m) m.setAttribute('content', isDark() ? '#0A1F3D' : '#FDF9F1');
    }
    sync();
    btns.forEach(function (btn) { btn.addEventListener('click', function () {
      var next = isDark() ? 'light' : 'dark';
      body.classList.add('no-trans'); // switch at once, so text never sits on the old background
      root.setAttribute('data-theme', next);
      window.setTimeout(function () { body.classList.remove('no-trans'); }, 150);
      lsSet('gwn-theme', next);
      sync();
    }); });
    if (mq.addEventListener) mq.addEventListener('change', sync);
  }

  /* ---------- 7. line icons that draw themselves ---------- */
  var ICONS = {
    clock: [['circle', { cx: 12, cy: 12, r: 9 }], ['path', { d: 'M12 7v5.5l3.2 2' }]],
    mail: [['rect', { x: 3, y: 5, width: 18, height: 14, rx: 2 }], ['path', { d: 'M3.5 7l8.5 6.5L20.5 7' }]],
    tick: [['circle', { cx: 12, cy: 12, r: 9 }], ['path', { d: 'M8 12.5l3 3 5-6' }]],
    ask: [['path', { d: 'M4 5.5h16v11H10l-4.5 3.5V16.5H4z' }]],
    draft: [['path', { d: 'M4 20l1-4.5L16.5 4 20 7.5 8.5 19z' }], ['path', { d: 'M14.5 6l3.5 3.5' }]],
    check: [['path', { d: 'M2.5 12s3.5-6.5 9.5-6.5S21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z' }], ['circle', { cx: 12, cy: 12, r: 2.8 }]],
    send: [['path', { d: 'M3 11.5L21 4l-7.5 17-2.5-7.5z' }], ['path', { d: 'M11 13.5L21 4' }]]
  };
  function fillIcon(target, name) {
    (ICONS[name] || []).forEach(function (s) {
      var a = {}; for (var k in s[1]) a[k] = s[1][k];
      a.pathLength = '1';
      target.appendChild(svgEl(s[0], a));
    });
  }
  function makeIcon(name) {
    var svg = svgEl('svg', { 'class': 'ico', viewBox: '0 0 24 24', 'aria-hidden': 'true', focusable: 'false' });
    fillIcon(svg, name);
    return svg;
  }
  function initIcons() {
    $$('[data-icon]').forEach(function (slot) {
      var svg = makeIcon(slot.getAttribute('data-icon'));
      slot.appendChild(svg);
      reveal(svg);
    });
    $$('[data-icon-svg]').forEach(function (g) {
      var inner = svgEl('g', { transform: 'translate(-13 -13) scale(1.0833)' });
      fillIcon(inner, g.getAttribute('data-icon-svg'));
      g.appendChild(inner);
    });
  }

  /* ---------- signature: gold hairline that draws itself around a card ---------- */
  function initHairlines() {
    $$('[data-hairline]').forEach(function (card) {
      var svg = svgEl('svg', { 'class': 'hair', 'aria-hidden': 'true', focusable: 'false' });
      var rect = svgEl('rect', { pathLength: '1', x: '1', y: '1' });
      svg.appendChild(rect);
      card.insertBefore(svg, card.firstChild);
      function size() {
        var w = card.offsetWidth, h = card.offsetHeight;
        if (!w || !h) return;
        var r = parseFloat(window.getComputedStyle(card).borderTopLeftRadius) || 0;
        svg.setAttribute('viewBox', '0 0 ' + (w + 2) + ' ' + (h + 2));
        rect.setAttribute('width', w); rect.setAttribute('height', h); rect.setAttribute('rx', r);
      }
      size();
      if ('ResizeObserver' in window) new ResizeObserver(size).observe(card);
      reveal(card);
    });
  }

  /* ---------- progress line ---------- */
  function initProgress() {
    var bar = $('.progress span');
    if (!bar) return;
    scrollFns.push(function () {
      var h = root.scrollHeight - window.innerHeight;
      bar.style.transform = 'scaleX(' + (h > 0 ? clamp(window.scrollY / h, 0, 1) : 0).toFixed(4) + ')';
    });
  }

  /* ---------- 2. magnetic main buttons ---------- */
  function initMagnetic() {
    if (reduced || !mqFine.matches) return;
    $$('[data-main-cta], [data-bar-cta]').forEach(function (b) {
      b.addEventListener('pointermove', function (e) {
        if (e.pointerType !== 'mouse') return;
        var r = b.getBoundingClientRect();
        var dx = (e.clientX - (r.left + r.width / 2)) * 0.1;
        var dy = (e.clientY - (r.top + r.height / 2)) * 0.12;
        b.style.setProperty('--tx', clamp(dx, -4, 4).toFixed(1) + 'px');
        b.style.setProperty('--ty', clamp(dy, -4, 4).toFixed(1) + 'px');
      });
      b.addEventListener('pointerleave', function () {
        b.style.setProperty('--tx', '0px'); b.style.setProperty('--ty', '0px');
      });
    });
  }

  /* ---------- 12. background mood between sections ---------- */
  function initMood() {
    var secs = $$('[data-mood]');
    if (!secs.length || !('IntersectionObserver' in window)) return;
    var mo = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        var m = e.target.getAttribute('data-mood');
        if (m === 'cream' || m === 'warm') body.setAttribute('data-mood', m);
      });
    }, { rootMargin: '-45% 0px -45% 0px', threshold: 0 });
    secs.forEach(function (s) { mo.observe(s); });
  }

  /* ---------- 3, 4, 5. the hero drafts, spotlight ---------- */
  function initHero() {
    var hero = $('#start');
    var drafts = $('[data-drafts]');
    if (!hero) return;
    var pending = false, lastE = null;

    if (drafts) {
      $$('.draft', drafts).forEach(function (d) {
        d.addEventListener('click', function () {
          var was = d.classList.contains('is-front');
          $$('.draft', drafts).forEach(function (o) { o.classList.remove('is-front'); });
          if (!was) d.classList.add('is-front');
        });
      });
    }
    if (reduced) return;

    if (mqFine.matches) {
      hero.addEventListener('pointermove', function (e) {
        if (e.pointerType !== 'mouse') return;
        lastE = e;
        if (pending) return;
        pending = true;
        window.requestAnimationFrame(function () {
          pending = false;
          var hr = hero.getBoundingClientRect();
          hero.style.setProperty('--mx', (lastE.clientX - hr.left).toFixed(0) + 'px');
          hero.style.setProperty('--my', (lastE.clientY - hr.top).toFixed(0) + 'px');
          if (drafts) {
            var r = drafts.getBoundingClientRect();
            var dx = lastE.clientX - (r.left + r.width / 2);
            var dy = lastE.clientY - (r.top + r.height / 2);
            var dist = Math.sqrt(dx * dx + dy * dy);
            var near = clamp(1 - dist / (r.width * 1.3), 0, 1);
            drafts.style.setProperty('--fan', (0.3 + near * 0.7).toFixed(3));
            drafts.style.setProperty('--look', clamp(dx / r.width, -1, 1).toFixed(3));
          }
        });
      });
      hero.addEventListener('pointerleave', function () {
        if (drafts) { drafts.style.setProperty('--fan', '0.4'); drafts.style.setProperty('--look', '0'); }
      });
    } else if (drafts) {
      scrollFns.push(function () {
        var r = hero.getBoundingClientRect();
        if (r.bottom < 0) return;
        var p = clamp(-r.top / (r.height * 0.8), 0, 1);
        drafts.style.setProperty('--fan', (0.3 + p * 0.7).toFixed(3));
      });
    }
  }

  /* ---------- the pile of drafts tidies once, when it scrolls into view ---------- */
  function initStory() {
    var pile = $('[data-pile]');
    if (!pile) return;
    root.classList.add('story-live');
    if (reduced || !('IntersectionObserver' in window)) { pile.style.setProperty('--tidy', '1'); return; }
    pile.style.setProperty('--tidy', '0');
    var done = false;
    var so = new IntersectionObserver(function (en) {
      if (done || !en[0].isIntersecting) return;
      done = true; so.disconnect();
      var t0 = null;
      function step(ts) {
        if (t0 === null) t0 = ts;
        var p = clamp((ts - t0 - 250) / 1100, 0, 1);
        pile.style.setProperty('--tidy', ease(p).toFixed(3));
        if (p < 1) window.requestAnimationFrame(step);
      }
      window.requestAnimationFrame(step);
    }, { threshold: 0.6 });
    so.observe(pile);
  }

  /* ---------- 15. self-check, page memory, plan ---------- */
  var FOCUS = {
    quotes: { noun: 'quotes', item: 'quote', said: 'quotes and proposals', short: 'quotes' },
    invoices: { noun: 'invoice chasing', item: 'invoice reminder', said: 'chasing invoices', short: 'invoices' },
    emails: { noun: 'emails and replies', item: 'reply', said: 'emails and replies', short: 'emails' },
    posts: { noun: 'posts and reviews', item: 'post', said: 'posts and reviews', short: 'posts' }
  };
  var LINE2 = {
    'new': "You don't need to know anything about AI first. That's what the call is for.",
    bland: 'Bland answers come from a blank start. The box starts with your business, your prices and your voice.',
    some: "You'll get more from it once it knows your business properly."
  };
  var TEAM_LINE = 'For a team of ten or more, email us first so we can tell you honestly whether the box suits you, or whether you\'d be better with help setting it up for everyone.';

  function initCheck() {
    var form = $('#selfcheck');
    var out = $('#check-result');
    if (!form || !out) return;
    var plan = $('#plan');
    var personal = $('[data-personal]');
    var ctas = $$('[data-main-cta]');
    var bar = $('[data-bar-cta]');
    var state = {};
    try { state = JSON.parse(ssGet('gwn-check') || '{}') || {}; } catch (e) { state = {}; }

    var mailAddr = '';
    var fm = $('.site-footer a[href^="mailto:"]');
    if (fm) mailAddr = fm.getAttribute('href').replace(/^mailto:/, '').split('?')[0];
    var teamHref = 'mailto:' + mailAddr + '?subject=' + encodeURIComponent('Business in a Box for my team') +
      '&body=' + encodeURIComponent(['Hi Alana,', '', "I'd like to talk about Business in a Box for a team of ten or more.", '', 'My name:', 'My business:', 'Roughly how many people:', '', 'Thanks'].join('\n'));

    var all = ctas.concat(bar ? [bar] : []);
    all.forEach(function (a) { a.setAttribute('data-orig-href', a.getAttribute('href')); a.setAttribute('data-orig-text', a.textContent); });
    var smalls = ctas.map(function (a) { var s = a.closest('.buy'); s = s ? s.querySelector('.small') : null; if (s) s.setAttribute('data-orig', s.textContent); return s; });

    function applyCtas() {
      var f = FOCUS[state.q1];
      var team = state.q3 === 'team';
      all.forEach(function (a) {
        var isBar = a === bar;
        var origText = a.getAttribute('data-orig-text');
        if (team) {
          a.setAttribute('href', teamHref);
          a.textContent = isBar ? 'Email us about my team' : 'Email us about my team';
        } else {
          a.setAttribute('href', a.getAttribute('data-orig-href'));
          a.textContent = (isBar && f && /^Reserve/.test(origText)) ? 'Reserve my place: start with ' + f.short : origText;
        }
      });
      smalls.forEach(function (s) {
        if (!s) return;
        s.textContent = team ? "Opens your email app. We'll tell you honestly whether the box suits a team of your size." : s.getAttribute('data-orig');
      });
    }

    function highlight() {
      $$('.offer').forEach(function (o) {
        o.classList.remove('is-match');
        var t = $('.offer-tag', o); if (t) t.remove();
      });
      if (!state.q1 || state.q3 === 'team') return;
      var key = state.q2 === 'new' ? 'd' : 'a';
      var o = $('.offer[data-offer="' + key + '"]');
      if (!o) return;
      o.classList.add('is-match');
      var tag = el('p', 'offer-tag', key === 'd' ? 'Where we start together' : 'Where your first drafts start');
      var h = $('.offer-h', o);
      h.parentNode.insertBefore(tag, h.nextSibling);
    }

    function render() {
      out.textContent = '';
      var f = FOCUS[state.q1];
      if (personal) {
        if (f) { $('[data-personal-answer]').textContent = f.said; personal.hidden = false; } else personal.hidden = true;
      }
      if (!f) { if (plan) plan.hidden = true; applyCtas(); highlight(); return; }
      var card = el('div', 'result-card');
      card.appendChild(el('p', 'result-main', 'Start with your ' + f.noun + '. On your set-up call we\'d set the box up with your prices and your words, and get your first ' + f.item + ' drafted together.'));
      if (state.q2 && LINE2[state.q2]) card.appendChild(el('p', '', LINE2[state.q2]));
      if (state.q3 === 'team') card.appendChild(el('p', '', TEAM_LINE));
      if (state.q3) {
        var wrapB = el('div', 'buttons');
        var a = el('a', 'btn btn-primary');
        a.setAttribute('data-cursor', '');
        if (state.q3 === 'team') { a.href = teamHref; a.textContent = 'Email us about my team'; }
        else { a.href = ctas[0] ? ctas[0].getAttribute('data-orig-href') : '#'; a.textContent = ctas[0] ? ctas[0].getAttribute('data-orig-text') : 'Reserve my founding place'; }
        wrapB.appendChild(a); card.appendChild(wrapB);
      }
      out.appendChild(card);
      if (plan) {
        plan.hidden = false;
        $('[data-plan-first]').textContent = f.noun;
      }
      applyCtas();
      highlight();
    }

    // restore
    ['q1', 'q2', 'q3'].forEach(function (q) {
      if (!state[q]) return;
      var r = $('input[name="' + q + '"][value="' + state[q] + '"]', form);
      if (r) r.checked = true;
    });
    form.addEventListener('change', function (e) {
      if (!e.target || !e.target.name) return;
      state[e.target.name] = e.target.value;
      ssSet('gwn-check', JSON.stringify(state));
      render();
    });
    form.addEventListener('submit', function (e) { e.preventDefault(); });
    // The offer list may not be built yet when this runs, so render after it is.
    window.__gwnRenderCheck = render;
    render();
  }

  /* ---------- 16. make my plan: draw the card onto a canvas, save as a picture ---------- */
  function initPlan() {
    var btn = $('[data-save-plan]');
    if (!btn) return;
    var note = $('[data-plan-note]');
    function wrapText(ctx, text, x, y, maxW, lh) {
      var words = text.split(' '), line = '', yy = y;
      for (var i = 0; i < words.length; i++) {
        var test = line ? line + ' ' + words[i] : words[i];
        if (ctx.measureText(test).width > maxW && line) { ctx.fillText(line, x, yy); line = words[i]; yy += lh; } else line = test;
      }
      if (line) { ctx.fillText(line, x, yy); yy += lh; }
      return yy;
    }
    btn.addEventListener('click', function () {
      var f = null;
      try { f = FOCUS[(JSON.parse(ssGet('gwn-check') || '{}') || {}).q1]; } catch (e) { f = null; }
      var first = f ? f.noun : 'your first job';
      var W = 1080, H = 1350;
      var c = doc.createElement('canvas'); c.width = W; c.height = H;
      var ctx = c.getContext('2d');
      var serif = '"Fraunces", Georgia, serif', sans = '"Source Sans 3", system-ui, sans-serif';
      function draw() {
        ctx.fillStyle = '#FDF9F1'; ctx.fillRect(0, 0, W, H);
        ctx.strokeStyle = '#C9A55C'; ctx.lineWidth = 2; ctx.strokeRect(48, 48, W - 96, H - 96);
        ctx.fillStyle = '#7A5E26'; ctx.font = '700 28px ' + sans; ctx.textBaseline = 'alphabetic';
        if ('letterSpacing' in ctx) ctx.letterSpacing = '5px';
        ctx.fillText("GROWING WHAT'S NEXT", 110, 140);
        if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
        ctx.fillStyle = '#0A1F3D'; ctx.font = '600 84px ' + serif;
        var y = wrapText(ctx, 'My Business in a Box plan', 110, 250, W - 220, 96);
        var steps = [
          ['Reserve', 'Email to reserve your founding place.'],
          ['Set up together', 'A 90-minute call, on your computer.'],
          ['First drafts: ' + first, 'We get your first one drafted together.'],
          ['30 days of questions', 'Email anything. Answers within one working day.']
        ];
        y += 40;
        steps.forEach(function (s, i) {
          ctx.strokeStyle = '#7A5E26'; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.arc(138, y + 6, 28, 0, Math.PI * 2); ctx.stroke();
          ctx.fillStyle = '#7A5E26'; ctx.font = '700 30px ' + sans; ctx.textAlign = 'center';
          ctx.fillText(String(i + 1), 138, y + 17); ctx.textAlign = 'left';
          ctx.fillStyle = '#0A1F3D'; ctx.font = '600 44px ' + serif;
          var yy = wrapText(ctx, s[0], 195, y + 6, W - 330, 52);
          ctx.fillStyle = '#3D4B63'; ctx.font = '400 32px ' + sans;
          y = wrapText(ctx, s[1], 195, yy - 6, W - 330, 42) + 44;
        });
        ctx.strokeStyle = '#E2C27D'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(110, H - 230); ctx.lineTo(W - 110, H - 230); ctx.stroke();
        ctx.fillStyle = '#3D4B63'; ctx.font = '400 30px ' + sans;
        wrapText(ctx, "Your plan describes the steps. It isn't a promise of results.", 110, H - 180, W - 220, 42);
        ctx.fillStyle = '#7A5E26'; ctx.font = '700 28px ' + sans;
        ctx.fillText('Business in a Box', 110, H - 100);
        c.toBlob(function (blob) {
          if (!blob) { if (note) note.textContent = "Your browser couldn't make the picture. You can take a screenshot of the plan instead."; return; }
          var url = URL.createObjectURL(blob);
          var a = doc.createElement('a');
          a.href = url; a.download = 'my-business-in-a-box-plan.png';
          body.appendChild(a); a.click(); a.remove();
          window.setTimeout(function () { URL.revokeObjectURL(url); }, 3000);
          if (note) note.textContent = 'Saved as a picture on your device. Nothing was sent anywhere.';
        }, 'image/png');
      }
      if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(draw); else draw();
    });
  }

  /* ---------- 6. the loop ---------- */
  function initLoop() {
    var wrap = $('[data-ring]');
    if (!wrap) return;
    var pts = $('[data-points]');
    var ptEls = $$('.pt', pts);
    var tabs = $$('[data-tab]');
    var panels = $$('[data-panel]');
    var deck = $('[data-panels]');
    var word = $('[data-ring-word]');
    var count = $('[data-ring-count]');
    var pcount = $('[data-panel-count]');
    var names = ['Ask', 'Draft', 'Check', 'Send'];
    var m = 0, idx = 0, touched = false, fromScroll = false, inView = false, timer = 0;
    reveal(wrap);

    function applyRot(deg, drag) {
      pts.classList.toggle('is-drag', !!drag);
      pts.style.transform = 'rotate(' + deg + 'deg)';
      ptEls.forEach(function (p, i) {
        p.firstElementChild.style.transform = 'rotate(' + (-deg) + 'deg) scale(' + (i === idx ? 1.12 : 1) + ')';
      });
    }
    function setActive(i, scrollDeck) {
      idx = i;
      ptEls.forEach(function (p, j) { p.classList.toggle('is-on', j === i); });
      tabs.forEach(function (t, j) { t.setAttribute('aria-pressed', j === i ? 'true' : 'false'); });
      panels.forEach(function (p, j) { p.classList.toggle('is-on', j === i); });
      word.textContent = names[i];
      count.textContent = 'Step ' + (i + 1) + ' of 4';
      if (pcount) pcount.textContent = (i + 1) + ' of 4';
      if (scrollDeck && mqPhone.matches && deck) {
        var p = panels[i];
        fromScroll = true;
        deck.scrollTo({ left: p.offsetLeft - (deck.clientWidth - p.offsetWidth) / 2, behavior: reduced ? 'auto' : 'smooth' });
        window.setTimeout(function () { fromScroll = false; }, 600);
      }
    }
    function select(i, scrollDeck) {
      var d = mod(-i - m, 4);
      if (d > 2) d -= 4;
      m += d;
      setActive(mod(-m, 4), scrollDeck !== false);
      applyRot(m * 90, false);
    }
    function stopAuto() { touched = true; if (timer) { window.clearInterval(timer); timer = 0; } }

    // drag to turn
    var drag = null;
    function angleOf(e) {
      var r = wrap.getBoundingClientRect();
      return Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)) * 180 / Math.PI;
    }
    wrap.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      stopAuto();
      var target = e.target.closest ? e.target.closest('.pt') : null;
      drag = { a: angleOf(e), rot: m * 90, moved: false, x: e.clientX, y: e.clientY, target: target, id: e.pointerId };
    });
    wrap.addEventListener('pointermove', function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      if (!drag.moved && Math.abs(e.clientX - drag.x) + Math.abs(e.clientY - drag.y) > 6) {
        drag.moved = true;
        try { wrap.setPointerCapture(e.pointerId); } catch (x) { /* fine */ }
      }
      if (!drag.moved) return;
      var a = angleOf(e), d = a - drag.a;
      if (d > 180) d -= 360; if (d < -180) d += 360;
      drag.a = a; drag.rot += d;
      applyRot(drag.rot, true);
    });
    function endDrag(e) {
      if (!drag || e.pointerId !== drag.id) return;
      var d = drag; drag = null;
      if (d.moved) {
        m = Math.round(d.rot / 90);
        setActive(mod(-m, 4), true);
        applyRot(m * 90, false);
      } else if (d.target) {
        select(parseInt(d.target.getAttribute('data-i'), 10), true);
      }
    }
    wrap.addEventListener('pointerup', endDrag);
    wrap.addEventListener('pointercancel', endDrag);

    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { stopAuto(); select(i, true); });
      t.addEventListener('keydown', function (e) {
        var n = null;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') n = mod(i + 1, 4);
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') n = mod(i - 1, 4);
        else if (e.key === 'Home') n = 0; else if (e.key === 'End') n = 3;
        if (n === null) return;
        e.preventDefault(); stopAuto(); select(n, true); tabs[n].focus();
      });
    });
    // swipe deck on phones
    if (deck) {
      var st = 0;
      deck.addEventListener('scroll', function () {
        if (fromScroll || !mqPhone.matches) return;
        window.clearTimeout(st);
        st = window.setTimeout(function () {
          var best = 0, bd = 1e9, mid = deck.scrollLeft + deck.clientWidth / 2;
          panels.forEach(function (p, i) {
            var dd = Math.abs(p.offsetLeft + p.offsetWidth / 2 - mid);
            if (dd < bd) { bd = dd; best = i; }
          });
          if (best !== idx) { select(best, false); }
        }, 80);
      }, { passive: true });
      deck.addEventListener('touchstart', stopAuto, { passive: true });
    }

    applyRot(0, false);
    setActive(0, false);
    if (!reduced && 'IntersectionObserver' in window) {
      new IntersectionObserver(function (en) { inView = en[0].isIntersecting; }).observe(wrap);
    }
  }

  /* ---------- 5. before and after ---------- */
  function setPct(inp) {
    var mn = parseFloat(inp.min) || 0, mx = parseFloat(inp.max) || 100;
    inp.style.setProperty('--pct', (((parseFloat(inp.value) - mn) / (mx - mn)) * 100).toFixed(1) + '%');
  }
  function initBA() {
    var ba = $('[data-ba]');
    var inp = $('#ba-range');
    if (!ba || !inp) return;
    var stage = $('.ba-stage', ba);
    var now = $('.ba-now', ba), after = $('.ba-after', ba);
    function set(v) {
      ba.style.setProperty('--p', v);
      now.classList.toggle('is-lead', v < 50);
      after.classList.toggle('is-lead', v >= 50);
      setPct(inp);
    }
    inp.addEventListener('input', function () { set(parseFloat(inp.value)); });
    set(parseFloat(inp.value));
    var dragging = false;
    function fromPointer(e) {
      var r = stage.getBoundingClientRect();
      var v = clamp(((e.clientX - r.left) / r.width) * 100, 0, 100);
      inp.value = Math.round(v); set(parseFloat(inp.value));
    }
    stage.addEventListener('pointerdown', function (e) {
      if (mqPhone.matches || (e.pointerType === 'mouse' && e.button !== 0)) return;
      dragging = true; try { stage.setPointerCapture(e.pointerId); } catch (x) { /* fine */ }
      fromPointer(e);
    });
    stage.addEventListener('pointermove', function (e) { if (dragging) fromPointer(e); });
    stage.addEventListener('pointerup', function () { dragging = false; });
    stage.addEventListener('pointercancel', function () { dragging = false; });
  }

  /* ---------- 9. the calculator and its living dial ---------- */
  function initCalc() {
    var box = $('[data-calc]');
    if (!box) return;
    var eve = $('#c-eve'), hrs = $('#c-hrs'), rate = $('#c-rate');
    var outE = $('[data-out="eve"]'), outH = $('[data-out="hrs"]'), outR = $('[data-out="rate"]');
    var rWeek = $('[data-res="week"]'), rYear = $('[data-res="year"]'), rVal = $('[data-res="value"]');
    var dial = $('[data-dial]');
    var sentence = $('#calc-sentence');
    var price = box.getAttribute('data-price') || '';
    var shown = { week: 0, year: 0, value: 0 };
    var touched = false;
    var DASH = '\u2013';
    var START = sentence.textContent;
    var rafs = {};
    function fmtH(n) { return n % 1 ? n.toFixed(1) : String(n); }
    function fmtN(n) { return Math.round(n).toLocaleString('en-GB'); }
    function tween(key, node, to, fmt) {
      if (rafs[key]) window.cancelAnimationFrame(rafs[key]);
      var from = shown[key];
      if (reduced || from === to) { shown[key] = to; node.textContent = fmt(to); return; }
      var t0 = null;
      function step(ts) {
        if (t0 === null) t0 = ts;
        var p = clamp((ts - t0) / 450, 0, 1);
        var v = from + (to - from) * ease(p);
        shown[key] = v; node.textContent = fmt(v);
        if (p < 1) rafs[key] = window.requestAnimationFrame(step); else { shown[key] = to; rafs[key] = 0; }
      }
      rafs[key] = window.requestAnimationFrame(step);
    }
    var sTimer = 0;
    function update(first) {
      if (!touched) {
        outE.textContent = DASH; outH.textContent = DASH; outR.textContent = DASH;
        [eve, hrs, rate].forEach(setPct);
        rWeek.textContent = DASH; rYear.textContent = DASH; rVal.textContent = DASH;
        dial.style.strokeDashoffset = '1';
        sentence.textContent = START;
        return;
      }
      var e = parseFloat(eve.value), h = parseFloat(hrs.value), r = parseFloat(rate.value);
      outE.textContent = fmtH(e); outH.textContent = fmtH(h); outR.textContent = '£' + r;
      [eve, hrs, rate].forEach(setPct);
      var week = e * h, year = week * 46, value = year * r;
      tween('week', rWeek, week, fmtH2);
      tween('year', rYear, year, fmtN);
      tween('value', rVal, value, function (v) { return '£' + fmtN(v); });
      dial.style.strokeDashoffset = String(1 - clamp(year / 750, 0, 1));
      window.clearTimeout(sTimer);
      sTimer = window.setTimeout(function () {
        sentence.textContent = "You're giving about " + fmtN(year) + " hours a year to the back office. At your own rate, that time is worth about £" + fmtN(value) + '. The box is ' + price + ', once, plus your own Claude plan each month.';
      }, first ? 0 : 600);
    }
    function fmtH2(v) { var r = Math.round(v * 10) / 10; return r % 1 ? r.toFixed(1) : String(r); }
    [eve, hrs, rate].forEach(function (i) { i.addEventListener('input', function () { touched = true; update(false); }); });
    update(true);
  }

  /* ---------- the copy-our-address buttons ---------- */
  function initCopy() {
    $$('[data-copy]').forEach(function (b) {
      var row = b.parentNode;
      row.hidden = false;
      var msg = $('.copy-msg', row);
      b.addEventListener('click', function () {
        var addr = b.getAttribute('data-copy');
        function ok() { msg.textContent = 'Copied: ' + addr; }
        function fallback() {
          var t = doc.createElement('input');
          t.type = 'text'; t.value = addr; t.readOnly = true; t.className = 'copy-field';
          t.setAttribute('aria-label', 'Our email address');
          row.appendChild(t); t.focus(); t.select();
          var good = false;
          try { good = doc.execCommand('copy'); } catch (e) { good = false; }
          if (good) { ok(); row.removeChild(t); } else msg.textContent = 'Select and copy: ' + addr;
        }
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(addr).then(ok, fallback);
        else fallback();
      });
    });
  }

  /* ---------- 8. what happens next: a line that fills ---------- */
  function initTimeline() {
    var ol = $('[data-timeline]');
    if (!ol) return;
    var steps = $$('.tl-step', ol);
    steps.forEach(function (li, i) {
      var h = $('.tl-h', li), b = $('.tl-body', li);
      var btn = el('button', 'tl-btn', h.textContent);
      btn.type = 'button';
      b.id = 'tl-body-' + i;
      btn.setAttribute('aria-controls', b.id);
      var open = i === 0;
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      b.hidden = !open;
      h.textContent = ''; h.appendChild(btn);
      btn.addEventListener('click', function () {
        var o = btn.getAttribute('aria-expanded') === 'true';
        btn.setAttribute('aria-expanded', o ? 'false' : 'true'); b.hidden = o;
      });
    });
    scrollFns.push(function () {
      var r = ol.getBoundingClientRect(), vh = window.innerHeight;
      if (r.bottom < -vh || r.top > vh * 1.5) return;
      var line = vh * 0.6;
      ol.style.setProperty('--fill', clamp((line - r.top) / r.height, 0, 1).toFixed(3));
      steps.forEach(function (s) { s.classList.toggle('is-reached', s.getBoundingClientRect().top < line); });
    });
  }

  /* ---------- 8. Alana's photo ---------- */
  function initPhoto() {
    var ph = $('[data-photo]');
    if (!ph) return;
    reveal(ph);
    var img = $('img', ph);
    if (reduced || !img) return;
    scrollFns.push(function () {
      var r = ph.getBoundingClientRect(), vh = window.innerHeight;
      if (r.bottom < 0 || r.top > vh) return;
      var p = (r.top + r.height / 2 - vh / 2) / vh;
      img.style.setProperty('--par', clamp(p * -26, -22, 22).toFixed(1) + 'px');
    });
  }

  /* ---------- the questions: filter ---------- */
  function initFaq() {
    var bar = $('[data-filters]');
    var list = $('[data-faq]');
    if (!bar || !list) return;
    var chips = $$('[data-filter]', bar);
    var items = $$('.qa', list);
    var empty = $('[data-faq-empty]');
    chips.forEach(function (c) {
      c.addEventListener('click', function () {
        var f = c.getAttribute('data-filter'), n = 0;
        chips.forEach(function (o) { o.setAttribute('aria-pressed', o === c ? 'true' : 'false'); });
        items.forEach(function (q) {
          var show = f === 'all' || q.getAttribute('data-cat') === f;
          q.hidden = !show; if (show) n++;
        });
        if (empty) empty.hidden = n > 0;
      });
    });
  }

  /* ---------- 18. chapter guide ---------- */
  function initChapters() {
    var secs = $$('[data-chapter]');
    if (secs.length < 3 || !window.matchMedia('(min-width: 920px)').matches) return;
    var nav = el('nav', 'chapters');
    nav.setAttribute('aria-label', 'Chapters');
    var btn = el('button', 'chapters-btn', secs[0].getAttribute('data-chapter'));
    btn.type = 'button';
    btn.setAttribute('aria-expanded', 'false'); btn.setAttribute('aria-controls', 'chapters-list');
    var ul = el('ul', 'chapters-list'); ul.id = 'chapters-list'; ul.hidden = true;
    var links = secs.map(function (s) {
      var li = el('li'), a = el('a', '', s.getAttribute('data-chapter'));
      a.href = '#' + s.id;
      a.addEventListener('click', function (e) {
        e.preventDefault();
        close(false);
        s.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
        s.setAttribute('tabindex', '-1');
        s.focus({ preventScroll: true });
      });
      li.appendChild(a); ul.appendChild(li);
      return a;
    });
    nav.appendChild(btn); nav.appendChild(ul);
    body.appendChild(nav);
    function open() { ul.hidden = false; btn.setAttribute('aria-expanded', 'true'); }
    function close(refocus) { ul.hidden = true; btn.setAttribute('aria-expanded', 'false'); if (refocus) btn.focus(); }
    btn.addEventListener('click', function () { if (ul.hidden) open(); else close(false); });
    nav.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !ul.hidden) { e.stopPropagation(); close(true); } });
    doc.addEventListener('click', function (e) { if (!ul.hidden && !nav.contains(e.target)) close(false); });
    var cur = -1;
    scrollFns.push(function () {
      var vh = window.innerHeight, best = 0;
      secs.forEach(function (s, i) { if (s.getBoundingClientRect().top <= vh * 0.4) best = i; });
      nav.classList.toggle('is-on', window.scrollY > Math.max(360, vh * 0.5));
      if (best !== cur) {
        cur = best;
        btn.textContent = secs[best].getAttribute('data-chapter');
        links.forEach(function (a, i) { if (i === best) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
      }
    });
  }

  /* ---------- the menu row on phones: keep the current page in view ---------- */
  function initNavScroll() {
    var cur = $('.site-nav a[aria-current="page"]');
    if (!cur || !cur.parentNode) return;
    var ul = $('.site-nav ul');
    if (!ul || ul.scrollWidth <= ul.clientWidth) return;
    ul.scrollLeft = Math.max(0, cur.offsetLeft - 16);
  }

  /* ---------- the phone bar ---------- */
  function initBuybar() {
    var bar = $('[data-buybar]');
    if (!bar) return;
    body.classList.add('has-bar');
    var visible = {};
    var ctas = $$('[data-main-cta]');
    function update() {
      var any = false; for (var k in visible) if (visible[k]) any = true;
      bar.classList.toggle('is-on', !any && window.scrollY > 300);
    }
    if ('IntersectionObserver' in window) {
      var o = new IntersectionObserver(function (en) {
        en.forEach(function (e) { visible[ctas.indexOf(e.target)] = e.isIntersecting; });
        update();
      });
      ctas.forEach(function (c) { o.observe(c); });
    }
    scrollFns.push(update);
    update();
  }

  /* ---------- auto reveal of headings ---------- */
  function initReveals() {
    if (!io) return;
    $$('.section .wrap > .kicker, .section .wrap > .h2, .section .wrap > .lead, .story-close, .fit-note, .alana-text, .calc-sentence').forEach(function (n) {
      n.setAttribute('data-reveal', '');
    });
    $$('[data-reveal]').forEach(reveal);
  }

  /* ---------- free gift page ---------- */
  function initGift() {
    var form = $('#gift-form');
    var card = $('[data-tilt]');
    if (card && !reduced) {
      var stage = card.parentNode;
      stage.addEventListener('pointermove', function (e) {
        var r = card.getBoundingClientRect();
        var px = clamp((e.clientX - (r.left + r.width / 2)) / r.width, -1, 1);
        var py = clamp((e.clientY - (r.top + r.height / 2)) / r.height, -1, 1);
        card.style.setProperty('--ry', (px * 8).toFixed(2));
        card.style.setProperty('--rx', (-py * 8).toFixed(2));
      });
      stage.addEventListener('pointerleave', function () { card.style.setProperty('--ry', '0'); card.style.setProperty('--rx', '0'); });
    }
    if (!form) return;
    var name = $('#g-name'), email = $('#g-email');
    var nErr = $('#g-name-err'), eErr = $('#g-email-err'), status = $('#g-status');
    function setErr(input, box, msg) {
      box.textContent = msg;
      if (msg) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid');
    }
    function emailOk(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v); }
    function checkName() {
      if (!name.value.trim()) { setErr(name, nErr, 'Please add your first name.'); return false; }
      setErr(name, nErr, ''); return true;
    }
    function checkEmail(strict) {
      var v = email.value.trim();
      if (!v) { setErr(email, eErr, strict ? 'Please add your email.' : ''); return false; }
      if (!emailOk(v)) { setErr(email, eErr, "That email doesn't look quite right. Could you check it?"); return false; }
      setErr(email, eErr, ''); return true;
    }
    var typing = 0;
    email.addEventListener('input', function () {
      window.clearTimeout(typing);
      if (emailOk(email.value.trim())) { setErr(email, eErr, ''); return; }
      if (email.value.indexOf('@') > -1) typing = window.setTimeout(function () { checkEmail(false); }, 900);
      else if (eErr.textContent) setErr(email, eErr, '');
    });
    email.addEventListener('blur', function () { if (email.value.trim()) checkEmail(false); });
    name.addEventListener('input', function () { if (name.value.trim()) setErr(name, nErr, ''); });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var b = checkEmail(true);
      if (!b) { email.focus(); return; }
      var first = name.value.trim().split(/\s+/)[0].slice(0, 40);
      if (first) ssSet('gwn-name', first);
      ssSet('gwn-emailed', '1');
      var to = form.getAttribute('data-email') || '';
      var subject = 'Please send me the Evenings Back checklist';
      var text = ['Hi Alana,', '', 'Please send me the Evenings Back checklist.', '', 'My name: ' + (first || '(not given)'), 'My email: ' + email.value.trim(), '', 'Thanks'].join('\n');
      status.textContent = '';
      var ic = makeIcon('tick'); status.appendChild(ic); reveal(ic);
      status.appendChild(doc.createTextNode(' Opening your email app. Press send there.'));
      window.setTimeout(function () { window.location.href = '/thank-you'; }, 700);
      window.location.href = 'mailto:' + to + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(text);
    });
  }

  /* ---------- thank-you page ---------- */
  function initThanks() {
    var nm = ssGet('gwn-name');
    var h1 = $('[data-thanks-h]');
    if (h1) h1.textContent = nm ? "Here's your checklist, " + nm + '.' : "Here's your checklist.";
    if (ssGet('gwn-emailed') === '1') $$('[data-emailed], [data-emailed-li]').forEach(function (x) { x.hidden = false; });

    var burst = $('[data-burst]');
    if (burst) {
      var g = $('.burst-rays', burst);
      for (var i = 0; i < 14; i++) {
        var a = (i / 14) * Math.PI * 2, r1 = 42, r2 = 54;
        g.appendChild(svgEl('line', {
          x1: (60 + Math.cos(a) * r1).toFixed(1), y1: (60 + Math.sin(a) * r1).toFixed(1),
          x2: (60 + Math.cos(a) * r2).toFixed(1), y2: (60 + Math.sin(a) * r2).toFixed(1), pathLength: '1'
        }));
      }
      if (reduced) burst.classList.add('is-go'); else window.setTimeout(function () { burst.classList.add('is-go'); }, 150);
    }

    var list = $('[data-checklist]');
    if (list) {
      var boxes = $$('input[type="checkbox"]', list);
      var tot = $('[data-ticked]');
      var saved = [];
      try { saved = JSON.parse(ssGet('gwn-ticks') || '[]') || []; } catch (e) { saved = []; }
      boxes.forEach(function (b) { b.checked = saved.indexOf(b.value) > -1; });
      function count() {
        var on = boxes.filter(function (b) { return b.checked; });
        if (tot) tot.textContent = String(on.length);
        ssSet('gwn-ticks', JSON.stringify(on.map(function (b) { return b.value; })));
      }
      boxes.forEach(function (b) { b.addEventListener('change', count); });
      count();
    }
    var pr = $('[data-print]');
    if (pr) pr.addEventListener('click', function () { window.print(); });

    var sh = $('[data-share]'), note = $('[data-share-note]');
    if (sh) sh.addEventListener('click', function () {
      var url = window.location.origin + '/free-gift';
      var data = { title: 'The Evenings Back checklist', text: 'A free checklist of ten jobs an AI assistant could draft for you.', url: url };
      function fallback() {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(url).then(function () { note.textContent = 'Link copied.'; }, function () { note.textContent = 'Copy this link: ' + url; });
        } else note.textContent = 'Copy this link: ' + url;
      }
      if (navigator.share) navigator.share(data).catch(function (err) { if (err && err.name !== 'AbortError') fallback(); });
      else fallback();
    });
  }

  /* ---------- start ---------- */
  safe(initTheme);
  safe(initIcons);
  safe(initHairlines);
  safe(initProgress);
  safe(initMagnetic);
  safe(initMood);
  safe(initHero);
  safe(initStory);
  safe(initCheck);
  safe(initPlan);
  safe(initLoop);
  safe(initBA);
  safe(initCalc);
  safe(initCopy);
  safe(initNavScroll);
  safe(initTimeline);
  safe(initPhoto);
  safe(initFaq);
  safe(initChapters);
  safe(initBuybar);
  safe(initReveals);
  if (page === 'gift') safe(initGift);
  if (page === 'thanks') safe(initThanks);
  onScroll();
})();
