import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [
    sveltekit({
      adapter: adapter(),
      // GitHub Pages serves 404.html at any depth, so asset URLs must start from the site root.
      paths: { relative: false }
    })
  ]
});
