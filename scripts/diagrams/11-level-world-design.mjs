import { C, svg, text, heading, rect, circle, line, path, poly, polygon, arrow, arc, plot, axes, hero, ground, range, lerp, clamp, rng, mix, el, g } from './lib.mjs';

const cross = (x, y, r = 10) => line(x - r, y - r, x + r, y + r, { stroke: C.coral, strokeWidth: 6 }) + line(x + r, y - r, x - r, y + r, { stroke: C.coral, strokeWidth: 6 });
const flag = (x, y, fill = C.green) => line(x, y, x, y - 56, { stroke: C.text }) + polygon([[x, y - 56], [x + 30, y - 45], [x, y - 34]], { fill });
const cells = (x, y, s, grid, fill) => grid.map((row, j) => row.map((v, i) => rect(x + i * s, y + j * s, s + 0.4, s + 0.4, { fill: fill(v, i, j), rx: 0 })));

// Smooth value noise with seeded lattice, and a sum of octaves (fBm).
const lattice = (() => { const r = rng(11); return range(64 * 64, () => r()); })();
const smooth = (t) => t * t * (3 - 2 * t);
const noise = (x, y = 0) => {
  const xi = Math.floor(x), yi = Math.floor(y), u = smooth(x - xi), v = smooth(y - yi);
  const at = (i, j) => lattice[(((j % 64) + 64) % 64) * 64 + (((i % 64) + 64) % 64)];
  return lerp(lerp(at(xi, yi), at(xi + 1, yi), u), lerp(at(xi, yi + 1), at(xi + 1, yi + 1), u), v);
};
const fbm = (x, y, oct = 4) => { let s = 0, a = 1, f = 1, t = 0; for (let i = 0; i < oct; i++) { s += a * noise(x * f + i * 17.3, y * f + i * 9.1); t += a; a *= 0.5; f *= 2; } return s / t; };

// Cellular automata: wall if the 3x3 block (cell included) holds 5 or more walls. Outside counts as wall.
const caves = (N, seed, steps) => {
  const r = rng(seed); let m = range(N, () => range(N, () => (r() < 0.45 ? 1 : 0)));
  for (let s = 0; s < steps; s++) m = m.map((row, j) => row.map((_, i) => {
    let c = 0; for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) c += m[j + dj]?.[i + di] ?? 1; return c >= 5 ? 1 : 0; }));
  return m;
};

// BSP split, one room per leaf, sibling corridors.
const bsp = (seed) => {
  const r = rng(seed);
  const split = (x, y, w, h, d) => {
    const n = { x, y, w, h };
    if (d === 0) { const rw = w * (0.55 + 0.25 * r()), rh = h * (0.55 + 0.25 * r()); n.room = { x: x + 6 + (w - rw - 12) * r(), y: y + 6 + (h - rh - 12) * r(), w: rw, h: rh }; return n; }
    const vert = w > h, f = 0.4 + 0.2 * r();
    n.a = vert ? split(x, y, w * f, h, d - 1) : split(x, y, w, h * f, d - 1);
    n.b = vert ? split(x + w * f, y, w * (1 - f), h, d - 1) : split(x, y + h * f, w, h * (1 - f), d - 1);
    return n;
  };
  return split;
};
const anyRoom = (n) => n.room || anyRoom(n.a);

