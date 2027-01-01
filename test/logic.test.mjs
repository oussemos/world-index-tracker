import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { compare, groupPeriods, netChanges, spells, toSnapshot } from '../site/js/compare.js';
import { combineClasses, companyKey, linkIsins } from '../scripts/identity.mjs';
import { insertFigures, keyFigures } from '../scripts/readme.mjs';
import { stampPage } from '../scripts/stamp.mjs';
import { datesToTry, monthRange, parseHoldings } from '../scripts/holdings.mjs';

const row = (isin, ticker, name, weight = 1, country = 'United States') => [isin, ticker, name, 'Energy', country, weight];

test('compare reports joiners, leavers and weight changes', () => {
  const from = toSnapshot({ date: 'a', holdings: [row('A', 'A', 'Aa', 3), row('B', 'B', 'Bb', 2)] });
  const to = toSnapshot({ date: 'b', holdings: [row('A', 'A', 'Aa', 4), row('C', 'C', 'Cc', 1)] });
  const { joined, left, moved } = compare(from, to);
  assert.deepEqual(joined.map((s) => s.id), ['C']);
  assert.deepEqual(left.map((s) => s.id), ['B']);
  assert.deepEqual(moved.map((s) => [s.id, s.change]), [['A', 1]]);
});

test('a stock that joins and leaves within a period cancels out', () => {
  assert.deepEqual(netChanges([{ joined: ['X', 'Y'], left: ['Z'] }, { joined: ['Z'], left: ['X'] }]), { joined: 1, left: 0 });
});

test('spells lists every stay in the index', () => {
  assert.deepEqual(spells([1, 2, null, 3, null, null, 4, 5]), [{ first: 0, last: 1 }, { first: 3, last: 3 }, { first: 6, last: 7 }]);
  assert.deepEqual(spells([null]), []);
});

test('a year compares with the last month of the year before', () => {
  const months = ['2020-11', '2020-12', '2021-01', '2021-02'].map((month) => ({ month, joined: [], left: [] }));
  assert.deepEqual(groupPeriods(months, 'year').map(({ key, from, to }) => [key, from, to]),
    [['2020', '2020-11', '2020-12'], ['2021', '2020-12', '2021-02']]);
});

test('a renamed company with a new ISIN stays the same stock', () => {
  const alias = linkIsins([
    [row('OLD-A', 'GOOGL', 'GOOGLE INC CLASS A'), row('OLD-C', 'GOOG', 'GOOGLE INC CLASS C')],
    [row('NEW-C', 'GOOG', 'ALPHABET INC CLASS C'), row('NEW-A', 'GOOGL', 'ALPHABET INC CLASS A')],
  ]);
  assert.deepEqual(alias, { 'NEW-A': 'OLD-A', 'NEW-C': 'OLD-C' });
});

test('a ticker in another country is another stock', () => {
  assert.deepEqual(linkIsins([[row('A', 'SAN', 'SANOFI', 1, 'France')], [row('B', 'SAN', 'SANTANDER', 1, 'Spain')]]), {});
});

test('securities that were held side by side are never linked', () => {
  const a = row('A', 'AA', 'ALCOA');
  const b = row('B', 'AA', 'ALCOA');
  assert.deepEqual(linkIsins([[a, b], [a], [b]]), {});
});

test('known links are applied even to stocks held side by side, which then count once', () => {
  const holdings = [row('A', 'AA', 'Old', 3), row('C', 'CC', 'Cc', 4), row('B', 'BB', 'New', 2)];
  const alias = linkIsins([holdings], [['A', 'B']]);
  assert.deepEqual(alias, { B: 'A' });
  const { stocks } = toSnapshot({ date: 'a', holdings }, alias);
  assert.deepEqual([...stocks.values()].map((s) => [s.id, s.weight, s.rank]), [['A', 5, 1], ['C', 4, 2]]);
});

