// Downloads month-end holdings of the iShares Core MSCI World UCITS ETF (SWDA / EUNL),
// a near-complete physical replica of the MSCI World index, into site/data/snapshots/.
//
//   node scripts/fetch.mjs              fetch missing months, refresh the last two
//   node scripts/fetch.mjs --from 2015-01 --to 2016-12   only look at that range
//
// A month holds the data of its last published trading day, so the running month is
// overwritten on every run until it is complete.
import { mkdir, readdir, writeFile } from 'node:fs/promises';
import { parseArgs } from 'node:util';
import { FIRST_MONTH, MISSING_MONTHS, parseHoldings, monthRange, datesToTry, serialiseSnapshot } from './holdings.mjs';

const OUT = new URL('../site/data/snapshots/', import.meta.url);
const API = 'https://www.blackrock.com/varnish-api/uk-retail01-product-data/product-data/api/v2/get-product-data'
  + '?appType=PRODUCT_PAGE&appSubType=ISHARES&targetSite=ishares-uk&locale=en_GB'
  + '&portfolioId=251882&userType=individual&component=holdings&asOfDate=';
const CONCURRENCY = 4;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function request(date) {
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(API + date.replaceAll('-', ''), {
        headers: { 'User-Agent': 'Mozilla/5.0' },
        signal: AbortSignal.timeout(60_000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } catch (error) {
      if (attempt === 4) throw new Error(`${date}: ${error.message}`);
      await sleep(2000 * attempt);
    }
  }
}

async function fetchMonth(month, today) {
  for (const date of datesToTry(month, today)) {
    const holdings = parseHoldings(await request(date), date);
    if (holdings) return { date, holdings };
  }
  return null;
}

const today = new Date().toISOString().slice(0, 10);
const { values: args } = parseArgs({ options: { from: { type: 'string' }, to: { type: 'string' } } });
const months = monthRange(args.from ?? FIRST_MONTH, args.to ?? today.slice(0, 7));

await mkdir(OUT, { recursive: true });
const have = new Set((await readdir(OUT)).map((file) => file.replace('.json', '')));
const refresh = new Set(monthRange(FIRST_MONTH, today.slice(0, 7)).slice(-2));
const queue = months.filter((month) => !MISSING_MONTHS.has(month) && (!have.has(month) || refresh.has(month)));
const failures = [];

await Promise.all(Array.from({ length: CONCURRENCY }, async () => {
  for (let month; (month = queue.shift()); ) {
    try {
      const snapshot = await fetchMonth(month, today);
      if (snapshot) {
        await writeFile(new URL(`${month}.json`, OUT), serialiseSnapshot(snapshot));
        console.log(`${month}  as of ${snapshot.date}  ${snapshot.holdings.length} stocks`);
      } else if (month === today.slice(0, 7)) {
        console.log(`${month}  nothing published yet`);
      } else {
        failures.push(`${month}: no holdings published`);
      }
    } catch (error) {
      failures.push(`${month}: ${error.message}`);
    }
  }
}));

if (failures.length) {
  console.error(`Failed:\n  ${failures.join('\n  ')}`);
  process.exitCode = 1;
}
