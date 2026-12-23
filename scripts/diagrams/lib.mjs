// Tiny dependency-free SVG toolkit shared by every diagram module.
// Canvas is 640 wide so labels stay readable on a phone. Text below 20px throws.
export const W = 640;
export const C = {
  bg: '#0f1522', panel: '#1b2436', panel2: '#26324a', line: '#4a5b7a', grid: '#263249',
  text: '#f3f6fb', dim: '#b7c3d8', ink: '#0f1522',
  blue: '#5cc8ff', amber: '#ffc24b', coral: '#ff7f70', green: '#6ee7a0', violet: '#bda4ff',
};
const FONT = "Inter, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";
const n = (v) => (typeof v === 'number' ? String(Math.round(v * 100) / 100) : v);
export const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const attrs = (o) => Object.entries(o).filter(([, v]) => v !== undefined && v !== null && v !== false)
  .map(([k, v]) => ` ${k.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase())}="${esc(n(v))}"`).join('');
/** Raw element; camelCase attribute names become kebab-case. */
export const el = (tag, a = {}, body = '') => `<${tag}${attrs(a)}${body === '' ? '/>' : `>${body}</${tag}>`}`;
export const g = (a, ...kids) => el('g', a, kids.flat(Infinity).join('') || ' ');

/** Complete document. `title` is required and is announced by screen readers. */
export function svg({ h = 320, title, defs = '' }, ...body) {
  if (!title) throw new Error('svg(): title is required');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${h}" width="${W}" height="${h}" role="img" font-family="${FONT}">`
    + `<title>${esc(title)}</title>`
    + `<defs>${['text', 'dim', 'blue', 'amber', 'coral', 'green', 'violet'].map((k) =>
      `<marker id="a-${k}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="${C[k]}"/></marker>`).join('')}${defs}</defs>`
    + `<rect width="${W}" height="${h}" rx="14" fill="${C.bg}"/>${body.flat(Infinity).filter(Boolean).join('')}</svg>\n`;
}

/** Text. anchor: start | middle | end. (x, y) is the baseline. */
export function text(x, y, s, { size = 22, fill = C.text, anchor = 'start', weight = 500, ...o } = {}) {
  if (size < 20) throw new Error(`text "${s}" is ${size}px; minimum is 20`);
  return el('text', { x, y, fontSize: size, fill, textAnchor: anchor, fontWeight: weight, ...o }, esc(s));
}
/** Panel heading, 24px bold. */
export const heading = (x, y, s, o = {}) => text(x, y, s, { size: 24, weight: 700, ...o });
// Square cells often touch: crisp edges stop hairline gaps between them when the picture is shown small.
export const rect = (x, y, w, h, o = {}) => el('rect', { x, y, width: w, height: h, rx: 6, fill: C.panel, shapeRendering: o.rx === 0 && !o.stroke ? 'crispEdges' : undefined, ...o });
export const circle = (cx, cy, r, o = {}) => el('circle', { cx, cy, r, fill: C.blue, ...o });
export const line = (x1, y1, x2, y2, o = {}) => el('line', { x1, y1, x2, y2, stroke: C.line, strokeWidth: 3, strokeLinecap: 'round', ...o });
export const path = (d, o = {}) => el('path', { d, fill: 'none', stroke: C.blue, strokeWidth: 4, strokeLinecap: 'round', strokeLinejoin: 'round', ...o });
export const poly = (pts, o = {}) => path('M' + pts.map(([x, y]) => `${n(x)} ${n(y)}`).join('L'), o);
export const polygon = (pts, o = {}) => el('polygon', { points: pts.map((p) => p.map(n).join(',')).join(' '), fill: C.panel2, ...o });
/** Straight arrow. color is a palette key: text dim blue amber coral green violet. both:true = two heads. */
export const arrow = (x1, y1, x2, y2, color = 'text', { both, ...o } = {}) =>
  line(x1, y1, x2, y2, { stroke: C[color], strokeWidth: 3.5, markerEnd: `url(#a-${color})`, markerStart: both ? `url(#a-${color})` : undefined, ...o });
