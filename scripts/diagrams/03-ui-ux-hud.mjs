import { C, svg, text, heading, rect, circle, line, path, poly, polygon, arrow, arc, plot, axes, hero, range, clamp, mix, el, g } from './lib.mjs';

const T = (x, y, s, o = {}) => text(x, y, s, { size: 20, ...o });
const mid = (x, y, s, o = {}) => T(x, y, s, { anchor: 'middle', ...o });
const screen = (x, y, w, h, o = {}) => rect(x, y, w, h, { fill: C.panel, stroke: C.line, strokeWidth: 3, rx: 10, ...o });
const meter = (x, y, w, h, f, fill) => rect(x, y, w, h, { fill: C.ink, stroke: C.dim, strokeWidth: 2, rx: 4 }) + rect(x + 3, y + 3, (w - 6) * f, h - 6, { fill, rx: 2 });
const rad = (d) => (d * Math.PI) / 180;
const polar = (cx, cy, r, deg) => [cx + r * Math.sin(rad(deg)), cy - r * Math.cos(rad(deg))]; // clockwise from 12 o'clock
const sector = (cx, cy, r, a0, a1, o) => {
  const pts = [[cx, cy], ...range(41, (i) => polar(cx, cy, r, a0 + ((a1 - a0) * i) / 40))];
  return polygon(pts, o);
};
const diamond = (x, y, r, fill) => polygon([[x, y - r], [x + r, y], [x, y + r], [x - r, y]], { fill });
const lum = (hex) => { const [r, gg, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * gg + 0.0722 * b; };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

export default {
  'diegetic-ui': () => {
    const cell = (x, y, label, note, extra, before = '') => [screen(x, y, 290, 170), before, line(x + 10, y + 128, x + 280, y + 128, { stroke: C.dim }),
      hero(x + 145, y + 126, { s: 1.6, fill: C.violet }), extra(x, y), T(x + 12, y + 28, label, { weight: 700 }), T(x + 12, y + 162, note, { fill: C.dim })];
    return svg({ h: 380, title: 'Non-diegetic, diegetic, spatial and meta versions of the same information' },
      cell(20, 10, 'Non-diegetic', 'flat overlay', (x, y) => meter(x + 170, y + 12, 105, 20, 0.6, C.green)),
      cell(330, 10, 'Diegetic', 'on the backpack', (x, y) => rect(x + 108, y + 62, 14, 52, { fill: C.ink }) + range(3, (i) => rect(x + 111, y + 66 + i * 16, 8, 12, { fill: i === 0 ? C.line : C.green, rx: 1 })).join('')),
      cell(20, 195, 'Spatial', 'ring in the world', () => '', el('ellipse', { cx: 165, cy: 323, rx: 62, ry: 13, fill: 'none', stroke: C.amber, strokeWidth: 5, strokeDasharray: '30 10' })),
      cell(330, 195, 'Meta', 'phone, drawn flat', (x, y) => rect(x + 210, y + 10, 64, 112, { fill: C.ink, stroke: C.dim, strokeWidth: 3, rx: 10 }) + meter(x + 217, y + 40, 50, 16, 0.6, C.green) + line(x + 220, y + 75, x + 262, y + 75) + line(x + 220, y + 92, x + 250, y + 92)));
  },
  'hud-layout': () => svg({ h: 380, title: 'HUD zones around the edges with the centre kept clear' },
    screen(20, 20, 600, 340),
    rect(190, 100, 260, 175, { fill: 'none', stroke: C.dim, strokeWidth: 3, strokeDasharray: '8 10' }), mid(320, 135, 'keep clear', { fill: C.dim }),
    hero(320, 240), circle(385, 195, 14, { fill: C.coral }),
    T(40, 55, 'Objective', { weight: 700 }), T(40, 82, 'Find the key', { fill: C.dim }),
    circle(560, 80, 42, { fill: C.ink, stroke: C.dim, strokeWidth: 3 }), polygon([[560, 68], [569, 92], [551, 92]], { fill: C.blue }), diamond(580, 62, 7, C.amber),
    T(40, 288, 'Health'), meter(40, 298, 170, 20, 0.7, C.green), meter(40, 324, 130, 16, 0.5, C.amber),
    T(600, 318, '24 / 90', { anchor: 'end', size: 30, weight: 700 }), T(600, 344, 'Ammo', { anchor: 'end', fill: C.dim }),
    rect(235, 300, 170, 40, { fill: C.panel2 }), circle(260, 320, 13, { fill: C.text }), mid(260, 327, 'E', { fill: C.ink, weight: 800 }), T(282, 327, 'Open door')),
  'safe-areas': () => {
    const tv = { x: 20, y: 70, w: 320, h: 180 }, m = 0.05;
    return svg({ h: 320, title: 'Safe rectangles on a television and on a phone with a camera cut-out' },
      heading(180, 45, 'TV', { anchor: 'middle' }), heading(495, 45, 'Phone', { anchor: 'middle' }),
      screen(tv.x, tv.y, tv.w, tv.h, { rx: 4 }), rect(tv.x + tv.w * m, tv.y + tv.h * m, tv.w * (1 - 2 * m), tv.h * (1 - 2 * m), { fill: C.green, fillOpacity: 0.12, stroke: C.green, strokeWidth: 3, strokeDasharray: '9 7', rx: 2 }),
      meter(tv.x + 26, tv.y + 20, 100, 18, 0.7, C.green), mid(180, 170, 'safe area'), mid(180, 280, '5% margin each side', { fill: C.green }),
      screen(380, 85, 240, 150, { rx: 30 }), rect(384, 135, 20, 50, { fill: C.ink, stroke: C.dim, strokeWidth: 2, rx: 9 }),
      rect(416, 93, 188, 120, { fill: C.green, fillOpacity: 0.12, stroke: C.green, strokeWidth: 3, strokeDasharray: '9 7' }), line(455, 224, 545, 224, { stroke: C.text, strokeWidth: 6 }),
      meter(428, 104, 80, 18, 0.7, C.green), circle(575, 184, 18, { fill: C.blue }), mid(495, 280, 'avoid cut-outs', { fill: C.green }));
  },
  'anchors': () => {
    const dev = (x, y, ratioWH, label) => {
      const h = 120, w = h * ratioWH;
      return [screen(x, y, w, h, { rx: 6 }), meter(x + 10, y + 10, 62, 14, 0.7, C.green), circle(x + w - 24, y + 24, 15, { fill: C.ink, stroke: C.blue, strokeWidth: 3 }),
        circle(x + w - 24, y + h - 24, 14, { fill: C.coral }), rect(x + w / 2 - 34, y + h - 24, 68, 14, { fill: C.amber, rx: 4 }),
        [[0, 0], [1, 0], [1, 1], [0.5, 1]].map(([ax, ay]) => circle(x + ax * w, y + ay * h, 6, { fill: C.text })), mid(x + w / 2, y + h + 32, label)];
    };
    return svg({ h: 360, title: 'Anchored HUD elements keep their corners on three aspect ratios' },
      dev(30, 20, 16 / 9, '16:9'), dev(340, 20, 19.5 / 9, '19.5:9'), dev(170, 195, 21 / 9, '21:9'),
      T(24, 270, 'dots =', { fill: C.dim }), T(24, 296, 'anchors', { fill: C.dim }));
  },
  'visual-hierarchy': () => {
    const btn = (x, y, w, h, s, o = {}) => rect(x, y, w, h, { fill: C.panel2, rx: 8, ...o });
    return svg({ h: 340, title: 'A flat defeat screen compared with one that has a clear order' },
      screen(20, 50, 290, 270), screen(330, 50, 290, 270), heading(165, 36, 'Flat', { anchor: 'middle', fill: C.coral }), heading(475, 36, 'Ranked', { anchor: 'middle', fill: C.green }),
      ['You fell', 'Retry', 'Settings', 'Quit'].map((s, i) => btn(75, 72 + i * 60, 180, 44, s) + mid(165, 101 + i * 60, s, { size: 22 })),
      mid(475, 115, 'You fell', { size: 40, weight: 800 }), btn(375, 150, 200, 62, '', { fill: C.amber }), mid(475, 191, 'Retry', { size: 30, fill: C.ink, weight: 800 }),
      mid(475, 256, 'Settings', { fill: C.dim }), mid(475, 296, 'Quit', { fill: C.dim }));
  },
  'contrast': () => {
    const sky = '#dfe8f2', label = (y, o) => T(60, y, 'AMMO 24', { size: 34, weight: 800, ...o });
    const fmt = (v) => `${v.toFixed(1)} : 1`;
    return svg({ h: 320, title: 'Plain, outlined and backed text over a pale background with contrast ratios' },
      rect(20, 20, 600, 280, { fill: sky }), polygon([[280, 300], [380, 170], [440, 250], [500, 190], [620, 300]], { fill: '#c3d0e0' }),
      label(75, {}), label(160, { stroke: C.ink, strokeWidth: 7, paintOrder: 'stroke' }),
      rect(46, 215, 224, 56, { fill: C.ink }), label(255, {}),
      [['plain', fmt(ratio(C.text, sky)), 72], ['outline', `edge ${fmt(ratio(C.text, C.ink))}`, 157], ['panel', fmt(ratio(C.text, C.ink)), 252]].map(([a, b, y]) =>
        T(310, y, a, { fill: C.ink, weight: 700 }) + T(410, y, b, { fill: C.ink })));
  },
  'focus-navigation': () => svg({ h: 360, title: 'A looping list and a grid with a focus ring' },
    heading(130, 40, 'List: loops', { anchor: 'middle' }), heading(440, 40, 'Grid: stops', { anchor: 'middle' }),
    ['Play', 'Options', 'Quit'].map((s, i) => rect(70, 70 + i * 74, 140, 52, { fill: C.panel2, stroke: i === 2 ? C.amber : undefined, strokeWidth: 6 }) + mid(140, 103 + i * 74, s)),
    arc('M66 244 C 18 244 18 96 62 96', 'amber'), mid(140, 330, 'down → top', { fill: C.amber }),
    range(6, (i) => rect(310 + (i % 3) * 100, 90 + Math.floor(i / 3) * 100, 70, 70, { fill: C.panel2, stroke: i === 1 ? C.amber : undefined, strokeWidth: 6 })),
    arrow(402, 125, 386, 125, 'amber'), arrow(488, 125, 504, 125, 'amber'), arrow(445, 168, 445, 184, 'amber'),
    mid(445, 300, 'ring = focus', { fill: C.amber }), mid(445, 330, 'no wrap at edges', { fill: C.dim })),
  'onboarding': () => {
    const floor = (x, gap) => rect(x, 210, 80 - gap / 2, 60, { fill: C.panel2, rx: 2 }) + rect(x + 80 + gap / 2, 210, 100 - gap / 2, 60, { fill: C.panel2, rx: 2 });
    const jumpArc = (x0, x1, h) => path(`M${x0} 208 Q ${(x0 + x1) / 2} ${208 - h * 2} ${x1} 208`, { stroke: C.green, strokeDasharray: '4 9' });
    return svg({ h: 330, title: 'Teach a jump, practise it, then combine it with a hazard' },
      mid(110, 40, '1 Prompt', { weight: 700 }), mid(320, 40, '2 Practise', { weight: 700 }), mid(530, 40, '3 Combine', { weight: 700 }),
      floor(20, 30), floor(230, 64), floor(440, 64),
      hero(62, 210), rect(55, 75, 130, 46, { fill: C.panel2, stroke: C.amber, strokeWidth: 3 }), circle(82, 98, 14, { fill: C.text }), mid(82, 105, 'A', { fill: C.ink, weight: 800 }), T(104, 105, 'Jump'),
      jumpArc(78, 140, 58), jumpArc(274, 370, 68), hero(258, 210), jumpArc(481, 600, 72), hero(465, 210),
      polygon([[568, 210], [580, 180], [592, 210]], { fill: C.coral }),
      mid(110, 305, 'help shown', { fill: C.dim }), mid(320, 305, 'no prompt', { fill: C.dim }), mid(530, 305, 'add a spike', { fill: C.dim }));
  },
  'touch-controls': () => svg({ h: 340, title: 'Thumb stick and buttons in the lower corners of a phone' },
    screen(20, 20, 600, 300, { rx: 36 }),
    path('M24 100 C 190 105 265 200 270 316', { stroke: C.violet, strokeDasharray: '6 9', strokeWidth: 3 }), path('M616 100 C 450 105 375 200 370 316', { stroke: C.violet, strokeDasharray: '6 9', strokeWidth: 3 }),
    mid(320, 62, 'clear play area', { fill: C.dim }), hero(320, 175), circle(380, 130, 14, { fill: C.coral }),
    circle(125, 225, 58, { fill: C.panel2, stroke: C.dim, strokeWidth: 3 }), circle(145, 210, 28, { fill: C.blue }),
    [[535, 245, 34, 'A'], [452, 262, 28, 'B'], [556, 160, 28, 'C']].map(([x, y, r, s]) => circle(x, y, r, { fill: C.panel2, stroke: C.blue, strokeWidth: 3 }) + mid(x, y + 7, s, { weight: 800 })),
    mid(125, 310, 'move'), mid(320, 96, 'dashed = reach', { fill: C.violet })),
  'health-bar': () => {
    const trail = (t) => (t < 0.3 ? 0.9 : t < 0.8 ? 0.9 : t < 1.2 ? 0.9 - 0.4 * (1 - (1 - (t - 0.8) / 0.4) ** 2) : 0.5);
    const main = (t) => (t < 0.3 ? 0.9 : 0.5);
    const f = { x: 60, y: 40, w: 540, h: 150, dom: [0, 1.6], ran: [0, 1] };
    const snap = (x, t, label) => meter(x, 260, 170, 30, 1, C.ink) + rect(x + 3, 263, 164 * trail(t), 24, { fill: C.amber, rx: 2 }) + rect(x + 3, 263, 164 * main(t), 24, { fill: C.green, rx: 2 }) + mid(x + 85, 325, label);
    return svg({ h: 345, title: 'Main health drops at once while the trail waits and then catches up' },
      axes({ x: f.x, y: f.y, w: f.w, h: f.h, xl: 'time', yl: 'health' }),
      plot(trail, { ...f, samples: 320, stroke: C.amber, strokeWidth: 5, strokeDasharray: '10 8' }), plot(main, { ...f, samples: 320, stroke: C.green }),
      T(180, 90, 'trail waits 0.5 s', { fill: C.amber }), T(440, 160, 'fill: instant', { fill: C.green }),
      snap(30, 0, 'before'), snap(235, 0.4, 'just hit'), snap(440, 1.5, 'caught up'));
  },
  'cooldown': () => {
    const icon = (x, rem) => {
      const f = rem / 6, cx = x + 60, cy = 120;
      return [circle(cx, cy, 60, { fill: C.panel2 }), polygon([[cx + 8, cy - 40], [cx - 18, cy + 8], [cx, cy + 6], [cx - 8, cy + 40], [cx + 20, cy - 10], [cx + 2, cy - 8]], { fill: C.amber }),
        f > 0 && sector(cx, cy, 60, 360 * (1 - f), 360, { fill: C.ink, fillOpacity: 0.75 }),
        f > 0 ? mid(cx, cy + 12, `${Math.ceil(rem)}`, { size: 36, weight: 800 }) : circle(cx, cy, 66, { fill: 'none', stroke: C.green, strokeWidth: 7 }),
        mid(cx, 225, f > 0 ? `${Math.round(f * 100)}% left` : 'ready', { fill: f > 0 ? C.text : C.green })];
    };
    return svg({ h: 260, title: 'A radial cooldown sweep at four moments' }, icon(25, 6), icon(180, 3.6), icon(335, 1.2), icon(490, 0));
  },
  'damage-numbers': () => svg({ h: 330, title: 'Damage numbers rising and fading above an enemy, with a larger critical hit' },
    line(40, 290, 600, 290, { stroke: C.dim }), hero(110, 290, { s: 2 }), line(135, 250, 265, 225, { stroke: C.text, strokeWidth: 6 }),
    rect(270, 180, 100, 110, { fill: C.coral, rx: 30 }), circle(298, 220, 8, { fill: C.ink }), circle(336, 220, 8, { fill: C.ink }),
    mid(250, 75, '12', { size: 28, opacity: 0.45 }), mid(345, 105, '14', { size: 28, opacity: 0.7 }), mid(285, 160, '11', { size: 28 }),
    mid(455, 140, '48!', { size: 58, fill: C.amber, weight: 900 }), mid(455, 180, 'critical', { fill: C.amber }),
    arrow(195, 175, 195, 70, 'dim'), T(40, 110, 'rise and', { fill: C.dim }), T(40, 136, 'fade', { fill: C.dim })),
  'objective-markers': () => svg({ h: 340, title: 'An on-screen marker and an off-screen marker clamped to the edge' },
    screen(20, 20, 600, 300), line(24, 250, 616, 250, { stroke: C.dim }),
    rect(200, 150, 70, 100, { fill: C.ink, stroke: C.dim, strokeWidth: 3 }), diamond(235, 112, 20, C.amber), mid(235, 80, '40 m', { weight: 700 }),
    rect(50, 45, 540, 250, { fill: 'none', stroke: C.line, strokeDasharray: '6 9', strokeWidth: 3 }),
    diamond(552, 170, 20, C.amber), polygon([[578, 156], [604, 170], [578, 184]], { fill: C.text }), mid(540, 130, '120 m', { weight: 700 }),
    mid(235, 285, 'target in view'), T(560, 220, 'off screen', { anchor: 'end' }), hero(380, 250)),
  'minimap-compass': () => {
    const heading0 = 90, bearing = 135, R = 70;
    const map = (cx, up, label) => {
      const rel = bearing - up, face = heading0 - up, [gx, gy] = polar(cx, 130, 48, rel), [nx, ny] = polar(cx, 130, R - 16, -up);
      return [circle(cx, 130, R, { fill: C.panel, stroke: C.dim, strokeWidth: 3 }),
        g({ transform: `rotate(${face} ${cx} 130)` }, polygon([[cx, 110], [cx + 13, 143], [cx - 13, 143]], { fill: C.blue })),
        diamond(gx, gy, 11, C.amber), mid(nx, ny + 7, 'N', { weight: 800 }), mid(cx, 40, label, { weight: 700 })];
    };
    const span = 180, cx = 320, half = 270, xAt = (b) => cx + ((b - heading0) / (span / 2)) * half;
    return svg({ h: 340, title: 'North-up map, heading-up map and compass strip for a player facing east' },
      map(160, 0, 'North-up'), map(480, heading0, 'Heading-up'),
      rect(40, 240, 560, 56, { fill: C.panel }), [[30, ''], [45, 'NE'], [60, ''], [75, ''], [90, 'E'], [105, ''], [120, ''], [150, ''], [165, ''], [135, 'SE'], [180, '']].map(([b, s]) => line(xAt(b), 244, xAt(b), 256, { stroke: C.dim }) + (s ? mid(xAt(b), 284, s, { weight: 700 }) : '')),
      diamond(xAt(bearing), 232, 11, C.amber), line(cx, 240, cx, 262, { stroke: C.text, strokeWidth: 4 }), mid(320, 328, 'compass: goal 45° to the right', { fill: C.dim }));
  },
  'radial-menu': () => {
    const cx = 320, cy = 190, names = ['Bow', 'Axe', 'Map', 'Food', 'Torch', 'Rope', 'Bomb', 'Key'];
    const stick = 50, sel = Math.floor(((stick + 22.5) % 360) / 45);
    return svg({ h: 380, title: 'Eight-slice radial menu with one slice selected and a central dead zone' },
      names.map((s, i) => { const [x, y] = polar(cx, cy, 122, i * 45); return sector(cx, cy, 170, i * 45 - 22.5, i * 45 + 22.5, { fill: i === sel ? C.amber : C.panel2, stroke: C.bg, strokeWidth: 4 }) + mid(x, y + 7, s, { fill: i === sel ? C.ink : C.text, weight: 700 }); }),
      circle(cx, cy, 48, { fill: C.ink, stroke: C.dim, strokeWidth: 3, strokeDasharray: '7 7' }), arrow(cx, cy, ...polar(cx, cy, 85, stick), 'text'),
      T(20, 40, 'stick'), T(20, 66, 'direction'), T(620, 345, 'dashed =', { anchor: 'end', fill: C.dim }), T(620, 370, 'dead zone', { anchor: 'end', fill: C.dim }));
  },
  'inventory-grid': () => {
    const s = 64, x0 = 30, y0 = 60, at = (c, r) => [x0 + c * s, y0 + r * s];
    const slot = (c, r, w = 1, h = 1, o = {}) => rect(x0 + c * s + 3, y0 + r * s + 3, w * s - 6, h * s - 6, { fill: C.panel2, ...o });
    return svg({ h: 340, title: 'Grid inventory with multi-slot items, a stack and a focused slot' },
      T(x0, 40, '6 columns × 4 rows', { fill: C.dim }), range(24, (i) => slot(i % 6, Math.floor(i / 6), 1, 1, { fill: C.panel })),
      slot(0, 0, 1, 3), line(x0 + 32, y0 + 20, x0 + 32, y0 + 140, { stroke: C.text, strokeWidth: 10 }), line(x0 + 14, y0 + 140, x0 + 50, y0 + 140, { stroke: C.amber, strokeWidth: 8 }), line(x0 + 32, y0 + 140, x0 + 32, y0 + 172, { stroke: C.amber, strokeWidth: 8 }),
      slot(1, 0, 2, 2), polygon([[x0 + 86, y0 + 22], [x0 + 170, y0 + 22], [x0 + 162, y0 + 80], [x0 + 128, y0 + 108], [x0 + 94, y0 + 80]], { fill: C.blue }),
      slot(3, 0), circle(...at(3.5, 0.4).map((v) => v), 14, { fill: C.coral }), mid(x0 + 3.62 * s, y0 + 57, '12', { weight: 800 }),
      slot(4, 1, 1, 1, { stroke: C.amber, strokeWidth: 6 }), diamond(x0 + 4.5 * s, y0 + 1.5 * s, 18, C.violet),
      T(440, 120, 'focus:', { weight: 700 }), T(440, 154, 'row 1, col 4'), T(440, 200, '1 × 6 + 4'), T(440, 234, '= index 10', { fill: C.amber, weight: 700 }), T(440, 290, 'count from 0', { fill: C.dim }));
  },
  'tooltip': () => svg({ h: 300, title: 'A focused item with a tooltip comparing it with the equipped item' },
    range(3, (i) => rect(40, 30 + i * 84, 74, 74, { fill: C.panel2, stroke: i === 1 ? C.amber : undefined, strokeWidth: 6 })),
    line(58, 170, 96, 132, { stroke: C.text, strokeWidth: 9 }), line(60, 150, 80, 170, { stroke: C.amber, strokeWidth: 7 }),
    circle(77, 67, 20, { fill: C.blue }), diamond(77, 235, 20, C.violet),
    polygon([[150, 136], [134, 151], [150, 166]], { fill: C.panel2 }), rect(148, 60, 440, 190, { fill: C.panel2, rx: 10 }),
    heading(174, 100, 'Iron Sword'), T(174, 144, 'Attack 25'), polygon([[308, 144], [318, 126], [328, 144]], { fill: C.green }), T(336, 144, '+5 vs equipped', { fill: C.green }),
    line(174, 168, 560, 168), T(174, 202, 'Cuts vines that block', { fill: C.dim }), T(174, 230, 'some paths.', { fill: C.dim })),
  'dialogue': () => svg({ h: 320, title: 'Dialogue box with speaker, partly revealed text, continue mark, log and skip' },
    rect(20, 20, 600, 280, { fill: C.panel }), hero(360, 130, { s: 2, fill: C.violet, face: -1 }), hero(130, 130, { s: 1.6 }),
    rect(40, 150, 560, 130, { fill: C.ink, stroke: C.dim, strokeWidth: 3 }), rect(60, 172, 86, 86, { fill: C.panel2 }), hero(103, 248, { s: 1.6, fill: C.violet }),
    rect(166, 134, 100, 34, { fill: C.violet }), mid(216, 158, 'Mara', { fill: C.ink, weight: 800 }),
    T(170, 208, 'The bridge is out. We could', { size: 22 }), T(170, 242, 'try the old mi', { size: 22 }),
    polygon([[554, 252], [578, 252], [566, 268]], { fill: C.amber }),
    rect(440, 36, 72, 36, { fill: C.panel2 }), mid(476, 61, 'Log'), rect(524, 36, 72, 36, { fill: C.panel2 }), mid(560, 61, 'Skip')),
  'localisation': () => {
    const btn = (x, y, w, s) => rect(x, y, w, 56, { fill: C.panel2, stroke: C.blue, strokeWidth: 3 }) + mid(x + w / 2, y + 37, s, { size: 26 });
    return svg({ h: 300, title: 'A fixed button overflows with a longer word while a flexible one grows' },
      heading(160, 45, 'Fixed width', { anchor: 'middle', fill: C.coral }), heading(470, 45, 'Grows to fit', { anchor: 'middle', fill: C.green }),
      T(160, 90, 'English', { anchor: 'middle', fill: C.dim }), btn(95, 100, 130, 'Settings'), btn(405, 100, 130, 'Settings'),
      mid(160, 200, 'German', { fill: C.dim }), btn(95, 210, 130, 'Einstellungen'), btn(365, 210, 210, 'Einstellungen'),
      mid(320, 290, 'same word, two layouts', { fill: C.dim }));
  },
};