test('share classes of one company get one id, also across a renaming', () => {
  const holdings = [
    [row('A1', 'GOOGL', 'GOOGLE INC CLASS A', 2), row('C1', 'GOOG', 'GOOGLE INC CLASS C')],
    [row('A2', 'GOOGL', 'ALPHABET INC CLASS A', 2), row('C2', 'GOOG', 'ALPHABET INC CLASS C')],
  ];
  const alias = combineClasses(holdings, linkIsins(holdings));
  assert.deepEqual(alias, { C1: 'A1', A2: 'A1', C2: 'A1' });
  const { stocks } = toSnapshot({ date: 'b', holdings: holdings[1] }, alias);
  assert.deepEqual([...stocks.values()].map((s) => [s.name, s.ticker, s.weight, s.rank]), [['ALPHABET INC', 'GOOGL, GOOG', 3, 1]]);
});

test('a group and its listed subsidiary are different companies', () => {
  assert.notEqual(companyKey('SOFTBANK GROUP CORP'), companyKey('SOFTBANK CORP'));
  assert.notEqual(companyKey('HEINEKEN NV'), companyKey('HEINEKEN HOLDING NV'));
  assert.equal(companyKey('BMW PREF AG'), companyKey('BMW AG'));
});

test('month helpers', () => {
  assert.deepEqual(monthRange('2020-11', '2021-02'), ['2020-11', '2020-12', '2021-01', '2021-02']);
  assert.deepEqual(datesToTry('2026-05', '2027-01-01').slice(0, 2), ['2026-05-29', '2026-05-28']);
  assert.deepEqual(datesToTry('2027-01', '2027-01-04'), ['2027-01-04', '2027-01-01']);
});

const response = (date, n, extra = {}) => {
  const fill = (fn) => ({ value: Array.from({ length: n }, (_, i) => fn(i)) });
  return { componentsByNameMap: { holdings: { containersByNameMap: { all: { dataPointsByNameMap: {
    asOfDate: { value: date }, isin: fill((i) => `I${i}`), assetClass: fill((i) => (i === 0 ? 'Cash' : 'Equity')),
    ticker: fill(() => 'T'), issueName: fill(() => 'N'), sectorName: fill(() => 'S'), countryOfRisk: fill(() => 'C'),
    holdingPercent: fill((i) => i / 1000), ...extra,
  } } } } } };
};

test('parseHoldings keeps equities, heaviest first, and rejects bad responses', () => {
  const rows = parseHoldings(response(20261230, 1000), '2026-12-30');
  assert.equal(rows.length, 999);
  assert.equal(rows[0][0], 'I999');
  assert.equal(parseHoldings(response(20261230, 0), '2026-12-30'), null);
  assert.equal(parseHoldings(response(20261229, 1000), '2026-12-30'), null, 'data of another day');
  assert.throws(() => parseHoldings(response(20261230, 50), '2026-12-30'), /only 49 stocks/);
});

test('stamping gives the stylesheet and every script a versioned address', async () => {
  const html = await readFile(new URL('../site/index.html', import.meta.url), 'utf8');
  const page = stampPage(html, { 'styles.css': 'a', 'js/app.js': 'b', 'js/dom.js': 'c' });
  assert.ok(page.includes('href="styles.css?v=a"') && page.includes('src="js/app.js?v=b"'));
  assert.ok(page.includes('"./js/dom.js":"./js/dom.js?v=c"'));
  assert.ok(page.indexOf('importmap') < page.indexOf('type="module"'), 'the import map must come first');
  assert.throws(() => stampPage(page, { 'styles.css': 'a', 'js/app.js': 'b' }), /exactly one/);
});

test('README figures cover the last 12 months and replace the previous ones', () => {
  const months = Array.from({ length: 14 }, (_, i) => ({
    month: `${2020 + Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, '0')}`, joined: [`J${i}`], left: [], top10: 10, us: 60, count: 1234,
  }));
  const figures = keyFigures(months, { first: 'A', last: 'B' });
  assert.ok(figures.includes('In the 12 months to February 2021, 12 companies joined and 0 left.'));
  const empty = 'a\n<!-- figures:start (written by scripts/build.mjs) -->\n<!-- figures:end -->\nb';
  const once = insertFigures(empty, figures);
  assert.ok(once.startsWith('a\n') && once.endsWith('\nb') && once.includes('| Stocks in the index | 1,234 | 1,234 |'));
  assert.equal(insertFigures(once, figures), once);
  assert.throws(() => insertFigures('no markers', figures), /markers/);
});
