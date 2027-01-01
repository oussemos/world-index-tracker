import { compare, groupPeriods, historyFile, toSnapshot, weightsBy } from './compare.js';
import { changesChart, leaderChart, leaderLegend } from './charts.js';
import { h, hideTooltip } from './dom.js';
import { count, dayLabel, monthLabel, monthNumber, percent } from './format.js';
import { renderStock } from './stock.js';
import { change, num, stockCell, stockLink, table } from './tables.js';

const $ = (id) => document.getElementById(id);
const LIST_SIZE = 50;
const SHORT_LIST = 12;

const state = { from: '', to: '', unit: 'year', field: 'sector', query: '', expanded: new Set() };
let index;
let months;
let view; // the two loaded snapshots and their differences

// --- data ---

async function getJson(path) {
  const response = await fetch(path);
  if (!response.ok) throw new Error(`${path}: HTTP ${response.status}`);
  return response.json();
}

const cache = new Map();
function loadSnapshot(month) {
  if (!cache.has(month)) {
    const loading = getJson(`data/snapshots/${month}.json`).then((raw) => toSnapshot(raw, index.alias));
    loading.catch(() => cache.delete(month));
    cache.set(month, loading);
  }
  return cache.get(month);
}

// --- period ---

const isMonth = (month) => months.some((m) => m.month === month);

// The last available month at least `n` months before `month`, or the first one.
function monthsBefore(month, n) {
  const target = monthNumber(month) - n;
  return (months.findLast((m) => monthNumber(m.month) <= target) ?? months[0]).month;
}

function readHash() {
  const [from, to] = location.hash.slice(1).split('..');
  if (isMonth(from) && isMonth(to) && from < to) return { from, to };
  const latest = months.at(-1).month;
  return { from: monthsBefore(latest, 12), to: latest };
}

async function setPeriod(from, to) {
  if (from === to) return render();
  if (from > to) [from, to] = [to, from];
  Object.assign(state, { from, to });
  state.expanded.clear();
  history.replaceState(null, '', `#${from}..${to}`);
  renderPeriod();
  $('comparison').classList.add('loading');
  try {
    const [before, after] = await Promise.all([loadSnapshot(from), loadSnapshot(to)]);
    if (state.from !== from || state.to !== to) return; // a newer choice is loading
    view = { before, after, ...compare(before, after) };
    $('error').hidden = true;
    renderComparison();
    renderList();
  } catch (error) {
    showError(error);
  }
  $('comparison').classList.remove('loading');
}

function render() {
  renderPeriod();
  renderComparison();
  renderList();
}

function showError(error) {
  console.error(error);
  $('error').textContent = `The index data could not be loaded (${error.message}). Reload the page to try again.`;
  $('error').hidden = false;
}

const PRESETS = [['1 month', 1], ['3 months', 3], ['1 year', 12], ['5 years', 60], ['All', Infinity]];

function periodLabel({ from, to, key }) {
  if (key.length === 4) return to.endsWith('-12') ? key : `${key}, until ${monthLabel(to)}`;
  return monthNumber(to) - monthNumber(from) === 1 ? monthLabel(to) : `After ${monthLabel(from)}, until ${monthLabel(to)}`;
}

function renderPeriod() {
  $('from').value = state.from;
  $('to').value = state.to;
  const latest = months.at(-1).month;
  $('presets').replaceChildren(...PRESETS.map(([label, n]) => {
    const from = monthsBefore(latest, n);
    return h('button', {
      type: 'button', 'aria-pressed': String(state.to === latest && state.from === from), onclick: () => setPeriod(from, latest),
    }, label);
  }));
  for (const button of $('unit').children) button.setAttribute('aria-pressed', String(button.dataset.value === state.unit));

  const periods = groupPeriods(months, state.unit);
  const selected = periods.find((p) => p.from === state.from && p.to === state.to)?.key;
  changesChart($('changes-chart'), periods, {
    unit: state.unit, selected, label: periodLabel, onSelect: (p) => setPeriod(p.from, p.to),
  });
}

function moveSelection(event) {
  const offset = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
  if (!offset) return;
  event.preventDefault();
  const periods = groupPeriods(months, state.unit);
  const current = periods.findIndex((p) => p.from === state.from && p.to === state.to);
  const next = current < 0 ? periods.at(-1) : periods[current + offset];
  if (next) setPeriod(next.from, next.to);
}

// --- tables ---

function expandable(key, items, size, draw, rerender) {
  const shown = state.expanded.has(key) ? items : items.slice(0, size);
  const more = items.length > shown.length
    ? h('button', { type: 'button', class: 'more', onclick: () => { state.expanded.add(key); rerender(); } }, `Show all ${count(items.length)}`)
    : null;
  return [draw(shown), more];
}

// Month in which each stock last joined or left during the selected period.
function eventMonths(kind) {
  const when = new Map();
  for (const m of months) if (m.month > state.from && m.month <= state.to) for (const id of m[kind]) when.set(id, m.month);
  return when;
}

