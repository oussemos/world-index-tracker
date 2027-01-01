// Looks for companies that seem to have left and joined in the same month but may be one company
// under a new name, ticker and ISIN. Nothing is linked automatically, because a spin-off can look
// the same: a person decides and adds the pair to known-links.mjs.
//
//   node scripts/renames.mjs            print the suggestions for the last three months
//   node scripts/renames.mjs --issues   also open a GitHub issue for each new one (needs gh)
import { execFileSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { compare, toSnapshot } from '../site/js/compare.js';

const between = (value, low, high) => value >= low && value <= high;
const words = (name) => new Set(name.toUpperCase().split(/[^A-Z0-9]+/).filter((word) => word.length > 1));

// `from` and `to` are { snapshot, shares } of consecutive months, shares being { isin: number held }.
export function findRenames(from, to) {
  const { joined, left } = compare(from.snapshot, to.snapshot);
  const kept = Object.keys(to.shares).filter((isin) => from.shares[isin] > 0);
  const growths = kept.map((isin) => to.shares[isin] / from.shares[isin]).sort((a, b) => a - b);
  const growth = growths[growths.length >> 1]; // the fund buys more of everything as it grows

  // A word that few companies use, such as KRAFT, says more than BANK or INC.
  const users = new Map();
  const names = new Map([...from.snapshot.stocks.values(), ...to.snapshot.stocks.values()].map((s) => [s.id, s.name]));
  for (const name of names.values()) for (const word of words(name)) users.set(word, (users.get(word) ?? 0) + 1);

  const found = [];
  for (const a of left) {
    for (const b of joined) {
      if (a.country !== b.country || a.sector !== b.sector) continue;
      const pairs = a.classes.flatMap((x) => b.classes.map((y) => {
        const shares = to.shares[y.isin] / from.shares[x.isin] / growth;
        return { old: x.isin, new: y.isin, shares, price: y.weight / x.weight / shares };
      })).sort((x, y) => Math.abs(Math.log(x.shares)) - Math.abs(Math.log(y.shares)));
      const best = pairs[0];
      const size = b.weight / a.weight;
      const reasons = [];
      if (between(best.shares, 0.97, 1.03) && between(best.price, 0.7, 1.4)) reasons.push('shares');
      if (Math.max(a.weight, b.weight) > 0.05 && between(size, 0.5, 2)) reasons.push('size');
      if ([...words(b.name)].some((word) => words(a.name).has(word) && users.get(word) <= 3)) reasons.push('name');
      if (reasons.length) found.push({ ...best, size, from: a, to: b, reasons });
    }
  }
  return found;
}

const percent = (ratio) => `${ratio >= 1 ? '+' : '−'}${Math.abs((ratio - 1) * 100).toFixed(1)}%`;
const title = (month) => new Date(`${month}-15`).toLocaleDateString('en', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const marker = (rename) => `<!-- rename ${rename.old} ${rename.new} -->`;

export function toIssue(rename, month, repository) {
  const { from, to } = rename;
  const why = {
    shares: 'The fund holds almost the same number of shares of both.',
    size: 'Both are large and similar in size.',
    name: 'Their names share a word that is rare in the index.',
  };
  const line = `  ['${rename.old}', '${rename.new}'], // ${from.name} -> ${to.name}`;
  return {
    title: `Same company? ${from.name} → ${to.name} (${title(month)})`,
    body: `In ${title(month)}, one company left the index and a similar one joined. It may be one company with a new name.

| | Left | Joined |
|---|---|---|
| Name | ${from.name} | ${to.name} |
| Ticker | ${from.ticker} | ${to.ticker} |
| ISIN | ${rename.old} | ${rename.new} |
| Weight | ${from.weight.toFixed(3)}% | ${to.weight.toFixed(3)}% |

${rename.reasons.map((reason) => `- ${why[reason]}`).join('\n')}
- Shares held, after allowing for the fund's growth: ${percent(rename.shares)}. Price compared with the index: ${percent(rename.price)}.

**If it is the same company**, [edit \`known-links.mjs\`](https://github.com/${repository}/edit/main/scripts/known-links.mjs) and add this line at the end of the list. The whole history is then corrected. Close this issue afterwards.

\`\`\`js
${line}
\`\`\`

**If it is not**, for example a spin-off or a takeover, close this issue. It will not be opened again.

${marker(rename)}`,
  };
}

if (import.meta.main) {
  const read = async (path) => JSON.parse(await readFile(new URL(`../${path}`, import.meta.url), 'utf8'));
  const { months, alias } = await read('site/data/index.json');
  const recent = await Promise.all(months.slice(-4).map(async ({ month }) => ({
    month,
    snapshot: toSnapshot(await read(`site/data/snapshots/${month}.json`), alias),
    shares: await read(`data/shares/${month}.json`),
  })));
  const repository = process.env.GITHUB_REPOSITORY ?? 'oussemos/world-index-tracker';
  const suggestions = recent.slice(1).flatMap((to, i) =>
    findRenames(recent[i], to).map((rename) => ({ marker: marker(rename), ...toIssue(rename, to.month, repository) })));

  const gh = (...args) => execFileSync('gh', [...args, '--repo', repository], { encoding: 'utf8' });
  const publish = process.argv.includes('--issues');
  const asked = publish ? JSON.parse(gh('issue', 'list', '--state', 'all', '--limit', '1000', '--json', 'body')) : [];
  for (const issue of suggestions) {
    const isNew = !asked.some(({ body }) => body.includes(issue.marker));
    console.log(`${isNew ? 'new  ' : 'known'} ${issue.title}`);
    if (publish && isNew) console.log(gh('issue', 'create', '--title', issue.title, '--body', issue.body).trim());
  }
  console.log(`${suggestions.length} possible renames since ${recent[0].month}`);
}
