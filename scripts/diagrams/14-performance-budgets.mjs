import { C, svg, text, heading, rect, circle, line, path, poly, polygon, arrow, plot, axes, hero, range, lerp, clamp, rng, mix, el, bar } from './lib.mjs';

const f1 = (v) => Math.round(v * 10) / 10;
const label = (x, y, s, o = {}) => text(x, y, s, { size: 20, anchor: 'middle', ...o });
// Computed image: equal neighbouring cells merge into one path per colour.
function field(x, y, w, h, cell, fn) {
  const by = new Map();
  const nx = Math.round(w / cell), ny = Math.round(h / cell);
  for (let j = 0; j < ny; j++) {
    let start = 0, cur = null;
    for (let i = 0; i <= nx; i++) {
      const c = i < nx ? fn(x + (i + 0.5) * cell, y + (j + 0.5) * cell, i, j) : null;
      if (c !== cur) {
        if (cur) { const len = f1((i - start) * cell); by.set(cur, (by.get(cur) || '') + `M${f1(x + start * cell)} ${f1(y + j * cell)}h${len}v${f1(cell + 0.4)}h-${len}z`); }
        start = i; cur = c;
      }
    }
  }
  return [...by].map(([fill, d]) => el('path', { d, fill, shapeRendering: 'crispEdges' })).join('');
}
const grey = (v) => { const c = Math.round(v / 8) * 8; return '#' + Math.min(255, c).toString(16).padStart(2, '0').repeat(3); };
const shape = (kind, x, y, r, fill) => (kind === 0 ? circle(x, y, r, { fill }) : kind === 1 ? rect(x - r, y - r, 2 * r, 2 * r, { fill, rx: 2 }) : polygon([[x, y - r], [x + r, y + r], [x - r, y + r]], { fill }));
const KIND = [C.blue, C.amber, C.green];

