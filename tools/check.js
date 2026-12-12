// Checks the Growing What's Next site before every push.
// Run:  node tools/check.js            (checks only)
//       node tools/check.js <folder>   (also saves each rendered page there,
//                                       to look at in a browser)
//
// It starts the site on a spare port, asks for every page, and checks:
// status codes, redirects, that every {{TOKEN}} was filled in, the security
// header, one h1 per page, alt text on every image, no banned words or
// em dashes in the page text, and WCAG AA contrast for the colour pairs used.

const fs = require("fs");
const path = require("path");
const http = require("http");
const { server } = require("../index.js");

const PAGES = ["/", "/business-in-a-box", "/our-businesses", "/our-websites", "/foundation", "/about", "/contact", "/privacy", "/accessibility", "/free-gift", "/thank-you", "/terms"];
const BANNED = ["amplify", "beacon", "bolster", "catalyst", "comprehensive", "crucial", "cutting-edge", "delve", "dive into", "dynamic", "ecosystem", "elevate", "embark", "empower", "enhance", "explore", "facilitate", "furthermore", "game-changer", "groundbreaking", "harness", "hence", "holistic", "illuminate", "indeed", "intricate", "landscape", "leverage", "meticulous", "moreover", "notably", "nuanced", "optimize", "optimise", "paradigm", "paramount", "pivotal", "realm", "revolutionary", "robust", "seamless", "streamline", "synergy", "tapestry", "testament", "thereby", " thus", "transformative", "underscore", "unlock", "unpack", "utilize", "utilise", "vibrant", "vital", "unleash", "transform your", "journey", "supercharge", "revolutionise", "revolutionize", "funnel"];

// Text colour on background colour. Light sage with the berry rose, and deep forest at night
// (Brand/05 Brand guide, draft 2, sections 3, 4 and 10; Alana's A1 and B1, 12 Dec 2026).
// The same colours are used by site.css (every page), box.css (Business in a Box pages)
// and home.css (the home page). Pairs marked "(3:1 needed)" are borders, rings and marks.
const PAIRS = [];
function addPairs(prefix, fgs, bgs) {
  bgs.forEach(function (bg) {
    fgs.forEach(function (fg) { PAIRS.push([prefix + fg[0] + " on " + bg[0], fg[1], bg[1]]); });
  });
}

// Light: words on the page, the sage panels and the print white cards
addPairs("light: ",
  [["forest ink", "#1C2420"], ["moss soft text", "#47534B"], ["berry text", "#7A1F3D"], ["error and GWIB berry", "#9E3346"]],
  [["sage page", "#E3EAE1"], ["sage panel", "#D3DECF"], ["print white", "#FBFCFA"]]);
addPairs("light: ",
  [["Foundation sage label", "#3F6E64"], ["Trades navy label", "#1F3A5F"], ["draft ink", "#26332C"], ["draft grey title", "#56605A"]],
  [["sage page", "#E3EAE1"], ["print white", "#FBFCFA"]]);
addPairs("light: ",
  [["borders on pressable things (3:1 needed)", "#6A7A6D"], ["focus ring (3:1 needed)", "#B35900"], ["rose seal (3:1 needed)", "#7A1F3D"]],
  [["sage page", "#E3EAE1"], ["sage panel", "#D3DECF"], ["print white", "#FBFCFA"]]);
[
  ["light: white on berry button", "#FFFFFF", "#7A1F3D"],
  ["light: white on berry hover", "#FFFFFF", "#5E1730"],
  ["light: page colour on ink (current page, pressed buttons)", "#E3EAE1", "#1C2420"],
  ["light: band text on forest band", "#E3EAE1", "#23322A"],
  ["light: band soft text on forest band", "#B3C2B5", "#23322A"],
  ["light: rose on forest band", "#E7A6BA", "#23322A"],
  ["light: ink on rose button (in bands)", "#1C2420", "#E7A6BA"],
  ["light: ink on rose hover (in bands)", "#1C2420", "#F2C4D2"],
  ["light: band text behind the film", "#E3EAE1", "#141D18"],
  ["light: band soft text behind the film", "#B3C2B5", "#141D18"],
  ["light: focus ring on forest band (3:1 needed)", "#FFB366", "#23322A"],
  ["light: focus ring behind the film (3:1 needed)", "#FFB366", "#141D18"],
].forEach(function (p) { PAIRS.push(p); });

