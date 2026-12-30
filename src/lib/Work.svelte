<script lang="ts">
  import SplitText from './SplitText.svelte';

  const stats = [
    {
      tone: 'lavender',
      icon: 'M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
      before: '',
      count: 150,
      after: '+',
      title: 'Copilot scenarios kept current',
      body: 'I built a scheduler that runs AI-graded browser tests across cloud machines, plus a dashboard my team and teams in China and India now use.'
    },
    {
      tone: 'tan',
      icon: 'meter',
      before: '~',
      count: 51,
      after: '%',
      title: 'Faster first interaction on Lists Home',
      body: 'For about a million people a month, I cut the 95th-percentile time to first interaction by reducing redraws and loading favorite lists ahead of time.'
    },
    {
      tone: 'sky',
      icon: 'legacy',
      before: '',
      count: 6,
      after: ' weeks',
      title: 'To ship OneDrive Digital Legacy',
      body: 'I led the front end so people can give a trusted contact emergency access, through privacy, security and multi-country legal review.'
    }
  ];

  // Counts up once when a number scrolls into view. Without motion the final number stays put.
  function countUp(node: HTMLElement) {
    const end = Number(node.dataset.count);
    const root = document.documentElement;
    let frame = 0;
    const observer = new IntersectionObserver(entries => {
      if (!entries[0].isIntersecting) return;
      observer.disconnect();
      if (root.dataset.motion !== 'on') return;
      const start = performance.now();
      const tick = (now: number) => {
        const t = root.dataset.motion === 'on' ? Math.max(0, Math.min(1, (now - start) / 1100)) : 1;
        node.textContent = String(Math.round(end * (1 - Math.pow(1 - t, 4))));
        if (t < 1) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    }, { threshold: .7 });
    observer.observe(node);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }
</script>

<section class="work" id="work" aria-labelledby="work-title" tabindex="-1">
  <div class="section-head">
    <p class="eyebrow">02 · Work</p>
    <h2 id="work-title"><SplitText text="At Microsoft" /></h2>
    <p>Full-stack work across Copilot, OneDrive, SharePoint and Microsoft Lists.</p>
  </div>
  <div class="stats page">
    {#each stats as stat (stat.title)}
      <article class="stat" data-tone={stat.tone}>
        {#if stat.icon === 'meter'}
          <svg class="icon" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 15a8 8 0 1 1 16 0M4 19h16" />
            <path class="meter-needle" d="M12 15l4-5" />
          </svg>
        {:else if stat.icon === 'legacy'}
          <svg class="icon legacy-icon" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M3 19V6a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z" />
            <path class="legacy-flap" d="M3 9h18v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z" />
            <path class="legacy-key" d="M11 15a2 2 0 1 1-4 0 2 2 0 0 1 4 0Zm0 0h6v2m-3-2v2" />
          </svg>
        {:else}
          <svg class="icon spin" viewBox="0 0 24 24" aria-hidden="true"><path d={stat.icon} /></svg>
        {/if}
        <p class="figure">{stat.before}<span data-count={stat.count} {@attach countUp}>{stat.count}</span>{stat.after}</p>
        <h3>{stat.title}</h3>
        <p>{stat.body}</p>
      </article>
    {/each}
  </div>
</section>

<style>
  .work {
    --work-bg: light-dark(var(--ink), #0e121b);
    --hop-0: var(--lavender);
    --hop-1: var(--sky);
    --hop-2: var(--tan);
    --hop-3: #ff9a90;
    min-height: 100svh;
    padding-block: clamp(72px, 10vw, 128px);
    background: var(--work-bg);
    color: #f0f1f5;
    box-sizing: border-box;
  }
  .work .eyebrow { color: var(--lavender); }
  .work .section-head > p:last-child { color: #bac3d5; }

  .stats {
    display: grid;
    grid-template-columns: 1fr;
    gap: 0;
  }
  .stat {
    color: inherit;
    display: grid;
    grid-template-columns: 54px minmax(150px, .7fr) minmax(0, 1fr);
    column-gap: clamp(20px, 3vw, 40px);
    align-items: start;
    padding: 28px 0;
    border-top: 1px solid rgb(255 255 255 / .35);
  }
  .icon {
    color: var(--tone);
    width: 42px;
    height: 42px;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.8;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .meter-needle {
    transform-box: view-box;
    transform-origin: 50% 62.5%; /* Needle pivot: (12, 15) in the 24×24 viewBox. */
  }
  @keyframes meter-sweep {
    0%, 100% { rotate: 0deg; }
    12% { rotate: -114deg; }
    56% { rotate: 37deg; }
    61% { rotate: 32deg; }
    66% { rotate: 36deg; }
    71% { rotate: 34deg; }
  }
  :global(html[data-motion=on]) .stat:global([data-play]) .meter-needle {
    animation: meter-sweep .85s var(--out);
  }
  @media (hover: hover) {
    :global(html[data-motion=on]) .stat:hover .meter-needle {
      animation: meter-sweep .85s var(--out);
    }
  }

  .legacy-flap {
    fill: var(--work-bg);
    transform-box: view-box;
    transform-origin: 50% 83.33%;
  }
  .legacy-key {
    transform-box: view-box;
    transform-origin: 17px 15px; /* Turn in place around the key shaft. */
  }
  @keyframes legacy-key-turn {
    0%, 23% {
      transform: none;
      animation-timing-function: cubic-bezier(.2, .7, .2, 1);
    }
    46%, 63% {
      transform: rotate(-15deg);
      animation-timing-function: cubic-bezier(.2, .7, .2, 1);
    }
    93%, 100% { transform: none; }
  }
  @keyframes legacy-flap-crack {
    0% { transform: none; }
    39% {
      transform: none;
      animation-timing-function: cubic-bezier(.2, .7, .2, 1);
    }
    59%, 69% {
      transform: translateX(1px) skewX(-8deg) scaleY(.83);
      animation-timing-function: cubic-bezier(.2, .7, .2, 1);
    }
    100% { transform: none; }
  }
  :global(html[data-motion=on]) .stat:global([data-play]) .legacy-key {
    animation: legacy-key-turn 720ms linear;
  }
  :global(html[data-motion=on]) .stat:global([data-play]) .legacy-flap {
    animation: legacy-flap-crack 720ms linear;
  }
  @media (hover: hover) {
    :global(html[data-motion=on]) .stat:hover .legacy-key {
      animation: legacy-key-turn 720ms linear;
    }
    :global(html[data-motion=on]) .stat:hover .legacy-flap {
      animation: legacy-flap-crack 720ms linear;
    }
  }

  .figure {
    margin: .4em 0 .12em;
    font: 800 clamp(3rem, 6vw, 4.6rem)/1 var(--ob-heading);
    letter-spacing: -.03em;
    font-variant-numeric: tabular-nums;
  }
  .stat h3 { margin: 0 0 .5em; font: 700 1.22rem/1.2 var(--ob-heading); }
  .stat p:last-child { margin: 0; }

  .stat .icon { grid-row: 1 / span 2; }
  .stat .figure { grid-row: 1 / span 2; margin: 0; }
  .stat h3 { margin-top: 2px; }
  .stat p:last-child { grid-column: 3; max-width: 60ch; color: #d3d9e5; }

  @media (max-width: 760px) {
    .stat { grid-template-columns: 42px minmax(0, 1fr); gap: 8px 18px; }
    .stat .icon { grid-row: 1; }
    .stat .figure { grid-row: 1; }
    .stat h3, .stat p:last-child { grid-column: 2; }
  }
</style>
