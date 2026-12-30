<script lang="ts">
  import { untrack } from 'svelte';
  import { MediaQuery } from 'svelte/reactivity';
  import { IconButton, LinkCard } from '@chrisjobando/obando-ui/svelte';
  import SplitText from './SplitText.svelte';

  const projects = [
    {
      id: 'mc-deck-builder',
      title: 'MC Deck Builder',
      tone: 'lavender',
      eyebrow: 'For my game group · SvelteKit and Supabase',
      body: 'When two players want the same card and the group owns one copy, it spots the conflict and helps them find a swap.',
      href: 'https://mcdeckbuilder.chrisobando.dev/browse',
      action: 'Browse the cards',
      shot: 'mcdeck',
      shotWidth: 1120,
      alt: 'MC Deck Builder deck builder for Doctor Strange with the card pool and the deck. The demo opens Clea and adds her to the deck.',
      icon: 'M9 3h9a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2ZM7 6.5l-2.1.6a2 2 0 0 0-1.4 2.5l3 10.3a2 2 0 0 0 2.5 1.4L13 20'
    },
    {
      id: 'pokedrafter',
      title: 'PokeDrafter',
      tone: 'red',
      eyebrow: 'For friends who battle · Invite only',
      body: 'Draft a new team of six for each gym. Once a Pokemon is picked, nobody in the series can draft that species again.',
      href: 'https://pokedrafter.chrisobando.dev/',
      action: 'See how drafting works',
      shot: 'pokedrafter',
      shotWidth: 1024,
      alt: 'PokeDrafter live draft with the Pokédex and both teams. The demo previews Lanturn and drafts it onto Ada\'s team.',
      icon: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM3 12h6.5M14.5 12H21M14.5 12a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Z'
    },
    {
      id: 'obando-ui',
      title: 'Obando UI',
      tone: 'sky',
      eyebrow: 'My design system · Svelte',
      body: 'The controls, colors and motion behind both apps. The buttons on this page come from it too.',
      href: 'https://ui.chrisobando.dev/',
      action: 'Explore the components',
      shot: 'obandoui',
      shotWidth: 1280,
      alt: 'Obando UI ReorderableList example with three books. The demo drags The Secret Garden down the list and back.',
      icon: 'M1.6 12a4.2 4.2 0 1 0 8.4 0a4.2 4.2 0 1 0-8.4 0ZM14 12a4.2 4.2 0 1 0 8.4 0a4.2 4.2 0 1 0-8.4 0ZM10 11.6Q12 10.6 14 11.6'
    }
  ];
  const tones: Record<string, string> = { lavender: 'var(--lavender)', red: 'var(--red)', sky: 'var(--sky)' };
  const addressOf = (href: string) => {
    const url = new URL(href);
    return url.hostname + (url.pathname === '/' ? '' : url.pathname);
  };

  let active = $state(0);
  let typed = $state(addressOf(projects[0].href));
  let typing = $state(false);
  let paused = $state(false);
  const reduced = new MediaQuery('prefers-reduced-motion: reduce');
  let chapters: HTMLElement;
  let column: HTMLElement;
  let showcase: HTMLElement;
  let syncClips = (_current: number, _hold: boolean) => {};

  const clamp = (value: number) => Math.max(0, Math.min(1, value));
  const ease = (t: number) => t * t * (3 - 2 * t);

  // Position along the story: 0 when the first project is centered, 1 at the second and so on.
  function progress(blocks: HTMLElement[]) {
    const middle = innerHeight / 2;
    const centers = blocks.map(block => {
      const box = block.getBoundingClientRect();
      return box.top + box.height / 2;
    });
    if (middle <= centers[0]) return 0;
    for (let i = 0; i < centers.length - 1; i++) {
      if (middle <= centers[i + 1]) return i + (middle - centers[i]) / (centers[i + 1] - centers[i]);
    }
    return centers.length - 1;
  }

  // The address bar retypes the project URL whenever the active project changes.
  $effect(() => {
    const instant = reduced.current;
    const target = addressOf(projects[active].href);
    if (untrack(() => typed) === target) return;
    if (instant) {
      typed = target;
      return;
    }
    let n = 0;
    typing = true;
    const timer = setInterval(() => {
      typed = target.slice(0, ++n);
      if (n >= target.length) {
        clearInterval(timer);
        typing = false;
      }
    }, 16);
    return () => {
      clearInterval(timer);
      typing = false;
    };
  });

  $effect(() => {
    const blocks = [...chapters.querySelectorAll<HTMLElement>('.chapter')];
    const shots = [...column.querySelectorAll<HTMLElement>('.frame .layer')];
    const stills = column.querySelectorAll<HTMLImageElement>('.frame img');
    const stage = column.querySelector<HTMLElement>('.stage')!;
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0;
    let warmed = false;

    function paint() {
      frame = 0;
      if (!stage.getClientRects().length) return;
      const p = progress(blocks);
      const current = Math.round(p);
      active = current;
      // Warm both themes as the stage approaches; a clipped or hidden still would otherwise
      // start loading only when the visitor picks its project or theme.
      if (!warmed && stage.getBoundingClientRect().top < innerHeight + 256) {
        warmed = true;
        for (const img of stills) img.loading = 'eager';
      }
      const live = !motion.matches;
      // Each screenshot wipes in over the middle 60% of the scroll between two projects.
      const reveal = shots.map((_, i) => {
        if (i === 0) return 1;
        const local = p - (i - 1);
        return live ? ease(clamp((local - .2) / .6)) : local >= .5 ? 1 : 0;
      });
      shots.forEach((shot, i) => {
        shot.style.setProperty('--reveal', reveal[i].toFixed(4));
        shot.style.setProperty('--covered', (reveal[i + 1] ?? 0).toFixed(4));
      });
      blocks.forEach((block, i) => {
        const focus = live ? 1 - clamp(Math.abs(p - i)) : Number(i === current);
        block.style.setProperty('--focus', focus.toFixed(3));
      });
      const from = Math.min(Math.floor(p), projects.length - 1);
      const to = Math.min(from + 1, projects.length - 1);
      // Swap colors in the middle of the wipe so the in-between blend never lingers.
      const mix = ease(clamp(((reveal[to] ?? 0) - .3) / .4)) * 100;
      stage.style.setProperty('--stage-tone',
        `color-mix(in oklch, ${tones[projects[from].tone]}, ${tones[projects[to].tone]} ${mix.toFixed(1)}%)`);
    }

    const schedule = () => { frame ||= requestAnimationFrame(paint); };
    paint();
    addEventListener('scroll', schedule, { passive: true });
    addEventListener('resize', schedule);
    motion.addEventListener('change', schedule);
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener('scroll', schedule);
      removeEventListener('resize', schedule);
      motion.removeEventListener('change', schedule);
    };
  });

  // A clip plays only while motion is on, in the current theme, and for the project on screen:
  // the active tab on the stage or the inline shot in view on narrow screens.
  $effect(() => {
    const root = document.documentElement;
    const videos = [...showcase.querySelectorAll<HTMLVideoElement>('video.clip')];
    const stageFrame = showcase.querySelector('.frame')!;
    const minimumVisible = .35;
    const seen = new Set<Element>();
    let last = -1;

    function sync(current: number, hold: boolean) {
      const live = root.dataset.motion === 'on' && !document.hidden && !hold;
      for (const video of videos) {
        const holder = video.closest('.frame, .inline-shot .shot')!;
        const onStage = holder === stageFrame;
        const mine = Number(video.dataset.index) === current;
        const play = live && seen.has(holder) && video.getClientRects().length > 0 && (!onStage || mine);
        if (play) {
          // A project's clip starts over each time its tab becomes active.
          if (onStage && current !== last) video.currentTime = 0;
          video.muted = true;
          if (video.paused) video.play().catch(() => {});
        } else if (!video.paused) {
          video.pause();
        }
        // Rest the other stage clips on their first frame so each wipes in on its still.
        if (onStage && !mine && video.currentTime) video.currentTime = 0;
      }
      if (live && seen.size) last = current;
    }

    const watch = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting && entry.intersectionRatio >= minimumVisible) seen.add(entry.target);
        else seen.delete(entry.target);
      }
      sync(active, paused);
    }, { threshold: minimumVisible });
    showcase.querySelectorAll('.frame, .inline-shot .shot').forEach(holder => watch.observe(holder));
    const refresh = () => sync(active, paused);
    const settings = new MutationObserver(refresh);
    settings.observe(root, { attributes: true, attributeFilter: ['data-theme', 'data-motion'] });
    const system = matchMedia('(prefers-color-scheme: dark)');
    system.addEventListener('change', refresh);
    document.addEventListener('visibilitychange', refresh);
    const ready = (event: Event) => (event.target as HTMLElement).classList.add('ready');
    videos.forEach(video => video.addEventListener('playing', ready));
    syncClips = sync;
    return () => {
      syncClips = () => {};
      watch.disconnect();
      settings.disconnect();
      system.removeEventListener('change', refresh);
      document.removeEventListener('visibilitychange', refresh);
      videos.forEach(video => {
        video.removeEventListener('playing', ready);
        video.pause();
      });
    };
  });

  $effect(() => syncClips(active, paused));
