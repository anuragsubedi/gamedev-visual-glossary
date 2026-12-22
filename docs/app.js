(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.body.dataset.root;

  // Phone menu
  const menu = $('.menu'), side = $('.side');
  const setMenu = (open) => { side.classList.toggle('open', open); menu.setAttribute('aria-expanded', open); menu.textContent = open ? 'Close' : 'Menu'; document.body.style.overflow = open ? 'hidden' : ''; };
  menu.addEventListener('click', () => setMenu(!side.classList.contains('open')));
  side.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
  matchMedia('(min-width:900px)').addEventListener('change', () => setMenu(false));

  // Search
  const input = $('#q'), list = $('#hits'), data = window.GLOSSARY || [];
  let hits = [], at = -1;
  const norm = (s) => s.toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const rows = data.map((d) => ({ ...d, a: norm(d.n), b: norm(`${d.s} ${d.k}`), c: norm(d.t) }));
  const find = (q) => {
    const ws = norm(q).split(' ').filter(Boolean);
    if (!ws.length) return [];
    return rows.map((r) => {
      let score = r.a === ws.join(' ') ? 50 : r.a.startsWith(ws.join(' ')) ? 25 : 0;
      for (const w of ws) { const p = ` ${r.a}`.includes(` ${w}`) ? 12 : r.a.includes(w) ? 7 : ` ${r.b}`.includes(` ${w}`) ? 4 : r.c.includes(w) ? 1 : 0; if (!p) return null; score += p; }
      return { r, score };
    }).filter(Boolean).sort((x, y) => y.score - x.score).slice(0, 12).map((x) => x.r);
  };
  const close = () => { list.hidden = true; input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant'); at = -1; };
  const go = (r) => { close(); input.value = ''; input.blur(); location.href = `${root}${r.u}`; };
  const mark = () => { $$('li', list).forEach((li, i) => { li.setAttribute('aria-selected', i === at); if (i === at) { input.setAttribute('aria-activedescendant', li.id); li.scrollIntoView({ block: 'nearest' }); } }); };
  const show = () => {
    hits = find(input.value); at = hits.length ? 0 : -1; list.replaceChildren();
    if (!input.value.trim()) return close();
    hits.forEach((r, i) => { const li = document.createElement('li'), b = document.createElement('b'), s = document.createElement('span'); li.id = `hit-${i}`; li.setAttribute('role', 'option'); b.textContent = r.n; s.textContent = r.s; li.append(b, s); li.addEventListener('pointerdown', (e) => e.preventDefault()); li.addEventListener('click', () => go(r)); list.append(li); });
    if (!hits.length) { const li = document.createElement('li'); li.className = 'none'; li.textContent = 'No match. Try a feeling, such as "floaty", or a shorter word.'; list.append(li); }
    $('#hit-count').textContent = `${hits.length} results`;
    list.hidden = false; input.setAttribute('aria-expanded', 'true'); mark();
  };
  input.addEventListener('input', show); input.addEventListener('focus', () => input.value && show()); input.addEventListener('blur', close);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { if (!hits.length) return; e.preventDefault(); at = (at + (e.key === 'ArrowDown' ? 1 : -1) + hits.length) % hits.length; mark(); }
    else if (e.key === 'Enter' && hits[at]) { e.preventDefault(); go(hits[at]); }
    else if (e.key === 'Escape') { close(); input.blur(); }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === '/' && !/^(INPUT|TEXTAREA)$/.test(e.target.tagName) && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); input.focus(); }
    if (e.key === 'Escape' && side.classList.contains('open')) { setMenu(false); menu.focus(); }
  });

  // Enlarge diagrams
  const dlg = $('dialog.big');
  document.addEventListener('click', (e) => {
    const b = e.target.closest('.zoom'); if (!b) return;
    const copy = b.firstElementChild.cloneNode(true); copy.removeAttribute('loading');
    $('.big-in', dlg).replaceChildren(copy); dlg.showModal(); dlg.scrollTo(0, 0);
  });
  dlg.addEventListener('click', (e) => { if (e.target.closest('.big-in')) dlg.close(); });

  // Copy a spec as plain text
  document.addEventListener('click', async (e) => {
    const b = e.target.closest('.copy'); if (!b) return;
    const sec = b.closest('.entry');
    const txt = `${$('h2', sec).firstChild.textContent.trim()}\n${$$('.spec li', sec).map((li) => `- ${li.textContent}`).join('\n')}`;
    try { await navigator.clipboard.writeText(txt); b.textContent = 'Copied'; } catch { b.textContent = 'Copy blocked by browser'; }
    setTimeout(() => { b.textContent = 'Copy spec'; }, 1800);
  });

  // Mark the entry being read
  const links = new Map($$('.side ul ul a').map((a) => [a.hash.slice(1), a]));
  if (links.size && 'IntersectionObserver' in window) {
    const seen = new Set();
    const io = new IntersectionObserver((es) => {
      es.forEach((x) => (x.isIntersecting ? seen.add(x.target.id) : seen.delete(x.target.id)));
      const id = [...links.keys()].find((k) => seen.has(k));
      if (id) links.forEach((a, k) => { a.classList.toggle('here', k === id); });
    }, { rootMargin: '-15% 0px -70%' });
    $$('.entry').forEach((s) => io.observe(s));
  }
})();
