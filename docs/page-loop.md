# How we make each Cookie Away page

Every new page or section on cookieaway.com goes through this loop (the `page-loop` skill) before Noel sees it. If the copy is in place and the page renders, that does not make it done. The gate is a list of concrete defects taken from screenshots.

The look lives in `site/styleguide.html` and `site/styles/` (tokens, components, home). This file covers the order of work and the writing rules specific to Cookie Away.

## 1. Before building
- **Readers:** people tired of clicking cookie banners, mostly in Europe, who search in plain words ("can Chrome reject cookie banners", "extension that says no to cookies"). Some arrive comparing us with other banner extensions.
- **Search data:** Google Search Console (domain property) and Bing Webmaster Tools, Search Performance → Keywords. Bing shows the long-tail queries; Google mostly anonymises them.
- **Structure source:** plain HTML in `site/`, no build step. `benchmarks.html` is generated from `benchmarks.template.html` + `data/benchmarks.json`; `scripts/build-benchmarks.py` also fills every `data-bench` number on the other pages. Never edit those numbers by hand.
- **Fact sources:** the extension code (`content/`, `background/`, `options/`), `data/benchmarks.json`, the Chrome Web Store listing, GitHub issues. Claims about other browsers or extensions need a source checked on the day (their own listing or docs). No source, no claim.

## 2. Writing
- Plain, friendly, British English, short sentences. Kooky is the mascot; jokes are light and never at the reader's expense.
- Pages that answer a search question open with the answer in 40 to 70 words that names Cookie Away, then a visible FAQ that matches the FAQPage JSON-LD word for word.
- Say what we measured, with the date of the test run. Never "blocks all banners" or "works everywhere": it doesn't, and the results page shows the misses.
- Name other extensions only to state what their own listing says, without judging them.
- Apply the `human-writing` skill.

## 3. Compliance
- The site sets no cookies and loads nothing third-party (CSP in `site/vercel.json`). Keep it that way.
- No user counts, ratings or testimonials unless they come from the Chrome Web Store on the day.

## 4. Layout
- One pink primary button (`ca-btn`) per view; secondary actions use `ca-btn--line`.
- Sections alternate background (default, `ca-white`, `ca-ink`, `ca-pinkband`); reuse `h-sec`, `h-head`, `h-cards`, `h-split`, `ca-card`, `ca-statcard`, `ca-steps`, `ca-faq`.
- New patterns go in `styles/home.css` (layout) or `components.css` (components) and get added to the style sheet.
- Respect `prefers-reduced-motion` for anything animated.

## 5. The audit loop
1. `python3 site/scripts/serve.py` (http://127.0.0.1:4340/). Stop it when done.
2. Screenshot every section at 1440 and 390 wide, scrolling each into view first (cards reveal on scroll).
3. List concrete defects (see the `page-loop` skill).
4. Check the facts and the FAQ/JSON-LD match.
5. Check structure: one H1, title, meta description, canonical, JSON-LD (FAQPage, BreadcrumbList), internal links, sitemap entry with `lastmod`, footer link.
6. Fix, re-screenshot, repeat until the list is empty. Deploy (`vercel deploy --prod` from `site/`) only when Noel says so.
