import { C, svg, text, heading, rect, circle, line, path, poly, polygon, arrow, arc, plot, axes, hero, ground, bar, range, lerp, clamp, rng, el, g } from './lib.mjs';

// Easing functions as published by easings.net.
const E = {
  linear: (t) => t,
  inCubic: (t) => t ** 3,
  outCubic: (t) => 1 - (1 - t) ** 3,
  inOutCubic: (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2),
  outBack: (t) => 1 + 2.70158 * (t - 1) ** 3 + 1.70158 * (t - 1) ** 2,
  outBounce: (x) => {
    const n = 7.5625, d = 2.75;
    if (x < 1 / d) return n * x * x;
    if (x < 2 / d) return n * (x - 1.5 / d) ** 2 + 0.75;
    if (x < 2.5 / d) return n * (x - 2.25 / d) ** 2 + 0.9375;
    return n * (x - 2.625 / d) ** 2 + 0.984375;
  },
};
// Smooth 1D value noise in [-1, 1].
const noise = (seed) => {
  const r = rng(seed), v = range(64, () => r() * 2 - 1);
  return (x) => { const i = Math.floor(x), f = x - i; return lerp(v[i % 64], v[(i + 1) % 64], f * f * (3 - 2 * f)); };
};
const burst = (cx, cy, seed, k, a0, spread, len, color) => { const r = rng(seed); return range(k, () => { const a = a0 + (r() - 0.5) * spread, d = 20 + r() * len; return line(cx + Math.cos(a) * d * 0.6, cy + Math.sin(a) * d * 0.6, cx + Math.cos(a) * d, cy + Math.sin(a) * d, { stroke: color, strokeWidth: 5 }); }); };

