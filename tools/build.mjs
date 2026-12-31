// Builds the static site: three prerendered languages, one share page per person,
// and the script bundle. Run: npm run build
import { build } from 'esbuild'; import { mkdirSync, writeFileSync, readFileSync, rmSync, existsSync } from 'node:fs'; import { createHash } from 'node:crypto'; import { fileURLToPath } from 'node:url'; import { dirname, join } from 'node:path';
import { SITE, LANGS, SOURCES, PEOPLE, GROUPS, YEARS, VISITORS, BEATS, RAIL, PINS } from '../content/data.mjs';
import en from '../content/en.mjs'; import ru from '../content/ru.mjs'; import he from '../content/he.mjs';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'); const typo = (o) => typeof o === 'string' ? o.replace(/ —/g, '\u00a0—').replace(/(\d)–(?=\d)/g, '$1\u2060–\u2060').replace(/((?:^|[ (])[A-ZА-ЯЁ]\.) (?=[A-ZА-ЯЁ])/gu, '$1\u00a0').replace(/\bNo\. (?=\d)/g, 'No.\u00a0') : Array.isArray(o) ? o.map(typo) : o && typeof o === 'object' ? Object.fromEntries(Object.entries(o).map(([k, v]) => [k, k === 'meta' ? v : typo(v)])) : o; // no lines that start with a dash or split a range
const T = { en: typo(en), ru: typo(ru), he: typo(he) }; const at = (...p) => join(ROOT, ...p);
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const put = (p, s) => { mkdirSync(dirname(at(p)), { recursive: true }); writeFileSync(at(p), s); };
const ABS = new URL(SITE).pathname; // for links that must survive a language switch
const REPO = 'https://github.com/armond562/leontyevsky-15';

rmSync(at('dist'), { recursive: true, force: true });
await build({ entryPoints: [at('js/app.js')], bundle: true, splitting: true, format: 'esm', minify: true, target: ['es2021'], outdir: at('dist'), chunkNames: 'c-[hash]', logLevel: 'warning', legalComments: 'none' });
const css = readFileSync(at('css/fonts.css'), 'utf8') + readFileSync(at('css/site.css'), 'utf8'); writeFileSync(at('dist/site.css'), css);
const V = createHash('sha256').update(readFileSync(at('dist/app.js'))).update(css).digest('hex').slice(0, 8);

const about = (t) => ({ en: 'c. ', ru: 'ок. ', he: 'בערך ' })[t.code];
const life = (p, t) => !p.life ? '' : `${p.life[0]}–${p.life[1]}`.replace(/^c\. (\d+)/, (_, y) => ({ en: `c. ${y}`, ru: `ок. ${y}`, he: `בערך ${y}` })[t.code]);
const stay = (p, t) => p.stay ? `${p.approx ? about(t) : ''}${p.stay[0]}–${p.stay[1]}` : p.old ? t.people[p.id][2] : t.ui.unknownStay;
const initials = (n) => n.split(' ').map((w) => w[0]).join('');
const face = (p, t, root, size) => p.img ? `<img src="${root}assets/people/${p.id}.webp" alt="" width="480" height="600" loading="lazy" decoding="async">` : `<span class="mono" aria-hidden="true">${esc(initials(t.people[p.id][0]))}</span>`;
const plate = (a, b, cls = '') => `<span class="plate ${cls}"><small>${esc(a)}</small><b>${esc(b)}</b></span>`;
const icon = (n) => ({ share: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V4m0 0L8 8m4-4 4 4M5 13v6h14v-6"/></svg>', cube: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12c0 2.2 4 4 9 4s9-1.800 9-4-4-4-9-4-9 1.800-9 4Zm6 6.500L12 16l-3-2.500"/><path d="M12 8V4"/></svg>', x: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>', play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="pl" d="M8 5v14l11-7Z"/><path class="pa" d="M8 5v14M16 5v14"/></svg>', down: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v15m0 0-6-6m6 6 6-6"/></svg>' })[n];

function whoButtons(ids, t, root) { return `<ul class="who">${ids.map((id) => { const p = PEOPLE.find((x) => x.id === id), n = t.people[id]; return `<li><button type="button" data-who="${id}">${face(p, t, root)}<span><b>${esc(n[0])}</b><i>${esc(n[1])}</i></span></button></li>`; }).join('')}</ul>`; }

