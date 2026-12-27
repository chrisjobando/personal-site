<script lang="ts">
  import { Link } from '@chrisjobando/obando-ui/svelte';
  import SplitText from './SplitText.svelte';

  const storygraph = 'https://app.thestorygraph.com/profile/chrisjobando';

  const tiles: {
    tone: string;
    motion: string;
    icon: string;
    title: string;
    href?: string;
    body: string;
    work?: { title: string; by: string };
  }[] = [
    { tone: 'tan', motion: 'wiggle', icon: 'M4 10h16l-1.5 10h-13ZM8 10V7a4 4 0 0 1 8 0v3', title: 'Ballard Food Bank', href: 'https://www.ballardfoodbank.org/', body: 'I pack meals and prepare food twice a week.' },
    { tone: 'sky', motion: 'wiggle', icon: 'M8 3h8a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3ZM5 11h14M8 17l-1 4M16 17l1 4', title: 'Save Ballard Rail', href: 'https://saveballardrail.org/', body: 'I give public comment in support of bringing light rail to Ballard.' },
    // Last watched and Currently reading are set by hand for now. Pulling them from Letterboxd and StoryGraph comes later.
    { tone: 'red', motion: 'wiggle', icon: 'M5 6h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2ZM3 6l4-3M10 6l4-3M17 6l4-3', title: 'Last watched', href: 'https://letterboxd.com/chrisjobando/', body: '', work: { title: 'The Skin I Live In', by: ', directed by Pedro Almodóvar' } },
    { tone: 'lavender', motion: 'spin', icon: 'M4 5.5A1.5 1.5 0 0 1 5.5 4H10a2 2 0 0 1 2 2v14a2 2 0 0 0-2-2H4ZM20 5.5A1.5 1.5 0 0 0 18.5 4H14a2 2 0 0 0-2 2v14a2 2 0 0 1 2-2h6Z', title: 'Currently reading', href: storygraph, body: '', work: { title: 'Conversations with Friends', by: ' by Sally Rooney' } }
  ];

  const external = 'M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5';
</script>

<section class="about" id="about" aria-labelledby="about-title" tabindex="-1">
  <div class="section-head">
    <p class="eyebrow">03 · About</p>
    <h2 id="about-title"><SplitText text="Off the clock" /></h2>
    <p>The social good part, plus a few things I'm into.</p>
  </div>
  <div class="tiles page">
    {#each tiles as tile (tile.title)}
      <article class="tile" data-tone={tile.tone} data-linked={tile.href ? '' : undefined}>
        <svg class={['icon', tile.motion]} viewBox="0 0 24 24" aria-hidden="true"><path d={tile.icon} /></svg>
        <h3>
          {#if tile.href}
            <Link class="tile-link" href={tile.href}
              >{tile.title}<svg class="out" viewBox="0 0 24 24" aria-hidden="true"><path d={external} /></svg></Link>
          {:else}
            {tile.title}
          {/if}
        </h3>
        <p>
          {#if tile.work}<cite>{tile.work.title}</cite>{tile.work.by}.{:else}{tile.body}{/if}
        </p>
      </article>
    {/each}
  </div>
  <p class="elsewhere page">
    Find me on
    <Link class="icon-link" href="https://github.com/chrisjobando"
      ><svg class="spin" viewBox="0 0 24 24" aria-hidden="true"
        ><path d="M9 19c-4 1.5-4-2-6-2.5m12 5v-3.5c0-1 .1-1.4-.5-2 2.8-.3 5.5-1.4 5.5-6a4.6 4.6 0 0 0-1.3-3.2 4.2 4.2 0 0 0-.1-3.2s-1.1-.3-3.5 1.3a12 12 0 0 0-6.2 0C6.5 3.3 5.4 3.6 5.4 3.6a4.2 4.2 0 0 0-.1 3.2A4.6 4.6 0 0 0 4 10c0 4.6 2.7 5.7 5.5 6-.6.6-.6 1.2-.5 2v3.5" /></svg
      >GitHub</Link>
    and
    <Link class="icon-link" href="https://www.linkedin.com/in/chrisjobando/"
      ><svg class="spin" viewBox="0 0 24 24" aria-hidden="true"
        ><rect x="3" y="3" width="18" height="18" rx="3" /><path d="M8 10v7M8 7v.01M12 17v-4a2 2 0 0 1 4 0v4M12 10v7" /></svg
      >LinkedIn</Link>.
  </p>
</section>

<style>
  .about { padding-block: clamp(64px, 10vw, 128px); }
  .tiles {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 250px), 1fr));
    gap: clamp(14px, 2vw, 22px);
  }
  .tile {
    position: relative;
    min-height: 210px;
    display: flex;
    flex-direction: column;
    box-sizing: border-box;
    color: var(--on-tone);
    background: var(--tone);
    border-radius: 26px;
    padding: clamp(22px, 2.6vw, 32px);
    /* Links on a tone read in the tone's text color. */
    --ob-focus: var(--on-tone);
  }
  .tile[data-linked] { transition: translate .3s var(--out), box-shadow .3s var(--out); }
  .tile[data-linked]:has(:global(.tile-link:focus-visible)) { outline: 3px solid var(--ob-text); outline-offset: 4px; }
  .tile :global(.tile-link) {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    color: inherit;
    text-decoration-thickness: 2px;
    text-underline-offset: 4px;
  }
  .tile :global(.tile-link:focus-visible) { outline: none; }
  /* The title link covers the whole tile, so anywhere on it opens the site. */
  .tile :global(.tile-link)::after { content: ""; position: absolute; inset: 0; border-radius: inherit; }
  .out {
    width: 18px;
    height: 18px;
    flex: none;
    fill: none;
    stroke: currentColor;
    stroke-width: 2.2;
    stroke-linecap: round;
    stroke-linejoin: round;
    transition: translate .3s var(--out);
  }
  @media (hover: hover) {
    .tile[data-linked]:hover { translate: 0 -4px; box-shadow: 0 6px 0 var(--deep); }
    .tile[data-linked]:hover .out { translate: 2px -2px; }
  }
  /* Touch screens get a press instead of the hover lift. */
  @media (hover: none) {
    :global(html[data-motion=on]) .tile[data-linked]:active { translate: 0 3px; box-shadow: 0 -1px 0 var(--deep); }
  }
  cite { font-style: italic; font-weight: 600; }
  .icon {
    width: 42px;
    height: 42px;
    margin-bottom: auto;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.8;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .tile h3 { margin: 28px 0 6px; font: 700 1.35rem/1.15 var(--ob-heading); }
  .tile p { margin: 0; }
  .elsewhere { margin-top: 44px; margin-bottom: 0; font-size: 1.25rem; }
  .elsewhere :global(.icon-link) {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-weight: 600;
  }
  .elsewhere svg {
    width: 20px;
    height: 20px;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.8;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
</style>
