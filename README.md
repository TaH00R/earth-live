# EARTH//LIVE

Interactive 3D disaster-visualization globe. Built with Next.js, React, TypeScript,
Three.js, and Tailwind CSS, using live data from NASA EONET and the USGS earthquake feeds.

## Running it

```bash
npm install
npm run dev
```

Then open http://localhost:3000. The app fetches directly from NASA/USGS in the
browser, so no API keys or backend are required.

```bash
npm run build   # production build
npm run start   # serve the production build
```

> This project was generated in a sandboxed environment with no internet access,
> so `npm install` / `npm run build` could not be executed or verified here.
> If you hit a dependency or type error on your machine, it's most likely a
> version mismatch — the `package.json` pins known-good versions (Next 14,
> React 18, Three 0.166) as a starting point.

## Architecture

```
app/               Next.js routes, layout, global styles
components/
  globe/           Three.js engine (vanilla, imperative) + its React wrapper
  ui/              Filter panel, timeline, header, detail panel, status UI
  events/          Detail-panel content renderers for events/clusters
lib/
  api/             NASA EONET + USGS clients and response normalization
  geo/             lat/lon <-> 3D coordinate conversion, clustering
  utils/           category metadata, formatting helpers
hooks/             data fetching + filter state
types/             shared domain types
```

The globe itself is deliberately **not** React-reconciled: `GlobeEngine` is a
plain class owning the Three.js scene, camera, controls, and render loop.
`GlobeCanvas.tsx` is a thin wrapper that mounts it once and pushes prop
updates into imperative methods (`setData`, `focusOnEvent`, `resetView`).
This avoids per-frame React re-renders and matches how Three.js wants to be
driven.

Markers are one `InstancedMesh` (not one mesh per event) for performance,
with events clustered per-category using a grid-bucketed proximity algorithm
(`lib/geo/clustering.ts`) whose threshold shrinks as the camera zooms in.
Cluster count badges are plain DOM elements positioned via camera projection
each frame — cheaper than mounting React state per marker.

## Data notes

- Earthquakes: USGS GeoJSON summary feeds (all-magnitude for 24h, M2.5+ for
  7d/30d to keep marker counts sane).
- Everything else (wildfires, volcanoes, storms, floods, landslides): NASA
  EONET v3 `/events` endpoint, categorized and normalized in `lib/api/eonet.ts`.
- If both feeds fail, a small isolated mock dataset (`lib/api/mockData.ts`)
  keeps the UI usable — clearly not a substitute for live data.
