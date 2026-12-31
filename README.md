# daniel-lu.com

My personal site. Plain HTML and CSS, no build step, served by GitHub Pages.

- `index.html`, `work.html`, `projects.html`, `how-i-work.html`, `about.html`
- `sourcing-desk.html` is the clickable demo under Projects; its code is in `scripts/sourcing-desk/`
- `fields/` is One project per field: 15 pages, with seven playable builds in `fields/play/`
- `styles/style.css` holds everything, including dark mode
- `CNAME` sets the custom domain

To change the site, edit the HTML and push to `main`.

## What runs here
- **Daily check** (`.github/workflows/daily.yml`, 8:47 AM Pacific): tests every link, the certificate, and the sitemap, and opens an issue when something is wrong. By hand: `python3 scripts/daily-check.py`.
- **Privacy guard** (`.github/workflows/privacy-guard.yml`, on every push and pull request): fails if a file in `system/data/` isn't encrypted, or a public page holds a private email address, a phone number, or (on the main pages) a dollar amount. Home base also runs it before it sends anything. By hand: `node scripts/privacy-guard.mjs`.
- `system/data/` is written by scripts and encrypted. Don't edit it by hand.
