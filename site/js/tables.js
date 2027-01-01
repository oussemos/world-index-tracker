import { h } from './dom.js';
import { points } from './format.js';

export const stockLink = (id, name) => h('a', { class: 'stock-link', href: `#stock=${id}` }, name);
export const stockCell = (stock, detail) =>
  h('td', { class: 'stock' }, stockLink(stock.id, stock.name), h('small', null, [stock.ticker, detail].filter(Boolean).join(' · ')));
export const num = (...content) => h('td', { class: 'num' }, ...content);
export const change = (value) => num(h('span', { class: value > 0 ? 'up' : value < 0 ? 'down' : null }, points(value)));

export function table(headings, rows) {
  return h('div', { class: 'table' }, h('table', null,
    h('thead', null, h('tr', null, headings.map(([label, kind]) => h('th', { class: kind, scope: 'col' }, label)))),
    h('tbody', null, rows)));
}
