# World Index Tracker

Tracks which stocks are in the MSCI World index: the number one, who joined, who left, and how any two months compare, and the history of each stock. Monthly data since December 2014.

## Run it locally

Needs Node 22 or newer. There is nothing to install.

```sh
npm start        # site on http://localhost:8000
npm run update   # download new holdings and rebuild the index
npm test         # test the logic and the stored data
```

## Publish it

1. In the repository, open **Settings → Pages** and set **Source** to **GitHub Actions**.
2. Push to `main`, or start the workflow by hand from the **Actions** tab.

GitHub Pages needs a public repository or a paid plan. A published site is public even if the repository is private.

## How it updates

`.github/workflows/update.yml` runs every Tuesday. It refreshes the current and previous month, downloads any month that is missing, tests the data, commits it if something changed, and publishes the site. Each month keeps its last trading day.

MSCI reviews the index in February, May, August and November. Those months average about 41 joiners and leavers, other months about 9, so monthly history is enough. The weekly run only keeps the running month fresh.

## Where the data comes from

MSCI does not publish free historical constituent lists. This uses the daily holdings of the iShares Core MSCI World UCITS ETF (SWDA / EUNL), which holds nearly every stock in the index.

- **It is a close stand-in, not the official list.** Small stocks can be missing or move slightly early or late, more so before mid-2017, and temporary share lines from takeovers or rights issues can appear with a tiny weight. For the November 2026 review, MSCI reported 42 deletions and this data shows 41.
- **January to June 2017 is missing** at iShares. Those changes are counted in July 2017.
- **New ISINs are linked.** After a split, renaming or change of legal seat, a stock gets a new ISIN. `scripts/identity.mjs` links them by ticker and name, so Google becoming Alphabet is not a change. When both changed at once (Priceline to Booking), add the pair to `scripts/known-links.mjs`.
- **The download address is the one the iShares website uses itself.** It is not a documented API and may change. The workflow then fails and the site keeps the last good data.
- Check the iShares and MSCI terms before redistributing the data.

## Files

| Path | Content |
|---|---|
| `scripts/fetch.mjs` | Downloads holdings into `site/data/snapshots/YYYY-MM.json` |
| `scripts/build.mjs` | Derives `site/data/index.json` and the per-stock files in `site/data/history/` from the snapshots. The latter are not committed |
| `site/` | The website: plain HTML, CSS and JavaScript, no build step |
| `test/` | Tests for the logic and for the stored data |