// Tiny wave function collapse: 0 water, 1 sand, 2 grass. Water and grass may not touch.
const wfc = (W_, H, seed, stopAfter = Infinity) => {
  const r = rng(seed), ok = (a, b) => Math.abs(a - b) <= 1;
  const dom = range(H, () => range(W_, () => [0, 1, 2]));
  const prop = (i, j) => { const q = [[i, j]]; while (q.length) { const [x, y] = q.pop(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const d = dom[y + dy]?.[x + dx]; if (!d) continue; const keep = d.filter((t) => dom[y][x].some((s) => ok(s, t))); if (keep.length < d.length) { dom[y + dy][x + dx] = keep; q.push([x + dx, y + dy]); } } } };
  for (let k = 0; k < stopAfter; k++) {
    let best = [], low = 9;
    dom.forEach((row, j) => row.forEach((d, i) => { if (d.length > 1) { if (d.length < low) { low = d.length; best = []; } if (d.length === low) best.push([i, j]); } }));
    if (!best.length) break;
    const [i, j] = best[Math.floor(r() * best.length)];
    dom[j][i] = [dom[j][i][Math.floor(r() * dom[j][i].length)]]; prop(i, j);
  }
  return dom;
};
const tile = (x, y, s, d) => {
  if (d.length > 1) return rect(x, y, s - 3, s - 3, { fill: C.panel, rx: 3 }) + text(x + s / 2 - 1, y + s / 2 + 6, String(d.length), { size: 20, anchor: 'middle', fill: C.dim });
  const t = d[0], out = rect(x, y, s - 3, s - 3, { fill: [C.blue, C.amber, C.green][t], rx: 3 });
  const o = { stroke: C.ink, strokeWidth: 3 };
  if (t === 0) return out + path(`M${x + 7} ${y + s / 2}q6 -8 12 0t12 0`, o);
  if (t === 1) return out + [[0.3, 0.35], [0.65, 0.55], [0.4, 0.7]].map(([a, b]) => circle(x + a * s, y + b * s, 2.5, { fill: C.ink })).join('');
  return out + path(`M${x + 12} ${y + 28}l4 -14l4 14l4 -14l4 14`, o);
};

// Bridson Poisson disc sampling in a w x h box.
const poisson = (w, h, rad, seed, k = 30) => {
  const r = rng(seed), pts = [[w / 2, h / 2]], active = [pts[0]];
  while (active.length) {
    const i = Math.floor(r() * active.length), [ax, ay] = active[i]; let found = false;
    for (let t = 0; t < k && !found; t++) {
      const a = r() * Math.PI * 2, d = rad * Math.sqrt(1 + 3 * r()), p = [ax + d * Math.cos(a), ay + d * Math.sin(a)];
      if (p[0] < 0 || p[1] < 0 || p[0] > w || p[1] > h || pts.some(([x, y]) => (x - p[0]) ** 2 + (y - p[1]) ** 2 < rad * rad)) continue;
      pts.push(p); active.push(p); found = true;
    }
    if (!found) active.splice(i, 1);
  }
  return pts;
};

// Nearest hit of a ray against axis-aligned boxes and the room bounds.
const cast = (ox, oy, a, boxes) => {
  const dx = Math.cos(a), dy = Math.sin(a); let best = 2000;
  for (const [x, y, w, h, outer] of boxes) {
    const tx = [(x - ox) / dx, (x + w - ox) / dx].sort((p, q) => p - q), ty = [(y - oy) / dy, (y + h - oy) / dy].sort((p, q) => p - q);
    const n = Math.max(tx[0], ty[0]), f = Math.min(tx[1], ty[1]);
    if (n <= f && f > 0) { const t = outer ? f : n; if (t > 0 && t < best) best = t; }
  }
  return [ox + dx * best, oy + dy * best];
};

