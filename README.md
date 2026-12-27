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
- `src/app.html` applies the saved light or dark theme before the first paint. Without a saved choice, the site follows the system setting. The theme button uses a short swipe in browsers that support view transitions and switches instantly with reduced motion.
- Obando UI is installed from the release archive in `vendor/`. Update the archive and `pnpm-lock.yaml` together.
- `static/` is copied into the build as is, including `CNAME` for the custom domain.
- `art/` keeps source artwork that isn't deployed. `art/character-3000.png` is the master for the homepage character; `static/assets/character.webp` is a 1920 px copy.
- `src/lib/character.ts` animates the character with WebGL 2: a two-beat wave on load, then breathing, slight head tilts and blinks. Positions in it are pixels of the 3000 px master, so regenerate `character.webp` from the same master if the art changes. With reduced motion or without WebGL 2, the still image stays.
- Each project in `src/lib/Showcase.svelte` has a light and a dark demo in `static/assets`, each with a looping MP4 and a matching first-frame WebP. Both assets use 16:10: 1120 × 700 for MC Deck Builder, 1024 × 640 for PokeDrafter, and 1280 × 800 for Obando UI. The WebP shows until the clip plays and stays as the still with reduced motion. A clip plays only for the project on screen in the current theme, and the browser toolbar has a button to pause the demos. If you replace a clip, make its last frames fade back into the first frame so the loop has no visible cut, and regenerate the WebP from the new first frame.

## Deploy

`.github/workflows/deploy.yml` runs `pnpm check` and `pnpm build` on every pull request. A push to `main` also publishes `build/` to GitHub Pages.
