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
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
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

// Buy buttons: real payment links once Alana has made them in Stripe and put
// them in site.json; until then, an email to reserve a founding place.
function buyHtml(site) {
  const box = site.box;
  const mail = "mailto:" + site.email + "?subject=" + encodeURIComponent("Business in a Box founding place");
  if (box.payOnceLink && box.payThreeLink) {
    return (
      '<div class="buttons">' +
      '<a class="btn btn-primary" href="' + escapeHtml(box.payOnceLink) + '">Pay ' + escapeHtml(box.priceOnce) + " in one go</a>" +
      '<a class="btn btn-secondary" href="' + escapeHtml(box.payThreeLink) + '">Pay in ' + escapeHtml(box.payments) + "</a>" +
      "</div>" +
      '<p class="small">Both buttons open Stripe, our payment provider, in this tab.</p>'
    );
  }
  return (
    '<div class="buttons">' +
    '<a class="btn btn-primary" href="' + mail + '">Email to reserve a founding place</a>' +
    "</div>" +
    '<p class="small">Online payment is being set up. Email us and we\'ll send you the full terms and a secure payment link before you pay anything. The button opens your email app, addressed to ' +
    escapeHtml(site.email) + ".</p>"
  );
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
    BOX_PAYMENTS: escapeHtml(site.box.payments),
    BOX_FOUNDING_WHO: escapeHtml(site.box.foundingWho),
    BOX_BUY: buyHtml(site),
    YEAR: String(new Date().getFullYear()),
  };
  let out = html.replace("<!--#header-->", header).replace("<!--#footer-->", footer);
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
  // No scripts on this site, and nothing loads from anywhere else.
  "Content-Security-Policy": "default-src 'self'; img-src 'self'; style-src 'self'; script-src 'none'; base-uri 'self'; form-action 'none'; frame-ancestors 'none'",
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

  // Files: CSS, images, robots.txt.
  fs.stat(target, function (err, st) {
    if (err || !st.isFile()) return notFound(res);
    const type = mimeTypes[path.extname(target).toLowerCase()];
    if (!type) return notFound(res);
    res.writeHead(200, Object.assign({ "Content-Type": type, "Cache-Control": "public, max-age=3600" }, securityHeaders));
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
