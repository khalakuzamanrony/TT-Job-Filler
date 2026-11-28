# Landing page

Static marketing site for the extension. React 19 + Vite + [`ui-neumorphism`](https://akaspanion.github.io/ui-neumorphism/).
No analytics, no external font or CDN requests, and no runtime dependencies beyond the bundled
React app.

## Develop

From the repository root:

```bash
npm run site:dev
```

Or from this folder:

```bash
npm install
npm run dev
```

`predev` copies the packaged extension zips into `public/downloads/` so the download buttons work
locally. If the zips do not exist yet, it builds and packages them from the repository root first.

## Build

```bash
npm run site:build     # from the repository root: fresh zips + static build
npm run build          # from site/: reuses/builds zips, outputs site/dist
```

The output in `site/dist` is fully static and uses relative asset URLs, so it works on GitHub Pages,
Netlify, or any static host.

Repository links are never guessed. Set `VITE_REPO_URL` at build time, or let the page infer the
repository when it is served from `<user>.github.io/<repo>/`:

```bash
VITE_REPO_URL=https://github.com/owner/repo npm run build
```

The [Pages workflow](../.github/workflows/pages.yml) builds the extension, packages both zips,
builds this site, and deploys `site/dist`. Enable **Settings → Pages → Source: GitHub Actions** in
the repository to use it.

## Structure

```
index.html              metadata, favicon
src/App.jsx             page composition + theme
src/components/         nav, hero, features, steps, safety, gallery, portals, FAQ, install, footer
src/install-guide.js    release steps, browser status, download URLs
src/styles.css          neumorphic design system, light + dark themes
src/icons.jsx           inline SVG icon set
scripts/sync-downloads.mjs
```

Screenshots are imported directly from `../docs/screenshots` and hashed by Vite — no duplicated
assets. The install dialog and install section use the same step data, so the guide cannot drift.
