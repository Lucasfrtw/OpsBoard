import {compare} from './model.js';

const ids = ['arrival', 'service', 'agents', 'saving', 'proposed', 'hours'];
const defaults = [12, 15, 2, 40, 3, 8];
const presets = {support: defaults, orders: [24, 8, 3, 50, 4, 8], incident: [6, 25, 2, 20, 2, 12]};
const $ = id => document.getElementById(id);
const format = n => n.toLocaleString('en-US', {maximumFractionDigits: 2});
const plot = {left: 48, right: 692, top: 28, bottom: 218};
let latest;
let chartGeometry;
let inspectedHour = 8;

function svg(tag, attrs, text) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
  if (text !== undefined) node.textContent = text;
  return node;
}

function chart(a, b) {
  const node = $('chart');
  node.replaceChildren();
  const max = Math.max(1, ...a.map(v => v.unfinished), ...b.map(v => v.unfinished));
  const ceiling = Math.ceil(max / 4) * 4;
  const x = i => plot.left + i / (a.length - 1) * (plot.right - plot.left);
  const y = n => plot.bottom - n / ceiling * (plot.bottom - plot.top);

  for (let i = 0; i <= 4; i++) {
    const value = ceiling * i / 4;
    node.append(svg('line', {x1: plot.left, x2: plot.right, y1: y(value), y2: y(value), class: 'gridline'}),
      svg('text', {x: 39, y: y(value) + 4, 'text-anchor': 'end'}, value));
  }
  for (let i = 0; i < a.length; i++) {
    if (i !== 0 && i !== a.length - 1 && i % Math.max(1, Math.ceil((a.length - 1) / 6))) continue;
    node.append(svg('text', {x: x(i), y: 243, 'text-anchor': 'middle'}, i + 'h'));
  }
  for (const [series, cls] of [[a, 'baseline-line'], [b, 'proposal-line']]) {
    node.append(svg('polyline', {points: series.map((v, i) => x(i) + ',' + y(v.unfinished)).join(' '), class: cls}));
    for (let i = 0; i < series.length; i++) {
      node.append(svg('circle', {cx: x(i), cy: y(series[i].unfinished), r: 3, class: cls}));
    }
  }
  const guide = svg('g', {'aria-hidden': 'true', class: 'chart-guide'});
  node.append(guide);
  chartGeometry = {x, y, guide};
  $('inspect-hour').max = a.length - 1;
  inspectedHour = Math.min(inspectedHour, a.length - 1);
  inspect(inspectedHour);
}

function describe(point) {
  return point.queued + ' waiting · ' + point.inService + ' in service · ' + point.completed + ' completed';
}

function inspect(hour, showTooltip = false) {
  if (!latest || !chartGeometry) return;
  const {current, proposed} = latest;
  inspectedHour = Math.max(0, Math.min(current.timeline.length - 1, Math.round(hour)));
  const a = current.timeline[inspectedHour], b = proposed.timeline[inspectedHour];
  const {x, y, guide} = chartGeometry;
  $('inspect-hour').value = inspectedHour;
  $('inspect-hour').setAttribute('aria-valuetext', 'Hour ' + inspectedHour + ': current ' + a.unfinished + ', proposed ' + b.unfinished + ' unfinished');
  $('inspect-value').textContent = inspectedHour + ' h';
  $('inspect-current').textContent = a.unfinished + ' unfinished';
  $('inspect-proposed').textContent = b.unfinished + ' unfinished';
  $('inspect-current-breakdown').textContent = describe(a);
  $('inspect-proposed-breakdown').textContent = describe(b);

  guide.replaceChildren(
    svg('line', {x1: x(inspectedHour), x2: x(inspectedHour), y1: plot.top, y2: plot.bottom, class: 'inspection-line'}),
    svg('circle', {cx: x(inspectedHour), cy: y(a.unfinished), r: 5, class: 'inspection-current'}),
    svg('circle', {cx: x(inspectedHour), cy: y(b.unfinished), r: 5, class: 'inspection-proposed'})
  );

  const tooltip = $('chart-tooltip');
  tooltip.hidden = !showTooltip;
  if (showTooltip) {
    const title = document.createElement('strong');
    title.textContent = 'Hour ' + inspectedHour;
    const currentLine = document.createElement('span');
    currentLine.textContent = 'Current: ' + a.unfinished + ' unfinished';
    const proposedLine = document.createElement('span');
    proposedLine.textContent = 'Proposed: ' + b.unfinished + ' unfinished';
    const delta = document.createElement('small');
    delta.textContent = 'Difference (proposed − current): ' + (b.unfinished - a.unfinished);
    tooltip.replaceChildren(title, currentLine, proposedLine, delta);
    tooltip.classList.toggle('align-right', inspectedHour < current.timeline.length / 2);
  }
}

