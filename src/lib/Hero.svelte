<script lang="ts">
  import { Button, Dialog } from '@chrisjobando/obando-ui/svelte';
  import type { Attachment } from 'svelte/attachments';
  import { animateCharacter } from './character';
  import SplitText from './SplitText.svelte';
  import { scrollToTarget } from './smooth-scroll';

  let resumeOpen = $state(false);
  let resumeStatus = $state<'loading' | 'ready' | 'error'>('loading');
  let resumeAttempt = $state(0);
  let resumeTrigger: HTMLElement | undefined;

  function showResume(event: MouseEvent) {
    resumeTrigger = event.currentTarget as HTMLElement;
    resumeStatus = 'loading';
    resumeOpen = true;
  }

  function retryResume(event: MouseEvent) {
    // Keep focus in the modal when the retry button is removed.
    (event.currentTarget as HTMLElement).closest('dialog')
      ?.querySelector<HTMLButtonElement>('.ob-dialog-heading button')?.focus();
    resumeStatus = 'loading';
    resumeAttempt++;
  }

  // The conditional content owns the page lock for exactly the modal's lifetime.
  const lockResumePage: Attachment<HTMLElement> = () => {
    const properties = ['overflow', 'overflow-x', 'overflow-y'];
    const saved = [document.documentElement, document.body].map(node => ({
      node,
      declarations: Array.from(node.style).filter(property => properties.includes(property))
        .map(property => ({
          property,
          value: node.style.getPropertyValue(property),
          priority: node.style.getPropertyPriority(property)
        }))
    }));
    for (const { node } of saved) node.style.setProperty('overflow', 'hidden', 'important');
    return () => {
      for (const { node, declarations } of saved) {
        for (const property of properties) node.style.removeProperty(property);
        for (const { property, value, priority } of declarations) {
          node.style.setProperty(property, value, priority);
        }
      }
      const trigger = resumeTrigger;
      queueMicrotask(() => {
        if (!resumeOpen && trigger?.isConnected) trigger.focus({ preventScroll: true });
      });
    };
  };

  const loadResume: Attachment<HTMLIFrameElement> = frame => {
    let resumeDocument: Document | null = null;
    const escape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopPropagation();
      resumeOpen = false;
    };
    const timeout = setTimeout(() => { resumeStatus = 'error'; }, 15000);
    const loaded = () => {
      clearTimeout(timeout);
      resumeDocument?.removeEventListener('keydown', escape, true);
      resumeDocument = frame.contentDocument;
      // Frame keyboard events do not bubble into the parent document.
      resumeDocument?.addEventListener('keydown', escape, true);
      if (!resumeDocument?.querySelector('#resume-content')) {
        console.error('Resume viewer: /resume/ did not contain #resume-content.');
        resumeStatus = 'error';
        return;
      }
      resumeStatus = 'ready';
    };
    const failed = () => {
      clearTimeout(timeout);
      console.error('Resume viewer: /resume/ failed to load.');
      resumeStatus = 'error';
    };
    frame.addEventListener('load', loaded);
    frame.addEventListener('error', failed);
    return () => {
      clearTimeout(timeout);
      frame.removeEventListener('load', loaded);
      frame.removeEventListener('error', failed);
      resumeDocument?.removeEventListener('keydown', escape, true);
    };
  };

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
      <Button variant="secondary" class="meet" aria-haspopup="dialog" onclick={showResume}>
        <span class="badge" aria-hidden="true">
          <svg class="resume-icon" viewBox="0 0 24 24"><path d="M14 3H6v18h12V7l-4-4ZM14 3v5h4M9 12h6M9 16h6" /></svg>
        </span>
        View resume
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
  </div>
</section>

<div class="resume-viewer">
  <Dialog title="Resume · Christopher Obando" bind:open={resumeOpen}
    oncancel={event => { event.preventDefault(); resumeOpen = false; }}>
    {#if resumeOpen}
      <div class="resume-document" {@attach lockResumePage}>
        <div class={resumeStatus === 'ready' ? 'sr-only' : 'resume-feedback'} role="status" aria-live="polite">
          {#if resumeStatus === 'loading'}
            Loading resume…
          {:else if resumeStatus === 'error'}
            Resume could not load.
          {:else}
            Resume ready.
          {/if}
        </div>
        {#if resumeStatus === 'error'}
          <div class="resume-retry">
            <Button variant="secondary" onclick={retryResume}>Try again</Button>
          </div>
        {/if}
        {#key resumeAttempt}
          <iframe class="resume-frame" title="Christopher Obando’s resume" src="/resume/"
            hidden={resumeStatus === 'error'} {@attach loadResume}></iframe>
        {/key}
      </div>
    {/if}
  </Dialog>
</div>

<style>
  .resume-viewer :global(.ob-dialog) {
    color-scheme: inherit;
    box-sizing: border-box;
    width: min(900px, 92vw);
    max-width: 92vw;
    height: 90dvh;
    max-height: 90dvh;
    padding: 0;
    overflow: hidden;
    color: var(--ob-text);
    background: var(--ob-bg);
  }
  .resume-viewer :global(.ob-dialog[open]) { display: flex; flex-direction: column; }
  .resume-viewer :global(.ob-dialog-heading) {
    flex: none;
    margin: 0;
    padding: 16px 20px;
    gap: 12px;
    background: var(--ob-bg);
    border-bottom: 1px solid var(--ob-surface-line);
  }
  .resume-viewer :global(.ob-dialog-heading h2) { min-width: 0; margin: 0; font-size: 1.1rem; overflow-wrap: anywhere; }
  .resume-viewer :global(.ob-dialog-heading .ob-button) { flex-shrink: 0; min-height: 44px; }
  .resume-document { display: flex; flex-direction: column; flex: 1; min-height: 0; min-width: 0; }
  .resume-feedback { flex: none; padding: 8px 20px; color: var(--ob-muted); font-size: .875rem; }
  .resume-retry { padding: 0 20px 20px; overflow: auto; }
  .resume-frame { flex: 1; min-height: 0; width: 100%; border: 0; background: white; color-scheme: light; }
  .resume-frame[hidden] { display: none; }
  @media (max-width: 650px) {
    .resume-viewer :global(.ob-dialog) {
      width: 100%;
      max-width: 100%;
      height: 100dvh;
      max-height: 100dvh;
      margin: 0;
      border: 0;
      border-radius: 0;
    }
    .resume-viewer :global(.ob-dialog-heading) {
      padding: max(12px, env(safe-area-inset-top)) max(12px, env(safe-area-inset-right)) 12px max(12px, env(safe-area-inset-left));
    }
    .resume-feedback { padding-inline: 12px; }
    .resume-retry { padding-inline: 12px; }
    .resume-document { padding-bottom: env(safe-area-inset-bottom); }
  }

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

  /* The secondary action matches the CTA's size, led by a document badge. */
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
  .resume-icon {
    width: 24px;
    height: 24px;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.8;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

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

  @media (max-width: 900px) {
    .hero { grid-template-columns: 1fr; min-height: 0; }
    .art { max-width: 360px; }
  }
</style>
