<script lang="ts">
  import { onMount } from 'svelte';
  import { fromAction } from 'svelte/attachments';
  import { refinedHybrid } from '@chrisjobando/obando-ui/refined';
  import { smoothAnchors } from '#lib/smooth-scroll.ts';
  import { touchPlay } from '#lib/touch-play.ts';
  import SiteHeader from '#lib/SiteHeader.svelte';
  import Hero from '#lib/Hero.svelte';
  import Showcase from '#lib/Showcase.svelte';
  import Work from '#lib/Work.svelte';
  import About from '#lib/About.svelte';

  onMount(smoothAnchors);
  onMount(touchPlay);
</script>

<svelte:head>
  <title>Chris Obando · Software engineer</title>
  <meta name="description" content="Chris Obando is a software engineer at Microsoft who builds thoughtful, playful software and uses it for social good." />
  <link rel="canonical" href="https://chrisobando.dev/" />
  <meta property="og:type" content="website" />
  <meta property="og:url" content="https://chrisobando.dev/" />
  <meta property="og:title" content="Chris Obando · Software engineer" />
  <meta property="og:description" content="Chris Obando is a software engineer at Microsoft who builds thoughtful, playful software and uses it for social good." />
  <meta property="og:image" content="https://chrisobando.dev/assets/social.jpg" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta property="og:image:alt" content="Chris Obando's homepage: an illustration of Chris waving next to his name and tagline" />
  <meta name="twitter:card" content="summary_large_image" />
</svelte:head>

<a class="skip" href="#main">Skip to content</a>
<SiteHeader />
<main id="main" class="ob-honeycomb" tabindex="-1" {@attach fromAction(refinedHybrid)}>
  <Hero />
  <Showcase />
  <Work />
  <About />
</main>

<style>
  .skip {
    position: fixed;
    top: 10px;
    left: 10px;
    z-index: 100;
    padding: 10px 14px;
    border-radius: 10px;
    background: var(--ob-surface);
    color: var(--ob-text);
    translate: 0 -160%;
  }
  .skip:focus-visible { translate: 0; }
  main:focus { outline: none; }
</style>
