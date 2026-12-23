import { C, svg, text, heading, rect, circle, line, path, poly, polygon, arrow, plot, axes, range, lerp, clamp, rng, mix, el } from './lib.mjs';

const f1 = (v) => Math.round(v * 10) / 10;
const sat = (v) => clamp(v);
// Linear light 0..1 to an 8-bit sRGB code, and back.
const enc = (v) => 255 * (sat(v) <= 0.0031308 ? 12.92 * sat(v) : 1.055 * sat(v) ** (1 / 2.4) - 0.055);
const dec = (c) => (c / 255 <= 0.04045 ? c / 255 / 12.92 : ((c / 255 + 0.055) / 1.055) ** 2.4);
const hex = (r, g, b, step = 1) => '#' + [r, g, b].map((c) => Math.min(255, Math.round(c / step) * step).toString(16).padStart(2, '0')).join('');
const lin = (rgb, step = 10) => hex(enc(rgb[0]), enc(rgb[1]), enc(rgb[2]), step);

// Computed image: fn(px, py) gives a colour (or null) per cell; equal cells merge into one path per colour.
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
const norm = (v) => { const l = Math.hypot(...v) || 1; return v.map((c) => c / l); };
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const L = norm([-0.55, 0.6, 0.6]), V = [0, 0, 1], H = norm([L[0], L[1], L[2] + 1]);
// Shaded sphere: shade(normal) returns linear RGB. Clipped to a smooth circle.
function sphere(id, cx, cy, r, shade, cell = 3, step = 12) {
  const clip = el('clipPath', { id }, el('circle', { cx, cy, r }));
  const body = field(cx - r - cell, cy - r - cell, 2 * r + 2 * cell, 2 * r + 2 * cell, cell, (px, py) => {
    let nx = (px - cx) / r, ny = (cy - py) / r;
    const d = Math.hypot(nx, ny);
    if (d > 1 + (1.6 * cell) / r) return null;
    if (d > 0.999) { nx *= 0.999 / d; ny *= 0.999 / d; }
    return lin(shade([nx, ny, Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny))]), step);
  });
  return { clip, art: el('g', { clipPath: `url(#${id})` }, body) };
}
const label = (x, y, s, o = {}) => text(x, y, s, { size: 20, anchor: 'middle', ...o });

// Smooth value noise in 0..1.
function noise(seed) {
  const R = rng(seed), G = range(64 * 64, () => R());
  const at = (i, j) => G[((j & 63) * 64) + (i & 63)];
  return (x, y) => {
    const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, s = (t) => t * t * (3 - 2 * t);
    return lerp(lerp(at(i, j), at(i + 1, j), s(u)), lerp(at(i, j + 1), at(i + 1, j + 1), s(u)), s(v));
  };
}
const BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];

