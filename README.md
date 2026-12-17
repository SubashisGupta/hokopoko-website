# Hokopoko website

The Hokopoko shop: screen-free puzzles for curious children.
*Designed with passion. Built with experience.*

Built with [Eleventy](https://www.11ty.dev/), a free, open-source site generator. Every word, price and picture lives in plain Markdown or YAML files that you can edit on GitHub. No paid tools, no database, no lock-in.

## Change something in 2 minutes (no coding)

**Option A, on GitHub.** Open a file below, click the pencil, edit, then *Commit changes*. The site rebuilds itself in about a minute.

**Option B, with the visual editor.** Go to `https://your-site/admin/`, sign in with GitHub, edit in forms, press *Publish*. It saves the same Markdown files for you. (Uses [Sveltia CMS](https://github.com/sveltia/sveltia-cms), free and open source.)

| To change… | Edit this file |
|---|---|
| A puzzle’s price, stock, text or pictures | `src/puzzles/<name>.md` |
| Add a new puzzle | Copy any file in `src/puzzles/`, rename it, change `slug`, `title`, `sku` |
| Sold out / pre-order | `status:` in the puzzle file: `in_stock`, `preorder` or `sold_out` |
| Delivery fee, free-delivery threshold | `src/_data/site.yaml` → `shipping` |
| Phone, email, WhatsApp, address, GSTIN | `src/_data/site.yaml` → `company` |
| Tagline and top announcement bar | `src/_data/site.yaml` |
| Home page words, quiz, TukuBox teaser | `src/index.md` |
| Age groups (incl. Grown-ups) | `src/ages/*.md` |
| Shop-by-theme tiles | `src/_data/themes.yaml` |
| Menu | `src/_data/nav.yaml` |
| FAQs | `src/_data/faqs.yaml` |
| Shipping, returns, privacy, terms, safety, contact | `src/pages/*.md` |
| Our story | `src/our-story.md` |
| TukuBox coming-soon page | `src/tukubox.md` |
| Pictures | Put them in `src/assets/img/` and use the file name. They are resized to WebP automatically. |

## Run it on a computer

Needs [Node.js](https://nodejs.org) 20 or newer.

```bash
npm install
npm start            # live preview at http://localhost:8080
npm run build        # builds the site into _site/
npm run test:screens # checks every page at 9 screen sizes (needs Chrome)
node scripts/flow.mjs # walks through add-to-bag and checkout
```

## Go live (free)

1. Push this folder to a GitHub repository (suggested name `hokopoko-website`).
2. Sign up at [Netlify](https://www.netlify.com) with GitHub, *Add new site → Import from GitHub*, pick the repo. Build settings are read from `netlify.toml`.
3. Add your domain (for example `hokopoko.in`) under *Domain management*. HTTPS is free and automatic.
4. Waitlist and newsletter sign-ups appear in Netlify under *Forms* (free).
5. Update `url:` in `src/_data/site.yaml` and `repo:` in `src/admin/config.yml`.

Cloudflare Pages and GitHub Pages also work for hosting. Netlify is suggested because forms and the two small payment functions work there with no extra setup.

## Taking payments

Set `checkout.mode` in `src/_data/site.yaml`:

| Mode | What happens | Cost | Good for |
|---|---|---|---|
| `demo` | Nothing is charged, shows the thank-you page | Free | Previews |
| `whatsapp` | Opens WhatsApp with the full order; you reply with a UPI or Razorpay payment link | Free | First weeks, low volume |
| `razorpay` | Real checkout with UPI, cards, netbanking, wallets | Razorpay’s per-transaction fee (about 2% on the standard plan, no setup or annual fee; check razorpay.com/pricing) | Launch onwards |

For `razorpay`:
1. Create and verify a Razorpay account (KYC needs your company PAN, GST, bank details, and live policy pages: this site already has them).
2. In Netlify → *Site settings → Environment variables*, add `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET`.
3. Put the **public** key id in `site.yaml` → `checkout.razorpay_key_id` and set `mode: razorpay`.

Prices are always re-checked on the server (`netlify/functions/create-order.mjs` reads `products.json`), so nobody can change a price in their browser. Payments are verified by signature in `verify-payment.mjs`.

## What’s inside

```
src/
  _data/        site.yaml (settings), themes, nav, faqs
  _includes/    page layouts and shared parts (header, footer, cards, bag)
  puzzles/      one Markdown file per puzzle
  ages/         one Markdown file per age group
  pages/        shipping, returns, privacy, terms, safety, contact, help
  assets/       css, js, fonts (self-hosted, no Google tracking), images, app icons
  admin/        visual content editor
netlify/functions/  create-order and verify-payment (Razorpay)
scripts/        screen-size and checkout tests
```

Also included: installable app (PWA manifest, offline page, service worker), search-engine data (Product, Organization and FAQ structured data, sitemap, robots.txt, share images), accessible menus and dialogs, keyboard support, reduced-motion support, and cookie-free analytics hooks (Cloudflare Web Analytics or Umami).
