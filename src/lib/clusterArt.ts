// The drawing on the case study's cover card and the landing page: flagged events (grey) curving into
// three Clusters (coloured, dashed rings). Returned as SVG markup so both places can use it: the cover
// card (CoverCard.astro) and the landing page's header picture (routeData.ts). Colours and line styles
// are in src/styles/cluster-art.css, so the drawing follows light and dark mode.
//
// A seeded random generator places the dots, so the picture is the same on every build.

export function clusterArtSvg(): string {
	let seed = 11;
	const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
	const r0 = (n: number) => n.toFixed(0);
	const centers: [number, number][] = [
		[300, 70],
		[330, 160],
		[290, 245],
	];
	const lines: string[] = [];
	const events: string[] = [];
	const members: string[] = [];
	for (let i = 0; i < 46; i++) {
		const k = i % 3;
		const x = 20 + rnd() * 140;
		const y = 20 + rnd() * 270;
		const [cx, cy] = centers[k];
		const tx = cx + (rnd() - 0.5) * 46;
		const ty = cy + (rnd() - 0.5) * 40;
		lines.push(`<path class="line c${k}" d="M${r0(x)} ${r0(y)} C ${r0(x + 90)} ${r0(y)}, ${r0(tx - 90)} ${r0(ty)}, ${r0(tx)} ${r0(ty)}"/>`);
		events.push(`<circle class="event" cx="${r0(x)}" cy="${r0(y)}" r="3"/>`);
		members.push(`<circle class="member c${k}" cx="${r0(tx)}" cy="${r0(ty)}" r="4.2"/>`);
	}
	const rings = centers.map(([cx, cy], k) => `<circle class="ring c${k}" cx="${cx}" cy="${cy}" r="38"/>`);
	return `<svg class="cluster-art" viewBox="0 0 380 310" role="img" aria-label="Scattered flagged events grouped into three Clusters">${[
		...lines,
		...events,
		...members,
		...rings,
	].join('')}</svg>`;
}
