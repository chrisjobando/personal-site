// Hover effects have no trigger on touch screens. A tap replays the same animation on the tapped
// element, and on screens without hover, card icons play theirs once as each card scrolls into view.
const playable = '.brand, .tile, .stat, .icon-link, .ob-button.meet';
const longest = 1000;

const timers = new WeakMap<HTMLElement, number>();

function play(el: HTMLElement) {
  clearTimeout(timers.get(el));
  el.removeAttribute('data-play');
  // Force a style flush so a second tap restarts the animation instead of being ignored.
  void el.offsetWidth;
  el.setAttribute('data-play', '');
  timers.set(el, window.setTimeout(() => el.removeAttribute('data-play'), longest));
}

const motionOn = () => document.documentElement.dataset.motion === 'on';

export function touchPlay() {
  const ondown = (event: PointerEvent) => {
    if (event.pointerType === 'mouse' || !motionOn()) return;
    const el = (event.target as Element | null)?.closest<HTMLElement>(playable);
    if (el) play(el);
  };
  document.addEventListener('pointerdown', ondown, { passive: true });

  let observer: IntersectionObserver | undefined;
  if (matchMedia('(hover: none)').matches) {
    observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        observer?.unobserve(entry.target);
        if (motionOn()) play(entry.target as HTMLElement);
      }
    }, { threshold: .6 });
    document.querySelectorAll('.tile, .stat').forEach(card => observer?.observe(card));
  }

  return () => {
    document.removeEventListener('pointerdown', ondown);
    observer?.disconnect();
  };
}
