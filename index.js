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
      '<p class="small">Opens Stripe, our payment provider, in this tab. Our payment page always starts with buy.stripe.com. We never ask for card details by email. Not sure? <a href="' + escapeHtml("mailto:" + site.email) + '">Email us</a> before you pay.</p>' + copyHtml(site) + termsHtml() + "</div>"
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

// Canonical link and share tags on every page, from site.json siteUrl.
function shareTags(html, site, current) {
  if (!site.siteUrl) return "";
  const url = site.siteUrl + (current === "/" ? "/" : current);
  let tags = "";
  if (html.indexOf('rel="canonical"') === -1) tags += '<link rel="canonical" href="' + escapeHtml(url) + '">\n';
  if (html.indexOf('property="og:title"') === -1) {
    const t = (html.match(/<title>([^<]*)<\/title>/) || [])[1] || "Growing What's Next";
    const d = (html.match(/<meta name="description" content="([^"]*)"/) || [])[1] || "";
    tags += '<meta property="og:type" content="website">\n<meta property="og:site_name" content="Growing What&#39;s Next">\n<meta property="og:title" content="' + t + '">\n';
    if (d) tags += '<meta property="og:description" content="' + d + '">\n';
    tags += '<meta property="og:url" content="' + escapeHtml(url) + '">\n<meta property="og:image" content="' + escapeHtml(site.siteUrl) + '/images/alana-on-cream.jpg">\n<meta name="twitter:card" content="summary_large_image">\n';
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
    tags += '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&amp;display=swap">\n';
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
    CLAUDE_PRICE: escapeHtml(site.claudePrice),
    BOX_PRICE_NUMBER: escapeHtml(String(site.box.priceOnce).replace(/[^0-9.]/g, "")),
    BOX_BUY: buyHtml(site),
    BOX_BUY_HERO: buyHtml(site, null, site.box.payButtonsOn && site.box.payOnceLink ? null : "If the box isn't right for you, I'll tell you so before you pay."),
    CALL_LINK: callHtml(site),
    CALL_URL: escapeHtml(site.box.callLink || "/contact"),
    BOX_BUY_BAR: buyBarHtml(site),
    YEAR: String(new Date().getFullYear()),
  };
  let out = html.replace("<!--#header-->", header).replace("<!--#footer-->", footer);
  out = out.replace(/\/favicon\.svg\?v=[^"]*/g, "/favicon.svg?v=" + ICON_VERSION);
  out = out.replace("</head>", brandHead(out) + shareTags(out, site, current) + "</head>");
  out = out.replace(/\{\{([A-Z_]+)\}\}/g, function (m, key) {
    return Object.prototype.hasOwnProperty.call(tokens, key) ? tokens[key] : m;
  });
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
    const range = /^bytes=(d*)-(d*)$/.exec(req.headers.range || "");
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
