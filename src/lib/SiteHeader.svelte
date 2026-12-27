<script lang="ts">
  import { flushSync } from 'svelte';
  import { IconButton, TopNav } from '@chrisjobando/obando-ui/svelte';
  import lightLogo from '@chrisjobando/obando-ui/brand/glasses-light.svg';
  import darkLogo from '@chrisjobando/obando-ui/brand/glasses-dark.svg';
  import { GLIDE_END } from './smooth-scroll';

  const items = [
    { label: 'Projects', href: '#projects' },
    { label: 'Work', href: '#work' },
    { label: 'About', href: '#about' }
  ];
  let current = $state('');
  let dark = $state(false);
  let turned = $state(false);
  const reduceMotion = '(prefers-reduced-motion: reduce)';
  let pendingTheme: 'light' | 'dark' | undefined;
  let activeTransition: ViewTransition | undefined;
  let pinned = false;
  let pinTimer = 0;
  let release = () => {};

  // A saved choice wins; otherwise the page follows the system setting.
  $effect(() => {
    const root = document.documentElement;
    const system = matchMedia('(prefers-color-scheme: dark)');
    const read = () => { dark = root.dataset.theme ? root.dataset.theme === 'dark' : system.matches; };
    read();
    system.addEventListener('change', read);
    return () => system.removeEventListener('change', read);
  });

  $effect(() => {
    const reduce = matchMedia(reduceMotion);
    const onChange = (event: MediaQueryListEvent) => {
      if (event.matches) activeTransition?.skipTransition();
    };
    reduce.addEventListener('change', onChange);
    return () => {
      reduce.removeEventListener('change', onChange);
      pendingTheme = undefined;
      activeTransition?.skipTransition();
    };
  });

  function toggleTheme() {
    const root = document.documentElement;
    const theme = (pendingTheme ?? (dark ? 'dark' : 'light')) === 'dark' ? 'light' : 'dark';
    const applyTheme = () => {
      pendingTheme = undefined;
      root.dataset.theme = theme;
      try { localStorage.setItem('theme', theme); } catch {}
      dark = theme === 'dark';
      turned = true;
    };

    activeTransition?.skipTransition();
    if (typeof document.startViewTransition !== 'function' || root.dataset.motion !== 'on' || matchMedia(reduceMotion).matches) {
      applyTheme();
      return;
    }

    pendingTheme = theme;
    root.dataset.themeSwipe = '';
    const transition = document.startViewTransition(() => {
      // Skipping the animation does not cancel its update callback.
      if (activeTransition === transition && pendingTheme === theme) flushSync(applyTheme);
    });
    activeTransition = transition;

    const cleanup = () => {
      if (activeTransition !== transition) return;
      activeTransition = undefined;
      delete root.dataset.themeSwipe;
    };
    void transition.finished.then(cleanup, cleanup);
    void transition.ready.catch(() => {});
  }

  $effect(() => {
    const sections = items.map(item => document.querySelector<HTMLElement>(item.href)).filter(el => el !== null);
    const visible = new Set<string>();
    const settle = () => { current = items.find(item => visible.has(item.href))?.href ?? ''; };
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) visible.add(`#${entry.target.id}`);
        else visible.delete(`#${entry.target.id}`);
      }
      if (!pinned) settle();
    }, { rootMargin: '-40% 0px -55% 0px' });
    sections.forEach(section => observer.observe(section));
    // The sections passed on the way stay unmarked. Let go a moment after the jump ends,
    // once the observer has seen where it landed.
    const onGlideEnd = () => {
      clearTimeout(pinTimer);
      pinTimer = window.setTimeout(() => { pinned = false; settle(); }, 120);
    };
    release = onGlideEnd;
    addEventListener(GLIDE_END, onGlideEnd);
    return () => {
      observer.disconnect();
      removeEventListener(GLIDE_END, onGlideEnd);
      clearTimeout(pinTimer);
    };
  });

  // A header link moves the line straight to its section instead of through each one on the way.
  function navigate(item: { href: string }) {
    pinned = true;
    current = item.href;
    clearTimeout(pinTimer);
    // Clicking the section already in view doesn't scroll, so nothing would end the jump.
    pinTimer = window.setTimeout(release, 1200);
  }
</script>

