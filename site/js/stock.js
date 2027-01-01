// The page of a single company.
import { lineChart } from './charts.js';
import { spells } from './compare.js';
import { h } from './dom.js';
import { count, monthLabel, monthNumber, percent } from './format.js';
import { t, translateName } from './i18n.js';
import { change, num, table } from './tables.js';

const fact = (label, value, detail) => h('div', null, h('p', { class: 'muted' }, label), h('p', { class: 'big' }, value), h('p', { class: 'muted' }, detail));

// Months are missing in 2017, so a change may have happened at any time during the gap.
function eventLabel(months, i) {
  const gap = monthNumber(months[i].month) - monthNumber(months[i - 1].month) > 1;
  return gap ? t('between', monthLabel(months[i - 1].month), monthLabel(months[i].month)) : t('inMonth', monthLabel(months[i].month));
}

function membership(months, weights) {
  return h('ul', { class: 'events' }, spells(weights).flatMap(({ first, last }, n) => [
    first === 0
      ? h('li', null, t('historyStart', monthLabel(months[0].month)))
      : h('li', null, h('i', { class: 'swatch joined' }), t('joinedOn', eventLabel(months, first), percent(weights[first]), n > 0)),
    last === months.length - 1
      ? null
      : h('li', null, h('i', { class: 'swatch left' }), t('leftOn', eventLabel(months, last + 1), percent(weights[last]))),
  ]));
}

// The last available month of each year the company ended in the index.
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
  const { weights, ranks, classes } = stock;
  const last = weights.findLastIndex((w) => w !== null);
  const isMember = last === months.length - 1;
  const top = weights.indexOf(Math.max(...weights.filter((w) => w !== null)));
  const best = ranks.indexOf(Math.min(...ranks.filter((r) => r !== null)));
  const rankNumber = (rank) => t('rankNumber', count(rank));
  const weightChart = h('div', { class: 'chart' });
  const rankChart = h('div', { class: 'chart' });
  const years = yearRows(months, stock);
  const title = h('h2', { class: 'name', tabindex: -1 }, stock.name);
  const isCombined = classes.length > 1;

  container.replaceChildren(
    h('p', null, h('a', { href: backHref }, t('back'))),
    h('section', { class: 'card' },
      title,
      h('p', { class: 'muted' }, [stock.ticker, translateName(stock.sector), translateName(stock.country), isCombined ? '' : classes[0].isin].filter(Boolean).join(' · ')),
      isCombined
        ? h('p', { class: 'muted' }, t('classes', classes.length), classes.map((c) => `${c.name}${c.ticker ? ` (${c.ticker})` : ''} ${percent(c.weight)}`).join(', '))
        : null,
      h('div', { class: 'facts' },
        fact(isMember ? t('weight') : t('lastWeight'), percent(weights[last]), monthLabel(months[last].month)),
        fact(isMember ? t('rank') : t('lastRank'), rankNumber(ranks[last]), t('ofCompanies', count(months[last].companies))),
        fact(t('highestWeight'), percent(weights[top]), monthLabel(months[top].month)),
        fact(t('bestRank'), rankNumber(ranks[best]), t('firstTime', monthLabel(months[best].month)))),
      membership(months, weights)),
    h('section', { class: 'card' }, h('h2', null, t('weightTitle')), weightChart),
    h('section', { class: 'card' }, h('h2', null, t('rankTitle')), h('p', { class: 'muted' }, t('rankText')), rankChart),
    years.length
      ? h('section', { class: 'card' }, h('h2', null, t('yearsTitle')),
        table([[t('month')], [t('rank'), 'num'], [t('weight'), 'num'], [t('change'), 'num']], years))
      : '');

  const draw = () => {
    lineChart(weightChart, {
      months, label: t('weightChart', stock.name), format: percent, series: [{ name: t('weight'), values: weights }],
    });
    lineChart(rankChart, {
      months, label: t('rankChart', stock.name), format: count, isRank: true, series: [{ name: t('rank'), values: ranks }],
    });
  };
  draw();
  return { title, draw };
}