// Dark: deep forest page, warm page, raised cards and the darkest band
addPairs("dark: ",
  [["text", "#E6EDE3"], ["soft text", "#AEBDB2"], ["rose", "#E7A6BA"], ["error and GWIB rose", "#F4A3B0"]],
  [["page", "#141D18"], ["warm page", "#1B2620"], ["raised card", "#233029"], ["band", "#0D1410"]]);
addPairs("dark: ",
  [["Foundation sage label", "#8CC4B6"], ["Trades blue label", "#A9C2E6"]],
  [["page", "#141D18"], ["raised card", "#233029"]]);
addPairs("dark: ",
  [["borders on pressable things (3:1 needed)", "#7E9184"], ["focus ring (3:1 needed)", "#FFB366"], ["rose seal (3:1 needed)", "#E7A6BA"]],
  [["page", "#141D18"], ["warm page", "#1B2620"], ["raised card", "#233029"]]);
[
  ["dark: focus ring on band (3:1 needed)", "#FFB366", "#0D1410"],
  ["dark: ink on rose button", "#1C2420", "#E7A6BA"],
  ["dark: ink on rose hover", "#1C2420", "#F2C4D2"],
  ["dark: page colour on text colour (current page, pressed buttons)", "#141D18", "#E6EDE3"],
  ["dark: band text behind the film", "#E6EDE3", "#0A100D"],
  ["dark: band soft text behind the film", "#AEBDB2", "#0A100D"],
].forEach(function (p) { PAIRS.push(p); });

// Paper objects on the Business in a Box pages (plan card, gift card, drafts) stay pale at night
addPairs("dark paper: ",
  [["forest ink", "#1C2420"], ["berry", "#7A1F3D"], ["moss", "#47534B"], ["draft ink", "#26332C"], ["draft grey title", "#56605A"]],
  [["pale sage paper", "#E9EFE6"]]);

// The shared header logo and the browser tab icon
[
  ["logo: wordmark ink on print white header", "#1C2420", "#FBFCFA"],
  ["logo: wordmark ink on home sage header", "#1C2420", "#E3EAE1"],
  ["logo: wordmark on dark header", "#E6EDE3", "#233029"],
  ["logo: wordmark on home dark header", "#E6EDE3", "#141D18"],
  ["logo: rose seal on dark header (3:1 needed)", "#E7A6BA", "#233029"],
  ["logo: favicon berry on light browser tab (3:1 needed)", "#7A1F3D", "#FFFFFF"],
  ["logo: favicon rose on dark browser tab (3:1 needed)", "#E7A6BA", "#202124"],
].forEach(function (p) { PAIRS.push(p); });

