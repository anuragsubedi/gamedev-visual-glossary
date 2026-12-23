// Turns a Mermaid flowchart (.mmd) into a self-contained SVG picture on the same dark panel as the drawn diagrams.
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const PAD = 14, FONT = 'Inter, Segoe UI, Roboto, Helvetica, Arial, sans-serif';
export const SCALE = 0.72, MAX_WIDTH = 360; // 16px lettering is shown at about 11.5px

/** jobs: [{ id, name, code }] -> Map<id, svg>. Throws, naming the flowchart, if one is invalid. */
export async function renderFlows(browser, jobs) {
  const page = await browser.newPage();
  await page.goto('about:blank');
  await page.addScriptTag({ path: require.resolve('mermaid/dist/mermaid.min.js') });
  await page.evaluate((fontFamily) => {
    const v = { darkMode: true, background: '#0f1522', fontSize: '16px', fontFamily,
      primaryColor: '#26324a', primaryTextColor: '#f3f6fb', primaryBorderColor: '#5cc8ff', secondaryColor: '#1b2436', tertiaryColor: '#1b2436', tertiaryTextColor: '#f3f6fb', lineColor: '#b7c3d8', textColor: '#f3f6fb',
      mainBkg: '#26324a', nodeBorder: '#5cc8ff', clusterBkg: '#1b2436', clusterBorder: '#4a5b7a', edgeLabelBackground: '#0f1522', titleColor: '#f3f6fb',
      stateBkg: '#26324a', stateLabelColor: '#f3f6fb', transitionColor: '#b7c3d8', transitionLabelColor: '#f3f6fb', compositeBackground: '#1b2436', compositeTitleBackground: '#26324a', altBackground: '#1b2436' };
    window.mermaid.initialize({ startOnLoad: false, theme: 'base', themeVariables: v, securityLevel: 'strict', deterministicIds: true, htmlLabels: false,
      flowchart: { htmlLabels: false, useMaxWidth: true, nodeSpacing: 26, rankSpacing: 34, padding: 10, wrappingWidth: 190 }, state: { nodeSpacing: 34, rankSpacing: 38 } });
  }, FONT);
  const out = new Map();
  for (const j of jobs) {
    const res = await page.evaluate(async (id, code) => { 
      try {
        document.body.innerHTML = (await window.mermaid.render(id, code)).svg;
        // Mermaid colours shapes through CSS variables and formulas. Write out the results, so any image viewer shows them.
        const ink = new OffscreenCanvas(1, 1).getContext('2d', { willReadFrequently: true });
        const flat = (v) => {
          if (!/^(color|rgb|okl|lab|lch)/.test(v)) return v;
          ink.clearRect(0, 0, 1, 1); ink.fillStyle = v; ink.fillRect(0, 0, 1, 1);
          const [r, g, b, alpha] = ink.getImageData(0, 0, 1, 1).data;
          return alpha === 255 ? `#${[r, g, b].map((n) => n.toString(16).padStart(2, '0')).join('')}` : `rgba(${r},${g},${b},${+(alpha / 255).toFixed(3)})`;
        };
        const svg = document.querySelector('svg'), found = [];
        for (const el of [svg, ...svg.querySelectorAll('*')]) for (const { name, value } of [...el.attributes]) if (name !== 'style' && value.includes('var(')) found.push([el, name, flat(getComputedStyle(el).getPropertyValue(name)).replaceAll('"', '')]);
        for (const el of svg.querySelectorAll('[style*="var("]')) for (const prop of [...el.style]) if (el.style.getPropertyValue(prop).includes('var(')) found.push([el, prop, flat(getComputedStyle(el).getPropertyValue(prop)).replaceAll('"', '')]);
        for (const [el, name, value] of found) el.setAttribute(name, value);
        svg.removeAttribute('style'); for (const el of svg.querySelectorAll('[style*="var("]')) el.removeAttribute('style');
        return { svg: new XMLSerializer().serializeToString(svg) };
      } catch (e) { return { err: String(e.message || e) }; } }, `f-${j.name}`, j.code);
    if (res.err) throw new Error(`Mermaid error in ${j.id}: ${res.err}`);
    if (/<foreignObject/i.test(res.svg)) throw new Error(`${j.id}: HTML labels do not show inside an image`);
    const [x, y, w, h] = res.svg.match(/viewBox="([^"]+)"/)[1].split(/\s+/).map(Number);
    const box = [x - PAD, y - PAD, w + 2 * PAD, h + 2 * PAD].map(Math.round);
    if (res.svg.includes('var(')) throw new Error(`${j.id}: unresolved colour ${res.svg.match(/[\w-]+="[^"]*var\([^"]*"/)[0]}`);
    const svg = res.svg.replace(/^<svg[^>]*>/, (tag) => `${tag.replace(/ (width|height|style|viewBox)="[^"]*"/g, '').replace('<svg ', `<svg width="${box[2]}" height="${box[3]}" viewBox="${box.join(' ')}" `)}<rect x="${box[0]}" y="${box[1]}" width="${box[2]}" height="${box[3]}" rx="16" fill="#0f1522"/>`);
    out.set(j.id, svg + '\n');
  }
  await page.close();
  return out;
}
/** Display width in the Markdown: lettering stays the same size across flowcharts, and none is wider than a phone. */
export const shownWidth = (svg) => Math.min(MAX_WIDTH, Math.round(svg.match(/width="(\d+)"/)[1] * SCALE));