</script>

{#snippet glyph(path: string, className: string)}
  <svg class={className} viewBox="0 0 24 24" aria-hidden="true"><path d={path} /></svg>
{/snippet}

<!-- Each theme has a still (the clip's first frame) underneath. Inline stills are lazy,
     stage stills warm up near the viewport, and clips load only when played. -->
{#snippet screenshots(shot: string, width: number, index: number, alt: string)}
  {#each ['light', 'dark'] as theme (theme)}
    <span class="shot only-{theme}">
      <img src="/assets/{shot}-{theme}.webp" {alt} {width} height={width * 10 / 16} loading="lazy" decoding="async" />
      <video class="clip" src="/assets/{shot}-{theme}.mp4" data-index={index} {width} height={width * 10 / 16}
        muted loop playsinline disablepictureinpicture preload="none" aria-hidden="true"></video>
    </span>
  {/each}
{/snippet}

{#snippet demoToggle()}
  <IconButton class="ob-inline-icon demo-toggle" label={paused ? 'Play demos' : 'Pause demos'} onclick={() => (paused = !paused)}>
    {#if paused}
      <svg class="toggle-icon" viewBox="0 0 24 24"><path d="M8 5.5v13l10.5-6.5Z" /></svg>
    {:else}
      <svg class="toggle-icon" viewBox="0 0 24 24"><path d="M8.5 5.5v13M15.5 5.5v13" /></svg>
    {/if}
  </IconButton>
{/snippet}

<section class="projects" id="projects" aria-labelledby="projects-title" tabindex="-1">
  <div class="section-head">
    <p class="eyebrow">01 · Projects</p>
    <h2 id="projects-title" tabindex="-1"><SplitText text="Things I've built" /></h2>
    <p>Side projects for my friends, plus the design system that ties them together.</p>
  </div>

  <div class="showcase page" bind:this={showcase}>
    <div class="chapters" bind:this={chapters}>
      {#each projects as project, i (project.id)}
        <article class="chapter" id={project.id} data-tone={project.tone} aria-labelledby="{project.id}-title">
          <p class="eyebrow">{project.eyebrow}</p>
          <h3 id="{project.id}-title">{project.title}</h3>
          <p class="body">{project.body}</p>
          <div class="inline-shot">
            {@render screenshots(project.shot, project.shotWidth, i, project.alt)}
            {@render demoToggle()}
          </div>
          <div class="link">
            <LinkCard href={project.href}><strong>{project.action}</strong> {new URL(project.href).hostname}</LinkCard>
          </div>
        </article>
      {/each}
    </div>

    <div class="stage-col" bind:this={column}>
      <div class="stage">
        <div class="window">
          <div class="chrome">
            <nav class="tabs" aria-label="Projects">
              {#each projects as project, i (project.id)}
                <a class="tab" href="#{project.id}" data-tone={project.tone} aria-current={i === active ? 'true' : undefined}>
                  {@render glyph(project.icon, 'tab-icon')}
                  <span>{project.title}</span>
                </a>
              {/each}
            </nav>
            <div class="toolbar">
              <a class="address" href={projects[active].href} aria-label="Open {projects[active].title} at {new URL(projects[active].href).hostname}">
                <svg class="lock" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 11V8a5 5 0 0 1 10 0v3M6 11h12v9H6Z" /></svg>
                <span class="typed" aria-hidden="true">{typed}<span class={['caret', typing && 'on']}></span></span>
                <svg class="out" viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" /></svg>
              </a>
              {@render demoToggle()}
            </div>
          </div>
          <div class="frame" role="img" aria-label={projects[active].alt}>
            {#each projects as project, i (project.id)}
              <span class="layer" style:z-index={i} style:--reveal={i === 0 ? 1 : 0}>{@render screenshots(project.shot, project.shotWidth, i, '')}</span>
            {/each}
          </div>
        </div>
      </div>
    </div>
  </div>
</section>

<style>
  .projects { padding-block: clamp(64px, 10vw, 128px); }
  .projects h2:focus { outline: none; }
  .projects h2:focus-visible { outline: 3px solid var(--ob-focus); outline-offset: 6px; border-radius: 8px; }

  .showcase {
    display: grid;
    grid-template-columns: minmax(0, .65fr) minmax(0, 1.35fr);
    column-gap: clamp(24px, 3vw, 48px);
    align-items: start;
  }

  .chapter {
    min-height: 78vh;
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: flex-start;
    padding-block: 6vh;
    box-sizing: border-box;
    opacity: calc(.32 + .68 * var(--focus, 1));
  }
  .chapter .eyebrow { color: var(--ob-focus); }
  .chapter h3 {
    position: relative;
    margin: .25em 0 .3em;
    padding-left: .5em;
    font: 800 clamp(2rem, 4vw, 3.3rem)/1 var(--ob-heading);
    letter-spacing: -.025em;
  }
  .chapter h3::before {
    content: "";
    position: absolute;
    left: 0;
    top: .08em;
    bottom: .08em;
    width: .16em;
    border-radius: 99px;
    background: var(--tone);
  }
  .body { max-width: 38ch; margin: 0 0 20px; font-size: 1.08rem; }
  .link { width: min(100%, 22rem); }
  .inline-shot { display: none; }

  /* The sticky column budgets its height so the whole window, browser bar included, stays on screen. */
  .stage-col {
    --pad: clamp(12px, 1.8vw, 24px);
    --chrome: 86px;
    --stage-height: min(720px, calc(100svh - var(--header) - 32px));
    position: sticky;
    top: calc(var(--header) + (100svh - var(--header) - var(--stage-height)) / 2);
  }

  .stage {
    height: var(--stage-height);
    display: grid;
    place-items: center;
    padding: var(--pad);
    border-radius: 32px;
    background: var(--stage-tone, var(--lavender));
    box-sizing: border-box;
  }
  .window {
    width: min(100%, calc((var(--stage-height) - 2 * var(--pad) - var(--chrome)) * 1.6));
    overflow: hidden;
    border: 3px solid var(--ink);
    border-radius: 14px;
    background: var(--ob-surface);
    box-shadow: 8px 8px 0 var(--ink);
  }
  .frame {
    position: relative;
    aspect-ratio: 16 / 10;
    overflow: hidden;
    background: light-dark(#fff, var(--ob-surface));
  }
  .layer {
    position: absolute;
    inset: 0;
    background: inherit;
    transform-origin: 50% 0;
    clip-path: inset(calc((1 - var(--reveal, 0)) * 100%) 0 0 0);
    translate: 0 calc((1 - var(--reveal, 0)) * 8%);
    scale: calc(1 - var(--covered, 0) * .06);
  }
  .layer img {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: contain;
  }
  .shot { position: relative; display: block; }
  .layer .shot { height: 100%; }
  .clip {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: contain;
    opacity: 0;
  }
  /* The still shows until the clip's first frame, which matches it, is actually playing. */
  .clip:global(.ready) { opacity: 1; }
  :global(html:not([data-motion=on])) .clip,
  :global(html:not([data-motion=on])) :global(.demo-toggle) { display: none; }
  .toggle-icon { width: 16px; height: 16px; }
  .toolbar :global(.demo-toggle) { margin-inline-end: -10px; }

  svg { fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }

  /* Browser: each project is a tab and the address bar retypes the live URL. */
  .chrome {
    background: light-dark(color-mix(in oklab, var(--ink) 14%, var(--ob-surface)), color-mix(in oklab, #000 38%, var(--ob-surface)));
  }
  .tabs {
    height: 44px;
    display: flex;
    align-items: flex-end;
    gap: 4px;
    padding: 0 8px;
  }
  .tab {
    position: relative;
    flex: 1 1 0;
    height: 36px;
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
    padding: 0 12px;
    border-radius: 10px 10px 0 0;
    color: var(--ob-muted);
    font: 600 .875rem var(--ob-heading);
    text-decoration: none;
    transition: flex-grow .45s var(--spring), background-color .25s var(--out), color .25s var(--out), translate .3s var(--spring);
  }
  .tab span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .tab::before {
    content: "";
    position: absolute;
    inset: 0 10px auto;
    height: 3px;
    border-radius: 0 0 3px 3px;
    background: var(--tone);
    scale: 0 1;
    transition: scale .35s var(--spring);
  }
  .tab-icon { flex: none; width: 18px; height: 18px; }
  .tab:hover { color: var(--ob-text); background: color-mix(in oklab, var(--ob-surface) 55%, transparent); }
  .tab[aria-current] { flex-grow: 1.45; color: var(--ob-text); background: var(--ob-surface); }
  .tab[aria-current]::before { scale: 1; }
  .tab[aria-current] .tab-icon { color: var(--deep); }
  .tab:focus-visible, .address:focus-visible { outline: 3px solid var(--ob-focus); outline-offset: -3px; }

  .toolbar {
    height: 42px;
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 0 12px;
    background: var(--ob-surface);
    border-bottom: 2px solid color-mix(in oklab, var(--ink) 18%, transparent);
  }
  .address {
    flex: 1;
    min-width: 0;
    height: 28px;
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 0 12px;
    border-radius: 99px;
    background: color-mix(in oklab, var(--ink) 7%, var(--ob-surface));
    color: var(--ob-text);
    font: 500 .85rem var(--ob-body);
    text-decoration: none;
  }
  .lock, .out { flex: none; width: 15px; height: 15px; color: var(--ob-muted); }
  .out { margin-left: auto; transition: translate .3s var(--spring), color .2s; }
  .address:hover .out { translate: 2px -2px; color: var(--ob-text); }
  .typed { overflow: hidden; white-space: nowrap; text-overflow: clip; }
  .caret { display: inline-block; width: 1.5px; height: 1em; margin-left: 1px; vertical-align: -.15em; background: currentColor; opacity: 0; }
  .caret.on { opacity: 1; }

  @media (hover: hover) {
    :global(html[data-motion=on]) .tab:not([aria-current]):hover { translate: 0 -2px; }
    :global(html[data-motion=on]) .tab:hover .tab-icon { animation: wiggle .6s var(--out); }
  }
  :global(html[data-motion=on]) .tab[aria-current] .tab-icon { animation: pop .45s var(--spring); }

  /* Use the existing inline layout when the sticky window has too little height for its media. */
  @media (max-width: 900px), (max-height: 480px) {
    .showcase { grid-template-columns: 1fr; }
    .stage-col { display: none; }
    .chapter { min-height: 0; padding-block: 28px; opacity: 1; }
    .inline-shot {
      position: relative;
      display: block;
      width: 100%;
      margin: 4px 0 20px;
      overflow: hidden;
      border: 3px solid var(--ink);
      border-radius: 14px;
      box-shadow: 6px 6px 0 var(--ink);
      box-sizing: border-box;
    }
    .inline-shot img { display: block; width: 100%; height: auto; }
    .inline-shot :global(.demo-toggle) { position: absolute; right: 4px; bottom: 4px; }
    /* Over a busy screenshot the glyph needs its own chip. The 44px hit target stays the same. */
    .inline-shot :global(.demo-toggle .icon) {
      width: 30px;
      height: 30px;
      border: 2px solid var(--ink);
      border-radius: 50%;
      background: var(--ob-surface);
      box-sizing: border-box;
    }
  }

  @media (width > 900px) and (max-height: 480px) {
    .inline-shot { max-width: max(240px, calc((100svh - var(--header) - 24px) * 1.6)); }
  }
</style>
