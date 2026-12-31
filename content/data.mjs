// Everything that does not depend on the language of the page.
export const SITE = 'https://armond562.github.io/leontyevsky-15/';
export const LANGS = ['en', 'ru', 'he'];

/** Where each claim comes from. */
export const SOURCES = {
  wiki: 'https://ru.wikipedia.org/wiki/Леонтьевский_переулок',
  directory: 'https://proza.ru/2023/01/19/861',
  museum: 'https://ru.ruwiki.ru/wiki/Музей_Москвы',
  prawdom: 'https://prawdom.ru/dom.php?hm=leontevskij77_15',
  sasin: 'https://dmitry-sasin.livejournal.com/87509.html',
  gromykoPlaque: 'https://kprf.ru/rus_soc/78639.html',
  kprf: 'https://kprf.ru/history/date/125083.html',
  embassy: 'https://mansions.updk.ru/en/projects/davnym-davno/leont-10/',
  photo1921: 'https://pastvu.com/p/1670719',
  photo1956: 'https://pastvu.com/p/825752',
  photo1970: 'https://pastvu.com/p/154343',
  zagon: 'https://ru.wikisource.org/wiki/Загон_(Лесков)',
  solar: 'https://vm.ru/moscow/456608-stolica-pri-svete-solnechnyh-batarej',
  flats: 'https://woman.rambler.ru/home/48015681-nomenklaturnye-doma-v-moskve-gde-zhili-slugi-naroda-ot-vremen-kulta-lichnosti-do-perestroyki/',
  amaya: 'https://weekend.rambler.ru/people/51154852-dolores-ibarruri-i-stalin-svaty/',
  osm: 'https://www.openstreetmap.org/copyright',
};

const C = 'https://commons.wikimedia.org/wiki/File:';
const cc = (file, author, lic) => ({ page: C + encodeURIComponent(file.replace(/ /g, '_')), author, lic });
/** pane: a window drawn at random; it says nothing about the real flat.
 *  ev: plaque | multi | dir | hist | told. stay: [from, to] in the 1964 house (null = dates not established). */
