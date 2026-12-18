// Markdown extensions for the case study (a Satteri mdast plugin):
//   ::figure{name="system-map"}               the figure's light and dark SVGs, inline, from src/figures/
//   ::::tradeoffs ... ::::                   a section's trade-off cards, grouped in a grid
//   :::tradeoff[Title]{words="70" from="Each trace must sit"} ... :::  one trade-off card
//   :::limitation[Title]{words="60"} ... :::  a limitations card
//   :::keynumbers{words="40"} - item ... :::  key-number tiles
//   ::::skills ... ::::  :::skill[tripwire-setup] ... :::  the skills' cards, on a figure card, drawn like the MCP tools figure
//   :yes[Yes]  :no[No]  :us[Tripwire]          table cells: a check mark, a cross, and the row to highlight
//   ::caption[Text]  ::caption[Text]{table}  a figure's or a table's caption (no number)
// `words` and `from` make a draft note: about how many words the card could replace, and the
// first words of the paragraph they're in. Figures get the zoom button from starlight-image-zoom.
import { readFileSync } from 'node:fs';

const FIG_DIR = new URL('../figures/', import.meta.url);
const CARDS = {
  tradeoff: { label: 'Trade-off', icon: '<path d="M12 3v18M5 21h14M3 7h18M6 7l-3 7a3 3 0 0 0 6 0zM18 7l-3 7a3 3 0 0 0 6 0z"/>' },
  limitation: { label: 'Limitations', icon: '<circle cx="12" cy="12" r="9"/><path d="M12 8v5M12 16.5v.5"/>' },
  keynumbers: { label: 'Key numbers', icon: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>' },
};

const el = (tagName, cls, children = []) => ({ type: 'paragraph', data: { hName: tagName, hProperties: { class: cls } }, children });
const html = (value) => ({ type: 'html', value });

const esc = (t) => t.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
// Same markup starlight-image-zoom puts around images, so its click-to-zoom works on these figures.
const zoomable = (svg) => {
  const label = (svg.match(/aria-label="([^"]*)"/) || [])[1] || '';
  return `<starlight-image-zoom-zoomable>${svg}<button aria-label="Zoom image: ${label}" class="starlight-image-zoom-control"><svg aria-hidden="true" fill="currentColor" viewBox="0 0 24 24"><use href="#starlight-image-zoom-icon-zoom"></use></svg></button></starlight-image-zoom-zoomable>`;
};

// Figures set on a card of their own, so they stand out from the page (.tw-fig--card in figures.css).
const CARD_FIGURES = ['park-bot', 'park-bot-fails', 'park-bot-test', 'park-bot-trace', 'park-bot-traces', 'step-signal', 'step-traces', 'step-judge', 'step-clusters', 'silent-failure', 'prompt-runs', 'flags-to-clusters',
  'bots-visit', 'plant-bug', 'grade-tripwire', 'realism', 'clusterer-summarize', 'clusterer-join', 'cli-commands', 'existing-solutions', 'api-mcp', 'mcp-investigate', 'mcp-tools'];
// Figures that play an animation once they scroll into view (FIGS.startPlayers in scripts/figures/figs.js):
// figure name -> drawing function. Their static SVGs stay in the page for no-JS, print and reduced motion.
const PLAYED = { 'silent-failure': 'figA', 'flags-to-clusters': 'figB', 'park-bot-traces': 'parkBotTraces',
  'step-traces': 'stepTraces', 'step-clusters': 'stepClusters',
  'bots-visit': 'figBots', 'plant-bug': 'figPlant', 'grade-tripwire': 'figCompare',
  'clusterer-summarize': 'figSummarize', 'clusterer-join': 'figJoin',
  'poller-checks': 'pollerChecks', 'mcp-investigate': 'mcpInvestigate' };
// Animated figures whose opening frame matters too: figure name -> the still figure shown above it for readers who
// won't see the animation (.tw-fig--still in figures.css).
const STILLS = {};
const REPLAY = '<div class="loop-controls"><button type="button" data-replay>Replay</button></div>';
const LOOP_SCRIPT = '<script src="/figures/loop.js" defer></script>';

// Figures drawn narrower than the column, shown at the same scale as the 640-wide ones (.tw-fig--narrow in figures.css).
const NARROW_FIGURES = ['step-signal'];
function figureHtml(name, modifier = '') {
  const played = PLAYED[name];
  // No zoom button on animated figures: the player redraws them, and zooming stopped working after it ran.
  const read = (mode) => { const svg = readFileSync(new URL(`${name}.${mode}.svg`, FIG_DIR), 'utf8'); return played ? svg : zoomable(svg); };
  // The animated "Tripwire in Action" step (3c) plays with no Replay button.
  const extra = played ? (name.startsWith('step-') ? '' : REPLAY) + LOOP_SCRIPT : '';
  return `<div class="tw-fig${modifier}${CARD_FIGURES.includes(name) ? ' tw-fig--card' : ''}${NARROW_FIGURES.includes(name) ? ' tw-fig--narrow' : ''}"${played ? ` data-anim-fig="${played}"` : ''}><div class="tw-fig__light">${read('light')}</div><div class="tw-fig__dark">${read('dark')}</div>${extra}</div>`;
}
const figure = (name) => html((STILLS[name] ? figureHtml(STILLS[name], ' tw-fig--still') : '') + figureHtml(name));

const textOf = (node) => (node.children || []).map((c) => (c.type === 'text' ? c.value : textOf(c))).join('');
const MARKS = {
  yes: (t) => `<span class="tw-yes"><span class="tw-mark" aria-hidden="true">\u2713</span> ${esc(t)}</span>`,
  no: (t) => `<span class="tw-no"><span class="tw-mark" aria-hidden="true">\u2717</span> ${esc(t)}</span>`,
  us: (t) => `<strong class="tw-us">${esc(t)}</strong>`,
};

export function caseStudyFigures() {
  return {
    name: 'case-study-figures',
    // "**Figure 3:** …" and "**Table 1:** …" paragraphs are captions: styled so each one reads as part of
    // the figure or table above it.
    paragraph(node) {
      const first = node.children?.[0];
      if (first?.type !== 'strong' || !/^(Figure|Table) \d+[a-z]?:$/.test(textOf(first).trim())) return;
      // A figure's caption also gets a rule under it, closing the figure off from the text that follows.
      const cls = textOf(first).startsWith('Figure') ? 'tw-caption tw-caption--fig' : 'tw-caption';
      return { ...node, data: { ...node.data, hProperties: { ...node.data?.hProperties, class: cls } } };
    },
    textDirective(node) {
      const mark = MARKS[node.name];
      if (mark) return html(mark(textOf(node)));
    },
    leafDirective(node) {
      // ::caption[…] under a figure, ::caption[…]{table} under a table: the same look as the old
      // "**Figure N:**" / "**Table N:**" captions, without a number. Figures' captions get the rule under them.
      if (node.name === 'caption') return el('p', 'table' in (node.attributes || {}) ? 'tw-caption' : 'tw-caption tw-caption--fig', node.children);
      if (node.name !== 'figure') return;
      const name = node.attributes?.name;
      if (!name || !/^[a-z0-9-]+$/.test(name)) throw new Error(`::figure needs a name like name="system-map" (got ${JSON.stringify(name)})`);
      return figure(name); // fails loudly if the SVG files are missing: run scripts/figures/build.mjs
    },
    containerDirective(node) {
      if (node.name === 'skills') return el('div', 'tw-skills', [...node.children]);
      if (node.name === 'skill') {
        const children = [...node.children];
        const name = children[0]?.data?.directiveLabel ? children.shift().children : [];
        return el('div', 'tw-skill', [el('p', 'tw-skill__name', name), ...children]);
      }
      if (node.name === 'tradeoffs') {
        const head = el('p', 'tw-cards__head', [{ type: 'text', value: 'Trade-offs in this section' }]);
        return el('div', 'tw-cards', [head, el('div', 'tw-cards__grid', [...node.children])]);
      }
      const card = CARDS[node.name];
      if (!card) return;
      const children = [...node.children];
      let title = [];
      if (children[0]?.type === 'paragraph' && children[0].data?.directiveLabel) title = children.shift().children;
      const head = el('div', 'tw-card__head', [
        html(`<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${card.icon}</svg>`),
        { type: 'text', value: card.label },
      ]);
      const parts = [head];
      if (title.length) parts.push(el('p', 'tw-card__title', title));
      parts.push(el('div', 'tw-card__body', children));
      const words = node.attributes?.words;
      const from = node.attributes?.from;
      const where = from ? `, from the paragraph starting \u201c${from}\u2026\u201d` : ' of the text above';
      if (words) parts.push(el('p', 'tw-card__estimate', [{ type: 'text', value: `Draft note: could replace about ${words} words${where}.` }]));
      return el('aside', `tw-card tw-card--${node.name}`, parts);
    },
  };
}