function lum(hex) {
  const c = hex.replace("#", "").match(/../g).map(function (h) {
    const v = parseInt(h, 16) / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
function ratio(a, b) {
  const x = lum(a), y = lum(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

function get(port, p) {
  return new Promise(function (resolve, reject) {
    http.get({ host: "127.0.0.1", port: port, path: p }, function (res) {
      let body = "";
      res.setEncoding("utf8");
      res.on("data", function (d) { body += d; });
      res.on("end", function () { resolve({ status: res.statusCode, headers: res.headers, body: body }); });
    }).on("error", reject);
  });
}

function textOf(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/g, " ")
    .replace(/<style[\s\S]*?<\/style>/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&").replace(/&#39;/g, "'").replace(/&quot;/g, '"')
    .replace(/\s+/g, " ");
}

async function main() {
  const out = process.argv[2];
  const fails = [];
  const ok = [];
  await new Promise(function (r) { server.listen(0, "127.0.0.1", r); });
  const port = server.address().port;

  for (const p of PAGES) {
    const r = await get(port, p);
    if (r.status !== 200) { fails.push(p + ": status " + r.status); continue; }
    const where = p + ": ";
    if (/\{\{[A-Z_]+\}\}/.test(r.body)) fails.push(where + "a {{TOKEN}} was not filled in");
    if (r.body.includes("<!--#")) fails.push(where + "header or footer missing");
    if (!r.headers["content-security-policy"]) fails.push(where + "no security policy header");
    const h1 = (r.body.match(/<h1[\s>]/g) || []).length;
    if (h1 !== 1) fails.push(where + h1 + " h1 headings (want 1)");
    if (!/<html lang="en-GB">/.test(r.body)) fails.push(where + "no lang");
    if (!/<title>[^<]+<\/title>/.test(r.body)) fails.push(where + "no title");
    const imgs = r.body.match(/<img [^>]*>/g) || [];
    imgs.forEach(function (i) { if (!/alt="[^"]+"/.test(i)) fails.push(where + "image without alt text: " + i); });
    const inMenu = ["/privacy", "/accessibility", "/terms", "/free-gift", "/thank-you"].indexOf(p) === -1;
    if ((r.body.match(/aria-current="page"/g) || []).length !== (inMenu ? 1 : 0)) fails.push(where + "menu marks the current page wrongly");
    if (!/class="wordmark">Growing <span class="wm-it">What's Next<\/span>/.test(r.body)) fails.push(where + "header wordmark missing");
    if (!/Instrument\+Serif/.test(r.body)) fails.push(where + "logo font (Instrument Serif) not loaded");
    if (!/favicon\.svg\?v=rose1/.test(r.body) || !/rel="apple-touch-icon"/.test(r.body) || !/rel="manifest"/.test(r.body)) fails.push(where + "rose favicon, app icon or manifest link missing");
    if (/style="/.test(r.body)) fails.push(where + "inline style (blocked by the security policy)");
    const text = textOf(r.body);
    if (/[—]/.test(text)) fails.push(where + "em dash in the text");
    const lower = " " + text.toLowerCase() + " ";
    BANNED.forEach(function (w) { if (lower.includes(w)) fails.push(where + "banned word: " + w.trim()); });
    // "foster" is banned only as a verb; "foster family" and "foster care" are fine.
    if (/foster(s|ed|ing)?(?! (family|families|care|parents?|mum|dad|home))/.test(lower)) fails.push(where + "banned word: foster (as a verb)");
    ["click here", "read more", "learn more"].forEach(function (w) { if (lower.includes(w)) fails.push(where + "vague link words: " + w); });
    // Search and AI answers: structured data must parse, question boxes must become FAQ data,
    // every indexed page needs a description, and no {{TOKEN}} may be left behind.
    (r.body.match(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g) || []).forEach(function (s) {
      try { JSON.parse(s.replace(/^<script[^>]*>|<\/script>$/g, "")); } catch (e) { fails.push(where + "structured data does not parse"); }
    });
    const qaBoxes = (r.body.match(/<details class="qa/g) || []).length;
    const faqItems = (r.body.match(/"@type":"Question"/g) || []).length;
    if (qaBoxes !== faqItems) fails.push(where + qaBoxes + " question boxes but " + faqItems + " in the FAQ data");
    const indexed = !/name="robots" content="noindex"/.test(r.body);
    if (indexed && !/<meta name="description" content="[^"]{50,160}">/.test(r.body)) fails.push(where + "description missing or not 50 to 160 characters");
    const title = ((r.body.match(/<title>([^<]*)<\/title>/) || [])[1] || "").replace(/&#39;|&rsquo;/g, "'").replace(/&amp;/g, "&");
    if (indexed && title.length > 65) fails.push(where + "title is " + title.length + " characters (keep it to 65)");    if (/\{\{[A-Z_]+\}\}/.test(r.body)) fails.push(where + "a {{TOKEN}} was left in the page");
    ok.push(p + " 200");
    if (out) {
      const name = p === "/" ? "index.html" : p.slice(1) + ".html";
      fs.mkdirSync(out, { recursive: true });
      // Make links work when opened from a folder: /about -> about.html, /css -> css.
      const local = r.body
        .replace(/href="\/"/g, 'href="index.html"')
        .replace(/(href|src)="\/(css|js|images|favicon)/g, '$1="$2')
        .replace(/href="\/([a-z-]+)"/g, 'href="$1.html"');
      fs.writeFileSync(path.join(out, name), local);
    }
  }

  const checks = [
    ["/nothing-here", 404],
    ["/404", 404],
    ["/about.html", 301],
    ["/about/", 301],
    ["/css/site.css", 200],
    ["/css/box.css", 200],
    ["/js/box.js", 200],
    ["/images/alana-face.jpg", 200],
    ["/robots.txt", 200],
    ["/llms.txt", 200],
    ["/sitemap.xml", 200],
    ["/favicon.svg", 200],
    ["/apple-touch-icon.png", 200],
    ["/icon-192.png", 200],
    ["/icon-512.png", 200],
    ["/site.webmanifest", 200],
    ["/../site.json", 404],
    ["/site.json", 404],
    ["/index.js", 404],
  ];
  for (const c of checks) {
    const r = await get(port, c[0]);
    if (r.status !== c[1]) fails.push(c[0] + ": status " + r.status + ", wanted " + c[1]);
    else ok.push(c[0] + " " + r.status);
  }

  // One site address: source files use {{SITE_URL}}, and the served files carry site.json's siteUrl.
  const siteUrl = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "site.json"), "utf8")).siteUrl;
  const pubDir = path.join(__dirname, "..", "public");
  const root = path.join(__dirname, "..");
  (function scan(dir) {
    fs.readdirSync(dir, { withFileTypes: true }).forEach(function (d) {
      const p = path.join(dir, d.name);
      if (d.isDirectory()) return scan(p);
      if (!/\.(html|xml|txt|js|css)$/.test(d.name)) return;
      const text = fs.readFileSync(p, "utf8");
      const where = path.relative(root, p);
      if (/growing-whats-next-site-production\.up\.railway\.app/.test(text)) fails.push(where + ": site address typed in (use {{SITE_URL}})");
      if (/\.html$/.test(d.name) && /£\d/.test(text)) fails.push(where + ": a price typed in (use the price tokens from site.json)");
    });
  })(pubDir);
  const scanDir = path.join(root, "partials");
  if (fs.existsSync(scanDir)) fs.readdirSync(scanDir).forEach(function (f) {
    if (/railway\.app|£\d/.test(fs.readFileSync(path.join(scanDir, f), "utf8"))) fails.push("partials/" + f + ": site address or price typed in");
  });
  for (const t of ["/sitemap.xml", "/robots.txt", "/llms.txt"]) {
    const r = await get(port, t);
    if (/\{\{/.test(r.body)) fails.push(t + ": a {{TOKEN}} was left in");
    else if (r.body.indexOf(siteUrl) === -1) fails.push(t + ": doesn't use the site address from site.json");
    else ok.push(t + " uses the site address");
  }
  const llms = (await get(port, "/llms.txt")).body;
  const siteJson = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "site.json"), "utf8"));
  if (llms.indexOf(siteJson.box.priceOnce) === -1 || llms.indexOf(siteJson.email) === -1) fails.push("/llms.txt: price or email doesn't match site.json");
  if (!/^£\d/.test(siteJson.box.priceNext || "")) fails.push("site.json: box.priceNext is missing (the next price from Offer Check)");
  else ok.push("/llms.txt price and email match site.json");

  PAIRS.forEach(function (p) {
    const need = /3:1/.test(p[0]) ? 3 : 4.5;
    const r = ratio(p[1], p[2]);
    const line = p[0] + " " + r.toFixed(2) + ":1";
    if (r < need) fails.push("contrast too low: " + line + " (need " + need + ":1)");
    else ok.push("contrast " + line);
  });

  if (out) {
    fs.mkdirSync(path.join(out, "css"), { recursive: true });
    fs.mkdirSync(path.join(out, "images"), { recursive: true });
    fs.mkdirSync(path.join(out, "js"), { recursive: true });
    fs.copyFileSync(path.join(__dirname, "..", "public", "css", "site.css"), path.join(out, "css", "site.css"));
    fs.copyFileSync(path.join(__dirname, "..", "public", "css", "box.css"), path.join(out, "css", "box.css"));
    fs.copyFileSync(path.join(__dirname, "..", "public", "js", "box.js"), path.join(out, "js", "box.js"));
    fs.copyFileSync(path.join(__dirname, "..", "public", "favicon.svg"), path.join(out, "favicon.svg"));
    fs.readdirSync(path.join(__dirname, "..", "public", "images")).forEach(function (f) {
      fs.copyFileSync(path.join(__dirname, "..", "public", "images", f), path.join(out, "images", f));
    });
  }

  server.close();
  console.log(ok.map(function (l) { return "PASS " + l; }).join("\n"));
  if (fails.length) {
    console.log("\n" + fails.map(function (l) { return "FAIL " + l; }).join("\n"));
    process.exitCode = 1;
  } else {
    console.log("\nAll checks passed.");
  }
}

main().catch(function (e) { console.error(e); process.exitCode = 1; server.close(); });
