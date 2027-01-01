// Checks the committed data, so a bad download fails the run instead of reaching the site.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { KNOWN_LINKS } from '../scripts/known-links.mjs';
import { compare, groupPeriods, HISTORY_FILES, historyFile, toSnapshot } from '../site/js/compare.js';

const read = async (path) => JSON.parse(await readFile(new URL(`../site/data/${path}`, import.meta.url), 'utf8'));
const index = await read('index.json');
const load = async (month) => toSnapshot(await read(`snapshots/${month}.json`), index.alias);

test('every snapshot is plausible', async () => {
  for (const { month, date, count } of index.months) {
    const raw = await read(`snapshots/${month}.json`);
    assert.ok(date.startsWith(month), `${month} holds data of ${date}`);
    const merged = raw.holdings.length - count;
    const reviewed = KNOWN_LINKS.filter((pair) => pair.every((isin) => raw.holdings.some((r) => r[0] === isin))).length;
    assert.equal(merged, reviewed, `${month}: stocks share an id without being a known link`);
    const total = raw.holdings.reduce((sum, r) => sum + r[5], 0);
    assert.ok(total > 97 && total < 101, `${month}: weights add up to ${total}`);
  }
});

test('the number of stocks adds up from month to month', () => {
  index.months.slice(1).forEach((m, i) => {
    assert.equal(index.months[i].count + m.joined.length - m.left.length, m.count, m.month);
  });
});

test('no month replaces an implausible share of the index', () => {
  for (const m of index.months) {
    const gap = m.month === '2017-07'; // covers seven months
    assert.ok(Math.max(m.joined.length, m.left.length) < (gap ? 120 : 80), `${m.month}: +${m.joined.length} -${m.left.length}`);
  }
});

test('yearly bars match a direct comparison of their snapshots', async () => {
  for (const { key, from, to, joined, left } of groupPeriods(index.months, 'year')) {
    const direct = compare(await load(from), await load(to));
    assert.deepEqual([direct.joined.length, direct.left.length], [joined, left], key);
  }
});

test('stock histories hold exactly what the snapshots hold', async () => {
  const files = await Promise.all(Array.from({ length: HISTORY_FILES }, (_, i) => read(`history/${i}.json`)));
  files.forEach((file, i) => Object.keys(file).forEach((id) => assert.equal(historyFile(id), `${i}.json`)));
  const histories = Object.entries(Object.assign({}, ...files));
  for (const [m, { month, count }] of index.months.entries()) {
    const { stocks } = await load(month);
    const held = histories.filter(([, history]) => history.weights[m] !== null);
    assert.equal(held.length, count, month);
    for (const [id, { weights, ranks }] of held) {
      assert.ok(Math.abs(weights[m] - stocks.get(id).weight) < 1e-5 && ranks[m] === stocks.get(id).rank, `${month} ${id}`);
    }
  }
});

test('Google becoming Alphabet is not a change', () => {
  const october = index.months.find((m) => m.month === '2015-10');
  assert.ok(!october.joined.includes('US02079K3059') && !october.left.includes('US38259P5089'));
});
