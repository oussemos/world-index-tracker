// Derives site/data/index.json from the snapshots: who joined and left each month,
// which ISINs belong together, and the weight history of every stock that was ever #1.
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { compare, toSnapshot } from '../site/js/compare.js';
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
console.log(`${months.length} months, ${Object.keys(alias).length} linked ISINs, latest ${months.at(-1).date}`);
