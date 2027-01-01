// The key figures in README.md, refreshed with every data update.
import { netChanges } from '../site/js/compare.js';

const START = '<!-- figures:start (written by scripts/build.mjs) -->';
const END = '<!-- figures:end -->';
const label = (month) => new Intl.DateTimeFormat('en', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${month}-01`));

// `leader` is the name of the largest company in the first and in the last month.
export function keyFigures(months, leader) {
  const [first, last] = [months[0], months.at(-1)];
  const { joined, left } = netChanges(months.slice(-12));
  const count = (n) => n.toLocaleString('en');
  const row = (name, show) => `| ${name} | ${show(first)} | ${show(last)} |`;
  return [
    `| | ${label(first.month)} | ${label(last.month)} |`,
    '|---|---|---|',
    `| Largest company | ${leader.first} | ${leader.last} |`,
    row('Weight of the 10 largest companies', (m) => `${m.top10.toFixed(1)}%`),
    row('Weight of US companies', (m) => `${m.us.toFixed(1)}%`),
    row('Stocks in the index', (m) => count(m.count)),
    '',
    `In the 12 months to ${label(last.month)}, ${count(joined)} companies joined and ${count(left)} left.`,
  ].join('\n');
}

export function insertFigures(readme, figures) {
  const [start, end] = [readme.indexOf(START), readme.indexOf(END)];
  if (start < 0 || end < start) throw new Error('README.md has lost its figures markers');
  return `${readme.slice(0, start + START.length)}\n${figures}\n${readme.slice(end)}`;
}
