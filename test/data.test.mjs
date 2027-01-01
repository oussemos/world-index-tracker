// Checks the committed data, so a bad download fails the run instead of reaching the site.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { FRENCH_NAMES, TEXT } from '../site/js/i18n.js';
import { isTemporary } from '../scripts/holdings.mjs';
import { compare, groupPeriods, HISTORY_FILES, historyFile, toSnapshot } from '../site/js/compare.js';

const read = async (path) => JSON.parse(await readFile(new URL(`../site/data/${path}`, import.meta.url), 'utf8'));
const index = await read('index.json');
const load = async (month) => toSnapshot(await read(`snapshots/${month}.json`), index.alias);

test('every snapshot is plausible', async () => {
  for (const { month, date, count, companies, top10, us } of index.months) {
    const raw = await read(`snapshots/${month}.json`);
    assert.ok(date.startsWith(month), `${month} holds data of ${date}`);
    assert.equal(count, raw.holdings.length, month);
    assert.ok(count - companies > 0 && count - companies < 40, `${month}: ${count} stocks from ${companies} companies`);
    assert.ok(top10 > 5 && top10 < us && us < 85, `${month}: top 10 ${top10}%, US ${us}%`);
    const total = raw.holdings.reduce((sum, r) => sum + r[5], 0);
    assert.ok(total > 97 && total < 101, `${month}: weights add up to ${total}`);
  }
});

test('the number of companies adds up from month to month', () => {
  index.months.slice(1).forEach((m, i) => {
    assert.equal(index.months[i].companies + m.joined.length - m.left.length, m.companies, m.month);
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
  for (const [m, { month, companies }] of index.months.entries()) {
    const { stocks } = await load(month);
    const held = histories.filter(([, history]) => history.weights[m] !== null);
    assert.equal(held.length, companies, month);
    for (const [id, { weights, ranks }] of held) {
      assert.ok(Math.abs(weights[m] - stocks.get(id).weight) < 1e-5 && ranks[m] === stocks.get(id).rank, `${month} ${id}`);
    }
  }
});

test('Alphabet is one company throughout, under its old and new name', async () => {
  const [a, c] = [index.alias.US02079K3059, index.alias.US02079K1079];
  assert.ok(a && a === c);
  for (const { month, joined, left } of index.months) {
    assert.ok(!joined.includes(a) && !left.includes(a), month);
    const { classes, weight } = (await load(month)).stocks.get(a);
    assert.equal(classes.length, 2, month);
    assert.ok(Math.abs(classes[0].weight + classes[1].weight - weight) < 1e-9, month);
  }
});

test('renamed companies never count as joined or left', async () => {
  const months = new Map(index.months.map((m) => [m.month, m]));
  const same = (isin) => index.alias[isin] ?? isin;
  for (const [month, before, after] of [
    ['2022-01', 'GB00B03MLX29', 'GB00BP6MXD84'], // Shell
    ['2020-05', 'AU000000CTX1', 'AU0000088338'], // Ampol
    ['2020-03', 'IE00B6330302', 'IE00BK9ZQ967'], // Trane
    ['2026-12', 'CA11285B1085', 'CA11284G1081'], // Brookfield Renewable
    ['2026-03', 'GB00BD6K4575', 'GB00BD6K4575'], // Compass, published without its ISIN
  ]) {
    assert.equal(same(before), same(after), month);
    assert.ok(![...months.get(month).joined, ...months.get(month).left].includes(same(after)), month);
  }
  assert.notEqual(same('US45687V1061'), same('IE00B6330302'), 'Ingersoll Rand Inc took the ticker of another company');
});

test('no temporary line is stored, and every stock has a number of shares', async () => {
  for (const { month } of index.months) {
    const { holdings } = await read(`snapshots/${month}.json`);
    const shares = await read(`../../data/shares/${month}.json`);
    assert.equal(Object.keys(shares).length, holdings.length, month);
    for (const [isin, , name] of holdings) assert.ok(shares[isin] > 0 && !isTemporary(isin, name), `${month} ${name}`);
  }
});

test('similar names of different companies stay apart', async () => {
  const names = [...(await load('2026-12')).stocks.values()].map((s) => s.name);
  for (const word of ['SOFTBANK', 'OTSUKA', 'HEINEKEN']) assert.equal(names.filter((n) => n.startsWith(word)).length, 2, word);
});

test('French covers every text, sector and country', async () => {
  assert.deepEqual(Object.keys(TEXT.fr), Object.keys(TEXT.en));
  for (const key of Object.keys(TEXT.en)) assert.equal(typeof TEXT.fr[key], typeof TEXT.en[key], key);
  for (const { month } of index.months) {
    for (const { sector, country } of (await load(month)).stocks.values()) {
      assert.ok(FRENCH_NAMES[sector] && FRENCH_NAMES[country], `${month}: ${sector}, ${country}`);
    }
  }
});
