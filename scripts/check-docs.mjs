// Docs gate (plan docs-reorg, Bước 5). Node built-ins only. Run: npm run check:docs
//   node scripts/check-docs.mjs                     check everything
//   node scripts/check-docs.mjs --snapshot-anchors  rewrite scripts/docs-anchors.json from the CURRENT pages
//   node scripts/check-docs.mjs --list-tags         print the tags defined in src/ (to extend docs-map.json)
// Rules: 1 internal links + anchors  2 tag/export -> page map  3 work/active metadata  4 anchor compatibility  5 orphan pages.
import { readFileSync, readdirSync, statSync, existsSync, writeFileSync } from 'node:fs';
import { join, dirname, resolve, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const rel = (p) => relative(ROOT, p).split(sep).join('/');
const read = (p) => readFileSync(p, 'utf8');
const args = new Set(process.argv.slice(2));

// Files whose links are not checked: historical (CHANGELOG) or being removed by the docs reorg.
const SKIP_LINK_CHECK = [/^CHANGELOG\.md$/, /^docs\/internal\/(plans|research|history)\//];
const ANCHOR_DIRS = ['docs/components', 'docs/guides', 'docs/customization'];

function walk(dir, out = []) {
  if (!existsSync(dir)) return out;
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules' || name.startsWith('.')) continue;
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
}

// Markdown with fenced code blocks blanked (line count kept, so line numbers stay right).
function stripFences(text) {
  const lines = text.split('\n');
  let fence = null;
  return lines.map((line) => {
    const m = /^\s{0,3}(\x60{3,}|~{3,})/.exec(line);
    if (fence) {
      if (m && m[1][0] === fence[0] && m[1].length >= fence.length && /^\s{0,3}[\x60~]+\s*$/.test(line)) fence = null;
      return '';
    }
    if (m) { fence = m[1]; return ''; }
    return line;
  });
}

// GitHub heading slug: lowercase, keep unicode letters / marks / digits / '-' / '_', spaces -> '-', drop the rest.
function slugify(text) {
  return text
    .normalize('NFC')
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}\s_-]/gu, '')
    .replace(/\s/g, '-');
}
function headingText(raw) {
  return raw
    .replace(/\s+#+\s*$/, '')
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/(\x60+)([^\x60]*?)\1/g, (_, _q, code) => code.replace(/[<>]/g, '')) // code span text is literal
    .replace(/<[^>]+>/g, '')
    .replace(/[*]/g, '')
    .replace(/(^|[^\w])_([^_]+)_(?=[^\w]|$)/g, '$1$2')
    .trim();
}

const anchorCache = new Map();
function anchorsOf(file) {
  if (anchorCache.has(file)) return anchorCache.get(file);
  const set = new Set();
  const seen = new Map();
  for (const line of stripFences(read(file))) {
    const h = /^ {0,3}#{1,6}\s+(.*)$/.exec(line);
    if (h) {
      const base = slugify(headingText(h[1]));
      const n = seen.get(base) ?? 0;
      seen.set(base, n + 1);
      set.add(n === 0 ? base : base + '-' + n);
    }
    for (const m of line.matchAll(/\bid\s*=\s*["']([^"']+)["']/g)) set.add(m[1]);
  }
  anchorCache.set(file, set);
  return set;
}

