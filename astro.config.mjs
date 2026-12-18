// @ts-check
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import starlightImageZoom from 'starlight-image-zoom';
import { satteri } from '@astrojs/markdown-satteri';
import { caseStudyFigures } from './src/plugins/figures.mjs';

// https://astro.build/config
export default defineConfig({
	// The address the site is served from. Change this if the org or repo is renamed.
	site: 'https://tripwire-capstone.github.io',
	// Figures (::figure) and cards (:::tradeoff, :::limitation, :::keynumbers): see src/plugins/figures.mjs.
	markdown: { processor: satteri({ mdastPlugins: [caseStudyFigures()] }) },
	integrations: [
		starlight({
			title: 'Tripwire',
			// Click an image in the write-up to see it larger (diagrams, figures, screenshots).
			// Images inside custom components use its <Zoom> wrapper (see ImageCarousel.astro).
			plugins: [starlightImageZoom()],
			// The shoe logo from Tripwire's UI (signals/mock-ui/public) in place of the plain title text.
			// The browser tab uses the shoe in public/favicon.svg.
			logo: {
				light: './src/assets/tripwire-logo-color.png',
				dark: './src/assets/tripwire-logo-white.png',
				alt: 'Tripwire',
				replacesTitle: true,
			},
			social: [{ icon: 'github', label: 'GitHub', href: 'https://github.com/tripwire-capstone/tripwire' }],
			// The whole write-up is one page. Its sections are listed in the left sidebar,
			// and the page links are buttons in the title bar (see src/components/).
			components: {
				// Moving between pages swaps the content in place instead of reloading (see Head.astro).
				Head: './src/components/Head.astro',
				SiteTitle: './src/components/SiteTitle.astro',
				Sidebar: './src/components/Sidebar.astro',
				PageSidebar: './src/components/PageSidebar.astro',
				// The case study opens with a cover card instead of the plain title (see PageTitle.astro).
				PageTitle: './src/components/PageTitle.astro',
			},
			customCss: ['./src/index.css', './src/styles/figures.css', './src/styles/cluster-art.css'],
			// Puts the cluster drawing in the landing page's header (see src/routeData.ts).
			routeMiddleware: './src/routeData.ts',
			// No site search: the site is one write-up page, so the search bar and its index are turned off.
			pagefind: false,
			// The pages: buttons in the title bar, and the previous/next links at the bottom of a page.
			sidebar: [
				{ label: 'Case Study', slug: 'case-study' },
				{ label: 'Our Team', slug: 'team' },
			],
			// Show ## sections and their ### subsections in the "On this page" list.
			tableOfContents: { minHeadingLevel: 2, maxHeadingLevel: 3 },
		}),
	],
});