export default {
  'light-types': () => {
    const amber = [1, 0.55, 0.08], dark = [0.012, 0.018, 0.035];
    const panel = (x, y, title, bright) => [
      field(x, y + 36, 290, 120, 5, (px, py) => { const b = bright(px - x, py - y - 36); return lin(dark.map((d, i) => d + amber[i] * b * 0.75), 12); }),
      rect(x, y + 156, 290, 8, { fill: C.dim, rx: 2 }), heading(x, y + 26, title)];
    return svg({ h: 370, title: 'Directional, point, spot and ambient light compared' },
      panel(20, 6, 'Directional', () => 0.5),
      range(4, (i) => arrow(50 + i * 62, 58, 92 + i * 62, 146, 'text')),
      panel(330, 6, 'Point', (u, v) => { const d = Math.hypot(u - 145, v - 45) / 140; return d < 1 ? ((1 - d ** 4) ** 2) / (1 + 5 * d * d) : 0; }),
      panel(20, 186, 'Spot', (u, v) => { const a = Math.atan2(Math.abs(u - 145), v + 6), fall = sat((0.72 - a) / 0.22); return fall * (1 - v / 260); }),
      panel(330, 186, 'Ambient', () => 0.3),
      circle(475, 87, 9, { fill: C.text }), circle(165, 224, 9, { fill: C.text }));
  },

  'diffuse-specular-fresnel': () => {
    const base = [0.05, 0.22, 0.6];
    const diff = (n) => base.map((c) => c * sat(dot(n, L)));
    const spec = (n) => { const s = sat(dot(n, H)) ** 60 * 0.9; return [s, s, s]; };
    const fres = (n) => { const f = 0.04 + 0.96 * (1 - sat(n[2])) ** 5; return [f * 0.8, f * 0.9, f]; };
    const all = (n) => base.map((c, i) => c * (0.04 + sat(dot(n, L))) + spec(n)[i] + fres(n)[i] * 0.6);
    const S = [diff, spec, fres, all].map((fn, i) => sphere('s' + i, 90 + i * 153, 130, 66, fn));
    return svg({ h: 270, title: 'A sphere showing diffuse, specular and Fresnel parts and their sum', defs: S.map((s) => s.clip).join('') },
      S.map((s) => s.art), ['Diffuse', 'Specular', 'Fresnel', 'Sum'].map((s, i) => label(90 + i * 153, 230, s, { size: 22 })),
      [1, 2].map((i) => text(13 + i * 153, 138, '+', { size: 28, anchor: 'middle' })), text(472, 138, '=', { size: 28, anchor: 'middle' }),
      label(90, 45, 'matte', { fill: C.dim }), label(243, 45, 'highlight', { fill: C.dim }), label(396, 45, 'bright rim', { fill: C.dim }));
  },

  'physically-based-rendering': () => {
    const rough = [0.1, 0.35, 0.6, 0.9];
    const env = (r, rg) => { // sky above, dark ground below, one bright window; blurred by roughness
      const w = 0.04 + rg * 0.9;
      const sky = sat(0.5 + r[1] / (2 * w));
      return [lerp(0.06, 0.45, sky), lerp(0.045, 0.6, sky), lerp(0.03, 0.85, sky)];
    };
    const mat = (rg, metal) => (n) => {
      const a = rg * rg, nl = sat(dot(n, L)), nv = sat(n[2]) + 1e-4, nh = sat(dot(n, H)), vh = sat(dot(V, H));
      const base = metal ? [1.0, 0.71, 0.29] : [0.6, 0.05, 0.04];
      const f0 = metal ? base : [0.04, 0.04, 0.04];
      const D = a * a / (Math.PI * (nh * nh * (a * a - 1) + 1) ** 2);
      const k = a / 2, G = (nl / (nl * (1 - k) + k)) * (nv / (nv * (1 - k) + k));
      const refl = [2 * n[2] * n[0], 2 * n[2] * n[1], 2 * n[2] * n[2] - 1];
      const e = env(refl, rg), amb = env(n, 1);
      return base.map((c, i) => {
        const F = f0[i] + (1 - f0[i]) * (1 - vh) ** 5;
        const sp = (D * F * G) / (4 * nl * nv + 1e-4);
        const direct = ((metal ? 0 : (1 - F) * c / Math.PI) + sp) * nl * 2.6;
        const Fv = f0[i] + (Math.max(1 - rg, f0[i]) - f0[i]) * (1 - sat(n[2])) ** 5;
        return direct + Fv * e[i] * (metal ? 0.9 : 0.8) + (metal ? 0 : c * amb[i] * 0.6);
      });
    };
    const S = [];
    [false, true].forEach((m, j) => rough.forEach((rg, i) => S.push(sphere(`p${j}${i}`, 205 + i * 115, 100 + j * 120, 50, mat(rg, m), 4, 15))));
    return svg({ h: 340, title: 'Grid of spheres: metal and non-metal at four roughness values', defs: S.map((s) => s.clip).join('') },
      S.map((s) => s.art), rough.map((r, i) => label(205 + i * 115, 36, String(r))), text(20, 36, 'roughness →', { size: 20, fill: C.dim }),
      text(20, 108, 'non-metal', { size: 22 }), text(20, 228, 'metal', { size: 22 }),
      text(20, 320, 'sharp reflections', { size: 20, fill: C.dim }), text(620, 320, 'blurry reflections', { size: 20, fill: C.dim, anchor: 'end' }));
  },

  'normal-maps': () => {
    const light = norm([-0.7, 0.55, 0.45]);
    const bumps = [[0.27, 0.27], [0.73, 0.27], [0.27, 0.73], [0.73, 0.73], [0.5, 0.5]];
    const tile = (x, on) => field(x, 50, 200, 200, 4, (px, py) => {
      let n = [0, 0, 1];
      const u = (px - x) / 200, v = (py - 50) / 200;
      if (on) for (const [bx, by] of bumps) {
        const dx = (u - bx) / 0.17, dy = (by - v) / 0.17, d2 = dx * dx + dy * dy;
        if (d2 < 1) n = norm([dx, dy, Math.sqrt(1 - d2)]);
      }
      const d = 0.05 + 0.6 * sat(dot(n, light));
      return lin([d * 0.8, d * 0.88, d], 8);
    });
    const profile = (x, on) => [line(x, 320, x + 200, 320, { stroke: C.dim, strokeWidth: 6 }),
      range(9, (i) => { const cx = x + 34 + Math.floor(i / 3) * 66 + ((i % 3) - 1) * 16, t = on ? ((i % 3) - 1) * 0.6 : 0; return arrow(cx, 312, cx + Math.sin(t) * 22, 312 - Math.cos(t) * 28, 'amber', { strokeWidth: 2.5 }); })];
    return svg({ h: 370, title: 'A flat tile without and with a normal map, with the same flat geometry' },
      heading(70, 34, 'Flat normals'), heading(370, 34, 'Normal map'), tile(70, false), tile(370, true),
      profile(70, false), profile(370, true),
      label(320, 356, 'side view: same flat surface', { fill: C.dim }));
  },

  'linear-and-srgb-colour': () => {
    const a = [255, 0, 0], b = [0, 255, 0];
    const strip = (y, linear) => range(61, (i) => {
      const t = i / 60;
      const c = a.map((v, k) => (linear ? enc(lerp(dec(v), dec(b[k]), t)) : lerp(v, b[k], t)));
      return rect(20 + i * 9.8, y, 10.4, 56, { fill: hex(...c), rx: 0 });
    });
    return svg({ h: 370, title: 'Blending in sRGB versus linear light, and two meanings of half grey' },
      text(20, 34, 'Blend the stored sRGB numbers: muddy'), strip(46, false),
      text(20, 140, 'Blend in linear light, then encode'), strip(152, true),
      rect(20, 240, 140, 70, { fill: hex(128, 128, 128) }), rect(340, 240, 140, 70, { fill: hex(188, 188, 188) }),
      label(90, 340, 'sRGB 128'), label(410, 340, 'sRGB 188'),
      text(172, 270, '22% of', { size: 20 }), text(172, 296, 'the light', { size: 20 }),
      text(492, 270, '50% of', { size: 20 }), text(492, 296, 'the light', { size: 20 }));
  },

  'shadow-mapping': () => {
    // Side view (y up). Parallel light heads down-right. Real depth-map test with coarse texels.
    const dir = [0.6, -0.8], side = [0.8, 0.6], box = { x0: 150, x1: 166, h: 80 };
    const texel = 17;
    const boxHit = (u) => { // nearest depth along dir where a light ray at offset u meets the box
      const o = [side[0] * u, side[1] * u];
      let lo = -1e9, hi = 1e9;
      [[o[0], dir[0], box.x0, box.x1], [o[1], dir[1], 0, box.h]].forEach(([p, d, mn, mx]) => {
        const t0 = (mn - p) / d, t1 = (mx - p) / d;
        lo = Math.max(lo, Math.min(t0, t1)); hi = Math.min(hi, Math.max(t0, t1));
      });
      return lo <= hi ? lo : Infinity;
    };
    const groundDepth = (u) => (side[1] * u) / -dir[1]; // where the ray at offset u reaches y = 0
    const lit = (x, bias) => {
      const u = x * side[0], d = x * dir[0];
      const uc = (Math.floor(u / texel) + 0.5) * texel;
      // a texel stores the nearest surface; the ground is lit if it is no deeper than that plus the bias
      return d <= Math.min(groundDepth(uc), boxHit(uc)) + bias;
    };
    const row = (y, name, bias, note, color) => {
      const ox = 20;
      return [
        field(ox, y, 600, 22, 2, (px) => { const x = px - ox; if (x >= box.x0 && x <= box.x1) return '#5cc8ff'; return lit(x, bias) ? '#c9d3e6' : '#34405a'; }),
        rect(ox + box.x0, y - box.h, box.x1 - box.x0, box.h, { fill: C.blue, rx: 0 }),
        arrow(ox + 60, y - 66, ox + 96, y - 18, 'amber'),
        heading(300, y - 36, name, { fill: color }), text(300, y - 10, note, { size: 20, fill: C.dim })];
    };
    return svg({ h: 370, title: 'Shadow map results with good bias, too little bias and too much bias' },
      row(100, 'Good bias', 9, 'clean, touches the post', C.green),
      row(220, 'No bias', 0.01, 'acne: striped surface', C.coral),
      row(340, 'Too much bias', 55, 'gap: shadow detaches', C.amber));
  },

  'ambient-occlusion': () => {
    const panel = (x, on) => {
      const boxes = [[x + 60, 150, 100, 90], [x + 160, 190, 60, 50]];
      return [field(x, 60, 290, 250, 4, (px, py) => {
        const floor = py >= 240;
        const inBox = boxes.find(([bx, by, w, h]) => px >= bx && px < bx + w && py >= by && py < by + h);
        let v = floor ? 0.5 : inBox ? 0.62 : 0.34;
        if (on) {
          const occ = (d) => Math.exp(-Math.max(0, d) / 16);
          let o = 0;
          if (!inBox) {
            o = Math.max(o, 0.6 * occ(px - x), floor ? 0 : 0.6 * occ(240 - py));
            for (const [bx, by, w, h] of boxes) {
              const d = Math.hypot(Math.max(bx - px, 0, px - bx - w), Math.max(by - py, 0, py - by - h));
              o = Math.max(o, 0.6 * occ(d));
            }
          } else {
            o = 0.55 * occ(240 - py);
            if (inBox === boxes[0] && py > 190) o = Math.max(o, 0.55 * occ(boxes[1][0] - px));
          }
          v *= 1 - o;
        }
        return lin([v * 0.85, v * 0.92, v], 8);
      })];
    };
    return svg({ h: 340, title: 'The same scene without and with ambient occlusion' },
      heading(20, 40, 'Flat ambient'), heading(330, 40, 'With AO'), panel(20, false), panel(330, true));
  },

  'global-illumination': () => {
    const panel = (x, bounce) => field(x, 60, 290, 240, 5, (px, py) => {
      const u = px - x, v = py - 60;
      if (u < 30) return lin([0.55, 0.03, 0.02]);
      const floor = v >= 180;
      if (u >= 130 && u < 190 && v >= 80 && v < 180) { // box, lit from the upper right
        const b = bounce ? 0.2 * sat(1 - (u - 130) / 90) : 0;
        return lin(u < 150 ? [0.012 + b, 0.012 + b * 0.1, 0.014 + b * 0.08] : [0.5, 0.5, 0.52]);
      }
      const shadow = floor ? u > 60 && u < 160 - (v - 180) * 0.4 : u > 70 && u < 130 && v > 80 + (130 - u);
      let c = floor ? 0.42 : 0.24;
      if (shadow) c *= 0.06;
      let rgb = [c, c, c * 1.04];
      if (bounce) {
        const d = u - 30, k = 0.34 * Math.exp(-d / 75);
        rgb = [rgb[0] + k, rgb[1] + k * 0.06 + 0.015, rgb[2] + k * 0.04 + 0.018];
      }
      return lin(rgb);
    });
    return svg({ h: 350, title: 'Direct light only compared with direct plus bounced light' },
      heading(20, 40, 'Direct only'), heading(330, 40, 'With bounce'), panel(20, false), panel(330, true),
      [20, 330].map((x) => arrow(x + 272, 72, x + 234, 112, 'amber')),
      label(165, 332, 'black shadows', { fill: C.dim }), label(475, 332, 'red bleeds onto floor', { fill: C.dim }));
  },

  'tone-mapping-and-exposure': () => {
    const fr = { x: 60, y: 60, w: 540, h: 170, dom: [0, 6], ran: [0, 1.08] };
    const curves = [[(c) => Math.min(c, 1), C.coral, 'Clip'], [(c) => c / (1 + c), C.green, 'Reinhard'], [(c) => 1 - Math.exp(-c), C.violet, 'Exposure']];
    const strip = (fn, y) => range(36, (i) => { const c = (6 * i) / 35, v = enc(fn(c)); return rect(150 + i * 12.5, y, 13, 24, { fill: hex(v, v, v), rx: 0 }); });
    return svg({ h: 380, title: 'Tone curves: clipping, Reinhard and exposure mapping of bright values' },
      axes({ x: 60, y: 60, w: 540, h: 170, yl: 'screen output' }),
      line(60, 230 - 170 / 1.08, 600, 230 - 170 / 1.08, { stroke: C.line, strokeDasharray: '4 8' }), text(52, 80, '1', { size: 20, anchor: 'end' }),
      curves.map(([fn, col]) => plot(fn, { ...fr, stroke: col, samples: 120 })),
      text(600, 256, 'scene brightness 0 to 6', { size: 20, anchor: 'end', fill: C.dim }),
      curves.map(([fn, col, name], i) => [text(20, 292 + i * 32, name, { size: 20, fill: col }), strip(fn, 274 + i * 32)]));
  },

  'transparency-and-blending': () => {
    const panes = (x, ok) => {
      const far = rect(x + 20, 62, 140, 96, { fill: C.blue, opacity: 0.6 }), near = rect(x + 90, 96, 140, 96, { fill: C.amber, opacity: 0.6 });
      return ok ? [far, near] : [near, rect(x + 20, 62, 140, 34, { fill: C.blue, opacity: 0.6, rx: 0 }), rect(x + 20, 96, 70, 62, { fill: C.blue, opacity: 0.6, rx: 0 })];
    };
    const soft = (cx, cy, mode) => field(cx - 48, cy - 48, 96, 96, 4, (px, py) => {
      const d = Math.hypot(px - cx, py - cy) / 46;
      const bg = px < cx ? 40 : 110;
      const a = mode === 'test' ? (d < 0.65 ? 1 : 0) : sat((1 - d) / 0.7);
      const fg = [255, 127, 112];
      const c = fg.map((f) => (mode === 'add' ? Math.min(255, bg + f * a * 0.85) : lerp(bg, f, a)));
      return hex(...c, 8);
    });
    return svg({ h: 380, title: 'Draw order for transparent panes, and cutout, alpha and additive blending' },
      heading(20, 40, 'Far first', { fill: C.green }), heading(340, 40, 'Near first', { fill: C.coral }),
      panes(20, true), panes(340, false),
      label(145, 218, 'overlap mixes', { fill: C.dim }), label(465, 218, 'far pane cut out', { fill: C.dim }),
      soft(120, 286, 'test'), soft(320, 286, 'blend'), soft(520, 286, 'add'),
      label(120, 362, 'cutout'), label(320, 362, 'alpha blend'), label(520, 362, 'additive'));
  },

  'value-contrast-and-silhouette': () => {
    const grey = (c) => { const [r, g, b] = [1, 3, 5].map((i) => dec(parseInt(c.slice(i, i + 2), 16))); const v = enc(0.2126 * r + 0.7152 * g + 0.0722 * b); return hex(v, v, v); };
    const scene = (x, bg, tree, me) => [rect(x, 60, 190, 200, { fill: bg }),
      [30, 95, 160].map((t, i) => polygon([[x + t - 28, 260], [x + t, 120 + i * 22], [x + t + 28, 260]], { fill: tree })),
      el('g', { transform: `translate(${x + 105} 232)`, fill: me }, el('circle', { cx: 0, cy: -62, r: 19 }) + el('path', { d: 'M-20 -40h40l8 40h-18l-10 -18l-10 18h-18z' }) + el('path', { d: 'M18 -38l34 -30l6 6l-30 36z' }))];
    const bg = '#2f8f6f', tree = '#3a7fc0', me = '#c96a55';
    return svg({ h: 340, title: 'A character hidden by equal brightness, then made readable by value contrast' },
      heading(20, 40, 'Colour'), heading(225, 40, 'In grey'), heading(430, 40, 'Value fix'),
      scene(20, bg, tree, me), scene(225, grey(bg), grey(tree), grey(me)), scene(430, '#3b3f48', '#565b66', '#f2f2f2'),
      label(115, 300, 'hues differ', { fill: C.dim }), label(320, 300, 'hero vanishes', { fill: C.coral }), label(525, 300, 'hero pops', { fill: C.green }));
  },

  'particles-and-vfx': () => {
    const R = rng(7);
    const P = range(46, () => ({ a: -Math.PI / 2 + (R() - 0.5) * 2.4, s: 90 + R() * 130, life: 0.45 + R() * 0.55, k: R() }));
    const frame = (x, t) => [rect(x, 56, 190, 210, { fill: C.panel }),
      circle(x + 95, 220, 6, { fill: C.text }),
      P.filter((p) => t < p.life).map((p) => {
        const age = t / p.life, px = x + 95 + Math.cos(p.a) * p.s * t * 0.75, py = 220 + Math.sin(p.a) * p.s * t + 90 * t * t;
        return circle(px, py, f1(lerp(9, 2, age) * (0.6 + p.k * 0.6)), { fill: mix('#ffe9a8', '#d9453a', age), opacity: f1(1 - age * 0.75) });
      })];
    return svg({ h: 340, title: 'One particle burst at three moments, shrinking and fading with age' },
      [0.08, 0.35, 0.72].map((t, i) => [frame(20 + i * 205, t), label(115 + i * 205, 40, `t = ${t} s`)]),
      arrow(40, 290, 600, 290, 'dim'), label(115, 326, 'born bright'), label(320, 326, 'spread, fall'), label(525, 326, 'fade, die'));
  },

  'toon-shading': () => {
    const base = [0.06, 0.3, 0.65];
    const ramps = [(d) => d, (d) => (d > 0.05 ? 1 : 0), (d) => (d > 0.6 ? 1 : d > 0.05 ? 0.5 : 0)];
    const S = ramps.map((ramp, i) => sphere('t' + i, 115 + i * 205, 140, 72, (n) => {
      const d = ramp(sat(dot(n, L)));
      const s = i === 0 ? sat(dot(n, H)) ** 40 * 0.6 : (sat(dot(n, H)) ** 40 > 0.4 ? 0.6 : 0);
      return base.map((c) => c * (0.12 + 0.88 * d) + s);
    }));
    const graph = (i) => [line(65 + i * 205, 330, 165 + i * 205, 330, { stroke: C.dim }), plot(ramps[i], { x: 65 + i * 205, y: 260, w: 100, h: 62, samples: 100, stroke: C.amber })];
    return svg({ h: 370, title: 'Smooth shading compared with two and three tone bands', defs: S.map((s) => s.clip).join('') },
      S.map((s) => s.art), ['Smooth', '2 bands', '3 bands'].map((s, i) => label(115 + i * 205, 40, s, { size: 22 })),
      [0, 1, 2].map(graph), label(320, 360, 'brightness vs angle to light', { fill: C.dim }));
  },

  'outlines': () => {
    const cube = (x, mode) => {
      const top = [[x, 90], [x + 70, 125], [x, 160], [x - 70, 125]], left = [[x - 70, 125], [x, 160], [x, 240], [x - 70, 205]], right = [[x, 160], [x + 70, 125], [x + 70, 205], [x, 240]];
      const hull = [[x, 90], [x + 70, 125], [x + 70, 205], [x, 240], [x - 70, 205], [x - 70, 125]];
      const grown = hull.map(([px, py]) => [x + (px - x) * 1.13, 165 + (py - 165) * 1.13]);
      const faces = [polygon(top, { fill: '#8ad8ff' }), polygon(left, { fill: '#4aa3d4' }), polygon(right, { fill: '#2f7aa6' })];
      if (mode === 'hull') return [polygon(grown, { fill: '#000000' }), faces];
      if (mode === 'edge') return [faces, [top, left, right].map((f) => poly([...f, f[0]], { stroke: '#000000', strokeWidth: 8 }))];
      return faces;
    };
    return svg({ h: 320, title: 'No outline, an inverted hull outline and an edge detection outline' },
      rect(20, 60, 600, 210, { fill: '#8290a8' }),
      cube(120, 'none'), cube(320, 'hull'), cube(520, 'edge'),
      label(120, 40, 'No outline', { size: 22 }), label(320, 40, 'Inverted hull', { size: 22 }), label(520, 40, 'Edge detect', { size: 22 }),
      label(320, 304, 'silhouette only', { fill: C.dim }), label(520, 304, 'inner edges too', { fill: C.dim }));
  },

  'rim-light': () => {
    const base = [0.012, 0.02, 0.04];
    const body = (n) => base.map((c, i) => c + [0.02, 0.035, 0.07][i] * sat(dot(n, L)));
    const rim = (n) => { const r = (1 - sat(n[2])) ** 2.5; return [r * 0.25, r * 0.75, r]; };
    const S = [body, rim, (n) => body(n).map((c, i) => c + rim(n)[i])].map((fn, i) => sphere('r' + i, 115 + i * 205, 135, 76, fn, 3.5, 12));
    return svg({ h: 290, title: 'A dark sphere, the rim term alone, and both added', defs: S.map((s) => s.clip).join('') },
      rect(20, 46, 600, 180, { fill: '#141c2e' }), S.map((s) => s.art),
      ['Hard to see', 'Rim only', 'Sum'].map((s, i) => label(115 + i * 205, 266, s, { size: 22 })),
      text(217, 144, '+', { size: 28, anchor: 'middle' }), text(422, 144, '=', { size: 28, anchor: 'middle' }));
  },

  'dissolve': () => {
    const nz = noise(11);
    const val = (u, v) => sat((nz(u * 5, v * 5) * 0.7 + nz(u * 13, v * 13) * 0.3 - 0.5) * 1.6 + 0.5);
    const frame = (x, amt) => [rect(x, 70, 136, 180, { fill: C.panel }), field(x + 8, 90, 120, 140, 4, (px, py) => {
      const u = (px - x - 8) / 120, v = (py - 90) / 140;
      const n = val(u, v);
      if (n < amt) return null;
      if (amt > 0 && n < amt + 0.1) return n < amt + 0.04 ? '#fff0b0' : '#ff8a3c';
      return v < 0.5 ? '#5cc8ff' : '#3f8fc4';
    })];
    return svg({ h: 320, title: 'A shape dissolving in four steps with a glowing edge' },
      [0, 0.3, 0.55, 0.75].map((a, i) => [frame(20 + i * 154, a), label(88 + i * 154, 284, String(a), { size: 22 })]),
      label(320, 44, 'dissolve amount rises over time'), arrow(150, 310, 490, 310, 'dim'));
  },

  'stylised-water': () => {
    const nz = noise(5), nz2 = noise(9);
    const shore = (y) => 110 + 26 * Math.sin(y / 38) + 10 * Math.sin(y / 13);
    const water = field(20, 60, 600, 250, 5, (px, py) => {
      const s = shore(py);
      if (px < s) return '#d9bd84';
      const rock = Math.hypot(px - 430, py - 180) - 34;
      if (rock < 0) return '#6d7486';
      const depth = sat((px - s) / 260), near = Math.min(px - s, rock);
      const off = (nz2(px / 40, py / 40) - 0.5) * 30;
      const n = nz((px + off) / 26, (py + off) / 14);
      const cutoff = 0.78 * sat(near / 45);
      if (n > cutoff) return '#f4fbff';
      return mix('#62d5d0', '#14508c', Math.round(depth * 10) / 10);
    });
    return svg({ h: 370, title: 'Top view of toon water with depth colour and shore foam' },
      water, text(30, 40, 'sand', { size: 20 }), label(200, 40, 'shallow'), label(520, 40, 'deep'), arrow(240, 33, 480, 33, 'dim'),
      line(430, 214, 430, 328, { stroke: C.dim, strokeWidth: 2 }), label(430, 352, 'foam rings the rock'),
      line(shore(280) + 6, 290, 150, 328, { stroke: C.dim, strokeWidth: 2 }), label(150, 352, 'shore foam'));
  },

  'fog-and-atmospheric-depth': () => {
    const b = 0.22, fog = '#aebfda';
    const amt = (d) => 1 - Math.exp(-d * b);
    const hills = [[12, 90, 0.9], [6, 130, 2.1], [3, 165, 4.0], [1, 200, 5.3]];
    const ridge = ([d, y, ph]) => { const pts = range(33, (i) => [20 + i * 18.75, y + 22 * Math.sin(i / 3.1 + ph) + 8 * Math.sin(i / 1.3 + ph * 2)]); return polygon([[20, 240], ...pts, [620, 240]], { fill: mix('#1f4a3a', fog, amt(d)) }); };
    const fr = { x: 60, y: 270, w: 520, h: 70, dom: [0, 14], ran: [0, 1] };
    return svg({ h: 380, title: 'Hills fading into fog with distance, and the fog amount curve' },
      rect(20, 40, 600, 200, { fill: fog }), hills.map(ridge),
      text(30, 30, 'far hills fade', { size: 20, fill: C.dim }), text(610, 30, 'near hills stay dark', { size: 20, fill: C.dim, anchor: 'end' }),
      axes({ x: 60, y: 270, w: 520, h: 70, xl: 'distance' }), plot(amt, { ...fr, stroke: C.amber }),
      text(72, 278, 'fog amount', { size: 20, fill: C.amber }));
  },

  'parallax-scrolling': () => {
    const layers = [['sky 0.1', 0.1, 70], ['hills 0.4', 0.4, 140], ['play 1.0', 1, 210], ['front 1.4', 1.4, 280]];
    const art = [
      () => [circle(330, 70, 22, { fill: C.amber })],
      () => [polygon([[270, 162], [330, 108], [390, 162]], { fill: '#3d6b62' })],
      () => [rect(305, 186, 50, 46, { fill: C.blue })],
      () => [[300, 330, 360].map((x) => polygon([[x - 16, 302], [x, 250], [x + 16, 302]], { fill: C.green }))],
    ];
    return svg({ h: 370, title: 'Camera moves right and each layer shifts left by its own factor' },
      arrow(250, 24, 390, 24, 'amber'), text(400, 32, 'camera moves', { size: 20, fill: C.amber }),
      layers.map(([name, k, y], i) => [line(170, y + 25, 620, y + 25, { stroke: C.grid }),
        el('g', { opacity: 0.3 }, art[i]().flat().join('')),
        el('g', { transform: `translate(${-100 * k} 0)` }, art[i]().flat().join('')),
        text(20, y + 10, name, { size: 22 }),
        arrow(520, y + 2, 520 - 70 * k, y + 2, 'text')]),
      text(610, 356, 'faded = before', { size: 20, anchor: 'end', fill: C.dim }));
  },

  'pixel-perfect-rendering': () => {
    const sprite = ['X.X.X.X.', 'XXXXXXXX', 'X......X', 'X.X..X.X', 'X......X', 'X.XXXX.X', 'X......X', 'XXXXXXXX'];
    const up = (x0, scale) => {
      const n = Math.floor(8 * scale + 1e-6), cell = 13;
      const out = [rect(x0, 80, n * cell, n * cell, { fill: C.panel, rx: 0, shapeRendering: 'auto' })];
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
        const sx = Math.floor((i + 0.5) / scale), sy = Math.floor((j + 0.5) / scale);
        if (sprite[sy][sx] === 'X') out.push(rect(x0 + i * cell, 80 + j * cell, cell - 1, cell - 1, { fill: C.blue, rx: 0, shapeRendering: 'auto' }));
      }
      return out;
    };
    return svg({ h: 370, title: 'The same sprite upscaled by a whole factor and by a fractional factor' },
      up(56, 2), up(352, 2.375),
      heading(56, 40, '2×', { fill: C.green }), heading(352, 40, '2.375×', { fill: C.coral }),
      text(56, 330, 'every pixel 2 wide', { size: 20 }), text(352, 356, 'some 2 wide, some 3', { size: 20 }));
  },

  'palettes-and-dithering': () => {
    const pal = ['#1b2040', '#5a3f78', '#d0687a', '#ffd9a0'];
    const ch = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
    const smooth = (t) => { const s = t * 3, k = Math.min(2, Math.floor(s)); return hex(...ch(mix(pal[k], pal[k + 1], s - k)), 6); };
    const W2 = 430, cell = 5;
    const band = (y, fn) => field(20, y, W2, 60, cell, (px, py, i, j) => fn((px - 20) / W2, i, j));
    return svg({ h: 370, title: 'A smooth gradient, the same in four colours, and with Bayer dithering' },
      text(20, 34, 'Smooth'), band(46, (t) => smooth(t)),
      text(20, 140, '4 colours: banding'), band(152, (t) => pal[Math.round(t * 3)]),
      text(20, 246, '4 colours + Bayer 4×4'), band(258, (t, i, j) => pal[clamp(Math.floor(t * 3 + (BAYER[j % 4][i % 4] + 0.5) / 16), 0, 3)]),
      pal.map((c, i) => rect(20 + i * 62, 332, 54, 26, { fill: c, stroke: C.line, strokeWidth: 2 })),
      text(470, 126, 'matrix ÷ 16', { size: 20, fill: C.dim }),
      BAYER.map((r, j) => r.map((v, i) => [rect(470 + i * 38, 140 + j * 38, 36, 36, { fill: mix(C.panel, C.line, v / 15) }), label(488 + i * 38, 165 + j * 38, String(v))])));
  },

  '2d-lighting': () => {
    const brick = (u, v) => { // normal of a bevelled brick wall
      const row = Math.floor(v / 40), x = (u + (row % 2) * 32 + 640) % 64, y = v % 40;
      const bev = 8;
      const nx = x < bev ? -0.8 : x > 64 - bev ? 0.8 : 0, ny = y < bev ? 0.8 : y > 40 - bev ? -0.8 : 0;
      return { n: norm([nx, ny, 1]), mortar: x < 3 || y < 3 };
    };
    const panel = (x, lx, ly) => field(x, 70, 190, 200, 4, (px, py) => {
      const u = px - x, v = py - 70, b = brick(u, v);
      const l = [lx - u, v - ly, 55], d = Math.hypot(...l);
      const k = sat(dot(b.n, norm(l))) * sat(1 - d / 260) ** 1.3 * (b.mortar ? 0.25 : 1);
      return lin([0.02 + k * 0.8, 0.012 + k * 0.34, 0.015 + k * 0.18], 10);
    });
    const oc = { x0: 78, x1: 112, y0: 120, y1: 154 }, lp = [40, 60];
    const hits = (u, v) => { // does the segment from light to pixel cross the occluder?
      let t0 = 0, t1 = 1;
      for (const [p, q, mn, mx] of [[lp[0], u, oc.x0, oc.x1], [lp[1], v, oc.y0, oc.y1]]) {
        const d = q - p || 1e-6, a = (mn - p) / d, b = (mx - p) / d;
        t0 = Math.max(t0, Math.min(a, b)); t1 = Math.min(t1, Math.max(a, b));
      }
      return t0 < t1;
    };
    const shadow = field(430, 70, 190, 200, 4, (px, py) => {
      const u = px - 430, v = py - 70, d = Math.hypot(u - lp[0], v - lp[1]);
      const k = sat(1 - d / 230) * (hits(u, v) ? 0.06 : 1);
      return lin([0.02 + k * 0.7, 0.015 + k * 0.45, 0.03 + k * 0.15], 10);
    });
    return svg({ h: 330, title: 'A brick sprite lit from two sides using a normal map, and an occluder shadow' },
      panel(20, 10, 90), panel(225, 180, 90), shadow,
      rect(430 + oc.x0, 70 + oc.y0, 34, 34, { fill: C.blue, rx: 0 }),
      [[30, 160], [405, 160], [470, 130]].map(([x, y]) => circle(x, y, 9, { fill: C.text })),
      label(115, 46, 'light left'), label(320, 46, 'light right'), label(525, 46, 'occluder'),
      label(217, 310, 'same flat sprite + normal map', { fill: C.dim }), label(525, 310, 'casts shadow', { fill: C.dim }));
  },

  'anti-aliasing': () => {
    const inside = (x, y) => y > 0.45 * x + 1.3;
    const cell = 26;
    const panel = (x0, n) => range(10, (j) => range(10, (i) => {
      let c = 0;
      for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) if (inside(i + (a + 0.5) / n, j + (b + 0.5) / n)) c++;
      const t = c / (n * n), v = enc(lerp(dec(32), dec(240), t));
      return rect(x0 + i * cell, 60 + j * cell, cell - 1, cell - 1, { fill: hex(v, v, v), rx: 0, shapeRendering: 'auto' });
    }));
    const edge = (x0) => line(x0, 60 + 1.3 * cell, x0 + 10 * cell, 60 + 5.8 * cell, { stroke: C.coral, strokeWidth: 3 });
    return svg({ h: 370, title: 'A slanted edge sampled once per pixel and sampled sixteen times per pixel' },
      panel(30, 1), panel(350, 4), edge(30), edge(350),
      heading(30, 42, '1 sample'), heading(350, 42, '16 samples'),
      text(30, 354, 'staircase', { fill: C.coral }), text(350, 354, 'in-between shades', { fill: C.green }));
  },
};
