// Web server for the Growing What's Next website.
//
// What it does:
// - Serves the pages in /public with clean addresses (/about serves about.html).
// - Adds the shared header and footer from /partials to every page, so the
//   menu and footer live in one place.
// - Fills in the Business in a Box price and buy buttons from site.json, so
//   the price lives in one place in this site. site.json is a copy of
//   Offer Check (offers/box): change it there first, then here.
//
// IMPORTANT for Railway: always bind to process.env.PORT and host 0.0.0.0.

const http = require("http");
const fs = require("fs");
const path = require("path");

const port = process.env.PORT || process.argv[2] || 3000; // argv[2]: local preview port only
const publicDir = path.join(__dirname, "public");
const partialsDir = path.join(__dirname, "partials");

const mimeTypes = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".js": "text/javascript; charset=utf-8",
  ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".mp4": "video/mp4",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".vtt": "text/vtt; charset=utf-8",
};

// The menu. Each entry: [address, label].
const NAV = [
  ["/", "Home"],
  ["/business-in-a-box", "Business in a Box"],
  ["/our-businesses", "Our businesses"],
  ["/our-websites", "Our websites"],
  ["/foundation", "Foundation"],
  ["/about", "About"],
  ["/contact", "Contact"],
];

function escapeHtml(s) {
  return String(s == null ? "" : s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function loadSite() {
  // Read fresh each time so a change to site.json shows without a restart.
  return JSON.parse(fs.readFileSync(path.join(__dirname, "site.json"), "utf8"));
}

function navHtml(current) {
  return NAV.map(function (item) {
    const here = item[0] === current;
    return (
      '<li><a href="' + item[0] + '"' + (here ? ' aria-current="page"' : "") + ">" +
      escapeHtml(item[1]) + "</a></li>"
    );
  }).join("");
}

// Buy buttons: a real Stripe payment link once Alana has made it and put it in
// site.json (one price, one payment); until then, an email to reserve a
// founding place. The button carries data-main-cta, which the page script uses
// (magnetic pull, hiding the phone bar while a main button is on screen).
const MAIL_BODY = ["Hi Alana,", "", "I'd like to reserve a founding place in Business in a Box.", "", "My name:", "My business:", "Best number to reach me (optional):", "How did you hear about us? (optional):", "Anything that would help you take part in the call? (optional):", "", "Thanks"].join(String.fromCharCode(10));

function mailtoHref(site) {
  return "mailto:" + site.email + "?subject=" + encodeURIComponent("Business in a Box founding place") + "&body=" + encodeURIComponent(MAIL_BODY);
}

function copyHtml(site) {
  return '<p class="copy-row" hidden><button type="button" class="copy-btn" data-copy="' + escapeHtml(site.email) + '">No email app? Copy our address</button> <span class="copy-msg" aria-live="polite"></span></p>';
}

function termsHtml() {
  return '<p class="small terms-line"><a href="/terms">Read the terms</a> first: what you get, how paying works and your right to change your mind. <a href="/privacy">How we use your details</a>.</p>';
}

// "Rather talk first?" link to Alana's free Calendly call (site.json box.callLink).
function callHtml(site) {
  if (!site.box.callLink) return "";
  return '<p class="call-link">Rather talk first? <a href="' + escapeHtml(site.box.callLink) + '">Book a free 30-minute call with Alana on Calendly</a>.</p>';
}

function buyHtml(site, label, reassure) {
  const re = reassure ? '<p class="reassure">' + reassure + "</p>" : "";
  const box = site.box;
  if (box.payButtonsOn && box.payOnceLink) {
    return (
      '<div class="buy"><div class="buttons">' +
      '<a class="btn btn-primary" data-main-cta data-cursor href="' + escapeHtml(box.payOnceLink) + '">Pay ' + escapeHtml(box.priceOnce) + " and reserve my place</a>" +
      "</div>" + re + callHtml(site) +
      '<p class="small">Opens Stripe, our payment provider, in this tab. Our payment page always starts with buy.stripe.com. We never ask for card details by email. Not sure? <a href="' + escapeHtml("mailto:" + site.email) + '">Email us</a> before you pay.</p>' + termsHtml() + "</div>"
    );
  }
  return (
    '<div class="buy"><div class="buttons">' +
    '<a class="btn btn-primary" data-main-cta data-cursor href="' + escapeHtml(mailtoHref(site)) + '">' + escapeHtml(label || "Reserve my founding place") + "</a>" +
    "</div>" + re + callHtml(site) +
    '<p class="small">Opens your email app, addressed to ' + escapeHtml(site.email) +
    ". We'll reply within one working day with the full terms and a secure payment link. You pay nothing until you've read them.</p>" + copyHtml(site) + termsHtml() + "</div>"
  );
}

// The compact button for the phone bar at the bottom of the box page.
function buyBarHtml(site) {
  const box = site.box;
  if (box.payButtonsOn && box.payOnceLink) {
    return '<a class="btn btn-primary buybar-btn" data-bar-cta href="' + escapeHtml(box.payOnceLink) + '">Pay ' + escapeHtml(box.priceOnce) + "</a>";
  }
  return '<a class="btn btn-primary buybar-btn" data-bar-cta href="' + escapeHtml(mailtoHref(site)) + '">Reserve my place</a>';
}

// Plain text from a bit of page HTML, for structured data.
function plainText(s) {
  const named = { nbsp: " ", amp: "&", quot: '"', apos: "'", rsquo: "'", lsquo: "'", ldquo: '"', rdquo: '"', hellip: "...", ndash: "-", mdash: "-", pound: "£", lt: "<", gt: ">", middot: "·", times: "x" };
  return s
    .replace(/<[^>]+>/g, " ")
    .replace(/&#x([0-9a-f]+);/gi, function (m, h) { return String.fromCodePoint(parseInt(h, 16)); })
    .replace(/&#(\d+);/g, function (m, d) { return String.fromCodePoint(parseInt(d, 10)); })
    .replace(/&([a-z]+);/gi, function (m, n) { return Object.prototype.hasOwnProperty.call(named, n) ? named[n] : m; })
    .replace(/\s+/g, " ")
    .replace(/ ([.,;:!?)])/g, "$1")
    .trim();
}

// FAQPage data built from the page's own question boxes (<details class="qa">), so the
// answers search engines and AI tools read always match the answers people see.
function faqSchema(html) {
  const items = [];
  const re = /<details class="qa[^"]*"[^>]*>\s*<summary[^>]*>([\s\S]*?)<\/summary>([\s\S]*?)<\/details>/g;
  let m;
  while ((m = re.exec(html))) {
    const q = plainText(m[1]);
    const a = plainText(m[2]);
    if (q && a) items.push({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } });
  }
  if (!items.length) return "";
  const data = { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: items };
  return '<script type="application/ld+json">' + JSON.stringify(data).replace(/</g, "\\u003c") + "</script>\n";
}

// llms.txt: a plain summary of the site for AI tools, with addresses from site.json siteUrl.
function llmsTxt(site) {
  const u = site.siteUrl || "";
  return [
    "# Growing What's Next",
    "",
    "> AI implementation for small businesses in the UK, from Cornwall. Founder Alana Arthurs builds AI helpers, site apps and learning games around how a business already works. The helpers draft; the owner checks and decides.",
    "",
    "Growing What's Next (Growing Whats Next LTD) is run by Alana Arthurs, founder and CEO, from Cornwall. It works with small, skilled businesses of up to about 30 people and building firms of 10 to 100 staff, across the UK over video calls. Wobbleton Island, a learning game for primary schools, is in build, and schools see a demo first. The AI it uses is Claude, made by Anthropic. Each client has their own Claude account, and anything built is handed over to them.",
    "",
    "## Ways to work together",
    "",
    "- Personalised AI implementation: AI helpers, apps and websites built with you, priced to your business after a free 30-minute call.",
    "- Business in a Box: your own AI assistant, set up with you on a 90-minute call, " + site.box.priceOnce + " as one payment, plus your own Claude plan paid to Anthropic.",
    "",
    "## Pages",
    "",
    "- [AI implementation for small businesses](" + u + "/): what Alana builds, how it works, the free call, and questions and answers",
    "- [Business in a Box](" + u + "/business-in-a-box): the starter AI assistant, what's included, the price and questions",
    "- [About Alana Arthurs](" + u + "/about): who runs Growing What's Next",
    "- [Our businesses](" + u + "/our-businesses): Growing Women in Business, Growing Trades AI and Business in a Box",
    "- [Growing What's Next Foundation](" + u + "/foundation): being set up to help people leaving care and women starting again",
    "- [Our websites](" + u + "/our-websites): alanaarthurs.com, growingwomeninbusiness.com and growingtradesai.com",
    "- [Free Evenings Back checklist](" + u + "/free-gift): ten jobs an AI assistant could draft for you",
    "- [Contact](" + u + "/contact)",
    "",
    "## Contact",
    "",
    "- Email: " + site.email,
    "- Book a free 30-minute call: " + (site.box.callLink || u + "/contact"),
    "",
    "## Optional",
    "",
    "- [Terms for Business in a Box](" + u + "/terms)",
    "- [Privacy](" + u + "/privacy)",
    "- [Accessibility](" + u + "/accessibility)",
    "",
  ].join("\n");
}

// Canonical link and share tags on every page, from site.json siteUrl.
function shareTags(html, site, current) {
  if (!site.siteUrl) return "";
  const url = site.siteUrl + (current === "/" ? "/" : current);
  let tags = "";
  if (html.indexOf('rel="canonical"') === -1 && html.indexOf('name="robots" content="noindex"') === -1) tags += '<link rel="canonical" href="' + escapeHtml(url) + '">\n';
  if (html.indexOf('property="og:title"') === -1) {
    const t = (html.match(/<title>([^<]*)<\/title>/) || [])[1] || "Growing What's Next";
    const d = (html.match(/<meta name="description" content="([^"]*)"/) || [])[1] || "";
    tags += '<meta property="og:type" content="website">\n<meta property="og:site_name" content="Growing What&#39;s Next">\n<meta property="og:title" content="' + t + '">\n';
    if (d) tags += '<meta property="og:description" content="' + d + '">\n';
    if (html.indexOf('name="robots" content="noindex"') === -1) tags += '<meta property="og:url" content="' + escapeHtml(url) + '">\n';
    tags += '<meta property="og:image" content="' + escapeHtml(site.siteUrl) + '/images/alana-on-cream.jpg">\n<meta name="twitter:card" content="summary_large_image">\n';
  }
  return tags;
}

// Logo font, favicon and app icon on every page (brand pick J1, 12 Dec 2026).
// The wordmark in the shared header is set in Instrument Serif, so every page
// loads it; pages that already load it are left alone. The favicon address gets
// one version for the whole site, so browsers drop the old icon.
const ICON_VERSION = "rose1";
function brandHead(html) {
  let tags = "";
  if (html.indexOf("Instrument+Serif") === -1) {
    if (html.indexOf('href="https://fonts.googleapis.com"') === -1) {
      tags += '<link rel="preconnect" href="https://fonts.googleapis.com">\n<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n';
    }
    tags += '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Figtree:ital,wght@0,400;0,500;0,600;0,700;1,400&amp;family=Instrument+Serif:ital@0;1&amp;display=swap">\n';
  }
  if (html.indexOf('rel="apple-touch-icon"') === -1) tags += '<link rel="apple-touch-icon" href="/apple-touch-icon.png?v=' + ICON_VERSION + '">\n';
  if (html.indexOf('rel="manifest"') === -1) tags += '<link rel="manifest" href="/site.webmanifest?v=' + ICON_VERSION + '">\n';
  return tags;
}

function renderPage(html, current) {
  const site = loadSite();
  const header = fs.readFileSync(path.join(partialsDir, "header.html"), "utf8");
  const footer = fs.readFileSync(path.join(partialsDir, "footer.html"), "utf8");
  const tokens = {
    NAV: navHtml(current),
    EMAIL: escapeHtml(site.email),
    MAILTO: "mailto:" + escapeHtml(site.email),
    BOX_PRICE_ONCE: escapeHtml(site.box.priceOnce),
    BOX_PRICE_NEXT: escapeHtml(site.box.priceNext || ""),
    CLAUDE_PRICE: escapeHtml(site.claudePrice),
    BOX_PRICE_NUMBER: escapeHtml(String(site.box.priceOnce).replace(/[^0-9.]/g, "")),
    BOX_BUY: buyHtml(site),
    BOX_BUY_HERO: buyHtml(site, null, site.box.payButtonsOn && site.box.payOnceLink ? null : "If the box isn't right for you, I'll tell you so before you pay."),
    CALL_LINK: callHtml(site),
    CALL_URL: escapeHtml(site.box.callLink || "/contact"),
    BOX_BUY_BAR: buyBarHtml(site),
    // The first steps of "What happens after you say yes" and of the saved plan follow the real button.
    BOX_STEPS_START: site.box.payButtonsOn && site.box.payOnceLink
      ? '<li class="tl-step"><h3 class="tl-h">You pay once, on Stripe</h3><div class="tl-body"><p>Read the terms first, then press Pay. Stripe\'s secure page takes the payment.</p></div></li>'
      : '<li class="tl-step"><h3 class="tl-h">You email to reserve</h3><div class="tl-body"><p>Press the button, add your name and business, and send.</p></div></li><li class="tl-step"><h3 class="tl-h">We send the terms and a payment link</h3><div class="tl-body"><p>Within one working day. Read them first. You pay nothing until you\'re happy.</p></div></li>',
    BOX_PLAN_FIRST: site.box.payButtonsOn && site.box.payOnceLink
      ? '<li><strong>Pay once</strong><span>On Stripe\'s secure page, after you\'ve read the terms.</span></li>'
      : '<li><strong>Reserve</strong><span>Email to reserve your founding place.</span></li>',
    YEAR: String(new Date().getFullYear()),
    SITE_URL: escapeHtml(site.siteUrl || ""),
  };
  let out = html.replace("<!--#header-->", header).replace("<!--#footer-->", footer);
  out = out.replace(/\/favicon\.svg\?v=[^"]*/g, "/favicon.svg?v=" + ICON_VERSION);
  out = out.replace("</head>", brandHead(out) + shareTags(out, site, current) + "</head>");
  out = out.replace(/\{\{([A-Z_]+)\}\}/g, function (m, key) {
    return Object.prototype.hasOwnProperty.call(tokens, key) ? tokens[key] : m;
  });
  // Questions and answers on the page become FAQ data that search engines and AI tools read.
  out = out.replace("</head>", faqSchema(out) + "</head>");
  return out;
}

const securityHeaders = {
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "X-Frame-Options": "DENY",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
  // Small scripts from this site only; fonts from Google Fonts. No inline code,
  // nothing sent anywhere (connect-src none), no forms posted.
  "Content-Security-Policy": "default-src 'self'; img-src 'self' data: blob:; style-src 'self' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; script-src 'self'; connect-src 'none'; base-uri 'self'; form-action 'none'; frame-ancestors 'none'",
};

function send(res, status, type, body, extra) {
  const headers = Object.assign({ "Content-Type": type }, securityHeaders, extra || {});
  res.writeHead(status, headers);
  res.end(body);
}

function sendHtml(res, status, file, current) {
  fs.readFile(file, "utf8", function (err, html) {
    if (err) return send(res, 500, "text/plain; charset=utf-8", "Something went wrong.");
    let body;
    try {
      body = renderPage(html, current);
    } catch (e) {
      console.error("render failed", e);
      return send(res, 500, "text/plain; charset=utf-8", "Something went wrong.");
    }
    send(res, status, mimeTypes[".html"], body, { "Cache-Control": "no-cache" });
  });
}

function notFound(res) {
  sendHtml(res, 404, path.join(publicDir, "404.html"), "");
}

const server = http.createServer(function (req, res) {
  if (req.method !== "GET" && req.method !== "HEAD") {
    return send(res, 405, "text/plain; charset=utf-8", "Method not allowed", { Allow: "GET, HEAD" });
  }

  let pathname;
  try {
    pathname = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
  } catch (e) {
    return notFound(res);
  }

  // Old-style addresses: /about.html goes to /about, /index.html goes to /.
  if (pathname.endsWith(".html")) {
    const clean = pathname === "/index.html" ? "/" : pathname.slice(0, -5);
    res.writeHead(301, { Location: clean });
    return res.end();
  }
  // Trailing slash: /about/ goes to /about.
  if (pathname.length > 1 && pathname.endsWith("/")) {
    res.writeHead(301, { Location: pathname.replace(/\/+$/, "") });
    return res.end();
  }

  // Sitemap and robots file: the site address comes from site.json siteUrl.
  if (pathname === "/sitemap.xml" || pathname === "/robots.txt") {
    return fs.readFile(path.join(publicDir, pathname), "utf8", function (err, text) {
      if (err) return notFound(res);
      let site;
      try { site = loadSite(); } catch (e) { return send(res, 500, "text/plain; charset=utf-8", "Something went wrong."); }
      const body = text.split("{{SITE_URL}}").join(site.siteUrl || "");
      const type = pathname === "/sitemap.xml" ? "application/xml; charset=utf-8" : "text/plain; charset=utf-8";
      send(res, 200, type, req.method === "HEAD" ? "" : body, { "Cache-Control": "public, max-age=3600" });
    });
  }

  // A plain summary of the site for AI tools.
  if (pathname === "/llms.txt") {
    let body;
    try { body = llmsTxt(loadSite()); } catch (e) { return send(res, 500, "text/plain; charset=utf-8", "Something went wrong."); }
    return send(res, 200, "text/plain; charset=utf-8", req.method === "HEAD" ? "" : body, { "Cache-Control": "public, max-age=3600" });
  }

  // Never serve the 404 page as a page of its own.
  if (pathname === "/404") return notFound(res);

  // Keep every request inside /public.
  const target = path.normalize(path.join(publicDir, pathname));
  if (!target.startsWith(publicDir)) return notFound(res);

  // Pages: / is index.html, /about is about.html.
  if (!path.extname(pathname)) {
    const page = pathname === "/" ? path.join(publicDir, "index.html") : target + ".html";
    return fs.stat(page, function (err, st) {
      if (err || !st.isFile()) return notFound(res);
      sendHtml(res, 200, page, pathname);
    });
  }

  // Files: CSS, images, the film, robots.txt.
  fs.stat(target, function (err, st) {
    if (err || !st.isFile()) return notFound(res);
    const type = mimeTypes[path.extname(target).toLowerCase()];
    if (!type) return notFound(res);
    const base = Object.assign({ "Content-Type": type, "Cache-Control": "public, max-age=3600", "Accept-Ranges": "bytes" }, securityHeaders);
    // Byte ranges, so phones (Safari above all) can play and skip through the film.
    const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || "");
    if (range && (range[1] || range[2])) {
      let start = range[1] ? parseInt(range[1], 10) : st.size - parseInt(range[2], 10);
      let end = range[1] && range[2] ? parseInt(range[2], 10) : st.size - 1;
      if (start < 0) start = 0;
      if (end >= st.size) end = st.size - 1;
      if (start > end) {
        res.writeHead(416, Object.assign({}, base, { "Content-Range": "bytes */" + st.size }));
        return res.end();
      }
      res.writeHead(206, Object.assign({}, base, { "Content-Range": "bytes " + start + "-" + end + "/" + st.size, "Content-Length": end - start + 1 }));
      if (req.method === "HEAD") return res.end();
      return fs.createReadStream(target, { start: start, end: end }).pipe(res);
    }
    res.writeHead(200, Object.assign({}, base, { "Content-Length": st.size }));
    if (req.method === "HEAD") return res.end();
    fs.createReadStream(target).pipe(res);
  });
});

// Start listening when run directly (npm start, Railway). tools/check.js
// loads this file and starts its own copy on a spare port instead.
if (require.main === module) {
  server.listen(port, "0.0.0.0", function () {
    console.log("Growing What's Next site running on port " + port);
  });
}

module.exports = { server, renderPage };
