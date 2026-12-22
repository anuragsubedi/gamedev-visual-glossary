import { C, svg, text, heading, rect, circle, line, path, poly, polygon, arrow, hero, range, clamp, el, g } from './lib.mjs';

const T = (x, y, s, o = {}) => text(x, y, s, { size: 20, ...o });
const mid = (x, y, s, o = {}) => T(x, y, s, { anchor: 'middle', ...o });
const panel = (x, y, w, h, o = {}) => rect(x, y, w, h, { fill: C.panel, stroke: C.line, strokeWidth: 3, rx: 10, ...o });
const slider = (x, y, w, f, fill = C.blue) => line(x, y, x + w, y, { stroke: C.line, strokeWidth: 8 }) + (f > 0 ? line(x, y, x + w * f, y, { stroke: fill, strokeWidth: 8 }) : '') + circle(x + w * f, y, 11, { fill: C.text });
const tri = (x, y, r, fill) => polygon([[x, y - r], [x + r, y + r * 0.75], [x - r, y + r * 0.75]], { fill });
// Approximate deuteranopia: Machado et al. (2009) severity 1.0 matrix applied in linear RGB.
const M = [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.01182, 0.04294, 0.968881]];
const toLin = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const toSrgb = (v) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);
const cvd = (hex) => {
  const lin = [1, 3, 5].map((i) => toLin(parseInt(hex.slice(i, i + 2), 16) / 255));
  return '#' + M.map((r) => Math.round(toSrgb(clamp(r[0] * lin[0] + r[1] * lin[1] + r[2] * lin[2])) * 255).toString(16).padStart(2, '0')).join('');
};
// Two similar-lightness colours so the colour-only row really depends on hue.
const ALLY = '#6fae45', FOE = '#e0705c';

