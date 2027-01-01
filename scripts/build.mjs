// Derives three things from the snapshots:
// - site/data/index.json: who joined and left each month, which ISINs belong together,
//   how concentrated the index is, and the weight history of every company that was ever #1
// - site/data/history/: weight and rank of every stock over time. Not committed, because
//   every file changes with every new month.
// - the key figures in README.md
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { compare, HISTORY_FILES, historyFile, toSnapshot } from '../site/js/compare.js';
import { buildHistories } from './history.mjs';
import { combineClasses, linkIsins } from './identity.mjs';
import { KNOWN_LINKS } from './known-links.mjs';
import { insertFigures, keyFigures } from './readme.mjs';

const DATA = new URL('../site/data/', import.meta.url);
const files = (await readdir(new URL('snapshots/', DATA))).filter((file) => file.endsWith('.json')).sort();
const raw = await Promise.all(files.map(async (file) => JSON.parse(await readFile(new URL(`snapshots/${file}`, DATA), 'utf8'))));

const holdings = raw.map((snapshot) => snapshot.holdings);
const alias = combineClasses(holdings, linkIsins(holdings, KNOWN_LINKS));
const snapshots = raw.map((snapshot) => toSnapshot(snapshot, alias));

const share = (stocks) => Number(stocks.reduce((sum, s) => sum + s.weight, 0).toFixed(3));

const months = snapshots.map((snapshot, i) => {
  const { joined, left } = i ? compare(snapshots[i - 1], snapshot) : { joined: [], left: [] };
  const ranked = [...snapshot.stocks.values()];
  return {
    month: files[i].replace('.json', ''), date: snapshot.date, count: raw[i].holdings.length, companies: snapshot.stocks.size, leader: ranked[0].id,
    top10: share(ranked.slice(0, 10)), us: share(ranked.filter((s) => s.country === 'United States')),
    joined: joined.map((s) => s.id), left: left.map((s) => s.id),
  };
});

const leaders = [...new Set(months.map((m) => m.leader))].map((id) => ({
  id,
  name: snapshots.findLast((s) => s.stocks.has(id)).stocks.get(id).name,
  weights: snapshots.map((s) => s.stocks.get(id)?.weight ?? null),
}));

const list = (rows) => `[\n${rows.map((row) => JSON.stringify(row)).join(',\n')}\n]`;
await writeFile(new URL('index.json', DATA),
  `{"months":${list(months)},\n"leaders":${list(leaders)},\n"alias":${JSON.stringify(alias)}}\n`);
const histories = buildHistories(snapshots);
const shards = new Map(Array.from({ length: HISTORY_FILES }, (_, i) => [`${i}.json`, {}]));
for (const [id, history] of histories) shards.get(historyFile(id))[id] = history;
await mkdir(new URL('history/', DATA), { recursive: true });
await Promise.all([...shards].map(([file, content]) => writeFile(new URL(`history/${file}`, DATA), JSON.stringify(content))));

const README = new URL('../README.md', import.meta.url);
const largest = (i) => leaders.find((l) => l.id === months.at(i).leader).name;
const figures = keyFigures(months, { first: largest(0), last: largest(-1) });
await writeFile(README, insertFigures(await readFile(README, 'utf8'), figures));

console.log(`${months.length} months, ${histories.size} companies, ${Object.keys(alias).length} linked ISINs, latest ${months.at(-1).date}`);
