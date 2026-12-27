import type { Attachment } from 'svelte/attachments';

const LIFT_EM = 0.16;
const TILT_DEG = 7;
const motionOn = () => document.documentElement.dataset.motion === 'on';

type Letter = { el: HTMLElement; x: number; y: number; value: number; speed: number; target: number; lean: number };

/**
 * Lifts and tints the letters nearest the pointer, with a falloff so neighbors follow.
 * Each letter eases toward its target on a spring, so passing over a word reads as one wave.
 * Attach to the element that wraps the `.ch` letters; the effect listens on its parent heading.
 */
export const letterWave: Attachment<HTMLElement> = node => {
  const zone = node.parentElement ?? node;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let letters: Letter[] = [];
  let frame = 0;
  let last = 0;
  let release = 0;

  function measure() {
    const origin = zone.getBoundingClientRect();
    letters = [...node.querySelectorAll<HTMLElement>('.ch')].map(el => {
      const box = el.getBoundingClientRect();
      return {
        el,
        x: box.left + box.width / 2 - origin.left,
        y: box.top + box.height / 2 - origin.top,
        value: 0,
        speed: 0,
        target: 0,
        lean: 0
      };
    });
  }

  function aim(clientX: number, clientY: number) {
    if (!letters.length) measure();
    const origin = zone.getBoundingClientRect();
    const size = parseFloat(getComputedStyle(node).fontSize);
    const px = clientX - origin.left;
    const py = clientY - origin.top;
    for (const letter of letters) {
      const dx = (px - letter.x) / size;
      const dy = (py - letter.y) / size;
      letter.target = Math.exp(-(dx * dx) / 0.9) * Math.exp(-(dy * dy) / 0.35);
      letter.lean = Math.max(-1, Math.min(1, dx));
    }
    start();
  }

  function rest() {
    for (const letter of letters) letter.target = 0;
    start();
  }

  function start() {
    if (!frame) {
      last = performance.now();
      frame = requestAnimationFrame(step);
    }
  }

  function step(now: number) {
    const dt = Math.min(0.032, (now - last) / 1000);
    last = now;
    const stiffness = 240;
    const damping = 17;
    let moving = false;
    for (const letter of letters) {
      letter.speed += (stiffness * (letter.target - letter.value) - damping * letter.speed) * dt;
      letter.value += letter.speed * dt;
      if (Math.abs(letter.target - letter.value) > 0.001 || Math.abs(letter.speed) > 0.001) moving = true;
      else letter.value = letter.target;
      paint(letter);
    }
    frame = moving ? requestAnimationFrame(step) : 0;
  }

  function paint(letter: Letter) {
    const v = letter.value;
    if (Math.abs(v) < 0.001) {
      letter.el.style.removeProperty('transform');
      letter.el.style.removeProperty('--lift');
      return;
    }
    letter.el.style.transform = `translateY(${(-v * LIFT_EM).toFixed(4)}em) rotate(${(v * letter.lean * TILT_DEG).toFixed(2)}deg)`;
    letter.el.style.setProperty('--lift', Math.max(0, Math.min(1, v * 1.4)).toFixed(3));
  }

  function onmove(event: PointerEvent) {
    if (event.pointerType === 'touch' || !motionOn()) return;
    aim(event.clientX, event.clientY);
  }

  // Touch has no hover, so a tap sends one wave through the word and lets it settle.
  function ondown(event: PointerEvent) {
    if (event.pointerType !== 'touch' || !motionOn()) return;
    aim(event.clientX, event.clientY);
    clearTimeout(release);
    release = window.setTimeout(rest, 260);
  }

  // A lifted finger also fires pointerleave. Let the tap's timer settle the wave instead.
  function onleave(event: PointerEvent) {
    if (event.pointerType !== 'touch') rest();
  }

  const reset = () => { if (!frame) letters = []; };
  const stop = () => {
    cancelAnimationFrame(frame);
    clearTimeout(release);
    frame = 0;
    for (const { el } of letters) {
      el.style.removeProperty('transform');
      el.style.removeProperty('--lift');
    }
    letters = [];
  };
  const onMotion = () => { if (reduced.matches) stop(); };
  zone.addEventListener('pointermove', onmove);
  zone.addEventListener('pointerleave', onleave);
  zone.addEventListener('pointerdown', ondown);
  node.addEventListener('animationend', reset);
  window.addEventListener('resize', reset);
  reduced.addEventListener('change', onMotion);
  document.fonts?.ready.then(reset);

  return () => {
    stop();
    zone.removeEventListener('pointermove', onmove);
    zone.removeEventListener('pointerleave', onleave);
    zone.removeEventListener('pointerdown', ondown);
    node.removeEventListener('animationend', reset);
    window.removeEventListener('resize', reset);
    reduced.removeEventListener('change', onMotion);
  };
};