function beat(b, t, root) {
  const c = t.beats[b.id]; const attrs = `id="${b.id}" class="beat b-${b.id}" data-shot="${b.shot}" data-y="${b.y}"${b.from ? ` data-from="${b.from}"` : ''}${b.via ? ` data-via="${b.via}"` : ''}${b.slow ? ' data-slow' : ''}${b.pair ? ` data-pair="${b.pair.join()}"` : ''}`;
  if (!c.h) return `<div ${attrs} aria-hidden="true"></div>`;
  const P = c.p.map((x) => `<p>${esc(x)}</p>`).join(''); const labels = b.labels ? b.labels.map(([k, p]) => `<span class="tag3d" data-at="${p.join()}" aria-hidden="true">${esc(c.labels[k])}</span>`).join('') : '';
  if (b.id === 'top') return `<section ${attrs}><div class="card hero-card"><p class="kick">${esc(c.k)}</p><h1>${esc(c.h)}</h1><p class="lead">${esc(c.p[0])}</p><div class="cta"><button type="button" class="btn lamp" data-explore>${icon('cube')}${esc(t.ui.exploreLong)}</button><a class="btn" href="#register">${esc(t.ui.who)}</a></div><p class="hint"><span>${icon('down')}</span>${esc(t.ui.scroll)}</p></div></section>`;
  let x = '';
  if (b.id === 'lane') x = `<ol class="plates">${c.plates.map(([y, n], i) => `<li style="--i:${i}"><time>${esc(y)}</time><span class="plate lane-plate"><b>${esc(n)}</b></span></li>`).join('')}</ol>`;
  if (b.id === 'leskov') return `<section ${attrs}><figure class="card"><h2>${esc(c.h)}</h2><blockquote>${c.quote.map((q) => `<p>${esc(q)}</p>`).join('')}</blockquote><figcaption>${esc(c.cite)}</figcaption>${P}</figure></section>`;
  if (b.id === 'museum') { const m = Math.max(...VISITORS.map((v) => v[1])); x = `<figure class="bars"><figcaption>${esc(c.chart.t)}</figcaption><dl>${VISITORS.map(([y, n, h]) => `<div${h ? ' class="here"' : ''}><dt>${y}</dt><dd><span style="--w:${(n / m).toFixed(3)}"></span><b>${n.toLocaleString(t.code === 'ru' ? 'ru-RU' : 'en-GB')}</b>${h ? `<i>${esc(c.chart.here)}</i>` : ''}</dd></div>`).join('')}</dl></figure>`; }
  if (b.id === 'bomb') x = `<figure class="print"><img src="${root}assets/img/bomb-1919.webp" alt="" width="422" height="320" loading="lazy"><figcaption>${esc(c.fig)}</figcaption></figure>`;
  if (b.id === 'photo') x = `<p class="credit">${esc(c.credit)}</p>`;
  if (b.id === 'photo2') x = `<button type="button" class="btn" data-plate aria-pressed="false"><span class="off">${esc(t.ui.hold)}</span><span class="on">${esc(t.ui.release)}</span></button>`;
  if (b.id === 'star') x = `<dl class="facts">${c.facts.map(([n, l]) => `<div><dt>${esc(l)}</dt><dd>${esc(n)}</dd></div>`).join('')}</dl>`;
  if (b.pair) x = whoButtons(b.pair, t, root);
  if (c.who) x += whoButtons(c.who, t, root);
  if (b.id === 'windows') return `<section ${attrs}><div class="pin"><div class="card"><h2>${esc(c.h)}</h2>${P}<p class="note">${esc(c.note)}</p></div><div class="deck"><div class="deck-top"><button type="button" class="play" aria-pressed="false" data-play="${esc(t.ui.play)}" data-pause="${esc(t.ui.pause)}" aria-label="${esc(t.ui.play)}">${icon('play')}</button><output class="yr" for="yr">1963</output><p class="count" aria-live="polite"></p></div><div class="slide"><div class="spans" aria-hidden="true">${PEOPLE.filter((p) => p.stay).sort((a, b) => a.stay[0] - b.stay[0] || a.stay[1] - b.stay[1]).map((p, i) => `<i data-id="${p.id}" style="--n:${i};--a:${((p.stay[0] - YEARS[0]) / (YEARS[1] - YEARS[0]) * 100).toFixed(2)}%;--b:${((p.stay[1] - YEARS[0]) / (YEARS[1] - YEARS[0]) * 100).toFixed(2)}%"></i>`).join('')}</div><input id="yr" type="range" min="${YEARS[0]}" max="${YEARS[1]}" value="${YEARS[0]}" step="1" aria-label="${esc(t.ui.year)}"><div class="ticks" aria-hidden="true"><span>1963</span><span>1984</span><span>2005</span><span>2026</span></div></div><ul class="chips"></ul></div></div></section>`;
  if (b.id === 'around') return `<section ${attrs}><div class="card"><h2>${esc(c.h)}</h2>${P}<ul class="nums">${PINS.map((p) => `<li><button type="button" data-pin="${p.id}" aria-pressed="${p.home ? 'true' : 'false'}" aria-label="${p.n}. ${esc(t.pins[p.id][0])}">${p.n}</button></li>`).join('')}</ul><div class="pin-info" aria-live="polite"><h3>${esc(t.pins.p15[0])}</h3><p>${esc(t.pins.p15[1])}</p></div></div></section>`;
  return `<section ${attrs}><div class="card"><h2>${esc(c.h)}</h2>${P}${x}</div>${labels}</section>`;
}

