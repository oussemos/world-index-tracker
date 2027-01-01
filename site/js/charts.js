import { h, svg, showTooltip, hideTooltip } from './dom.js';
import { monthLabel, monthNumber, percent } from './format.js';
import { stockLink } from './tables.js';

const seriesColor = (i) => `var(--series-${i + 1})`;

export function leaderLegend(container, { months, leaders }) {
  container.replaceChildren(...leaders.map((leader, i) => {
    const held = months.filter((m) => m.leader === leader.id).length;
    return h('span', null, h('i', { class: 'swatch', style: `background:${seriesColor(i)}` }),
      stockLink(leader.id, leader.name), ` first in ${held} of ${months.length} months`);
  }));
}

export function leaderChart(container, { months, leaders }) {
  lineChart(container, {
    months, format: percent, height: 290,
    label: 'Index weight over time of each stock that has been number one',
    series: leaders.map(({ name, weights }) => ({ name, values: weights })),
    band: months.map((m) => leaders.findIndex((l) => l.id === m.leader)),
  });
}

// Round axis values covering low to high.
function ticks(low, high, isWhole) {
  const rough = (high - low) / 4 || 1;
  const power = 10 ** Math.floor(Math.log10(rough));
  let step = [1, 2, 5, 10].map((n) => n * power).find((n) => n >= rough * 0.999);
  if (isWhole) step = Math.max(1, Math.round(step));
  const values = [];
  for (let n = Math.floor(low / step); ; n++) {
    values.push(Number((n * step).toFixed(6)));
    if (n * step >= high) return values;
  }
}

// Lines over time. `values` has one entry per month, null where there is none. Rank charts
// put 1 at the top. `band` adds a strip below the plot: the series index leading each month.
export function lineChart(container, { months, series, format, label, height = 240, isRank = false, band }) {
  const width = container.clientWidth;
  const known = series.flatMap((s) => s.values).filter((v) => v !== null);
  let scale = isRank ? ticks(Math.min(...known), Math.max(...known), true) : ticks(0, Math.max(...known));
  if (isRank && scale[0] < 1) scale[0] = 1;
  if (scale.length === 1) scale = [scale[0], scale[0] + 1];
  const box = { left: 46, right: width - 8, top: 10, bottom: height - (band ? 58 : 32) };
  const start = monthNumber(months[0].month);
  const step = (box.right - box.left) / (monthNumber(months.at(-1).month) - start + 1);
  const x = (i) => box.left + (monthNumber(months[i].month) - start + 0.5) * step;
  const share = (value) => (value - scale[0]) / (scale.at(-1) - scale[0]);
  const y = (value) => (isRank ? box.top + share(value) * (box.bottom - box.top) : box.bottom - share(value) * (box.bottom - box.top));
  const isAdjacent = (i) => i > 0 && monthNumber(months[i].month) - monthNumber(months[i - 1].month) === 1;

  const root = svg('svg', { width, height, role: 'img', 'aria-label': label });
  for (const value of scale) {
    root.append(
      svg('line', { class: y(value) === box.bottom ? 'axis' : 'grid', x1: box.left, x2: box.right, y1: y(value), y2: y(value) }),
      svg('text', { x: box.left - 6, y: y(value) + 4, 'text-anchor': 'end' }, isRank ? format(value) : `${value}%`));
  }
  series.forEach(({ values }, s) => {
    let d = '';
    values.forEach((value, i) => {
      if (value === null) return;
      const isJoined = isAdjacent(i) && values[i - 1] !== null;
      // The zero-length "h0" makes a single month visible as a dot.
      d += `${isJoined ? 'L' : 'M'}${x(i).toFixed(1)},${y(value).toFixed(1)}${isJoined ? '' : 'h0'}`;
    });
    root.append(svg('path', { d, fill: 'none', stroke: seriesColor(s), 'stroke-width': 2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }));
  });
  band?.forEach((s, i) => {
    root.append(svg('rect', { x: x(i) - step / 2, y: box.bottom + 10, width: step + 0.3, height: 14, fill: seriesColor(s) }));
  });
  yearLabels(root, months, x, height - 14, width < 600 ? 2 : 1);

  const cursor = svg('line', { class: 'axis', y1: box.top, y2: box.bottom + (band ? 24 : 0), visibility: 'hidden' });
  root.append(cursor);
  root.addEventListener('pointermove', (event) => {
    const px = event.clientX - root.getBoundingClientRect().left;
    const i = months.reduce((nearest, _, j) => (Math.abs(x(j) - px) < Math.abs(x(nearest) - px) ? j : nearest), 0);
    cursor.setAttribute('x1', x(i));
    cursor.setAttribute('x2', x(i));
    cursor.setAttribute('visibility', 'visible');
    const rows = series.map(({ name, values }, s) => ({ name, s, value: values[i] }))
      .filter(({ value }) => value !== null)
      .sort((a, b) => b.value - a.value)
      .map(({ name, s, value }) => h('p', null, h('i', { style: `background:${seriesColor(s)}` }), h('b', null, format(value)), name));
    showTooltip(event, h('div', { class: 'muted' }, monthLabel(months[i].month)), ...(rows.length ? rows : [h('p', null, 'Not in the index')]));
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
