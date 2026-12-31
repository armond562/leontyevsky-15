// Page behaviour. The text is already in the HTML; this file adds the tour, the
// files on residents, the map, free look and language switching without a reload.
import { createTour } from './tour.js';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement; const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
let D, tour, ac; // page data, the running tour, listeners of the current language
const el = (h) => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstElementChild; };
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const who = (id) => D.people.find((p) => p.id === id);
const prefix = () => (D.lang === 'en' ? '' : D.lang + '/');

let toastT; function toast(s) { const t = $('#toast'); t.textContent = s; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2200); }
async function share(url, title, text) {
  if (navigator.share && matchMedia('(pointer:coarse)').matches) { try { await navigator.share({ url, title, text }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(url); toast(D.ui.copied); } catch { toast(url); }
}

// ------------------------------------------------------------------ a resident's file
const face = (p) => (p.img ? `<img src="${D.root}assets/people/${p.id}.webp" alt="" width="480" height="600">` : `<span class="mono" aria-hidden="true">${esc(p.i)}</span>`);
const order = () => [...D.people.filter((p) => p.g !== 'early'), ...D.people.filter((p) => p.g === 'early')];
function openFile(id, push = true) {
  const p = who(id); if (!p) return; const d = $('#file'), L = order(), i = L.indexOf(p), pct = (y) => ((y - 1963) / 63 * 100).toFixed(1) + '%';
  const near = p.stay ? D.people.filter((q) => q !== p && q.stay && Math.min(q.stay[1], p.stay[1]) - Math.max(q.stay[0], p.stay[0]) >= (p.stay[0] === p.stay[1] || q.stay[0] === q.stay[1] ? 0 : 1)) : D.people.filter((q) => q !== p && q.g === 'early' && p.g === 'early');
  $('.file-in', d).innerHTML = `<div class="fh">${face(p)}<h2 id="fname">${esc(p.n)}</h2></div><div class="fb"><p class="role">${esc(p.r)}</p>
    <dl class="meta"><div><dt>${esc(p.id === 'sytin' ? D.ui.worked : D.ui.stay)}</dt><dd>${esc(p.when)}</dd></div>${p.life ? `<div><dt>${{ en: 'Life', ru: 'Годы жизни', he: 'שנות חיים' }[D.lang]}</dt><dd>${esc(p.life)}</dd></div>` : ''}</dl>
    ${p.stay ? `<div class="life" aria-hidden="true" style="--a:${pct(p.stay[0])};--b:${pct(p.stay[1])}"><i></i><span>1963</span><span>2026</span></div>` : ''}
    <p>${esc(p.t)}</p>
    ${p.see ? `<p><a class="btn" href="#${p.see}">${esc(D.ui.see)}</a></p>` : ''}
    <div class="evbox"><span class="ev ev-${p.ev}">${esc(D.ev[p.ev][0])}${p.plaque ? ', ' + p.plaque : ''}</span><p>${esc(D.ev[p.ev][1])}</p></div>
    ${near.length ? `<div><h3>${esc(p.stay ? D.ui.then : D.groups.early)}</h3><div class="near">${near.map((q) => `<button type="button" data-who="${q.id}">${esc(q.n)}</button>`).join('')}</div></div>` : ''}
    ${p.src.length ? `<div><h3>${esc(D.ui.src)}</h3><ul class="src">${p.src.map((k) => `<li><a href="${encodeURI(D.src[k][1])}" target="_blank" rel="noopener">${esc(D.src[k][0])}</a></li>`).join('')}</ul></div>` : ''}
    ${p.ev === 'told' ? '' : `<p class="note">${p.img ? `${esc(D.ui.photoBy)}: <a href="${p.img.page}" target="_blank" rel="noopener">${esc(p.img.author)}</a>, ${esc(p.img.lic)}` : esc(D.ui.noPhoto)}</p>`}
    <div class="fnav"><button type="button" class="btn lamp" data-share-who="${p.id}">${esc(D.ui.share)}</button><button type="button" class="btn" data-who="${L[(i + L.length - 1) % L.length].id}">${esc(D.ui.prev)}</button><button type="button" class="btn" data-who="${L[(i + 1) % L.length].id}">${esc(D.ui.next)}</button></div></div>`;
  d.setAttribute('aria-labelledby', 'fname'); d.dataset.id = id; if (!d.open) d.showModal(); d.scrollTop = 0; if (push) history.replaceState(null, '', '#who-' + id);
}

// ------------------------------------------------------------------ one language of the page
function mount() {
  D = JSON.parse($('#data').textContent); ac?.abort(); ac = new AbortController(); const on = (t, e, f, o = {}) => t.addEventListener(e, f, { ...o, signal: ac.signal }); root.lang = D.lang; root.dir = D.dir;
  on($('#ui'), 'click', (e) => {
    const b = e.target.closest('[data-who],[data-share],[data-share-who],[data-explore],[data-lang],a[href^="#"]'); if (!b) return;
    if (b.dataset.who) openFile(b.dataset.who);
    else if (b.dataset.shareWho) { const p = who(b.dataset.shareWho); share(`${D.site}${prefix()}p/${p.id}/`, p.n, p.r); }
    else if ('share' in b.dataset) share(D.site + prefix(), document.title, D.ui.shareText);
    else if ('explore' in b.dataset) explore(true);
    else if (b.dataset.lang) { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); if (b.dataset.lang !== D.lang) swap(b.href); }
    else { const t = $(b.getAttribute('href')); if (t) { e.preventDefault(); $('#file').open && $('#file').close(); goTo(t); } }
  });
  const d = $('#file'); on(d, 'click', (e) => { if (e.target === d || e.target.closest('.close')) d.close(); }); on(d, 'close', () => { if (location.hash.startsWith('#who-')) history.replaceState(null, '', location.pathname + location.search); });
  // headings rise word by word; the register's windows light as they come into view
  $$('h1,.beat h2').forEach((h) => { h.innerHTML = h.textContent.trim().split(/ /).map((w, i) => `<span class="w"><span style="--w:${i}">${esc(w)}</span></span>`).join(' '); });
  const lamp = new IntersectionObserver((es) => es.forEach((x) => { if (x.isIntersecting) { lamp.unobserve(x.target); setTimeout(() => x.target.classList.add('lit'), calm ? 0 : 150 + Math.random() * 900); } }), { rootMargin: '0px 0px -12% 0px' }); $$('.cards li').forEach((l) => lamp.observe(l)); ac.signal.addEventListener('abort', () => lamp.disconnect());
  // the tear-off calendar
  { const cal = $('.b-summer'), L = $$('.leaf', cal), T = $$('.tale', cal), K = $$('[data-day]', cal); let at = 0; const show = (i, quiet) => { i = Math.max(0, Math.min(L.length - 1, i)); at = i; L.forEach((l, k) => { l.classList.toggle('torn', k < i); l.style.transitionDelay = !quiet && k < i && k > i - 4 ? (k - i + 3) * 70 + 'ms' : ''; l.classList.toggle('cur', k === i); }); T.forEach((x, k) => { x.classList.toggle('cur', k === i); x.inert = k !== i; }); K.forEach((b, k) => { b.setAttribute('aria-pressed', k === i); b.classList.toggle('past', k < i); }); $('[data-tear]', cal).disabled = i === L.length - 1; $('[data-untear]', cal).disabled = i === 0; }; show(0, true);
    on(cal, 'click', (e) => { const b = e.target.closest('button'); if (!b) return; if (b.matches('[data-tear],.tear')) show(at + 1); else if (b.matches('[data-untear]')) show(at - 1); else if (b.dataset.day) show(+b.dataset.day); }); on(cal, 'keydown', (e) => { const d = D.dir === 'rtl' ? -1 : 1; if (e.key === 'ArrowRight') show(at + d); else if (e.key === 'ArrowLeft') show(at - d); }); let x0 = null; on($('.pad', cal), 'pointerdown', (e) => { x0 = [e.clientX, e.clientY]; }); on($('.pad', cal), 'pointerup', (e) => { if (x0 && Math.abs(e.clientX - x0[0]) > 40) show(at + 1); x0 = null; }); }
  on($('[data-stir]'), 'click', (e) => { const b = e.currentTarget, v = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', v); tour?.stage?.stir(v); });
  // register filter
  on($('.filters'), 'click', (e) => { const b = e.target.closest('button'); if (!b) return; const f = () => { $$('.filters button').forEach((x) => x.setAttribute('aria-pressed', x === b)); $$('.cards li').forEach((l) => { l.hidden = b.dataset.g !== 'all' && l.dataset.g !== b.dataset.g; }); }; document.startViewTransition && !calm ? document.startViewTransition(f) : f(); });
  // text arrives as its stop comes into view
  const io = new IntersectionObserver((es) => es.forEach((x) => { if (x.isIntersecting) x.target.classList.add('on'); }), { rootMargin: '0px 0px -28% 0px', threshold: 0.02 }); $$('.beat .card').forEach((c) => { const o = new IntersectionObserver((es) => { if (es[0].isIntersecting) { c.closest('.beat').classList.add('on'); o.disconnect(); } }, { rootMargin: '0px 0px -18% 0px' }); o.observe(c); }); void io;
  const x = $('#explore'); on($('.close', x), 'click', () => explore(false)); on(x, 'change', () => tour.explore(readEx()));
  tour?.mount(D, on); ac.signal.addEventListener('abort', () => io.disconnect());
}
const readEx = () => ({ era: $('#explore [name=era]:checked').value, light: $('#explore [name=light]:checked').value, snow: $('#explore [name=snow]').checked });
let exFrom; function explore(on) { if (!tour?.ready) return; const x = $('#explore'); root.classList.toggle('exploring', on); x.hidden = !on; $('main').inert = on; if (on) { exFrom = document.activeElement; document.body.style.overflow = 'hidden'; tour.explore(readEx()); $('.close', x).focus({ preventScroll: true }); } else { document.body.style.overflow = ''; tour.explore(null); exFrom?.focus?.({ preventScroll: true }); } }
addEventListener('keydown', (e) => { if (e.key === 'Escape' && root.classList.contains('exploring')) explore(false); });
function goTo(t) { const r = t.getBoundingClientRect(); const y = scrollY + r.top + (t.classList.contains('beat') && t.id !== 'top' && t.id !== 'windows' ? (r.height - innerHeight) / 2 : 0); scrollTo({ top: y, behavior: calm || Math.abs(y - scrollY) > innerHeight * 9 ? 'auto' : 'smooth' }); if (!t.hasAttribute('tabindex')) t.tabIndex = -1; t.focus({ preventScroll: true }); }

// ------------------------------------------------------------------ language switch: same place, same scene, other words
const cache = new Map(); const load = (u) => { if (!cache.has(u)) cache.set(u, fetch(u).then((r) => { if (!r.ok) throw new Error(r.status); return r.text(); })); return cache.get(u); };
async function swap(url, push = true) {
  let html; try { html = await load(url); } catch { location.href = url; return; }
  const doc = new DOMParser().parseFromString(html, 'text/html'); const mid = scrollY + innerHeight / 2; const secs = $$('.beat,.wrap'); const cur = secs.find((s) => { const r = s.getBoundingClientRect(); return r.top + scrollY <= mid && r.bottom + scrollY > mid; }) || secs[0]; const r = cur.getBoundingClientRect(), k = (innerHeight / 2 - r.top) / r.height, id = cur.id, idx = secs.indexOf(cur); const open = $('#file').open && $('#file').dataset.id;
  const f = () => {
    if (push) history.pushState({ l: 1 }, '', url); document.title = doc.title; for (const s of ['link[rel=canonical]', 'meta[name=description]']) $(s)?.replaceWith($(s, doc)); $('#ui').replaceWith(document.adoptNode($('#ui', doc))); mount();
    $$('.beat').forEach((b) => b.classList.add('on')); const t = (id && document.getElementById(id)) || $$('.beat,.wrap')[idx]; const q = t.getBoundingClientRect(); scrollTo(0, scrollY + q.top + q.height * k - innerHeight / 2); if (open) openFile(open);
    $(`.langs [aria-current]`)?.focus({ preventScroll: true });
  };
  document.startViewTransition && !calm ? document.startViewTransition(f) : f();
}
addEventListener('popstate', () => { const p = location.pathname; if (!p.endsWith(D.lang === 'en' ? '/' : `/${D.lang}/`) || (D.lang === 'en' && /\/(ru|he)\/$/.test(p))) swap(location.href, false); });
document.addEventListener('pointerover', (e) => { const a = e.target.closest?.('.langs a'); if (a && !a.hasAttribute('aria-current')) load(a.href).catch(() => {}); });

tour = createTour({ calm, openFile, root }); mount();
const hash = () => { const m = location.hash.match(/^#who-(\w+)$/); if (m) openFile(m[1], false); }; hash(); addEventListener('hashchange', hash);
if (location.hash && !location.hash.startsWith('#who-')) { const t = document.getElementById(location.hash.slice(1)); if (t) requestAnimationFrame(() => goTo(t)); }