<header class="site-header">
  <a class="brand" href="#top" aria-label="Christopher Obando, home">
    <span class="glasses">
      <img class="logo light" src={lightLogo} alt="" width="120" height="52" />
      <img class="logo dark" src={darkLogo} alt="" width="120" height="52" />
    </span>
    <span class="name">Christopher Obando</span>
  </a>
  <div class="end">
    <div class="nav">
      <TopNav label="Sections" {items} {current} onnavigate={navigate} />
    </div>
    <IconButton class="theme" label={dark ? 'Use light theme' : 'Use dark theme'} data-turned={turned || undefined} onclick={toggleTheme}>
      <svg class="sun" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" /></svg>
      <svg class="moon" viewBox="0 0 24 24"><path d="M21 13A9 9 0 0 1 11 3a9 9 0 1 0 10 10Z" /></svg>
    </IconButton>
  </div>
</header>

<style>
  .site-header {
    position: sticky;
    top: 0;
    z-index: 20;
    height: var(--header);
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    padding-inline: max(var(--gutter), calc((100% - 1200px) / 2));
    background: var(--ob-bg);
    border-bottom: 1px solid var(--ob-surface-line);
  }

  .brand {
    display: inline-flex;
    align-items: center;
    gap: 12px;
    min-height: 44px;
    color: var(--ob-text);
    text-decoration: none;
    font: 700 1.05rem var(--ob-heading);
    border-radius: 8px;
  }

  .glasses { display: grid; transform-origin: 50% 60%; }
  .logo { width: 56px; height: auto; }
  .logo.dark { display: none; }
  :global(html[data-theme=dark]) .logo.light { display: none; }
  :global(html[data-theme=dark]) .logo.dark { display: block; }

  /* The theme button shows the theme it switches to. CSS picks the icon so the prerendered page is right before scripts run. */
  .end { display: flex; align-items: center; gap: 12px; }
  .end :global(.theme svg) {
    width: 22px;
    height: 22px;
    fill: none;
    stroke: currentColor;
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .end :global(.theme .sun) { display: none; }
  :global(html[data-theme=dark]) .end :global(.theme .sun) { display: block; }
  :global(html[data-theme=dark]) .end :global(.theme .moon) { display: none; }
  :global(html[data-motion=on]) .end :global(.theme[data-turned] svg) { animation: turn .5s var(--spring); }
  @keyframes turn { from { rotate: -90deg; scale: .4; opacity: 0; } }

  @media (prefers-color-scheme: dark) {
    :global(html:not([data-theme=light])) .logo.light { display: none; }
    :global(html:not([data-theme=light])) .logo.dark { display: block; }
    :global(html:not([data-theme=light])) .end :global(.theme .sun) { display: block; }
    :global(html:not([data-theme=light])) .end :global(.theme .moon) { display: none; }
  }

  .nav { width: clamp(15rem, 30vw, 20rem); }

  /* TopNav keeps its current-section underline. The labels use the site's heading type at full contrast. */
  .nav :global(.ob-links a) { color: var(--ob-text); font: 600 1rem/1.3 var(--ob-heading); }
  .nav :global(.ob-links a[aria-current=page]) { color: var(--ob-focus); font-weight: 700; }

  /* Rolling label: a text-shadow copy waits one line below. The clip moves opposite the label,
     so the visible window stays put while the copy rolls up into it. */
  .nav :global(.ob-links a > span) {
    display: block;
    padding-bottom: 1.3em;
    margin-bottom: -1.3em;
    clip-path: inset(0 0 1.3em);
    text-shadow: 0 1.3em;
    transition: translate .4s var(--out), clip-path .4s var(--out);
  }

  @media (hover: hover) {
    :global(html[data-motion=on]) .nav :global(.ob-links a:is(:hover, :focus-visible) > span) {
      translate: 0 -1.3em;
      clip-path: inset(1.3em 0 0);
    }
    :global(html[data-motion=on]) .brand:hover .glasses { animation: adjust .7s var(--spring); }
  }
  :global(html[data-motion=on]) .brand:global([data-play]) .glasses { animation: adjust .7s var(--spring); }

  @keyframes adjust { 30% { rotate: -9deg; translate: 0 -3px; } 60% { rotate: 5deg; } }

  @media (max-width: 640px) {
    .site-header { gap: 8px; }
    .brand { flex: none; }
    .brand .name { display: none; }
    .logo { width: 44px; }
    .end { flex: 1 1 auto; min-width: 0; justify-content: flex-end; gap: 4px; }
    .nav { flex: 0 1 17rem; width: auto; min-width: 0; }
  }
  @media (max-width: 340px) {
    .nav :global(.ob-links a) { font-size: .875rem; }
  }
</style>