const alt = (path) => LANGS.map((l) => `<link rel="alternate" hreflang="${l}" href="${SITE}${l === 'en' ? '' : l + '/'}${path}">`).join('') + `<link rel="alternate" hreflang="x-default" href="${SITE}${path}">`;
const head = (t, root, { title, desc, url, img, alt: a, path, type = 'website' }) => `<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>${esc(title)}</title><meta name="description" content="${esc(desc)}"><link rel="canonical" href="${url}">${alt(path)}
<meta property="og:type" content="${type}"><meta property="og:site_name" content="${esc(t.meta.title)}"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${url}"><meta property="og:image" content="${img}"><meta property="og:image:type" content="image/jpeg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="${esc(a)}"><meta property="og:locale" content="${t.locale}">${LANGS.filter((l) => l !== t.code).map((l) => `<meta property="og:locale:alternate" content="${T[l].locale}">`).join('')}
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(title)}"><meta name="twitter:description" content="${esc(desc)}"><meta name="twitter:image" content="${img}"><meta name="twitter:image:alt" content="${esc(a)}"><meta name="theme-color" content="#0d1424"><meta name="color-scheme" content="dark">
<link rel="icon" href="${ABS}assets/icon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="${ABS}assets/icon-180.png"><link rel="manifest" href="${ABS}site.webmanifest">`;

