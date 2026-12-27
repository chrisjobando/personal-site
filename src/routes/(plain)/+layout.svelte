<script lang="ts">
  import type { Snippet } from 'svelte';
  import lightLogo from '@chrisjobando/obando-ui/brand/glasses-light.svg';
  import darkLogo from '@chrisjobando/obando-ui/brand/glasses-dark.svg';

  let { children }: { children: Snippet } = $props();
</script>

<header class="plain-header">
  <a class="brand" href="/">
    <img class="logo light" src={lightLogo} alt="" width="120" height="52" />
    <img class="logo dark" src={darkLogo} alt="" width="120" height="52" />
    <span>Christopher Obando</span>
  </a>
</header>
<main class="plain ob-honeycomb">
  <div class="note">
    {@render children()}
  </div>
</main>

<style>
  .plain-header {
    height: var(--header);
    display: flex;
    align-items: center;
    padding-inline: max(var(--gutter), calc((100% - 1200px) / 2));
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
  .logo { width: 56px; height: auto; }
  .logo.dark { display: none; }
  :global(html[data-theme=dark]) .logo.light { display: none; }
  :global(html[data-theme=dark]) .logo.dark { display: block; }
  @media (prefers-color-scheme: dark) {
    :global(html:not([data-theme=light])) .logo.light { display: none; }
    :global(html:not([data-theme=light])) .logo.dark { display: block; }
  }

  .plain {
    min-height: calc(100svh - var(--header) - 1px);
    display: grid;
    align-content: center;
    padding-block: clamp(48px, 10vw, 120px);
    box-sizing: border-box;
  }
  .note { width: min(40rem, var(--page)); margin-inline: auto; }
  .note :global(h1) {
    margin: .15em 0 .3em;
    font: 800 clamp(2.4rem, 6vw, 4rem)/.98 var(--ob-heading);
    letter-spacing: -.03em;
  }
  .note :global(h1 + p) { max-width: 46ch; margin: 0 0 28px; color: var(--ob-muted); font-size: 1.12rem; }
  .note :global(.links) { display: grid; gap: 12px; width: min(100%, 22rem); }
</style>
