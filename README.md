# chrisobando.dev

Christopher Obando's personal site. It's a prerendered SvelteKit app built on [Obando UI](https://ui.chrisobando.dev/) and served from GitHub Pages at [chrisobando.dev](https://chrisobando.dev/).

## Run it locally

You need Node 24 and pnpm 10.33.1. If Corepack is enabled, it reads the pnpm version from `packageManager` in `package.json`.

```sh
pnpm install
pnpm dev
```

Open the URL Vite prints, usually http://localhost:5173/.

## Check and build

```sh
pnpm check   # Svelte and TypeScript diagnostics
pnpm build   # writes the static site to build/
pnpm preview # serves the production build
```

`pnpm preview` doesn't fall back to `404.html` for unknown URLs the way GitHub Pages does. Open `/404.html` directly to see that page.

## How it's put together

- `src/routes/+page.svelte` composes the homepage from the sections in `src/lib`.
- `src/routes/(plain)` holds pages that work without scripts: notes for the old `/about/`, `/projects/` and `/projects/music-vault/` URLs, plus the 404 page.
- `src/app.html` applies the saved light or dark theme before the first paint. Without a saved choice, the site follows the system setting.
- Obando UI is installed from the release archive in `vendor/`. Update the archive and `pnpm-lock.yaml` together.
- `static/` is copied into the build as is, including `CNAME` for the custom domain.
- `art/` keeps source artwork that isn't deployed. The homepage uses a smaller copy in `static/assets/`.

## Deploy

`.github/workflows/deploy.yml` runs `pnpm check` and `pnpm build` on every pull request. A push to `main` also publishes `build/` to GitHub Pages.