function changeCard(kind, title, stocks, weightTitle) {
  const when = eventMonths(kind);
  const body = stocks.length
    ? expandable(kind, stocks, SHORT_LIST, (shown) => table([['Stock'], ['Month'], [weightTitle, 'num']], shown.map((s) =>
      h('tr', null, stockCell(s, `${s.sector} · ${s.country}`), h('td', { class: 'when' }, monthLabel(when.get(s.id))), num(percent(s.weight))))), renderComparison)
    : [h('p', { class: 'muted' }, 'None in this period.')];
  return h('section', { class: 'card' }, h('h2', null, title), h('p', { class: 'big' }, count(stocks.length)), ...body);
}

function topTenCard() {
  const { before, after } = view;
  const top = [...after.stocks.values()].slice(0, 10);
  const dropped = [...before.stocks.values()].slice(0, 10).filter((s) => !top.some((t) => t.id === s.id));
  return h('section', { class: 'card' },
    h('h2', null, `Top 10 in ${monthLabel(state.to)}`),
    table([['#', 'num'], ['Stock'], [`Rank ${monthLabel(state.from)}`, 'num'], ['Weight', 'num'], ['Change', 'num']], top.map((s) => {
      const old = before.stocks.get(s.id);
      return h('tr', null, num(String(s.rank)), stockCell(s), num(old ? count(old.rank) : 'not in index'), num(percent(s.weight)),
        old ? change(s.weight - old.weight) : num('new'));
    })),
    dropped.length
      ? h('p', { class: 'muted more' }, 'No longer in the top 10: ', dropped.map((s, i) => {
        const now = after.stocks.get(s.id);
        return [i ? ', ' : '', stockLink(s.id, s.name), ` (${s.rank} → ${now ? now.rank : 'left the index'})`];
      }).flat())
      : null);
}

function moversCard() {
  const { moved } = view;
  const rows = (stocks) => stocks.map((s) => h('tr', null, stockCell(s), num(percent(s.before.weight)), num(percent(s.weight)), change(s.change)));
  const heads = (label) => [[label], [monthLabel(state.from), 'num'], [monthLabel(state.to), 'num'], ['Change', 'num']];
  return h('section', { class: 'card' },
    h('h2', null, 'Biggest weight changes'),
    table(heads('Gained'), rows(moved.slice(0, 5))),
    table(heads('Lost'), rows(moved.slice(-5).reverse())));
}

function breakdownCard() {
  const before = weightsBy(view.before, state.field);
  const after = weightsBy(view.after, state.field);
  const names = [...new Set([...after.keys(), ...before.keys()])].sort((a, b) => (after.get(b) ?? 0) - (after.get(a) ?? 0));
  const button = (field, label) => h('button', {
    type: 'button', 'aria-pressed': String(state.field === field), onclick: () => { state.field = field; renderComparison(); },
  }, label);
  return h('section', { class: 'card' },
    h('div', { class: 'card-head' }, h('h2', null, 'Weight by sector and country'),
      h('div', { class: 'toggle', role: 'group', 'aria-label': 'Break down by' }, button('sector', 'Sector'), button('country', 'Country'))),
    ...expandable('breakdown', names, SHORT_LIST, (shown) => table(
      [[state.field === 'sector' ? 'Sector' : 'Country'], [monthLabel(state.from), 'num'], [monthLabel(state.to), 'num'], ['Change', 'num']],
      shown.map((name) => {
        const a = before.get(name) ?? 0;
        const b = after.get(name) ?? 0;
        return h('tr', null, h('td', null, name), num(percent(a)), num(percent(b)), change(b - a));
      })), renderComparison));
}

function renderComparison() {
  if (!view) return;
  const { before, after, joined, left } = view;
  $('comparison').replaceChildren(
    h('p', null, `${dayLabel(before.date)} to ${dayLabel(after.date)}: the index went from ${count(before.stocks.size)} to ${count(after.stocks.size)} stocks.`),
    h('div', { class: 'pair' },
      changeCard('joined', 'Joined', joined, `Weight ${monthLabel(state.to)}`),
      changeCard('left', 'Left', left, `Weight ${monthLabel(state.from)}`)),
    h('div', { class: 'pair' }, topTenCard(), moversCard()),
    breakdownCard());
}

function renderList() {
  if (!view) return;
  const words = state.query.toLowerCase().split(/\s+/).filter(Boolean);
  const stocks = [...view.after.stocks.values()].filter((s) => {
    const text = `${s.name} ${s.ticker} ${s.sector} ${s.country} ${s.isin}`.toLowerCase();
    return words.every((word) => text.includes(word));
  });
  $('list-title').textContent = `All stocks in ${monthLabel(state.to)}`;
  $('list').replaceChildren(...(stocks.length
    ? expandable('list', stocks, LIST_SIZE, (shown) => table(
      [['#', 'num'], ['Stock'], ['Sector', 'wide'], ['Country', 'wide'], ['Weight', 'num'], [`Since ${monthLabel(state.from)}`, 'num']],
      shown.map((s) => {
        const old = view.before.stocks.get(s.id);
        return h('tr', null, num(count(s.rank)), stockCell(s), h('td', { class: 'wide' }, s.sector), h('td', { class: 'wide' }, s.country),
          num(percent(s.weight)), old ? change(s.weight - old.weight) : num('joined'));
      })), renderList).filter(Boolean)
    : [h('p', { class: 'muted more' }, `No stock in the index matches “${state.query}”.`)]));
}

