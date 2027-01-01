# World Index Tracker

See which companies are in the MSCI World index, which is the largest, and who joined or left, every month since December 2014.

### **[Open the site →](https://oussemos.github.io/world-index-tracker/)**

<a href="https://oussemos.github.io/world-index-tracker/">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/screenshot-dark.png">
    <img src="docs/screenshot-light.png" alt="The site: the largest company today, every company that has been number one, and how concentrated the index is">
  </picture>
</a>

## The index at a glance

<!-- figures:start (written by scripts/build.mjs) -->
| | December 2014 | December 2026 |
|---|---|---|
| Largest company | APPLE | APPLE |
| Weight of the 10 largest companies | 9.8% | 26.9% |
| Weight of US companies | 58.3% | 72.6% |
| Stocks in the index | 1,579 | 1,210 |

In the 12 months to December 2026, 49 companies joined and 154 left.
<!-- figures:end -->

## What you can do

- **See who leads the index**, and every company that has been number one.
- **See who joined and who left**, by month or by year.
- **Compare any two months:** top 10, biggest weight changes, sectors and countries.
- **Open any company** to see its weight and rank over time, even if it has left the index.
- **Share what you see:** the address of the page keeps the period or company you chose.

## Use the data

The monthly lists are plain JSON files. You can load them from any program or web page, without a key.

| File | Content |
|---|---|
| [`data/snapshots/2026-12.json`](https://oussemos.github.io/world-index-tracker/data/snapshots/2026-12.json) | Every stock at the end of a month, heaviest first: ISIN, ticker, name, sector, country, weight in % |
| [`data/index.json`](https://oussemos.github.io/world-index-tracker/data/index.json) | One entry per month: number of stocks and companies, largest company, weight of the top 10 and of the US, who joined and left |

This Python example lists who joined and left in 2026:

```python
import json
from urllib.request import urlopen

BASE = "https://oussemos.github.io/world-index-tracker/data"

def load(path):
    return json.load(urlopen(f"{BASE}/{path}"))

alias = load("index.json")["alias"]  # old and new ISINs, and share classes, of one company

def companies(month):
    holdings = load(f"snapshots/{month}.json")["holdings"]
    return {alias.get(isin, isin): name for isin, ticker, name, sector, country, weight in holdings}

before, after = companies("2025-12"), companies("2026-12")
print("Joined:", [after[id] for id in after.keys() - before.keys()])
print("Left:", [before[id] for id in before.keys() - after.keys()])
```

The file format may change. If you depend on it, keep your own copy.

## How accurate it is

I found no free official history of the index members, so this uses the holdings of the iShares Core MSCI World UCITS ETF (SWDA / EUNL), a fund that owns nearly every stock in the index.

- **It is a close stand-in, not the official list.** For the November 2026 review, MSCI reported 42 deletions and this data shows 41. Small stocks can be missing or move slightly early or late, more so before mid-2017. Short-lived lines, such as rights the fund receives when a company raises money, are left out.
- **January to June 2017 is missing** at iShares. Those changes are counted in July 2017.
- **Share classes are combined.** Alphabet A and C count as one company. MSCI counts them separately.
- **A renamed company stays the same company.** Google becoming Alphabet is not counted as one leaving and one joining, even though the ISIN changed. When the name, ticker and ISIN all change at once, a person has to confirm it. Until then the company shows as left and joined.

Found a mistake? [Open an issue](https://github.com/oussemos/world-index-tracker/issues).

## Run your own copy

You need [Node](https://nodejs.org) 24 or newer, and Python 3 for the local web server. There is nothing to install.

```sh
git clone https://github.com/oussemos/world-index-tracker
cd world-index-tracker
npm start        # site on http://localhost:8000
npm run update   # download new holdings and rebuild the data
npm test         # test the code and the stored data
```

To publish your copy, set **Settings → Pages → Source** to **GitHub Actions**, then push to `main`.

<details>
<summary><b>How it works</b></summary>

[`update.yml`](.github/workflows/update.yml) is scheduled every Tuesday. It refreshes the current and previous month, downloads any missing month, tests the data, commits what changed and publishes the site. If a company that left and one that joined look like the same company, it [opens an issue](https://github.com/oussemos/world-index-tracker/issues) that asks whether to link them.

MSCI reviews the index in February, May, August and November. Those months average about 37 joiners and leavers, other months about 5, so one list per month is enough.

The download address is the one the iShares website uses itself. It is not a documented API and may change. The workflow then fails and the site keeps the last good data.

| Path | Content |
|---|---|
| `scripts/fetch.mjs` | Downloads holdings into `site/data/snapshots/` |
| `scripts/build.mjs` | Derives `site/data/index.json`, the history of each company (not committed) and the figures in this README |
| `scripts/identity.mjs` | Recognises a company across new ISINs and share classes |
| `scripts/known-links.mjs` | Companies whose name and ticker changed at once, such as Priceline to Booking. Add missing ones here |
| `scripts/renames.mjs` | Spots possible renames, mainly by the number of shares the fund holds, and opens the issues |
| `scripts/stamp.mjs` | Before publishing, gives changed styles and scripts a new address so browsers never mix versions |
| `data/shares/` | The number of shares the fund holds of each stock, used to spot renames |
| `site/` | The website: plain HTML, CSS and JavaScript |
| `site/js/i18n.js` | All text in both languages |
| `test/` | Tests for the code and for the stored data |

</details>

## Licence

The code is under the [MIT licence](LICENSE): you can use, change and share it if you keep the copyright notice.

The licence does not cover the holdings data, which comes from iShares. Check the iShares and MSCI terms before you redistribute it.

This project is not affiliated with MSCI or BlackRock, and nothing here is investment advice.
