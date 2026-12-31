// The tour: turns scroll position into a year, a camera, a season and a set of lit
// windows. The 3D code loads on its own; without it the same stops show stills.
import { SHOT_NAMES } from './stills.js';
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)); const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];

export function createTour({ calm, openFile, root }) {
  let D, st, S, keys = [], beats = [], rail, now, raf = 0, last = 0, ex = null, exT = null, exFrom = null, exK = 1, plateK = 0, plateOn = false, lit = new Map(), year = 1963, manual = null, playing = false, marks, thread, wins = new Map(), pins = new Map(), tags = [], covered = false, stillNow = '', curBeat = null;
  const T = { ready: false };
  const claimable = () => D.people.filter((p) => p.pane !== undefined);

  // ---------------------------------------------------------------- where each stop sits on the page
  function measure() {
    const sy = scrollY, vh = innerHeight; keys = []; beats = $$('.beat').map((el) => { const r = el.getBoundingClientRect(); return { light: el.classList.contains('light') ? 1 : 0, end: el.classList.contains('end') ? 1 : 0, wide: el.classList.contains('wide'), el, id: el.id, top: r.top + sy, h: r.height, y: el.dataset.y, shot: el.dataset.shot }; });
    for (const b of beats) { const slow = 'slow' in b.el.dataset; const card = b.el.querySelector('.card'), up = innerWidth / vh < .9; b.card = card; const c = up && card && b.id !== 'top' ? card.getBoundingClientRect().top + sy + vh * .12 : b.top + b.h / 2; b.c = c; const add = (y, shot, o = {}) => keys.push({ y, shot, beat: b, slow, ...o });
      if (b.id === 'top') add(vh / 2, b.shot); else if (b.id === 'windows') { add(b.top + vh / 2, b.shot); add(b.top + b.h - vh / 2, b.shot, { still: 1 }); }
      else { if (b.el.dataset.from) add(b.top + vh * .1, b.el.dataset.from); if (b.el.dataset.via) add(b.top - vh * .1, b.el.dataset.via); add(b.id === 'star' ? c + vh * .1 : c, b.shot); } }
    const solid = $('.solid').getBoundingClientRect(); T.solid = solid.top + sy + 260;
  }
  function locate(y) { let i = 0; while (i < keys.length - 1 && keys[i + 1].y <= y) i++; const a = keys[i], b = keys[i + 1]; if (!b || y <= a.y) return [a, a, 0]; const raw = clamp((y - a.y) / (b.y - a.y)); const t = calm ? (raw < .5 ? 0 : 1) : b.slow ? clamp((raw - .06) / .88) : smooth(.24, .84, raw); return [a, b, t]; }

  // ---------------------------------------------------------------- the language-dependent parts
  T.mount = (d, on) => {
    D = d; rail = $('#rail .track'); now = $('.now b'); T.links = null; marks = $('#marks'); thread = $('#thread'); marks.textContent = ''; wins.clear(); pins.clear(); tags = []; manual = null; playing = false; curBeat = null; year = -1;
    for (const p of claimable()) { const b = document.createElement('button'); b.type = 'button'; b.className = 'win'; b.hidden = true; b.innerHTML = '<span></span>'; b.firstChild.textContent = p.n; b.setAttribute('aria-label', D.ui.open.replace('{name}', p.n)); b.onclick = () => openFile(p.id); marks.append(b); wins.set(p.id, b); }
    for (const [id, p] of Object.entries(D.pins)) { const b = document.createElement('button'); b.type = 'button'; b.className = 'mpin'; b.hidden = true; b.tabIndex = -1; b.setAttribute('aria-label', `${p.n}. ${p.t[0]}`); b.innerHTML = `<span class="plate"><b>${p.n}</b></span>`; b.onclick = () => pick(id); marks.append(b); pins.set(id, b); }
    $$('.tag3d').forEach((t) => { const b = document.createElement('span'); b.className = 'tag'; b.textContent = t.textContent; marks.append(b); tags.push({ b, at: t.dataset.at.split(',').map(Number), beat: t.closest('.beat').id }); });
    const pick = (id) => { const p = D.pins[id]; for (const [k, b] of pins) b.setAttribute('aria-pressed', k === id); $$('.nums button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.pin === id)); const box = $('.pin-info'); $('h3', box).textContent = p.t[0]; $('p', box).textContent = p.t[1]; }; pick('p15'); on($('.nums'), 'click', (e) => { const b = e.target.closest('button'); if (b) pick(b.dataset.pin); });
    const range = $('#yr'); on(range, 'input', () => { manual = +range.value; stop(); setYear(manual, true); wake(); }); on($('.play'), 'click', () => { if (playing) return stop(); playing = true; manual = year >= 2025 ? 1963 : year; playBtn(); wake(); });
    on($('[data-plate]'), 'click', (e) => { const b = e.currentTarget; plateOn = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', plateOn); wake(); });
    on(window, 'resize', () => { measure(); st?.resize(); wake(); }); on(window, 'scroll', wake, { passive: true }); on(window, 'load', measure); on(window, 'pointermove', (e) => { if (st && e.pointerType === 'mouse') { st.mouse.tx = (e.clientX / innerWidth - .5) * 2; st.mouse.ty = (e.clientY / innerHeight - .5) * 2; } }, { passive: true }); on(document, 'visibilitychange', wake);
    document.fonts?.ready.then(() => { measure(); wake(); }); const ro = new ResizeObserver(() => measure()); ro.observe($('main')); st?.setDir(D.dir === 'rtl' ? -1 : 1); measure(); setYear(1963); wake();
  };
  const playBtn = () => { const b = $('.play'); b.setAttribute('aria-pressed', playing); b.setAttribute('aria-label', playing ? b.dataset.pause : b.dataset.play); }; const stop = () => { playing = false; playBtn(); };

  const plural = (n) => { const f = D.ui.lit; const k = D.lang === 'ru' ? (n % 10 === 1 && n % 100 !== 11 ? 0 : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? 1 : 2) : n === 1 ? 0 : 2; return f[k].replace('{n}', n); };
  function setYear(y, loud) {
    y = Math.round(y); if (y === year) return; const fwd = y > year && year > 0; year = y; $('.yr').textContent = y; const r = $('#yr'); r.value = y; r.setAttribute('aria-valuetext', `${y}: ${plural(claimable().filter((p) => p.stay && p.stay[0] <= y && p.stay[1] >= y).length)}`);
    const next = new Map(); for (const p of claimable()) if (p.stay && p.stay[0] <= y && p.stay[1] >= y) next.set(p.id, p); for (const [id, p] of next) if (!lit.has(id) && (fwd || loud) && curBeat === 'windows') pop(p.id); lit = next;
    $('.count').textContent = y > 2008 && !lit.size ? D.ui.after : plural(lit.size); $$('.spans i').forEach((i) => i.classList.toggle('on', lit.has(i.dataset.id))); $('.chips').innerHTML = [...lit.values()].map((p) => `<li><button type="button" data-who="${p.id}"></button></li>`).join(''); $$('.chips button').forEach((b) => { b.textContent = D.people.find((p) => p.id === b.dataset.who).n; });
  }
  const popT = new Map(); function pop(id) { const b = wins.get(id); b.classList.add('pop'); clearTimeout(popT.get(id)); popT.set(id, setTimeout(() => b.classList.remove('pop'), 1700)); }

  // ---------------------------------------------------------------- free look
  const ERA = { 1857: { star: 0, museum: 1, mansion: 1, fenceOld: 1, fenceNow: 0, cobble: 1, modern: 0, cars: 0, solar: 0, eraH: 12 }, 1914: { star: 0, museum: 1, mansion: 1, fenceOld: 1, fenceNow: 0, cobble: 1, modern: 0, cars: 0, solar: 0, eraH: 18 }, 1964: { star: 1, museum: 0, mansion: 0, fenceOld: 0, fenceNow: 0, cobble: 0, modern: 0, cars: 1, solar: 0, eraH: 32 }, 2026: { star: 1, museum: 0, mansion: 0, fenceOld: 0, fenceNow: 1, cobble: 0, modern: 1, cars: 2, solar: 1, eraH: 60 } };
  T.explore = (o) => { if (!st) return; if (!o) { ex = null; st.setFree(false); wake(); return; } const base = S.full({ day: 'today', dusk: 'hero', night: 'open' }[o.light]); const n = { ...base, ...ERA[o.era], snow: o.snow ? 1 : 0, fall: o.snow ? .7 : 0, leaf: o.snow ? 0 : 1, autumn: 0, plate: 0, oldLit: o.light === 'day' ? 0 : .6, home: o.light === 'day' ? 0 : .5, city: o.light === 'day' ? 0 : .4, sway: 0, front: 1, ap: .35, mist: .15, nums: S.signFor(+o.era, o.light) }; st.look(ERA[o.era].star ? [0, 9, 5] : [11, 6, 17]); exFrom = structuredCloneState(st.state); exT = n; exK = calm ? 1 : 0; if (!ex) st.setFree(true); ex = o; wake(); };
  const structuredCloneState = (s) => { const o = {}; for (const k in S.BASE) { const v = s[k]; o[k] = v?.isColor ? v.clone() : Array.isArray(v) ? v.slice() : v; } o.nums = (s.nums || []).slice(); return o; };

  // ---------------------------------------------------------------- every frame
  function wake() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); } }
  function loop(t) {
    raf = 0; const dt = Math.min(.05, (t - last) / 1000 || .016); last = t; const y = scrollY + innerHeight / 2; covered = !ex && scrollY > T.solid; root.classList.toggle('solid-on', !ex && scrollY + innerHeight * .5 > T.solid);
    if (!keys.length) return; const [a, b, k] = locate(y); const beat = beats.findLast((q) => q.top <= y) || beats[0];
    if (beat.id !== curBeat) { curBeat = beat.id; plateOn = false; $('[data-plate]')?.setAttribute('aria-pressed', 'false'); if (beat.id !== 'windows') { stop(); manual = null; } }
    // the plate on the rail counts through the years
    const ya = a.beat.y === '15' ? null : +a.beat.y, yb = b.beat.y === '15' ? null : +b.beat.y; let yr = ya === null ? (k > .5 ? yb : 15) : Math.round(ya + (yb - ya) * k);
    if (beat.id === 'windows') { const f = clamp((scrollY - beat.top) / (beat.h - innerHeight)); if (playing) { manual += dt * 5.5; if (manual >= 2026) { manual = 2026; stop(); } } else if (manual !== null && Math.abs(scrollY - (T.manY ?? scrollY)) > 60) manual = null; if (manual === null || T.manY === undefined) T.manY = scrollY; setYear(manual ?? 1963 + smooth(.04, .96, f) * 63); yr = year; } else T.manY = undefined;
    if (now.textContent !== String(yr)) now.textContent = yr; railAt(y);
    tones(a, b, k);
    if (!st) { const want = k < .5 ? a.shot : b.shot; if (want !== stillNow && T.fail) { stillNow = want; $('#still').style.backgroundImage = `url(${D.root}assets/stills/${SHOT_NAMES.includes(want) ? want : 'hero'}.webp)`; } return; }
    if (covered || document.hidden) return; // nothing to see: let the GPU rest
    let s; if (ex) { exK = Math.min(1, exK + dt / 1.8); const q = smooth(0, 1, exK); s = S.blend(exFrom, exT, q); } else { const A = S.cache(a.shot, a.beat.end), B = S.cache(b.shot, b.beat.end); s = a === b ? S.blend(A, A, 0) : S.blend(A, B, k); opening(s, dt); if (calm) { s.fall = 0; s.sway = 0; } }
    plateK += ((plateOn ? 1 : 0) - plateK) * Math.min(1, dt * 5); if (!ex && plateK > .002) { s.plate = Math.max(s.plate, plateK); s.old = Math.max(s.old, .75 * plateK); }
    if (!ex && beat.id === 'windows') s.home = Math.max(s.home, smooth(2008, 2016, year) * .42); claims(beat, a, b, k); st.apply(s); st.frame(dt, calm && !ex); st.pace(dt); if (!ex) follow(beat, a, b, k); raf = requestAnimationFrame(loop);
  }
  // The opening: the camera drifts in, lamps come on floor by floor, the sign stutters awake.
  let introT = 9, hum = 0; function opening(s, dt) {
    if (introT < 5) { introT += dt; const e = 1 - Math.pow(1 - clamp(introT / 4.2), 3); s.home *= smooth(.5, 3.4, introT); const f = 1 + (1 - e) * .34; s.pos = [s.tgt[0] + (s.pos[0] - s.tgt[0]) * f, s.pos[1] + (1 - e) * 3.5, s.tgt[2] + (s.pos[2] - s.tgt[2]) * f]; for (const n of s.nums) if (n.glow) n.glow *= introT < 1.5 ? 0 : introT < 2.6 ? (Math.sin(introT * 61) * Math.sin(introT * 23) > .15 ? .8 : .05) : 1; }
    else if (!calm) { hum += dt; const c = hum % 9; if (c < .32) for (const n of s.nums) if (n.glow) n.glow *= Math.sin(c * 90) > 0 ? .35 : 1; }
  }
  // Veils behind the words take their colour from the air of the scene.
  const NIGHT = [9, 14, 28], air = (n) => { if (!S) return [226, 228, 226]; const c = S.cache(n).skyHor, g = (v) => Math.round(255 * Math.pow(clamp(v), 1 / 2.2)); return [g(c.r), g(c.g), g(c.b)].map((v) => Math.round(v * .55 + 244 * .45)); };
  // Two fixed layers take turns, so that scrolling only ever changes their opacity.
  let airOf = [null, null], airs, dom = null; function tones(a, b, k) {
    airs ||= $$('.air'); const put = (key) => { const i = keys.indexOf(key) % 2, id = key.shot + key.beat.id; if (airOf[i] !== id) { airOf[i] = id; airs[i].style.setProperty('--air', (key.beat.light ? air(key.shot) : NIGHT).join()); airs[i].classList.toggle('end', !!key.beat.end); airs[i].classList.toggle('wide', !!key.beat.wide); } return i; };
    const ia = put(a); if (a !== b) { const ib = put(b); airs[ib].style.opacity = k.toFixed(3); airs[ia].style.opacity = (1 - k).toFixed(3); } else { airs[ia].style.opacity = 1; airs[1 - ia].style.opacity = 0; }
    const m = k > .5 ? b : a; if (dom !== m.shot + m.beat.id + !!S) { dom = m.shot + m.beat.id + !!S; root.style.setProperty('--air', (m.beat.light ? air(m.shot) : NIGHT).join()); root.classList.toggle('day', !!m.beat.light); root.classList.toggle('endside', !!m.beat.end); }
  }
  const claimMap = new Map(); let claimKey = '';
  function claims(beat, a, b, k) {
    claimMap.clear(); const id = k > .5 ? b.beat.id : a.beat.id; const by = (i) => D.people.find((p) => p.id === i); const pair = (k > .5 ? b : a).beat.el.dataset.pair;
    if (ex) { if (ERA[ex.era].star && ex.light !== 'day') for (const p of claimable()) if (p.stay && p.stay[0] <= +ex.era && p.stay[1] >= Math.min(+ex.era, 2008)) claimMap.set(p.pane, 1); }
    else if (id === 'windows') for (const p of lit.values()) claimMap.set(p.pane, 1); else if (pair) for (const i of pair.split(',')) claimMap.set(by(i).pane, 1);
    else if (id === 'last') { const y = scrollY + innerHeight / 2, q = (y - beat.c) / innerHeight; ['solomentsev', 'romanov', 'aitmatov'].forEach((i, n) => claimMap.set(by(i).pane, beat.id === 'last' ? 1 - smooth(-.04 + n * .16, .04 + n * .16, q) : 1)); }
    const key = [...claimMap].map(([p, v]) => p + ':' + v.toFixed(2)).join(); if (key !== claimKey) { claimKey = key; st.setClaims(claimMap); }
  }
  // HTML that is pinned to points in the scene
  const edge = (e, x) => { const h = (e.offsetWidth || 120) / 2 + 8, d = Math.round(Math.max(h - x, Math.min(0, innerWidth - h - x))); if (e._d !== d) { e._d = d; e.style.translate = `calc(-50% + ${d}px) 0`; } };
  function follow(beat, a, b, k) {
    const here = k < .5 ? a.beat.id : b.beat.id, settled = Math.abs(k - .5) > .32; const pair = beat.el.dataset.pair && settled && here === beat.id ? beat.el.dataset.pair.split(',') : null; const ends = [];
    for (const p of claimable()) { const w = wins.get(p.id); const show = !!(settled && ((here === 'windows' && lit.has(p.id)) || pair?.includes(p.id))); if (show) { const m = st.panes[p.pane], q = st.project(m.pos); w.style.transform = `translate(${q.x.toFixed(1)}px,${q.y.toFixed(1)}px)`; if (pair) ends[pair.indexOf(p.id)] = q; w.classList.toggle('name', !!pair); edge(w.firstChild, q.x); } if (w.hidden === show) w.hidden = !show; }
    for (const [id, w] of pins) { const q = here === 'around' && settled ? st.project(D.pins[id].at) : null; const show = !!q && q.y > (innerWidth / innerHeight < .9 ? 160 : 96) && q.x > 20 && q.x < innerWidth - 20 && q.y < (innerWidth / innerHeight < .9 ? $('#around .card').getBoundingClientRect().top - 8 : innerHeight - 70); if (show) { w.style.transform = `translate(${q.x.toFixed(1)}px,${q.y.toFixed(1)}px)`; } if (w.hidden === show) w.hidden = !show; }
    for (const t of tags) { const q = here === t.beat && settled ? st.project(t.at) : null; const show = !!q && q.y > 118; if (show) { t.b.style.transform = `translate(${q.x.toFixed(1)}px,${q.y.toFixed(1)}px)`; } t.b.classList.toggle('on', show); }
    const on = ends.length > 1 && ends.every(Boolean); thread.classList.toggle('on', on); if (on) { let d = ''; for (let i = 1; i < ends.length; i++) { const p = ends[i - 1], q = ends[i]; d += `M${p.x.toFixed(1)} ${p.y.toFixed(1)}Q${((p.x + q.x) / 2).toFixed(1)} ${(Math.max(p.y, q.y) + Math.hypot(p.x - q.x, p.y - q.y) * .22).toFixed(1)} ${q.x.toFixed(1)} ${q.y.toFixed(1)}`; } for (const x of thread.children) x.setAttribute('d', d); }
  }
  function railAt(y) { const L = D.rail; const stops = L.map(([id]) => { const b = beats.find((q) => q.id === id); return id === 'windows' ? b.top + innerHeight / 2 : b.c; }); const first = innerHeight / 2; let t = 0; if (y < stops[0]) t = 0; else { let i = 0; while (i < stops.length - 1 && stops[i + 1] <= y) i++; t = i >= stops.length - 1 ? 1 : (i + clamp((y - stops[i]) / (stops[i + 1] - stops[i]))) / (stops.length - 1); } void first; rail.style.setProperty('--t', t.toFixed(4)); (T.links ||= $$('#rail a')).forEach((a, i) => { a.classList.toggle('done', y >= stops[i] - 4); a.classList.toggle('near', Math.abs(i / (stops.length - 1) - t) < .058); }); }

  // ---------------------------------------------------------------- bring in the 3D
  (async () => {
    const q = new URLSearchParams(location.search); try { if (q.has('flat')) throw new Error('flat view asked for'); const g = document.createElement('canvas').getContext('webgl2'); if (!g) throw new Error('no WebGL 2'); g.getExtension('WEBGL_lose_context')?.loseContext();
      const [{ createStage }, shots] = await Promise.all([import('./gl/stage.js'), import('./gl/shots.js')]); while (!D) await new Promise((r) => setTimeout(r, 10));
      const c = new Map(); S = { ...shots, cache: (n, end = 0) => { const q = n + end; if (!c.has(q)) { const f = shots.full(n); if (end) f.sx = -f.sx; c.set(q, f); } return c.get(q); } }; const s = await createStage($('#gl'), D.root, { orbitEl: $('#scene'), low: q.has('low') || undefined }); s.setDir(D.dir === 'rtl' ? -1 : 1);
      s.apply({ ...S.full('hero') }); await s.warm(); measure(); const [a, b, k] = locate(scrollY + innerHeight / 2); const first = S.blend(S.cache(a.shot, a.beat.end), S.cache(b.shot, b.beat.end), k); introT = scrollY < 40 && !calm && !location.hash ? 0 : 9; if (introT < 1) opening(first, 0); s.apply(first); s.frame(.016, true); s.frame(.016, true); st = s; airOf = [null, null]; T.ready = true; T.stage = s; root.classList.add('live'); wake(); $('#gl').addEventListener('webglcontextlost', (e) => { e.preventDefault(); st = null; T.ready = false; T.fail = true; root.classList.remove('live'); root.classList.add('flat'); wake(); });
    } catch (e) { console.info('Still pictures instead of 3D:', e.message); T.fail = true; root.classList.add('flat'); wake(); }
  })();
  return T;
}
