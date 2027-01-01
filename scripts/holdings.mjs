// Pure helpers for fetch.mjs: no network, no disk.

// Before this month the fund was still moving from holding other ETFs to holding the stocks
// themselves, so its changes say nothing about the index.
export const FIRST_MONTH = '2014-12';

// iShares publishes no holdings for these months.
export const MISSING_MONTHS = new Set(['2017-01', '2017-02', '2017-03', '2017-04', '2017-05', '2017-06']);

// The index has had between 1,200 and 1,650 stocks. A much smaller response is broken,
// and storing it would show up on the site as hundreds of stocks leaving the index.
const MIN_STOCKS = 800;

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

// Returns [[isin, ticker, name, sector, country, weight], ...] by descending weight,
// or null when the fund published nothing for that date.
export function parseHoldings(response, date) {
  const points = response.componentsByNameMap.holdings.containersByNameMap.all.dataPointsByNameMap;
  const column = (name) => points[name]?.value ?? [];
  const isins = column('isin');
  if (isins.length === 0) return null;
  // For dates it does not know, the API may answer with another day's data.
  const served = String(points.asOfDate.value);
  if (served !== date.replaceAll('-', '')) return null;

  const [assetClass, ticker, name, sector, country, weight] =
    ['assetClass', 'ticker', 'issueName', 'sectorName', 'countryOfRisk', 'holdingPercent'].map(column);

  const byIsin = new Map();
  isins.forEach((isin, i) => {
    if (assetClass[i] !== 'Equity' || !isin || !(weight[i] > 0)) return;
    const seen = byIsin.get(isin);
    if (seen) seen[5] += weight[i];
    else byIsin.set(isin, [isin, ticker[i] ?? '', name[i] ?? isin, sector[i] ?? '', country[i] ?? '', weight[i]]);
  });
  const holdings = [...byIsin.values()].sort((a, b) => b[5] - a[5] || (a[0] < b[0] ? -1 : 1));
  if (holdings.length < MIN_STOCKS) throw new Error(`only ${holdings.length} stocks in the response`);
  return holdings.map((row) => [...row.slice(0, 5), Number(row[5].toFixed(5))]);
}

// One stock per line keeps git diffs readable.
export function serialiseSnapshot({ date, holdings }) {
  return `{"date":"${date}","holdings":[\n${holdings.map((row) => JSON.stringify(row)).join(',\n')}\n]}\n`;
}
