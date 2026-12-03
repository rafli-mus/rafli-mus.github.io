// Grafik sederhana dari JSON blok ```chart, langsung menjadi SVG tanpa pustaka tambahan. Modul murni, jadi bisa dites tanpa browser.
const COLORS = ['#4ea8ff', '#ff9d4a', '#5fd38d', '#c58bff', '#ff7a90', '#ffd166'];
const W = 640; const H = 320; const PAD = { l: 52, r: 16, t: 42, b: 46 };
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = (n) => (Math.abs(n) >= 1e6 ? `${+(n / 1e6).toFixed(1)}jt` : Math.abs(n) >= 1e3 ? `${+(n / 1e3).toFixed(1)}rb` : String(+n.toFixed(2)));
const text = (x, y, t, attrs = '') => `<text x="${x}" y="${y}" fill="#a9c1d6" font-size="12" ${attrs}>${esc(t)}</text>`;

function niceMax(v) { if (v <= 0) return 1; const p = 10 ** Math.floor(Math.log10(v)); const n = v / p; return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p; }
function parse(src) {
  let c; try { c = JSON.parse(src); } catch { return null; }
  if (!c || !['bar', 'line', 'pie'].includes(c.type) || !Array.isArray(c.labels) || !c.labels.length || c.labels.length > 60 || !Array.isArray(c.series) || !c.series.length || c.series.length > 6) return null;
  if (!c.series.every((s) => Array.isArray(s?.data) && s.data.length && s.data.every((v) => typeof v === 'number' && Number.isFinite(v)))) return null;
  return c;
}
function axes(max, min) {
  let out = '';
  for (let i = 0; i <= 4; i++) { const y = PAD.t + ((H - PAD.t - PAD.b) * i) / 4; out += `<line x1="${PAD.l}" x2="${W - PAD.r}" y1="${y}" y2="${y}" stroke="#ffffff" stroke-opacity=".1"/>${text(PAD.l - 8, y + 4, num(max - ((max - min) * i) / 4), 'text-anchor="end"')}`; }
  return out;
}
function xLabels(labels, x) {
  const step = Math.ceil(labels.length / 10);
  return labels.map((l, i) => (i % step ? '' : text(x(i), H - PAD.b + 18, String(l).slice(0, 14), 'text-anchor="middle"'))).join('');
}
function legend(series) {
  if (series.length < 2) return '';
  return series.map((s, i) => { const x = PAD.l + i * 120; return `<rect x="${x}" y="${H - 16}" width="10" height="10" rx="2" fill="${COLORS[i]}"/>${text(x + 15, H - 7, String(s.name || `Data ${i + 1}`).slice(0, 14))}`; }).join('');
}
function bar(c) {
  const all = c.series.flatMap((s) => s.data); const max = niceMax(Math.max(0, ...all)); const min = Math.min(0, ...all);
  const plotW = W - PAD.l - PAD.r; const plotH = H - PAD.t - PAD.b; const band = plotW / c.labels.length; const bw = Math.max(2, (band * 0.72) / c.series.length);
  const y = (v) => PAD.t + plotH * (1 - (v - min) / (max - min)); const zero = y(0);
  const rects = c.series.map((s, si) => c.labels.map((_, i) => { const v = s.data[i] ?? 0; const yv = y(v); return `<rect x="${PAD.l + band * i + band * 0.14 + bw * si}" y="${Math.min(yv, zero)}" width="${bw}" height="${Math.abs(zero - yv)}" rx="2" fill="${COLORS[si]}"><title>${esc(c.labels[i])}: ${v}</title></rect>`; }).join('')).join('');
  return axes(max, min) + rects + xLabels(c.labels, (i) => PAD.l + band * (i + 0.5)) + legend(c.series);
}
function line(c) {
  const all = c.series.flatMap((s) => s.data); const max = niceMax(Math.max(0, ...all)); const min = Math.min(0, ...all);
  const plotW = W - PAD.l - PAD.r; const plotH = H - PAD.t - PAD.b; const n = Math.max(1, c.labels.length - 1);
  const x = (i) => PAD.l + (plotW * i) / n; const y = (v) => PAD.t + plotH * (1 - (v - min) / (max - min));
  const paths = c.series.map((s, si) => { const pts = s.data.slice(0, c.labels.length); return `<polyline fill="none" stroke="${COLORS[si]}" stroke-width="2.5" points="${pts.map((v, i) => `${x(i)},${y(v)}`).join(' ')}"/>${pts.map((v, i) => `<circle cx="${x(i)}" cy="${y(v)}" r="3" fill="${COLORS[si]}"><title>${esc(c.labels[i])}: ${v}</title></circle>`).join('')}`; }).join('');
  return axes(max, min) + paths + xLabels(c.labels, x) + legend(c.series);
}
function pie(c) {
  const data = c.series[0].data.slice(0, c.labels.length).map((v) => Math.max(0, v)); const total = data.reduce((a, b) => a + b, 0) || 1;
  const cx = 190; const cy = H / 2 + 12; const r = 112; let a = -Math.PI / 2; let out = '';
  data.forEach((v, i) => {
    const color = COLORS[i % COLORS.length]; const sweep = (v / total) * Math.PI * 2; const b = a + sweep;
    out += sweep >= Math.PI * 2 - 1e-6 ? `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${color}"/>` : `<path d="M${cx},${cy} L${cx + r * Math.cos(a)},${cy + r * Math.sin(a)} A${r},${r} 0 ${sweep > Math.PI ? 1 : 0} 1 ${cx + r * Math.cos(b)},${cy + r * Math.sin(b)} Z" fill="${color}"><title>${esc(c.labels[i])}: ${v}</title></path>`;
    const ly = 62 + i * 24; if (i < 10) out += `<rect x="350" y="${ly - 10}" width="12" height="12" rx="3" fill="${color}"/>${text(370, ly, `${String(c.labels[i]).slice(0, 24)} (${((v / total) * 100).toFixed(1)}%)`)}`;
    a = b;
  });
  return out;
}
export function renderChart(src) {
  const c = parse(src); if (!c) return null;
  const body = { bar, line, pie }[c.type](c);
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(c.title || 'Grafik')}" xmlns="http://www.w3.org/2000/svg">${c.title ? `<text x="${W / 2}" y="24" fill="#ffffff" font-size="15" font-weight="600" text-anchor="middle">${esc(c.title)}</text>` : ''}${body}</svg>`;
}