export const PEOPLE = [
  { id: 'scott', life: ['c. 1800', '1860/61'], old: 1857, group: 'early', ev: 'hist', src: ['wiki', 'zagon'] },
  { id: 'leskov', life: [1831, 1895], old: 1857, group: 'early', ev: 'hist', src: ['wiki', 'zagon'], img: cc('Serov Leskov.jpg', 'Valentin Serov, 1894', 'Public domain') },
  { id: 'vasilyeva', life: [1829, 1877], old: 1863, group: 'early', ev: 'hist', src: ['wiki', 'sasin'], img: cc('Vasilieva EN.jpg', 'Unknown', 'Public domain') },
  { id: 'sadovskoy', life: [1881, 1952], old: 1905, group: 'early', ev: 'dir', src: ['directory'], img: cc('Борис Александрович Садовский.png', 'Unknown, 1912', 'Public domain') },
  { id: 'sytin', life: [1885, 1968], old: 1914, group: 'early', ev: 'hist', src: ['museum', 'wiki'] },
  { id: 'talnikov', life: [1885, 1961], old: 1925, group: 'early', ev: 'dir', src: ['directory'] },

  { id: 'gromyko', life: [1909, 1989], stay: [1964, 1989], pane: 151, group: 'state', ev: 'plaque', plaque: 2009, src: ['gromykoPlaque', 'directory', 'wiki'], img: cc('Andrei Gromyko 1972.jpg', 'Rob Mieremet / Anefo', 'CC BY-SA 3.0 NL') },
  { id: 'ustinov', life: [1908, 1984], stay: [1966, 1984], pane: 128, group: 'state', ev: 'plaque', plaque: 1985, src: ['wiki', 'directory', 'prawdom'], img: cc('Dmitry Ustinov (colorized, full).jpg', 'Mil.ru', 'CC BY 4.0') },
  { id: 'yeryomenko', life: [1892, 1970], stay: [1964, 1970], pane: 144, group: 'state', ev: 'plaque', plaque: 2007, src: ['wiki', 'directory'], img: cc('Маршал Советского Союза Герой Советского Союза Андрей Иванович Ерёменко (cropped).jpg', 'Mil.ru', 'CC BY 4.0') },
  { id: 'garbuzov', life: [1911, 1985], stay: [1964, 1985], pane: 130, group: 'state', ev: 'plaque', plaque: 1988, src: ['wiki', 'directory', 'prawdom'] },
  { id: 'solomentsev', life: [1913, 2008], stay: [1967, 2008], pane: 153, group: 'state', ev: 'plaque', plaque: 2009, src: ['wiki', 'directory', 'prawdom'], img: cc('Mikhail Sergeyevich Solomentsev.jpg', 'White House photo, 1972', 'Public domain') },
  { id: 'romanov', life: [1923, 2008], stay: [1985, 2008], pane: 95, group: 'state', ev: 'plaque', plaque: 2010, src: ['kprf', 'wiki', 'directory'], img: cc('Grigory Romanov.jpg', 'Michael Neubert', 'CC BY 2.0') },
  { id: 'promyslov', life: [1908, 1993], stay: [1963, 1993], pane: 116, group: 'city', ev: 'plaque', src: ['directory', 'sasin'], img: cc('Vladimir Fyodorovich Promyslov (1968).jpg', 'Joost Evers / Anefo', 'CC BY-SA 3.0') },
  { id: 'yegorychev', life: [1920, 2005], stay: [1963, 2005], pane: 107, group: 'city', ev: 'multi', src: ['directory', 'wiki'], img: cc('Nikolay Egorychev.jpg', 'Glavarkhiv Moskvy, 1966', 'CC BY 4.0') },
  { id: 'grishin', life: [1914, 1992], stay: [1964, 1973], pane: 109, group: 'city', ev: 'dir', src: ['directory'], img: cc('Виктор Гришин (cropped).jpg', 'Glavarkhiv Moskvy', 'CC BY 4.0') },
  { id: 'posokhin', life: [1910, 1989], stay: [1964, 1989], pane: 146, group: 'city', ev: 'dir', src: ['directory'], img: cc('Posohin M.V.jpg', 'Unknown, 1949', 'Public domain') },
  { id: 'tupolev', life: [1888, 1972], stay: [1963, 1972], pane: 104, group: 'air', ev: 'multi', src: ['directory', 'wiki'], img: cc('А.Н. Туполев 1944.jpg', 'Unknown, 1944', 'Public domain') },
  { id: 'alexei', life: [1925, 2001], stay: [1963, 1981], pane: 139, group: 'air', ev: 'dir', src: ['directory'] },
  { id: 'mikoyan', life: [1905, 1970], stay: [1964, 1970], pane: 124, group: 'air', ev: 'dir', src: ['directory'], img: cc('Artem Mikoyan 2005 stamp of Russia.jpg', 'Post of Russia, 2005', 'Public domain') },
  { id: 'ibarruri', life: [1895, 1989], stay: [1963, 1977], pane: 118, group: 'words', ev: 'multi', src: ['amaya', 'directory', 'sasin'], img: cc('Dolores002.jpg', 'Nemo, 1978', 'CC BY-SA 3.0') },
  { id: 'aitmatov', life: [1928, 2008], stay: [1992, 2008], pane: 135, group: 'words', ev: 'dir', src: ['directory'], img: cc('Чингиз Айтматов (cropped).JPG', 'Medovich, 2007', 'CC BY-SA 4.0') },
  { id: 'anatoly', life: [1932, 2017], stay: [1964, 1972], pane: 111, group: 'words', ev: 'dir', src: ['directory'], img: cc('RIAN archive 634702 Anatoly A. Gromyko.jpg', 'Lev Ivanov / RIA Novosti', 'CC BY-SA 3.0') },
  { id: 'satyukov', life: [1911, 1976], stay: [1963, 1976], pane: 97, group: 'words', ev: 'dir', src: ['directory'] },
  { id: 'ulyanova', life: [1922, 2011], stay: null, pane: 102, group: 'words', ev: 'multi', src: ['sasin', 'prawdom'] },
  // Told to us directly: names and approximate years only, no published source.
  { id: 'oneill', life: null, stay: [2012, 2012], own: 1, see: 'summer', pane: 137, group: 'recent', ev: 'told', src: [] },
  { id: 'tupoleva', life: null, stay: [2009, 2013], approx: 1, see: 'summer', pane: 132, group: 'recent', ev: 'told', src: [] },
];
export const GROUPS = ['state', 'city', 'air', 'words', 'recent', 'early'];
export const YEARS = [1963, 2026];
export const VISITORS = [[1901, 2616], [1910, 3411], [1913, 5275], [1916, 1300, 1]];