export default {
  'greyboxing': () => {
    const room = (x, mode) => {
      const sk = mode === 0, ar = mode === 2;
      const st = (fill) => (sk ? { fill: 'none', stroke: C.dim, strokeWidth: 2, strokeDasharray: '7 6' } : { fill, rx: 2 });
      return [rect(x, 80, 190, 190, { fill: ar ? '#2a2036' : C.panel }),
        rect(x + 10, 230, 170, 30, st(ar ? '#7a5a43' : C.panel2)), rect(x + 110, 180, 60, 50, st(ar ? C.amber : C.line)),
        rect(x + 25, 110, 45, 120, st(ar ? '#6b7f8f' : C.line)),
        ar ? [path(`M${x + 33} 150a14 16 0 0 1 28 0v25h-28z`, { fill: C.blue, stroke: C.ink, strokeWidth: 3 }), line(x + 110, 196, x + 170, 196, { stroke: C.ink }), line(x + 110, 214, x + 170, 214, { stroke: C.ink }), range(6, (i) => line(x + 18 + i * 30, 232, x + 18 + i * 30, 258, { stroke: C.ink, strokeWidth: 2 }))] : '',
        sk ? '' : hero(x + 90, 230)];
    };
    return svg({ h: 330, title: 'One room as a dashed plan, then plain grey blocks to playtest, then finished art' },
      room(15, 0), room(225, 1), room(435, 2), arrow(204, 165, 222, 165), arrow(414, 165, 432, 165),
      text(110, 52, '1. Plan', { anchor: 'middle' }), text(320, 52, '2. Greybox', { anchor: 'middle', fill: C.amber }), text(530, 52, '3. Art', { anchor: 'middle' }),
      text(320, 310, 'test and change it here', { anchor: 'middle', fill: C.amber }));
  },
  'level-metrics': () => {
    const k = 80, y = 280, dim = (x, h, label) => [arrow(x, y - 4, x, y - h * k + 4, 'amber', { both: true }), text(x + 10, y - h * k / 2 + 8, label, { size: 20, fill: C.amber })];
    return svg({ h: 350, title: 'Side view to scale: a 1.8 metre character, a 2.5 metre door and a step, gap and ledge measured against it' },
      ground(20, y, 370), ground(470, y - k, 150, 110), hero(80, y, { s: 1.8 * k / 42, sx: 0.9 }), dim(122, 1.8, '1.8 m'),
      rect(200, y - 2.5 * k, 100, 2.5 * k, { fill: 'none', stroke: C.blue, strokeWidth: 5 }), dim(312, 2.5, '2.5 m'), text(250, y + 36, 'door 1.25 m', { anchor: 'middle', size: 20 }),
      arrow(394, y + 14, 466, y + 14, 'green', { both: true }), text(430, y + 46, 'gap?', { anchor: 'middle', fill: C.green }), dim(496, 1, ''),
      text(508, y - 34, 'ledge?', { size: 20, weight: 700 }), arc('M330 170 C 380 110 440 130 500 182', 'green'),
      text(400, 62, 'measure jumps', { fill: C.green }), text(400, 90, 'in your game', { fill: C.green }));
  },
  'landmarks-and-wayfinding': () => {
    const blocks = [[150, 24, 85, 66], [255, 36, 90, 80], [360, 26, 85, 70], [70, 185, 110, 80], [200, 240, 100, 66], [320, 262, 110, 70], [500, 142, 80, 80]];
    return svg({ h: 360, title: 'Top-down map: from the start plaza a player can see three distinct landmarks that each mark a district' },
      blocks.map(([x, y, w, h]) => rect(x, y, w, h, { fill: C.panel2 })),
      [[80, 80], [560, 80], [560, 300]].map(([x, y]) => line(300, 180, x, y, { stroke: C.amber, strokeDasharray: '5 9', opacity: 0.8 })),
      polygon([[80, 44], [112, 108], [48, 108]], { fill: C.coral }), circle(560, 80, 34, { fill: C.violet }), rect(544, 260, 32, 80, { fill: C.green, rx: 2 }),
      circle(300, 180, 15, { fill: C.blue, stroke: C.text, strokeWidth: 3 }),
      text(36, 140, 'tower', { fill: C.coral }), text(560, 140, 'dome', { anchor: 'middle', fill: C.violet }), text(526, 330, 'mast', { anchor: 'end', fill: C.green }),
      text(24, 330, 'you: pick a goal', { fill: C.blue }));
  },
  'signposting-and-affordance': () => {
    const wall = (x) => [rect(x + 40, 130, 220, 170, { fill: C.panel2, rx: 2 }), ground(x + 10, 300, 270)];
    return svg({ h: 350, title: 'A plain wall gives no hint; the same wall with a painted ledge, handholds and a lamp shows it can be climbed' },
      line(320, 30, 320, 330), heading(30, 48, 'No cue', { fill: C.coral }), heading(350, 48, 'Cued', { fill: C.green }),
      wall(10), wall(330), hero(90, 300), hero(410, 300),
      circle(500, 100, 58, { fill: C.amber, opacity: 0.18 }), circle(500, 100, 11, { fill: C.amber }),
      line(370, 130, 590, 130, { stroke: C.amber, strokeWidth: 9 }), [270, 232, 194, 160].map((y, i) => rect(445 + (i % 2) * 34, y, 30, 10, { fill: C.amber, rx: 3 })),
      arc('M412 244 C 415 205 425 190 440 178', 'green'), text(160, 100, 'climb? unclear', { anchor: 'middle' }), text(350, 100, 'lamp', { fill: C.amber }), text(530, 230, 'grips', { fill: C.amber }));
  },
  'loops-and-shortcuts': () => {
    const rm = (x, y, label, fill = C.panel2) => rect(x - 28, y - 22, 56, 44, { fill }) + (label ? text(x, y + 8, label, { anchor: 'middle', size: 22, weight: 700, fill: fill === C.panel2 ? C.text : C.ink }) : '');
    const way = (pts) => poly(pts, { stroke: C.line, strokeWidth: 10 });
    const side = (ox, loop) => {
      const P = [[60, 270], [60, 190], [60, 110], [150, 110], [240, 110], [240, 190]].map(([x, y]) => [x + ox, y]);
      return [way(P), P.map(([x, y], i) => rm(x, y, i === 0 ? 'S' : i === 5 ? 'B' : '', i === 0 ? C.blue : i === 5 ? C.coral : C.panel2)),
        loop ? [arrow(ox + 222, 208, ox + 96, 266, 'green'), line(ox + 150, 224, ox + 170, 260, { stroke: C.green, strokeWidth: 7 })]
          : [arc(`M${ox + 212} 190 L${ox + 212} 140 L${ox + 90} 140 L${ox + 90} 250`, 'coral', { strokeDasharray: '8 7' })]];
    };
    return svg({ h: 350, title: 'Dead-end route forces a long walk back; a one-way door opened from the far side makes a short loop home' },
      line(320, 30, 320, 320), heading(30, 48, 'Dead end', { fill: C.coral }), heading(350, 48, 'Loop', { fill: C.green }),
      side(0, false), side(330, true), text(30, 330, 'walk it all back', { size: 20 }), text(350, 330, 'door opens from B side', { size: 20 }));
  },
  'pacing-curves': () => {
    // Director state machine: build until intensity peaks, sustain 4 s, fade, relax 35 s.
    const r = rng(5), pts = []; let s = 'build', v = 0.1, t0 = 0; const relax = [];
    for (let t = 0; t <= 180; t += 0.5) {
      if (s === 'build') { v += (r() < 0.25 ? 0.075 : -0.004); if (v >= 0.85) { v = Math.min(v, 1); s = 'sustain'; t0 = t; } }
      else if (s === 'sustain') { v = clamp(v + (r() - 0.45) * 0.08, 0.82, 1); if (t - t0 >= 4) s = 'fade'; }
      else if (s === 'fade') { v -= 0.025; if (v < 0.6) { s = 'relax'; t0 = t; } }
      else { v = Math.max(0.08, v - 0.025); if (t - t0 >= 35) { relax.push([t0, t]); s = 'build'; } }
      pts.push([60 + t * 3, 280 - clamp(v) * 210]);
    }
    return svg({ h: 350, title: 'Intensity over three minutes: it builds to a peak threshold, holds briefly, falls, then rests before building again' },
      relax.map(([a, b]) => rect(60 + a * 3, 70, (b - a) * 3, 210, { fill: C.green, opacity: 0.14, rx: 0 })),
      axes({ x: 60, y: 60, w: 550, h: 220, xl: 'time', yl: 'intensity' }),
      line(60, 280 - 0.85 * 210, 610, 280 - 0.85 * 210, { stroke: C.coral, strokeDasharray: '6 8' }), text(610, 46, 'peak threshold', { fill: C.coral, anchor: 'end', size: 20 }),
      poly(pts), text(60, 342, 'shaded: relax', { fill: C.green }));
  },
  'introduce-develop-twist-conclude': () => {
    const panel = (x, y, label) => rect(x, y, 295, 150, { fill: C.panel }) + text(x + 12, y + 30, label, { size: 22, weight: 700 });
    const plat = (x, y, w = 60) => rect(x, y, w, 13, { fill: C.amber, rx: 3 });
    const floor = (x, y, w) => ground(x, y, w, 20);
    const spikes = (x, y, k) => range(k, (i) => polygon([[x + i * 18, y], [x + 9 + i * 18, y - 16], [x + 18 + i * 18, y]], { fill: C.coral }));
    return svg({ h: 340, title: 'Four stages of one moving platform: learn it safely, cross spikes with it, ride a falling one, then a final combined run to the goal' },
      panel(15, 15, '1. Introduce'), floor(27, 135, 270), plat(130, 108), arrow(115, 90, 205, 90, 'green', { both: true }), hero(65, 135),
      panel(330, 15, '2. Develop'), floor(342, 135, 60), floor(550, 135, 62), spikes(408, 155, 8), plat(445, 112), arrow(430, 94, 520, 94, 'green', { both: true }), hero(370, 135),
      panel(15, 175, '3. Twist'), floor(27, 290, 60), floor(235, 290, 62), spikes(93, 315, 8), plat(130, 266), arrow(160, 284, 160, 316, 'coral'), hero(160, 266), text(285, 208, 'it falls!', { anchor: 'end', fill: C.coral }),
      panel(330, 175, '4. Conclude'), floor(342, 290, 40), floor(565, 290, 47), spikes(388, 315, 9), plat(400, 272, 45), plat(480, 250, 45), arrow(402, 245, 448, 245, 'green', { both: true }), arrow(540, 262, 540, 300, 'coral'), flag(580, 290), hero(362, 290));
  },
  'arenas-and-cover': () => {
    const k = 70, y = 270, h = (x, m, label, fill) => [rect(x, y - m * k, 56, m * k, { fill, rx: 3 }), text(x + 28, y + 45, label, { anchor: 'middle', size: 20 })];
    return svg({ h: 365, title: 'Side view of knee, waist and head height objects beside a character, and a top view of an arena with cover and two flanking routes' },
      ground(15, y, 320, 20), hero(45, y, { s: 1.8 * k / 42, sx: 0.8 }), h(90, 0.5, '≤0.5', C.line), h(175, 1.2, '1-1.25', C.amber), h(260, 1.75, '≥1.75', C.green),
      text(24, 46, 'Height (metres)'), text(118, 342, 'none', { anchor: 'middle', size: 20 }), text(203, 342, 'low', { anchor: 'middle', size: 20, fill: C.amber }), text(288, 342, 'high', { anchor: 'middle', size: 20, fill: C.green }),
      rect(360, 70, 260, 240, { fill: C.panel, stroke: C.line, strokeWidth: 3 }),
      [[425, 140, 50, 18], [520, 140, 50, 18], [472, 200, 40, 40], [420, 245, 50, 18], [530, 245, 50, 18]].map(([a, b, c, d]) => rect(a, b, c, d, { fill: C.amber, rx: 3 })),
      circle(490, 290, 11, { fill: C.blue }), circle(490, 96, 11, { fill: C.coral }),
      arc('M472 290 C 370 280 370 120 470 98', 'green', { strokeDasharray: '7 7' }), arc('M508 290 C 610 280 610 120 510 98', 'green', { strokeDasharray: '7 7' }),
      text(490, 46, 'Top view: flanks', { anchor: 'middle' }), text(490, 336, 'you to enemy', { anchor: 'middle', size: 20, fill: C.dim }));
  },
  'sightlines-and-vistas': () => {
    const room = [20, 60, 600, 260, true], walls = [[190, 60, 40, 100], [190, 220, 40, 100], [390, 130, 70, 90]];
    const o = [80, 190];
    const fan = range(721, (i) => cast(o[0], o[1], (Math.PI * 2 * i) / 720, [room, ...walls]));
    return svg({ h: 360, title: 'Computed visibility from the player: through a gap in the wall only a narrow strip of the next room can be seen, and one object lies hidden' },
      rect(20, 60, 600, 260, { fill: C.panel }), polygon(fan, { fill: C.amber, opacity: 0.3 }),
      walls.map(([x, y, w, h]) => rect(x, y, w, h, { fill: C.panel2, stroke: C.line, strokeWidth: 3, rx: 2 })),
      circle(o[0], o[1], 13, { fill: C.blue }), circle(525, 175, 13, { fill: C.coral }), circle(590, 262, 13, { fill: C.green }),
      text(24, 42, 'Lit: what the player can see', { fill: C.amber }), text(580, 130, 'hidden', { anchor: 'end', fill: C.coral }), text(560, 270, 'seen', { anchor: 'end', fill: C.green, size: 20 }),
      text(36, 348, 'you', { fill: C.blue }), text(210, 348, 'gap', { anchor: 'middle' }));
  },
  'environmental-storytelling': () => svg({ h: 340, title: 'A room that implies a past event: broken window, toppled chair, spilled cup and footprints leading to an open safe' },
    rect(20, 20, 600, 260, { fill: C.panel }), ground(20, 280, 600, 40),
    rect(60, 60, 120, 110, { fill: '#10233a', stroke: C.dim, strokeWidth: 5 }), path('M120 64l-14 36l24 14l-20 30M130 114l34 -10M106 100l-34 8', { stroke: C.text, strokeWidth: 3 }),
    [[90, 268], [120, 275], [142, 265]].map(([x, y]) => polygon([[x, y], [x + 14, y - 16], [x + 22, y + 2]], { fill: C.blue })),
    g({ transform: 'translate(245 262) rotate(100)' }, path('M0 0v-60M0 -30h34v30', { stroke: C.amber, strokeWidth: 9 })),
    rect(330, 210, 90, 10, { fill: C.amber }), line(340, 220, 340, 276, { stroke: C.amber, strokeWidth: 7 }), line(410, 220, 410, 276, { stroke: C.amber, strokeWidth: 7 }),
    rect(372, 196, 30, 14, { fill: C.text, rx: 2 }), path('M402 214c20 4 10 30 22 50', { stroke: '#a5673f', strokeWidth: 7 }),
    range(5, (i) => el('ellipse', { cx: 200 + i * 62, cy: 296 + (i % 2) * 12, rx: 13, ry: 6, fill: C.dim })),
    rect(500, 160, 80, 90, { fill: C.line }), rect(512, 172, 56, 66, { fill: C.ink, rx: 2 }), polygon([[580, 160], [610, 176], [610, 264], [580, 250]], { fill: C.panel2, stroke: C.dim }),
    text(120, 48, 'broken in', { anchor: 'middle', size: 20 }), text(285, 160, 'struggle?', { anchor: 'middle', size: 20 }), text(540, 140, 'emptied', { anchor: 'middle', size: 20 }), text(340, 332, 'which way they went', { size: 20, fill: C.dim })),
  'tilemaps-and-autotiling': () => {
    // Marching squares: corner bits TL=1 TR=2 BR=4 BL=8 pick one of 16 tiles.
    const V = ['000000', '001100', '011110', '011111', '001111', '000110', '000000'].map((r) => [...r].map(Number));
    const piece = (x, y, s, c) => {
      const P = [[0, 0], [1, 0], [1, 1], [0, 1]], pts = [];
      P.forEach(([a, b], i) => { const [na, nb] = P[(i + 1) % 4]; if (c[i]) pts.push([x + a * s, y + b * s]); if (c[i] !== c[(i + 1) % 4]) pts.push([x + ((a + na) / 2) * s, y + ((b + nb) / 2) * s]); });
      return rect(x, y, s, s, { fill: C.panel, stroke: C.line, strokeWidth: 1.5, rx: 0 }) + (pts.length ? polygon(pts, { fill: C.green }) : '') + c.map((v, i) => circle(x + P[i][0] * s, y + P[i][1] * s, 3.5, { fill: v ? C.text : C.line })).join('');
    };
    const bits = (m) => [m & 1, (m >> 1) & 1, (m >> 2) & 1, (m >> 3) & 1];
    return svg({ h: 360, title: 'Marching squares autotiling: sixteen tiles, one per corner combination, and a map assembled from them by summing corner bits' },
      text(24, 40, '16 tiles by corner bits'), range(16, (m) => piece(28 + (m % 4) * 66, 58 + Math.floor(m / 4) * 66, 52, bits(m))),
      text(350, 40, 'Assembled map'), V.slice(0, -1).map((row, j) => row.slice(0, -1).map((_, i) => piece(366 + i * 45, 56 + j * 45, 45, [V[j][i], V[j][i + 1], V[j + 1][i + 1], V[j + 1][i]]))),
      text(24, 346, 'index = TL·1 + TR·2 + BR·4 + BL·8', { size: 20, fill: C.dim }));
  },
  'noise-terrain': () => {
    const wave = (y, fn, color) => line(30, y, 270, y, { stroke: C.grid }) + plot(fn, { x: 30, y: y - 25, w: 240, h: 50, dom: [0, 4], samples: 120, stroke: color, strokeWidth: 3 });
    const sum = (x) => fbm(x, 0.5, 3);
    const W_ = 40, H = 34;
    const map = range(H, (j) => range(W_, (i) => Math.pow(fbm(i / 9, j / 9, 4), 1.6)));
    const flat = map.flat().sort((a, b) => a - b), q = (p) => flat[Math.floor(p * (flat.length - 1))];
    const lv = [q(0.35), q(0.45), q(0.72), q(0.9)];
    const col = (v) => (v < lv[0] ? '#27618f' : v < lv[1] ? C.amber : v < lv[2] ? '#4f9d63' : v < lv[3] ? '#7d8796' : C.text);
    return svg({ h: 360, title: 'Three layers of smooth noise at doubling detail add up to a terrain line, and the same method in two dimensions gives a map with water, sand, grass, rock and snow' },
      text(30, 40, 'Octaves'), wave(85, (x) => noise(x, 0.5), C.blue), wave(150, (x) => 0.5 + (noise(2 * x + 17.3, 9.6) - 0.5) * 0.5, C.violet), wave(215, (x) => 0.5 + (noise(4 * x + 34.6, 18.7) - 0.5) * 0.25, C.green),
      text(30, 268, 'Sum', { fill: C.amber }), plot(sum, { x: 30, y: 270, w: 240, h: 70, dom: [0, 4], samples: 120, stroke: C.amber }),
      cells(310, 56, 7.8, map, col), text(310, 40, '2D, coloured by height'), text(310, 348, 'water to snow', { size: 20, fill: C.dim }));
  },
  'cellular-automata-caves': () => {
    const N = 32;
    return svg({ h: 300, title: 'Cave generation run on a real grid: random 45 percent walls, then after one step and after five steps of the wall rule' },
      [0, 1, 5].map((s, k) => [cells(16 + k * 208, 62, 6, caves(N, 8, s), (v) => (v ? C.panel2 : C.amber)), text(112 + k * 208, 44, ['random', '1 step', '5 steps'][k], { anchor: 'middle' })]),
      text(320, 284, 'light = floor · dark = wall', { anchor: 'middle', size: 20, fill: C.dim }));
  },
  'bsp-dungeons': () => {
    const root = bsp(4)(20, 60, 390, 270, 3);
    const splits = [], rooms = [], halls = [];
    const walk = (n, d) => {
      if (n.room) { rooms.push(n.room); return; }
      splits.push(rect(n.a.x, n.a.y, n.a.w, n.a.h, { fill: 'none', stroke: C.line, strokeWidth: 1.5 + (2 - d), rx: 0 }), rect(n.b.x, n.b.y, n.b.w, n.b.h, { fill: 'none', stroke: C.line, strokeWidth: 1.5 + (2 - d), rx: 0 }));
      const [p, q] = [anyRoom(n.a), anyRoom(n.b)].map((m) => [m.x + m.w / 2, m.y + m.h / 2]);
      halls.push(poly([p, [q[0], p[1]], q], { stroke: C.amber, strokeWidth: 9 }));
      walk(n.a, d + 1); walk(n.b, d + 1);
    };
    walk(root, 0);
    const tree = (x, y, w, d) => (d === 3 ? [rect(x - 8, y - 8, 16, 16, { fill: C.blue, rx: 2 })] : [-1, 1].map((s) => [line(x, y, x + (s * w) / 2, y + 62, { stroke: C.dim }), tree(x + (s * w) / 2, y + 62, w / 2, d + 1)]).concat(circle(x, y, 7, { fill: C.text })));
    return svg({ h: 360, title: 'A rectangle split in two three times gives eight leaves; each gets a room and sibling parts are joined by corridors, mirrored by a binary tree' },
      splits, halls, rooms.map((m) => rect(m.x, m.y, m.w, m.h, { fill: C.blue, rx: 3 })), tree(525, 90, 92, 0),
      text(24, 42, 'Split, add rooms, connect'), text(525, 42, 'Split tree', { anchor: 'middle' }), text(525, 316, '8 leaves', { anchor: 'middle', fill: C.blue }), text(525, 346, '= 8 rooms', { anchor: 'middle', fill: C.blue }));
  },
  'wave-function-collapse': () => {
    const part = wfc(7, 6, 6, 9), full = wfc(7, 6, 6);
    const draw = (x, d) => d.map((row, j) => row.map((c, i) => tile(x + i * 41, 62 + j * 41, 41, c)));
    return svg({ h: 360, title: 'Wave function collapse run on a grid: midway, undecided cells show how many tile options remain; at the end every neighbour pair is legal, with sand always between water and grass' },
      draw(20, part), draw(333, full), arrow(309, 185, 329, 185), text(163, 42, 'midway: options left', { anchor: 'middle' }), text(476, 42, 'finished', { anchor: 'middle' }),
      text(320, 344, 'rule: water never touches grass', { anchor: 'middle', fill: C.amber }));
  },
  'poisson-disc-sampling': () => {
    const good = poisson(280, 230, 27, 3), r = rng(9), bad = good.map(() => [r() * 280, r() * 230]);
    const draw = (x, pts, fill) => rect(x - 8, 62, 296, 246, { fill: C.panel }) + pts.map(([a, b]) => circle(x + a, 70 + b, 6, { fill })).join('');
    return svg({ h: 350, title: 'The same number of points: purely random ones clump and leave holes, while Poisson disc points keep a minimum distance and spread evenly' },
      draw(24, bad, C.coral), draw(336, good, C.green), heading(20, 44, 'Uniform random', { fill: C.coral }), heading(332, 44, 'Poisson disc', { fill: C.green }),
      circle(336 + good[0][0], 70 + good[0][1], 27, { fill: 'none', stroke: C.text, strokeWidth: 2 }), text(336, 338, 'no two closer than r', { size: 20 }), text(24, 338, 'clumps and gaps', { size: 20 }));
  },
};
