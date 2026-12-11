# Growing What's Next website

The website for Growing What's Next, the company behind Growing Women in Business, Growing Trades AI, Business in a Box and the Growing What's Next Foundation. Built 9 December 2026 from Alana's plan (`../GWN website plan (9 Dec 2026).md`) and her words in chat: "it needs to have everything, including Business in a Box ... it can build, it can sell".

Changes go through the My Websites dashboard first (site value `gwn`), one at a time, and are pushed only on Alana's "push it" in chat.

## What's here

| Path | What it is |
|---|---|
| `public/*.html` | The pages: home, business-in-a-box, our-businesses, foundation, about, contact, privacy, accessibility, 404 |
| `partials/header.html`, `partials/footer.html` | The menu and footer, added to every page by the server |
| `site.json` | The one place for the contact email and the Business in a Box price and payment links |
| `public/css/site.css`, `public/css/box.css`, `public/js/box.js` | The styling for every page, and the extra styling and small script used only on the four Business in a Box pages (box, free-gift, thank-you, terms) |
| `index.js` | A small Node server with no add-ons to install: clean addresses, the header and footer, the price, security headers, the 404 page |
| `tools/check.js` | The checks to run before every push |
| `railway.json`, `package.json` | What Railway needs to run it |

## Before every push

Run `node tools/check.js`. It must end with "All checks passed". It tests every page and address, the security header, one main heading per page, alt text on every photo, no em dashes or banned words, no vague link words, and WCAG AA contrast for every colour pair in the stylesheet. Then look at the changed page in the browser, on a phone size too.

## The price (read this before changing it)

The Business in a Box price lives on Offer Check (https://claude.ai/artifact/NeSCfEDVF8D7ZX2FpeFUGR, `offers/box`). `site.json` is this site's copy, taken on 9 Dec 2026. Change Offer Check first, then `site.json`, then check and push.

There is one price and one payment (no instalments, Alana 11 Dec 2026). While `payOnceLink` is empty, every buy button says "Reserve my founding place" and opens an email. When Alana has made the new Stripe link at the Offer Check price (her click; the 2 Dec links still charge the old price), paste it into `site.json` and change step 1 of "What happens after you say yes" on `business-in-a-box.html` to match.

## Putting it live on Railway (each step explained)

1. **GitHub.** Alana makes an empty private repository called `growing-whats-next-site` on github.com (New repository, Private, no README). GitHub is where the code is kept; Railway reads it from there.
2. **Connect and push.** In this folder: `git remote add origin https://github.com/alanaarthurs-glitch/growing-whats-next-site.git`, then `git push -u origin main`. Only after Alana says "push it" in chat.
3. **Railway project.** On railway.app, Alana clicks New Project, then Deploy from GitHub repo, and picks `growing-whats-next-site`. Railway reads `railway.json`, runs `npm start`, and the server listens on the port Railway gives it.
4. **Web address.** In the service's Settings, Networking, Generate Domain. Railway gives a free address ending in `up.railway.app`. That address then goes on the My Websites dashboard and in the HQ Websites card.
5. **From then on** every push to `main` goes live on its own in 2 to 10 minutes. Check the live page once in the built-in browser.

## Still to confirm (CHECK)

- Footer line "Growing What's Next is run by Alana Arthurs. Growing Women in Business and Growing Trades AI are its trading names." Confirm the wording with the accountant or adviser once the company is registered, and add the company name, number and address then. Selling online needs the seller's name and a geographic address before anyone pays (CHECK with SOP 36 Licensing and Digital Products Lawyer).
- Full terms and refund wording for Business in a Box go to buyers before they pay; they're not written yet.
- Privacy page: confirm Railway's log keeping time, and that hi@growingwomeninbusiness.co.uk is the right address for privacy requests (SOP 12 Data Protection Officer).
- growingtradesai.com didn't load on 9 Dec 2026 (its security certificate is for a different address). Fix that before pushing, or point the trades links somewhere else.
- Vector Rope Access is not named. The "grew it tenfold, multi-million pound" line is the wording approved for the GWIB site.

Undo: this is a new folder. Nothing else was changed except the dashboard and CLAUDE.md, backed up in `Prompt Playbook/Settings Backups/2026-12-09/Before GWN website/` with an UNDO note.
