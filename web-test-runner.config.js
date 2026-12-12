import { readdirSync, statSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { homedir } from 'node:os';
import { playwrightLauncher, playwright } from '@web/test-runner-playwright';

/**
 * Launch options for Firefox / WebKit (v0.25.0 SSR group): the build pinned by Playwright when installed (CI:
 * `npx playwright-core install`), else TD_FIREFOX_PATH / TD_WEBKIT_PATH, else the newest cached build in
 * ~/Library/Caches/ms-playwright (same fallback as test/tokens/tokens.spec.mjs).
 */
function engineLaunchOptions(name) {
  try {
    if (existsSync(playwright[name].executablePath())) return {};
  } catch { /* unknown → fall back */ }
  const env = { firefox: process.env.TD_FIREFOX_PATH, webkit: process.env.TD_WEBKIT_PATH }[name];
  if (env) return { executablePath: env };
  const cache = join(homedir(), 'Library', 'Caches', 'ms-playwright');
  const rel = { firefox: 'firefox/Nightly.app/Contents/MacOS/firefox', webkit: 'pw_run.sh' }[name];
  if (!rel || !existsSync(cache)) return {};
  const dirs = readdirSync(cache).filter((d) => d.startsWith(`${name}-`))
    .sort((a, b) => Number(b.split('-')[1]) - Number(a.split('-')[1]));
  for (const d of dirs) {
    const exe = join(cache, d, rel);
    if (existsSync(exe)) return { executablePath: exe };
  }
  return {};
}

/** v0.31.0: engines tests driving REAL mouse drags (one group each = own browser instances). */
/** v0.35.0: + td-cropper pointer (real mouse drags, synthetic pinch, wheel). */
const POINTER_FILES = ['src/display/td-v031-sortable.engines.browser-test.js', 'src/form/td-v031-repeater-sortable.engines.browser-test.js',
  'src/form/td-v035-cropper.engines.browser-test.js',
  // v0.144.0: real mouse drags on the focal dialog's image + the previews strip
  'src/feedback/td-v1440-focal-previews.engines.browser-test.js',
  // v0.36.0: real modifier + mouse clicks on the media grid
  'src/display/td-v036-media-grid-shortcuts.engines.browser-test.js', 'src/feedback/td-v036-media-picker-shortcuts.engines.browser-test.js',
  'src/feedback/td-v036-lightbox-menu-dismiss.engines.browser-test.js',
  // v0.37.0: real (Shift+) clicks on td-table row selection
  'src/display/td-v037-table-selection.engines.browser-test.js',
  // v0.43.0: real mouse drags on the td-media-gallery handles
  'src/form/td-v043-media-gallery-sort.engines.browser-test.js',
  // v0.137.0: real mouse drags on the two thumbs + the track of the range slider
  'src/form/td-v1370-slider-range.engines.browser-test.js',
  // real :hover — headless Firefox only updates :hover for the focused page, so it cannot share a browser with other files
  'src/styles/td-v036-solid-colours.engines.browser-test.js',
  // v0.152.0: real :hover on the inline links (--td-inline-link-hover-*)
  'src/styles/td-v152-ovr-tokens.engines.browser-test.js',
  // v0.154.0: real :hover on a pressed td-action-button (--td-action-btn-on-bg)
  'src/styles/td-v154-action-button-on.engines.browser-test.js',
  'src/feedback/td-v036-toast-placement.engines.browser-test.js',
  // v0.69.0: real :hover / :active on a plain button (label colour only) — its own browser instances, same reason
  'src/form/td-v069-button-plain.engines.browser-test.js',
  // v0.73.0: td-cropper mode="pan" — real mouse drags on the stage and on the zoom slider, synthetic pinch, wheel
  'src/form/td-v073-cropper-pan.engines.browser-test.js',
  // v0.78.0: TdModal backdropCloses — real presses / drags on the scrim and the dialog
  'src/feedback/td-v078-modal-backdrop.engines.browser-test.js',
  // v0.79.0: td-media-field placeholder — real :hover reveal of the corner X, real hit testing over the image
  'src/form/td-v079-media-field-placeholder.engines.browser-test.js',
  // v0.95.0: td-card — real mouse :hover on the whole-card link (image edge / --surface fill)
  'src/display/td-v095-card.engines.browser-test.js',
  // v0.96.0: external overlay (wp.media-like) — real mouse presses on the fake panel / scrim
  'src/feedback/td-v096-modal-external.engines.browser-test.js',
  // v0.118.0: TdMenu submenu — real mouse hover intent + safe triangle (Firefox: hover only on the focused page)
  'src/feedback/td-v118-menu-submenu.engines.browser-test.js',
  // v0.123.0: td-table pinned column — real :hover rows (plain / hover / selected + hover paint the same colour)
  'src/display/td-v123-table-sticky-col.engines.browser-test.js',
  // v0.142.0: createSortable on a table — real mouse drags (sendMouse + pointer capture)
  'src/display/td-v1420-create-sortable.engines.browser-test.js'];

/** All src stories (for src/stories-dom.browser-test.js). */
function storyFiles(dir = 'src', out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) storyFiles(p, out);
    else if (p.endsWith('.stories.js')) out.push(`/${p}`);
  }
  return out;
}