export default {
  'response-latency': () => svg({ h: 300, title: 'Input lag adds up across stages' },
    text(24, 44, 'Press to pixels at 60 fps, worst case'),
    hero(70, 130, { s: 1.4 }), arrow(105, 100, 530, 100, 'dim'), rect(545, 66, 60, 50, { fill: C.panel2 }), rect(555, 76, 40, 30, { fill: C.blue }), rect(563, 116, 24, 14, { fill: C.panel2 }),
    bar(40, 160, 46, [[160, '17 ms', C.amber], [160, '17 ms', C.blue], [160, '17 ms', C.violet], [96, '10 ms', C.green]]),
    text(120, 236, 'wait to read', { size: 20, anchor: 'middle', fill: C.amber }), text(280, 236, 'simulate', { size: 20, anchor: 'middle', fill: C.blue }),
    text(440, 236, 'render', { size: 20, anchor: 'middle', fill: C.violet }), text(568, 236, 'display', { size: 20, anchor: 'middle', fill: C.green }),
    text(320, 280, 'total about 60 ms', { anchor: 'middle', weight: 700 })),

  'easing': () => svg({ h: 380, title: 'Six easing curves computed from their formulas' },
    [['linear', 'linear'], ['ease in', 'inCubic'], ['ease out', 'outCubic'], ['ease in-out', 'inOutCubic'], ['back out', 'outBack'], ['bounce out', 'outBounce']].map(([label, k], i) => {
      const x = 30 + (i % 3) * 205, y = 30 + Math.floor(i / 3) * 180, f = { x, y: y + 30, w: 170, h: 96 };
      return [line(f.x, f.y, f.x + f.w, f.y, { stroke: C.grid, strokeDasharray: '4 6' }), line(f.x, f.y + f.h, f.x + f.w, f.y + f.h, { stroke: C.line }), line(f.x, f.y, f.x, f.y + f.h, { stroke: C.line }),
        plot(E[k], { ...f, stroke: i < 4 ? C.blue : C.amber }), text(x + 85, y + 156, label, { size: 20, anchor: 'middle' })];
    })),

  'tweening': () => {
    const dots = (y, f, col) => range(9, (i) => circle(90 + 460 * f(i / 8), y, 9, { fill: col, opacity: 0.45 + i * 0.065 }));
    return svg({ h: 300, title: 'Positions at equal time steps for linear and ease out tweens' },
      [110, 230].map((y) => [line(90, y, 550, y, { stroke: C.grid }), line(90, y - 28, 90, y + 28, { stroke: C.dim }), line(550, y - 28, 550, y + 28, { stroke: C.dim })]),
      text(90, 60, 'linear: equal gaps', { fill: C.blue }), dots(110, E.linear, C.blue),
      text(90, 180, 'ease out: fast, then settles', { fill: C.amber }), dots(230, E.outCubic, C.amber),
      text(90, 284, 'start', { size: 20, anchor: 'middle', fill: C.dim }), text(550, 284, 'end', { size: 20, anchor: 'middle', fill: C.dim }));
  },

  'squash-and-stretch': () => {
    const ball = (x, y, sy, col = C.amber) => el('ellipse', { cx: x, cy: y, rx: 34 / sy, ry: 34 * sy, fill: col });
    return svg({ h: 320, title: 'A bouncing ball stretches at speed and squashes on contact' },
      ground(20, 240, 600), path('M80 150 Q150 165 200 240 Q260 110 420 92 Q500 95 560 120', { stroke: C.line, strokeDasharray: '4 9' }),
      ball(110, 165, 1.3), ball(200, 240 - 34 * 0.65, 0.65), ball(285, 162, 1.3), ball(455, 95, 1),
      text(70, 288, 'stretch', { anchor: 'middle' }), text(205, 288, 'squash', { anchor: 'middle' }), text(315, 288, 'stretch', { anchor: 'middle' }), text(475, 288, 'round at top', { anchor: 'middle' }),
      text(24, 46, 'width × height stays about the same'));
  },

  'anticipation-and-telegraphing': () => svg({ h: 330, title: 'Windup with a danger zone, strike, then recovery' },
    ground(20, 220, 600),
    // windup
    rect(105, 206, 80, 14, { fill: C.coral, opacity: 0.35 }), rect(105, 206, 80, 14, { fill: 'none', stroke: C.coral, strokeWidth: 3, strokeDasharray: '6 5' }),
    hero(75, 220, { s: 1.8, fill: C.violet }), line(70, 160, 35, 98, { stroke: C.amber, strokeWidth: 12 }),
    // strike
    hero(280, 220, { s: 1.8, fill: C.violet }), line(300, 180, 375, 214, { stroke: C.amber, strokeWidth: 12 }), arc('M262 120 C 330 90 385 140 386 192', 'text'), rect(312, 206, 80, 14, { fill: C.coral }),
    // recovery
    hero(500, 220, { s: 1.8, fill: C.violet, sy: 0.85 }), line(522, 192, 590, 216, { stroke: C.amber, strokeWidth: 12, opacity: 0.5 }),
    bar(30, 250, 36, [[310, 'windup: warning', C.amber], [70, 'hit', C.coral], [200, 'recovery', C.panel2]]),
    text(24, 46, 'Read the warning, then dodge'), text(600, 318, 'time →', { size: 20, anchor: 'end', fill: C.dim })),

  'hit-stop': () => {
    const f = { x: 60, y: 60, w: 540, h: 200 }, T = 500;
    const free = (ms) => E.inOutCubic(clamp(ms / 300));
    const stop = (ms) => free(ms < 150 ? ms : ms < 250 ? 150 : ms - 100);
    return svg({ h: 330, title: 'Swing position over time with and without a 100 ms hit stop' },
      axes({ ...f, xl: 'time', yl: 'swing position' }),
      rect(60 + 540 * 150 / T, 60, 540 * 100 / T, 200, { fill: C.amber, opacity: 0.14, rx: 0 }),
      plot((t) => free(t * T), { ...f, ran: [0, 1.15], stroke: C.line, strokeDasharray: '4 9' }),
      plot((t) => stop(t * T), { ...f, ran: [0, 1.15], stroke: C.blue, samples: 150 }),
      text(276, 290, '100 ms freeze', { anchor: 'middle', fill: C.amber }),
      text(96, 150, 'contact', { fill: C.amber, size: 20 }), arrow(172, 148, 214, 170, 'amber'),
      text(330, 64, 'dashed: no hit stop', { size: 20, fill: C.dim }), text(420, 190, 'solid: with hit stop', { size: 20, fill: C.blue }));
  },

  'screen-shake': () => {
    const T = 2.4, tr = (t) => { let v = 0, last = 0; for (const [h, a] of [[0.15, 0.5], [0.55, 0.55]]) { if (t < h) break; v = Math.max(0, v - (h - last)); v = Math.min(1, v + a); last = h; } return Math.max(0, v - (t - last)); };
    const f = { x: 60, y: 60, w: 540, h: 130 }, n = noise(7);
    return svg({ h: 360, title: 'Trauma decays linearly; shake is trauma squared; offset follows smooth noise' },
      axes({ ...f }), plot((u) => tr(u * T), { ...f, stroke: C.amber, samples: 240 }), plot((u) => tr(u * T) ** 2, { ...f, stroke: C.coral, samples: 240 }),
      text(330, 80, 'trauma', { fill: C.amber }), text(330, 112, 'shake = trauma²', { fill: C.coral }), text(64, 42, 'two hits', { size: 20, fill: C.dim }),
      line(60, 280, 600, 280, { stroke: C.line }), plot((u) => n(u * T * 16) * tr(u * T) ** 2 * 1.6, { ...f, y: 215, h: 130, ran: [-1, 1], samples: 300, stroke: C.blue, strokeWidth: 3 }),
      text(600, 344, 'camera offset over time', { size: 20, anchor: 'end', fill: C.blue }));
  },

  'hit-flash': () => {
    const row = (y, times, col) => [line(40, y, 440, y, { stroke: C.line }), times.map((t) => rect(40 + t * 400, y - 18, 16, 36, { fill: col, rx: 2 }))];
    return svg({ h: 370, title: 'A short white flash, and safe versus unsafe flash rates over one second' },
      ground(20, 130, 600), hero(150, 130, { s: 1.8, fill: C.violet }), hero(320, 130, { s: 1.8, fill: '#ffffff' }), hero(490, 130, { s: 1.8, fill: C.violet }),
      arrow(195, 90, 275, 90, 'dim'), arrow(365, 90, 445, 90, 'dim'), text(320, 40, 'white for about 50 ms', { anchor: 'middle' }),
      text(40, 184, '1 second', { size: 20, fill: C.dim }),
      row(222, [0.03, 0.37, 0.71], C.green), text(462, 230, 'safe: 3', { fill: C.green }),
      row(302, range(8, (i) => 0.02 + i * 0.122), C.coral), text(462, 310, 'unsafe: 8', { fill: C.coral }),
      text(40, 354, 'never more than 3 flashes per second', { size: 20 }));
  },

  'knockback-and-recoil': () => {
    const k = 10, pos = (t) => 1 - Math.exp(-k * t);
    return svg({ h: 300, title: 'Recoil pushes the shooter back; knockback throws the target and it slows down' },
      ground(20, 210, 600), hero(115, 210, { s: 1.8, opacity: 0.3 }), hero(95, 210, { s: 1.8 }), rect(112, 160, 48, 14, { fill: C.dim }),
      line(182, 167, 300, 167, { stroke: C.amber, strokeDasharray: '10 10', strokeWidth: 5 }),
      range(6, (i) => hero(340 + 190 * pos(i * 0.07), 210, { s: 1.8, fill: C.violet, opacity: 0.25 + i * 0.15, face: -1 })),
      arrow(130, 112, 60, 112, 'coral'), text(40, 94, 'recoil', { fill: C.coral }),
      arrow(360, 112, 560, 112, 'green'), text(460, 94, 'knockback', { fill: C.green, anchor: 'middle' }),
      text(460, 274, 'ghosts bunch as it slows', { size: 20, anchor: 'middle', fill: C.dim }));
  },

  'impact-particles-and-permanence': () => {
    const debris = (seed) => { const r = rng(seed); return range(14, () => { const x = 450 + r() * 130, s = 5 + r() * 8; return rect(x, 230 - s, s, s, { fill: C.line, rx: 1 }); }); };
    return svg({ h: 300, title: 'Bright sparks at impact; dull debris and a scorch mark remain later' },
      line(320, 30, 320, 270), heading(30, 48, 'Impact'), heading(350, 48, 'Later'),
      [60, 380].map((x) => ground(x - 30, 230, 260)), [255, 575].map((x) => rect(x, 90, 30, 140, { fill: C.panel2 })),
      burst(255, 160, 3, 26, Math.PI, 2.2, 110, C.amber), burst(255, 160, 9, 10, Math.PI, 1.6, 60, '#ffffff'),
      el('ellipse', { cx: 575, cy: 160, rx: 8, ry: 30, fill: '#000000', opacity: 0.6 }), debris(5),
      text(30, 286, 'bright, gone fast', { size: 20 }), text(350, 286, 'dull, stays', { size: 20 }));
  },

  'slow-motion': () => {
    const s = (a) => a * a * (3 - 2 * a);
    const sc = (ms) => (ms < 200 ? 1 : ms < 280 ? lerp(1, 0.25, s((ms - 200) / 80)) : ms < 800 ? 0.25 : ms < 1150 ? lerp(0.25, 1, s((ms - 800) / 350)) : 1);
    const f = { x: 80, y: 60, w: 520, h: 200 };
    return svg({ h: 330, title: 'Game speed drops to a quarter, holds, then eases back to normal' },
      axes({ ...f, xl: 'real time', yl: 'game speed' }), plot((u) => sc(u * 1400), { ...f, ran: [0, 1.15], samples: 200 }),
      text(70, 92, '100%', { size: 20, anchor: 'end', fill: C.dim }), text(70, 222, '25%', { size: 20, anchor: 'end', fill: C.dim }),
      text(215, 195, 'slow for about 0.5 s', { size: 20 }), text(590, 130, 'ease back', { size: 20, anchor: 'end' }));
  },

  'haptics': () => {
    const f = { x: 40, w: 560, h: 90 };
    const click = (t) => (t < 0.02 ? 0 : Math.sin((t - 0.02) * 2 * Math.PI * 40) * Math.exp(-(t - 0.02) * 28));
    const buzz = (t) => Math.sin(t * 2 * Math.PI * 40) * (t < 0.6 ? 0.85 : 0.85 * Math.exp(-(t - 0.6) * 7));
    return svg({ h: 340, title: 'A crisp click dies quickly; a buzzy vibration rings on' },
      text(40, 42, 'clear click: short, then stops', { fill: C.green }), line(40, 105, 600, 105, { stroke: C.grid }),
      plot(click, { ...f, y: 60, ran: [-1, 1], samples: 500, stroke: C.green, strokeWidth: 3 }),
      text(40, 196, 'buzzy: long, and rings after', { fill: C.coral }),
      rect(40, 214, 336, 90, { fill: C.coral, opacity: 0.12 }), line(40, 259, 600, 259, { stroke: C.grid }),
      plot(buzz, { ...f, y: 214, ran: [-1, 1], samples: 500, stroke: C.coral, strokeWidth: 3 }),
      text(208, 332, 'motor driven', { size: 20, anchor: 'middle', fill: C.dim }), text(488, 332, 'ringing', { size: 20, anchor: 'middle', fill: C.dim }));
  },

  'combo-feedback': () => svg({ h: 350, title: 'Each hit in a chain grows bigger and higher pitched while a timer drains' },
    range(5, (i) => { const x = 80 + i * 118, y = 190 - i * 26; return [circle(x, y, 22 + i * 7, { fill: C.amber, opacity: 0.45 + i * 0.13 }), text(x, y + 9, `×${i + 1}`, { size: 22 + i * 3, anchor: 'middle', fill: C.ink, weight: 800 })]; }),
    arrow(70, 112, 400, 40, 'violet'), text(40, 64, 'pitch rises', { fill: C.violet }),
    rect(40, 270, 560, 24, { fill: C.panel2 }), rect(40, 270, 340, 24, { fill: C.green }), arrow(372, 318, 300, 318, 'green'),
    text(40, 254, 'time left to continue', { size: 20 })),

  'feedback-hierarchy': () => {
    const cols = [['step', 1], ['hit', 2], ['kill', 3], ['boss', 4]], layers = [['sound', C.blue], ['+ flash', C.green], ['+ stop', C.amber], ['+ slow-mo', C.coral]];
    return svg({ h: 360, title: 'Rarer, more important events stack more layers of feedback' },
      cols.map(([name, k], i) => [range(k, (j) => rect(230 + i * 100, 254 - j * 52, 70, 46, { fill: layers[j][1] })), text(265 + i * 100, 336, name, { anchor: 'middle' })]),
      layers.map(([l, col], j) => text(30, 285 - j * 52, l, { fill: col })),
      text(30, 46, 'Bigger event, more layers'), line(220, 306, 610, 306, { stroke: C.dim }));
  },
};