// Links: [text](target) outside fences and inline code. Reference-style and bare URLs are not checked.
function linksOf(file) {
  const out = [];
  stripFences(read(file)).forEach((line, i) => {
    const clean = line.replace(/(\x60+)[^\x60]*?\1/g, (s) => ' '.repeat(s.length));
    for (const m of clean.matchAll(/\]\(\s*(<[^>]*>|[^)\s]*)(?:\s+(?:"[^"]*"|'[^']*'))?\s*\)/g)) {
      out.push({ line: i + 1, target: m[1].replace(/^<|>$/g, '') });
    }
  });
  return out;
}

const errors = [];
const fail = (group, msg) => errors.push({ group, msg });

const mdFiles = [
  ...walk(join(ROOT, 'docs')).filter((p) => p.endsWith('.md')),
  ...['README.md', 'AGENTS.md', 'CHANGELOG.md'].map((n) => join(ROOT, n)).filter(existsSync),
];

// ---- --snapshot-anchors
const anchorsFile = join(ROOT, 'scripts/docs-anchors.json');
if (args.has('--snapshot-anchors')) {
  const snap = {};
  for (const f of mdFiles.map(rel).sort()) {
    if (!ANCHOR_DIRS.some((d) => f.startsWith(d + '/'))) continue;
    snap[f] = [...anchorsOf(join(ROOT, f))].filter(Boolean).sort();
  }
  writeFileSync(anchorsFile, JSON.stringify(snap, null, 2) + '\n');
  console.log('docs-anchors.json: ' + Object.keys(snap).length + ' pages, ' + Object.values(snap).reduce((a, b) => a + b.length, 0) + ' anchors');
  process.exit(0);
}

// ---- tags defined in src (customElements.define / defineElement), tests / stories / sample excluded
function definedTags() {
  const tags = new Set();
  for (const p of walk(join(ROOT, 'src'))) {
    const f = rel(p);
    if (!f.endsWith('.js') || /\.(test|browser-test|stories|engines\.browser-test)\.js$/.test(f) || f.startsWith('src/base/sample/') || f.startsWith('src/vendor/')) continue;
    for (const m of read(p).matchAll(/(?:customElements\.define|defineElement)\(\s*['"]([a-z][a-z0-9]*(?:-[a-z0-9]+)+)['"]/g)) tags.add(m[1]);
  }
  return [...tags].sort();
}
if (args.has('--list-tags')) { console.log(definedTags().join('\n')); process.exit(0); }

// ---- 1. links + anchors
let linkCount = 0;
const intoRemoved = {};
for (const abs of mdFiles) {
  const f = rel(abs);
  if (SKIP_LINK_CHECK.some((re) => re.test(f))) continue;
  for (const { line, target } of linksOf(abs)) {
    if (!target || /^[a-z][a-z0-9+.-]*:/i.test(target) || target.startsWith('//')) continue; // external / mailto / data
    linkCount++;
    const [pathPart, ...hashParts] = target.split('#');
    const hash = hashParts.join('#');
    const dest = pathPart ? resolve(dirname(abs), decodeURI(pathPart.split('?')[0])) : abs;
    const where = f + ':' + line + ' -> ' + target;
    if (!existsSync(dest)) { fail('link: target file missing', where); continue; }
    if (/^docs\/internal\/(plans|research|history)(\/|$)/.test(rel(dest))) intoRemoved[f] = (intoRemoved[f] ?? 0) + 1;
    if (hash && statSync(dest).isFile() && dest.endsWith('.md')) {
      const a = anchorsOf(dest);
      if (!a.has(hash) && !a.has(decodeURIComponent(hash))) fail('link: anchor missing', where);
    }
  }
}

// ---- 2. tag/export -> page map
const mapPath = join(ROOT, 'scripts/docs-map.json');
const map = JSON.parse(read(mapPath));
const tags = definedTags();
for (const t of tags) if (!map.tags?.[t]) fail('map: tag not in docs-map.json', t);
for (const [t, page] of Object.entries(map.tags ?? {})) if (!tags.includes(t)) fail('map: tag in docs-map.json is not defined in src (stale)', t);
const pkg = JSON.parse(read(join(ROOT, 'package.json')));
for (const e of Object.keys(pkg.exports ?? {})) if (!(e in (map.exports ?? {}))) fail('map: package export not in docs-map.json', e);
for (const e of Object.keys(map.exports ?? {})) if (!(e in (pkg.exports ?? {}))) fail('map: export in docs-map.json is not in package.json (stale)', e);
const catalogPath = join(ROOT, 'docs/components/README.md');
const catalogLinks = new Set(linksOf(catalogPath).map((l) => rel(resolve(dirname(catalogPath), l.target.split('#')[0] || '.'))));
const pages = new Set([...Object.values(map.tags ?? {}), ...Object.values(map.exports ?? {}).filter((v) => v)]);
for (const page of [...pages].sort()) {
  if (!existsSync(join(ROOT, page))) fail('map: mapped page does not exist', page);
  else if (page.startsWith('docs/components/') && !catalogLinks.has(page)) fail('map: mapped page not linked from docs/components/README.md', page);
}

// ---- 3. work/active metadata
for (const p of walk(join(ROOT, 'docs/internal/work/active')).filter((p) => p.endsWith('.md'))) {
  const f = rel(p);
  const lines = read(p).split('\n');
  const h1 = lines.findIndex((l) => /^# \S/.test(l));
  const rest = h1 < 0 ? [] : lines.slice(h1 + 1);
  const first = rest.findIndex((l) => l.trim() !== '');
  if (h1 < 0) fail('active: metadata', f + ' has no H1');
  else if (first < 0 || rest[first] !== 'Status: active') fail('active: metadata', f + ': first non-blank line after the H1 must be exactly "Status: active"');
  else if (!/^Owner-decision: \d{4}-\d{2}-\d{2}\b/.test(rest[first + 1] ?? '')) fail('active: metadata', f + ': the line after "Status: active" must start "Owner-decision: YYYY-MM-DD"');
}

// ---- 4. anchor compatibility
const recorded = JSON.parse(read(anchorsFile));
for (const [page, list] of Object.entries(recorded)) {
  const abs = join(ROOT, page);
  if (!existsSync(abs)) { fail('anchors: recorded page missing', page); continue; }
  const have = anchorsOf(abs);
  for (const a of list) if (!have.has(a)) fail('anchors: recorded anchor gone', page + '#' + a);
}

// ---- 5. orphans: every docs/**/*.md outside docs/internal/ must be linked from at least one OTHER .md
const linked = new Set();
for (const abs of mdFiles) {
  if (/^CHANGELOG\.md$/.test(rel(abs))) continue;
  for (const { target } of linksOf(abs)) {
    if (!target || /^[a-z][a-z0-9+.-]*:/i.test(target) || target.startsWith('//')) continue;
    const dest = target.split('#')[0] ? resolve(dirname(abs), decodeURI(target.split('#')[0].split('?')[0])) : abs;
    if (dest !== abs) linked.add(rel(dest));
  }
}
for (const abs of mdFiles) {
  const f = rel(abs);
  if (f.startsWith('docs/') && !f.startsWith('docs/internal/') && !linked.has(f)) fail('orphan: page not linked from any other .md', f);
}

// ---- report
const groups = new Map();
for (const e of errors) { if (!groups.has(e.group)) groups.set(e.group, []); groups.get(e.group).push(e.msg); }
for (const [g, msgs] of groups) { console.error('\n[' + g + '] ' + msgs.length); for (const m of msgs) console.error('  ' + m); }
const removedTotal = Object.values(intoRemoved).reduce((a, b) => a + b, 0);
if (removedTotal) console.log('note: ' + removedTotal + ' link(s) in ' + Object.keys(intoRemoved).length + ' file(s) point into docs/internal/plans|research|history (to be removed)');
console.log('check:docs: ' + mdFiles.length + ' md files, ' + linkCount + ' internal links, ' + tags.length + ' tags, ' + Object.keys(recorded).length + ' anchor pages, ' + errors.length + ' error(s)');
process.exit(errors.length ? 1 : 0);
