// Pure comparison logic, shared by the page, the build script and the tests.
// A snapshot holds companies: a Map of id -> { id, rank, ticker, name, sector, country, weight, classes }.
// `classes` lists the company's shares in the index, heaviest first. Most have one.

// "ALPHABET CLASS A" -> "ALPHABET", for companies whose share classes are combined.
const withoutClass = (name) =>
  name.replace(/[ -]+((CLASS|SERIES|SER)( [A-Z])?|[ABCKR])$|\b(NON-VOTING |PS )?(PREF|PAR)\b|\b(CLASS|SERIES) [A-Z]\b/g, ' ').replace(/\s+/g, ' ').trim();

export function toSnapshot({ date, holdings }, alias = {}) {
  const stocks = new Map();
  for (const [isin, ticker, name, sector, country, weight] of holdings) {
    const id = alias[isin] ?? isin;
    if (!stocks.has(id)) {
      stocks.set(id, {
        id, name, country, weight: 0, classes: [],
        // The sector was widened and renamed in 2018.
        sector: sector === 'Telecommunications' ? 'Communication' : sector,
      });
    }
    const stock = stocks.get(id);
    stock.weight += weight;
    stock.classes.push({ isin, ticker, name, weight });
  }
  for (const stock of stocks.values()) {
    stock.ticker = stock.classes.map((c) => c.ticker).filter(Boolean).join(', ');
    if (stock.classes.length > 1) stock.name = withoutClass(stock.name);
  }
  const ranked = [...stocks.values()].sort(byWeight);
  ranked.forEach((stock, i) => { stock.rank = i + 1; });
  return { date, stocks: new Map(ranked.map((stock) => [stock.id, stock])) };
}

const byWeight = (a, b) => b.weight - a.weight;

// What changed between two snapshots.
export function compare(from, to) {
  const joined = [...to.stocks.values()].filter((s) => !from.stocks.has(s.id)).sort(byWeight);
  const left = [...from.stocks.values()].filter((s) => !to.stocks.has(s.id)).sort(byWeight);
  const moved = [...to.stocks.values()]
    .filter((s) => from.stocks.has(s.id))
    .map((s) => ({ ...s, before: from.stocks.get(s.id), change: s.weight - from.stocks.get(s.id).weight }))
    .sort((a, b) => b.change - a.change);
  return { joined, left, moved };
}

// Net joiners and leavers over consecutive months: a stock that came and went cancels out.
export function netChanges(months) {
  const joined = new Set();
  const left = new Set();
  for (const month of months) {
    for (const id of month.joined) if (!left.delete(id)) joined.add(id);
    for (const id of month.left) if (!joined.delete(id)) left.add(id);
  }
  return { joined: joined.size, left: left.size };
}

// Groups months into the bars of the changes chart. `from` and `to` are the snapshots
// to compare to see exactly that bar's stocks.
export function groupPeriods(months, unit) {
  const steps = months.slice(1).map((m, i) => ({ ...m, previous: months[i].month }));
  if (unit === 'month') {
    return steps.map((m) => ({
      key: m.month, from: m.previous, to: m.month, joined: m.joined.length, left: m.left.length,
    }));
  }
  return [...Map.groupBy(steps, (m) => m.month.slice(0, 4))].map(([year, group]) => ({
    key: year, from: group[0].previous, to: group.at(-1).month, ...netChanges(group),
  }));
}

// Total weight per sector or country.
export function weightsBy(snapshot, field) {
  const weights = new Map();
  for (const stock of snapshot.stocks.values()) {
    weights.set(stock[field], (weights.get(stock[field]) ?? 0) + stock.weight);
  }
  return weights;
}

// Histories are spread over a fixed number of files, so opening one stock loads little.
export const HISTORY_FILES = 64;
export function historyFile(id) {
  let hash = 0;
  for (const char of id) hash = (hash * 31 + char.charCodeAt(0)) % 65521;
  return `${hash % HISTORY_FILES}.json`;
}

// The spells a stock spent in the index, as indexes of its first and last month.
export function spells(values) {
  const found = [];
  values.forEach((value, i) => {
    if (value === null) return;
    if (i > 0 && values[i - 1] !== null) found.at(-1).last = i;
    else found.push({ first: i, last: i });
  });
  return found;
}
