// The page of a single stock.
import { lineChart } from './charts.js';
import { spells } from './compare.js';
import { h } from './dom.js';
import { count, monthLabel, monthNumber, percent } from './format.js';
import { change, num, table } from './tables.js';

const fact = (label, value, detail) => h('div', null, h('p', { class: 'muted' }, label), h('p', { class: 'big' }, value), h('p', { class: 'muted' }, detail));

// Months are missing in 2017, so a change may have happened at any time during the gap.
function eventLabel(months, i) {
  const gap = monthNumber(months[i].month) - monthNumber(months[i - 1].month) > 1;
  return gap ? `between ${monthLabel(months[i - 1].month)} and ${monthLabel(months[i].month)}` : monthLabel(months[i].month);
}

function membership(months, weights) {
  const all = spells(weights);
  return h('ul', { class: 'events' }, all.flatMap(({ first, last }, n) => [
    first === 0
      ? h('li', null, `Already in the index in ${monthLabel(months[0].month)}, where this history starts`)
      : h('li', null, h('i', { class: 'swatch joined' }), `${n ? 'Joined again' : 'Joined'} ${eventLabel(months, first)} with a weight of ${percent(weights[first])}`),
    last === months.length - 1
      ? null
      : h('li', null, h('i', { class: 'swatch left' }), `Left ${eventLabel(months, last + 1)}, last weight ${percent(weights[last])}`),
  ]));
}

// The last available month of each year the stock ended in the index.
function yearRows(months, { weights, ranks }) {
  const ends = months.map((_, i) => i).filter((i) => months[i + 1]?.month.slice(0, 4) !== months[i].month.slice(0, 4));
  return ends.flatMap((i, n) => {
    if (weights[i] === null) return [];
    const before = n ? weights[ends[n - 1]] : null;
    return h('tr', null, h('td', null, monthLabel(months[i].month)), num(count(ranks[i])), num(percent(weights[i])),
      before === null ? num('–') : change(weights[i] - before));
  }).reverse();
}

export function renderStock(container, { months, stock, backHref }) {
  const { weights, ranks } = stock;
  const last = weights.findLastIndex((w) => w !== null);
  const isMember = last === months.length - 1;
  const top = weights.indexOf(Math.max(...weights.filter((w) => w !== null)));
  const best = ranks.indexOf(Math.min(...ranks.filter((r) => r !== null)));
  const weightChart = h('div', { class: 'chart' });
  const rankChart = h('div', { class: 'chart' });
  const years = yearRows(months, stock);
  const title = h('h2', { class: 'name', tabindex: -1 }, stock.name);

  container.replaceChildren(
    h('p', null, h('a', { href: backHref }, '← Back to the index')),
    h('section', { class: 'card' },
      title,
      h('p', { class: 'muted' }, [stock.ticker, stock.sector, stock.country, stock.isin].filter(Boolean).join(' · ')),
      h('div', { class: 'facts' },
        fact(isMember ? 'Weight' : 'Last weight', percent(weights[last]), monthLabel(months[last].month)),
        fact(isMember ? 'Rank' : 'Last rank', `#${count(ranks[last])}`, `of ${count(months[last].count)} stocks`),
        fact('Highest weight', percent(weights[top]), monthLabel(months[top].month)),
        fact('Best rank', `#${count(ranks[best])}`, `${best === last ? '' : 'first in '}${monthLabel(months[best].month)}`)),
      membership(months, weights)),
    h('section', { class: 'card' }, h('h2', null, 'Weight in the index'), weightChart),
    h('section', { class: 'card' }, h('h2', null, 'Rank by weight'), h('p', { class: 'muted' }, 'Higher is better: number one is at the top.'), rankChart),
    years.length
      ? h('section', { class: 'card' }, h('h2', null, 'Year by year'),
        table([['Month'], ['Rank', 'num'], ['Weight', 'num'], ['Change', 'num']], years))
      : '');

  const draw = () => {
    lineChart(weightChart, {
      months, label: `Weight of ${stock.name} over time`, format: percent, series: [{ name: 'weight', values: weights }],
    });
    lineChart(rankChart, {
      months, label: `Rank of ${stock.name} over time`, format: (r) => `#${count(r)}`, isRank: true, series: [{ name: 'rank', values: ranks }],
    });
  };
  draw();
  return { title, draw };
}
