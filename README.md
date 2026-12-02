# Tripwire case study site

The Tripwire case study, built with [Astro Starlight](https://starlight.astro.build/) and published at https://tripwire-capstone.github.io/.

## Edit the write-up

- Each case study section is a Markdown file in `src/content/docs/case-study/`.
- The home page is `src/content/docs/index.mdx`, and the team page is `src/content/docs/team.md`.
- Images go in `src/assets/` and are added to a page with `![Alt text](../../../assets/diagram.png)`.
- To add, remove or reorder sections, edit the `sidebar` list in `astro.config.mjs`.

## Preview locally

```sh
npm install      # first time only
npm run dev      # open http://localhost:4321 — the page updates as you save
```

## Publish

Every push to `main` builds the site and publishes it through GitHub Actions (`.github/workflows/deploy.yml`). It's live a few minutes later.

If the org or repo is renamed, update `site` in `astro.config.mjs` and the GitHub links in `astro.config.mjs` and `src/content/docs/index.mdx`.
