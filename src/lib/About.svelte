<script lang="ts">
  import { onMount } from 'svelte';
  import { Link } from '@chrisjobando/obando-ui/svelte';
  import SplitText from './SplitText.svelte';

  type Item = { title: string; coverUrl: string | null };
  type Activity = { version: 1; book: Item | null; movie: Item | null; bookStale?: boolean; movieStale?: boolean };
  type Status = 'loading' | 'ready' | 'stale' | 'unavailable';
  const origin = 'https://activity.chrisobando.dev';
  const storageKey = 'portfolio:activity:v1';
  let activity = $state<Activity | null>(null);
  let status = $state<Status>('loading');
  let broken = $state<{ book: string | null; movie: string | null }>({ book: null, movie: null });

  function record(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
  }

  function keys(value: Record<string, unknown>, expected: string[], optional: string[] = []) {
    const actual = Object.keys(value);
    return expected.every(key => Object.hasOwn(value, key)) &&
      actual.every(key => expected.includes(key) || optional.includes(key));
  }

  function item(value: unknown): value is Item | null {
    if (value === null) return true;
    if (!record(value) || !keys(value, ['title', 'coverUrl']) ||
        typeof value.title !== 'string' || !value.title.trim()) return false;
    if (value.coverUrl === null) return true;
    if (typeof value.coverUrl !== 'string') return false;
    const match = /^\/covers\/[0-9a-f]{64}\.(png|jpg|webp)$/.exec(value.coverUrl);
    return match !== null && match[0] === value.coverUrl;
  }

  function validActivity(value: unknown): value is Activity {
    return record(value) && keys(value, ['version', 'book', 'movie'], ['bookStale', 'movieStale']) &&
      value.version === 1 && item(value.book) && item(value.movie) &&
      (!Object.hasOwn(value, 'bookStale') || typeof value.bookStale === 'boolean') &&
      (!Object.hasOwn(value, 'movieStale') || typeof value.movieStale === 'boolean');
  }

  onMount(() => {
    let saved: Activity | null = null;
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw !== null) {
        const parsed: unknown = JSON.parse(raw);
        if (validActivity(parsed)) saved = parsed;
      }
    } catch {
      // Storage is optional; the live request can still succeed.
    }

    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 10000);
    let active = true;
    async function load() {
      try {
        const response = await fetch(`${origin}/activity.json`, {
          signal: controller.signal, credentials: 'omit', redirect: 'error',
          cache: 'no-store', referrerPolicy: 'no-referrer'
        });
        if (!response.ok) throw new Error('Activity unavailable');
        const value: unknown = await response.json();
        if (!validActivity(value)) throw new Error('Invalid activity');
        if (!active) return;
        activity = value;
        status = 'ready';
        try {
          localStorage.setItem(storageKey, JSON.stringify(value));
        } catch {
          // A blocked or full localStorage must not affect the current result.
        }
      } catch {
        if (!active) return;
        activity = saved;
        status = saved ? 'stale' : 'unavailable';
      } finally {
        window.clearTimeout(timeout);
      }
    }
    void load();
    return () => {
      active = false;
      window.clearTimeout(timeout);
      controller.abort();
    };
  });

  const interests = [
    { kind: 'community', icon: 'M4 10h16l-1.5 10h-13ZM8 10V7a4 4 0 0 1 8 0v3', title: 'Ballard Food Bank', href: 'https://www.ballardfoodbank.org/' },
    { kind: 'movie', icon: 'M5 6h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2ZM3 6l4-3M10 6l4-3M17 6l4-3', title: 'Last watched', href: 'https://letterboxd.com/chrisjobando/' },
    { kind: 'book', icon: 'M4 5.5A1.5 1.5 0 0 1 5.5 4H10a2 2 0 0 1 2 2v14a2 2 0 0 0-2-2H4ZM20 5.5A1.5 1.5 0 0 0 18.5 4H14a2 2 0 0 0-2 2v14a2 2 0 0 1 2-2h6Z', title: 'Currently reading', href: 'https://app.thestorygraph.com/profile/chrisjobando' }
  ] as const;
  const external = 'M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5';
