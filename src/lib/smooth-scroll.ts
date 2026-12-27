// The browser's built-in smooth scroll eases in, so long jumps barely move for the first
// ~150ms and feel stuck. This starts immediately and settles gently instead.
const easeOut = (t: number) => 1 - (1 - t) ** 4;

/** Fired on window when a jump finishes or the visitor takes over scrolling. */
export const GLIDE_END = 'glideend';

let replace: (() => void) | undefined;

function destination(target: HTMLElement) {
  const root = document.documentElement;
  const box = target.getBoundingClientRect();
  const top = target.matches('.chapter')
    ? box.top + scrollY + box.height / 2 - innerHeight / 2
    : box.top + scrollY - (parseFloat(getComputedStyle(root).scrollPaddingTop) || 0);
  return Math.max(0, Math.min(top, root.scrollHeight - innerHeight));
}

function glide(target: HTMLElement, start: number, fromUrl?: string) {
  // A new jump takes over silently, so listeners don't see the old one end.
  replace?.();
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const distance = Math.abs(destination(target) - start);
  if (reduced.matches || document.documentElement.dataset.motion !== 'on' || distance < 2) {
    scrollTo({ top: destination(target), behavior: 'instant' });
    dispatchEvent(new Event(GLIDE_END));
    return;
  }
  const duration = Math.min(800, 380 + distance * .08);
  const began = performance.now();
  let frame = 0;
  const end = (announce: boolean) => {
    cancelAnimationFrame(frame);
    removeEventListener('wheel', stop);
    removeEventListener('touchstart', stop);
    removeEventListener('keydown', stop);
    removeEventListener('popstate', onHistory);
    reduced.removeEventListener('change', onMotion);
    replace = undefined;
    if (announce) dispatchEvent(new Event(GLIDE_END));
  };
  const stop = () => end(true);
  const onHistory = () => {
    // The browser may not restore a fragment's starting position while a glide owns the scroll.
    if (location.href === fromUrl) scrollTo({ top: start, behavior: 'instant' });
    stop();
  };
  const onMotion = () => {
    if (!reduced.matches) return;
    scrollTo({ top: destination(target), behavior: 'instant' });
    stop();
  };
  // Any manual scroll takes over right away.
  addEventListener('wheel', stop, { passive: true });
  addEventListener('touchstart', stop, { passive: true });
  addEventListener('keydown', stop);
  addEventListener('popstate', onHistory);
  reduced.addEventListener('change', onMotion);
  replace = () => end(false);
  const step = (now: number) => {
    const t = Math.min(1, (now - began) / duration);
    // Re-measure each frame so late-loading images can't throw off the landing spot.
    scrollTo({ top: start + (destination(target) - start) * easeOut(t), behavior: 'instant' });
    if (t < 1) frame = requestAnimationFrame(step);
    else stop();
  };
  scrollTo({ top: start, behavior: 'instant' });
  frame = requestAnimationFrame(step);
}

/** Scrolls to a section from a control that isn't a link, then moves focus there. */
export function scrollToTarget(target: HTMLElement, focus: HTMLElement = target) {
  if (!focus.matches('a[href], button, input, select, textarea, [tabindex]')) focus.setAttribute('tabindex', '-1');
  focus.focus({ preventScroll: true });
  glide(target, scrollY);
}

/**
 * Same-page links keep their native behavior, including history, Back and focus.
 * Only the jump is replaced: before the next frame paints, the page returns to where
 * it was and glides to the section instead.
 */
export function smoothAnchors() {
  let pending = 0;
  const onClick = (event: MouseEvent) => {
    if (document.documentElement.dataset.motion !== 'on') return;
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const hash = (event.target as Element | null)?.closest?.<HTMLAnchorElement>('a[href^="#"]')?.hash;
    if (!hash) return;
    const target = document.getElementById(decodeURIComponent(hash.slice(1)));
    if (!target) return;
    // A fragment click may also send popstate. Retire the old glide before its default action.
    replace?.();
    cancelAnimationFrame(pending);
    const from = scrollY;
    const fromUrl = location.hash === hash ? undefined : location.href;
    pending = requestAnimationFrame(() => {
      pending = 0;
      if (location.hash === hash && Math.abs(scrollY - from) >= 1) glide(target, from, fromUrl);
      else dispatchEvent(new Event(GLIDE_END));
    });
  };
  document.addEventListener('click', onClick, true);
  return () => {
    replace?.();
    cancelAnimationFrame(pending);
    document.removeEventListener('click', onClick, true);
  };
}
