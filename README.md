# Toolzimo

Free online tools that run in the browser. Built with [Astro](https://astro.build), with React only inside interactive tools.

## Run it locally

```bash
npm install
npm run dev      # http://localhost:4321
npm run build    # production build into dist/
```

## Add a tool

1. Add an entry to `src/data/tools.ts`.
2. Create its page in `src/pages/<slug>.astro` using `BaseLayout`.
3. Set `available: true` once the page is ready.
