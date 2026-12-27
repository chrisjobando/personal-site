<script lang="ts">
  import { Button } from '@chrisjobando/obando-ui/svelte';
  import type { Attachment } from 'svelte/attachments';
  import { animateCharacter } from './character';
  import SplitText from './SplitText.svelte';
  import { scrollToTarget } from './smooth-scroll';

  const greetings = ['¡Hola!', 'Hi there!', 'Thanks for stopping by.', 'Scroll down for the fun stuff.'];
  let greeting = $state(-1);
  let live = $state(false);
  let character: ReturnType<typeof animateCharacter> | undefined;

  // The still doubles as the texture, so the animation starts once it has decoded.
  const animate: Attachment<HTMLElement> = figure => {
    const still = figure.querySelector('img')!;
    const canvas = figure.querySelector('canvas')!;
    let attached = true;
    still.decode().then(() => {
      if (attached) character = animateCharacter(canvas, still, value => (live = value));
    }, () => {});
    return () => {
      attached = false;
      character?.destroy();
      character = undefined;
    };
  };

  function jump(id: string) {
    const target = document.getElementById(id);
    if (target) scrollToTarget(target, target.querySelector<HTMLElement>('h2') ?? target);
  }

  function wave() {
    greeting = (greeting + 1) % greetings.length;
    character?.wave();
  }
</script>

<section class="hero page" id="top" aria-labelledby="hero-name" tabindex="-1">
  <div class="copy">
    <p class="hello">Hola, I'm</p>
    <h1 id="hero-name" class="name"><SplitText text="Christopher Obando" rise /></h1>
    <p class="tagline">
      A software engineer with a strong passion for
      <span class="marker">social good<svg viewBox="0 0 200 14" preserveAspectRatio="none" aria-hidden="true"
          ><path pathLength="1" d="M3 9.5C42 4 84 3.5 122 6.5S180 11 197 6" /></svg
        ></span>.
    </p>
    <p class="intro">
      I build the tools my team uses to evaluate Copilot at Microsoft. After hours I make small apps for my friends
      and keep growing my own design system.
    </p>
    <div class="actions">
      <Button class="cta" onclick={() => jump('projects')}>
        See what I've built
        <svg class="arrow" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M6 13l6 6 6-6" /></svg>
      </Button>
      <Button variant="secondary" class="meet" onclick={() => jump('about')}>
        <span class="badge" aria-hidden="true"
          ><svg class="hand" viewBox="0 0 24 24"
            ><path d="M8 13V6.5a1.5 1.5 0 0 1 3 0V12M11 11.5V5a1.5 1.5 0 0 1 3 0v6.5M14 11.5V6a1.5 1.5 0 0 1 3 0v6.5M17 11a1.5 1.5 0 0 1 3 0v3.5a7 7 0 0 1-7 7h-.5a6.5 6.5 0 0 1-5.1-2.5l-3-3.8a1.6 1.6 0 0 1 2.5-2L8 15" /><path
              d="M4.5 7.5a5 5 0 0 1 1.8-3.2M2.5 6a8 8 0 0 1 2.2-3.6" /></svg
          ></span>
        Who I am
      </Button>
    </div>
  </div>
  <div class="art">
    <div class="lens" aria-hidden="true"></div>
    <button class="wave" type="button" aria-describedby="bubble" onclick={wave}>
      <span class="cutout"
        ><span class="figure" {@attach animate}
          ><img class={['still', live && 'hidden']} src="/assets/character.webp" alt="Illustration of Christopher waving, wearing a red striped shirt, with tattoos on both arms" width="1920" height="1920" fetchpriority="high" /><canvas
            class={['motion', live && 'live']}
            aria-hidden="true"
          ></canvas></span
        ></span
      >
      <span class="sr-only">Wave back</span>
    </button>
    <p class={['bubble', greeting >= 0 && 'spoken']} id="bubble" aria-live="polite">
      {greeting < 0 ? '' : greetings[greeting]}
      <svg class="bubble-tail" viewBox="0 0 40 20" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 2 Q12 7 39 14 Q15 18 0 18" />
      </svg>
    </p>
    <p class="credit">Illustration by me</p>
  </div>