/** Curved arrow from an SVG path string. */
export const arc = (d, color = 'text', o = {}) => path(d, { stroke: C[color], strokeWidth: 3.5, markerEnd: `url(#a-${color})`, ...o });
/** Rounded box with one centred label (or an array of lines). */
export function box(x, y, w, h, label, { fill = C.panel2, color = C.text, size = 22, stroke, weight = 600, ...o } = {}) {
  const ls = [].concat(label), lh = size * 1.2;
  return rect(x, y, w, h, { fill, stroke, strokeWidth: stroke ? 3 : undefined, rx: 10, ...o })
    + ls.map((s, i) => text(x + w / 2, y + h / 2 + size * 0.35 + (i - (ls.length - 1) / 2) * lh, s, { size, fill: color, anchor: 'middle', weight })).join('');
}
/** Sampled function plot. dom=[x0,x1], ran=[y0,y1], frame {x,y,w,h}; y grows upward. */
export function plot(fn, { x, y, w, h, dom = [0, 1], ran = [0, 1], samples = 90, ...o }) {
  const pts = [];
  for (let i = 0; i <= samples; i++) {
    const t = dom[0] + (dom[1] - dom[0]) * (i / samples), v = fn(t);
    if (Number.isFinite(v)) pts.push([x + (w * i) / samples, y + h - (h * (v - ran[0])) / (ran[1] - ran[0])]);
  }
  return poly(pts, o);
}
/** L-shaped axes with optional captions. The x caption sits 28px below the axis. */
export const axes = ({ x, y, w, h, xl, yl }) => [
  line(x, y, x, y + h, { stroke: C.dim }), line(x, y + h, x + w, y + h, { stroke: C.dim }),
  xl && text(x + w, y + h + 28, xl, { size: 20, fill: C.dim, anchor: 'end' }),
  yl && text(x, y - 12, yl, { size: 20, fill: C.dim })].filter(Boolean).join('');
/** Little player character; (x, y) = centre of the feet. */
export const hero = (x, y, { s = 1, fill = C.blue, opacity, sx = 1, sy = 1, face = 1 } = {}) =>
  g({ transform: `translate(${n(x)} ${n(y)}) scale(${n(s * sx * face)} ${n(s * sy)})`, opacity },
    el('rect', { x: -15, y: -42, width: 30, height: 42, rx: 9, fill }), el('circle', { cx: 6, cy: -28, r: 4, fill: C.ink }));
/** Solid ground block with a bright top edge. */
export const ground = (x, y, w, h = 30) => rect(x, y, w, h, { fill: C.panel2, rx: 3 }) + line(x + 2, y, x + w - 2, y, { stroke: C.dim, strokeWidth: 4 });
/** Segmented horizontal bar: segs = [[width, label, fill], ...]; labels are dark text on bright fills. */
export function bar(x, y, h, segs, { size = 20 } = {}) {
  let cx = x;
  return segs.map(([w, label, fill]) => { const s = rect(cx, y, w, h, { fill, rx: 4 }) + (label ? text(cx + w / 2, y + h / 2 + 7, label, { size, anchor: 'middle', fill: fill === C.panel || fill === C.panel2 ? C.text : C.ink, weight: 700 }) : ''); cx += w; return s; }).join('');
}
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const range = (k, f = (i) => i) => Array.from({ length: k }, (_, i) => f(i));
/** Deterministic random numbers in [0,1) so rebuilt diagrams never change. */
export function rng(seed = 1) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
/** Blend two #rrggbb colours. */
export const mix = (a, b, t) => '#' + [1, 3, 5].map((i) => Math.round(lerp(parseInt(a.slice(i, i + 2), 16), parseInt(b.slice(i, i + 2), 16), clamp(t))).toString(16).padStart(2, '0')).join('');
