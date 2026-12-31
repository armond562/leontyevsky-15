# Leontyevsky 15

The history of one Moscow address, Leontyevsky Lane, 15 (Леонтьевский переулок, 15, 125009), told on a 3D model of the plot: the mansion where Nikolai Leskov stayed, the city museum of 1914, and the star-shaped house built in 1964 for the staff of the Communist Party's Central Committee.

**Live: https://armond562.github.io/leontyevsky-15/** · [Русский](https://armond562.github.io/leontyevsky-15/ru/) · [עברית](https://armond562.github.io/leontyevsky-15/he/)

## How sure we are

Every resident carries a label: a memorial plaque, several sources, one directory, or a published history. Two recent residents are there because someone who knows them told us, and are labelled as such. The page lists what we could not confirm, including the claims about Khrushchev and Chernenko. Windows are assigned to people at random. No flat numbers are published: people live there now.

The 3D houses are a reconstruction. The 1964 house follows its OpenStreetMap footprint and photographs; No. 15 was measured off a photograph of May 1921, and No. 15a off one of 1956. The colours of the old houses are a guess.

Corrections are welcome in [Issues](https://github.com/armond562/leontyevsky-15/issues), ideally with a source.

## Build

```
npm install
npm run build     # pages in three languages, share pages, script bundle
npm test
npm run serve     # http://127.0.0.1:4115/leontyevsky-15/
npm run stills    # re-render still pictures (needs Google Chrome)
npm run og        # re-render share images
```

- `content/` text in English, Russian and Hebrew, and `data.mjs` with dates, sources and map points
- `js/gl/` the 3D scene (three.js); `js/tour.js` ties it to scrolling; `js/app.js` is everything else
- `tools/` build script, renderer, local server
- `index.html`, `ru/`, `he/`, `p/` and `dist/` are generated: edit the sources, then build

## Credits

- Photograph of No. 15, May 1921: author unknown, State Catalogue of the Museum Fund of Russia 32034251, via [PastVu](https://pastvu.com/p/1670719)
- Firefighters at No. 18, September 1919: author unknown, public domain, Wikimedia Commons
- Summer 2012 photographs: Wikimedia Commons; each one's author and licence is printed under it
- Portraits: Wikimedia Commons, cropped and converted to monochrome; authors and licences are listed on the page under "Pictures". Portraits under CC BY-SA keep that licence here.
- Street plan and building outlines © OpenStreetMap contributors, [ODbL](https://www.openstreetmap.org/copyright)
- Fonts: Bona Nova, IBM Plex Sans, IBM Plex Sans Hebrew and Sofia Sans Extra Condensed, all under the SIL Open Font License
- [three.js](https://threejs.org), MIT
