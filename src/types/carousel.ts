import type { ImageMetadata } from 'astro';

// One card in an ImageCarousel (src/components/ImageCarousel.astro).
export type CarouselSlide = {
	// An imported image, so Astro can resize and optimize it.
	image: ImageMetadata;
	// Describes the image for screen readers.
	alt: string;
	// Shown above the image.
	title: string;
	// Shown below the image.
	caption?: string;
};
