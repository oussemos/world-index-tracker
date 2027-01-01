import { h, svg, showTooltip, hideTooltip } from './dom.js';
import { monthLabel, monthNumber, percent } from './format.js';

const seriesColor = (i) => `var(--series-${i + 1})`;

export function leaderLegend(container, { months, leaders }) {
  container.replaceChildren(...leaders.map((leader, i) => {
    const held = months.filter((m) => m.leader === leader.id).length;
    return h('span', null, h('i', { class: 'swatch', style: `background:${seriesColor(i)}` }),
      `${leader.name}: first in ${held} of ${months.length} months`);
  }));
}

export function leaderChart(container, { months, leaders }) {
  const width = container.clientWidth;
  const height = 290;
  const box = { left: 32, right: width - 8, top: 10, bottom: 232 };
  const start = monthNumber(months[0].month);
  const step = (box.right - box.left) / (monthNumber(months.at(-1).month) - start + 1);
  const x = (i) => box.left + (monthNumber(months[i].month) - start + 0.5) * step;
  const max = Math.ceil(Math.max(...leaders.flatMap((l) => l.weights)));
  const y = (value) => box.bottom - (value / max) * (box.bottom - box.top);
  const adjacent = (i) => i > 0 && monthNumber(months[i].month) - monthNumber(months[i - 1].month) === 1;

  const root = svg('svg', { width, height, role: 'img', 'aria-label': 'Line chart of the index weight of each stock that has been number one' });
  for (let value = 0; value <= max; value++) {
    root.append(
      svg('line', { class: value ? 'grid' : 'axis', x1: box.left, x2: box.right, y1: y(value), y2: y(value) }),
      svg('text', { x: box.left - 6, y: y(value) + 4, 'text-anchor': 'end' }, `${value}%`));
  }
  leaders.forEach(({ weights }, s) => {
    let d = '';
    weights.forEach((w, i) => {
      if (w !== null) d += `${adjacent(i) && weights[i - 1] !== null ? 'L' : 'M'}${x(i).toFixed(1)},${y(w).toFixed(1)}`;
    });
    root.append(svg('path', { d, fill: 'none', stroke: seriesColor(s), 'stroke-width': 2, 'stroke-linejoin': 'round' }));
  });
  months.forEach((m, i) => {
    root.append(svg('rect', { x: x(i) - step / 2, y: 242, width: step + 0.3, height: 14, fill: seriesColor(leaders.findIndex((l) => l.id === m.leader)) }));
  });
  yearLabels(root, months, x, 276, width < 600 ? 2 : 1);

  const cursor = svg('line', { class: 'axis', y1: box.top, y2: 256, visibility: 'hidden' });
  root.append(cursor);
  root.addEventListener('pointermove', (event) => {
    const px = event.clientX - root.getBoundingClientRect().left;
    const i = months.reduce((best, _, j) => (Math.abs(x(j) - px) < Math.abs(x(best) - px) ? j : best), 0);
    cursor.setAttribute('x1', x(i));
    cursor.setAttribute('x2', x(i));
    cursor.setAttribute('visibility', 'visible');
    showTooltip(event, h('div', { class: 'muted' }, monthLabel(months[i].month)),
      ...leaders.map((l, s) => ({ l, s, w: l.weights[i] })).filter(({ w }) => w !== null).sort((a, b) => b.w - a.w)
        .map(({ l, s, w }) => h('p', null, h('i', { style: `background:${seriesColor(s)}` }), h('b', null, percent(w)), l.name)));
  });
  root.addEventListener('pointerleave', () => { cursor.setAttribute('visibility', 'hidden'); hideTooltip(); });
  container.replaceChildren(root);
}

function yearLabels(root, months, x, y, every) {
  months.forEach((m, i) => {
    const year = Number(m.month.slice(0, 4));
    const first = i > 0 && months[i - 1].month.slice(0, 4) !== m.month.slice(0, 4);
    if (first && year % every === 0) root.append(svg('text', { x: x(i), y }, String(year)));
  });
}