/**
 * Stories import CSS for Storybook (`import './x.css'`); in the test browser such imports load as empty modules
 * (tagged `?td-css-module` so real `<link href="/td.css">` requests are untouched). `/__stories.js` lists them.
 */
const storiesPlugin = {
  name: 'td-stories',
  transformImport({ source }) {
    return source.endsWith('.css') ? `${source}?td-css-module` : undefined;
  },
  serve(ctx) {
    if (ctx.url.includes('?td-css-module')) return { body: 'export {};', type: 'js' };
    if (ctx.path === '/__stories.js') return { body: `export default ${JSON.stringify(storyFiles())};`, type: 'js' };
    return undefined;
  },
};

/**
 * v0.86.0: `/__td-env.js` hands env flags to browser tests (they cannot read process.env). `strictPerf` = TD_PERF_STRICT=1
 * (src/form/td-v086-dropdown-perf.browser-test.js: the real acceptance thresholds instead of the wide CI ones).
 */
const envPlugin = {
  name: 'td-env',
  serve(ctx) {
    if (ctx.path === '/__td-env.js') {
      return { body: `export default ${JSON.stringify({ strictPerf: process.env.TD_PERF_STRICT === '1' })};`, type: 'js' };
    }
    return undefined;
  },
};

/**
 * v0.64.0 (ADR 0034, plan M3): TD_DIST=1 serves the COMMITTED minified bytes for every shipped kit module (/index.js,
 * /src/**\/*.js without tests / stories) and /td.css from dist/ — a URL rewrite only, no transform. Test files are untouched
 * and import the kit relatively, so the suite runs on dist. Rewritten responses carry `x-td-variant: dist`
 * (*.dist.browser-test.js, only run with TD_DIST, asserts it).
 */
const DIST = process.env.TD_DIST === '1';
const SHIPPED = /^\/(index\.js|src\/.+\.js)$/;
const NOT_SHIPPED = /\.(test|browser-test|stories)\.js$|\.spec\./;
async function distMiddleware(ctx, next) {
  const path = ctx.path;
  if (!path.includes('..') && (path === '/td.css' || (SHIPPED.test(path) && !NOT_SHIPPED.test(path)))
    && existsSync(join('dist', path))) {
    ctx.url = `/dist${ctx.url}`;
    await next();
    ctx.set('x-td-variant', 'dist');
    return;
  }
  await next();
}

/**
 * Real-browser test runner (ISSUE-1). The form-association suite needs a REAL
 * browser: `attachInternals()`, native `FormData`, constraint validation,
 * `<fieldset disabled>`, `requestSubmit()`, label association, and
 * `formStateRestoreCallback` cannot be proven by the Node + DOM-shim tests.
 *
 * Browser tests are named `*.browser-test.js` (NOT `*.test.js`) so the `node --test`
 * glob in `npm run test:node` can never load them into Node, where `document` /
 * `customElements` / `attachInternals` do not exist.
 */
