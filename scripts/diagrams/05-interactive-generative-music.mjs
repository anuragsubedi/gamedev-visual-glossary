import { C, svg, text, heading, rect, circle, line, path, poly, arrow, plot, axes, range, clamp, rng } from './lib.mjs';

const TAU = Math.PI * 2;
const wave = (x, y, w, amp, fn, color, o = {}) => poly(range(301, (i) => [x + (w * i) / 300, y - amp * fn(i / 300)]), { stroke: color, strokeWidth: 2.5, ...o });
// Toussaint / Bjorklund: repeatedly distribute the remainder groups.
const bjorklund = (k, n) => {
  let a = range(k, () => [1]), b = range(n - k, () => [0]);
  while (b.length > 1) { const m = Math.min(a.length, b.length), joined = range(m, (i) => [...a[i], ...b[i]]); const rest = a.length > m ? a.slice(m) : b.slice(m); a = joined; b = rest; }
  return [...a, ...b].flat();
};

export default {
  'beat-bar-and-quantisation': () => {
    const x = (beat) => 40 + beat * 70;
    return svg({ h: 300, title: 'A request in the middle of a bar is carried out at the next bar line' },
      text(x(3), 110, 'bar 1', { anchor: 'middle' }), text(x(6), 110, 'bar 2', { anchor: 'middle' }),
      line(x(0), 160, x(8), 160, { stroke: C.dim }),
      range(9, (i) => line(x(i), i % 4 ? 146 : 116, x(i), i % 4 ? 174 : 204, { stroke: i % 4 ? C.line : C.text, strokeWidth: i % 4 ? 3 : 5 })),
      range(8, (i) => text(x(i) + 35, 190, String((i % 4) + 1), { anchor: 'middle', fill: C.dim, size: 20 })),
      circle(x(1.6), 160, 11, { fill: C.amber }), arrow(x(1.6), 62, x(1.6), 140, 'amber'), text(x(1.6), 46, 'request', { anchor: 'middle', fill: C.amber }),
      circle(x(4), 160, 12, { fill: C.green }), arrow(x(4), 62, x(4), 140, 'green'), text(x(4) + 40, 46, 'change happens', { anchor: 'middle', fill: C.green }),
      arrow(x(1.6), 240, x(4), 240, 'dim', { both: true }), text((x(1.6) + x(4)) / 2, 272, 'wait', { anchor: 'middle', fill: C.dim }));
  },
  'look-ahead-scheduling': () => {
    const X = (ms) => 40 + ms * 2.3;
    const wakes = [0, 29, 52, 85, 108, 140], notes = [20, 70, 120, 170, 220];
    return svg({ h: 360, title: 'Uneven timer wake-ups with overlapping look-ahead windows book evenly spaced notes' },
      text(24, 40, 'timer wakes: uneven', { fill: C.amber }),
      wakes.map((t, i) => [circle(X(t), 72, 9, { fill: C.amber }), rect(X(t), 92 + i * 24, X(t + 100) - X(t), 14, { fill: C.amber, opacity: 0.35 })]),
      text(616, 120, '100 ms', { anchor: 'end', fill: C.amber, size: 20 }), text(616, 146, 'windows', { anchor: 'end', fill: C.amber, size: 20 }),
      text(24, 274, 'audio clock: notes exactly on time', { fill: C.green }), line(40, 310, 600, 310, { stroke: C.dim }),
      notes.map((t) => line(X(t), 292, X(t), 328, { stroke: C.green, strokeWidth: 6 })),
      arrow(X(20), 350, X(70), 350, 'dim', { both: true }), text(X(70) + 12, 352, 'equal gaps', { size: 20, fill: C.dim }));
  },
  'vertical-layering': () => {
    const x0 = 130, w = 480, inten = (u) => clamp(u * 1.15), x = (u) => x0 + u * w;
    const layers = [['lead', 0.8, C.coral], ['drums', 0.55, C.amber], ['bass', 0.3, C.green], ['pads', 0, C.violet]];
    return svg({ h: 380, title: 'Intensity rising over time brings in pads, bass, drums and lead layers' },
      text(24, 72, 'intensity'), line(x0, 100, x0 + w, 100), plot(inten, { x: x0, y: 30, w, h: 70, stroke: C.blue }),
      layers.map(([name, th, col], i) => { const y = 148 + i * 60; return [text(24, y + 8, name, { fill: col }),
        rect(x0, y - 22, w, 44, { fill: C.panel }),
        range(96, (k) => { const u = k / 96, g = clamp((inten(u) - th) / 0.15 + (th === 0 ? 1 : 0)); const h = 4 + g * 32 * (0.55 + 0.45 * Math.abs(Math.sin(k * 1.7 + i))); return rect(x(u) + 1, y - h / 2, 3, h, { fill: g > 0 ? col : C.line, rx: 1 }); })]; }),
      text(x0 + w, 374, 'time', { anchor: 'end', size: 20, fill: C.dim }));
  },
  'stingers': () => {
    const x = (b) => 40 + b * 80;
    const gain = (u) => { const b = u * 7; return b > 3 && b < 5 ? 0.6 : 1; };
    return svg({ h: 320, title: 'A stinger waits for the next beat, plays over the music, and the music dips' },
      range(8, (i) => [line(x(i), 90, x(i), 280, { stroke: C.line, strokeDasharray: '4 8' })]),
      text(24, 304, 'beat lines', { size: 20, fill: C.dim }),
      circle(x(2.4), 66, 10, { fill: C.amber }), text(x(2.4) - 18, 72, 'event', { anchor: 'end', fill: C.amber }), arrow(x(2.4) + 12, 66, x(3) - 6, 104, 'amber'),
      rect(x(3), 110, 160, 50, { fill: C.amber }), text(x(4), 143, 'stinger', { anchor: 'middle', fill: C.ink, weight: 700 }),
      wave(x(0), 230, 560, 40, (u) => gain(u) * (0.6 * Math.sin(TAU * 28 * u) + 0.4 * Math.sin(TAU * 43 * u)), C.violet),
      text(616, 72, 'music dips under it', { anchor: 'end', fill: C.violet }));
  },
  'crossfades': () => {
    const panel = (x, fa, fb, name, note) => { const o = { x, y: 90, w: 260, h: 180, ran: [0, 1.2] };
      return [heading(x, 44, name), line(x, 270, x + 260, 270, { stroke: C.dim }), line(x, 90, x, 270, { stroke: C.dim }),
        plot(fa, { ...o, stroke: C.blue }), plot(fb, { ...o, stroke: C.green }), plot((t) => fa(t) ** 2 + fb(t) ** 2, { ...o, stroke: C.amber, strokeDasharray: '8 7' }),
        text(x, 302, note, { fill: C.amber, size: 20 })]; };
    return svg({ h: 350, title: 'Combined power dips in a linear crossfade and stays flat in an equal-power crossfade' },
      panel(30, (t) => 1 - t, (t) => t, 'Linear', 'power dips to half'),
      panel(350, (t) => Math.cos((t * Math.PI) / 2), (t) => Math.sin((t * Math.PI) / 2), 'Equal power', 'power stays level'),
      line(320, 30, 320, 310), text(30, 336, 'blue: out, green: in, dashed: total power', { size: 20, fill: C.dim }));
  },
  'midi': () => {
    const notes = [[0, 1, 60, 100], [1, 1, 63, 70], [2, 1, 67, 90], [3, 1, 70, 50], [4, 2, 72, 120], [6, 1, 67, 80], [7, 1, 63, 60]];
    const x = (t) => 100 + t * 63, y = (n) => 60 + (72 - n) * 13;
    return svg({ h: 370, title: 'Piano roll of notes by pitch and time with velocity shown underneath' },
      [60, 63, 67, 70, 72].map((n) => [line(100, y(n) + 6, 604, y(n) + 6, { stroke: C.grid })]),
      text(24, 40, 'note number', { fill: C.dim, size: 20 }), [60, 67, 72].map((n) => text(86, y(n) + 13, String(n), { anchor: 'end', size: 20 })),
      notes.map(([t, d, n, v]) => rect(x(t) + 2, y(n), d * 63 - 4, 13, { fill: C.blue, opacity: 0.4 + (v / 127) * 0.6, rx: 3 })),
      text(24, 264, 'velocity (how hard)', { fill: C.dim, size: 20 }), line(100, 340, 604, 340, { stroke: C.dim }),
      notes.map(([t, , , v]) => [line(x(t) + 6, 340, x(t) + 6, 340 - v * 0.6, { stroke: C.amber, strokeWidth: 5 }), circle(x(t) + 6, 340 - v * 0.6, 7, { fill: C.amber })]),
      text(604, 366, 'time', { anchor: 'end', size: 20, fill: C.dim }));
  },
  'scales-and-chords-for-code': () => {
    const root = 48, scale = [0, 3, 5, 7, 10], white = [0, 2, 4, 5, 7, 9, 11], black = [1, 3, 6, 8, 10];
    const degree = (n) => { const d = n - root, i = scale.indexOf(d % 12); return i < 0 ? null : Math.floor(d / 12) * 5 + i; };
    const ww = 40, x0 = 40, whites = [], blacks = [];
    for (let o = 0; o < 2; o++) {
      white.forEach((s, i) => whites.push([x0 + (o * 7 + i) * ww, root + o * 12 + s]));
      black.forEach((s) => { const left = white.filter((w) => w < s).length; blacks.push([x0 + (o * 7 + left) * ww - 13, root + o * 12 + s]); });
    }
    return svg({ h: 340, title: 'C minor pentatonic degrees marked on a two-octave keyboard' },
      heading(24, 44, 'C minor pentatonic: [0, 3, 5, 7, 10]'),
      whites.map(([x, n]) => { const d = degree(n); return [rect(x, 80, ww - 3, 180, { fill: C.text, rx: 3 }), d === null ? '' : [circle(x + 18.5, 232, 17, { fill: C.blue }), text(x + 18.5, 239, String(d), { anchor: 'middle', fill: C.ink, weight: 700, size: 20 })]]; }),
      blacks.map(([x, n]) => { const d = degree(n); return [rect(x, 80, 26, 108, { fill: C.ink, stroke: C.line, strokeWidth: 2, rx: 3 }), d === null ? '' : [circle(x + 13, 162, 13, { fill: C.amber }), text(x + 13, 169, String(d), { anchor: 'middle', fill: C.ink, weight: 700, size: 20 })]]; }),
      text(40, 294, 'numbers are degrees: 0 to 4, then 5 to 9', { fill: C.dim }), text(40, 324, 'random degree in, in-key note out', { fill: C.dim }));
  },
  'step-sequencers-and-arpeggiators': () => {
    const rows = [['kick', [0, 4, 8, 12], C.blue], ['snare', [4, 12], C.amber], ['hat', [2, 6, 10, 14, 15], C.green]];
    const arp = [0, 3, 7, 10, 12, 15, 19, 22];
    return svg({ h: 380, title: 'A sixteen step drum grid and a rising arpeggio that repeats' },
      rows.map(([name, on, col], r) => [text(24, 52 + r * 44, name, { fill: col }), range(16, (i) => rect(104 + i * 31 + Math.floor(i / 4) * 5, 30 + r * 44, 27, 30, { fill: on.includes(i) ? col : C.panel2, rx: 4 }))]),
      line(24, 166, 616, 166), text(24, 200, 'arpeggio up: C minor 7, two octaves', { fill: C.violet }),
      range(16, (i) => rect(104 + i * 31 + Math.floor(i / 4) * 5, 356 - arp[i % 8] * 6, 27, 12, { fill: C.violet, rx: 3 })),
      text(24, 366, 'low', { size: 20, fill: C.dim }), text(24, 240, 'high', { size: 20, fill: C.dim }));
  },
  'euclidean-rhythms': () => {
    const ring = (cx, k, n, col) => { const pat = bjorklund(k, n), R = 76, cy = 140; const p = (i) => [cx + R * Math.sin((TAU * i) / n), cy - R * Math.cos((TAU * i) / n)];
      const hits = pat.map((v, i) => (v ? p(i) : null)).filter(Boolean);
      return [circle(cx, cy, R, { fill: 'none', stroke: C.line, strokeWidth: 2 }), poly([...hits, hits[0]], { stroke: col, strokeWidth: 2 }),
        pat.map((v, i) => circle(...p(i), v ? 11 : 6, { fill: v ? col : C.dim })),
        text(cx, 270, `E(${k},${n})`, { anchor: 'middle', fill: col, weight: 700, size: 24 }),
        text(cx, 304, pat.map((v) => (v ? 'x' : '.')).join(''), { anchor: 'middle', size: 20, fontFamily: 'monospace' })]; };
    return svg({ h: 330, title: 'Euclidean rhythms E(3,8), E(5,8) and E(7,16) drawn as rings' },
      text(320, 36, 'step 1 at the top, clockwise', { anchor: 'middle', size: 20, fill: C.dim }),
      ring(110, 3, 8, C.blue), ring(320, 5, 8, C.amber), ring(530, 7, 16, C.green));
  },
  'generative-music': () => {
    const T = 100, X = (s) => 110 + (s / T) * 500;
    return svg({ h: 320, title: 'Loops of 17, 19 and 23 seconds drift apart after starting together' },
      [[17, C.blue], [19, C.amber], [23, C.green]].map(([len, col], r) => { const y = 66 + r * 66; return [text(24, y + 26, `${len} s`, { fill: col }),
        range(Math.ceil(T / len), (i) => { const a = i * len, b = Math.min(T, a + len); return [rect(X(a) + 1, y, X(b) - X(a) - 3, 38, { fill: col, opacity: i % 2 ? 0.3 : 0.55, rx: 4 }), line(X(a) + 2, y - 4, X(a) + 2, y + 42, { stroke: C.text, strokeWidth: 4 })]; })]; }),
      arrow(110, 268, 610, 268, 'dim'), text(110, 298, '0 s', { size: 20, fill: C.dim }), text(610, 298, '100 s', { anchor: 'end', size: 20, fill: C.dim }),
      text(320, 36, 'white ticks: each loop restarts', { anchor: 'middle', size: 20, fill: C.dim }));
  },
  'audio-reactive-visuals': () => {
    const r = rng(5), N = 1200, hits = [0.05, 0.3, 0.55, 0.68, 0.82];
    const sig = range(N, (i) => { const t = i / N; let v = 0.06 * (r() * 2 - 1); for (const h of hits) if (t >= h) v += Math.exp(-(t - h) / 0.045) * Math.sin(TAU * 70 * (t - h)) * 0.9; return clamp(v, -1, 1); });
    const rms = range(120, (f) => Math.sqrt(sig.slice(f * 10, f * 10 + 10).reduce((a, v) => a + v * v, 0) / 10));
    let y = 0; const env = rms.map((v) => { y += (v - y) * (v > y ? 0.7 : 0.18); return y; });
    const X = (u) => 30 + u * 420;
    return svg({ h: 360, title: 'Waveform, smoothed loudness with onset marks, and three frequency band bars' },
      text(30, 38, 'waveform', { fill: C.dim }), poly(sig.map((v, i) => [X(i / N), 100 - v * 50]), { stroke: C.blue, strokeWidth: 1.5 }),
      text(30, 196, 'loudness + onsets', { fill: C.dim }), line(30, 320, 450, 320, { stroke: C.dim }),
      poly(env.map((v, i) => [X(i / 120), 320 - v * 130]), { stroke: C.green }),
      hits.map((h) => [line(X(h), 214, X(h), 320, { stroke: C.amber, strokeDasharray: '5 6' }), circle(X(h), 336, 8, { fill: C.amber })]),
      [['low', 0.85, C.coral], ['mid', 0.55, C.amber], ['high', 0.3, C.violet]].map(([name, v, col], i) => { const x = 490 + i * 46; return [rect(x, 100, 30, 220, { fill: C.panel }), rect(x, 320 - v * 220, 30, v * 220, { fill: col }), text(x + 15, 346, name, { anchor: 'middle', size: 20 })]; }),
      text(550, 84, 'bands', { anchor: 'middle', fill: C.dim }));
  },
};
