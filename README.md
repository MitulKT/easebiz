# EaseBiz website (v3)

Partner-led leadership hiring and HR consulting site for **www.ease.biz**, plus the job board for **jobs.ease.biz**.
Plain HTML/CSS/JS: no framework, nothing to install. Hosted on **Cloudflare Pages + GitHub**.

```
easebiz-website/
├── site/                 ← main website: edit these files directly
│   ├── config.js         ← forms endpoint, Turnstile key, GA4 ID
│   ├── css/site.css      ← all styling (brand colours at the top)
│   ├── js/site.js        ← menus, animations, forms, consent
│   ├── js/hrcheck.js     ← HR health-check quiz
│   ├── brand/            ← logos, icons, og-image
│   ├── images/           ← EMPTY: copy the old ease.biz /images/ folder here before go-live
│   └── <page>/index.html ← 21 pages + 404.html
├── jobs/                 ← job board (jobs.ease.biz), same design system
├── config/               ← _headers and _redirects (301s from the old ease.biz URLs)
├── apps-script/Code.gs   ← Google Apps Script that turns form posts into emails + a Sheet
└── build.py              ← adds/removes the test-site bits; no other processing
```

## Pages
`/` · `/leadership-hiring/` · `/hr-consulting/` · `/scale-up-hiring/` · `/results/` · `/how-we-work/` · `/about/` · `/contact/` · `/careers/` · `/gujarat/` · `/pan-india/` · `/hr-health-check/` · `/resources/cxo-hiring-checklist/` · `/insights/` + 6 articles · `/privacy/` · `404`

## Editing
- Change text in the page's `index.html` and push. The header and footer are repeated on every page, so a menu change means a find-and-replace across `site/**/index.html`.
- After editing CSS or JS, bump `?v=3` → `?v=4` in every page so browsers fetch the new file (they're cached for a year).
- New article: copy an `insights/<article>/` folder, edit it, and add a card to `insights/index.html`.

## Cloudflare Pages setup (three projects, one repo)

| Project | Domain | Build command | Output dir | Variables |
|---|---|---|---|---|
| `easebiz-staging` | easebizhr.in | `python3 build.py` | `public` | `EB_SITE=site`, `EB_ENV=staging` |
| `easebiz-prod` | www.ease.biz, ease.biz | `python3 build.py` | `public` | `EB_SITE=site`, `EB_ENV=prod` |
| `easebiz-jobs` | jobs.ease.biz | `python3 build.py` | `public` | `EB_SITE=jobs`, `EB_ENV=prod` (or `staging`) |

Staging builds add the orange TEST SITE bar, `noindex` on every page, a block-all `robots.txt`, an `X-Robots-Tag` header, and load `/images/` from www.ease.biz. Prod builds write an open `robots.txt` and `sitemap.xml`.

Every `git push` to `main` redeploys all three. Pull requests get their own preview URL.

**Note:** the current `easebiz-test` and `easebiz-jobs-test` projects are upload-only and can't be linked to Git. Create the new staging project, move the `easebizhr.in` custom domain to it, then delete the old one.

## Forms → email
1. Sign in to Google as **mitul@ease.biz** → script.google.com → New project → paste `apps-script/Code.gs`.
2. Deploy → New deployment → Web app → *Execute as: Me*, *Who has access: Anyone* → copy the `/exec` URL.
3. Paste it into `endpoint` in `site/config.js` **and** `jobs/config.js`, then push.
4. In Gmail for mitul@, add grow@ and hrbp@ as **Send mail as** aliases so auto-replies go out from them.
5. Optional: add the Turnstile secret key as the `TURNSTILE_SECRET` script property, and put the real site key in `config.js`.

Routing: recruitment forms → grow@ · HR consulting forms → hrbp@ · careers and job applications → hr@ · mitul@ CC'd on everything. Every lead is also logged to a Google Sheet ("EaseBiz website leads"), and CVs/JDs are saved to a Drive folder.

Without an endpoint, forms show "Demo mode" and send nothing.

## Before go-live on www.ease.biz (with the developer)
- [ ] Copy the old `/images/` folder from cPanel into `site/images/` (partner photos, client logos, gallery)
- [ ] Forms endpoint set and tested (one test per form type)
- [ ] Real Turnstile keys and the GA4 ID in `config.js`
- [ ] Confirm the stats (750+ clients, 2,000+ placements, 85% retention, 16-day average close)
- [ ] Add ease.biz to Cloudflare: check **all** MX/SPF/DKIM/DMARC records were imported and set them to *DNS only* before switching nameservers; send a test email after
- [ ] Keep cPanel hosting for 30 days as a fallback
- [ ] Google Search Console: add the property, submit `/sitemap.xml`, check the old URLs redirect

## Local preview
```
python3 build.py site staging && cd public && python3 -m http.server 8000
```