function validateFields() {
  let valid = true;
  for (const id of ids) {
    const input = $(id + '-number');
    const ok = input.validity.valid && Number.isFinite(input.valueAsNumber);
    input.setAttribute('aria-invalid', String(!ok));
    $(id + '-error').textContent = ok ? '' : 'Enter ' + input.min + '–' + input.max + ' in steps of ' + input.step + '.';
    if (!ok) valid = false;
  }
  $('input-status').textContent = valid ? 'Drag a slider or enter an exact value.' : 'Correct the highlighted values. Showing the last valid experiment.';
  $('export').disabled = !valid;
  return valid;
}

function render() {
  if (!validateFields()) { $('chart-tooltip').hidden = true; return; }
  const [arrivalsPerHour, serviceMinutes, agents, saving, proposedAgents, hours] = ids.map(id => $(id + '-number').valueAsNumber);
  const input = {arrivalsPerHour, serviceMinutes, agents, saving, proposedAgents, hours};
  const {current: a, proposed: b} = compare(input);
  latest = {schemaVersion: 2, model: 'deterministic-fifo', input, current: a, proposed: b};
  const delta = b.completed - a.completed, waitDelta = b.averageWait - a.averageWait;
  $('headline').textContent = delta > 0 ? delta + ' more requests completed' : delta < 0 ? Math.abs(delta) + ' fewer requests completed' : 'Same completion count';
  $('explanation').textContent = 'Over ' + hours + ' hours, the proposed scenario completes ' + b.completed + ' of ' + b.arrivals + ' incoming requests. Average wait among started requests ' + (waitDelta > 0 ? 'increases by ' : waitDelta < 0 ? 'decreases by ' : 'changes by ') + format(Math.abs(waitDelta)) + ' min.';
  $('throughput').textContent = b.completed + ' / ' + b.arrivals;
  $('throughput-detail').textContent = 'Current: ' + a.completed;
  $('wait').textContent = format(b.averageWait) + ' min';
  $('wait-detail').textContent = 'Current: ' + format(a.averageWait) + ' min';
  $('backlog').textContent = b.unfinished;
  $('backlog-detail').textContent = 'Current: ' + a.unfinished;
  $('chart-summary').textContent = 'At hour ' + hours + ': ' + a.unfinished + ' current vs ' + b.unfinished + ' proposed unfinished requests.';
  chart(a.timeline, b.timeline);
  const rows = [
    ['Agents', agents, proposedAgents],
    ['Handling time', format(serviceMinutes) + ' min', format(serviceMinutes * (1 - saving / 100)) + ' min'],
    ['Offered load', format(a.offeredLoad) + '%', format(b.offeredLoad) + '%'],
    ['Agent utilization', format(a.utilization) + '%', format(b.utilization) + '%'],
    ['Started requests', a.started, b.started],
    ['Completed', a.completed, b.completed],
    ['Unfinished', a.unfinished, b.unfinished],
    ['Mean wait (started)', format(a.averageWait) + ' min', format(b.averageWait) + ' min'],
    ['90th percentile wait', format(a.p90Wait) + ' min', format(b.p90Wait) + ' min']
  ];
  $('comparison').replaceChildren(...rows.map(row => {
    const tr = document.createElement('tr');
    for (const [i, value] of row.entries()) {
      const cell = document.createElement(i === 0 ? 'th' : 'td');
      if (i === 0) cell.scope = 'row';
      cell.textContent = value;
      tr.append(cell);
    }
    return tr;
  }));
}

function setValues(values) {
  ids.forEach((id, i) => { $(id).value = values[i]; $(id + '-number').value = values[i]; });
  inspectedHour = values[5];
  render();
}

$('preset').addEventListener('change', () => {
  const values = presets[$('preset').value];
  if (values) setValues(values);
});

for (const id of ids) {
  const slider = $(id), number = $(id + '-number');
  slider.addEventListener('input', () => {
    number.value = slider.value;
    $('preset').value = 'custom';
    if (id === 'hours') inspectedHour = Number(slider.value);
    render();
  });
  number.addEventListener('input', () => {
    $('preset').value = 'custom';
    if (number.validity.valid && Number.isFinite(number.valueAsNumber)) {
      slider.value = number.value;
      if (id === 'hours') inspectedHour = number.valueAsNumber;
    }
    render();
  });
}
$('inspect-hour').addEventListener('input', () => inspect(Number($('inspect-hour').value)));
$('chart').addEventListener('pointermove', event => {
  const node = $('chart'), transform = node.getScreenCTM();
  if (!transform || !latest) return;
  const p = new DOMPoint(event.clientX, event.clientY).matrixTransform(transform.inverse());
  if (p.x < plot.left || p.x > plot.right || p.y < plot.top || p.y > plot.bottom) {
    $('chart-tooltip').hidden = true;
    return;
  }
  inspect((p.x - plot.left) / (plot.right - plot.left) * latest.input.hours, true);
});
$('chart').addEventListener('pointerleave', () => { $('chart-tooltip').hidden = true; });
$('reset').onclick = () => { $('preset').value = 'support'; setValues(defaults); };
$('export').onclick = () => {
  if (!latest || !validateFields()) return;
  const url = URL.createObjectURL(new Blob([JSON.stringify(latest, null, 2)], {type: 'application/json'}));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = 'flowlab-experiment.json';
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
render();
