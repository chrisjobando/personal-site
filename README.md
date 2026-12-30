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
pnpm test:activity # local activity snapshot tests
pnpm test:resume # public resume asset checks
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

## Activity snapshot

The site reads a public, read-only snapshot of the current book and latest logged film from `https://activity.chrisobando.dev/activity.json`. The media server runs `scripts/activity.mjs` separately from the static site. It reads Kavita's Books progress without changing the database and polls the public Letterboxd diary feed every ten minutes. Comics and manga are excluded. It retains the last known film and a copy of its poster if the media file is removed or a source is unavailable. The snapshot reports source failures; it never includes library paths, other library entries or credentials.

The service needs Node 24, the installed dependencies and a private environment file outside the repository:

```text
ACTIVITY_DATA_DIR=/absolute/path/to/private/activity-data
KAVITA_CONFIG_DIR=/absolute/path/to/kavita/config
ACTIVITY_SEED_FILE=/absolute/path/to/private/movie-seed.json
```

`ACTIVITY_SEED_FILE` is optional and is read only when there is no saved film. Its JSON has a `title` and an absolute `coverFile` path. Run `node --env-file=/absolute/path/to/private/activity.env scripts/activity.mjs` from this repository. Persist the process using the host's service manager and configure a Cloudflare Tunnel to send only the activity hostname to `http://127.0.0.1:42185`. Do not route the media-server applications through this endpoint.

The loopback service serves only the current snapshot and its referenced covers over GET. Its private data directory must not be served directly: it also contains local state. With the server or tunnel offline, previous visitors can see cached values; new visitors may have no activity to display. Check the service logs and tunnel status before restarting either. The `fast-xml-parser` dependency is used only by the sync process to validate the diary feed.

On the current Windows host, the activity service and tunnel run as separate sign-in scheduled tasks. The service uses a standalone runtime copy outside the checkout, so moving the repository does not stop it. Changes to `scripts/activity.mjs` do not update that copy automatically: deploy the reviewed file to the runtime and restart the activity task. The host must be running and signed in for the tasks to run.

## Public resume

The hero's **View resume** button opens an on-page dialog that loads `/resume/` only while open. `static/resume/index.html` also works directly without JavaScript. Its stylesheet and five fonts use relative paths, so the checked-in folder is self-contained on GitHub Pages. The paper stays light in either site theme; screen-only responsive rules leave the original print layout intact.

The approved master lives in the separate private resume toolkit, not in this application's build or runtime. To refresh the published copy:

1. Review the master HTML and stylesheet for publication. Preserve the approved facts and wording; omit the entire contact item marked `data-email`, not just its appearance. Do not copy email addresses, phone numbers, private notes/configuration, or application PDFs.
2. Update `static/resume/index.html` and `resume.css`. Keep the `resume-content` main landmark used by the dialog's load check, the relative stylesheet/font URLs, and the screen-only phone wrapping rules. External HTTPS links must use `target="_blank" rel="noopener noreferrer"` so they do not replace the embedded document.
3. If the fonts change, copy only the used font files and their relevant notices into `static/resume/fonts/`. The current unmodified Outfit and IBM Plex Sans builds are covered by `FONT-LICENSES.txt`.
4. Run `pnpm test:resume`, `pnpm check` and `pnpm build`, then verify `/resume/` directly and the homepage dialog at desktop and phone widths, including loading failure/retry, Escape from inside the document, Close focus restoration, and printing. No toolkit build or local source path is needed to serve the site.

The public resume uses normal indexing defaults, like the source document; no prototype `noindex` policy is carried over.

## Deploy

`.github/workflows/deploy.yml` runs `pnpm check`, `pnpm test:activity`, `pnpm test:resume` and `pnpm build` on every pull request. A push to `main` also publishes `build/` to GitHub Pages.
