// Derives two things from the snapshots:
// - site/data/index.json: who joined and left each month, which ISINs belong together,
//   and the weight history of every stock that was ever #1
// - site/data/history/: weight and rank of every stock over time. Not committed, because
//   every file changes with every new month.
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { compare, HISTORY_FILES, historyFile, toSnapshot } from '../site/js/compare.js';
import { buildHistories } from './history.mjs';
import { linkIsins } from './identity.mjs';
import { KNOWN_LINKS } from './known-links.mjs';

const DATA = new URL('../site/data/', import.meta.url);
const files = (await readdir(new URL('snapshots/', DATA))).filter((file) => file.endsWith('.json')).sort();
const raw = await Promise.all(files.map(async (file) => JSON.parse(await readFile(new URL(`snapshots/${file}`, DATA), 'utf8'))));

const alias = linkIsins(raw.map(({ holdings }) => holdings), KNOWN_LINKS);
const snapshots = raw.map((snapshot) => toSnapshot(snapshot, alias));

const months = snapshots.map((snapshot, i) => {
  const { joined, left } = i ? compare(snapshots[i - 1], snapshot) : { joined: [], left: [] };
  const [first] = snapshot.stocks.values();
  return {
    month: files[i].replace('.json', ''), date: snapshot.date, count: snapshot.stocks.size, leader: first.id,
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

console.log(`${months.length} months, ${histories.size} stocks, ${Object.keys(alias).length} linked ISINs, latest ${months.at(-1).date}`);
