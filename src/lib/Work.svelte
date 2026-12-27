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
      icon: 'M4 15a8 8 0 1 1 16 0M12 15l4-5M4 19h16',
      before: '~',
      count: 51,
      after: '%',
      title: 'Faster first interaction on Lists Home',
      body: 'For about a million people a month, I cut the 95th-percentile time to first interaction by reducing redraws and loading favorite lists ahead of time.'
    },
    {
      tone: 'sky',
      icon: 'M12 14a4 4 0 1 1-8 0 4 4 0 0 1 8 0M11 11l9-9M17 5l2 2M15 7l2 2',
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
        <svg class="icon spin" viewBox="0 0 24 24" aria-hidden="true"><path d={stat.icon} /></svg>
        <p class="figure">{stat.before}<span data-count={stat.count} {@attach countUp}>{stat.count}</span>{stat.after}</p>
        <h3>{stat.title}</h3>
        <p>{stat.body}</p>
      </article>
    {/each}
  </div>
</section>

<style>
  .work {
    --hop-0: var(--lavender);
    --hop-1: var(--sky);
    --hop-2: var(--tan);
    --hop-3: #ff9a90;
    padding-block: clamp(72px, 10vw, 128px);
    background: light-dark(var(--ink), #0e121b);
    color: #f0f1f5;
  }
  .work .eyebrow { color: var(--lavender); }
  .work .section-head > p:last-child { color: #bac3d5; }

  .stats {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: clamp(14px, 2vw, 24px);
  }
  .stat {
    color: var(--on-tone);
    background: var(--tone);
    border-radius: 26px;
    padding: clamp(22px, 2.6vw, 32px);
  }
  .icon {
    width: 42px;
    height: 42px;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.8;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .figure {
    margin: .4em 0 .12em;
    font: 800 clamp(3rem, 6vw, 4.6rem)/1 var(--ob-heading);
    letter-spacing: -.03em;
    font-variant-numeric: tabular-nums;
  }
  .stat h3 { margin: 0 0 .5em; font: 700 1.22rem/1.2 var(--ob-heading); }
  .stat p:last-child { margin: 0; }

  @media (max-width: 900px) {
    .stats { grid-template-columns: 1fr; }
  }
</style>
