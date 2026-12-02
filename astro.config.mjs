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
			sidebar: [
				{
					label: 'Case Study',
					items: [
						// Each item is one entry in the sidebar, in this order.
						{ label: '1. Introduction', slug: 'case-study/introduction' },
						{ label: '2. Background', slug: 'case-study/background' },
						{ label: '3. Existing Solutions', slug: 'case-study/existing-solutions' },
						{ label: '4. Introducing Tripwire', slug: 'case-study/introducing-tripwire' },
						{ label: '5. Architecture', slug: 'case-study/architecture' },
						{ label: '6. Design Decisions and Tradeoffs', slug: 'case-study/design-decisions' },
						{ label: '7. Challenges', slug: 'case-study/challenges' },
						{ label: '8. Future Work', slug: 'case-study/future-work' },
					],
				},
				{ label: 'Our Team', slug: 'team' },
			],
		}),
	],
});