export default {
  files: ['src/**/*.browser-test.js', '!src/**/*.scrollbar.browser-test.js', '!src/**/*.ssr.browser-test.js',
    '!src/**/*.engines.browser-test.js', ...(DIST ? [] : ['!src/**/*.dist.browser-test.js'])],
  middleware: DIST ? [distMiddleware] : [],
  nodeResolve: true,
  plugins: [storiesPlugin, envPlugin],
  browsers: [playwrightLauncher({ product: 'chromium' })],
  // Headless Playwright hides scrollbars (--hide-scrollbars); the scroll-lock gutter suite (v0.22.1) needs a real
  // classic scrollbar to prove the page does not jump sideways, so it runs in its own group with them shown.
  groups: [{
    name: 'scrollbars',
    // v0.91.0: + the gutter-colour suite (real classic scrollbar → the scrollbar-gutter path; it also runs in the engines group)
    // v0.99.0: + the host `scrollbar-gutter: stable` suite
    files: ['src/**/*.scrollbar.browser-test.js', 'src/utils/scroll-lock.gutter.engines.browser-test.js',
      'src/utils/scroll-lock.host-gutter.engines.browser-test.js',
      // v0.150.0: + the default padding path (modal full-bleed, toasts / td-scroll-top keep their place)
      'src/utils/scroll-lock.padding.engines.browser-test.js'],
    browsers: [playwrightLauncher({ product: 'chromium', launchOptions: { ignoreDefaultArgs: ['--hide-scrollbars'] } })],
  }, {
    // v0.25.0 (ADR 0012): SSR hydrate in place must hold in every engine — Chromium, Firefox AND WebKit.
    name: 'ssr',
    files: ['src/**/*.ssr.browser-test.js'],
    browsers: [
      playwrightLauncher({ product: 'chromium' }),
      playwrightLauncher({ product: 'firefox', launchOptions: engineLaunchOptions('firefox') }),
      playwrightLauncher({ product: 'webkit', launchOptions: engineLaunchOptions('webkit') }),
    ],
  }, {
    // v0.27.0: behaviour of the dsuite batch-1 components (td-otp-input, td-drawer, td-copy) in every engine.
    // TD_WTR_ENGINES=firefox (CI: one job per engine) narrows THIS group's browsers; default: all three.
    name: 'engines',
    // v0.116.0: + the td embed bundle on a hostile page (test/embed/, loads the BUILT dist/embed/td-embed.js)
    files: ['src/**/*.engines.browser-test.js', 'test/embed/*.engines.browser-test.js', ...POINTER_FILES.map((f) => `!${f}`)],
    browsers: [
      playwrightLauncher({ product: 'chromium' }),
      playwrightLauncher({ product: 'firefox', launchOptions: engineLaunchOptions('firefox') }),
      playwrightLauncher({ product: 'webkit', launchOptions: engineLaunchOptions('webkit') }),
    ].filter((b) => (process.env.TD_WTR_ENGINES || 'chromium,firefox,webkit').split(',').includes(b.product)),
  }, ...POINTER_FILES.map((file, i) => ({
    // v0.31.0: real mouse drags (sendMouse + pointer capture). Firefox routes a mouse release of ANOTHER page of the same
    // browser instance (e.g. its afterEach resetMouse) to the element holding the capture here, so each of these files
    // runs alone in its own browser instances.
    name: `pointer-${i + 1}`,
    files: [file],
    browsers: [
      playwrightLauncher({ product: 'chromium' }),
      playwrightLauncher({ product: 'firefox', launchOptions: engineLaunchOptions('firefox') }),
      playwrightLauncher({ product: 'webkit', launchOptions: engineLaunchOptions('webkit') }),
    ],
  }))],
  testFramework: {
    config: { ui: 'bdd', timeout: '10000' },
  },
};
