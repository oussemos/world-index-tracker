import { compare, groupPeriods, historyFile, toSnapshot, weightsBy } from './compare.js';
import { changesChart, legend, lineChart } from './charts.js';
import { h, hideTooltip } from './dom.js';
import { count, dayLabel, monthLabel, monthNumber, percent, shortPercent } from './format.js';
import { detectLanguage, getLanguage, setLanguage, t, translateName } from './i18n.js';
import { renderStock } from './stock.js';
import { change, num, stockCell, stockLink, table } from './tables.js';
import { getTheme, onSystemThemeChange, setTheme } from './theme.js';

const $ = (id) => document.getElementById(id);
const LIST_SIZE = 50;
const SHORT_LIST = 12;
const TITLE = document.title;

const state = { from: '', to: '', unit: 'year', field: 'sector', query: '', expanded: new Set() };
let index;
let months;
let latest; // snapshot of the last month
let view; // the two loaded snapshots and their differences
let openStock = null; // history of the company on screen, if any
let stockPage = null; // what renderStock returned for it
let overviewScroll = 0;

// --- data ---

async function getJson(path) {
  // Always ask whether the file changed, so data and scripts of different versions never mix.
  const response = await fetch(path, { cache: 'no-cache' });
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

function showError(error) {
  console.error(error);
  $('error').textContent = t('loadError', error.message);
  $('error').hidden = false;
}

// --- period ---

const isMonth = (month) => months.some((m) => m.month === month);
const info = (month) => months.find((m) => m.month === month);

// The last available month at least `n` months before `month`, or the first one.
function monthsBefore(month, n) {
  const target = monthNumber(month) - n;
  return (months.findLast((m) => monthNumber(m.month) <= target) ?? months[0]).month;
}

function readHash() {
  const [from, to] = location.hash.slice(1).split('..');
  if (isMonth(from) && isMonth(to) && from < to) return { from, to };
  const last = months.at(-1).month;
  return { from: monthsBefore(last, 12), to: last };
}

async function setPeriod(from, to) {
  if (from === to) return renderPeriod();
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

const PRESET_MONTHS = [1, 3, 12, 60, Infinity];

function periodLabel({ from, to, key }) {
  if (key.length === 4) return to.endsWith('-12') ? key : t('yearUntil', key, monthLabel(to));
  return monthNumber(to) - monthNumber(from) === 1 ? monthLabel(to) : t('afterUntil', monthLabel(from), monthLabel(to));
}

function press(group, value) {
  for (const button of group.children) button.setAttribute('aria-pressed', String(button.dataset.value === value));
}

function renderPeriod() {
  $('from').value = state.from;
  $('to').value = state.to;
  const last = months.at(-1).month;
  $('presets').replaceChildren(...t('presets').map((label, i) => {
    const from = monthsBefore(last, PRESET_MONTHS[i]);
    return h('button', {
      type: 'button', 'aria-pressed': String(state.to === last && state.from === from), onclick: () => setPeriod(from, last),
    }, label);
  }));
  press($('unit'), state.unit);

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

// --- comparison ---

function expandable(key, items, size, draw, rerender) {
  const shown = state.expanded.has(key) ? items : items.slice(0, size);
  const more = items.length > shown.length
    ? h('button', { type: 'button', class: 'more', onclick: () => { state.expanded.add(key); rerender(); } }, t('showAll', count(items.length)))
    : null;
  return [draw(shown), more].filter(Boolean);
}

// Month in which each company last joined or left during the selected period.
function eventMonths(kind) {
  const when = new Map();
  for (const m of months) if (m.month > state.from && m.month <= state.to) for (const id of m[kind]) when.set(id, m.month);
  return when;
}

function changeCard(kind, stocks, month) {
  const when = eventMonths(kind);
  const body = stocks.length
    ? expandable(kind, stocks, SHORT_LIST, (shown) => table([[t('company')], [t('month')], [t('weightIn', monthLabel(month)), 'num']], shown.map((s) =>
      h('tr', null, stockCell(s, `${translateName(s.sector)} · ${translateName(s.country)}`),
        h('td', { class: 'when' }, monthLabel(when.get(s.id))), num(percent(s.weight))))), renderComparison)
    : [h('p', { class: 'muted' }, t('none'))];
  return h('section', { class: 'card' }, h('h2', null, t(kind)), h('p', { class: 'big' }, count(stocks.length)), ...body);
}

function topTenCard() {
  const { before, after } = view;
  const top = [...after.stocks.values()].slice(0, 10);
  const dropped = [...before.stocks.values()].slice(0, 10).filter((s) => !top.some((other) => other.id === s.id));
  return h('section', { class: 'card' },
    h('h2', null, t('topTenIn', monthLabel(state.to))),
    table([['#', 'num'], [t('company')], [t('rankIn', monthLabel(state.from)), 'num'], [t('weight'), 'num'], [t('change'), 'num']], top.map((s) => {
      const old = before.stocks.get(s.id);
      return h('tr', null, num(String(s.rank)), stockCell(s), num(old ? count(old.rank) : t('notInIndex')), num(percent(s.weight)),
        old ? change(s.weight - old.weight) : num(t('isNew')));
    })),
    dropped.length
      ? h('p', { class: 'muted more' }, t('noLongerTop'), dropped.flatMap((s, i) => {
        const now = after.stocks.get(s.id);
        return [i ? ', ' : '', stockLink(s.id, s.name), ` (${s.rank} → ${now ? count(now.rank) : t('leftIndex')})`];
      }))
      : null);
}

function moversCard() {
  const { moved } = view;
  const rows = (stocks) => stocks.map((s) => h('tr', null, stockCell(s), num(percent(s.before.weight)), num(percent(s.weight)), change(s.change)));
  const heads = (label) => [[label], [monthLabel(state.from), 'num'], [monthLabel(state.to), 'num'], [t('change'), 'num']];
  return h('section', { class: 'card' },
    h('h2', null, t('moversTitle')),
    table(heads(t('gained')), rows(moved.slice(0, 5))),
    table(heads(t('lost')), rows(moved.slice(-5).reverse())));
}

function breakdownCard() {
  const before = weightsBy(view.before, state.field);
  const after = weightsBy(view.after, state.field);
  const names = [...new Set([...after.keys(), ...before.keys()])].sort((a, b) => (after.get(b) ?? 0) - (after.get(a) ?? 0));
  const button = (field) => h('button', {
    type: 'button', 'aria-pressed': String(state.field === field), onclick: () => { state.field = field; renderComparison(); },
  }, t(field));
  return h('section', { class: 'card' },
    h('div', { class: 'card-head' }, h('h2', null, t('breakdownTitle')),
      h('div', { class: 'toggle', role: 'group', 'aria-label': t('breakdownBy') }, button('sector'), button('country'))),
    ...expandable('breakdown', names, SHORT_LIST, (shown) => table(
      [[t(state.field)], [monthLabel(state.from), 'num'], [monthLabel(state.to), 'num'], [t('change'), 'num']],
      shown.map((name) => {
        const a = before.get(name) ?? 0;
        const b = after.get(name) ?? 0;
        return h('tr', null, h('td', null, translateName(name)), num(percent(a)), num(percent(b)), change(b - a));
      })), renderComparison));
}

function renderComparison() {
  if (!view) return;
  const { before, after, joined, left } = view;
  const size = (month) => ({ stocks: count(info(month).count), companies: count(info(month).companies) });
  $('comparison').replaceChildren(
    h('p', null, t('summary', dayLabel(before.date), dayLabel(after.date), size(state.from), size(state.to))),
    h('div', { class: 'pair' }, changeCard('joined', joined, state.to), changeCard('left', left, state.from)),
    h('div', { class: 'pair' }, topTenCard(), moversCard()),
    breakdownCard());
}

function renderList() {
  if (!view) return;
  const words = state.query.toLowerCase().split(/\s+/).filter(Boolean);
  const stocks = [...view.after.stocks.values()].filter((s) => {
    const text = [s.name, s.ticker, s.sector, s.country, translateName(s.sector), translateName(s.country), ...s.classes.map((c) => c.isin)].join(' ').toLowerCase();
    return words.every((word) => text.includes(word));
  });
  $('list-title').textContent = t('listTitle', monthLabel(state.to));
  $('list').replaceChildren(...(stocks.length
    ? expandable('list', stocks, LIST_SIZE, (shown) => table(
      [['#', 'num'], [t('company')], [t('sector'), 'wide'], [t('country'), 'wide'], [t('weight'), 'num'], [t('since', monthLabel(state.from)), 'num']],
      shown.map((s) => {
        const old = view.before.stocks.get(s.id);
        return h('tr', null, num(count(s.rank)), stockCell(s), h('td', { class: 'wide' }, translateName(s.sector)), h('td', { class: 'wide' }, translateName(s.country)),
          num(percent(s.weight)), old ? change(s.weight - old.weight) : num(t('isNew')));
      })), renderList)
    : [h('p', { class: 'muted more' }, t('noMatch', state.query))]));
}

// --- top of the page ---

function renderHero() {
  const [first, ...others] = [...latest.stocks.values()].slice(0, 6);
  const lastOther = months.findLastIndex((m) => m.leader !== first.id);
  const previous = index.leaders.find((l) => l.id === months[lastOther]?.leader);
  $('hero').replaceChildren(
    h('div', null,
      h('p', { class: 'muted' }, t('numberOne')),
      h('p', { class: 'name' }, stockLink(first.id, first.name)),
      h('p', { class: 'weight' }, t('ofIndex', percent(first.weight))),
      h('p', { class: 'muted' }, t('firstSince', monthLabel(months[lastOther + 1].month), previous?.name))),
    h('ol', { start: 2 }, others.map((s) => h('li', null, h('span', { class: 'muted' }, String(s.rank)), stockLink(s.id, s.name), h('span', { class: 'num' }, percent(s.weight))))));
}

const concentration = () => [['topTen', 'top10'], ['unitedStates', 'us']].map(([name, field]) => ({ name: t(name), values: months.map((m) => m[field]) }));

function renderLegends() {
  legend($('leader-legend'), index.leaders.map(({ id, name }) =>
    [stockLink(id, name), t('firstIn', months.filter((m) => m.leader === id).length, months.length)]));
  legend($('concentration-legend'), concentration().map(({ name, values }) => {
    const [before, now] = [values[0], values.at(-1)];
    return [name, t(now >= before ? 'nowAndThen' : 'nowAndThenDown', shortPercent(now), shortPercent(before), monthLabel(months[0].month))];
  }));
}

// Charts measure their container, so they can only be drawn while the overview is visible.
function drawOverviewCharts() {
  lineChart($('leader-chart'), {
    months, format: percent, height: 290, label: t('leadersChart'),
    series: index.leaders.map(({ name, weights }) => ({ name, values: weights })),
    band: months.map((m) => index.leaders.findIndex((l) => l.id === m.leader)),
  });
  lineChart($('concentration-chart'), { months, format: shortPercent, label: t('concentrationChart'), series: concentration() });
  if (state.from) renderPeriod();
}

// --- pages ---

// "#stock=ISIN" opens a company, anything else the overview.
async function route() {
  hideTooltip();
  const isin = location.hash.match(/^#stock=(\w+)$/)?.[1];
  if (isin) return showStock(index.alias[isin] ?? isin);

  const wasStock = $('overview').hidden;
  openStock = stockPage = null;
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
    openStock = stock ?? null;
    drawStock();
    scrollTo(0, 0);
    stockPage?.title.focus({ preventScroll: true });
  } catch (error) {
    showError(error);
  }
}

function drawStock() {
  const backHref = state.from ? `#${state.from}..${state.to}` : '#';
  document.title = openStock ? `${openStock.name} – ${TITLE}` : TITLE;
  stockPage = openStock ? renderStock($('stock'), { months, stock: openStock, backHref }) : null;
  if (!openStock) $('stock').replaceChildren(h('p', null, t('unknownStock'), h('a', { href: backHref }, t('back'))));
}

// Shows the theme a click switches to: a moon on white, a sun on black.
function renderThemeButton() {
  const isDark = getTheme() === 'dark';
  const label = t(isDark ? 'toLight' : 'toDark');
  $('theme').querySelector('.moon').toggleAttribute('hidden', isDark);
  $('theme').querySelector('.sun').toggleAttribute('hidden', !isDark);
  $('theme').setAttribute('aria-label', label);
  $('theme').title = label;
}

// Everything whose text depends on the language.
function renderTexts() {
  document.documentElement.lang = getLanguage();
  for (const el of document.querySelectorAll('[data-t]')) el.textContent = t(el.dataset.t);
  for (const el of document.querySelectorAll('[data-t-label]')) el.setAttribute('aria-label', t(el.dataset.tLabel));
  for (const el of document.querySelectorAll('[data-t-placeholder]')) el.placeholder = t(el.dataset.tPlaceholder);
  press($('language'), getLanguage());
  renderThemeButton();
  if (!latest) return;

  const last = months.at(-1);
  $('as-of').textContent = t('asOf', count(last.count), count(last.companies), dayLabel(last.date));
  for (const select of [$('from'), $('to')]) {
    const { value } = select;
    select.replaceChildren(...months.map((m) => h('option', { value: m.month }, monthLabel(m.month))).reverse());
    select.value = value;
  }
  renderHero();
  renderLegends();
  renderComparison();
  renderList();
}

function wire() {
  history.scrollRestoration = 'manual'; // route() restores the overview's position itself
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
  $('language').addEventListener('click', (event) => {
    if (!event.target.dataset.value) return;
    setLanguage(event.target.dataset.value);
    renderTexts();
    if ($('overview').hidden) drawStock();
    else drawOverviewCharts();
  });
  addEventListener('hashchange', route);
  let width = innerWidth;
  addEventListener('resize', () => {
    if (innerWidth === width) return;
    width = innerWidth;
    if ($('overview').hidden) stockPage?.draw();
    else drawOverviewCharts();
  });
}

$('theme').addEventListener('click', () => {
  setTheme(getTheme() === 'dark' ? 'light' : 'dark');
  renderThemeButton();
});
onSystemThemeChange(renderThemeButton);

detectLanguage();
renderTexts();
try {
  index = await getJson('data/index.json');
  months = index.months;
  latest = await loadSnapshot(months.at(-1).month);
  renderTexts();
  wire();
  await route();
} catch (error) {
  showError(error);
}
