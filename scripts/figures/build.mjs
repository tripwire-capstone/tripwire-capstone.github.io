// Draws the case study's figures as SVG files, one light and one dark version each.
//   node scripts/figures/build.mjs vivid      (or: plain, app, bold, color)
// Writes src/figures/<name>.<light|dark>.svg and public/figures/loop.js (the closed-loop animation and the
// players for Figures 1 and 4),
// and clears Astro's caches of rendered Markdown so the new figures show up.
// The figures themselves are described in figs.js; a style is a table of colors and fonts there,
// so switching every figure to another style is this one command.
import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import vm from 'node:vm';

const style = process.argv[2] || 'vivid';
const here = new URL('.', import.meta.url);
const root = new URL('../../', import.meta.url);
const source = readFileSync(new URL('figs.js', here), 'utf8');
// The site's own logos, embedded in the closed-loop figure: the dark-on-light one and the white one.
const logo = (file) => `data:image/png;base64,${readFileSync(new URL(`src/assets/${file}`, root)).toString('base64')}`;
const TRIPWIRE_LOGO = { light: logo('tripwire-logo-color.png'), dark: logo('tripwire-logo-white.png') };
// The shoe alone, from the favicon (its background square dropped), for the Tripwire window headers in Figures 4 to 7.
const favicon = readFileSync(new URL('public/favicon.svg', root), 'utf8');
const TRIPWIRE_SHOE = favicon.slice(favicon.indexOf('>', favicon.indexOf('<rect')) + 1, favicon.lastIndexOf('</svg>'));
const sandbox = { TRIPWIRE_LOGO, TRIPWIRE_SHOE, performance, Math, JSON, window: {}, document: {} };
vm.createContext(sandbox);
vm.runInContext(source + '\nthis.FIGS = FIGS;', sandbox);
const FIGS = sandbox.FIGS;
// Draw on the site's own page colours, so figures don't sit in boxes of their own.
const PAGE = { light: '#f8f3ec', dark: '#17181c' };
if (FIGS.STYLES[style]) for (const mode of ['light', 'dark']) FIGS.STYLES[style][mode].bg = PAGE[mode];
if (!FIGS.STYLES[style]) throw new Error(`Unknown style "${style}". Styles: ${Object.keys(FIGS.STYLES).join(', ')}`);

// name in the Markdown (::figure{name="..."}) -> drawing function in figs.js
const FIGURES = {
  'silent-failure': 'figA', 'closed-loop': 'closedLoop', 'system-map': 'systemMap',
  poller: 'poller', runner: 'runner', 'clusterer-prepare': 'prepare', 'clusterer-group': 'group', notifier: 'notifier',
  aws: 'aws', benchmark: 'bench', 'purity-completeness': 'purity',
  'scores-chart': 'scoresChart', 'bug-turns': 'bugChart',
  // Added after the others, so their gradient ids (numbered in drawing order) stay the same.
  terms: 'terms',
  'aws-ecs': 'awsEcs', 'aws-laminar': 'awsLaminar', 'aws-postgres': 'awsPostgres', 'aws-entry': 'awsEntry',
  'prompt-runs': 'promptRuns',
  'flags-to-clusters': 'figB',
  'park-bot': 'parkBot', 'park-bot-fails': 'parkBotFails', 'park-bot-test': 'parkBotTest',
  'poller-wait': 'pollerWait', 'poller-filters': 'pollerFilters',
  'poller-checks': 'pollerChecks',
  'runner-proof': 'runnerProof', 'runner-context': 'runnerContext',
  'notifier-repeats': 'notifierRepeats',
  'park-bot-trace': 'parkBotTrace',
  'park-bot-traces': 'parkBotTraces',
  'step-signal': 'stepSignal', 'step-traces': 'stepTraces', 'step-judge': 'stepJudge', 'step-clusters': 'stepClusters',
  'bots-visit': 'figBots', 'plant-bug': 'figPlant', 'grade-tripwire': 'figCompare', 'realism': 'figRealism',
  'clusterer-summarize': 'figSummarize', 'clusterer-join': 'figJoin',
  'cli-commands': 'cliCommands',
  'existing-solutions': 'existingSolutions',
  'manual-loop': 'manualLoop',
  'api-mcp': 'apiMcp', 'mcp-investigate': 'mcpInvestigate', 'mcp-tools': 'mcpTools',
};

const out = new URL('src/figures/', root);
mkdirSync(out, { recursive: true });
for (const [name, fn] of Object.entries(FIGURES)) {
  for (const mode of ['light', 'dark']) {
    let svg = FIGS[fn](style, mode);
    // Use the page's own font, and size to the column.
    svg = svg.replace(/font-family='[^']*' style="display:block;width:100%;height:auto"/, 'class="tw-fig__svg" style="font-family:var(--sl-font, system-ui, sans-serif);display:block;width:100%;height:auto"');
    // Ids must be unique on the page: prefix them with the figure and mode.
    const p = `${name}-${mode}-`;
    svg = svg.replace(/id="(g\d+(?:-\w+)?|s\d+)"/g, `id="${p}$1"`).replace(/url\(#(g\d+(?:-\w+)?|s\d+)\)/g, `url(#${p}$1)`);
    writeFileSync(new URL(`${name}.${mode}.svg`, out), svg + '\n');
  }
}
mkdirSync(new URL('public/figures/', root), { recursive: true });
// loop.js holds all of figs.js, so the page can draw animation frames. Several figures load it, so it
// runs once (the guard) and keeps its names to itself (the function around it). The site's client router
// swaps pages without a reload (src/components/Head.astro), so the players also start on each new page
// that has figures; the mark on <body>, which is replaced with the page, keeps them from starting twice.
const players = `FIGS.STYLES[${JSON.stringify(style)}].light.bg = ${JSON.stringify(PAGE.light)};\nFIGS.STYLES[${JSON.stringify(style)}].dark.bg = ${JSON.stringify(PAGE.dark)};\nconst start = () => {\n  if (document.body.dataset.figs || !document.querySelector('.tw-fig')) return;\n  document.body.dataset.figs = '1';\n  FIGS.startLoops();\n  FIGS.pauseOffscreenFlows();\n  FIGS.startPlayers({ style: ${JSON.stringify(style)} });\n};\nstart();\ndocument.addEventListener('astro:page-load', start);`;
writeFileSync(new URL('public/figures/loop.js', root), `// Built by scripts/figures/build.mjs (${style} style). Drives the closed-loop animation and the players for Figures 1 and 4.\n(() => {\nif (window.__twFigs) return;\nwindow.__twFigs = true;\nconst TRIPWIRE_SHOE = ${JSON.stringify(TRIPWIRE_SHOE)};\n${source}\n${players}\n})();\n`);
// Astro caches rendered Markdown by the Markdown's own text, so it wouldn't notice new SVGs.
// Clear that cache (the dev server keeps it in .astro/, builds in node_modules/.astro/) so the next
// dev server or build picks up these figures. Restart a running dev server afterwards.
for (const dir of ['.astro/', 'node_modules/.astro/']) rmSync(new URL(dir + 'data-store.json', root), { force: true });
console.log(`Drew ${Object.keys(FIGURES).length} figures in the "${style}" style.`);
