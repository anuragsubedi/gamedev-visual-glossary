(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];

  // Phone menu
  const menu = $('.menu'), side = $('.side');
  const setMenu = (open) => { side.classList.toggle('open', open); menu.setAttribute('aria-expanded', open); menu.textContent = open ? 'Close' : 'Menu'; document.body.style.overflow = open ? 'hidden' : ''; };
  menu.addEventListener('click', () => setMenu(!side.classList.contains('open')));
  side.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
  matchMedia('(min-width:900px)').addEventListener('change', () => setMenu(false));

  // Search: the Master Index page is the data, fetched the first time the box is used
  const input = $('#q'), list = $('#hits');
  let rows, hits = [], at = -1;
  const norm = (s) => s.toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const load = () => (rows ??= (async () => {
    const url = document.body.dataset.index, page = new DOMParser().parseFromString(await (await fetch(url)).text(), 'text/html');
    const mood = new Map(), out = [];
    let topic = '';
    for (const el of page.querySelectorAll('article h2, article h3, article li')) {
      if (/^H/.test(el.tagName)) { topic = el.textContent; continue; }
      const links = [...el.querySelectorAll('a[href*="#"]')], b = el.querySelector('strong');
      if (b) for (const a of links) mood.set(a.getAttribute('href'), `${mood.get(a.getAttribute('href')) ?? ''} ${b.textContent}`); // "floaty" finds the fix
      else if (links.length === 1) { const n = links[0].textContent; out.push({ n, s: el.textContent.slice(n.length + 2), t: topic, h: links[0].getAttribute('href') }); }
    }
    return out.map((d) => ({ ...d, u: new URL(d.h, new URL(url, location.href)).href, a: norm(d.n), b: norm(`${d.s} ${mood.get(d.h) ?? ''}`), c: norm(d.t) }));
  })().catch((e) => { rows = undefined; throw e; }));
  const find = (rows, q) => {
    const ws = norm(q).split(' ').filter(Boolean);
    if (!ws.length) return [];
    return rows.map((r) => {
      let score = r.a === ws.join(' ') ? 50 : r.a.startsWith(ws.join(' ')) ? 25 : 0;
      for (const w of ws) { const p = ` ${r.a}`.includes(` ${w}`) ? 12 : r.a.includes(w) ? 7 : ` ${r.b}`.includes(` ${w}`) ? 4 : r.c.includes(w) ? 1 : 0; if (!p) return null; score += p; }
      return { r, score };
    }).filter(Boolean).sort((x, y) => y.score - x.score).slice(0, 12).map((x) => x.r);
  };
  const close = () => { list.hidden = true; input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant'); at = -1; };
  const go = (r) => { close(); input.value = ''; input.blur(); location.href = r.u; };
  const mark = () => { $$('li', list).forEach((li, i) => { li.setAttribute('aria-selected', i === at); if (i === at) { input.setAttribute('aria-activedescendant', li.id); li.scrollIntoView({ block: 'nearest' }); } }); };
  const note = (text) => { const li = document.createElement('li'); li.className = 'none'; li.textContent = text; list.replaceChildren(li); list.hidden = false; };
  const show = async () => {
    let data;
    try { data = await load(); } catch { hits = []; return note('Search could not load. Check your connection, or open the Master Index.'); }
    if (document.activeElement !== input) return;
    hits = find(data, input.value); at = hits.length ? 0 : -1; list.replaceChildren();
    if (!input.value.trim()) return close();
    hits.forEach((r, i) => { const li = document.createElement('li'), b = document.createElement('b'), s = document.createElement('span'); li.id = `hit-${i}`; li.setAttribute('role', 'option'); b.textContent = r.n; s.textContent = r.s; li.append(b, s); li.addEventListener('pointerdown', (e) => e.preventDefault()); li.addEventListener('click', () => go(r)); list.append(li); });
    if (!hits.length) note('No match. Try a feeling, such as "floaty", or a shorter word.');
    $('#hit-count').textContent = `${hits.length} results`;
    list.hidden = false; input.setAttribute('aria-expanded', 'true'); mark();
  };
  input.addEventListener('input', show); input.addEventListener('focus', () => { load().catch(() => {}); if (input.value) show(); }); input.addEventListener('blur', close);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { if (!hits.length) return; e.preventDefault(); at = (at + (e.key === 'ArrowDown' ? 1 : -1) + hits.length) % hits.length; mark(); }
    else if (e.key === 'Enter' && hits[at]) { e.preventDefault(); go(hits[at]); }
    else if (e.key === 'Escape') { close(); input.blur(); }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === '/' && !/^(INPUT|TEXTAREA)$/.test(e.target.tagName) && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); input.focus(); }
    if (e.key === 'Escape' && side.classList.contains('open')) { setMenu(false); menu.focus(); }
  });

  // Below the current topic, list its groups and entries in the menu
  const here = $('.side a[aria-current]'), heads = $$('article h2[id], article h3[id]').filter((h) => !['contents', 'references'].includes(h.id));
  if (here && /\/topics\//.test(location.pathname)) {
    const ul = document.createElement('ul');
    for (const h of heads) { const li = document.createElement('li'), a = document.createElement('a'); a.href = `#${h.id}`; a.textContent = h.textContent; if (h.tagName === 'H2') a.className = 'group'; li.append(a); ul.append(li); }
    here.after(ul);
    here.parentElement.scrollIntoView({ block: 'nearest' }); scrollTo(scrollX, scrollY);
    const links = new Map($$('a', ul).map((a) => [a.hash.slice(1), a]));
    const spot = () => { let id; for (const h of heads) { if (h.getBoundingClientRect().top > innerHeight * 0.3) break; id = h.id; } links.forEach((a, k) => a.classList.toggle('here', k === id)); };
    let due = false;
    addEventListener('scroll', () => { if (!due) { due = true; requestAnimationFrame(() => { due = false; spot(); }); } }, { passive: true }); spot();
  }

  // Agent Specs get their own panel; [n] links to the numbered reference and unfolds the list
  $$('details').forEach((d) => { if ($('summary', d).textContent === 'Agent Spec') d.classList.add('spec'); });
  const refs = $('#references') && $$('#references ~ details ol > li');
  if (refs) {
    refs.forEach((li, i) => { li.id = `ref-${i + 1}`; });
    const walk = document.createTreeWalker($('article'), NodeFilter.SHOW_TEXT), found = [];
    while (walk.nextNode()) if (/\[\d+\]/.test(walk.currentNode.data) && !walk.currentNode.parentElement.closest('code,a,#references ~ details')) found.push(walk.currentNode);
    for (const t of found) t.replaceWith(...t.data.split(/(\[\d+\])/).map((x) => { const n = x.match(/^\[(\d+)\]$/)?.[1]; if (!n || !refs[n - 1]) return x; const a = document.createElement('a'); a.className = 'cite'; a.href = `#ref-${n}`; a.setAttribute('aria-label', `Reference ${n}`); a.textContent = x; return a; }));
    const unfold = () => { const el = location.hash.startsWith('#ref-') && $(location.hash); if (el) { el.closest('details').open = true; el.scrollIntoView({ block: 'center' }); } };
    addEventListener('hashchange', unfold); unfold();
  }
})();