export default {
  'frame-budget': () => {
    const px = 14; // pixels per millisecond
    return svg({ h: 330, title: 'Time available per frame at 30, 60, 90 and 120 frames per second' },
      [30, 60, 90, 120].map((fps, i) => {
        const ms = 1000 / fps, y = 40 + i * 64;
        return [text(20, y + 27, `${fps} FPS`, { size: 22 }), rect(120, y, ms * px, 40, { fill: i % 2 ? C.green : C.blue }),
          text(130 + ms * px > 540 ? 120 + ms * px - 10 : 130 + ms * px, y + 27, `${ms.toFixed(1)} ms`, { size: 22, fill: i === 0 ? C.ink : C.text, anchor: i === 0 ? 'end' : 'start', weight: 700 })];
      }),
      text(120, 312, 'longer bar = more time per frame', { size: 20, fill: C.dim }));
  },

  'frame-pacing': () => {
    const step = 84, x0 = 40;
    const row = (y, name, frames, color) => {
      let k = 0;
      return [heading(x0, y - 14, name, { fill: color }), frames.map(([f, n], i) => {
        const s = rect(x0 + k * step + 2, y, n * step - 4, 46, { fill: [C.blue, C.amber, C.violet, C.green][i % 4] })
          + label(x0 + k * step + (n * step) / 2, y + 30, f, { fill: C.ink, weight: 700, size: 22 });
        k += n; return s;
      })];
    };
    return svg({ h: 340, title: 'Even and uneven delivery of the same number of frames' },
      row(66, 'Even', [['A', 2], ['B', 2], ['C', 2]], C.green),
      row(186, 'Uneven', [['A', 3], ['B', 1], ['C', 2]], C.coral),
      range(7, (i) => line(x0 + i * step, 250, x0 + i * step, 268, { stroke: C.dim })), line(x0, 260, x0 + 6 * step, 260, { stroke: C.dim }),
      text(x0, 296, 'ticks: 60 Hz screen refreshes', { size: 20, fill: C.dim }),
      text(x0, 326, 'uneven holds: 50, 17, 33 ms', { size: 20 }));
  },

  'draw-calls': () => {
    const setup = (x, y, w) => rect(x, y, w, 40, { fill: C.coral, rx: 3 });
    const draw = (x, y, w) => rect(x, y, w, 40, { fill: C.blue, rx: 3 });
    return svg({ h: 350, title: 'CPU time for six separate draw calls against one combined call' },
      heading(20, 40, '6 draw calls'), range(6, (i) => [setup(20 + i * 100, 92, 66), draw(20 + i * 100 + 68, 92, 26), shape(1, 53 + i * 100, 70, 11, C.amber)]),
      heading(20, 184, '1 draw call'), setup(20, 236, 66), draw(88, 236, 156), range(6, (i) => shape(1, 101 + i * 26, 214, 11, C.amber)),
      arrow(260, 256, 590, 256, 'green'), label(425, 238, 'CPU time saved', { fill: C.green }),
      setup(20, 290, 26), text(56, 310, 'change state', { size: 20 }), draw(240, 290, 26), text(276, 310, 'submit draw', { size: 20 }));
  },

  'batching-and-instancing': () => {
    const gpu = (x) => [rect(x, 224, 170, 46, { fill: C.panel2 }), label(x + 85, 254, 'GPU', { weight: 700 })];
    const inst = [[470, 92], [520, 74], [570, 96], [485, 140], [535, 128], [578, 150]];
    return svg({ h: 340, title: 'Separate draws, a merged batch, and instancing of one mesh' },
      heading(105, 36, 'Separate', { anchor: 'middle' }), heading(320, 36, 'Batched', { anchor: 'middle' }), heading(535, 36, 'Instanced', { anchor: 'middle' }),
      [0, 1, 2].map((k) => [shape(k, 55 + k * 50, 100, 18, KIND[k]), arrow(55 + k * 50, 130, 55 + k * 50, 214, 'text')]), gpu(20),
      rect(245, 66, 150, 70, { fill: C.panel, stroke: C.dim, strokeWidth: 3 }), [0, 1, 2].map((k) => shape(k, 275 + k * 45, 101, 18, KIND[k])),
      arrow(320, 142, 320, 214, 'text'), gpu(235),
      inst.map(([x, y]) => shape(2, x, y, 15, C.green)), arrow(535, 162, 535, 214, 'text'), gpu(450),
      label(105, 298, '3 calls', { size: 22 }), label(320, 298, '1 call', { size: 22 }), label(535, 298, '1 call', { size: 22 }),
      label(320, 326, 'merged different meshes', { fill: C.dim }));
  },

  'overdraw': () => {
    const R = rng(21);
    const blobs = range(24, () => ({ x: 340 + (R() - 0.5) * 320 + (R() - 0.5) * 100, y: 170 + (R() - 0.5) * 110, r: 28 + R() * 40 }));
    const ramp = ['#1b2436', '#24558a', '#2f8fb0', '#4fc08a', '#d9d35a', '#ffa24b', '#ff5f4f', '#ffd9d0'];
    const level = (n) => (n <= 3 ? n : n <= 5 ? 4 : n <= 7 ? 5 : n <= 10 ? 6 : 7);
    return svg({ h: 370, title: 'Heat map of how many times each pixel is drawn under a particle cloud' },
      field(20, 56, 600, 230, 5, (px, py) => ramp[level(blobs.filter((b) => (px - b.x) ** 2 + (py - b.y) ** 2 < b.r ** 2).length)]),
      text(20, 40, 'times each pixel is shaded'),
      ['0', '1', '2', '3', '4-5', '6-7', '8-10', '11+'].map((s, i) => [rect(20 + i * 75, 298, 70, 30, { fill: ramp[i], stroke: C.line, strokeWidth: 2 }), label(55 + i * 75, 356, s)]));
  },

  'culling': () => {
    const cam = [320, 322], half = (32 * Math.PI) / 180;
    const inView = (x, y) => Math.abs(Math.atan2(x - cam[0], cam[1] - y)) < half;
    const wall = { x0: 270, x1: 390, y: 180 };
    const hidden = (x, y) => { if (y >= wall.y) return false; const t = (cam[1] - wall.y) / (cam[1] - y), ix = cam[0] + (x - cam[0]) * t; return ix > wall.x0 && ix < wall.x1; };
    const objs = [[195, 90], [435, 105], [300, 70], [355, 120], [180, 230], [345, 240], [285, 228], [80, 130], [560, 200], [110, 260], [520, 80]];
    const ray = (s) => [cam[0] + s * Math.tan(half) * 280, cam[1] - 280];
    const shadow = [[wall.x0, wall.y], [wall.x1, wall.y], [cam[0] + (wall.x1 - cam[0]) * 1.95, cam[1] - (cam[1] - wall.y) * 1.95], [cam[0] + (wall.x0 - cam[0]) * 1.95, cam[1] - (cam[1] - wall.y) * 1.95]];
    return svg({ h: 370, title: 'Top view of a camera: objects outside the view or behind a wall are skipped' },
      polygon([cam, ray(-1), ray(1)], { fill: C.panel }), polygon(shadow, { fill: '#10131c' }),
      line(cam[0], cam[1], ...ray(-1), { stroke: C.dim }), line(cam[0], cam[1], ...ray(1), { stroke: C.dim }),
      rect(wall.x0, wall.y - 7, wall.x1 - wall.x0, 14, { fill: C.dim, rx: 2 }),
      objs.map(([x, y]) => {
        if (!inView(x, y)) return circle(x, y, 13, { fill: 'none', stroke: C.dim, strokeWidth: 3, strokeDasharray: '4 5' });
        if (hidden(x, y)) return rect(x - 12, y - 12, 24, 24, { fill: 'none', stroke: C.coral, strokeWidth: 4 });
        return circle(x, y, 13, { fill: C.green });
      }),
      rect(cam[0] - 16, cam[1] - 4, 32, 22, { fill: C.blue }), text(346, 338, 'camera', { size: 20 }),
      circle(32, 355, 9, { fill: C.green }), text(48, 362, 'drawn', { size: 20 }),
      circle(160, 355, 9, { fill: 'none', stroke: C.dim, strokeWidth: 3, strokeDasharray: '4 4' }), text(176, 362, 'out of view', { size: 20 }),
      rect(448, 346, 18, 18, { fill: 'none', stroke: C.coral, strokeWidth: 4 }), text(476, 362, 'occluded', { size: 20 }));
  },

  'level-of-detail': () => {
    // Low-poly sphere drawn as front-facing triangles of a latitude/longitude mesh.
    const ball = (cx, cy, r, lat, lon) => {
      const P = (i, j) => { const t = (Math.PI * i) / lat, p = (2 * Math.PI * j) / lon + 0.2; const v = [Math.sin(t) * Math.cos(p), Math.cos(t), Math.sin(t) * Math.sin(p)]; const c = Math.cos(0.45), s = Math.sin(0.45); return [v[0], v[1] * c - v[2] * s, v[1] * s + v[2] * c]; };
      const out = [];
      for (let i = 0; i < lat; i++) for (let j = 0; j < lon; j++) {
        const q = [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)];
        for (const tri of [[q[0], q[1], q[2]], [q[0], q[2], q[3]]]) {
          const m = [0, 1, 2].map((k) => (tri[0][k] + tri[1][k] + tri[2][k]) / 3);
          if (m[2] <= 0) continue;
          const lit = clamp(-0.45 * m[0] + 0.55 * m[1] + 0.7 * m[2]);
          out.push(polygon(tri.map((v) => [cx + v[0] * r, cy - v[1] * r]), { fill: mix('#173a55', '#7fd3ff', lit), stroke: C.ink, strokeWidth: 1 }));
        }
      }
      return out;
    };
    const tris = (lat, lon) => 2 * lon * (lat - 1);
    const lods = [[11, 16], [7, 10], [4, 6]];
    return svg({ h: 370, title: 'Three versions of a sphere: fewer triangles as it gets farther away' },
      lods.map(([a, b], i) => [ball(125 + i * 195, 120, 82, a, b), label(125 + i * 195, 240, `${tris(a, b)} tris`, { size: 22 })]),
      line(20, 262, 620, 262), text(20, 292, 'on screen:', { size: 20, fill: C.dim }),
      ball(180, 310, 34, 11, 16), ball(380, 310, 15, 7, 10), ball(560, 310, 7, 4, 6),
      arrow(150, 358, 560, 358, 'dim'), text(20, 364, 'near', { size: 20 }), text(580, 364, 'far', { size: 20 }));
  },

  'mipmaps': () => {
    // Perspective floor of a checkerboard: one sample per cell against many averaged samples.
    const tex = (u, v) => ((Math.floor(u) + Math.floor(v)) & 1 ? 230 : 40);
    const floor = (x0, filtered) => field(x0, 56, 290, 156, 4, (px, py) => {
      const n = filtered ? 6 : 1;
      let s = 0;
      for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) {
        const sx = px - 2 + (4 * (a + 0.5)) / n - (x0 + 145), sy = py - 2 + (4 * (b + 0.5)) / n - 56 + 5;
        const z = 900 / sy;
        s += tex((sx * z) / 190, z / 1.3);
      }
      return grey(Math.round(s / (n * n) / 16) * 16);
    });
    const sizes = [96, 48, 24, 12];
    let x = 200;
    const chain = sizes.map((s) => {
      const texels = s / 12; // each smaller level has half the resolution
      const art = field(x, 340 - s, s, s, 12, (px, py, i, j) => (texels === 1 ? grey(135) : ((i >> Math.max(0, 2 - Math.log2(8 / texels))) + (j >> Math.max(0, 2 - Math.log2(8 / texels)))) & 1 ? grey(230) : grey(40)));
      x += s + 24; return art;
    });
    return svg({ h: 370, title: 'A distant checkerboard floor shimmers without mipmaps and stays smooth with them', defs: '' },
      heading(20, 40, 'No mipmaps'), heading(330, 40, 'Filtered'), floor(20, false), floor(330, true),
      chain, text(20, 280, 'mip chain', { size: 22 }), text(20, 308, '+33% memory', { size: 20, fill: C.dim }));
  },

  'texture-atlases': () => {
    const sprites = [[30, 62, 0, C.blue], [136, 62, 1, C.amber], [30, 168, 2, C.green], [136, 168, 0, C.violet]];
    const px = (x0, pad) => range(4, (i) => range(4, (j) => rect(x0 + i * 38, 118 + j * 38, 37, 37, { fill: i < 2 ? C.blue : pad ? C.blue : C.amber, rx: 0, shapeRendering: 'auto', opacity: pad && i >= 2 ? 0.55 : 1 }))).flat().join('');
    return svg({ h: 340, title: 'Many sprites packed into one atlas, and padding that stops colour bleeding' },
      heading(20, 40, 'One texture'), rect(20, 52, 222, 222, { fill: C.panel, stroke: C.dim, strokeWidth: 3 }),
      sprites.map(([x, y, k, col]) => shape(k, x + 50, y + 50, 38, col)),
      text(20, 308, 'sprites share it', { size: 20, fill: C.dim }),
      heading(272, 40, 'No padding', { fill: C.coral }), heading(466, 40, 'Extruded', { fill: C.green }),
      el('g', { transform: 'translate(0 -48)' }, px(272, false) + circle(346, 194, 34, { fill: 'none', stroke: C.text, strokeWidth: 4 })
        + px(466, true) + circle(540, 194, 34, { fill: 'none', stroke: C.text, strokeWidth: 4 })),
      text(272, 260, 'neighbour', { size: 20 }), text(272, 286, 'bleeds in', { size: 20 }),
      text(466, 260, 'edge pixels', { size: 20 }), text(466, 286, 'repeated', { size: 20 }),
      text(272, 322, 'circle: a filtered sample', { size: 20, fill: C.dim }));
  },

  'texture-memory-and-compression': () => {
    const rows = [['RGBA8', 16, C.coral], ['BC7 / ASTC 4×4', 4, C.amber], ['BC1', 2, C.green], ['ASTC 8×8', 1, C.blue]];
    return svg({ h: 340, title: 'Memory used by one 2048 by 2048 texture in four formats' },
      text(20, 36, 'One 2048×2048 texture, no mips'),
      rows.map(([name, mb, col], i) => {
        const y = 56 + i * 64, w = mb * 16;
        return [text(20, y + 27, name, { size: 22 }), rect(200, y, w, 40, { fill: col }), rect(200 + w, y, w / 3, 40, { fill: col, opacity: 0.35, rx: 2 }),
          text(212 + (w * 4) / 3, y + 27, `${mb} MiB`, { size: 22, weight: 700 })];
      }),
      text(200, 326, 'faded part: +33% with mipmaps', { size: 20, fill: C.dim }));
  },

  'spatial-partitioning': () => {
    const R = rng(4);
    const pts = range(70, (i) => (i < 45 ? [40 + R() ** 1.4 * 300, 40 + R() ** 1.6 * 260] : [40 + R() * 560, 40 + R() * 260]));
    const leaves = [];
    const split = (x, y, w, h, list, depth) => {
      if (list.length <= 4 || depth >= 4) { leaves.push({ x, y, w, h, list }); return; }
      for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
        const bx = x + (dx * w) / 2, by = y + (dy * h) / 2;
        split(bx, by, w / 2, h / 2, list.filter(([px, py]) => px >= bx && px < bx + w / 2 && py >= by && py < by + h / 2), depth + 1);
      }
    };
    split(20, 20, 600, 300, pts, 0);
    const q = { x: 150, y: 120, r: 42 };
    const hit = (l) => Math.hypot(Math.max(l.x - q.x, 0, q.x - l.x - l.w), Math.max(l.y - q.y, 0, q.y - l.y - l.h)) <= q.r;
    const near = new Set(leaves.filter(hit).flatMap((l) => l.list));
    return svg({ h: 370, title: 'A quadtree: a range query only checks objects in nearby cells' },
      leaves.map((l) => rect(l.x, l.y, l.w, l.h, { fill: hit(l) ? '#3a3420' : C.panel, stroke: C.line, strokeWidth: 2, rx: 0 })),
      pts.map((p) => circle(p[0], p[1], near.has(p) ? 6 : 4.5, { fill: near.has(p) ? C.amber : C.dim })),
      circle(q.x, q.y, q.r, { fill: 'none', stroke: C.text, strokeWidth: 3 }),
      text(20, 352, `checked ${near.size} of ${pts.length} objects`, { fill: C.amber }),
      text(620, 352, 'circle = search area', { size: 20, fill: C.dim, anchor: 'end' }));
  },

  'dynamic-resolution-and-upscaling': () => {
    const load = (i) => (i > 25 && i < 65 ? 22 : 13); // GPU ms at full resolution
    let s = 1;
    const sc = [], ms = [];
    for (let i = 0; i <= 90; i++) {
      const t = load(i) * s * s; // pixel cost grows with scale squared
      sc.push(s); ms.push(t);
      const want = clamp(s * Math.sqrt(15 / t), 0.6, 1);
      s += (want - s) * 0.25;
    }
    const at = (arr) => (t) => arr[Math.round(t)];
    const top = { x: 60, y: 60, w: 540, h: 110, dom: [0, 90], ran: [8, 24], samples: 90 };
    const bot = { x: 60, y: 230, w: 540, h: 80, dom: [0, 90], ran: [0.5, 1.05], samples: 90 };
    const budget = 60 + 110 - (110 * (16.7 - 8)) / 16;
    return svg({ h: 360, title: 'When GPU load rises, resolution drops to keep frame time under budget' },
      rect(60 + 6 * 25, 50, 6 * 40, 270, { fill: C.panel }),
      axes({ x: 60, y: 60, w: 540, h: 110, yl: 'GPU time' }), line(60, budget, 600, budget, { stroke: C.coral, strokeDasharray: '8 8' }),
      plot(at(ms), { ...top, stroke: C.amber }), text(600, budget - 12, 'budget 16.7 ms', { size: 20, fill: C.coral, anchor: 'end' }),
      axes({ x: 60, y: 230, w: 540, h: 80, yl: 'render scale', xl: 'time' }), plot(at(sc), { ...bot, stroke: C.green }),
      label(330, 38, 'heavy scene'));
  },

  'streaming-and-loading': () => {
    const S = 56, cx = 290, cy = 180, loadR = 100, keepR = 148;
    const cells = range(5, (j) => range(10, (i) => {
      const x = 40 + i * S, y = 40 + j * S, d = Math.hypot(x + S / 2 - cx, y + S / 2 - cy);
      const state = d <= loadR ? 2 : d <= keepR ? 1 : 0;
      return rect(x + 2, y + 2, S - 4, S - 4, { fill: [C.panel, '#2f5d86', C.blue][state], stroke: C.line, strokeWidth: state ? 0 : 2 });
    }));
    return svg({ h: 370, title: 'World chunks load inside an inner radius and unload beyond an outer one' },
      cells,
      circle(cx, cy, loadR, { fill: 'none', stroke: C.text, strokeWidth: 3 }),
      circle(cx, cy, keepR, { fill: 'none', stroke: C.amber, strokeWidth: 3, strokeDasharray: '8 8' }),
      circle(cx, cy, 10, { fill: C.ink }), arrow(cx + 14, cy, cx + 90, cy, 'text'),
      rect(20, 340, 20, 20, { fill: C.blue }), text(48, 357, 'load', { size: 20 }),
      rect(140, 340, 20, 20, { fill: '#2f5d86' }), text(168, 357, 'keep if loaded', { size: 20 }),
      rect(360, 340, 20, 20, { fill: C.panel, stroke: C.line, strokeWidth: 2 }), text(388, 357, 'unloaded', { size: 20 }));
  },
};
