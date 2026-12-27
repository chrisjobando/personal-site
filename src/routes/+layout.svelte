<script lang="ts">
  import '@chrisjobando/obando-ui/style.css';
  import '../app.css';
  import type { Snippet } from 'svelte';

  let { children }: { children: Snippet } = $props();
</script>

{@render children()}
