<script lang="ts">
  import { letterWave } from './letter-wave';

  let { text, rise = false }: { text: string; rise?: boolean } = $props();

  const words = $derived.by(() => {
    let n = 0;
    return text.trim().split(/\s+/).map(word =>
      Array.from(word, letter => {
        const i = n++;
        return { letter, i, tilt: `${(i % 2 ? 1 : -1) * (4 + (i % 3) * 3)}deg` };
      })
    );
  });
</script>

<span class="sr-only">{text}</span><span class={['split', rise && 'rise']} aria-hidden="true" {@attach letterWave}
  >{#each words as word, w (w)}<span class="word"
      >{#each word as { letter, i, tilt } (i)}<span class="ch" style:--n={i} style:--r={tilt} style:--hop="var(--hop-{i % 4})"
          >{letter}</span
        >{/each}</span
    >{#if w < words.length - 1}{' '}{/if}{/each}</span
>