</script>

<section class="about" id="about" aria-labelledby="about-title" tabindex="-1">
  <div class="about-layout page">
    <div class="intro">
      <p class="eyebrow">03 · About</p>
      <h2 id="about-title"><SplitText text="Off the clock" /></h2>
      <p class="intro-copy">Books, films, and the community I care about.</p>
    </div>
    <div class="interests">
      {#each interests as interest (interest.kind)}
        {const current = $derived(interest.kind === 'community' ? null : activity?.[interest.kind])}
        {const sourceStale = $derived(interest.kind === 'community' ? false : activity?.[interest.kind === 'book' ? 'bookStale' : 'movieStale'] === true)}
        <article class="tile">
          <svg class="icon wiggle" viewBox="0 0 24 24" aria-hidden="true"><path d={interest.icon} /></svg>
          <div class={['interest-copy', { 'with-poster': Boolean(current) }]}>
            {#if current && interest.kind !== 'community'}
              {#key JSON.stringify([interest.kind, current.title, current.coverUrl])}
                {#if current.coverUrl && broken[interest.kind] !== JSON.stringify([interest.kind, current.title, current.coverUrl])}
                  <img class="poster" src={`${origin}${current.coverUrl}`} data-cover-identity={JSON.stringify([interest.kind, current.title, current.coverUrl])} alt={interest.kind === 'movie' ? `Poster for ${current.title}` : `Cover of ${current.title}`} loading="lazy" decoding="async" crossorigin="anonymous" referrerpolicy="no-referrer" onerror={(event) => { if (event.currentTarget.isConnected) broken[interest.kind] = event.currentTarget.getAttribute('data-cover-identity'); }} />
                {:else}
                  <div class="poster-placeholder" role="img" aria-label={`Cover unavailable for ${current.title}`}><span aria-hidden="true">No cover</span></div>
                {/if}
              {/key}
            {/if}
            <div class="interest-text">
              <h3><Link class="interest-link" href={interest.href}>{interest.title}<svg class="out" viewBox="0 0 24 24" aria-hidden="true"><path d={external} /></svg></Link></h3>
              <p aria-live="polite">
                {#if interest.kind === 'community'}
                  I pack meals and prepare food twice a week.
                {:else if status === 'loading'}
                  {interest.kind === 'movie' ? 'Loading film activity…' : 'Loading reading activity…'}
                {:else if status === 'unavailable'}
                  {interest.kind === 'movie' ? 'Film activity is currently unavailable.' : 'Reading activity is currently unavailable.'}
                {:else}
                  {#if current}<cite>{current.title}</cite>{:else if sourceStale}{interest.kind === 'movie' ? 'Last-known film unavailable.' : 'Last-known book unavailable.'}{:else}{interest.kind === 'movie' ? 'No films logged yet.' : 'No book currently listed.'}{/if}{#if sourceStale} · {#if current && status !== 'stale'}Last known; {/if}{interest.kind === 'movie' ? 'film' : 'reading'} source is stale.{/if}{#if status === 'stale'} · Last known; updates unavailable.{/if}
                {/if}
              </p>
            </div>
          </div>
        </article>
      {/each}
    </div>
    <p class="elsewhere">
      Find me on
      <Link class="icon-link" href="https://github.com/chrisjobando"><svg class="bounce" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 19c-4 1.5-4-2-6-2.5m12 5v-3.5c0-1 .1-1.4-.5-2 2.8-.3 5.5-1.4 5.5-6a4.6 4.6 0 0 0-1.3-3.2 4.2 4.2 0 0 0-.1-3.2s-1.1-.3-3.5 1.3a12 12 0 0 0-6.2 0C6.5 3.3 5.4 3.6 5.4 3.6a4.2 4.2 0 0 0-.1 3.2A4.6 4.6 0 0 0 4 10c0 4.6 2.7 5.7 5.5 6-.6.6-.6 1.2-.5 2v3.5" /></svg>GitHub</Link>
      and
      <Link class="icon-link" href="https://www.linkedin.com/in/chrisjobando/"><svg class="bounce" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="3" /><path d="M8 10v7M8 7v.01M12 17v-4a2 2 0 0 1 4 0v4M12 10v7" /></svg>LinkedIn</Link>.
    </p>
  </div>
</section>

<style>
  .about { min-height: 100svh; box-sizing: border-box; display: grid; align-content: center; padding-block: clamp(64px, 10vw, 128px); }
  .about-layout { display: grid; grid-template-columns: minmax(0, .8fr) minmax(0, 1fr); grid-template-areas: "intro interests" "social interests"; gap: 32px clamp(40px, 7vw, 100px); align-items: start; }
  .intro { grid-area: intro; }
  .intro h2 { margin: .15em 0 .25em; font: 800 clamp(2.5rem, 6vw, 4.6rem)/.95 var(--ob-heading); letter-spacing: -.03em; }
  .intro-copy { max-width: 32ch; margin: 0; color: var(--ob-muted); font-size: 1.12rem; }
  .interests { grid-area: interests; border-bottom: 1px solid var(--ob-surface-line); }
  .tile { position: relative; display: grid; grid-template-columns: 48px minmax(0, 1fr); gap: clamp(18px, 3vw, 32px); padding: 24px 0; border-top: 1px solid var(--ob-surface-line); }
  .tile:has(:global(.interest-link:focus-visible)) { outline: 3px solid var(--ob-focus); outline-offset: 4px; }
  .icon, .out, .elsewhere svg { fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
  .icon { width: 42px; height: 42px; }
  h3 { margin: 0 0 6px; font: 700 clamp(1.25rem, 2vw, 1.5rem)/1.2 var(--ob-heading); }
  .interest-copy p { margin: 0; color: var(--ob-muted); overflow-wrap: anywhere; }
  .interest-copy.with-poster { display: grid; grid-template-columns: minmax(0, 1fr) 54px; gap: 18px; align-items: center; }
  .interest-text { grid-column: 1; min-width: 0; }
  .poster, .poster-placeholder { grid-column: 2; grid-row: 1; width: 54px; aspect-ratio: 2 / 3; border: 1px solid var(--ob-surface-line); border-radius: 2px; }
  .poster { object-fit: cover; }
  .poster-placeholder { box-sizing: border-box; display: grid; place-items: center; padding: 4px; background: var(--ob-surface); color: var(--ob-muted); font-size: .62rem; line-height: 1.15; text-align: center; }
  cite { font-style: italic; font-weight: 600; }
  .tile :global(.interest-link) { display: inline-flex; align-items: center; gap: 8px; color: inherit; text-decoration-thickness: 2px; text-underline-offset: 4px; }
  .tile :global(.interest-link)::after { content: ""; position: absolute; inset: 0; }
  .tile :global(.interest-link:focus-visible) { outline: none; }
  .out { width: 18px; height: 18px; flex: none; transition: translate .3s var(--out); }
  .elsewhere { grid-area: social; align-self: end; margin: 0; font-size: 1.12rem; }
  .elsewhere :global(.icon-link) { display: inline-flex; align-items: center; gap: 6px; font-weight: 600; }
  .elsewhere :global(.icon-link:focus-visible) { outline: 3px solid var(--ob-focus); outline-offset: 3px; }
  .elsewhere svg { width: 20px; height: 20px; }
  @media (hover: hover) { .tile:hover .out { translate: 2px -2px; } }
  :global(html[data-motion=on]) .tile:focus-within .wiggle { animation: wiggle .7s var(--out); }
  @media (max-width: 760px) {
    .about-layout { grid-template-columns: 1fr; grid-template-areas: "intro" "interests" "social"; gap: 32px; }
    .tile { grid-template-columns: 42px minmax(0, 1fr); }
  }
  @media (prefers-reduced-motion: reduce) {
    .out { transition: none; }
    .tile:hover .out { translate: none; }
    :global(html[data-motion=on]) .tile:focus-within .wiggle { animation: none; }
  }
</style>
