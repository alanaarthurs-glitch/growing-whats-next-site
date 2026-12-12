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

// Text colour on background colour, as used in site.css.
const PAIRS = [
  ["navy on cream", "#0A1F3D", "#FDF9F1"],
  ["navy on white", "#0A1F3D", "#FFFFFF"],
  ["ink-soft on cream", "#3D4B63", "#FDF9F1"],
  ["ink-soft on white", "#3D4B63", "#FFFFFF"],
  ["gold-ink on cream", "#7A5E26", "#FDF9F1"],
  ["gold-ink on white", "#7A5E26", "#FFFFFF"],
  ["gold-ink on gold-soft", "#7A5E26", "#F6EBD3"],
  ["navy on gold-soft", "#0A1F3D", "#F6EBD3"],
  ["navy on sage-soft", "#0A1F3D", "#E6EFEC"],
  ["ink-soft on gold-soft", "#3D4B63", "#F6EBD3"],
  ["ink-soft on sage-soft", "#3D4B63", "#E6EFEC"],
  ["sage on white", "#3F6E64", "#FFFFFF"],
  ["berry on white", "#9E3346", "#FFFFFF"],
  ["trades on white", "#1F3A5F", "#FFFFFF"],
  ["white on navy", "#FFFFFF", "#0A1F3D"],
  ["light text on navy", "#E9EDF4", "#0A1F3D"],
  ["small text on navy", "#D5DCE7", "#0A1F3D"],
  ["gold on navy", "#E2C27D", "#0A1F3D"],
  ["navy on gold button", "#0A1F3D", "#E2C27D"],
  ["navy on gold hover", "#0A1F3D", "#EDD39B"],
  ["white on navy hover", "#FFFFFF", "#142F57"],
  ["focus ring on cream (3:1 needed)", "#0B5FFF", "#FDF9F1"],

  // Business in a Box pages (box.css), light theme
  ["cream on navy (pressed buttons)", "#FDF9F1", "#0A1F3D"],
  ["band text on navy", "#F3EEE3", "#0A1F3D"],
  ["error on cream", "#9E3346", "#FDF9F1"],
  ["error on gold-soft", "#9E3346", "#F6EBD3"],
  ["navy on warm paper", "#0A1F3D", "#F3EEE3"],
  ["gold-ink on warm paper", "#7A5E26", "#F3EEE3"],
  ["ink-soft on warm paper", "#3D4B63", "#F3EEE3"],
  ["focus ring on gold-soft (3:1 needed)", "#0B5FFF", "#F6EBD3"],
  ["focus ring on white (3:1 needed)", "#0B5FFF", "#FFFFFF"],
  ["focus ring on navy band (3:1 needed)", "#8FB8FF", "#0A1F3D"],
  ["slider track on cream (3:1 needed)", "#7C879B", "#FDF9F1"],
  ["slider track on gold-soft (3:1 needed)", "#7C879B", "#F6EBD3"],
  ["slider track on white (3:1 needed)", "#7C879B", "#FFFFFF"],
];

// Business in a Box pages, dark theme: text, soft text and gold on each dark surface.
[["page", "#0A1F3D"], ["warm page", "#0D2343"], ["raised card", "#10284B"], ["band", "#061427"]].forEach(function (bg) {
  [["text", "#F3EEE3"], ["soft text", "#C9D2E0"], ["gold", "#E2C27D"]].forEach(function (fg) {
    PAIRS.push(["dark: " + fg[0] + " on " + bg[0], fg[1], bg[1]]);
  });
  PAIRS.push(["dark: focus ring on " + bg[0] + " (3:1 needed)", "#8FB8FF", bg[1]]);
  PAIRS.push(["dark: slider track on " + bg[0] + " (3:1 needed)", "#6A82AA", bg[1]]);
});
PAIRS.push(["dark: error on page", "#F4A3B0", "#0A1F3D"]);
PAIRS.push(["dark: error on raised card", "#F4A3B0", "#10284B"]);
PAIRS.push(["dark: pressed buttons (page colour on text colour)", "#0A1F3D", "#F3EEE3"]);
PAIRS.push(["dark: navy on gold (ticks, active points)", "#0A1F3D", "#E2C27D"]);

// Home page, brand kit "Atelier with the rose" (home.css), light and dark. Pairs from Brand/05, section 10.
[
  ["home: ink on bone", "#1C1C1E", "#F4F1EC"], ["home: ink on warm bone", "#1C1C1E", "#EAE5DD"],
  ["home: soft ink on bone", "#55524E", "#F4F1EC"], ["home: soft ink on warm bone", "#55524E", "#EAE5DD"],
  ["home: soft ink on frame", "#55524E", "#FFFFFF"], ["home: berry on bone", "#7A1F3D", "#F4F1EC"],
  ["home: berry on warm bone", "#7A1F3D", "#EAE5DD"], ["home: white on berry button", "#FFFFFF", "#7A1F3D"],
  ["home: white on berry hover", "#FFFFFF", "#5E1730"], ["home: bone on charcoal band", "#F4F1EC", "#1C1C1E"],
  ["home: soft on charcoal band", "#B9B3AA", "#1C1C1E"],
  ["home: borders on pressable things (3:1 needed)", "#8C857B", "#F4F1EC"], ["home: focus ring on bone (3:1 needed)", "#B35900", "#F4F1EC"],
  ["home: focus ring on charcoal band (3:1 needed)", "#FFB366", "#1C1C1E"],
  ["home dark: text on page", "#F4F1EC", "#161517"], ["home dark: text on warm", "#F4F1EC", "#211F22"],
  ["home dark: soft on page", "#BDB6AD", "#161517"], ["home dark: soft on warm", "#BDB6AD", "#211F22"],
  ["home dark: soft on frame", "#BDB6AD", "#2A272B"], ["home dark: rose on page", "#E7A6BA", "#161517"],
  ["home dark: rose on warm", "#E7A6BA", "#211F22"], ["home dark: rose on frame", "#E7A6BA", "#2A272B"],
  ["home dark: ink on rose button", "#1C1C1E", "#E7A6BA"], ["home dark: ink on rose hover", "#1C1C1E", "#F2C4D2"],
  ["home dark: band text", "#F4F1EC", "#0E0D0F"], ["home dark: band soft", "#B9B3AA", "#0E0D0F"],
  ["home dark: borders on pressable things (3:1 needed)", "#8A8380", "#161517"], ["home dark: focus ring (3:1 needed)", "#FFB366", "#161517"],
].forEach(function (p) { PAIRS.push(p); });

// The shared header logo (brand pick J1, 12 Dec 2026): wordmark and rose seal on every header background.
[
  ["logo: wordmark ink on white header", "#1C1C1E", "#FFFFFF"],
  ["logo: rose seal berry on white header (3:1 needed)", "#7A1F3D", "#FFFFFF"],
  ["logo: rose seal berry on bone header (3:1 needed)", "#7A1F3D", "#F4F1EC"],
  ["logo: rose seal bone on home dark header (3:1 needed)", "#F4F1EC", "#161517"],
  ["logo: rose seal bone on box dark header (3:1 needed)", "#F4F1EC", "#10284B"],
  ["logo: favicon berry on light browser tab (3:1 needed)", "#7A1F3D", "#FFFFFF"],
  ["logo: favicon bone on dark browser tab (3:1 needed)", "#F4F1EC", "#202124"],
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
