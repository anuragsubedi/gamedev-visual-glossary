import { C, svg, text, heading, rect, circle, line, path, poly, polygon, arrow, plot, axes, hero, ground, range, el, g } from './lib.mjs';

const frame = (x, y, w, h, color = C.text, o = {}) => rect(x, y, w, h, { fill: 'none', stroke: color, strokeWidth: 4, ...o });
const dashed = (x, y, w, h, color = C.amber) => frame(x, y, w, h, color, { strokeDasharray: '8 7', strokeWidth: 3 });
const rad = (d) => (d * Math.PI) / 180;

export default {
  'deadzone': () => svg({ h: 300, title: 'The camera holds still while the player is inside the box and follows when pushed' },
    line(320, 30, 320, 270), heading(30, 48, 'Inside: still'), heading(350, 48, 'Pushing: follows'),
    frame(40, 70, 240, 170), dashed(110, 100, 100, 110), hero(135, 200, { opacity: 0.4 }), hero(180, 200), arrow(135, 130, 190, 130, 'green'),
    frame(350, 70, 210, 170, C.line, { strokeDasharray: '4 8' }), frame(385, 70, 210, 170), dashed(440, 100, 100, 110), hero(522, 200), arrow(470, 130, 515, 130, 'green'), arrow(455, 262, 525, 262, 'text'),
    text(160, 278, 'camera stays', { size: 20, anchor: 'middle', fill: C.dim }), text(490, 292, 'camera moves', { size: 20, anchor: 'middle' })),

  'camera-smoothing': () => {
    const L = -Math.log(0.9) * 60;
    const panel = (x, title, fn30, fn144) => {
      const f = { x, y: 90, w: 250, h: 160 };
      const stairs = (fps, fn) => { const p = []; for (let i = 0; i <= fps; i++) p.push([x + (f.w * i) / fps, f.y + f.h - f.h * fn(i, fps)]); return p; };
      return [heading(x, 48, title), axes({ ...f, xl: '1 second' }), poly(stairs(144, fn144), { stroke: C.amber, strokeWidth: 4 }),
        poly(stairs(30, fn30), { stroke: C.blue, strokeWidth: 3, strokeDasharray: '7 6' }), stairs(30, fn30).filter((_, i) => i % 3 === 0).map(([px, py]) => circle(px, py, 5))];
    };
    const naive = (i) => 1 - 0.9 ** i, exact = (i, fps) => 1 - Math.exp((-L * i) / fps);
    return svg({ h: 350, title: 'Per-frame lerp depends on frame rate; the exponential form does not' },
      panel(40, '10% per frame', naive, naive), panel(360, 'Time-based', exact, exact),
      line(60, 316, 100, 316, { stroke: C.blue, strokeDasharray: '7 6' }), circle(80, 316, 5), text(112, 323, '30 fps', { size: 20 }),
      line(250, 316, 290, 316, { stroke: C.amber }), text(302, 323, '144 fps', { size: 20 }), text(610, 323, 'same curve', { size: 20, anchor: 'end', fill: C.green }));
  },

  'look-ahead': () => svg({ h: 300, title: 'The view shifts ahead of a right-facing player, revealing an enemy sooner' },
    ground(20, 220, 600), dashed(30, 80, 340, 170, C.line), frame(110, 70, 340, 170),
    hero(200, 220, { s: 1.6 }), hero(420, 220, { s: 1.6, fill: C.coral, face: -1 }), arrow(232, 185, 370, 185, 'green'),
    text(300, 165, 'look-ahead', { anchor: 'middle', fill: C.green }), text(30, 280, 'dashed: centred view', { size: 20, fill: C.dim }), text(610, 46, 'solid: shifted view', { size: 20, anchor: 'end' })),

  'platform-snapping': () => {
    const cam = (x) => (x < 390 ? 190 : 190 - 80 * (1 - Math.exp(-(x - 390) / 35)));
    return svg({ h: 340, title: 'Camera height stays flat during a jump and rises after landing' },
      ground(20, 260, 300, 50), ground(320, 180, 300, 130),
      poly(range(41, (i) => { const u = i / 40; return [130 + 260 * u, (1 - u) * 260 + u * 180 - 340 * u * (1 - u) - 20]; }), { stroke: C.blue, strokeDasharray: '4 9' }),
      hero(110, 260), hero(250, 115, { opacity: 0.6 }), hero(420, 180),
      poly(range(101, (i) => { const x = 40 + i * 5.6; return [x, cam(x)]; }), { stroke: C.amber }),
      text(180, 220, 'camera height', { fill: C.amber }), text(390, 60, 'lands, then', { anchor: 'middle' }), text(390, 86, 'camera rises', { anchor: 'middle' }),
      text(24, 46, 'No bounce mid-jump'));
  },

  'camera-bounds': () => {
    const level = (y) => [rect(40, y, 560, 80, { fill: C.panel, stroke: C.dim, strokeWidth: 3 })];
    return svg({ h: 320, title: 'The camera centres on the player until its edge reaches the level boundary' },
      text(30, 40, 'Mid-level: player centred'), level(56), frame(200, 62, 220, 68), hero(310, 126),
      text(30, 190, 'Near the edge: camera stops'), level(206), frame(378, 212, 220, 68), hero(560, 276),
      line(600, 196, 600, 290, { stroke: C.coral, strokeWidth: 8 }), text(600, 312, 'level edge', { size: 20, anchor: 'end', fill: C.coral }),
      line(488, 216, 488, 276, { stroke: C.line, strokeDasharray: '4 7' }), text(30, 310, 'dashed line: view centre', { size: 20, fill: C.dim }));
  },

  'multi-target-framing': () => {
    const panel = (y, ax, bx, zoom) => { const mid = (ax + bx) / 2, w = bx - ax + 120, h = w * 0.26; return [ground(20, y, 600, 14), frame(mid - w / 2, y - h + 14, w, h), hero(ax, y, { s: zoom }), hero(bx, y, { s: zoom, fill: C.violet, face: -1 }), path(`M${mid - 9} ${y - 20}h18M${mid} ${y - 29}v18`, { stroke: C.amber })]; };
    return svg({ h: 370, title: 'The frame grows to keep both characters visible and stays centred between them' },
      text(30, 40, 'Close: tight frame'), panel(124, 270, 370, 1), text(30, 176, 'Apart: frame grows'), panel(322, 100, 540, 1),
      text(320, 360, '+ marks the midpoint', { size: 20, anchor: 'middle', fill: C.amber }));
  },

  'split-screen': () => svg({ h: 300, title: 'One shared view when close, two views split by a line when far apart' },
    heading(30, 48, 'Close: shared'), heading(350, 48, 'Far: split'),
    rect(30, 70, 260, 180, { fill: C.panel }), hero(130, 190), hero(190, 180, { fill: C.violet, face: -1 }),
    polygon([[350, 70], [510, 70], [440, 250], [350, 250]], { fill: C.blue, opacity: 0.18 }), polygon([[510, 70], [610, 70], [610, 250], [440, 250]], { fill: C.violet, opacity: 0.18 }),
    line(510, 70, 440, 250, { stroke: C.text, strokeWidth: 6 }), hero(400, 190), hero(560, 160, { fill: C.violet, face: -1 }),
    text(350, 282, 'view 1', { size: 20, fill: C.blue }), text(610, 282, 'view 2', { size: 20, anchor: 'end', fill: C.violet })),

  'projection-types': () => {
    const post = (x, base, h) => [rect(x - h * 0.09, base - h, h * 0.18, h, { fill: C.blue, rx: 2 }), circle(x, base - h, h * 0.12, { fill: C.amber })];
    return svg({ h: 320, title: 'Perspective shrinks distant posts; orthographic keeps them equal' },
      line(320, 30, 320, 290), heading(30, 48, 'Perspective'), heading(350, 48, 'Orthographic'),
      // Perspective: height proportional to 1/z, converging on a horizon.
      line(40, 285.65, 300, 150, { stroke: C.line }), line(40, 116.1, 300, 150, { stroke: C.line, strokeDasharray: '4 8' }),
      [1, 1.6, 2.8].map((z, i) => post(300 - 230 / z, 150 + 120 / z, 150 / z)),
      line(350, 260, 610, 260, { stroke: C.line }), [390, 470, 550].map((x) => post(x, 260, 120)),
      text(350, 300, 'same size at any depth', { size: 20, fill: C.dim }), text(30, 310, 'far looks smaller', { size: 20, fill: C.dim }));
  },

  'isometric-and-dimetric-views': () => {
    const diamond = (cx, cy, deg, color) => { const a = 130, b = a * Math.tan(rad(deg)); return [polygon([[cx, cy - b], [cx + a, cy], [cx, cy + b], [cx - a, cy]], { fill: C.panel2, stroke: color, strokeWidth: 4 }),
      line(cx - a, cy, cx + 10, cy, { stroke: C.dim, strokeDasharray: '4 7' })]; };
    return svg({ h: 320, title: 'True isometric edges are at 30 degrees; 2 to 1 pixel art edges are at 26.6 degrees' },
      heading(30, 48, 'True isometric'), heading(350, 48, '2:1 dimetric'),
      diamond(160, 160, 30, C.blue), diamond(480, 160, 26.565, C.amber),
      text(160, 270, 'edges at 30°', { anchor: 'middle', fill: C.blue }), text(480, 270, 'edges at 26.6°', { anchor: 'middle', fill: C.amber }),
      text(480, 302, '2 px across, 1 down', { size: 20, anchor: 'middle', fill: C.dim }));
  },

  'field-of-view': () => {
    const cx = 320, cy = 300, R = 240;
    const cone = (deg, color, o) => { const s = Math.sin(rad(deg / 2)), c = Math.cos(rad(deg / 2)); return path(`M${cx} ${cy}L${cx - R * s} ${cy - R * c}A${R} ${R} 0 0 1 ${cx + R * s} ${cy - R * c}Z`, { fill: color, fillOpacity: 0.16, stroke: color, ...o }); };
    const at = (deg, r) => [cx + r * Math.sin(rad(deg)), cy - r * Math.cos(rad(deg))];
    const [ex, ey] = at(38, 185), [fx, fy] = at(-8, 180);
    return svg({ h: 340, title: 'A 60 degree view misses a side figure that a 90 degree view includes' },
      cone(90, C.amber, { strokeDasharray: '8 7' }), cone(60, C.blue), circle(cx, cy, 14, { fill: C.text }),
      circle(ex, ey, 14, { fill: C.coral }), circle(fx, fy, 14, { fill: C.green }),
      text(320, 36, 'top view', { anchor: 'middle', fill: C.dim }), text(30, 100, '90° (dashed)', { fill: C.amber }), text(30, 132, '60° (solid)', { fill: C.blue }),
      text(610, 100, 'seen only', { size: 20, anchor: 'end', fill: C.coral }), text(610, 126, 'at 90°', { size: 20, anchor: 'end', fill: C.coral }), text(320, 332, 'camera', { size: 20, anchor: 'start', dx: 24 }));
  },

  'spring-arm-and-occlusion': () => {
    const cam = (x, y) => [rect(x - 18, y - 12, 36, 24, { fill: C.amber, rx: 4 }), polygon([[x + 18, y], [x + 32, y - 12], [x + 32, y + 12]], { fill: C.amber })];
    return svg({ h: 300, title: 'A wall behind the player pulls the camera in along its arm' },
      text(30, 42, 'Open: full arm length'), line(100, 90, 480, 90, { stroke: C.dim, strokeDasharray: '8 7' }), cam(80, 90), circle(490, 90, 22),
      line(30, 140, 610, 140), text(30, 180, 'Wall in the way: pulled in'),
      rect(210, 196, 30, 90, { fill: C.panel2, stroke: C.dim, strokeWidth: 3 }), line(80, 240, 210, 240, { stroke: C.line, strokeDasharray: '4 8' }),
      line(286, 240, 480, 240, { stroke: C.green }), cam(266, 240), circle(490, 240, 22), dashed(62, 228, 36, 24, C.line),
      text(540, 97, 'player', { size: 20 }), text(540, 247, 'player', { size: 20 }), text(258, 284, 'camera', { size: 20, fill: C.amber }));
  },
};