/** Tour stops in order. light: day scene, dark text. end: words on the far side.
 *   shot: camera and weather (js/gl/shots.js); t: how the scene travels to this stop. */
export const BEATS = [
  { id: 'top', shot: 'hero', y: '15' },
  { id: 'lane', shot: 'lane', y: '1725' },
  { id: 'scott', shot: 'scott', y: '1857', light: 1, labels: [['a', [21.9, 11.8, 12.5]]] },
  { id: 'leskov', shot: 'scott2', y: '1859', light: 1 },
  { id: 'theatre', shot: 'theatre', y: '1863', end: 1 },
  { id: 'museum', shot: 'museum', y: '1914', light: 1 },
  { id: 'bomb', shot: 'night', y: '1919' },
  { id: 'photo', shot: 'plate', y: '1921', light: 1, from: 'plateFar' },
  { id: 'photo2', shot: 'plateOff', y: '1921', light: 1, slow: 1 },
  { id: 'telegram', shot: 'night2', y: '1941', end: 1 },
  { id: 'before', shot: 'build0', y: '1963', light: 1, end: 1 },
  { id: 'cleared', shot: 'build1', y: '1963', light: 1, slow: 1 },
  { id: 'star', shot: 'build3', y: '1964', light: 1, via: 'build2', slow: 1 },
  { id: 'windows', shot: 'windows', y: '1964' },
  { id: 'stalingrad', shot: 'stairs', y: '1964', pair: ['yeryomenko', 'ibarruri'] },
  { id: 'plenum', shot: 'stairs', y: '1967', end: 1, pair: ['yegorychev', 'grishin'] },
  { id: 'redrawn', shot: 'stairs', y: '1968', pair: ['promyslov', 'posokhin'] },
  { id: 'aircraft', shot: 'stairs', y: '1968', end: 1, pair: ['tupolev', 'mikoyan', 'alexei'] },
  { id: 'roof', shot: 'today2', y: '2007', light: 1, labels: [['a', [3.5, 25.6, -8.5]]] },
  { id: 'last', shot: 'last', y: '2008' },
  { id: 'summer', shot: 'summer', y: '2012', light: 1, wide: 1 },
  { id: 'khacha', shot: 'table', y: '2012' },
  { id: 'today', shot: 'today', y: '2026', light: 1, end: 1 },
  { id: 'around', shot: 'around', y: '2026' },
];
/** Stops on the timeline rail. */
export const RAIL = [['lane', '1725'], ['scott', '1857'], ['theatre', '1863'], ['museum', '1914'], ['bomb', '1919'], ['photo', '1921'], ['telegram', '1941'], ['star', '1964'], ['plenum', '1967'], ['roof', '2007'], ['last', '2008'], ['summer', '2012'], ['today', '2026']];
export const PINS = [
  { id: 'p6', n: '6', at: [-66, 9, 126] }, { id: 'p10', n: '10', at: [-2, 9, 84] }, { id: 'p12', n: '12', at: [15, 9, 48] }, { id: 'p13', n: '13', at: [-40, 19, 58] },
  { id: 'p14', n: '14', at: [44, 19, 40] }, { id: 'p15', n: '15', at: [0, 27, 0], home: 1 }, { id: 'p16', n: '16', at: [97, 12, -30] }, { id: 'p18', n: '18', at: [138, 18, -70] }, { id: 'p19', n: '19', at: [64, 15, -88] }, { id: 'p21', n: '21', at: [128, 17, -127] },
];
/** The tear-off calendar: a day, its photograph (assets/2012) and where the facts come from. */
const cc12 = (file, author, lic, tall) => ({ page: C + encodeURIComponent(file.replace(/ /g, '_')), author, lic, tall });
export const DAYS = [
  { d: '2012-06-12', red: 1, img: 'march', by: cc12('Moscow rally 12 June 2012, Trubnaya Square (01).jpg', 'Okorok', 'CC BY-SA 3.0'), src: 'https://www.hrw.org/news/2012/06/13/russia-march-millions' },
  { d: '2012-06-17', img: 'prudy', by: cc12("Griboedov's monument in June 2012.jpg", 'Anna Klimenko', 'CC BY 4.0'), src: 'https://ria.ru/20121217/915114166.html' },
  { d: '2012-07-01', map: 1, src: 'https://ria.ru/20121217/915114166.html' },
  { d: '2012-07-08', img: 'msu', by: cc12('AVIA A31 flatbed truck Moscow MSU.jpg', 'Artem Svetlov', 'CC BY 2.0'), src: 'https://www.themoscowtimes.com/2012/07/09/muscovites-donate-20-tons-of-flood-aid-including-vodka-a16151' },
  { d: '2012-07-21', img: 'kolom', by: cc12('Kolomenskoe2012TAE Horseman2.jpg', 'Лапоть', 'CC0'), src: 'https://rg.ru/2012/07/20/afisha.html' },
  { d: '2012-07-25', img: 'mercury', by: cc12('Mercury City Tower 25th July 2012.jpg', 'BpbAlonka', 'CC BY-SA 3.0', 1), src: 'https://en.wikipedia.org/wiki/Mercury_City_Tower' },
  { d: '2012-07-29', img: 'ukraina', by: cc12('Hotel Ucrania ..JPG', 'Grebol9', 'CC0', 1) },
  { d: '2012-08-07', src: 'https://www.themoscowtimes.com/2012/08/09/in8200the-spotlight-16912-a16912' },
  { d: '2012-08-12', img: 'boulevard', by: cc12('ChistoprudniBoulevard 1.jpg', 'Anton Zelenov', 'CC BY-SA 3.0') },
  { d: '2012-08-17', src: 'https://www.thedailybeast.com/articles/2012/08/17/protests-couldn-t-save-pussy-riot-from-two-year-prison-sentence.html' },
  { d: '2012-08-30', img: 'novo', by: cc12('Opening of Novokosino (2012-08-30) 01.jpg', 'Alexei Druzhinin / RIA Novosti', 'CC BY 4.0'), src: 'https://www.timeout.ru/msk/feature/495345' },
  { d: '2012-08-31', img: 'end', by: cc12('Moscow State University (my pic).JPG', 'Josbel', 'CC BY-SA 3.0', 1) },
];
export const KHACHA = { expat: 'https://www.expat.ru/restaurantreviews.php?cid=1477', afisha: 'https://www.afisha.ru/msk/restaurant/khacha-29343/', mt: 'https://www.themoscowtimes.com/2015/04/20/georgian-meets-hipster-at-khachapuri-a45916', sort: 'https://travelsort.com/cafe-khachapuri-moscow-review/', house: 'https://ru.wikipedia.org/wiki/Дом_Нирнзее' };
export const pct = (p) => ((p[0] - YEARS[0]) / (YEARS[1] - YEARS[0]) * 100).toFixed(2);
