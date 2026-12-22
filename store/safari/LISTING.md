# Mac App Store listing (Safari)

App Store Connect → Apps → Cookie Away (Apple ID 6841988925), macOS. Build and upload with `sh scripts/safari-release.sh`. Screenshots: `node store/safari/shots.mjs` (see its header), output `store/safari/mac-1…4.png` at 2880×1800.

**Name:** Cookie Away
**Subtitle (30):** Rejects cookie banners for you
**Category:** Productivity (secondary: Utilities)
**Price:** Free · **Availability:** all countries

_App Review 2.3.7 (22 Dec 2026): no price words ("free") in screenshots or promotional text; the description may mention it._
**Privacy:** Data Not Collected
**Privacy policy URL:** https://github.com/upstrategylab/cookie-away/blob/main/PRIVACY.md
**Support URL:** https://github.com/upstrategylab/cookie-away/issues
**Marketing URL:** https://www.cookieaway.com
**Copyright:** 2026 Upstrat Lab AB

**Promotional text (170):**
Cookie Away clicks Reject on cookie banners for you, even when it’s hidden behind a settings screen. Open source, and your settings never leave your Mac.

**Keywords (100):**
cookie,cookies,banner,consent,reject,gdpr,privacy,popup,blocker,decline,tracking,notice,safari

**Description:**
```
Tired of clicking through a cookie banner on every site just to read the page? Cookie Away is a Safari extension that says no for you, automatically.

When a page shows a consent banner, Cookie Away finds it and clicks the reject option. If there isn’t one (common on news sites), it opens the settings, switches off whatever is still on, and saves. If even that fails, it leaves the banner for you, or accepts it if you’d rather not see it at all. You choose.

How it finds banners
• Dedicated rules for 27 of the most widely used consent tools
• For everything else, it recognises consent banners by their wording, in about 20 languages

Careful by design
• It checks that every click actually closed the banner
• It never clicks a link that takes you to another page, and never pays to get past a pay-or-accept wall
• If a banner keeps coming back, it pauses on that site for 24 hours instead of looping
• Turn it off for any site from the toolbar popup

Private
No account, no server, no analytics. Your settings stay on your Mac. An optional feature, Jev, can read banners Cookie Away doesn’t recognise; it’s off by default and only works with your own TypeSafe API key.

Getting started
Open Cookie Away once, then turn it on in Safari → Settings → Extensions and allow it on all websites.

Open source under the MIT licence: github.com/upstrategylab/cookie-away
Found a banner it can’t handle? Use Report in the popup and we’ll add the site.
```

**App Review notes:**
```
Cookie Away is a Safari web extension with no account or login. To test: open the app once, enable "Cookie Away" in Safari → Settings → Extensions and allow it on all websites, then visit a site with a cookie banner (for example https://www.theguardian.com or https://www.bbc.co.uk from the EU/UK, or https://www.dr.dk). The banner is rejected automatically and the toolbar popup shows what was done. The optional "Jev" feature is off by default and needs the user's own TypeSafe API key; without it, nothing leaves the device.
```