// Joined above the axis, left below it. Each period is one clickable column.
export function changesChart(container, periods, { unit, selected, label, onSelect }) {
  const axis = 30;
  const minimum = unit === 'month' ? 7 : 23;
  const width = Math.max(container.clientWidth, axis + periods.length * minimum);
  const height = 250;
  const column = (width - axis) / periods.length;
  const bar = Math.min(column - 2, 40);
  const most = { joined: Math.max(...periods.map((p) => p.joined)), left: Math.max(...periods.map((p) => p.left)) };
  const scale = (height - 60) / (most.joined + most.left);
  const zero = 18 + most.joined * scale;

  const root = svg('svg', { width, height });
  const tick = [200, 100, 50, 20, 10].find((t) => t <= Math.min(most.joined, most.left)) ?? 5;
  for (const value of [tick, 0, -tick]) {
    root.append(
      svg('line', { class: value ? 'grid' : 'axis', x1: axis, x2: width, y1: zero - value * scale, y2: zero - value * scale }),
      svg('text', { x: axis - 6, y: zero - value * scale + 4, 'text-anchor': 'end' }, String(Math.abs(value))));
  }
  let current;
  periods.forEach((p, i) => {
    const x = axis + i * column + (column - bar) / 2;
    const isSelected = p.key === selected;
    const group = svg('g', {
      class: `bar-group${isSelected ? ' selected' : ''}`,
      onclick: () => onSelect(p),
      onpointermove: (event) => showTooltip(event, h('div', { class: 'muted' }, label(p)),
        h('p', null, h('i', { style: 'background:var(--joined)' }), h('b', null, String(p.joined)), 'joined'),
        h('p', null, h('i', { style: 'background:var(--left)' }), h('b', null, String(p.left)), 'left')),
      onpointerleave: hideTooltip,
    },
    svg('rect', { class: 'hit', x: axis + i * column, y: 0, width: column, height: height - 22 }),
    svg('path', { class: 'bar-joined', d: roundedBar(x, zero - 1, bar, -p.joined * scale) }),
    svg('path', { class: 'bar-left', d: roundedBar(x, zero + 1, bar, p.left * scale) }));
    if (unit === 'year') {
      group.append(
        svg('text', { x: x + bar / 2, y: zero - p.joined * scale - 6, 'text-anchor': 'middle' }, String(p.joined)),
        svg('text', { x: x + bar / 2, y: zero + p.left * scale + 15, 'text-anchor': 'middle' }, String(p.left)),
        svg('text', { x: x + bar / 2, y: height - 6, 'text-anchor': 'middle' }, column < 34 ? `’${p.key.slice(2)}` : p.key));
    } else if (i === 0 || p.key.slice(0, 4) !== periods[i - 1].key.slice(0, 4)) {
      group.append(svg('text', { x, y: height - 6 }, p.key.slice(0, 4)));
    }
    if (isSelected) current = axis + i * column;
    root.append(group);
  });
  const scroll = container.scrollLeft;
  const isFirst = !container.hasChildNodes() || container.dataset.unit !== unit;
  container.dataset.unit = unit;
  container.replaceChildren(root);
  container.scrollLeft = isFirst ? width : scroll;
  if (current !== undefined && (current < container.scrollLeft || current > container.scrollLeft + container.clientWidth - column)) {
    container.scrollLeft = current - container.clientWidth / 2;
  }
}

function roundedBar(x, base, width, length) {
  const size = Math.abs(length);
  if (size < 0.5) return '';
  const r = Math.min(4, width / 3, size);
  const sign = Math.sign(length);
  const end = base + length;
  return `M${x},${base}V${end - sign * r}Q${x},${end} ${x + r},${end}H${x + width - r}Q${x + width},${end} ${x + width},${end - sign * r}V${base}Z`;
}
