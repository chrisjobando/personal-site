<script lang="ts">
  import { untrack } from 'svelte';
  import { LinkCard } from '@chrisjobando/obando-ui/svelte';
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
      image: '/assets/mcdeck.jpg',
      alt: 'MC Deck Builder card browser with search, filters and a grid of cards',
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
      image: '/assets/pokedrafter.jpg',
      alt: 'PokeDrafter landing page explaining private drafts with friends',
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
      image: '/assets/obandoui.jpg',
      alt: 'Obando UI component guide listing inputs and actions',
      icon: 'M3 9h7v3.5a3.5 3.5 0 0 1-7 0ZM14 9h7v3.5a3.5 3.5 0 0 1-7 0ZM10 10.5a3 3 0 0 1 4 0M3 9 2 8M21 9l1-1'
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
  let chapters: HTMLElement;
  let column: HTMLElement;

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
    const target = addressOf(projects[active].href);
    if (untrack(() => typed) === target) return;
    if (document.documentElement.dataset.motion !== 'on') {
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
    const shots = [...column.querySelectorAll<HTMLElement>('.frame img')];
    const stage = column.querySelector<HTMLElement>('.stage')!;
    const wide = matchMedia('(min-width: 901px)');
    let frame = 0;

    function paint() {
      frame = 0;
      const p = progress(blocks);
      active = Math.round(p);
      if (!wide.matches) return;
      const live = document.documentElement.dataset.motion === 'on';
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
        const focus = live ? 1 - clamp(Math.abs(p - i)) : Number(i === active);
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
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener('scroll', schedule);
      removeEventListener('resize', schedule);
    };
  });
</script>

{#snippet glyph(path: string, className: string)}
  <svg class={className} viewBox="0 0 24 24" aria-hidden="true"><path d={path} /></svg>
{/snippet}

<section class="projects" id="projects" aria-labelledby="projects-title">
  <div class="section-head">
    <p class="eyebrow">01 · Projects</p>
    <h2 id="projects-title" tabindex="-1"><SplitText text="Things I've built" /></h2>
    <p>Side projects for my friends, plus the design system that ties them together.</p>
  </div>

  <div class="showcase page">
    <div class="chapters" bind:this={chapters}>
      {#each projects as project (project.id)}
        <article class="chapter" id={project.id} data-tone={project.tone} aria-labelledby="{project.id}-title">
          <p class="eyebrow">{project.eyebrow}</p>
          <h3 id="{project.id}-title">{project.title}</h3>
          <p class="body">{project.body}</p>
          <img class="inline-shot" src={project.image} alt={project.alt} width="1280" height="800" loading="lazy" />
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
            </div>
          </div>
          <div class="frame" role="img" aria-label={projects[active].alt}>
            {#each projects as project, i (project.id)}
              <img src={project.image} alt="" width="1280" height="800" style:z-index={i} style:--reveal={i === 0 ? 1 : 0} />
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
    grid-template-columns: minmax(0, .8fr) minmax(0, 1.2fr);
    column-gap: clamp(24px, 4vw, 64px);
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
    --pad: clamp(18px, 2.6vw, 36px);
    --chrome: 86px;
    --stage-height: min(560px, calc(100svh - var(--header) - 64px));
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
    background: #fff;
  }
  .frame img {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
    object-position: top;
    transform-origin: 50% 0;
    clip-path: inset(calc((1 - var(--reveal, 0)) * 100%) 0 0 0);
    translate: 0 calc((1 - var(--reveal, 0)) * 8%);
    scale: calc(1 - var(--covered, 0) * .06);
  }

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

  @media (max-width: 900px) {
    .showcase { grid-template-columns: 1fr; }
    .stage-col { display: none; }
    .chapter { min-height: 0; padding-block: 28px; opacity: 1; }
    .inline-shot {
      display: block;
      width: 100%;
      height: auto;
      margin: 4px 0 20px;
      border: 3px solid var(--ink);
      border-radius: 14px;
      box-shadow: 6px 6px 0 var(--ink);
      box-sizing: border-box;
    }
  }
</style>