</section>

<style>
  .hero {
    display: grid;
    grid-template-columns: minmax(0, 1.1fr) minmax(0, .9fr);
    align-items: center;
    gap: clamp(24px, 4vw, 64px);
    min-height: min(860px, calc(100svh - var(--header) - 48px));
    padding-block: clamp(32px, 6vh, 72px);
    box-sizing: border-box;
  }

  .hello {
    margin: 0;
    color: var(--ob-focus);
    font: 600 clamp(1.25rem, 2vw, 1.6rem) var(--ob-heading);
  }

  .name {
    margin: .08em 0 .3em;
    font: 800 clamp(3.2rem, 8.4vw, 7.4rem)/.92 var(--ob-heading);
    letter-spacing: -.035em;
  }

  .tagline {
    max-width: 22ch;
    margin: 0 0 .8em;
    font: 500 clamp(1.35rem, 2.5vw, 2rem)/1.3 var(--ob-heading);
  }

  .marker { position: relative; white-space: nowrap; }
  .marker svg {
    position: absolute;
    left: -.04em;
    top: calc(100% - .06em);
    width: calc(100% + .08em);
    height: .3em;
    overflow: visible;
  }
  .marker path {
    fill: none;
    stroke: light-dark(var(--red), #ff7b70);
    stroke-width: 4px;
    stroke-linecap: round;
    vector-effect: non-scaling-stroke;
    stroke-dasharray: 1;
  }
  :global(html[data-motion=on]) .marker path { animation: draw .9s var(--out) .75s backwards; }

  .intro { max-width: 46ch; margin: 0; color: var(--ob-muted); font-size: 1.12rem; }

  .actions { display: flex; flex-wrap: wrap; align-items: center; gap: 16px; margin-top: 36px; }
  /* Obando UI has one Button size. The hero CTA needs more presence, so it gets a site-level size and the brand red. */
  .actions :global(.ob-button.cta) {
    --ob-accent: var(--red);
    --ob-on-accent: var(--cream);
    --ob-edge: var(--red-deep);
    min-height: 58px;
    padding: 14px 26px 14px 30px;
    border-color: var(--red);
    border-radius: 999px;
    font: 700 1.15rem/1.2 var(--ob-heading);
  }
  .arrow {
    width: 20px;
    height: 20px;
    margin-left: 10px;
    vertical-align: -4px;
    fill: none;
    stroke: currentColor;
    stroke-width: 2.6;
    stroke-linecap: round;
    stroke-linejoin: round;
    transition: translate .35s var(--spring);
  }
  @media (hover: hover) {
    :global(html[data-motion=on] .actions .ob-button.cta:hover .arrow) { translate: 0 3px; }
  }
  /* After the name settles, the arrow bobs twice to point the way down. */
  :global(html[data-motion=on]) .arrow { animation: nudge 1s var(--out) 1.6s 2; }
  @keyframes nudge { 30% { translate: 0 5px; } 60% { translate: 0 -1px; } }

  /* The secondary action matches the CTA's size as an outlined pill, led by a waving hand. */
  .actions :global(.ob-button.meet) {
    --ob-button-tint: color-mix(in oklab, var(--ob-focus) 16%, transparent);
    min-height: 58px;
    padding: 7px 26px 7px 7px;
    border: 2px solid var(--ob-focus);
    border-radius: 999px;
    color: var(--ob-text);
    font: 700 1.15rem/1.2 var(--ob-heading);
  }
  .actions :global(.ob-button.meet > span) { display: inline-flex; align-items: center; gap: 12px; }
  .badge {
    display: grid;
    place-items: center;
    width: 40px;
    height: 40px;
    border-radius: 50%;
    background: var(--lavender);
    color: var(--ink);
  }
  .hand {
    width: 24px;
    height: 24px;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.9;
    stroke-linecap: round;
    stroke-linejoin: round;
    transform-origin: 60% 90%;
  }
  @media (hover: hover) {
    :global(html[data-motion=on] .actions .ob-button.meet:hover) .hand { animation: hello .9s var(--out); }
  }
  :global(html[data-motion=on] .actions .ob-button.meet[data-play]) .hand { animation: hello .9s var(--out); }
  @keyframes hello { 20% { rotate: 16deg; } 40% { rotate: -10deg; } 60% { rotate: 14deg; } 80% { rotate: -4deg; } }

  .art {
    --ring: clamp(10px, 1.6vw, 18px);
    container-type: inline-size;
    position: relative;
    justify-self: center;
    width: 100%;
    max-width: 560px;
    aspect-ratio: 1;
    display: grid;
    place-items: center;
  }
  .lens {
    position: absolute;
    inset: 10% 5% 3% 5%;
    border-radius: 50%;
    background: var(--sky);
    border: var(--ring) solid var(--tan);
  }
  /* Below the lens's middle, the art is cut to the inside of the ring so the shirt sits in the window.
     The head and raised hand still break out over the top. The cut stays put while the art waves.
     The art is square, so cqw sizes both radii; Chromium rejects % mixed with px in a gradient size. */
  .cutout {
    display: block;
    mask:
      linear-gradient(#000 0 0) top / 100% 53.5% no-repeat,
      radial-gradient(calc(45cqw - var(--ring)) calc(43.5cqw - var(--ring)) at 50% 53.5%, #000 99.4%, transparent) no-repeat;
  }
  .wave {
    position: relative;
    z-index: 1;
    width: 100%;
    padding: 0;
    border: 0;
    border-radius: 50%;
    background: none;
    cursor: pointer;
  }
  .wave:focus-visible { outline: 3px solid var(--ob-focus); outline-offset: -4%; }
  .figure { position: relative; display: block; translate: 0 4%; }
  .still { display: block; width: 100%; height: auto; }
  .still.hidden { visibility: hidden; }
  /* The canvas reaches 96 source pixels above the art (character.ts HEADROOM) so the raised
     fingertips have room mid-wave. That stays inside the 4% shift, so the cutout never clips them. */
  .motion {
    position: absolute;
    left: 0;
    bottom: 0;
    width: 100%;
    aspect-ratio: 3000 / 3096;
    visibility: hidden;
  }
  .motion.live { visibility: visible; }

  .bubble {
    position: absolute;
    z-index: 2;
    /* The face starts around a third of the way across the art. Leave room on its left
       and aim the tail at the near edge of the mouth, including the figure's 4% shift. */
    right: 68%;
    top: 29%;
    box-sizing: border-box;
    max-width: 30%;
    margin: 0;
    padding: clamp(5px, 1.8cqw, 10px) clamp(6px, 2.4cqw, 14px);
    border: 2px solid var(--ob-text);
    border-radius: 12px;
    background: var(--ob-surface);
    color: var(--ob-text);
    font: 700 clamp(.8125rem, 3.6cqw, 1.1rem)/1.2 var(--ob-heading);
    overflow-wrap: anywhere;
    box-shadow: 4px 4px 0 var(--ob-text);
    pointer-events: none;
    transform-origin: 100% 0;
  }
  /* Keep the initially empty live region mounted and available to assistive technology. */
  .bubble:not(.spoken) { opacity: 0; }
  :global(html[data-motion=on]) .bubble.spoken { animation: pop .45s var(--spring); }
  .bubble-tail {
    position: absolute;
    left: 100%;
    top: clamp(5px, 1.2cqw, 7px);
    width: 4cqw;
    height: clamp(6px, 2cqw, 11px);
    overflow: visible;
    fill: var(--ob-surface);
    stroke: var(--ob-text);
    stroke-width: 2px;
    stroke-linejoin: round;
  }
  .bubble-tail path { vector-effect: non-scaling-stroke; }

  .credit {
    position: absolute;
    right: 4%;
    bottom: -4px;
    margin: 0;
    color: var(--ob-muted);
    font-size: .85rem;
    font-style: italic;
  }

  @media (max-width: 900px) {
    .hero { grid-template-columns: 1fr; min-height: 0; }
    .art { max-width: 360px; }
  }
</style>
