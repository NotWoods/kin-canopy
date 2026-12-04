# Kin Canopy

A Node.js generator for a static family archive. Browse people by face or initials, explore a zoomable descendant canopy, and find relatives by their recorded residence. The sample contains 32 fictional people across 11 family records.

## Run the sample

Requires Node.js 24 or later and npm.

```sh
npm ci
npm run build
npm run preview
```

Open the local URL printed by Vite. Search for **Maya Ellis** to jump to her profile. Choose **Sam Ellis** in the viewer selector to see their cousin relationship. Use **Fit tree** to return to the full canopy.

## Build your archive

```sh
npm run build -- --gedcom ./family.ged --media ./photos --title "Our family" --out ./dist
```

Publish the contents of `dist/` together on any static HTTP host, including a subdirectory. No server-side application or map API key is required. The generator replaces an earlier generated output directory after a successful build. Use a new output path the first time.

- **GEDCOM** accepts UTF-8 text and reads individual and family cross-references, primary names, birth/death dates, the last listed residence place, and the first linked or embedded multimedia object. IDs identify people with shared names. Notes, source citations, adoption qualifiers and other unhandled fields are omitted from this viewer. Convert older non-UTF-8 exports before building.
- **Photos** come from a local multimedia FILE path relative to the media directory (the GEDCOM directory by default). An absolute path must resolve inside that media directory. Available images are cropped into compact WebP thumbnails. Unavailable or unsupported images use initials. Sample portraits are fictional illustrations generated for the design mockups.
- **Map** groups people by residence. For pins, pass `--cities ./cities.json` with exact place strings and numeric longitude/latitude pairs, for example `{"Boston, MA":[-71.0589,42.3601]}`. Places without coordinates stay browseable in the residence list. The offline basemap uses Natural Earth geometry distributed in world-atlas.
- **Published data** includes the imported names, life dates, family links, residences and thumbnails, including living people. Choose the records and fields you want visitors to access before publishing.

## Explore the tree

Drag or use the arrow keys on the focused canvas to pan. Pinch, scroll the wheel, use the zoom buttons, or press + and − to zoom. The 0 key fits the entire tree. Zoom reveals given names, then full names and dates. Select a person to focus on them. The profile includes immediate family links and a shareable URL. The current viewer selection is local to the browser.

The generator lays out individuals and family junctions before publication. Person positions stay stable as detail changes. Multiple partnerships and disconnected family records are supported. Relationship labels cover direct ancestors and descendants, partners, siblings and cousins through shared ancestors. More distant or indirect connections can display a general family label.

## Source and checks

- `src/gedcom.ts` and `src/layout.ts` import the supported GEDCOM fields and compute the graph.
- `src/build.ts` produces the static assets, data and thumbnails.
- `viewer/` contains the React interface, D3 zoom gestures and residence map.
- `sample/` contains the fictional GEDCOM, local images and example city coordinates.

```sh
npm run check
npm test
```

For the browser interaction checks, build the sample, start the preview server, and in another terminal run:

```sh
CHROME_PATH=/path/to/chromium PREVIEW_URL=http://127.0.0.1:4173 npm run test:browser
```

The checks exercise a mobile touch viewport and a desktop viewport, including pinch/drag, search, deep links, photos, residence groups and navigation.

