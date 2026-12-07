// @ts-check
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';

// https://astro.build/config
export default defineConfig({
	// The address the site is served from. Change this if the org or repo is renamed.
	site: 'https://tripwire-capstone.github.io',
	integrations: [
		starlight({
			title: 'Tripwire',
			social: [{ icon: 'github', label: 'GitHub', href: 'https://github.com/tripwire-capstone/tripwire' }],
			// The whole write-up is one page. Its sections are listed in the left sidebar
			// and these page links sit on the right (see src/components/).
			components: {
				Sidebar: './src/components/Sidebar.astro',
				PageSidebar: './src/components/PageSidebar.astro',
			},
			customCss: ['./src/index.css'],
			sidebar: [
				{ label: 'Case Study', slug: 'case-study' },
				{ label: 'Our Team', slug: 'team' },
			],
			// Show ## sections and their ### subsections in the "On this page" list.
			tableOfContents: { minHeadingLevel: 2, maxHeadingLevel: 3 },
		}),
	],
});
