// Adjusts Starlight's page data before a page renders (Starlight's route middleware).
// The landing page's header has a spot for a picture beside the title and buttons: it shows the
// same cluster drawing as the case study's cover card.
import { defineRouteMiddleware } from '@astrojs/starlight/route-data';
import { clusterArtSvg } from './lib/clusterArt';

export const onRequest = defineRouteMiddleware((context) => {
	const { entry } = context.locals.starlightRoute;
	// The landing page (src/content/docs/index.mdx) has an empty id; the 404 page also has a header, so match exactly.
	if (entry.id === '' && entry.data.hero) {
		entry.data.hero.image = { html: clusterArtSvg() };
	}
});