// --- page ---

const TITLE = document.title;
let stockPage = null; // the stock on screen, if any
let overviewScroll = 0;

function drawOverviewCharts() {
  leaderChart($('leader-chart'), index);
  if (state.from) renderPeriod();
}

// "#stock=ISIN" opens a stock, anything else the overview. Charts need a visible container
// to measure, so they are drawn after switching.
async function route() {
  hideTooltip();
  const isin = location.hash.match(/^#stock=(\w+)$/)?.[1];
  if (isin) return showStock(index.alias[isin] ?? isin);

  const wasStock = $('overview').hidden;
  stockPage = null;
  $('stock').hidden = true;
  $('overview').hidden = false;
  document.title = TITLE;
  const { from, to } = readHash();
  const isLoaded = view && state.from === from && state.to === to;
  drawOverviewCharts();
  if (wasStock) scrollTo(0, overviewScroll);
  if (!isLoaded) await setPeriod(from, to);
}

async function showStock(id) {
  if (!$('overview').hidden) overviewScroll = scrollY;
  try {
    const stock = (await getJson(`data/history/${historyFile(id)}`))[id];
    const wanted = location.hash.slice('#stock='.length);
    if ((index.alias[wanted] ?? wanted) !== id) return; // another page was opened meanwhile
    $('overview').hidden = true;
    $('stock').hidden = false;
    $('error').hidden = true;
    const backHref = state.from ? `#${state.from}..${state.to}` : '#';
    if (!stock) {
      stockPage = null;
      document.title = TITLE;
      $('stock').replaceChildren(h('p', null, 'No stock with this ISIN has been in the index since December 2014. ', h('a', { href: backHref }, 'Back to the index')));
      return;
    }
    stockPage = renderStock($('stock'), { months, stock, backHref });
    document.title = `${stock.name} – ${TITLE}`;
    scrollTo(0, 0);
    stockPage.title.focus({ preventScroll: true });
  } catch (error) {
    showError(error);
  }
}

async function renderHero() {
  const latest = months.at(-1);
  const snapshot = await loadSnapshot(latest.month);
  const [first, ...others] = [...snapshot.stocks.values()].slice(0, 6);
  const lastOther = months.findLastIndex((m) => m.leader !== first.id);
  const previous = index.leaders.find((l) => l.id === months[lastOther]?.leader);
  $('as-of').textContent = `MSCI World: ${count(latest.count)} stocks on ${dayLabel(latest.date)}`;
  $('hero').replaceChildren(
    h('div', null,
      h('p', { class: 'muted' }, 'Number one in the index'),
      h('p', { class: 'name' }, stockLink(first.id, first.name)),
      h('p', { class: 'weight' }, `${percent(first.weight)} of the index`),
      h('p', { class: 'muted' }, `First since ${monthLabel(months[lastOther + 1].month)}`, previous ? `, when it overtook ${previous.name}` : '')),
    h('ol', { start: 2 }, others.map((s) => h('li', null, h('span', { class: 'muted' }, String(s.rank)), stockLink(s.id, s.name), h('span', { class: 'num' }, percent(s.weight))))));
}

function wire() {
  history.scrollRestoration = 'manual'; // route() restores the overview's position itself
  const options = () => months.map((m) => h('option', { value: m.month }, monthLabel(m.month))).reverse();
  $('from').append(...options());
  $('to').append(...options());
  $('period').addEventListener('change', () => setPeriod($('from').value, $('to').value));
  $('period').addEventListener('submit', (event) => event.preventDefault());
  $('unit').addEventListener('click', (event) => {
    if (!event.target.dataset.value) return;
    state.unit = event.target.dataset.value;
    renderPeriod();
  });
  $('changes-chart').addEventListener('keydown', moveSelection);
  $('search').addEventListener('input', (event) => {
    state.query = event.target.value.trim();
    state.expanded.delete('list');
    renderList();
  });
  addEventListener('hashchange', route);
  let width = innerWidth;
  addEventListener('resize', () => {
    if (innerWidth === width) return;
    width = innerWidth;
    if (stockPage) stockPage.draw();
    else drawOverviewCharts();
  });
}

try {
  index = await getJson('data/index.json');
  months = index.months;
  wire();
  leaderLegend($('leader-legend'), index);
  await Promise.all([renderHero(), route()]);
} catch (error) {
  showError(error);
}
