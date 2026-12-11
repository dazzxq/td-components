/**
 * v0.149.0 (K2, ADR 0055): the per-component stylesheets render exactly like td.css — Chromium / Firefox / WebKit.
 *
 * For button, input-field, checkbox, toggle, dropdown (+ the native select), modal, menu and lightbox (markup: every
 * <template> of test/contracts/<name>.html inserted as static markup; the native select of test/csp/matrix.json; the
 * lightbox opened by TdLightbox.open — the only case that runs a module, the same on every page):
 *   page A  dist/td.css
 *   page B  the <link>s of the component's closure from dist/css/manifest.json (base.css first)
 *   page C  dist/css/profiles/frontsite.css alone
 * and getComputedStyle (test/csp/style-props.json) of every element in the mount (+ the lightbox root) must be equal
 * A = B = C, without a theme attribute and with data-td-theme="dark". Then every --td-* custom property declared in
 * dist/css/base.css resolves to the same value on :root with td.css and with base.css alone (light + dark) — the
 * "golden" check of the base, without touching golden.spec.mjs.
 * Run: node test/engines/css-split.spec.mjs   (also part of npm run test:engines)
 */
import { chromium, firefox, webkit } from 'playwright-core';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve, extname } from 'node:path';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const ORIGIN = 'http://split.local';
const MIME = { '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.css': 'text/css', '.html': 'text/html' };
const PROPS = JSON.parse(readFileSync(join(ROOT, 'test/csp/style-props.json'), 'utf8'));
const CSS = JSON.parse(readFileSync(join(ROOT, 'dist/css/manifest.json'), 'utf8'));
const MATRIX = JSON.parse(readFileSync(join(ROOT, 'test/csp/matrix.json'), 'utf8'));
const BASE_TOKENS = [...new Set([...readFileSync(join(ROOT, 'dist/css/base.css'), 'utf8').matchAll(/(--td-[a-z0-9-]+)\s*:/g)].map((m) => m[1]))];

/** Every <template> body of a contract file, placeholders filled. */
function contract(name) {
  const html = readFileSync(join(ROOT, 'test/contracts', `${name}.html`), 'utf8');
  return [...html.matchAll(/<template\b[^>]*>([\s\S]*?)<\/template>/g)].map((m) => m[1]).join('\n')
    .replace(/\{(id|m|host)\}/g, 'split-$1');
}
const NATIVE = MATRIX['td-native-select'].find((s) => s.state === 'standalone').markup;

const CASES = [
  { key: 'button', html: contract('button') },
  { key: 'input-field', html: contract('input-field') },
  { key: 'checkbox', html: contract('checkbox') },
  { key: 'toggle', html: contract('switch') },
  { key: 'dropdown', html: `${contract('dropdown')}\n${NATIVE}` },
  { key: 'native-select', html: NATIVE },
  { key: 'modal', html: contract('modal') },
  { key: 'menu', html: contract('menu') },
  { key: 'lightbox', html: '', script: "const { TdLightbox } = await import('/src/feedback/td-lightbox.js'); "
    + "TdLightbox.open([{ src: '/test/fixtures/1.svg', caption: 'Chú thích' }, '/test/fixtures/2.svg'], { filmstrip: true });" },
];
for (const c of CASES) if (!CSS.components[c.key]) throw new Error(`css-split: no key ${c.key} in dist/css/manifest.json`);

function page(links) {
  return `<!doctype html><html><head><meta charset="utf-8">${links.map((h) => `<link rel="stylesheet" href="${h}">`).join('')}`
    + '</head><body><div id="mount"></div></body></html>';
}

async function serve(context, links) {
  await context.route('**/*', async (route) => {
    const u = new URL(route.request().url());
    if (u.pathname === '/page.html') return route.fulfill({ status: 200, contentType: 'text/html', body: page(links) });
    const file = join(ROOT, decodeURIComponent(u.pathname).replace(/^\/+/, ''));
    if (!file.startsWith(ROOT)) return route.fulfill({ status: 403, body: '' });
    try {
      return route.fulfill({ status: 200, contentType: MIME[extname(file)] || 'application/octet-stream', body: readFileSync(file) });
    } catch {
      return route.fulfill({ status: 404, body: '' });
    }
  });
}

const SNAPSHOT = `(props) => {
  const out = [];
  const roots = [document.getElementById('mount'), ...document.querySelectorAll('body > .td-lightbox, body > [class^="td-lightbox"]')];
  for (const root of roots) {
    for (const el of [root, ...root.querySelectorAll('*')]) {
      const cs = getComputedStyle(el);
      const path = el.tagName.toLowerCase() + '.' + [...el.classList].join('.') + '#' + out.length;
      out.push([path, props.map((p) => cs.getPropertyValue(p).trim())]);
    }
  }
  return out;
}`;

