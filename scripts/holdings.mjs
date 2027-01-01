// Pure helpers for fetch.mjs: no network, no disk.

// Before this month the fund was still moving from holding other ETFs to holding the stocks
// themselves, so its changes say nothing about the index.
export const FIRST_MONTH = '2014-12';

// iShares publishes no holdings for these months.
export const MISSING_MONTHS = new Set(['2017-01', '2017-02', '2017-03', '2017-04', '2017-05', '2017-06']);

// The index has had between 1,200 and 1,650 stocks. A much smaller response is broken,
// and storing it would show up on the site as hundreds of stocks leaving the index.
const MIN_STOCKS = 800;

// Lines the fund holds for a few weeks while a company raises money, pays a dividend in shares
// or returns capital: rights, redemption shares, placements, warrants. They are not members of
// the index. Spanish rights always have an ISIN that starts with ES06.
const TEMPORARY = /\b(RIGHTS?|RTS|DERECHOS|NILL? PAID|ENTITL\w*|REDEMPTION|RFD|PRIVATE (PLACEMENT|INSTI\w*)|INSTITUTIONAL ENT\w*|WARRAN\w*|CONTRA|DUMMY|COUPON|RED PREF|C-? SHARES?)\b/;

export const isTemporary = (isin, name) => isin.startsWith('ES06') || TEMPORARY.test(name.toUpperCase());

export function monthRange(from, to) {
  const months = [];
  let [year, month] = from.split('-').map(Number);
  for (;;) {
    const key = `${year}-${String(month).padStart(2, '0')}`;
    if (key > to) return months;
    months.push(key);
    if (++month > 12) { month = 1; year++; }
  }
}

// Weekdays of the month, latest first, never in the future.
export function datesToTry(month, today) {
  const [year, m] = month.split('-').map(Number);
  const dates = [];
  for (let day = new Date(Date.UTC(year, m, 0)); day.getUTCMonth() === m - 1; day.setUTCDate(day.getUTCDate() - 1)) {
    const iso = day.toISOString().slice(0, 10);
    if (iso <= today && day.getUTCDay() % 6 !== 0) dates.push(iso);
  }
  return dates.slice(0, 12);
}

// Returns [[isin, ticker, name, sector, country, weight, shares held], ...] by descending weight,
// or null when the fund published nothing for that date.
// iShares now and then leaves out an ISIN. `knownIsins` ({ 'ticker|country': isin }, from the
// months around it) fills the gap, or the stock would seem to leave and come back.
export function parseHoldings(response, date, knownIsins = {}) {
  const points = response.componentsByNameMap.holdings.containersByNameMap.all.dataPointsByNameMap;
  const column = (name) => points[name]?.value ?? [];
  const isins = column('isin');
  if (isins.length === 0) return null;
  // For dates it does not know, the API may answer with another day's data.
  const served = String(points.asOfDate.value);
  if (served !== date.replaceAll('-', '')) return null;

  const [assetClass, ticker, name, sector, country, weight, shares] =
    ['assetClass', 'ticker', 'issueName', 'sectorName', 'countryOfRisk', 'holdingPercent', 'unitsHeld'].map(column);

  const byIsin = new Map();
  isins.forEach((published, i) => {
    const isin = published || knownIsins[`${ticker[i]}|${country[i]}`];
    if (assetClass[i] !== 'Equity' || !isin || !(weight[i] > 0) || isTemporary(isin, name[i] ?? '')) return;
    const held = Math.round(shares[i] ?? 0);
    const seen = byIsin.get(isin);
    if (seen) { seen[5] += weight[i]; seen[6] += held; }
    else byIsin.set(isin, [isin, ticker[i] ?? '', name[i] ?? isin, sector[i] ?? '', country[i] ?? '', weight[i], held]);
  });
  const holdings = [...byIsin.values()].sort((a, b) => b[5] - a[5] || (a[0] < b[0] ? -1 : 1));
  if (holdings.length < MIN_STOCKS) throw new Error(`only ${holdings.length} stocks in the response`);
  return holdings.map((row) => [...row.slice(0, 5), Number(row[5].toFixed(5)), row[6]]);
}

// One stock per line keeps git diffs readable.
export function serialiseSnapshot({ date, holdings }) {
  return `{"date":"${date}","holdings":[\n${holdings.map((row) => JSON.stringify(row.slice(0, 6))).join(',\n')}\n]}\n`;
}

// Kept apart from the snapshots: only renames.mjs needs them, so visitors need not load them.
export function serialiseShares({ holdings }) {
  return `{\n${holdings.map((row) => `"${row[0]}":${row[6]}`).sort().join(',\n')}\n}\n`;
}