export default {
  'hold-toggle': () => {
    const press = (x, w, y) => rect(x, y, w, 30, { fill: C.blue, rx: 4 });
    const row = (y, label) => T(30, y + 22, label, { weight: 700 }) + line(150, y + 30, 610, y + 30, { stroke: C.line });
    return svg({ h: 320, title: 'Button timelines for hold, toggle and replacing rapid taps' },
      T(150, 40, 'action runs →', { fill: C.dim }), rect(170, 55, 380, 235, { fill: C.green, fillOpacity: 0.1, rx: 0 }),
      row(75, 'Hold'), press(170, 380, 75),
      row(150, 'Toggle'), press(170, 28, 150), press(522, 28, 150), T(208, 172, 'on'), T(512, 172, 'off', { anchor: 'end' }),
      row(225, 'No mash'), range(9, (i) => rect(170 + i * 24, 225, 12, 30, { fill: 'none', stroke: C.coral, strokeWidth: 2, rx: 2 })), line(166, 240, 384, 240, { stroke: C.coral }), arrow(395, 240, 455, 240, 'text'), press(470, 28, 225), T(508, 247, '1 press'),
      mid(360, 310, 'shaded = action active', { fill: C.green }));
  },
  'subtitles': () => svg({ h: 340, title: 'Caption box with speaker name and a directional sound caption' },
    panel(20, 20, 600, 300), rect(70, 70, 70, 130, { fill: C.panel2 }), circle(128, 138, 6, { fill: C.dim }), hero(330, 200, { s: 1.6 }), hero(450, 200, { s: 1.6, fill: C.violet, face: -1 }), line(40, 200, 600, 200, { stroke: C.dim }),
    rect(90, 224, 460, 80, { fill: C.ink }),
    T(320, 256, 'MARA: Did you hear that?', { anchor: 'middle', size: 24, fill: C.text }),
    T(320, 290, '‹ [door creaks]', { anchor: 'middle', size: 24, fill: C.amber }),
    arrow(70, 55, 40, 55, 'amber'), T(84, 61, 'sound source', { fill: C.amber })),
  'colour-independence': () => {
    const col = (x, f) => [
      circle(x - 45, 130, 22, { fill: f(ALLY) }), circle(x + 45, 130, 22, { fill: f(FOE) }),
      circle(x - 45, 245, 22, { fill: f(ALLY) }), tri(x + 45, 248, 27, f(FOE)),
      mid(x - 45, 298, 'ally'), mid(x + 45, 298, 'foe')];
    return svg({ h: 330, title: 'The same ally and enemy marks in normal and simulated red-green deficient colour' },
      panel(180, 60, 210, 255), panel(405, 60, 210, 255), mid(285, 42, 'Normal', { weight: 700 }), mid(510, 42, 'Simulated', { weight: 700 }),
      col(285, (c) => c), col(510, cvd),
      T(24, 126, 'Colour', { weight: 700 }), T(24, 152, 'only', { weight: 700 }), T(24, 240, 'Colour +', { weight: 700 }), T(24, 266, 'shape', { weight: 700 }));
  },
  'text-scaling': () => {
    const lines = (x, y, ls, size) => ls.map((s, i) => text(x, y + i * size * 1.3, s, { size })).join('');
    return svg({ h: 360, title: 'A panel reflows when text grows from 100 to 200 percent' },
      mid(140, 40, '100%', { weight: 700 }), mid(440, 40, '200%', { weight: 700 }),
      panel(30, 60, 220, 150), lines(46, 96, ['Quest: bring', 'the lamp to', 'the old mill.', 'Then return.'], 22),
      panel(280, 60, 340, 280), lines(296, 112, ['Quest: bring', 'the lamp', 'to the old', 'mill. Then'], 44),
      rect(598, 72, 10, 256, { fill: C.line, rx: 5 }), rect(598, 72, 10, 180, { fill: C.text, rx: 5 }),
      T(30, 240, 'box grows,', { fill: C.dim }), T(30, 266, 'words wrap,', { fill: C.dim }), T(30, 292, 'one scroll axis', { fill: C.dim }));
  },
  'photosensitivity': () => {
    const X = (r) => 90 + r * 60, Y = (a) => 270 - a * 2.2; // 0..8 flashes per second, 0..100 % of screen
    return svg({ h: 350, title: 'Static chart marking frequent and large flashing as the risk zone' },
      rect(X(3), Y(100), X(8) - X(3), Y(20) - Y(100), { fill: C.coral, fillOpacity: 0.18, rx: 0 }),
      // 45-degree hatching: x = X(3) + c + t, y = Y(20) - t, clipped to the zone.
      range(19, (i) => { const c = i * 30 - 180, w = X(8) - X(3), h = Y(20) - Y(100), t0 = Math.max(0, -c), t1 = Math.min(h, w - c);
        return t1 > t0 ? line(X(3) + c + t0, Y(20) - t0, X(3) + c + t1, Y(20) - t1, { stroke: C.coral, strokeWidth: 2 }) : ''; }),
      line(90, 270, 580, 270, { stroke: C.dim }), line(90, 50, 90, 270, { stroke: C.dim }),
      line(X(3), Y(100), X(3), 270, { stroke: C.text, strokeDasharray: '8 8' }), line(90, Y(20), X(8), Y(20), { stroke: C.text, strokeDasharray: '8 8' }),
      mid(X(3), 298, '3'), mid(X(0), 298, '0'), mid(X(8), 298, '8'), mid(335, 330, 'flashes per second', { fill: C.dim }),
      T(78, Y(20) + 7, '20%', { anchor: 'end' }), T(78, Y(100) + 7, 'all', { anchor: 'end' }), T(24, 30, 'screen area', { fill: C.dim }),
      rect(350, 90, 180, 44, { fill: C.bg }), mid(440, 120, 'RISK ZONE', { size: 24, weight: 800, fill: C.coral }));
  },
  'motion-comfort': () => {
    const cone = (x, deg, fill) => {
      const r = 105, a = (deg / 2) * (Math.PI / 180), y = 150;
      return polygon([[x, y], [x - r * Math.sin(a), y - r * Math.cos(a)], [x + r * Math.sin(a), y - r * Math.cos(a)]], { fill, fillOpacity: 0.35, stroke: fill, strokeWidth: 3 }) + circle(x, y, 9, { fill: C.text }) + mid(x, 182, `${deg}° view`, { fill });
    };
    return svg({ h: 360, title: 'Two field of view angles and sliders for camera effects' },
      cone(180, 60, C.amber), cone(460, 90, C.blue),
      [['Camera shake', 0, '0%'], ['Head bob', 0.25, '25%'], ['Motion blur', 0, '0%']].map(([n, f, v], i) => {
        const y = 232 + i * 48;
        return T(60, y, n) + slider(240, y - 7, 270, f) + T(540, y, v);
      }));
  },
  'assists': () => svg({ h: 350, title: 'Separate assist sliders and a puzzle skip switch' },
    panel(40, 20, 560, 310), heading(70, 62, 'Assists'),
    [['Game speed', 0.7, '70%'], ['Damage taken', 0.5, '50%'], ['Aim help', 0.8, '80%']].map(([n, f, v], i) => {
      const y = 112 + i * 52;
      return T(70, y, n, { size: 22 }) + slider(270, y - 7, 210, f) + T(510, y, v, { size: 22 });
    }),
    T(70, 268, 'Skip puzzles', { size: 22 }), rect(270, 248, 70, 30, { fill: C.green, rx: 15 }), circle(325, 263, 11, { fill: C.ink }), T(355, 270, 'on'),
    T(70, 312, 'Change any time, progress is kept', { fill: C.dim })),
  'multi-channel': () => svg({ h: 350, title: 'One threat shown by sight, sound and vibration' },
    mid(110, 40, 'Sight', { weight: 700 }), mid(320, 40, 'Sound', { weight: 700 }), mid(530, 40, 'Touch', { weight: 700 }),
    panel(30, 60, 160, 130), hero(110, 165), polygon([[40, 125], [62, 111], [62, 139]], { fill: C.amber }), tri(82, 124, 14, C.coral),
    polygon([[275, 105], [300, 105], [325, 80], [325, 170], [300, 145], [275, 145]], { fill: C.text }),
    range(3, (i) => path(`M${340 + i * 18} ${105 - i * 10} Q ${362 + i * 22} 125 ${340 + i * 18} ${145 + i * 10}`, { stroke: C.blue })),
    path('M490 100 H570 C 600 100 610 170 590 170 C 575 170 570 148 555 148 H505 C 490 148 485 170 470 170 C 450 170 460 100 490 100 Z', { stroke: C.text }),
    circle(500, 123, 9, { fill: C.text }), circle(560, 123, 9, { fill: C.text }),
    [-1].map((d) => range(2, (i) => path(`M${530 + d * (82 + i * 14)} ${110 - i * 6} l ${d * 8} 14 l ${-d * 8} 14 l ${d * 8} 14`, { stroke: C.violet })).join('')),
    mid(110, 225, 'edge arrow'), mid(320, 225, 'from the left'), mid(530, 225, 'left rumble'),
    arrow(285, 290, 130, 245, 'dim'), arrow(320, 270, 320, 245, 'dim'), arrow(355, 290, 510, 245, 'dim'),
    mid(320, 320, 'enemy behind, to the left', { fill: C.amber })),
  'screen-narration': () => svg({ h: 340, title: 'A focused slider and the sentence a narrator speaks for it' },
    panel(30, 20, 580, 200),
    T(60, 62, 'Master volume'), slider(280, 55, 200, 0.8), T(510, 62, '80%'),
    rect(45, 84, 550, 48, { fill: C.panel2, stroke: C.amber, strokeWidth: 4 }), T(60, 115, 'Music volume'), slider(280, 108, 200, 0.6), T(510, 115, '60%'),
    T(60, 165, 'Effects volume'), slider(280, 158, 200, 0.9), T(510, 165, '90%'),
    T(60, 203, 'Mono audio'), T(510, 203, 'off'),
    polygon([[130, 258], [150, 230], [175, 258]], { fill: C.panel2 }), rect(40, 256, 560, 66, { fill: C.panel2, rx: 14 }),
    mid(320, 297, '“Music volume, slider, 60%, 2 of 4”', { size: 24 })),
  'audio-options': () => svg({ h: 350, title: 'Separate volume sliders and a mono switch' },
    panel(20, 20, 380, 310), panel(420, 20, 200, 310),
    [['Master', 0.8], ['Music', 0.4], ['Effects', 0.7], ['Voice', 1]].map(([n, f], i) => {
      const y = 76 + i * 66;
      return T(44, y, n, { size: 22 }) + slider(160, y - 7, 200, f);
    }),
    mid(520, 60, 'Mono: on', { weight: 700 }), mid(475, 110, 'L'), mid(565, 110, 'R'),
    arrow(475, 122, 515, 180, 'blue'), arrow(565, 122, 525, 180, 'blue'), circle(520, 202, 18, { fill: C.blue }),
    arrow(510, 224, 480, 272, 'blue'), arrow(530, 224, 560, 272, 'blue'),
    mid(470, 308, 'ear'), mid(570, 308, 'ear')),
};
