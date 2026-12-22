#!/usr/bin/env node
// One command: node export-pdf.mjs [output.pdf]
// Stitches INDEX.md and every topic it lists, in order, into a single PDF with embedded visuals.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const here = dirname(fileURLToPath(import.meta.url));
if (!['marked', 'mermaid', 'puppeteer-core'].every((d) => existsSync(join(here, 'node_modules', d)))) {
  console.log('First run: installing dependencies...');
  const r = spawnSync('npm', ['ci', '--no-audit', '--no-fund'], { cwd: here, stdio: 'inherit', shell: process.platform === 'win32' });
  if (r.status) process.exit(r.status ?? 1);
}
const { buildPdfHtml } = await import('./scripts/lib/pdf-html.mjs');
const { launch } = await import('./scripts/lib/chrome.mjs');
const out = resolve(process.argv[2] ?? join(here, 'glossary.pdf'));
const tmp = mkdtempSync(join(tmpdir(), 'glossary-'));
const browser = await launch();
try {
  const { html, stats } = await buildPdfHtml(browser);
  const file = join(tmp, 'glossary.html');
  writeFileSync(file, html);
  const page = await browser.newPage();
  await page.goto(pathToFileURL(file).href, { waitUntil: 'load', timeout: 120000 });
  const problems = await page.evaluate(async () => {
    await Promise.all([...document.images].map((i) => i.decode().catch(() => {})));
    return [...[...document.images].filter((i) => !i.naturalWidth).map((i) => `image failed to load: ${i.src}`),
      ...[...document.querySelectorAll('a[href^="#"]')].filter((a) => !document.getElementById(decodeURIComponent(a.hash.slice(1)))).map((a) => `broken internal link: ${a.hash}`)];
  });
  if (problems.length) throw new Error(problems.join('\n'));
  const foot = (s) => `<div style="width:100%;font:8px Helvetica,Arial,sans-serif;color:#5b6880;padding:0 14mm;display:flex;justify-content:space-between">${s}</div>`;
  await page.pdf({ path: out, format: 'A4', printBackground: true, outline: true, tagged: true, displayHeaderFooter: true, timeout: 300000,
    headerTemplate: '<span></span>', footerTemplate: foot('<span>Game Development &amp; Design Glossary</span><span class="pageNumber"></span>'),
    margin: { top: '14mm', bottom: '16mm', left: '14mm', right: '14mm' } });
  console.log(`${out}: ${stats.topics} topics, ${stats.entries} entries, ${stats.images} images, ${stats.flows} Mermaid diagrams, ${(statSync(out).size / 1048576).toFixed(1)} MB`);
} catch (e) {
  console.error(`PDF export failed: ${e.message}`);
  process.exitCode = 1;
} finally {
  await browser.close();
  rmSync(tmp, { recursive: true, force: true });
}
