// Markdown -> HTML for the PDF. (The website is rendered by GitHub Pages, straight from the Markdown.)
import { Marked } from 'marked';
import { slug } from './repo.mjs';
export const escHtml = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** ctx: { link(href), image(repoPath), citeHref(n), headingId(id) } */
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
    },
  });
  // Paper cannot unfold anything: drop the collapsible wrappers, and turn labels that name something into bold lines.
  const flat = (md) => md.replace(/^<\/?details[^>]*>$/gm, '').replace(/^<summary><b>(.*)<\/b><\/summary>$/gm, (_, s) => (/^\d+ /.test(s) ? '' : `**${s}**`));
  return { block: (md) => m.parse(flat(md)), inline: (md) => m.parseInline(md) };
}

/** One entry, fully unfolded. */
export function entryHtml(e, r, id, ctx) {
  const pic = (i) => `<img src="${escHtml(ctx.image(i.src))}" alt="${escHtml(i.alt)}">`;
  const spec = e.spec.map((p) => `<h4>${escHtml(p.label)}</h4>${p.label === 'Pair with' ? `<p>${r.inline(p.items[0])}</p>` : `<ul>${p.items.map((x) => `<li>${r.inline(x)}</li>`).join('')}</ul>`}`).join('');
  return `<section class="entry" id="${id}"><h3>${r.inline(e.name)}</h3><p class="summary">${r.inline(e.summary)}</p><div class="say">${r.block(e.text)}</div><figure class="${ctx.isFlow(e.image.src) ? 'flow' : 'pic'}">${pic(e.image)}</figure>`
    + (e.example ? `<figure class="example">${pic(e.example)}<figcaption><b>Real example.</b> ${r.inline(e.example.caption)}</figcaption></figure>` : '')
    + `<div class="spec">${spec}</div></section>`;
}
