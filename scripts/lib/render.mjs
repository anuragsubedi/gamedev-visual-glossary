// Markdown -> HTML shared by the website and the PDF, so both always look the same.
import { Marked } from 'marked';
import { createRequire } from 'node:module';
import { existsSync, readFileSync } from 'node:fs';
import { ROOT, join, slug } from './repo.mjs';
const require = createRequire(import.meta.url);
export const escHtml = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Pixel size of a generated SVG or a JPEG. */
function imageSize(file) {
  const b = readFileSync(file);
  if (file.endsWith('.svg')) return b.toString('utf8').match(/width="(\d+)" height="(\d+)"/).slice(1);
  for (let i = 2; b[0] === 0xff && b[1] === 0xd8 && i < b.length - 8; i += 2 + b.readUInt16BE(i + 2)) {
    if (b[i + 1] >= 0xc0 && b[i + 1] <= 0xc2) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)];
  }
  throw new Error(`Use SVG or JPEG images: ${file}`);
}

/** ctx: { link(href), image(repoPath), citeHref(n), headingId(id), diagrams: Map<code, svg> } */
export function renderer(ctx) {
  const m = new Marked({ gfm: true });
  m.use({
    extensions: [{
      name: 'cite', level: 'inline', start: (s) => s.search(/\[\d+\]/),
      tokenizer(s) { const x = /^\[(\d+)\](?!\()/.exec(s); if (x) return { type: 'cite', raw: x[0], n: x[1] }; },
      renderer: (t) => `<a class="cite" href="${ctx.citeHref(t.n)}" aria-label="Reference ${t.n}">[${t.n}]</a>`,
    }],
    renderer: {
      heading({ tokens, depth, text }) { return `<h${depth} id="${ctx.headingId(slug(text))}">${this.parser.parseInline(tokens)}</h${depth}>\n`; },
      link({ href, tokens }) { return `<a href="${escHtml(ctx.link(href))}">${this.parser.parseInline(tokens)}</a>`; },
      image({ href, text }) {
        const p = join('topics', href);
        if (!existsSync(join(ROOT, p))) throw new Error(`Missing image: ${p}`);
        const [w, h] = imageSize(join(ROOT, p));
        return `<img src="${escHtml(ctx.image(p))}" alt="${escHtml(text)}" width="${w}" height="${h}" loading="${ctx.eager ? 'eager' : 'lazy'}">`;
      },
      code({ text, lang }) {
        if (lang !== 'mermaid') return `<pre><code>${escHtml(text)}</code></pre>\n`;
        if (!ctx.diagrams.has(text)) throw new Error('Mermaid diagram was not rendered');
        return `<figure class="flow">${ctx.diagrams.get(text)}</figure>\n`;
      },
      table(t) {
        const row = (cells, tag) => `<tr>${cells.map((c) => `<${tag}>${this.parser.parseInline(c.tokens)}</${tag}>`).join('')}</tr>`;
        return `<div class="table"><table><thead>${row(t.header, 'th')}</thead><tbody>${t.rows.map((r) => row(r, 'td')).join('')}</tbody></table></div>\n`;
      },
    },
  });
  const block = (md) => m.parse(md).replace(/<p>(<img [^>]+>)<\/p>/g, '<figure class="pic">$1</figure>')
    .replace(/<figure class="pic">(<img [^>]+>)<\/figure>\s*<p><em>(Real example: [\s\S]*?)<\/em><\/p>/g, '<figure class="pic example">$1<figcaption>$2</figcaption></figure>');
  return { block, inline: (md) => m.parseInline(md) };
}

/** Split an Agent Spec on its "·" separators, ignoring any inside `code`. */
export const specItems = (s) => s.split(/(`[^`]*`)/).map((p, i) => (i % 2 ? p : p.replace(/\s+·\s+/g, '\u0000'))).join('').split('\u0000').map((x) => x.trim()).filter(Boolean);

export function entryHtml(e, r, id, extra = '') {
  const spec = e.body.match(/^\*\*Agent Spec:\*\* (.+)$/m)[1];
  const rest = e.body.replace(/^> .+$/m, '').replace(/^\*\*Agent Spec:\*\* .+$/m, '').trim();
  const html = r.block(rest), figs = html.match(/<figure[\s\S]*?<\/figure>/g);
  return `<section class="entry" id="${id}"><h2>${r.inline(e.name)}${extra}</h2><p class="summary">${r.inline(e.summary)}</p><div class="say">${figs.reduce((h, f) => h.replace(f, ''), html)}</div>${figs.join('')}`
    + `<div class="spec"><h3>Agent Spec</h3><ul>${specItems(spec).map((x) => `<li>${r.inline(x)}</li>`).join('')}</ul></div></section>`;
}

/** Render every Mermaid block to a static SVG. Throws, naming the diagram, if one is invalid. */
export async function renderMermaid(browser, topicList) {
  const jobs = topicList.flatMap((t) => t.entries.flatMap((e) => [...e.body.matchAll(/^```mermaid\n([\s\S]*?)\n```$/gm)].map((m) => ({ where: `${t.file} > ${e.name}`, name: e.name, code: m[1], id: `m-${t.num}-${e.id}` }))));
  const page = await browser.newPage();
  await page.goto('about:blank');
  await page.addScriptTag({ path: require.resolve('mermaid/dist/mermaid.min.js') });
  const out = new Map();
  await page.evaluate(() => {
    const v = { darkMode: true, background: '#0f1522', fontSize: '16px', fontFamily: 'Inter, Segoe UI, Roboto, Helvetica, Arial, sans-serif',
      primaryColor: '#26324a', primaryTextColor: '#f3f6fb', primaryBorderColor: '#5cc8ff', secondaryColor: '#1b2436', tertiaryColor: '#1b2436', tertiaryTextColor: '#f3f6fb', lineColor: '#b7c3d8', textColor: '#f3f6fb',
      mainBkg: '#26324a', nodeBorder: '#5cc8ff', clusterBkg: '#1b2436', clusterBorder: '#4a5b7a', edgeLabelBackground: '#0f1522', titleColor: '#f3f6fb',
      actorBkg: '#26324a', actorBorder: '#5cc8ff', actorTextColor: '#f3f6fb', actorLineColor: '#4a5b7a', signalColor: '#b7c3d8', signalTextColor: '#f3f6fb', labelBoxBkgColor: '#26324a', labelTextColor: '#f3f6fb', loopTextColor: '#f3f6fb', noteBkgColor: '#ffc24b', noteTextColor: '#0f1522', noteBorderColor: '#ffc24b', activationBkgColor: '#4a5b7a',
      stateBkg: '#26324a', stateLabelColor: '#f3f6fb', transitionColor: '#b7c3d8', transitionLabelColor: '#f3f6fb', compositeBackground: '#1b2436', compositeTitleBackground: '#26324a', altBackground: '#1b2436' };
    window.mermaid.initialize({ startOnLoad: false, theme: 'base', themeVariables: v, securityLevel: 'strict', deterministicIds: true, flowchart: { useMaxWidth: true, nodeSpacing: 34, rankSpacing: 38 } });
  });
  for (const j of jobs) {
    const res = await page.evaluate(async (id, code) => { try { return { svg: (await window.mermaid.render(id, code)).svg }; } catch (e) { return { err: String(e.message || e) }; } }, j.id, j.code);
    if (res.err) throw new Error(`Mermaid error in ${j.where}: ${res.err}`);
    out.set(j.code, res.svg.replace('<svg ', `<svg data-name="${escHtml(j.name)}" aria-label="Flow diagram: ${escHtml(j.name)}" `));
  }
  await page.close();
  return out;
}
