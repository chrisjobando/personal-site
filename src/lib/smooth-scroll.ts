// The browser's built-in smooth scroll eases in, so long jumps barely move for the first
// ~150ms and feel stuck. This starts immediately and settles gently instead.
const easeOut = (t: number) => 1 - (1 - t) ** 4;

let cancel: (() => void) | undefined;

function destination(target: HTMLElement) {
  const root = document.documentElement;
  const box = target.getBoundingClientRect();
  const top = target.matches('.chapter')
    ? box.top + scrollY + box.height / 2 - innerHeight / 2
    : box.top + scrollY - (parseFloat(getComputedStyle(root).scrollPaddingTop) || 0);
  return Math.max(0, Math.min(top, root.scrollHeight - innerHeight));
}

function glide(target: HTMLElement, start: number) {
  cancel?.();
  const distance = Math.abs(destination(target) - start);
  if (document.documentElement.dataset.motion !== 'on' || distance < 2) {
    scrollTo({ top: destination(target), behavior: 'instant' });
    return;
  }
  const duration = Math.min(800, 380 + distance * .08);
  const began = performance.now();
  let frame = 0;
  const stop = () => {
    cancelAnimationFrame(frame);
    removeEventListener('wheel', stop);
    removeEventListener('touchstart', stop);
    removeEventListener('keydown', stop);
    cancel = undefined;
  };
  // Any manual scroll takes over right away.
  addEventListener('wheel', stop, { passive: true });
  addEventListener('touchstart', stop, { passive: true });
  addEventListener('keydown', stop);
  cancel = stop;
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
  const onClick = (event: MouseEvent) => {
    if (document.documentElement.dataset.motion !== 'on') return;
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const id = (event.target as Element | null)?.closest?.('a[href^="#"]')?.getAttribute('href')?.slice(1);
    const target = id ? document.getElementById(decodeURIComponent(id)) : null;
    if (!target) return;
    const from = scrollY;
    requestAnimationFrame(() => {
      if (Math.abs(scrollY - from) >= 1) glide(target, from);
    });
  };
  document.addEventListener('click', onClick, true);
  return () => {
    cancel?.();
    document.removeEventListener('click', onClick, true);
  };
}
