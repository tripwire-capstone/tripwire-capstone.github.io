// Look switcher (exploration only). Loaded in <head> so the chosen look is set before the page paints.
// Each setting becomes an attribute on <html> (data-look-bg="glow" and so on) that src/look/look.css styles.
// Settings are kept in this browser (localStorage) and can be shared as a link (?look=bg.glow~title.cover).
// ?look=off hides the panel for this visit (for screenshots); the "." key shows or hides it.
(() => {
	const ROWS = [
		['body', 'Body font', [['system', 'System (today)'], ['inter', 'Inter'], ['plex', 'IBM Plex Sans']]],
		['head', 'Heading font', [['same', 'Same as body'], ['grotesk', 'Space Grotesk'], ['heavy', 'Body font, heavy']]],
		['dark', 'Dark colours', [['starlight', 'Starlight blue-grey (today)'], ['graphite', 'UI graphite']]],
		['bg', 'Background', [['none', 'None (today)'], ['glow', 'Glow'], ['dots', 'Dot grid'], ['hills', 'Hills'], ['field', 'Cluster field'], ['grid', 'Spec grid']]],
		['frame', 'Page frame', [['plain', 'Plain (today)'], ['card', 'Raised card']]],
		['title', 'Title area', [['plain', 'Plain (today)'], ['eyebrow', 'Eyebrow + subtitle'], ['trace', 'Trace strip'], ['cover', 'Cover card'], ['coverblock', 'Cover + title block']]],
		['lede', 'Opening line', [['bold', 'Bold (today)'], ['hero', 'Hero line'], ['gradient', 'Hero + gradient'], ['quote', 'Pull quote']]],
		['heads', 'Sections', [['plain', 'Plain (today)'], ['numbered', 'Numbered'], ['hairline', 'Trailing line'], ['chapters', 'Chapter bands'], ['spec', 'Spec labels']]],
		['sub', 'Subsections', [['none', 'Plain (today)'], ['square', 'Gradient square']]],
		['progress', 'Progress', [['none', 'None (today)'], ['wire', 'The wire']]],
		['sidebar', 'Sidebar', [['today', 'Today'], ['mono', 'Mono'], ['numbered', 'Numbered'], ['card', 'Floating card']]],
	];
	const TODAY = Object.fromEntries(ROWS.map(([k, , opts]) => [k, opts[0][0]]));
	const P = (o) => ({ ...TODAY, ...o });
	const PRESETS = [
		['Today', TODAY],
		['A Glow', P({ body: 'inter', head: 'grotesk', dark: 'graphite', bg: 'glow', lede: 'gradient', heads: 'hairline', sub: 'square', sidebar: 'mono' })],
		['B Panel', P({ body: 'inter', head: 'heavy', dark: 'graphite', bg: 'hills', frame: 'card', title: 'eyebrow', sidebar: 'card' })],
		['C Wire', P({ body: 'inter', head: 'heavy', dark: 'graphite', bg: 'dots', title: 'trace', heads: 'numbered', progress: 'wire', sidebar: 'numbered' })],
		['D Chapters', P({ body: 'inter', head: 'heavy', dark: 'graphite', title: 'cover', lede: 'quote', heads: 'chapters' })],
		['E Cluster field', P({ body: 'inter', head: 'grotesk', dark: 'graphite', bg: 'field', title: 'cover', lede: 'hero', heads: 'numbered', sidebar: 'mono' })],
		['F Spec sheet', P({ body: 'plex', head: 'same', dark: 'graphite', bg: 'grid', title: 'coverblock', heads: 'spec', sidebar: 'numbered' })],
	];
	const KEY = 'tw-look', VIS = 'tw-look-panel';
	const root = document.documentElement;
	const valid = (k, v) => ROWS.some(([rk, , opts]) => rk === k && opts.some(([ov]) => ov === v));

	const fromUrl = () => {
		const raw = new URLSearchParams(location.search).get('look');
		if (!raw || raw === 'off') return null;
		const s = { ...TODAY };
		raw.split('~').forEach((pair) => { const [k, v] = pair.split('.'); if (valid(k, v)) s[k] = v; });
		return s;
	};
	const load = () => {
		try { const s = JSON.parse(localStorage.getItem(KEY) || '{}'); return Object.fromEntries(ROWS.map(([k]) => [k, valid(k, s[k]) ? s[k] : TODAY[k]])); }
		catch { return { ...TODAY }; }
	};
	let state = fromUrl() || load();
	const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {} };
	const apply = () => ROWS.forEach(([k]) => root.setAttribute(`data-look-${k}`, state[k]));
	save();
	apply();

	const isDark = () => root.dataset.theme === 'dark';
	const css = (name) => getComputedStyle(root).getPropertyValue(name).trim();

	// ---------- Page additions (each is hidden by look.css unless its setting is on) ----------
	const svgEl = (markup) => { const t = document.createElement('template'); t.innerHTML = markup.trim(); return t.content.firstChild; };
	let seed = 1;
	const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

	function coverArt() {
		seed = 11;
		const centers = [[300, 70], [330, 160], [290, 245]], cols = ['--tw-blue', '--tw-violet', '--tw-cyan'];
		let s = '';
		for (let i = 0; i < 46; i++) {
			const k = i % 3, x = 20 + rnd() * 140, y = 20 + rnd() * 270, [cx, cy] = centers[k];
			const tx = cx + (rnd() - 0.5) * 46, ty = cy + (rnd() - 0.5) * 40;
			s += `<path d="M${x.toFixed(0)} ${y.toFixed(0)} C ${(x + 90).toFixed(0)} ${y.toFixed(0)}, ${(tx - 90).toFixed(0)} ${ty.toFixed(0)}, ${tx.toFixed(0)} ${ty.toFixed(0)}" style="stroke:var(${cols[k]})" stroke-opacity="0.16" fill="none"/>`;
			s += `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="3" style="fill:var(--sl-color-gray-4)"/>`;
			s += `<circle cx="${tx.toFixed(0)}" cy="${ty.toFixed(0)}" r="4.2" style="fill:var(${cols[k]})"/>`;
		}
		centers.forEach(([cx, cy], k) => { s += `<circle cx="${cx}" cy="${cy}" r="38" fill="none" style="stroke:var(${cols[k]})" stroke-opacity="0.45" stroke-dasharray="3 4"/>`; });
		return `<svg viewBox="0 0 380 310" aria-hidden="true">${s}</svg>`;
	}

	function hillsSvg() {
		const W = 1600, H = 520;
		const ridge = (y, amp, f, ph) => {
			let d = `M0 ${H} L0 ${y}`;
			for (let x = 0; x <= W; x += 20) d += ` L${x} ${(y + amp * Math.sin(x / f + ph) + amp * 0.45 * Math.sin(x / (f * 0.37) + ph * 2)).toFixed(1)}`;
			return `${d} L${W} ${H} Z`;
		};
		seed = 7;
		let dots = '';
		for (let i = 0; i < 70; i++) dots += `<circle cx="${(rnd() * 1600).toFixed(0)}" cy="${(rnd() * 700).toFixed(0)}" r="${(1 + rnd() * 1.6).toFixed(1)}" style="fill:var(--hill-dot)" opacity="${(0.2 + rnd() * 0.3).toFixed(2)}"/>`;
		[[240, 180, '--tw-blue'], [780, 110, '--tw-violet'], [1290, 260, '--tw-cyan']].forEach(([cx, cy, c]) => {
			for (let i = 0; i < 9; i++) dots += `<circle cx="${(cx + (rnd() - 0.5) * 70).toFixed(0)}" cy="${(cy + (rnd() - 0.5) * 50).toFixed(0)}" r="3" style="fill:var(${c})" opacity="0.7"/>`;
		});
		return `<svg class="tw-sky" viewBox="0 0 1600 760" preserveAspectRatio="xMidYMin slice">${dots}</svg>
			<svg class="tw-hills" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">
			<path d="${ridge(250, 55, 210, 0.4)}" style="fill:var(--hill-1)"/><path d="${ridge(340, 45, 170, 2.1)}" style="fill:var(--hill-2)"/>
			<path d="${ridge(420, 35, 260, 4.0)}" style="fill:var(--hill-3)"/></svg>`;
	}

	function addPageParts() {
		// Backgrounds.
		const bgs = document.createElement('div');
		bgs.innerHTML = ['glow', 'dots', 'grid', 'field'].map((n) => `<div class="tw-bg tw-bg--${n}"></div>`).join('')
			+ `<div class="tw-bg tw-bg--hills">${hillsSvg()}</div>`;
		document.body.prepend(...bgs.children);
		document.querySelector('.tw-bg--field').appendChild(document.createElement('canvas'));

		// Title area.
		const h1 = document.querySelector('h1#_top');
		if (h1) {
			const rows = [[0, 100, '--tw-blue'], [6, 38, '--tw-violet'], [30, 52, '--tw-cyan'], [70, 24, '--tw-pink']];
			h1.insertAdjacentHTML('beforebegin', '<div class="tw-eyebrow">Case study</div><div class="tw-crumb"><b>tripwire</b> / case study</div>');
			h1.insertAdjacentHTML('afterend', `<p class="tw-sub">How we built Tripwire, from the problem it solves to the decisions behind it.</p>
				<div class="tw-spans">${rows.map(([o, w, c]) => `<i style="margin-left:${o}%;width:${w}%;background:var(${c})"></i>`).join('')}</div>
				<div class="tw-cover"><div>
					<div class="tw-cover__kicker">Case study</div>
					<p class="tw-cover__title">Catching the failures that never throw an error</p>
					<span class="tw-placeholder">Placeholder headline: the team writes this line</span>
					<p class="tw-cover__sub">How we built Tripwire, from the problem it solves to the decisions behind it.</p>
				</div>${coverArt()}</div>
				<div class="tw-block"><div><span>Project</span><b>Tripwire</b></div><div><span>Document</span><b>Case study</b></div>
					<div><span>Revision</span><b>Dec 2026</b></div><div><span>Status</span><b>Draft</b></div></div>`);
		}

		// Opening sentence: mark it, and wrap two phrases for the gradient option.
		const strong = document.querySelector('.sl-markdown-content > p > strong');
		if (strong) {
			strong.parentElement.classList.add('tw-lede');
			strong.innerHTML = strong.innerHTML.replace('self-hosted', '<span class="tw-grad">self-hosted</span>').replace('silent failures', '<span class="tw-grad">silent failures</span>');
		}

		// Section colours for chapter bands, and nodes for the wire.
		const chap = ['--tw-blue', '--tw-violet', '--tw-cyan', '--tw-pink'];
		document.querySelectorAll('.sl-markdown-content .level-h2').forEach((h, i) => {
			h.style.setProperty('--tw-ch', `var(${chap[i % 4]})`);
			h.insertAdjacentHTML('beforeend', '<i class="tw-node" aria-hidden="true"></i>');
		});

		// Figures: their page-coloured parts (backing and label halos) follow --tw-fig-bg, so they sit on any
		// background or on the raised card.
		document.querySelectorAll('.tw-fig__light svg, .tw-fig__dark svg').forEach((svg) => {
			const page = svg.closest('.tw-fig__dark') ? '#17181c' : '#f8f3ec';
			const backing = svg.querySelector(':scope > rect');
			if (backing && backing.getAttribute('fill') === page) backing.setAttribute('fill', 'none');
			svg.querySelectorAll(`[fill="${page}"]`).forEach((n) => { n.style.fill = 'var(--tw-fig-bg)'; });
			svg.querySelectorAll(`[stroke="${page}"]`).forEach((n) => { n.style.stroke = 'var(--tw-fig-bg)'; });
		});
	}

	// ---------- The wire: fills to the reading point ----------
	function startWire() {
		const col = document.querySelector('.sl-markdown-content');
		if (!col) return;
		const spark = document.createElement('i');
		spark.className = 'tw-spark';
		spark.setAttribute('aria-hidden', 'true');
		col.appendChild(spark);
		const heads = [...col.querySelectorAll('.level-h2')];
		const update = () => {
			if (state.progress !== 'wire') return;
			const r = col.getBoundingClientRect();
			const y = Math.max(0, Math.min(r.height, innerHeight * 0.45 - r.top));
			col.style.setProperty('--tw-wire', `${y}px`);
			spark.style.top = `${y + 4}px`;
			heads.forEach((h) => h.querySelector('.tw-node')?.classList.toggle('is-passed', h.offsetTop + h.offsetHeight / 2 <= y));
		};
		addEventListener('scroll', update, { passive: true });
		addEventListener('resize', update);
		return update;
	}

	// ---------- Cluster field: scattered events gather into Clusters as you read ----------
	function startField() {
		const canvas = document.querySelector('.tw-bg--field canvas');
		const ctx = canvas.getContext('2d');
		const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
		const CLUSTERS = [[0.13, 0.3, '--tw-blue'], [0.9, 0.22, '--tw-violet'], [0.87, 0.74, '--tw-cyan'], [0.16, 0.8, '--tw-pink'], [0.52, 0.55, '--tw-blue']];
		let dots = [], W = 0, H = 0, dpr = 1, raf = 0, colors = {};
		const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
		const resize = () => {
			dpr = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight;
			canvas.width = W * dpr; canvas.height = H * dpr; canvas.style.width = `${W}px`; canvas.style.height = `${H}px`;
			seed = 3;
			const n = Math.round((W * H) / 8500);
			dots = Array.from({ length: n }, (_, i) => {
				const k = i % CLUSTERS.length, joins = rnd() > 0.22; // about 1 in 5 never joins a Cluster
				const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * Math.min(W, H) * 0.07;
				return { x: rnd() * W, y: rnd() * H, k, joins, at: 0.04 + rnd() * 0.8, ox: Math.cos(a) * r, oy: Math.sin(a) * r * 0.8,
					size: 1.6 + rnd() * 1.6, ph: rnd() * Math.PI * 2, sp: 0.4 + rnd() * 0.5 };
			});
		};
		const readColors = () => { colors = { grey: css('--sl-color-gray-4'), list: CLUSTERS.map((c) => css(c[2])) }; };
		const draw = (t) => {
			raf = 0;
			if (state.bg !== 'field') return;
			const max = document.documentElement.scrollHeight - innerHeight;
			const p = max > 0 ? scrollY / max : 0;
			// Dots stay faint where there is text: the write-up's column and the sidebar.
			const zones = [...document.querySelectorAll('.sl-markdown-content, .section-list, .section-list-page-links')]
				.map((n) => n.getBoundingClientRect()).filter((r) => r.width > 0);
			const inText = (x, y, pad) => zones.some((r) => x > r.left - pad && x < r.right + pad && y > r.top - pad && y < r.bottom + pad);
			const dark = isDark();
			ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
			ctx.clearRect(0, 0, W, H);
			const sizes = CLUSTERS.map(() => 0);
			for (const d of dots) {
				const j = d.joins ? smooth(d.at, d.at + 0.12, p) : 0;
				const [cx, cy] = CLUSTERS[d.k];
				const wob = still ? 0 : 6 * (1 - j * 0.7);
				const tt = t / 1000 * d.sp + d.ph;
				const x = d.x + (cx * W + d.ox - d.x) * j + Math.sin(tt) * wob;
				const y = d.y + (cy * H + d.oy - d.y) * j + Math.cos(tt * 0.8) * wob;
				if (j > 0.95) sizes[d.k]++;
				ctx.globalAlpha = (inText(x, y, 16) ? 0.16 : dark ? 0.6 : 0.5) * (0.55 + 0.45 * j);
				ctx.fillStyle = j > 0.5 ? colors.list[d.k] : colors.grey;
				ctx.beginPath(); ctx.arc(x, y, d.size + j * 0.8, 0, Math.PI * 2); ctx.fill();
			}
			// A dashed ring round each Cluster, growing with its members.
			ctx.setLineDash([3, 4]); ctx.lineWidth = 1;
			CLUSTERS.forEach(([cx, cy], k) => {
				if (sizes[k] < 3) return;
				const x = cx * W, y = cy * H;
				ctx.globalAlpha = inText(x, y, 60) ? 0.12 : 0.4; ctx.strokeStyle = colors.list[k];
				ctx.beginPath(); ctx.ellipse(x, y, Math.min(W, H) * 0.085, Math.min(W, H) * 0.07, 0, 0, Math.PI * 2); ctx.stroke();
			});
			ctx.setLineDash([]); ctx.globalAlpha = 1;
			if (!still) raf = requestAnimationFrame(draw);
		};
		const kick = () => { if (!raf && state.bg === 'field') raf = requestAnimationFrame(draw); };
		resize(); readColors();
		addEventListener('resize', () => { resize(); kick(); });
		addEventListener('scroll', kick, { passive: true });
		return () => { readColors(); kick(); };
	}

	// ---------- The panel ----------
	function buildPanel(refresh) {
		const wrap = document.createElement('div');
		wrap.className = 'tw-look';
		wrap.setAttribute('role', 'region');
		wrap.setAttribute('aria-label', 'Look switcher');
		wrap.innerHTML = `<button type="button" class="tw-look__pill" data-act="open">Look ▴</button>
			<div class="tw-look__panel">
				<div class="tw-look__top"><strong>Look</strong>
					<button type="button" data-act="copy">Copy link</button><button type="button" data-act="theme">Light/dark</button>
					<button type="button" data-act="min" aria-label="Collapse">▾</button><button type="button" data-act="hide" aria-label="Hide">✕</button></div>
				<div class="tw-look__presets">${PRESETS.map(([n], i) => `<button type="button" data-preset="${i}">${n}</button>`).join('')}</div>
				${ROWS.map(([k, label, opts]) => `<div class="tw-look__row"><label for="tw-look-${k}">${label}</label>
					<select id="tw-look-${k}" data-key="${k}">${opts.map(([v, l]) => `<option value="${v}">${l}</option>`).join('')}</select></div>`).join('')}
				<div class="tw-look__hint">Press <kbd>.</kbd> to hide or show this panel.</div>
			</div>`;
		document.body.appendChild(wrap);

		const sync = () => {
			wrap.querySelectorAll('select').forEach((s) => { s.value = state[s.dataset.key]; });
			wrap.querySelectorAll('[data-preset]').forEach((b) => {
				const p = PRESETS[b.dataset.preset][1];
				b.setAttribute('aria-pressed', String(ROWS.every(([k]) => p[k] === state[k])));
			});
		};
		const set = (next) => { state = next; save(); apply(); sync(); refresh(); };
		wrap.addEventListener('change', (e) => { const k = e.target.dataset.key; if (k) set({ ...state, [k]: e.target.value }); });
		const setVis = (v) => { wrap.dataset.state = v; try { localStorage.setItem(VIS, v); } catch {} };
		wrap.addEventListener('click', async (e) => {
			const b = e.target.closest('button');
			if (!b) return;
			if (b.dataset.preset) set({ ...PRESETS[b.dataset.preset][1] });
			const act = b.dataset.act;
			if (act === 'open') setVis('open');
			if (act === 'min') setVis('pill');
			if (act === 'hide') setVis('hidden');
			if (act === 'theme') {
				const sel = document.querySelector('starlight-theme-select select');
				if (sel) { sel.value = isDark() ? 'light' : 'dark'; sel.dispatchEvent(new Event('change')); }
			}
			if (act === 'copy') {
				const parts = ROWS.filter(([k]) => state[k] !== TODAY[k]).map(([k]) => `${k}.${state[k]}`);
				const url = new URL(location.href);
				url.hash = '';
				url.searchParams.delete('look');
				if (parts.length) url.search = `${url.search ? `${url.search}&` : '?'}look=${parts.join('~')}`;
				try { await navigator.clipboard.writeText(url.toString()); b.textContent = 'Copied'; }
				catch { prompt('Copy this link:', url.toString()); }
				setTimeout(() => { b.textContent = 'Copy link'; }, 1500);
			}
		});
		addEventListener('keydown', (e) => {
			if (e.key !== '.' || e.metaKey || e.ctrlKey || e.altKey || e.target.closest?.('input, textarea, select, [contenteditable]')) return;
			setVis(wrap.dataset.state === 'open' ? 'hidden' : 'open');
		});
		let vis = 'open';
		try { vis = localStorage.getItem(VIS) || 'open'; } catch {}
		if (new URLSearchParams(location.search).get('look') === 'off') vis = 'hidden';
		wrap.dataset.state = vis;
		sync();
	}

	const init = () => {
		addPageParts();
		const wire = startWire();
		const field = startField();
		const refresh = () => { wire?.(); field(); };
		// Starlight's light/dark switch changes data-theme; redraw what reads colours in script.
		new MutationObserver(refresh).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
		buildPanel(refresh);
		refresh();
	};
	if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