function page(t) {
  const root = t.code === 'en' ? './' : '../', url = SITE + (t.code === 'en' ? '' : t.code + '/'); const home = (l) => root + (l === 'en' ? '' : l + '/'); const n = PEOPLE.length;
  const data = { lang: t.code, dir: t.dir, root, site: SITE, ui: t.ui, ev: t.ev, groups: t.groups, pins: Object.fromEntries(PINS.map((p) => [p.id, { ...p, t: t.pins[p.id] }])), src: Object.fromEntries(Object.entries(SOURCES).map(([k, u]) => [k, [t.sources.names[k], u]])), rail: RAIL, people: PEOPLE.map((p) => ({ id: p.id, n: t.people[p.id][0], r: t.people[p.id][1], t: t.people[p.id][3], life: life(p, t), stay: p.stay, when: stay(p, t), ev: p.ev, plaque: p.plaque, src: p.src, pane: p.pane, img: p.img, g: p.group, old: p.old, i: initials(t.people[p.id][0]) })) };
  const ld = { '@context': 'https://schema.org', '@type': 'Article', headline: t.meta.full, description: t.meta.desc, inLanguage: t.code, image: `${SITE}assets/og/home-${t.code}.jpg`, about: { '@type': 'Place', name: t.plate.lane + ', ' + t.plate.n, address: { '@type': 'PostalAddress', streetAddress: 'Леонтьевский переулок, 15', addressLocality: 'Москва', postalCode: '125009', addressCountry: 'RU' }, geo: { '@type': 'GeoCoordinates', latitude: 55.76013, longitude: 37.60375 } } };
  return `<!doctype html>
<html lang="${t.code}" dir="${t.dir}">
<head>${head(t, root, { title: t.meta.full, desc: t.meta.desc, url, img: `${SITE}assets/og/home-${t.code}.jpg?v=${V}`, alt: t.meta.ogAlt, path: '' })}
<link rel="preload" as="image" href="${root}assets/stills/hero.webp" media="(orientation:landscape)" fetchpriority="high"><link rel="preload" as="image" href="${root}assets/stills/hero-p.webp" media="(orientation:portrait)" fetchpriority="high">
<link rel="stylesheet" href="${root}dist/site.css?v=${V}"><script>document.documentElement.classList.add('js')</script><script type="module" src="${root}dist/app.js?v=${V}"></script><script type="application/ld+json">${JSON.stringify(ld)}</script></head>
<body>
<div id="scene" aria-hidden="true"><div id="still"></div><canvas id="gl"></canvas><div id="scrim"></div></div>
<svg id="thread" aria-hidden="true"><path class="glow"/><path class="line"/></svg><div id="marks"></div>
<div id="ui">
<a class="skip" href="#lane">${esc(t.ui.skip)}</a>
<header class="bar"><a class="logo" href="#top" aria-label="${esc(t.meta.title)}">${plate(t.plate.lane, t.plate.n, 'sm')}</a><div class="tools"><button type="button" class="tool" data-explore>${icon('cube')}<span>${esc(t.ui.explore)}</span></button><button type="button" class="tool" data-share>${icon('share')}<span>${esc(t.ui.share)}</span></button><nav class="langs" aria-label="${esc(t.ui.lang)}">${LANGS.map((l) => `<a href="${home(l)}" hreflang="${l}" lang="${l}" data-lang="${l}"${l === t.code ? ' aria-current="true"' : ''} title="${T[l].name}">${T[l].short}</a>`).join('')}</nav></div></header>
<main>
${BEATS.map((b) => beat(b, t, root)).join('\n')}
<div class="solid">
<section id="register" class="wrap"><h2>${esc(t.register.h)}</h2><p class="sub">${esc(t.register.p)}</p>
<div class="filters" role="group"><button type="button" data-g="all" aria-pressed="true">${esc(t.ui.all)} <i>${n}</i></button>${GROUPS.map((g) => `<button type="button" data-g="${g}" aria-pressed="false">${esc(t.groups[g])} <i>${PEOPLE.filter((p) => p.group === g).length}</i></button>`).join('')}</div>
<ul class="cards">${[...PEOPLE.filter((p) => p.group !== 'early'), ...PEOPLE.filter((p) => p.group === 'early')].map((p) => { const x = t.people[p.id]; return `<li data-g="${p.group}"><button type="button" data-who="${p.id}" aria-label="${esc(t.ui.open.replace('{name}', x[0]))}"><span class="pic">${face(p, t, root)}</span><b>${esc(x[0])}</b><span class="role">${esc(x[1])}</span><span class="when">${esc(stay(p, t))}</span><span class="ev ev-${p.ev}">${esc(t.ev[p.ev][0])}</span></button></li>`; }).join('')}</ul>
<dl class="evkey">${['plaque', 'multi', 'dir', 'hist', 'told'].map((k) => `<div><dt class="ev ev-${k}">${esc(t.ev[k][0])}</dt><dd>${esc(t.ev[k][1])}</dd></div>`).join('')}</dl></section>
<section id="doubts" class="wrap"><h2>${esc(t.doubts.h)}</h2><dl class="doubts">${t.doubts.list.map(([a, b]) => `<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl></section>
<section id="sources" class="wrap two"><div><h2>${esc(t.sources.h)}</h2><ul class="src">${Object.entries(SOURCES).map(([k, u]) => `<li><a href="${encodeURI(u)}" target="_blank" rel="noopener">${esc(t.sources.names[k])}</a></li>`).join('')}</ul></div>
<div><h2>${esc(t.credits.h)}</h2><p>${esc(t.credits.p)}</p><ul class="src small">${PEOPLE.filter((p) => p.img).map((p) => `<li><a href="${p.img.page}" target="_blank" rel="noopener">${esc(t.people[p.id][0])}</a>: ${esc(p.img.author)}, ${esc(p.img.lic)}</li>`).join('')}</ul></div></section>
<footer class="wrap end"><h2>${esc(t.end.h)}</h2><div class="cta"><button type="button" class="btn lamp" data-share>${icon('share')}${esc(t.ui.share)}</button><button type="button" class="btn" data-explore>${icon('cube')}${esc(t.ui.exploreLong)}</button></div><p>${esc(t.end.p)} <a href="${REPO}/issues" target="_blank" rel="noopener">${esc(t.end.issue)}</a>. <a href="${REPO}" target="_blank" rel="noopener">${esc(t.end.code)}</a>.</p></footer>
</div></main>
<nav id="rail" aria-label="${esc(t.ui.timeline)}"><div class="track"><span class="fill"></span>${RAIL.map(([id, y], i) => `<a href="#${id}" data-to="${id}" style="--x:${(i / (RAIL.length - 1) * 100).toFixed(2)}%" title="${esc(t.beats[id].h)}"><span>${y}</span></a>`).join('')}<span class="now plate" aria-hidden="true"><b>15</b></span></div></nav>
<dialog id="file"><button type="button" class="close" aria-label="${esc(t.ui.close)}">${icon('x')}</button><div class="file-in"></div></dialog>
<div id="explore" hidden><p class="how">${esc(t.ui.drag)}</p><div class="ctl"><fieldset><legend>${esc(t.ui.era)}</legend>${['1857', '1914', '1964', '2026'].map((y) => `<label><input type="radio" name="era" value="${y}"${y === '2026' ? ' checked' : ''}><span>${y}</span></label>`).join('')}</fieldset><fieldset><legend>${esc(t.ui.light)}</legend>${['day', 'dusk', 'night'].map((y) => `<label><input type="radio" name="light" value="${y}"${y === 'dusk' ? ' checked' : ''}><span>${esc(t.ui[y])}</span></label>`).join('')}</fieldset><label class="sw"><input type="checkbox" name="snow" checked><span>${esc(t.ui.snow)}</span></label></div><button type="button" class="close" aria-label="${esc(t.ui.close)}">${icon('x')}</button></div>
<div id="toast" role="status"></div>
<script type="application/json" id="data">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>
</div>
<noscript><style>#rail,.tool,[data-explore],[data-share],.deck{display:none!important}</style></noscript>
</body></html>
`;
}

// A page per person, so that a shared link shows that person's card, then opens the site at their file.
function person(t, p) {
  const x = t.people[p.id], l = t.code === 'en' ? '' : t.code + '/', root = t.code === 'en' ? '../../' : '../../../', url = `${SITE}${l}p/${p.id}/`; const to = `../../#who-${p.id}`; const title = `${x[0]} · ${t.meta.title}`;
  return `<!doctype html><html lang="${t.code}" dir="${t.dir}"><head>${head(t, root, { title, desc: x[3], url, img: `${SITE}assets/og/${p.id}-${t.code}.jpg?v=${V}`, alt: `${x[0]}. ${x[1]}`, path: `p/${p.id}/`, type: 'profile' })}<link rel="stylesheet" href="${root}dist/site.css?v=${V}"><script>location.replace('${to}')</script></head><body class="stub"><main class="wrap"><a class="logo" href="../../">${plate(t.plate.lane, t.plate.n, 'sm')}</a><h1>${esc(x[0])}</h1><p class="sub">${esc(x[1])}</p><p>${esc(x[3])}</p><p>${esc(t.ui.stay)}: ${esc(stay(p, t))}</p><p><a class="btn lamp" href="${to}">${esc(t.meta.full)}</a></p></main></body></html>\n`;
}
for (const l of LANGS) { const d = l === 'en' ? '' : l + '/'; put(`${d}index.html`, page(T[l])); for (const p of PEOPLE) put(`${d}p/${p.id}/index.html`, person(T[l], p)); }
put('404.html', `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Leontyevsky 15</title><link rel="stylesheet" href="${SITE}dist/site.css?v=${V}"></head><body class="stub"><main class="wrap"><a class="logo" href="${SITE}">${plate('Леонтьевский пер.', '15', 'sm')}</a><h1>404</h1><p>There is no such door on this lane.</p><p lang="ru">В этом переулке нет такой двери.</p><p lang="he" dir="rtl">אין דלת כזאת בסמטה הזאת.</p><p><a class="btn lamp" href="${SITE}">Leontyevsky 15</a></p></main></body></html>\n`);
put('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${LANGS.map((l) => `<url><loc>${SITE}${l === 'en' ? '' : l + '/'}</loc></url>`).join('')}</urlset>\n`); put('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${SITE}sitemap.xml\n`);
put('site.webmanifest', JSON.stringify({ name: 'Leontyevsky 15', short_name: 'No. 15', start_url: './', display: 'standalone', background_color: '#0d1424', theme_color: '#0d1424', icons: [{ src: 'assets/icon-512.png', sizes: '512x512', type: 'image/png' }, { src: 'assets/icon-180.png', sizes: '180x180', type: 'image/png' }] }));
put('assets/icon.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="10" fill="#17408f"/><rect x="4.500" y="4.500" width="55" height="55" rx="6.500" fill="none" stroke="#fff" stroke-width="2.500"/><path d="M15 21.500 23 17h5v30h-7V25l-6 3ZM34 17h16v6H40v5c1-.6 2.300-.9 3.700-.9 4.600 0 7.300 3.400 7.300 9.400 0 6.800-3.300 10.900-9.200 10.900-4.900 0-8.100-2.700-8.600-7.500l6.700-.8c.2 1.700.8 2.500 1.900 2.500 1.500 0 2.300-1.500 2.300-4.500 0-2.800-.8-4.100-2.300-4.100-.9 0-1.600.5-2 1.400L34 33.400Z" fill="#fff"/></svg>\n`);
put('.nojekyll', '');
if (!existsSync(at('assets/og/home-en.jpg'))) console.log('note: share images missing, run npm run og');
console.log('built', V, LANGS.length, 'languages,', PEOPLE.length, 'people');