async function snapshot(browser, links, c, dark) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' });
  await serve(context, links);
  const p = await context.newPage();
  const errors = [];
  p.on('pageerror', (e) => errors.push(String(e.message || e)));
  await p.goto(`${ORIGIN}/page.html`, { waitUntil: 'load' });
  if (dark) await p.evaluate(() => document.documentElement.setAttribute('data-td-theme', 'dark'));
  await p.evaluate((html) => { document.getElementById('mount').innerHTML = html; }, c.html);
  if (c.script) await p.evaluate(`(async () => { ${c.script} })()`);
  await p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  await p.waitForTimeout(c.script ? 400 : 30);
  // open / enter animations (popup fade, lightbox) must not leave a mid-flight value: compare the end state
  await p.evaluate(() => { for (const a of document.getAnimations()) { try { a.finish(); } catch { /* infinite (spinner) */ } } });
  const snap = await p.evaluate(`(${SNAPSHOT})(${JSON.stringify(PROPS)})`);
  await context.close();
  if (errors.length) throw new Error(`${c.key}: page error ${errors[0]}`);
  return snap;
}

async function rootTokens(browser, links, dark) {
  const context = await browser.newContext();
  await serve(context, links);
  const p = await context.newPage();
  await p.goto(`${ORIGIN}/page.html`, { waitUntil: 'load' });
  if (dark) await p.evaluate(() => document.documentElement.setAttribute('data-td-theme', 'dark'));
  const out = await p.evaluate((names) => {
    const cs = getComputedStyle(document.documentElement);
    return names.map((n) => cs.getPropertyValue(n).trim());
  }, BASE_TOKENS);
  await context.close();
  return out;
}

function diff(a, b, label) {
  const errs = [];
  if (a.length !== b.length) return [`${label}: ${a.length} vs ${b.length} elements`];
  for (let i = 0; i < a.length && errs.length < 5; i += 1) {
    for (let j = 0; j < PROPS.length; j += 1) {
      if (a[i][1][j] !== b[i][1][j]) errs.push(`${label}: ${a[i][0]} ${PROPS[j]} "${a[i][1][j]}" vs "${b[i][1][j]}"`);
    }
  }
  return errs;
}

const TD = ['/dist/td.css'];
const FRONTSITE = [`/dist/css/${CSS.profiles.frontsite}`];
const frontsiteFiles = new Set(CSS.components ? Object.entries(CSS.components)
  .filter(([k]) => JSON.parse(readFileSync(join(ROOT, 'src/styles/css-deps.json'), 'utf8')).profiles.frontsite.includes(k))
  .flatMap(([, v]) => v) : []);

const failures = [];
let checks = 0;
for (const [name, type] of [['chromium', chromium], ['firefox', firefox], ['webkit', webkit]]) {
  const browser = await type.launch();
  try {
    for (const dark of [false, true]) {
      for (const c of CASES) {
        const closure = CSS.components[c.key].map((p) => `/dist/css/${p}`);
        const a = await snapshot(browser, TD, c, dark);
        const b = await snapshot(browser, closure, c, dark);
        const label = `${name} ${dark ? 'dark' : 'light'} ${c.key}`;
        if (a.length < 2) failures.push(`${label}: nothing rendered`);
        failures.push(...diff(a, b, `${label} td.css vs closure (${closure.length} files)`));
        checks += 1;
        if (CSS.components[c.key].every((p) => frontsiteFiles.has(p))) {
          failures.push(...diff(a, await snapshot(browser, FRONTSITE, c, dark), `${label} td.css vs frontsite.css`));
          checks += 1;
        }
      }
      const t = await rootTokens(browser, TD, dark);
      const bse = await rootTokens(browser, ['/dist/css/base.css'], dark);
      BASE_TOKENS.forEach((n, i) => { if (t[i] !== bse[i]) failures.push(`${name} ${dark ? 'dark' : 'light'} :root ${n}: td.css "${t[i]}" vs base.css "${bse[i]}"`); });
      checks += 1;
    }
  } finally {
    await browser.close();
  }
  console.log(`css-split: ${name} done`);
}

if (failures.length) {
  console.error(`css-split FAILED (${failures.length}):\n  ${failures.slice(0, 40).join('\n  ')}`);
  process.exit(1);
}
console.log(`css-split: ${checks} comparisons passed (${CASES.length} components × light / dark × 3 engines + ${BASE_TOKENS.length} base tokens).`);
