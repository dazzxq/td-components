/**
 * v0.32.0 — the pure core of `<td-media-picker>`: the adapter contract (JSDoc typedefs,
 * names / fields of the dsuite contract `17-codex-media-picker-r2.md` §2-3 — FINAL from v0.32), DTO normalisation,
 * error normalisation, capabilities, option resolution, list requests, latest-request-wins, selection, the initialIds
 * transaction, debounce, per-session caches and typed option tokens. No DOM, no globals.
 *
 * ADR 0013: the kit owns the reusable interaction shell; the APP owns endpoints, envelopes, auth, permissions, DTO
 * mapping, upload security and storage. The adapter is an object of callbacks — never an endpoint string.
 *
 * v0.33.0 — additive only (decision 3): `uploadFromUrl`, the
 * `uploadFromUrl` / `copyLink` capabilities, `pagination: 'cursor'|'pages'` + `MediaListRequest.page`, `upload.acceptLabel`,
 * page size 30; pure helpers for URL upload (`validateRemoteUrl`), delete / download results, filenames, default titles,
 * upload results and paging (`PageState`). v0.32 adapters keep working unchanged.
 *
 * v0.66.0 — additive only: optional `adapter.collections()` + the `collections`
 * capability, `normalizeCollections`, `collectionId` in list requests / request keys of collection-enabled sessions,
 * `initialCollection` / `collections` options. Other sessions keep the v0.65 request / key shape exactly.
 *
 * @module utils/media-picker-core
 */

// v0.113.0: the one import of this core — a pure, DOM-free geometry helper (focal point clamp + quantise)
import { clampFocal, normalizeFocalPreviews } from './crop-geometry.js';
import { derivativeProblem } from './image-edit-geometry.js';

/** @typedef {string|number|boolean|null} Scalar */
/** @typedef {Scalar|Scalar[]} FilterValue */

/**
 * @typedef {object} MediaListRequest
 * @property {string} query
 * @property {Record<string, FilterValue>} filters
 * @property {string|null} cursor opaque to the kit (always null in `pagination: 'pages'` mode)
 * @property {number} [page] v0.33 addition: 1-based page number, sent ONLY in `pagination: 'pages'` mode (decision 13)
 * @property {number} limit
 * @property {{ key: string, direction: 'asc'|'desc' }} [sort] never set by v0.32 (use a `sort` facet)
 * @property {unknown} [context] passed through, never interpreted
 * @property {Array<'image'|'video'|'file'>|null} [kinds] v0.32 addition: `selection.kinds` (adapters should filter)
 * @property {string|null} [collectionId] v0.66.0 (K8): sent ONLY in a collection-enabled session — `null` at the top
 *   level (no collection filter), the collection id inside one; other sessions never have the key (the v0.65 shape)
 * @property {AbortSignal} signal
 */

/**
 * @typedef {object} MediaCapabilities
 * @property {boolean} search
 * @property {boolean} upload
 * @property {boolean} editMetadata
 * @property {boolean} delete
 * @property {boolean} downloadOriginal
 * @property {boolean} uploadFromUrl v0.33: inferred `!!adapter.uploadFromUrl`; `false` hides the URL tab (decision 22)
 * @property {boolean} copyLink v0.33: default false (no method needed; copies the DISPLAY url `urls.preview`, decision 27)
 * @property {boolean} [collections] v0.66.0 (K8): inferred `typeof adapter.collections === 'function'` (session-level
 *   only — never read from a per-asset `capabilities`)
 * @property {boolean} editImage v0.161.0 (ADR 0060): "Sửa ảnh" — inferred `typeof adapter.createDerivative === 'function'`;
 *   `false` turns it off; a per-asset `false` narrows it (images only, never SVG / GIF — `editableKind`)
 */

/**
 * @typedef {object} MediaAsset
 * @property {string} id
 * @property {string|number} [version]
 * @property {'image'|'video'|'file'} kind
 * @property {'pending'|'processing'|'ready'|'failed'|'archived'} status
 * @property {string} name
 * @property {string} mimeType
 * @property {number} byteSize
 * @property {number} [width]
 * @property {number} [height]
 * @property {string} [createdAt]
 * @property {string} [uploadedByLabel]
 * @property {{ thumbnail: string, preview: string, video?: string }} urls adapter-provided, display only — NEVER identity.
 *   v0.159.0: optional `video` (kind 'video' only) = the playable FILE (`preview` stays the poster): the detail plays it and Copy link
 *   copies it; absent → today's poster-only behaviour
 * @property {string} [defaultAltText]
 * @property {Record<string, unknown>} metadata
 * @property {Array<{ key: string, label: string, tone?: 'neutral'|'info'|'success'|'warning'|'danger' }>} [badges]
 * @property {Partial<MediaCapabilities>} [capabilities] can only NARROW the top-level flags
 * @property {Readonly<Record<string, string|number|boolean>>} [extra] v0.132.0: a flat, frozen copy of the site's own data
 *   (≤ 50 keys; scalar values only) — the kit never renders or reads it, it is only handed to the `badges` / `detailFacts`
 *   hooks
 */

/**
 * @typedef {object} MediaPage
 * @property {MediaAsset[]} items
 * @property {string|null} nextCursor
 * @property {string|null} [previousCursor] not used by v0.32
 * @property {number} [total] integer ≥ 0; REQUIRED in `pagination: 'pages'` mode (missing → warned once, cursor UI)
 */

/**
 * v0.66.0 (K8): one collection (album) card of `adapter.collections()`. `label` / `description` are text only;
 * `coverUrl` goes through the URL gate (never `blob:`).
 * @typedef {{ id: string, label: string, count?: number, coverUrl?: string, description?: string }} CollectionCard
 */
/**
 * @typedef {object} MediaCollectionsRequest
 * @property {string} query
 * @property {Record<string, FilterValue>} filters
 * @property {unknown} [context] passed through, never interpreted
 * @property {AbortSignal} signal
 */
/** @typedef {{ items: CollectionCard[], truncated: boolean }} MediaCollectionsResult `normalizeCollections` output */

/** @typedef {{ value: Scalar, label: string, count?: number, disabled?: boolean }} FacetOption */
/** @typedef {{ key: string, label: string, type: 'single'|'multiple'|'toggle', options: FacetOption[] }} FacetDescriptor */

/**
 * @typedef {object} FieldDescriptor
 * @property {string} key
 * @property {string} label
 * @property {'upload'|'asset'} [scope]
 * @property {'text'|'textarea'|'url'|'select'|'multiselect'|'date'|'readonly'} control
 * @property {boolean} [required]
 * @property {string} [helpText]
 * @property {FacetOption[]} [options]
 * @property {(query: string, o: { signal: AbortSignal }) => Promise<FacetOption[]>} [loadOptions]
 * @property {(label: string, o: { signal: AbortSignal }) => Promise<FacetOption>} [createOption]
 * @property {(values: Record<string, unknown>, asset?: MediaAsset) => boolean} [visibleWhen]
 */

/** @typedef {{ loaded: number, total?: number, percent?: number }} UploadProgress */
/**
 * @typedef {object} UploadResult
 * @property {MediaAsset} asset
 * @property {{ outcome: 'created' } | { outcome: 'exact-reused', matchedAssetId: string }} deduplication
 */
/** @typedef {{ id: string, label: string, kind?: string, href?: string }} UsageSummary */
/**
 * @typedef {{ status: 'deleted', id: string } | { status: 'blocked', reason: 'in-use', usageCount: number,
 *   usages: UsageSummary[], truncated?: boolean }} DeleteResult
 */
/** @typedef {{ url: string, filename: string, expiresAt?: string } | { blob: Blob, filename: string }} DownloadResult */

/**
 * @typedef {Error & { code: 'validation'|'unauthorized'|'forbidden'|'conflict'|'not-found'|'rate-limited'|'network'|'server',
 *   userMessage?: string, fieldErrors?: Record<string, string[]>, retryable?: boolean }} MediaAdapterError
 */

/**
 * @typedef {object} MediaPickerAdapter
 * @property {(request: MediaListRequest) => Promise<MediaPage>} list
 * @property {(request: { query: string, filters: Record<string, FilterValue>, context?: unknown,
 *   collectionId?: string|null, signal: AbortSignal }) => Promise<FacetDescriptor[]>} [facets] v0.66.0 (K8):
 *   `collectionId` as in `MediaListRequest` (collection-enabled sessions only)
 * @property {(id: string, o: { context?: unknown, signal: AbortSignal }) => Promise<MediaAsset>} get
 * @property {(file: File, o: { fields: Record<string, unknown>, context?: unknown, collectionId?: string|null,
 *   signal: AbortSignal, onProgress(p: UploadProgress): void }) => Promise<UploadResult>} [upload] `collectionId`
 *   (v0.66.0, K8): present only in a collection-enabled session
 * @property {(id: string, patch: { fields: Record<string, unknown>, version?: string|number },
 *   o: { context?: unknown, signal: AbortSignal }) => Promise<MediaAsset>} [update]
 * @property {(url: string, o: { fields: Record<string, unknown>, context?: unknown, collectionId?: string|null,
 *   signal: AbortSignal, onProgress?(p: UploadProgress): void }) => Promise<UploadResult>} [uploadFromUrl] v0.33
 *   (decision 22): `url` is the normalised `href` of `validateRemoteUrl` (UX only — the SERVER must block SSRF, decision
 *   23); `collectionId` (v0.66.0, K8): present only in a collection-enabled session
 * @property {(id: string, o: { context?: unknown, signal: AbortSignal }) => Promise<DeleteResult>} [delete] the SERVER
 *   checks usage + permission; the kit never does (decision 24)
 * @property {(id: string, o: { rendition: 'original', context?: unknown, signal: AbortSignal })
 *   => Promise<DownloadResult>} [download] decision 25 (a blob is only ever downloaded, never opened)
 * @property {(o: { sourceAssetId: string, crop: { normalized: { x: number, y: number, width: number, height: number } },
 *   focalPoint: { x: number, y: number } | null, signal: AbortSignal }) => Promise<MediaAsset>} [createCropDerivative]
 *   v0.119.0 (QĐ4): `crop.output: 'new-asset'` — the SITE cuts the crop server-side and returns the new asset (normalised
 *   like a list asset); a whole-image box arrives as `{ x: 0, y: 0, width: 1, height: 1 }`. Not a capability flag.
 * @property {(o: { sourceAssetId: string, edits: import('./image-edit-geometry.js').ImageEdits, signal: AbortSignal,
 *   context?: unknown }) => Promise<MediaAsset>} [createDerivative] v0.161.0 (ADR 0060): the picker's "Sửa ảnh" — the SITE
 *   makes a NEW image from the source with the normalised recipe (`edits`: rotate → flip → crop in the oriented image →
 *   adjustments) and returns it; the result must be a new (`id !== sourceAssetId`) `kind: 'image'` asset with positive
 *   integer `width` / `height` (`runCreateDerivative`). Turns the `editImage` capability on. Separate from `createCropDerivative`.
 * @property {(request: MediaCollectionsRequest) => Promise<{ items: CollectionCard[], truncated?: boolean }>} [collections]
 *   v0.66.0 (K8): the collection cards matching `query` / `filters` (≤ 20, `normalizeCollections`); the method's
 *   presence turns the `collections` capability on. `upload` / `uploadFromUrl` / `facets` then also get `collectionId`.
 */

/**
 * @typedef {object} UsageDraft
 * @property {string} altText
 * @property {string} [caption]
 * @property {{ normalized: { x: number, y: number, width: number, height: number },
 *   pixels?: { x: number, y: number, width: number, height: number }, aspectRatio?: number } | null} [crop]
 * @property {{ x: number, y: number } | null} [focalPoint]
 * @property {string} [derivedFromAssetId] v0.119.0 (QĐ4): with `crop.output: 'new-asset'` only — the asset this server-made
 *   crop derivative was cut from (absent for 'metadata'); v0.161.0: also for an asset made by "Sửa ảnh" in this open (its source)
 */
/** @typedef {{ assetId: string, asset: MediaAsset, usage: UsageDraft }} SelectedMedia */
/**
 * @typedef {{ status: 'selected', selection: SelectedMedia[] }
 *   | { status: 'cancelled', reason: 'close'|'escape'|'programmatic', selection: [] }} PickerOutcome
 */

/**
 * @typedef {object} OpenMediaPickerOptions
 * @property {MediaPickerAdapter} adapter
 * @property {Partial<MediaCapabilities>} [capabilities] missing → inferred from the adapter methods
 * @property {FieldDescriptor[]} [assetFields]
 * @property {FieldDescriptor[]} [uploadFields]
 * @property {{ mode: 'single'|'multiple', maxItems?: number, initialIds?: string[],
 *   kinds?: Array<'image'|'video'|'file'>, minSize?: { width?: number, height?: number }, aspectRatio?: number }} selection
 *   v0.161.0: `aspectRatio` (number in [0.01, 100], open() only; else a TypeError) — a non-blocking hint: an image whose
 *   known size misses it by more than 1 % shows a warning + "Cắt thành {ratio}" in the detail (no forced crop step)
 * @property {{ enabled?: boolean, aspectRatio?: number, allowFocalPoint?: boolean, mode?: 'box'|'pan'|'focal',
 *   shape?: 'rect'|'circle', focalPoint?: { x: number, y: number },
 *   initial?: { normalized: { x: number, y: number, width: number, height: number } } | { x: number, y: number, width: number, height: number } | null,
 *   focalPointOptional?: boolean, presets?: Array<{ label: string, ratio: number|null }>, ratioLabel?: string,
 *   output?: 'metadata'|'new-asset', skipWhenMatching?: boolean }} [crop] v0.129.0: `skipWhenMatching: false` keeps the crop step for an image already at the locked ratio (only `false` disables the skip). v0.119.0: `initial` (the stored crop, reopened; only for the single preselected
 *   asset), `focalPoint` also seeds box / pan (with `allowFocalPoint`, same asset only), `focalPointOptional`, `presets` /
 *   `ratioLabel` per call, `output: 'new-asset'` (→ `adapter.createCropDerivative`). v0.35 (`mode` / `shape`: v0.75.0 — `pan` keeps the crop frame still and moves the image, `circle` rounds it; see `<td-cropper>`;
 *   v0.113.0 `focal`: no frame, only the focal point — on without `enabled`, `usage.crop` always null; `focalPoint` = its starting point): single mode + an image ⇒
 *   "Chèn" opens the crop step (`td-cropper`); `usage.crop` / `focalPoint` are then filled (`resolveOptions` → `cropResolved`)
 * @property {string} [initialQuery]
 * @property {Record<string, FilterValue>} [initialFilters]
 * @property {unknown} [context]
 * @property {string} [locale]
 * @property {Partial<Record<string, string|((params: unknown) => string)>>} [messages]
 * @property {string} [title] v0.32 addition (default: `defaultTitle(selection.kinds, labels)`, v0.33 decision 6)
 * @property {number|'auto'} [pageSize] v0.32 addition: 1-100 (default 30 since v0.33, was 40) → `limit`; v0.110.0 `'auto'`:
 *   measured once per reset (columns × (visible rows + 1), capped by `maxPageSize`, see `autoPageSize`)
 * @property {number} [maxPageSize] v0.110.0: integer 1-100 (default 72; anything else → 72) — the cap of `pageSize: 'auto'`
 * @property {boolean|{ trigger?: 'auto'|'button', maxItems?: number }} [loadMore] v0.110.0: false (default) = each page
 *   REPLACES the grid; true = `{ trigger: 'auto' }` = the next page is APPENDED (sentinel + "Tải thêm"); see `normalizeLoadMore`
 * @property {'absolute'|'relative'|((asset: any, ctx: any) => string)} [cardMeta] v0.118.0: the grid card's meta line (default 'absolute' = `{size} • {DD/MM/YYYY HH:mm}`; 'relative' = `{short size} · {5 phút trước}` on one line; a function = the app's text)
 * @property {1|2|3} [nameLines] v0.118.0: the card name clamp (default 1 = one ellipsis line)
 * @property {Array<{ label: string, ratio: number }>} [focalPreviews] v0.146.0: with `crop.mode = 'focal'` — 0–4 ratio frames previewed
 *   under the focal step's image (same shape as `openCropDialog` `focalPreviews`); invalid items / extras dropped + one warning
 * @property {(asset: MediaAsset, ctx: { defaults: Array<{ key: string, label: string, tone: string }>,
 *   place: 'card'|'detail' }) => Array<{ key?: string, label: string, tone?: string }>|undefined} [badges] v0.132.0: the
 *   badges shown on the card / in the detail (undefined → the asset's own; [] → none; refused → the asset's own + one
 *   console.error per open — `resolveBadgesHook`)
 * @property {(asset: MediaAsset, ctx: { defaults: Array<{ key: string, label: string, value: string }>,
 *   formatSize: (bytes: number) => string, formatDate: (iso: string) => string, now: number })
 *   => Array<{ key: string, label: string, value: string|number }>|undefined} [detailFacts] v0.132.0: the detail's
 *   info rows (undefined → the built-in rows; refused → the built-in rows + one console.error per open — `resolveFactsHook`)
 * @property {'auto'|'fixed'} [columns] v0.106.0: 'auto' (default) = the auto-fill grid; 'fixed' = 8/6/4/3/2/1 columns (always a
 *   divisor of 24, so a pageSize of 24 fills every row; card min width = token `--td-media-picker-fixed-card-min`); unknown → 'auto' + a
 *   warning; also via configureDefaults
 * @property {'cursor'|'pages'} [pagination] v0.33 addition (default 'cursor'; also via configureDefaults, decision 13)
 * @property {{ accept?: string, maxSize?: string, multiple?: boolean, acceptLabel?: string }} [upload] v0.32 addition
 *   (→ td-dropzone); v0.33 `acceptLabel`: badge TEXT only, never a filter (decision 21)
 * @property {{ id: string, label: string }} [initialCollection] v0.66.0 (K8): open straight inside this collection;
 *   `open()` layers only (never from `configureDefaults`, like `selection`); `null` = absent; a bad shape → TypeError
 * @property {{ showWithoutQuery?: boolean }} [collections] v0.66.0 (K8): `showWithoutQuery: true` shows the collection
 *   strip before anything is typed (default false); also via configureDefaults
 * @property {boolean} [autoSelectFirst] v0.67.0: select the first selectable asset of the FIRST list load of the session;
 *   v0.68.0 (owner): ON by default; v0.72.0 (owner): the default is ON for a single picker and OFF for a `multiple` one (album,
 *   gallery). A present value wins in both modes: only a boolean `false` turns it off, anything else (`true` too) turns it on;
 *   `null` / `undefined` = absent (never overriding a lower layer, falls back to the mode default); also via configureDefaults;
 *   skipped when `selection.initialIds` has entries
 * @property {(selection: SelectedMedia[], ctx: { signal: AbortSignal }) => boolean|void|Promise<boolean|void>} [beforeApply]
 *   v0.117.0 (QĐ4): an async gate on the final selection (after the crop step) — `false` / a throw keeps the picker open
 *   with a message; also via configureDefaults. `selection.minSize` (v0.117.0, QĐ3, `{ width?, height? }`, open() only):
 *   images below it (or without a needed dimension) cannot be selected
 */

export const KINDS = Object.freeze(['image', 'video', 'file']);
export const STATUSES = Object.freeze(['pending', 'processing', 'ready', 'failed', 'archived']);
export const TONES = Object.freeze(['neutral', 'info', 'success', 'warning', 'danger']);
export const ERROR_CODES = Object.freeze(['validation', 'unauthorized', 'forbidden', 'conflict', 'not-found', 'rate-limited',
  'network', 'server']);
export const CONTROLS = Object.freeze(['text', 'textarea', 'url', 'select', 'multiselect', 'date', 'readonly']);
export const FACET_TYPES = Object.freeze(['single', 'multiple', 'toggle']);
const CAP_KEYS = ['search', 'upload', 'editMetadata', 'delete', 'downloadOriginal', 'uploadFromUrl', 'copyLink', 'editImage'];
const CAP_METHOD = { upload: 'upload', editMetadata: 'update', delete: 'delete', downloadOriginal: 'download',
  uploadFromUrl: 'uploadFromUrl', collections: 'collections', editImage: 'createDerivative' };
// v0.66.0 (K8): `collections` is a session capability only — kept out of CAP_KEYS so a per-asset `capabilities` stays
// exactly as before
const SESSION_CAP_KEYS = [...CAP_KEYS, 'collections'];
const RETRYABLE = new Set(['network', 'rate-limited', 'server']);
const BAD_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const TEXT_MAX = 200;
const ID_MAX = 512;
export const PAGE_SIZE_DEFAULT = 30; // v0.33 decision 13 (dcms2); was 40
export const PAGINATION_MODES = Object.freeze(['cursor', 'pages']);
/** v0.110.0: `maxPageSize` default (the cap of `pageSize: 'auto'`) and the `loadMore` bounds */
export const MAX_PAGE_SIZE_DEFAULT = 72;
export const LOAD_MORE_TRIGGERS = Object.freeze(['auto', 'button']);
export const LOAD_MORE_MAX_ITEMS = Object.freeze({ min: 60, max: 2000, default: 600 });
/** v0.106.0: grid column modes of the picker ('auto' = the old auto-fill grid; 'fixed' = 8/6/4/3/2/1 columns, divisors of 24) */
export const COLUMN_MODES = Object.freeze(['auto', 'fixed']);

/**
 * Bounds on adapter payloads before anything reaches the DOM (review SEC-3): extras are dropped (one warning per call,
 * counts only — never the raw data). `text` = code points of a display string (asset name / alt / labels / help text).
 */
export const LIMITS = Object.freeze({ pageItems: 100, text: 500, badges: 10, facets: 20, options: 200, fields: 50,
  collections: 20, extraKeys: 50, facts: 20 });
/**
 * Review SEC-3 r2: how many raw entries are INSPECTED at most (4 × the cap) — scanning stops there whatever was accepted,
 * so a 1e6-entry array costs the same as a small one.
 */
const BUDGET = 4;

/**
 * Per-control size limits of a metadata value before it is assigned to a form control (review SEC-3 r2): string length
 * (text / textarea / url / select / date / readonly) or item count (multiselect). Over the limit → the field is locked in
 * the edit form with a kit message: never truncated, never assigned, never saved.
 */
export const VALUE_LIMITS = Object.freeze({ text: 10000, textarea: 100000, url: 2048, select: 10000, date: 64, readonly: 10000,
  multiselect: 200 });

/** First `max` code points (no trim). @param {string} s @param {number} [max] */
const capText = (s, max = LIMITS.text) => (s.length <= max ? s : [...s].slice(0, max).join(''));

const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const str = (v) => (typeof v === 'string' ? v : '');
const isScalar = (v) => v === null || typeof v === 'string' || typeof v === 'boolean'
  || (typeof v === 'number' && Number.isFinite(v));
const finitePos = (v) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : undefined);
/** First `max` code points of a trimmed string. */
export function cut(s, max = TEXT_MAX) {
  const t = String(s).trim();
  if (t.length <= max) return t;
  return [...t].slice(0, max).join('');
}

/**
 * Raw adapter asset → a normalised copy, or null (no usable id / unknown kind / unknown status / not an object / a
 * throwing getter). URLs go through `safeUrl` (refused → '').
 * @param {unknown} raw
 * @param {{ safeUrl: (u: unknown) => string }} opts
 * @returns {MediaAsset|null}
 */
export function normalizeAsset(raw, { safeUrl, metadataKeys = null }) {
  try {
    if (!isObj(raw)) return null;
    const o = /** @type {Record<string, any>} */ (raw);
    const id = o.id;
    if (typeof id !== 'string' || !id || id.length > ID_MAX) return null;
    if (!KINDS.includes(o.kind) || !STATUSES.includes(o.status)) return null;
    const urls = isObj(o.urls) ? o.urls : {};
    /** @type {MediaAsset} */
    const a = {
      id,
      kind: o.kind,
      status: o.status,
      name: capText(str(o.name)),
      mimeType: capText(str(o.mimeType)),
      byteSize: typeof o.byteSize === 'number' && Number.isFinite(o.byteSize) && o.byteSize >= 0 ? o.byteSize : 0,
      urls: { thumbnail: safeUrl(urls.thumbnail), preview: safeUrl(urls.preview) },
      metadata: pickMetadata(o.metadata, metadataKeys),
    };
    if (o.kind === 'video') { // v0.159.0: the playable file; the key exists only when it passed the URL gate
      const video = safeUrl(urls.video);
      if (video) a.urls.video = video;
    }
    if (typeof o.version === 'string' || (typeof o.version === 'number' && Number.isFinite(o.version))) a.version = o.version;
    const w = finitePos(o.width);
    const h = finitePos(o.height);
    if (w !== undefined) a.width = w;
    if (h !== undefined) a.height = h;
    if (typeof o.createdAt === 'string' && o.createdAt && o.createdAt.length <= 64) a.createdAt = o.createdAt;
    if (typeof o.uploadedByLabel === 'string' && o.uploadedByLabel) a.uploadedByLabel = capText(o.uploadedByLabel);
    if (typeof o.defaultAltText === 'string') a.defaultAltText = capText(o.defaultAltText);
    if (Array.isArray(o.badges)) a.badges = normalizeBadgeList(o.badges, LIMITS.badges);
    // v0.132.0: the site's own flat data, only for the hooks (absent / not a plain object → no key, the v0.131 shape)
    const extra = pickExtra(o.extra);
    if (extra) a.extra = extra;
    if (isObj(o.capabilities)) {
      const caps = {};
      for (const k of CAP_KEYS) if (typeof o.capabilities[k] === 'boolean') caps[k] = o.capabilities[k];
      a.capabilities = caps;
    }
    return a;
  } catch {
    return null;
  }
}

/**
 * Badge items → normalised `{ key, label, tone }` (an item that is not an object or has no non-empty string `label` is
 * dropped; `key` / `label` capped; unknown tone → 'neutral'). At most 4 × LIMITS.badges entries are inspected and
 * only the first `max` valid items are read further (the adapter path keeps 10; the v0.132.0 hook path reads 11 to
 * refuse an over-long list).
 * @param {unknown[]} list @param {number} max @returns {Array<{ key: string, label: string, tone: string }>}
 */
function normalizeBadgeList(list, max) {
  return list.slice(0, LIMITS.badges * BUDGET).filter((b) => isObj(b) && typeof b.label === 'string' && b.label)
    .slice(0, max)
    .map((b) => ({ key: capText(str(b.key)), label: capText(b.label), tone: TONES.includes(b.tone) ? b.tone : 'neutral' }));
}

/**
 * v0.132.0: `MediaAsset.extra` → a frozen flat copy, or null when `v` is not a
 * plain object. Own keys only (walked lazily, at most 4 × 50 inspected), at most 50 kept; values string (capped) |
 * finite number | boolean, anything else and `__proto__` / `constructor` / `prototype` dropped silently.
 * @param {unknown} v @returns {Readonly<Record<string, string|number|boolean>>|null}
 */
function pickExtra(v) {
  if (!isObj(v) || ![Object.prototype, null].includes(Object.getPrototypeOf(v))) return null;
  const out = {};
  let seen = 0;
  let kept = 0;
  for (const k in /** @type {Record<string, unknown>} */ (v)) {
    if (++seen > LIMITS.extraKeys * BUDGET || kept >= LIMITS.extraKeys) break;
    if (BAD_KEYS.has(k) || !Object.prototype.hasOwnProperty.call(v, k)) continue;
    const x = /** @type {Record<string, unknown>} */ (v)[k];
    if (typeof x === 'string') out[k] = capText(x);
    else if (typeof x === 'boolean' || (typeof x === 'number' && Number.isFinite(x))) out[k] = x;
    else continue;
    kept++;
  }
  return Object.freeze(out);
}

/** v0.132.0: longer than LIMITS.text code points (a long string is not spread) */
const overText = (s) => s.length > LIMITS.text && (s.length > LIMITS.text * 2 || [...s].length > LIMITS.text);

/** v0.132.0: a Promise / thenable (a hook must be synchronous) */
const isThenable = (v) => !!v && (typeof v === 'object' || typeof v === 'function')
  && typeof /** @type {any} */ (v).then === 'function';

/**
 * v0.132.0: run the site's `badges(asset, { defaults, place })` hook. `defaults` = a fresh copy of the
 * asset's badges. Returns the list to render and, when the hook's answer was refused, `error` (then `badges` = the
 * defaults): a throw, a non-array other than undefined, a thenable, more than 10 badges, a non-empty key used twice.
 * @param {Function|undefined} fn @param {MediaAsset} asset @param {'card'|'detail'} place
 * @returns {{ badges: Array<{ key: string, label: string, tone: string }>, error?: unknown }}
 */
export function resolveBadgesHook(fn, asset, place) {
  const copy = () => (Array.isArray(asset.badges) ? asset.badges.map((b) => ({ ...b })) : []);
  if (typeof fn !== 'function') return { badges: copy() };
  let out;
  try {
    out = fn(asset, { defaults: copy(), place });
  } catch (err) {
    return { badges: copy(), error: err };
  }
  if (out === undefined) return { badges: copy() };
  let list;
  try { // a proxy / getter in the answer may throw anywhere below → refused like a throwing hook
    if (isThenable(out)) return { badges: copy(), error: 'returned a Promise (the hook must be synchronous)' };
    if (!Array.isArray(out)) return { badges: copy(), error: 'returned a non-array' };
    if (out.length > LIMITS.badges * BUDGET) return { badges: copy(), error: `returned more than ${LIMITS.badges} badges` };
    list = normalizeBadgeList(out, LIMITS.badges + 1);
  } catch (err) {
    return { badges: copy(), error: err };
  }
  if (list.length > LIMITS.badges) return { badges: copy(), error: `returned more than ${LIMITS.badges} badges` };
  const keys = new Set();
  for (const b of list) {
    if (!b.key) continue;
    if (keys.has(b.key)) return { badges: copy(), error: `duplicate badge key "${capText(b.key, 64)}"` };
    keys.add(b.key);
  }
  return { badges: list };
}

/**
 * v0.132.0: run the site's `detailFacts(asset, { defaults, formatSize, formatDate, now })` hook.
 * `defaults` (built by the picker: label without the colon, value a non-empty string) are copied before the call.
 * A row = `{ key: non-empty string, label: string, value: string | finite number }` (number → String; '' → skipped).
 * Refused (→ `error` + the defaults): a throw, a non-array other than undefined, a thenable, a row of another shape,
 * a key used twice, more than 20 rows, a label / value over 500 code points.
 * @param {Function|undefined} fn @param {MediaAsset} asset
 * @param {{ defaults: Array<{ key: string, label: string, value: string }>, formatSize: Function, formatDate: Function,
 *   now: number }} ctx
 * @returns {{ facts: Array<{ key: string, label: string, value: string }>, error?: unknown }}
 */
export function resolveFactsHook(fn, asset, ctx) {
  const copy = () => ctx.defaults.map((r) => ({ ...r }));
  if (typeof fn !== 'function') return { facts: copy() };
  let out;
  try {
    out = fn(asset, { ...ctx, defaults: copy() });
  } catch (err) {
    return { facts: copy(), error: err };
  }
  if (out === undefined) return { facts: copy() };
  const facts = [];
  const keys = new Set();
  try { // a proxy / getter in the answer may throw anywhere below → refused like a throwing hook
    if (isThenable(out)) return { facts: copy(), error: 'returned a Promise (the hook must be synchronous)' };
    if (!Array.isArray(out)) return { facts: copy(), error: 'returned a non-array' };
    if (out.length > LIMITS.facts) return { facts: copy(), error: `returned more than ${LIMITS.facts} rows` };
    for (const r of out) {
      if (!isObj(r) || typeof r.key !== 'string' || !r.key || typeof r.label !== 'string'
        || !(typeof r.value === 'string' || (typeof r.value === 'number' && Number.isFinite(r.value)))) {
        return { facts: copy(), error: 'a row is not { key, label, value }' };
      }
      const value = String(r.value);
      if ([r.key, r.label, value].some(overText)) {
        return { facts: copy(), error: `a key / label / value is longer than ${LIMITS.text} characters` };
      }
      if (keys.has(r.key)) return { facts: copy(), error: `duplicate fact key "${capText(r.key, 64)}"` };
      keys.add(r.key);
      if (value !== '') facts.push({ key: r.key, label: r.label, value });
    }
  } catch (err) {
    return { facts: copy(), error: err };
  }
  return { facts };
}

/**
 * Review SEC-3 r2: copy ONLY the metadata keys of the normalised asset field descriptors (never the whole object; own
 * properties only, `__proto__` / `constructor` / `prototype` never).
 * @param {unknown} meta @param {Iterable<string>|null} keys @returns {Record<string, unknown>}
 */
function pickMetadata(meta, keys) {
  const out = {};
  if (!isObj(meta) || !keys) return out;
  let n = 0;
  for (const k of keys) {
    if (++n > LIMITS.fields) break;
    if (typeof k !== 'string' || BAD_KEYS.has(k) || !Object.prototype.hasOwnProperty.call(meta, k)) continue;
    out[k] = meta[k];
  }
  return out;
}

/** An Error carrying a normalised `code` (thrown for malformed adapter results). */
export function contractError(code = 'server', message = 'media picker: malformed adapter result') {
  return Object.assign(new Error(message), { code });
}

/**
 * Raw adapter page → `{ items, nextCursor, total, hidden }`. Duplicate ids in the page → the first; invalid items dropped
 * (one warning); `kinds` given → other kinds hidden (`hidden` = how many). Not an object / `items` not an array → throws
 * an error with `code: 'server'`.
 * @param {unknown} raw
 * @param {{ safeUrl: (u: unknown) => string, kinds?: string[]|null, limit?: number, warn?: (...a: unknown[]) => void,
 *   metadataKeys?: Iterable<string>|null, pagination?: 'cursor'|'pages' }} opts
 *   `limit` = the request's limit: at most min(limit, LIMITS.pageItems) items are read (review SEC-3)
 * @returns {{ items: MediaAsset[], nextCursor: string|null, total: number|undefined, hidden: number,
 *   pagesFallback?: boolean }} `pagesFallback` (pages mode only): true when `total` is missing / invalid
 */
export function normalizePage(raw, { safeUrl, kinds = null, limit, metadataKeys = null, warn = console.warn, pagination = 'cursor' }) {
  if (!isObj(raw) || !Array.isArray(/** @type {any} */ (raw).items)) throw contractError('server');
  const o = /** @type {any} */ (raw);
  const seen = new Set();
  const items = [];
  let invalid = 0;
  let hidden = 0;
  const cap = Math.min(Number.isInteger(limit) && limit >= 1 ? limit : LIMITS.pageItems, LIMITS.pageItems);
  if (o.items.length > cap) warn(`td-media-picker: the adapter page has ${o.items.length} items — only the first ${cap} are used.`);
  for (const r of o.items.slice(0, cap)) {
    const a = normalizeAsset(r, { safeUrl, metadataKeys });
    if (!a) { invalid += 1; continue; }
    if (seen.has(a.id)) continue;
    seen.add(a.id);
    if (kinds && kinds.length && !kinds.includes(a.kind)) { hidden += 1; continue; }
    items.push(a);
  }
  if (invalid) warn(`td-media-picker: ${invalid} invalid asset(s) dropped from the adapter page.`);
  const nextCursor = typeof o.nextCursor === 'string' && o.nextCursor ? o.nextCursor : null;
  const total = Number.isInteger(o.total) && o.total >= 0 ? o.total : undefined;
  // v0.33 decision 13: pages mode needs `total` — missing / invalid → the caller falls back to the cursor UI
  // (`PageState` warns once). The flag only exists in pages mode, so the v0.32 shape is unchanged.
  if (pagination === 'pages') return { items, nextCursor, total, hidden, pagesFallback: total === undefined };
  return { items, nextCursor, total, hidden };
}

/**
 * Raw options → valid `{ value, label, count?, disabled }`, at most LIMITS.options, labels capped (review SEC-3).
 * @param {unknown} list @param {{ dropped?: number }} [stat] counts the options cut by the cap
 * @returns {FacetOption[]}
 */
export function normalizeOptions(list, stat) {
  if (!Array.isArray(list)) return [];
  const out = [];
  const budget = Math.min(list.length, LIMITS.options * BUDGET);
  for (let i = 0; i < budget && out.length < LIMITS.options; i++) {
    const op = list[i];
    if (!isObj(op) || !isScalar(op.value) || typeof op.label !== 'string') continue;
    const o = { value: op.value, label: capText(op.label) };
    if (Number.isInteger(op.count) && op.count >= 0) o.count = op.count;
    o.disabled = op.disabled === true;
    out.push(o);
  }
  if (stat && list.length > out.length && (out.length >= LIMITS.options || budget < list.length)) {
    stat.dropped = (stat.dropped || 0) + 1; // something past the cap / the inspection budget was ignored
  }
  return out;
}

/**
 * Raw facet descriptors → the valid ones (key / label / type / options); duplicate key → the first. One warning when
 * anything was dropped.
 * @param {unknown} raw
 * @param {{ warn?: (...a: unknown[]) => void }} [opts]
 * @returns {FacetDescriptor[]}
 */
export function normalizeFacets(raw, { warn = console.warn } = {}) {
  if (!Array.isArray(raw)) return [];
  const out = [];
  const keys = new Set();
  let dropped = 0;
  let over = 0;
  const stat = { dropped: 0 };
  const budget = Math.min(raw.length, LIMITS.facets * BUDGET);
  if (raw.length > budget) over += raw.length - budget;
  for (let i = 0; i < budget; i++) {
    const f = raw[i];
    if (!isObj(f) || typeof f.key !== 'string' || !f.key || f.key.length > 200 || keys.has(f.key) || typeof f.label !== 'string'
      || !FACET_TYPES.includes(f.type)) { dropped += 1; continue; }
    if (out.length >= LIMITS.facets) { over += budget - i; break; }
    keys.add(f.key);
    out.push({ key: f.key, label: capText(f.label), type: f.type, options: normalizeOptions(f.options, stat) });
  }
  if (dropped) warn(`td-media-picker: ${dropped} invalid / duplicate facet descriptor(s) ignored.`);
  if (over || stat.dropped) {
    warn(`td-media-picker: facets over the limits ignored (${over} facet(s) past ${LIMITS.facets} / the inspection budget, ${stat.dropped} facet(s) with options past ${LIMITS.options}).`);
  }
  return out;
}

/** An own property of `o` (inherited / prototype-polluted values never count), else undefined. */
const own = (o, k) => (Object.prototype.hasOwnProperty.call(o, k) ? o[k] : undefined);

/**
 * v0.66.0 (K8): one raw collection card → a fresh normalised copy, or null (not an object / bad id / empty label /
 * a throwing getter). Fields are read as OWN properties only.
 * @param {unknown} c @param {(u: unknown) => string} safeUrl @returns {CollectionCard|null}
 */
function normalizeCollectionCard(c, safeUrl) {
  try {
    if (!isObj(c)) return null;
    const id = own(c, 'id');
    const label = own(c, 'label');
    if (typeof id !== 'string' || !id || id.length > ID_MAX) return null;
    if (typeof label !== 'string' || !label.trim()) return null;
    /** @type {CollectionCard} */
    const card = { id, label: capText(label, TEXT_MAX) };
    const count = own(c, 'count');
    if (Number.isInteger(count) && count >= 0) card.count = count;
    const cover = safeUrl(own(c, 'coverUrl'));
    if (typeof cover === 'string' && cover && !/^blob:/i.test(cover)) card.coverUrl = cover;
    const desc = own(c, 'description');
    if (typeof desc === 'string' && desc) card.description = capText(desc, TEXT_MAX);
    return card;
  } catch {
    return null;
  }
}

/**
 * v0.66.0 (K8): raw `adapter.collections()` result → `{ items, truncated }`. At most `LIMITS.collections` cards, at most
 * `BUDGET × LIMITS.collections` entries inspected; invalid entries skipped, duplicate id → the first. `truncated` is
 * `raw.truncated === true` or the cap cut valid cards. Not an object / `items` not an array → throws `code: 'server'`.
 * Only fresh objects are returned — never the adapter's.
 * @param {unknown} raw
 * @param {{ safeUrl: (u: unknown) => string }} opts `safeUrl` = `safeMediaUrl` WITHOUT `allowBlob` (a `blob:` result is
 *   refused anyway)
 * @returns {MediaCollectionsResult}
 */
export function normalizeCollections(raw, { safeUrl }) {
  if (!isObj(raw) || !Array.isArray(/** @type {any} */ (raw).items)) throw contractError('server');
  const o = /** @type {any} */ (raw);
  const list = o.items;
  const items = [];
  const seen = new Set();
  let capped = false;
  const budget = Math.min(list.length, LIMITS.collections * BUDGET);
  for (let i = 0; i < budget; i++) {
    const card = normalizeCollectionCard(list[i], safeUrl);
    if (!card || seen.has(card.id)) continue;
    if (items.length >= LIMITS.collections) { capped = true; break; }
    seen.add(card.id);
    items.push(card);
  }
  return { items, truncated: o.truncated === true || capped };
}

/**
 * Raw field descriptors → the valid ones; duplicate key → the first; HTML is never accepted (labels / help are text).
 * @param {unknown} raw
 * @param {{ warn?: (...a: unknown[]) => void }} [opts]
 * @returns {FieldDescriptor[]}
 */
export function normalizeFields(raw, { warn = console.warn } = {}) {
  if (!Array.isArray(raw)) return [];
  const out = [];
  const keys = new Set();
  let dropped = 0;
  let over = 0;
  const stat = { dropped: 0 };
  const budget = Math.min(raw.length, LIMITS.fields * BUDGET);
  if (raw.length > budget) over += raw.length - budget;
  for (let i = 0; i < budget; i++) {
    const f = raw[i];
    if (!isObj(f) || typeof f.key !== 'string' || !f.key || f.key.length > 200 || BAD_KEYS.has(f.key) || keys.has(f.key)
      || typeof f.label !== 'string' || !CONTROLS.includes(f.control)) { dropped += 1; continue; }
    if (out.length >= LIMITS.fields) { over += budget - i; break; }
    keys.add(f.key);
    /** @type {FieldDescriptor} */
    const d = { key: f.key, label: capText(f.label), control: f.control, required: f.required === true };
    if (f.scope === 'upload' || f.scope === 'asset') d.scope = f.scope;
    if (typeof f.helpText === 'string' && f.helpText) d.helpText = capText(f.helpText);
    d.options = normalizeOptions(f.options, stat);
    if (typeof f.loadOptions === 'function') d.loadOptions = f.loadOptions;
    if (typeof f.createOption === 'function') d.createOption = f.createOption;
    if (typeof f.visibleWhen === 'function') d.visibleWhen = f.visibleWhen;
    out.push(d);
  }
  if (dropped) warn(`td-media-picker: ${dropped} invalid / duplicate field descriptor(s) ignored.`);
  if (over || stat.dropped) {
    warn(`td-media-picker: field descriptors over the limits ignored (${over} field(s) past ${LIMITS.fields} / the inspection budget, ${stat.dropped} field(s) with options past ${LIMITS.options}).`);
  }
  return out;
}

/**
 * @typedef {{ code: string, userMessage: string, fieldErrors: Map<string, string[]>, retryable: boolean }} NormalizedError
 */

/**
 * Adapter rejection → what the UI may show (decision 8), or null for an abort (silent). The text shown is ONLY
 * `userMessage` (trimmed, 200 code points) — never `message` (raw exception / SQL). Unknown `code` → 'server'.
 * `fieldErrors`: own string keys (no `__proto__` / `constructor` / `prototype`), arrays of non-empty strings (≤ 5,
 * each ≤ 200). `warn` gets ONE string: the operation + the normalised code — never the raw error (review SEC-2).
 * @param {unknown} err
 * @param {AbortSignal|null|undefined} signal
 * @param {{ warn?: (...a: unknown[]) => void, operation?: string }} [opts]
 * @returns {NormalizedError|null}
 */
export function normalizeError(err, signal, { warn = console.warn, operation = 'adapter call' } = {}) {
  if (signal && signal.aborted) return null;
  let name = '';
  let code;
  let userMessage = '';
  let fieldErrors = new Map();
  let retryable;
  try {
    if (err && (typeof err === 'object' || typeof err === 'function')) {
      const e = /** @type {any} */ (err);
      name = typeof e.name === 'string' ? e.name : '';
      if (name === 'AbortError') return null;
      code = ERROR_CODES.includes(e.code) ? e.code : 'server';
      if (typeof e.userMessage === 'string') userMessage = cut(e.userMessage.slice(0, TEXT_MAX * 8));
      if (isObj(e.fieldErrors)) {
        let n = 0;
        for (const key of Object.keys(e.fieldErrors)) {
          if (BAD_KEYS.has(key) || n >= 50) continue;
          const v = e.fieldErrors[key];
          if (!Array.isArray(v)) continue;
          const msgs = v.filter((m) => typeof m === 'string' && m.trim()).slice(0, 5).map((m) => cut(m.slice(0, TEXT_MAX * 8)));
          if (!msgs.length) continue;
          fieldErrors.set(key, msgs);
          n += 1;
        }
      }
      if (typeof e.retryable === 'boolean') retryable = e.retryable;
    } else {
      code = 'server';
    }
  } catch {
    code = 'server';
    userMessage = '';
    fieldErrors = new Map();
  }
  // review SEC-2: never the raw error (message / response / URL may carry tokens or server internals) — operation + code
  try { warn(`td-media-picker: ${String(operation).slice(0, 60)} failed (${code})`); } catch { /* ignore */ }
  return { code, userMessage, fieldErrors, retryable: retryable ?? RETRYABLE.has(code) };
}

/**
 * Effective capabilities (decisions 2, 5): a flag is on only when the method exists AND the flag is not false. Missing
 * flags are inferred: search true, upload = !!adapter.upload, editMetadata = !!adapter.update, uploadFromUrl =
 * !!adapter.uploadFromUrl (v0.33); delete / downloadOriginal stay false unless the site sets them true (destructive /
 * egress actions are an explicit opt-in — a v0.32 adapter that merely HAS the method shows nothing new); copyLink
 * (v0.33, no method) false unless set true; collections = !!adapter.collections (v0.66.0, K8). Only booleans count.
 * Presentation hints only — the server still authorises every call.
 * @param {MediaPickerAdapter} adapter
 * @param {Partial<MediaCapabilities>|null|undefined} caps
 * @returns {MediaCapabilities}
 */
export function resolveCapabilities(adapter, caps) {
  const c = isObj(caps) ? caps : {};
  const has = (m) => !!adapter && typeof adapter[m] === 'function';
  const inferred = { search: true, upload: has('upload'), editMetadata: has('update'), delete: false, downloadOriginal: false,
    uploadFromUrl: has('uploadFromUrl'), copyLink: false, collections: has('collections'), editImage: has('createDerivative') };
  const out = /** @type {MediaCapabilities} */ ({});
  for (const k of SESSION_CAP_KEYS) {
    const flag = typeof c[k] === 'boolean' ? c[k] : inferred[k];
    out[k] = flag && (!CAP_METHOD[k] || has(CAP_METHOD[k]));
  }
  return out;
}

/**
 * Can `action` be offered for `asset`? Method + top-level flag + the per-asset flag not narrowing it.
 * @param {keyof MediaCapabilities} action
 * @param {MediaPickerAdapter} adapter
 * @param {Partial<MediaCapabilities>|null|undefined} caps
 * @param {MediaAsset|null|undefined} asset
 * @returns {boolean}
 */
export function canDo(action, adapter, caps, asset) {
  if (!resolveCapabilities(adapter, caps)[action]) return false;
  return !(asset && isObj(asset.capabilities) && asset.capabilities[action] === false);
}

/** @param {unknown} a @returns {boolean} */
export function isAdapter(a) {
  return !!a && typeof a === 'object' && typeof /** @type {any} */ (a).list === 'function'
    && typeof /** @type {any} */ (a).get === 'function';
}

/** v0.75.0: the `crop.mode` / `crop.shape` grammar of media-field-model `parseCropMode` / `parseCropShape` (kept inline —
 * a node test locks the two together): trimmed, case-insensitive allowlist, else the default. */
const cropWord = (v, word) => typeof v === 'string' && v.trim().toLowerCase() === word;
/** v0.113.0: the `crop.mode` allowlist (= parseCropMode); anything else → 'box'. */
const CROP_MODES = ['pan', 'focal'];
const CROP_RATIO_MIN = 0.01; // review R1 #5: public range [0.01, 100] (= media-field-model CROP_RATIO_MIN / MAX)
const CROP_RATIO_MAX = 100;
let warnedCropRatio = false;
let warnedCropMultiple = false;
let warnedLoadMore = false;
let warnedCardMeta = false;
let warnedNameLines = false;
let warnedCropInitial = false;
let warnedCropOutput = false;
let warnedFocalPreviews = false;

/**
 * v0.110.0: the `loadMore` option → `null` (off: each page replaces the grid)
 * or `{ trigger, maxItems }`. `false` / `undefined` / `null` → null; `true` → `{ trigger: 'auto', maxItems: 600 }`; an
 * object → its `trigger` ('auto' default | 'button') + `maxItems` (an integer 60-2000; v0.143.0: 0 or Infinity → Infinity = no auto-load cap; anything else → 600). Any other
 * value (a string, a number, an unknown `trigger`) → ONE warning per module + null.
 * @param {unknown} v @param {(...a: unknown[]) => void} [warn]
 * @returns {{ trigger: 'auto'|'button', maxItems: number }|null}
 */
export function normalizeLoadMore(v, warn = console.warn) {
  if (v === undefined || v === null || v === false) return null;
  const M = LOAD_MORE_MAX_ITEMS;
  if (v === true) return { trigger: 'auto', maxItems: M.default };
  if (isObj(v) && (v.trigger === undefined || LOAD_MORE_TRIGGERS.includes(v.trigger))) {
    const mi = v.maxItems;
    // v0.143.0 (dcms2): 0 / Infinity = no auto-load cap (host opt-in; the grid is real DOM, no virtualisation)
    const maxItems = mi === 0 || mi === Infinity ? Infinity
      : (Number.isInteger(mi) && mi >= M.min && mi <= M.max ? mi : M.default);
    return { trigger: v.trigger === 'button' ? 'button' : 'auto', maxItems };
  }
  if (!warnedLoadMore) {
    warnedLoadMore = true;
    try { warn("td-media-picker: options.loadMore must be a boolean or { trigger: 'auto'|'button', maxItems? } — load more is off."); } catch { /* ignore */ }
  }
  return null;
}

/**
 * v0.118.0: the `cardMeta` option → `'absolute'` (today's text) | `'relative'` |
 * the app's function. Absent / null / 'absolute' → 'absolute'; any other value → ONE warning per module + 'absolute'.
 * @param {unknown} v @param {(...a: unknown[]) => void} [warn]
 * @returns {'absolute'|'relative'|((asset: unknown, ctx: unknown) => unknown)}
 */
export function normalizeCardMeta(v, warn = console.warn) {
  if (v === undefined || v === null || v === 'absolute') return 'absolute';
  if (v === 'relative' || typeof v === 'function') return /** @type {'relative'|Function} */ (v);
  if (!warnedCardMeta) {
    warnedCardMeta = true;
    try { warn("td-media-picker: options.cardMeta must be 'absolute' | 'relative' | a function — using 'absolute'."); } catch { /* ignore */ }
  }
  return 'absolute';
}

/**
 * v0.146.0: the `focalPreviews` option → the clean items (≤ 4, fresh objects) or undefined. Absent / null → undefined, silent.
 * A non-array, an invalid item or items past 4 → dropped + ONE warning per module.
 * @param {unknown} v @param {(...a: unknown[]) => void} [warn]
 * @returns {Array<{ label: string, ratio: number }>|undefined}
 */
export function normalizePickerFocalPreviews(v, warn = console.warn) {
  if (v === undefined || v === null) return undefined;
  const n = normalizeFocalPreviews(v);
  if ((n.notArray || n.dropped || n.extra) && !warnedFocalPreviews) {
    warnedFocalPreviews = true;
    try { warn('td-media-picker: options.focalPreviews wants up to 4 items { label: string, ratio: number > 0 } — invalid / extra items ignored.'); } catch { /* ignore */ }
  }
  return n.items.length ? n.items : undefined;
}

/**
 * v0.118.0 (QĐ2): the `nameLines` option → an integer 1-3 (absent / null → 1). Anything else → ONE warning per module + 1.
 * @param {unknown} v @param {(...a: unknown[]) => void} [warn]
 * @returns {1|2|3}
 */
export function normalizeNameLines(v, warn = console.warn) {
  if (v === undefined || v === null) return 1;
  if (Number.isInteger(v) && /** @type {number} */ (v) >= 1 && /** @type {number} */ (v) <= 3) return /** @type {1|2|3} */ (v);
  if (!warnedNameLines) {
    warnedNameLines = true;
    try { warn('td-media-picker: options.nameLines must be an integer 1-3 — using 1.'); } catch { /* ignore */ }
  }
  return 1;
}

const SHORT_UNITS = ['B', 'KB', 'MB', 'GB', 'TB'];

/**
 * v0.118.0 (QĐ1) short file size: units B/KB/MB/GB/TB (1024 steps), at most 3 significant digits (`174 KB`, `12.3 KB`,
 * `1.2 MB`, `9.99 KB`); a value that rounds up to 1024 carries to the next unit. Absent / 0 / invalid → ''.
 * @param {unknown} bytes
 * @returns {string}
 */
export function shortFileSize(bytes) {
  const n = Number(bytes);
  if (!Number.isFinite(n) || n <= 0) return '';
  let i = 0;
  let v = n;
  while (v >= 1024 && i < SHORT_UNITS.length - 1) { v /= 1024; i++; }
  const round = (x, idx) => {
    if (idx === 0 || x >= 100) return Math.round(x);
    return parseFloat(x.toFixed(x >= 10 ? 1 : 2));
  };
  let r = round(v, i);
  if (r >= 1024 && i < SHORT_UNITS.length - 1) { i++; r = round(r / 1024, i); }
  if (r === 0) return '';
  return `${r} ${SHORT_UNITS[i]}`;
}

export const RELATIVE_UNITS_DEFAULT = Object.freeze({ s: 'giây', m: 'phút', h: 'giờ', d: 'ngày', w: 'tuần', mo: 'tháng', y: 'năm' });
export const RELATIVE_TEMPLATE_DEFAULT = '{n} {unit} trước';

/**
 * v0.118.0 (QĐ1) short relative time "5 phút trước": floor, units s/m/h/d/w/mo/y (1w = 7d, 1mo = 30d, 1y = 365d). A future
 * date → `0 giây`; a missing / invalid date → ''. `labels = { template?, units? }` (the `relativeTime` / `relativeUnits` labels).
 * @param {unknown} date ISO string | Date | epoch ms
 * @param {number} [now]
 * @param {{ template?: string, units?: Record<string, string> }} [labels]
 * @returns {string}
 */
export function relativeTime(date, now = Date.now(), labels = {}) {
  if (date === undefined || date === null || date === '' || typeof date === 'boolean') return '';
  const t = date instanceof Date ? date.getTime() : typeof date === 'number' ? date : typeof date === 'string' ? new Date(date).getTime() : NaN;
  if (!Number.isFinite(t) || !Number.isFinite(now)) return '';
  const sec = Math.max(0, Math.floor((now - t) / 1000));
  const day = 86400;
  let n; let u;
  if (sec < 60) { n = sec; u = 's'; }
  else if (sec < 3600) { n = Math.floor(sec / 60); u = 'm'; }
  else if (sec < day) { n = Math.floor(sec / 3600); u = 'h'; }
  else if (sec < 7 * day) { n = Math.floor(sec / day); u = 'd'; }
  else if (sec < 30 * day) { n = Math.floor(sec / (7 * day)); u = 'w'; }
  else if (sec < 365 * day) { n = Math.floor(sec / (30 * day)); u = 'mo'; }
  else { n = Math.floor(sec / (365 * day)); u = 'y'; }
  const units = labels && labels.units ? labels.units : {};
  const unit = typeof units[u] === 'string' && units[u] ? units[u] : RELATIVE_UNITS_DEFAULT[u];
  const tpl = labels && typeof labels.template === 'string' && labels.template ? labels.template : RELATIVE_TEMPLATE_DEFAULT;
  return tpl.replace(/\{n\}/g, String(n)).replace(/\{unit\}/g, unit);
}

/**
 * v0.110.0 (QĐ4) `pageSize: 'auto'`: `n = cols × (ceil(height / rowH) + 1)`, then `min(n, maxPageSize)`, then (when
 * `n ≥ cols`) rounded DOWN to a multiple of `cols` — `maxPageSize` always wins (`maxPageSize < cols` → `maxPageSize`, a
 * partial row). Not laid out (any input ≤ 0 / not finite) → `min(PAGE_SIZE_DEFAULT, maxPageSize)`.
 * @param {{ cols: number, height: number, rowH: number, maxPageSize?: number }} m
 * @returns {number} an integer 1-100
 */
export function autoPageSize({ cols, height, rowH, maxPageSize = MAX_PAGE_SIZE_DEFAULT }) {
  const max = Number.isInteger(maxPageSize) && maxPageSize >= 1 && maxPageSize <= 100 ? maxPageSize : MAX_PAGE_SIZE_DEFAULT;
  const c = Math.floor(Number(cols));
  const ok = (x) => Number.isFinite(x) && x > 0;
  if (!ok(c) || !ok(height) || !ok(rowH)) return Math.min(PAGE_SIZE_DEFAULT, max);
  let n = Math.min(c * (Math.ceil(height / rowH) + 1), max);
  if (n >= c) n = Math.floor(n / c) * c;
  return Math.max(1, n);
}

/**
 * Resolve the options of one open (decision 6): `defaults`, then each layer in INCREASING priority (shallow merge per
 * key; an `undefined` value never overrides). `selection` never comes from `defaults`. Normalises `selection`,
 * `pageSize` (1-100, default 30), `columns` ('auto' | 'fixed', v0.106.0, invalid → warned + 'auto'), `pagination` ('cursor' | 'pages', invalid → warned + 'cursor'), `upload` (+ text
 * `acceptLabel`), `messages`, `crop` (v0.35 decision 23 → `cropResolved = { aspectRatio, allowFocalPoint, mode, shape } | null` (v0.75.0: `mode` 'box'|'pan', `shape` 'rect'|'circle', unknown → the default;
 * v0.113.0 `mode: 'focal'` → on unless `enabled: false`, `{ aspectRatio: null, allowFocalPoint: true, mode: 'focal', shape: 'rect', focalPoint }`
 * with `focalPoint` = `clampFocal(crop.focalPoint)` (invalid → null, silently)): a bad
 * `aspectRatio` warns once ⇒ free; `selection.mode = 'multiple'` warns once ⇒ no crop; unknown keys ignored). No valid adapter → TypeError (a
 * programming error). v0.66.0 (K8): `initialCollection` (never from `defaults`; `{ id, label }` | null, a bad shape →
 * TypeError) and `collections` (→ `{ showWithoutQuery }`, a non-object → TypeError); `null` for either = absent (like
 * undefined: skipped, never overrides a lower layer). v0.67.0 / v0.68.0 / v0.72.0: `autoSelectFirst` (absent → ON for a single
 * picker, OFF for a `multiple` one; a present value wins: only `false` turns it off, also from `defaults`; `null` = absent like
 * the two keys above). v0.110.0: `pageSize: 'auto'` is kept as the string, `maxPageSize` (integer 1-100, else 72),
 * `loadMore` → `normalizeLoadMore()` (`{ trigger, maxItems } | null`).
 * @param {object|null|undefined} defaults
 * @param {...(object|null|undefined)} layers last argument may be `{ warn }` only when it is the sole key
 * @returns {OpenMediaPickerOptions & { cropResolved: { aspectRatio: number|null, allowFocalPoint: boolean, mode: 'box'|'pan'|'focal', shape: 'rect'|'circle',
 *     focalPoint?: { x: number, y: number } | null, initial?: { x: number, y: number, width: number, height: number },
 *     focalPointOptional?: true, presets?: Array<{ label: string, ratio: number|null }>, ratioLabel?: string,
 *     output?: 'new-asset' } | null,
 *   capabilitiesResolved: MediaCapabilities, initialCollection: { id: string, label: string } | null,
 *   collections: { showWithoutQuery: boolean }, autoSelectFirst: boolean }}
 */
export function resolveOptions(defaults, ...layers) {
  let warn = console.warn;
  const last = layers[layers.length - 1];
  if (isObj(last) && Object.keys(last).length === 1 && typeof last.warn === 'function') {
    warn = last.warn;
    layers = layers.slice(0, -1);
  }
  const merged = {};
  const apply = (layer, isDefault) => {
    if (!isObj(layer)) return;
    for (const k of Object.keys(layer)) {
      // v0.66.0 (K8): `initialCollection` never comes from the defaults either (per open, like `selection`)
      if (BAD_KEYS.has(k) || (isDefault && (k === 'selection' || k === 'initialCollection')) || layer[k] === undefined) continue;
      // v0.66.0 (K8): `initialCollection: null` / `collections: null` = absent, exactly like undefined (`album ?? null`);
      // v0.68.0: `autoSelectFirst: null` too (it must not turn a lower layer's `false` back on)
      if (layer[k] === null && (k === 'initialCollection' || k === 'collections' || k === 'autoSelectFirst')) continue;
      merged[k] = layer[k];
    }
  };
  apply(defaults, true);
  for (const l of layers) apply(l, false);
  if (!isAdapter(merged.adapter)) {
    throw new TypeError('td-media-picker: options.adapter must implement list() and get().');
  }
  const sel = isObj(merged.selection) ? merged.selection : {};
  const mode = sel.mode === 'multiple' ? 'multiple' : 'single';
  const maxRaw = Number(sel.maxItems);
  const maxItems = mode === 'single' ? 1 : (Number.isInteger(maxRaw) && maxRaw >= 1 ? maxRaw : undefined);
  const ids = [];
  for (const id of Array.isArray(sel.initialIds) ? sel.initialIds : []) {
    if (typeof id === 'string' && id && id.length <= ID_MAX && !ids.includes(id)) ids.push(id);
  }
  const kinds = Array.isArray(sel.kinds) ? [...new Set(sel.kinds.filter((k) => KINDS.includes(k)))] : [];
  const minSize = parseMinSize(sel.minSize);
  const aspectRatio = parseSelectionRatio(sel.aspectRatio); // v0.161.0
  const ps = Number(merged.pageSize);
  // v0.110.0: `'auto'` is kept as is (the picker measures it once per reset, capped by `maxPageSize`)
  const pageSize = merged.pageSize === 'auto' ? 'auto'
    : merged.pageSize === undefined || !Number.isFinite(ps) ? PAGE_SIZE_DEFAULT : Math.min(100, Math.max(1, Math.round(ps)));
  const mps = merged.maxPageSize;
  const maxPageSize = Number.isInteger(mps) && mps >= 1 && mps <= 100 ? mps : MAX_PAGE_SIZE_DEFAULT;
  const up = isObj(merged.upload) ? merged.upload : {};
  let cropResolved = null;
  // v0.113.0 (QĐ3a): `mode: 'focal'` turns the step on by itself (absent `enabled`); an explicit `enabled: false` still wins
  const cropMode = isObj(merged.crop) ? CROP_MODES.find((m) => cropWord(merged.crop.mode, m)) ?? 'box' : 'box';
  if (isObj(merged.crop) && (merged.crop.enabled === true || (cropMode === 'focal' && merged.crop.enabled === undefined))) {
    if (mode === 'multiple') {
      if (!warnedCropMultiple) {
        warnedCropMultiple = true;
        try { warn("td-media-picker: crop needs selection.mode = 'single' — crop ignored for this multiple picker."); } catch { /* ignore */ }
      }
    } else if (cropMode === 'focal') {
      // v0.113.0 (QĐ3 / QĐ3b): no frame — the focal point is always on, no ratio (no warning), rect; a valid
      // `crop.focalPoint` is the dialog's starting point (invalid → ignored silently)
      cropResolved = {
        aspectRatio: null, allowFocalPoint: true, mode: 'focal', shape: 'rect',
        focalPoint: clampFocal(isObj(merged.crop.focalPoint) ? merged.crop.focalPoint : null),
        // v0.120.0 (QĐ7a): the point may stay unset in focal mode too (only `true`; absent ⇒ the exact v0.119 object)
        ...(merged.crop.focalPointOptional === true ? { focalPointOptional: true } : {}),
      };
      // v0.119.0 (QĐ4): no rect to cut in focal mode → 'metadata' (one warning)
      if (merged.crop.output === 'new-asset' && !warnedCropOutput) {
        warnedCropOutput = true;
        try { warn("td-media-picker: crop.output 'new-asset' needs a box / pan crop — focal mode keeps 'metadata'."); } catch { /* ignore */ }
      }
    } else {
      const ar = merged.crop.aspectRatio;
      let aspectRatio = null;
      if (ar !== undefined && ar !== null) {
        if (typeof ar === 'number' && Number.isFinite(ar) && ar >= CROP_RATIO_MIN && ar <= CROP_RATIO_MAX) aspectRatio = ar;
        else if (!warnedCropRatio) {
          warnedCropRatio = true;
          try { warn('td-media-picker: crop.aspectRatio must be a number in [0.01, 100] — rejected, the crop step is free.'); } catch { /* ignore */ }
        }
      }
      cropResolved = {
        aspectRatio,
        allowFocalPoint: merged.crop.allowFocalPoint === true,
        mode: cropMode,
        shape: cropWord(merged.crop.shape, 'circle') ? 'circle' : 'rect',
        // v0.119.0: each new key only when set (absent ⇒ the exact v0.118 object)
        ...resolveCropExtras(merged.crop, merged.adapter, warn),
      };
    }
  }
  let pagination = 'cursor';
  if (merged.pagination !== undefined) {
    if (PAGINATION_MODES.includes(merged.pagination)) pagination = merged.pagination;
    else {
      try { warn("td-media-picker: options.pagination must be 'cursor' or 'pages' — using 'cursor'."); } catch { /* ignore */ }
    }
  }
  // v0.106.0: `columns` 'auto' (default, the auto-fill grid) | 'fixed' (a column count that divides 24); unknown → 'auto' + a warning
  let columns = 'auto';
  if (merged.columns !== undefined) {
    if (COLUMN_MODES.includes(merged.columns)) columns = merged.columns;
    else {
      try { warn("td-media-picker: options.columns must be 'auto' or 'fixed' — using 'auto'."); } catch { /* ignore */ }
    }
  }
  const filters = isObj(merged.initialFilters) ? { ...merged.initialFilters } : {};
  // v0.66.0 (K8): `initialCollection` absent → null; present → exactly `{ id, label }` (a fresh object) or a TypeError
  let initialCollection = null;
  if (merged.initialCollection !== undefined) {
    const ic = merged.initialCollection;
    if (!isObj(ic) || typeof ic.id !== 'string' || !ic.id || ic.id.length > ID_MAX || typeof ic.label !== 'string'
      || !ic.label.trim()) {
      throw new TypeError('TdMediaPicker: initialCollection must be {id, label}');
    }
    initialCollection = { id: ic.id, label: capText(ic.label, TEXT_MAX) };
  }
  if (merged.collections !== undefined && !isObj(merged.collections)) {
    throw new TypeError('TdMediaPicker: collections must be { showWithoutQuery?: boolean }');
  }
  const collections = { showWithoutQuery: merged.collections?.showWithoutQuery === true };
  return {
    ...merged,
    selection: {
      mode, maxItems, initialIds: maxItems ? ids.slice(0, maxItems) : ids, kinds: kinds.length ? kinds : null,
      ...(minSize ? { minSize } : {}),
      ...(aspectRatio ? { aspectRatio } : {}),
    },
    // v0.117.0 (QĐ4): a function or absent (anything else is ignored, like an absent hook)
    beforeApply: typeof merged.beforeApply === 'function' ? merged.beforeApply : undefined,
    // v0.132.0: the site's badge / detail-fact hooks — a function or absent (anything else = absent)
    badges: typeof merged.badges === 'function' ? merged.badges : undefined,
    detailFacts: typeof merged.detailFacts === 'function' ? merged.detailFacts : undefined,
    pageSize,
    maxPageSize,
    loadMore: normalizeLoadMore(merged.loadMore, warn),
    // v0.118.0 (QĐ1 / QĐ2)
    cardMeta: normalizeCardMeta(merged.cardMeta, warn),
    nameLines: normalizeNameLines(merged.nameLines, warn),
    focalPreviews: normalizePickerFocalPreviews(merged.focalPreviews, warn), // v0.146.0
    pagination,
    columns,
    upload: {
      accept: typeof up.accept === 'string' ? up.accept : '',
      maxSize: typeof up.maxSize === 'string' ? up.maxSize : '',
      multiple: up.multiple !== false,
      acceptLabel: typeof up.acceptLabel === 'string' ? cut(up.acceptLabel) : '',
    },
    messages: isObj(merged.messages) ? merged.messages : {},
    initialQuery: typeof merged.initialQuery === 'string' ? merged.initialQuery : '',
    initialFilters: filters,
    assetFields: Array.isArray(merged.assetFields) ? merged.assetFields : [],
    uploadFields: Array.isArray(merged.uploadFields) ? merged.uploadFields : [],
    title: typeof merged.title === 'string' ? merged.title : '',
    locale: typeof merged.locale === 'string' ? merged.locale : '',
    initialCollection,
    collections,
    // v0.72.0: absent at every layer → ON only for a single picker (a `multiple` one — album, gallery — opens with nothing selected);
    // a present value always wins: only a boolean `false` turns it off, anything else (`true` too) turns it on (v0.68.0 rule)
    autoSelectFirst: merged.autoSelectFirst === undefined ? mode === 'single' : merged.autoSelectFirst !== false,
    cropResolved,
    capabilitiesResolved: resolveCapabilities(merged.adapter, merged.capabilities),
  };
}

/**
 * v0.119.0 (QĐ1): a stored crop → `{ x, y, width, height }` (normalised 0..1, a fresh object) or null. Accepts a
 * CropValue (`{ normalized }`) or the plain box; each value finite, `width` / `height` > 0, the box inside [0, 1]
 * (± 1e-6).
 * @param {unknown} v @returns {{ x: number, y: number, width: number, height: number } | null}
 */
export function parseCropInitial(v) {
  if (!isObj(v)) return null;
  const n = isObj(/** @type {any} */ (v).normalized) ? /** @type {any} */ (v).normalized : v;
  const b = { x: n.x, y: n.y, width: n.width, height: n.height };
  const f = (x) => typeof x === 'number' && Number.isFinite(x);
  const E = 1e-6;
  if (![b.x, b.y, b.width, b.height].every(f) || !(b.width > 0) || !(b.height > 0)) return null;
  if (b.x < -E || b.y < -E || b.x + b.width > 1 + E || b.y + b.height > 1 + E) return null;
  return b;
}

/**
 * v0.119.0 (QĐ3): ratio presets, validated like the global `TdCropper.presets` (td-cropper `cleanPresets`): entries
 * without a text `label` (trimmed, ≤ 40) or with a bad `ratio` (a number in (0, 10000], or null = free) are dropped,
 * the order kept. Not an array → [].
 * @param {unknown} list @returns {Array<{ label: string, ratio: number|null }>}
 */
export function cleanCropPresets(list) {
  if (!Array.isArray(list)) return [];
  const out = [];
  for (const p of list) {
    if (!isObj(p) || typeof p.label !== 'string') continue;
    const label = p.label.trim().slice(0, 40);
    const r = p.ratio;
    const ratio = r == null ? null : (typeof r === 'number' && Number.isFinite(r) && r > 0 && r <= 10000 ? r : undefined);
    if (label && ratio !== undefined) out.push({ label, ratio });
  }
  return out;
}

/**
 * v0.119.0: the new box / pan keys of `cropResolved`, each only when set — `initial` (QĐ1, invalid → absent + one
 * warning), `focalPoint` (QĐ1: also seeds box / pan; `clampFocal`, invalid → absent silently), `focalPointOptional`
 * (QĐ2, only `true`), `presets` (QĐ3, cleaned, empty → absent = the global default), `ratioLabel` (QĐ3, trimmed text
 * ≤ 40), `output: 'new-asset'` (QĐ4; the adapter has no `createCropDerivative` → absent = 'metadata' + one warning).
 * @param {Record<string, any>} crop @param {unknown} adapter @param {(...a: unknown[]) => void} warn
 */
function resolveCropExtras(crop, adapter, warn) {
  const out = {};
  if (crop.initial !== undefined && crop.initial !== null) {
    const b = parseCropInitial(crop.initial);
    if (b) out.initial = b;
    else if (!warnedCropInitial) {
      warnedCropInitial = true;
      try { warn('td-media-picker: crop.initial must be { normalized: { x, y, width, height } } (0..1) — ignored.'); } catch { /* ignore */ }
    }
  }
  // the box / pan seed exists only with the focal tool (`allowFocalPoint`)
  const fp = crop.allowFocalPoint === true ? clampFocal(isObj(crop.focalPoint) ? crop.focalPoint : null) : null;
  if (fp) out.focalPoint = fp;
  if (crop.focalPointOptional === true) out.focalPointOptional = true;
  if (crop.skipWhenMatching === false) out.skipWhenMatching = false; // v0.129.0: absent / true ⇒ skip (the default)
  const presets = cleanCropPresets(crop.presets);
  if (presets.length) out.presets = presets;
  if (typeof crop.ratioLabel === 'string' && crop.ratioLabel.trim()) out.ratioLabel = crop.ratioLabel.trim().slice(0, 40);
  if (crop.output === 'new-asset') {
    if (isObj(adapter) && typeof /** @type {any} */ (adapter).createCropDerivative === 'function') out.output = 'new-asset';
    else if (!warnedCropOutput) {
      warnedCropOutput = true;
      try { warn("td-media-picker: crop.output 'new-asset' needs adapter.createCropDerivative() — using 'metadata'."); } catch { /* ignore */ }
    }
  }
  return out;
}

/**
 * v0.119.0 (QĐ4): the `createCropDerivative` payload of a crop dialog result — `crop` always `{ normalized }` (a
 * whole-image result, `crop: null`, → `{ x: 0, y: 0, width: 1, height: 1 }`), `focalPoint` `{ x, y }` or null.
 * @param {string} sourceAssetId
 * @param {{ crop?: { normalized: object } | null, focalPoint?: { x: number, y: number } | null }} res
 * @param {AbortSignal} signal
 */
export function cropDerivativePayload(sourceAssetId, res, signal) {
  const n = res && res.crop && isObj(res.crop.normalized) ? /** @type {any} */ (res.crop.normalized) : null;
  const fp = res && isObj(res.focalPoint) ? res.focalPoint : null;
  return {
    sourceAssetId,
    crop: { normalized: n ? { x: n.x, y: n.y, width: n.width, height: n.height } : { x: 0, y: 0, width: 1, height: 1 } },
    focalPoint: fp ? { x: fp.x, y: fp.y } : null,
    signal,
  };
}

/**
 * v0.119.0 (QĐ4): call `adapter.createCropDerivative` and classify how it settled — `{ ok: true, asset }` (normalised
 * like a list asset by `text.normalize`), `{ ok: false, aborted: true }` (the signal aborted / an AbortError: silent),
 * or `{ ok: false, message }` (a rejection / throw → its `userMessage` when it is a non-empty string (cut to 200),
 * else `text.error` — the kit's rule: raw host `message` text is never shown; a non-object result or one without a
 * valid `id` → `text.error`).
 * @param {MediaPickerAdapter} adapter
 * @param {ReturnType<typeof cropDerivativePayload>} payload
 * @param {{ normalize: (raw: unknown) => MediaAsset|null, error: string }} text
 * @returns {Promise<{ ok: true, asset: MediaAsset } | { ok: false, aborted?: true, message?: string }>}
 */
export async function runCropDerivative(adapter, payload, text) {
  const signal = payload.signal;
  let raw;
  try {
    raw = await /** @type {any} */ (adapter).createCropDerivative(payload);
  } catch (e) {
    if (signal.aborted || (isObj(e) && /** @type {any} */ (e).name === 'AbortError')) return { ok: false, aborted: true };
    let m = '';
    try { m = isObj(e) && typeof /** @type {any} */ (e).userMessage === 'string' ? cut(/** @type {any} */ (e).userMessage.trim()) : ''; } catch { /* ignore */ }
    return { ok: false, message: m || text.error };
  }
  if (signal.aborted) return { ok: false, aborted: true };
  let asset = null;
  try { asset = text.normalize(raw); } catch { asset = null; }
  return asset ? { ok: true, asset } : { ok: false, message: text.error };
}

/**
 * v0.119.0 (QĐ4): `assets` with the one whose id is `sourceId` replaced by `derived` at the same position; an entry
 * that already has `derived.id` elsewhere is dropped (one entry, at the source position). A fresh array.
 * @param {MediaAsset[]} assets @param {string} sourceId @param {MediaAsset} derived @returns {MediaAsset[]}
 */
export function swapAssets(assets, sourceId, derived) {
  const out = [];
  for (const a of assets) {
    if (a.id === sourceId) out.push(derived);
    else if (a.id !== derived.id) out.push(a);
  }
  return out;
}

export const MIN_SIZE_MAX = 100000;

/**
 * v0.161.0: `selection.aspectRatio` → the number, or null when absent / null; anything else (not a finite number in
 * [0.01, 100]) → a TypeError (a programming error, thrown by `open()` like `minSize`).
 * @param {unknown} v @returns {number|null}
 */
export function parseSelectionRatio(v) {
  if (v === undefined || v === null) return null;
  if (typeof v !== 'number' || !Number.isFinite(v) || v < CROP_RATIO_MIN || v > CROP_RATIO_MAX) {
    throw new TypeError('TdMediaPicker: selection.aspectRatio must be a number in [0.01, 100]');
  }
  return v;
}

/**
 * v0.161.0 (ADR 0060): call `adapter.createDerivative({ sourceAssetId, edits, signal, context })` and classify how it
 * settled — `{ ok: true, asset }` (normalised like a list asset by `text.normalize`, then checked: a NEW image with
 * positive integer width / height — `derivativeProblem`), `{ ok: false, aborted: true }` (the signal aborted / an
 * AbortError: silent) or `{ ok: false, message }` (a rejection → its `userMessage` when it is a non-empty string, cut to
 * 200, else `text.error`; an invalid result → `text.error` + `text.invalid(reason)`). Raw host `message` text is never shown.
 * @param {MediaPickerAdapter} adapter
 * @param {{ sourceAssetId: string, edits: object, signal: AbortSignal, context?: unknown }} payload
 * @param {{ normalize: (raw: unknown) => MediaAsset|null, error: string, invalid?: (reason: string) => void }} text
 * @returns {Promise<{ ok: true, asset: MediaAsset } | { ok: false, aborted?: true, message?: string }>}
 */
export async function runCreateDerivative(adapter, payload, text) {
  const signal = payload.signal;
  let raw;
  try {
    raw = await /** @type {any} */ (adapter).createDerivative(payload);
  } catch (e) {
    if (signal.aborted || (isObj(e) && /** @type {any} */ (e).name === 'AbortError')) return { ok: false, aborted: true };
    let m = '';
    try { m = isObj(e) && typeof /** @type {any} */ (e).userMessage === 'string' ? cut(/** @type {any} */ (e).userMessage.trim()) : ''; } catch { /* ignore */ }
    return { ok: false, message: m || text.error };
  }
  if (signal.aborted) return { ok: false, aborted: true };
  let asset = null;
  try { asset = text.normalize(raw); } catch { asset = null; }
  const problem = derivativeProblem(asset, payload.sourceAssetId);
  if (problem) {
    try { if (text.invalid) text.invalid(problem); } catch { /* ignore */ }
    return { ok: false, message: text.error };
  }
  // review R1 #3 (plan decision 4): a provenance id the adapter sends is kept as asset data (optional; the kit's own
  // usage.derivedFromAssetId does not depend on it). Only a non-empty id string ≤ 512 chars; anything else is dropped.
  let from;
  try { from = isObj(raw) ? /** @type {any} */ (raw).derivedFromAssetId : undefined; } catch { from = undefined; }
  if (typeof from === 'string' && from !== '' && from.length <= 512) /** @type {any} */ (asset).derivedFromAssetId = from;
  return { ok: true, asset: /** @type {MediaAsset} */ (asset) };
}

/**
 * v0.117.0 (QĐ3): `selection.minSize` → `{ width?, height? }` (a fresh object, only the given axes) or null when absent /
 * null. An axis is omitted only when absent / `undefined`; each present axis (`null` included) must be an integer 1-100000 and at least one axis must be given, else a TypeError (a programming
 * error, thrown by `open()`).
 * @param {unknown} v @returns {{ width?: number, height?: number } | null}
 */
export function parseMinSize(v) {
  if (v === undefined || v === null) return null;
  const bad = () => new TypeError('TdMediaPicker: selection.minSize must be { width?, height? } (integers 1-100000, at least one)');
  if (!isObj(v)) throw bad();
  const out = {};
  for (const k of ['width', 'height']) {
    const n = /** @type {Record<string, unknown>} */ (v)[k];
    if (n === undefined) continue; // only an absent / undefined axis is omitted (an explicit null is an error)
    if (!Number.isInteger(n) || /** @type {number} */ (n) < 1 || /** @type {number} */ (n) > MIN_SIZE_MAX) throw bad();
    out[k] = n;
  }
  if (out.width === undefined && out.height === undefined) throw bad();
  return out;
}

const dim = (v) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : 0);

/**
 * v0.117.0 (QĐ3): why an asset may not be selected under `minSize` — null (eligible, also every non-image and no
 * `minSize`), `'unknown'` (an image without a dimension a given axis needs) or `'small'`: the source is below a given
 * axis, or (a fixed-ratio crop step, `box` / `pan`) the LARGEST crop of that ratio is below either minimum.
 * @param {{ kind?: string, width?: number, height?: number }|null|undefined} asset
 * @param {{ width?: number, height?: number }|null|undefined} minSize
 * @param {{ aspectRatio?: number|null, mode?: string }|null|undefined} [crop] `cropResolved`
 * @returns {null|'small'|'unknown'}
 */
export function minSizeReason(asset, minSize, crop) {
  if (!minSize || !asset || asset.kind !== 'image') return null;
  const W = dim(asset.width);
  const H = dim(asset.height);
  const mw = minSize.width;
  const mh = minSize.height;
  const r = crop && crop.mode !== 'focal' ? crop.aspectRatio : null;
  const ratio = typeof r === 'number' && Number.isFinite(r) && r > 0;
  // a ratio fit needs both sides (the largest crop depends on the whole source)
  if ((mw !== undefined || ratio) && !W) return 'unknown';
  if ((mh !== undefined || ratio) && !H) return 'unknown';
  if ((mw !== undefined && W < mw) || (mh !== undefined && H < mh)) return 'small';
  if (ratio) {
    const big = W / H > r ? { w: H * r, h: H } : { w: W, h: W / r };
    if (!cropMeetsMin(Math.round(big.w), Math.round(big.h), minSize)) return 'small';
  }
  return null;
}

/**
 * v0.117.0 (QĐ3): a crop of `w × h` natural pixels meets `minSize` (each given axis).
 * @param {number} w @param {number} h @param {{ width?: number, height?: number }|null|undefined} minSize
 * @returns {boolean}
 */
export function cropMeetsMin(w, h, minSize) {
  if (!minSize) return true;
  if (minSize.width !== undefined && !(w >= minSize.width)) return false;
  if (minSize.height !== undefined && !(h >= minSize.height)) return false;
  return true;
}

/**
 * v0.117.0 (QĐ4): run `beforeApply(selection, { signal })` and classify how it settled — `{ ok: true }` (any non-false
 * value), `{ ok: false, aborted: true }` (AbortError / the signal already aborted: silent), `{ ok: false, message }`
 * (`false` → `labels.applyRejected`, a thrown / rejected `{ userMessage }` → that text, cut to 200; anything else →
 * `console.error` + `labels.applyFailed`; the raw error text is never shown).
 * @param {Function} hook @param {unknown} selection @param {AbortSignal} signal
 * @param {{ rejected: string, failed: string, error?: (e: unknown) => void }} text
 * @returns {Promise<{ ok: true } | { ok: false, aborted?: true, message?: string }>}
 */
export async function runBeforeApply(hook, selection, signal, text) {
  const report = text.error || ((e) => { try { console.error(e); } catch { /* ignore */ } });
  let v;
  try {
    v = await hook(selection, { signal });
  } catch (e) {
    if (signal.aborted || (isObj(e) && /** @type {any} */ (e).name === 'AbortError')) return { ok: false, aborted: true };
    let um = '';
    try { um = isObj(e) && typeof /** @type {any} */ (e).userMessage === 'string' ? cut(/** @type {any} */ (e).userMessage) : ''; } catch { /* ignore */ }
    if (um) return { ok: false, message: um };
    report(e);
    return { ok: false, message: text.failed };
  }
  if (signal.aborted) return { ok: false, aborted: true };
  if (v === false) return { ok: false, message: text.rejected };
  return { ok: true };
}

/** Test hook: forget the one-time crop warnings. */
export function _resetCoreWarnings() {
  warnedCropRatio = false; warnedCropMultiple = false; warnedLoadMore = false; warnedCardMeta = false; warnedNameLines = false;
  warnedCropInitial = false; warnedCropOutput = false; warnedFocalPreviews = false;
}

/**
 * Module-level defaults (decision 6 — `TdMediaPicker.configureDefaults()`): each configure REPLACES the whole object
 * (one call in the site bootstrap; more predictable than a merge). An `adapter` without list() / get() → TypeError and
 * the previous defaults stay. `get()` returns a shallow copy.
 */
export class DefaultsRegistry {
  constructor() { this._d = {}; }

  /** @param {object|null|undefined} obj */
  configure(obj) {
    const next = isObj(obj) ? { ...obj } : {};
    for (const k of Object.keys(next)) if (BAD_KEYS.has(k)) delete next[k];
    if (next.adapter !== undefined && !isAdapter(next.adapter)) {
      throw new TypeError('TdMediaPicker.configureDefaults: adapter must implement list() and get().');
    }
    this._d = next;
  }

  /** @returns {object} */
  get() { return { ...this._d }; }
}

/** v0.66.0 (K8): is this a collection-enabled state (`collectionId` null or a string)? */
const hasCollectionId = (state) => state.collectionId === null || typeof state.collectionId === 'string';

/**
 * The adapter list request for the current query / filters (filters copied one level deep — arrays included — so the
 * adapter can never mutate the picker's state, and the picker never mutates the caller's object). No `sort` in v0.32.
 * v0.66.0 (K8): `state.collectionId` null or a string (a collection-enabled session) → `request.collectionId`; undefined
 * (any other session) → no key, the v0.65 shape.
 * @param {{ query?: string, filters?: Record<string, FilterValue>, pageSize: number, context?: unknown, kinds?: string[]|null,
 *   collectionId?: string|null }} state
 * @param {{ cursor?: string|null, page?: number, signal?: AbortSignal }} [o] `page` (v0.33, pages mode): an integer ≥ 1 →
 *   `request.page` and `cursor: null`; anything else → no `page` key (cursor mode, the v0.32 shape)
 * @returns {MediaListRequest}
 */
export function buildListRequest(state, { cursor = null, page, signal } = {}) {
  const pages = Number.isInteger(page) && page >= 1;
  const filters = {};
  for (const [k, v] of Object.entries(state.filters || {})) filters[k] = Array.isArray(v) ? v.slice() : v;
  const req = {
    query: typeof state.query === 'string' ? state.query.trim() : '',
    filters,
    cursor: !pages && typeof cursor === 'string' && cursor ? cursor : null,
    limit: state.pageSize,
    kinds: state.kinds && state.kinds.length ? state.kinds.slice() : null,
    signal: /** @type {AbortSignal} */ (signal),
  };
  if (pages) req.page = page;
  if (state.context !== undefined) req.context = state.context;
  if (hasCollectionId(state)) req.collectionId = state.collectionId;
  return req;
}

/** Typed, order-insensitive JSON of a filter map (1 and "1" stay distinct). */
function filtersKey(filters) {
  const enc = (v) => (v === null ? 'n' : `${typeof v}:${String(v)}`);
  return Object.keys(filters || {}).sort().map((k) => {
    const v = filters[k];
    return [k, Array.isArray(v) ? v.map(enc) : enc(v)];
  });
}

/**
 * Cache key of a list (or facet) request: query + typed filters + cursor + limit + kinds + page (v0.33, pages mode)
 * + collectionId (v0.66.0 K8: a trailing element ONLY when `state.collectionId` is null or a string — otherwise the key
 * is exactly the v0.65 one).
 * @param {{ query?: string, filters?: object, pageSize?: number, kinds?: string[]|null, collectionId?: string|null }} state
 * @param {string|null} [cursor]
 * @param {number|null} [page]
 * @returns {string}
 */
export function requestKey(state, cursor = null, page = null) {
  const parts = [typeof state.query === 'string' ? state.query.trim() : '', filtersKey(state.filters), cursor || null,
    state.pageSize ?? null, state.kinds || null, Number.isInteger(page) && page >= 1 ? page : null];
  if (hasCollectionId(state)) parts.push(state.collectionId);
  return JSON.stringify(parts);
}

/**
 * One "slot" of requests where only the latest may win (decision 9): `run()` aborts the previous controller and bumps
 * the generation; a result whose generation is old or whose signal is aborted comes back `{ stale: true }` — even when
 * the adapter ignored the signal. The returned Promise never rejects: `{ stale: false, value }` or `{ stale: false, error }`.
 */
export class LatestRequest {
  constructor() {
    this._gen = 0;
    /** @type {AbortController|null} */
    this._ctrl = null;
    this._pending = false;
  }

  /** @returns {boolean} a request of the current generation is running */
  get pending() { return this._pending; }

  /**
   * @template T
   * @param {(signal: AbortSignal) => (T|PromiseLike<T>)} fn
   * @returns {Promise<{ stale: boolean, value?: T, error?: unknown }>}
   */
  run(fn) {
    if (this._ctrl) this._ctrl.abort();
    const gen = ++this._gen;
    const ctrl = new AbortController();
    this._ctrl = ctrl;
    this._pending = true;
    let p;
    try { p = Promise.resolve(fn(ctrl.signal)); } catch (err) { p = Promise.reject(err); }
    const fresh = () => gen === this._gen && !ctrl.signal.aborted;
    const done = () => { if (gen === this._gen) { this._pending = false; this._ctrl = null; } };
    return p.then(
      (value) => { if (!fresh()) return { stale: true }; done(); return { stale: false, value }; },
      (error) => { if (!fresh()) return { stale: true }; done(); return { stale: false, error }; },
    );
  }

  /** Abort the running request; every later settle is stale. */
  abort() {
    this._gen += 1;
    if (this._ctrl) this._ctrl.abort();
    this._ctrl = null;
    this._pending = false;
  }
}

/**
 * The picker's selection (source of truth; the grid only mirrors it): Map id → asset snapshot in SELECTION order.
 * `revision` bumps on every user change (add / remove / toggle / replace / clear that changes something); `update()`
 * (fresh snapshot after upload / update) and `applyInitial()` do not bump it.
 */
export class SelectionModel {
  /** @param {{ mode?: 'single'|'multiple', max?: number }} [o] */
  constructor({ mode = 'single', max } = {}) {
    this.mode = mode === 'multiple' ? 'multiple' : 'single';
    this.max = this.mode === 'single' ? 1 : (Number.isInteger(max) && max >= 1 ? max : Infinity);
    /** @type {Map<string, MediaAsset>} */
    this._map = new Map();
    this.revision = 0;
  }

  get size() { return this._map.size; }
  /** @returns {string[]} */
  get ids() { return [...this._map.keys()]; }
  /** @returns {MediaAsset[]} */
  get assets() { return [...this._map.values()]; }
  /** @param {string} id */
  has(id) { return this._map.has(id); }
  /** @param {string} id */
  get(id) { return this._map.get(id); }
  /** @returns {number} free slots (Infinity when unlimited) */
  get remaining() { return this.max - this._map.size; }

  /** @private */
  _bump() { this.revision += 1; }

  /**
   * Add (single: replace). @param {MediaAsset} asset @returns {boolean} changed
   */
  add(asset) {
    if (!asset || this._map.has(asset.id)) return false;
    if (this.mode === 'single') {
      this._map.clear();
    } else if (this._map.size >= this.max) {
      return false;
    }
    this._map.set(asset.id, asset);
    this._bump();
    return true;
  }

  /** @param {string} id @returns {boolean} changed */
  remove(id) {
    if (!this._map.delete(id)) return false;
    this._bump();
    return true;
  }

  /** @param {MediaAsset} asset @returns {'added'|'removed'|false} */
  toggle(asset) {
    if (this._map.has(asset.id)) return this.remove(asset.id) ? 'removed' : false;
    return this.add(asset) ? 'added' : false;
  }

  /** The selection becomes exactly `asset`. @param {MediaAsset} asset @returns {boolean} changed */
  replace(asset) {
    if (this._map.size === 1 && this._map.has(asset.id)) return false;
    this._map.clear();
    this._map.set(asset.id, asset);
    this._bump();
    return true;
  }

  /** @returns {boolean} changed */
  clear() {
    if (!this._map.size) return false;
    this._map.clear();
    this._bump();
    return true;
  }

  /**
   * v0.138.0: programmatic replace (the picker's provisional `autoSelectFirst` pick after a filter change) — the selection
   * becomes `assets` (duplicates / empty entries skipped, up to `max`); no revision change. @param {MediaAsset[]} assets
   */
  replaceProgrammatic(assets) {
    this._map.clear();
    for (const a of assets) {
      if (!a || this._map.has(a.id)) continue;
      if (this._map.size >= this.max) break;
      this._map.set(a.id, a);
    }
  }

  /**
   * v0.119.0 (QĐ4): the selected `sourceId` becomes `asset` at the same position (`swapAssets`: a duplicate of
   * `asset.id` is dropped). Programmatic (no revision change). @param {string} sourceId @param {MediaAsset} asset
   */
  swap(sourceId, asset) {
    if (!asset || !this._map.has(sourceId)) return;
    this._map = new Map(swapAssets(this.assets, sourceId, asset).map((a) => [a.id, a]));
  }

  /**
   * v0.161.0: a USER swap — the selected `sourceId` becomes `asset` at the same position (as `swap`) and the revision
   * changes (a `selection-change`). @param {string} sourceId @param {MediaAsset} asset @returns {boolean} changed
   */
  replaceAt(sourceId, asset) {
    if (!asset || !this._map.has(sourceId) || sourceId === asset.id) return false;
    this.swap(sourceId, asset);
    this._bump();
    return true;
  }

  /** Swap the snapshot of a selected asset (no revision change). @param {MediaAsset} asset */
  update(asset) {
    if (asset && this._map.has(asset.id)) this._map.set(asset.id, asset);
  }

  /**
   * Grid cap for the items in view (decision 13): single / unlimited → null; else `cap = max − selected outside the
   * view`; cap ≥ 1 → that, else null (the picker vetoes). Never 0, never 1-for-single.
   * @param {string[]} viewIds
   * @returns {{ gridMax: number|null, remaining: number }}
   */
  capacity(viewIds) {
    const remaining = this.remaining;
    if (this.mode === 'single' || this.max === Infinity) return { gridMax: null, remaining };
    const view = new Set(viewIds);
    let outside = 0;
    for (const id of this._map.keys()) if (!view.has(id)) outside += 1;
    const cap = this.max - outside;
    return { gridMax: cap >= 1 ? cap : null, remaining };
  }

  /**
   * Apply the initialIds result once (decision 15): refused when the revision moved since `rev0`; the assets keep the
   * given order, up to `max`; no revision change.
   * @param {MediaAsset[]} assets
   * @param {number} rev0
   * @returns {boolean}
   */
  applyInitial(assets, rev0) {
    if (this.revision !== rev0) return false;
    for (const a of assets) {
      if (!a || this._map.has(a.id)) continue;
      if (this._map.size >= this.max) break;
      this._map.set(a.id, a);
    }
    return true;
  }
}

/**
 * The initialIds transaction (decision 15): ONE AbortController + generation, `rev0` captured at start; `get()` per id
 * in parallel. When the LAST call settles and the transaction is still valid (generation + revision unchanged), the
 * successful assets are applied ONCE in the original order (failures skipped + warned). `invalidate()` is synchronous
 * (abort + detach; never awaits the adapter): every later settle is observed (no unhandled rejection) and ignored.
 */
export class InitialLoad {
  /**
   * @param {{ ids: string[], model: SelectionModel, get: (id: string, signal: AbortSignal) => Promise<MediaAsset|null>,
   *   onApply?: (assets: MediaAsset[]) => void, onSettle?: () => void, warn?: (...a: unknown[]) => void,
   *   accept?: (asset: MediaAsset) => boolean }} o `accept` (v0.117.0, QĐ3): a loaded asset it refuses is skipped
   *   silently (e.g. below `selection.minSize`)
   */
  constructor(o) {
    this._ids = o.ids.slice();
    this._accept = typeof o.accept === 'function' ? o.accept : null;
    this._model = o.model;
    this._get = o.get;
    this._onApply = o.onApply || (() => {});
    this._onSettle = o.onSettle || (() => {});
    this._warn = o.warn || console.warn;
    this._gen = 0;
    this._ctrl = null;
    this._pending = false;
  }

  /** @returns {boolean} */
  get pending() { return this._pending; }

  start() {
    if (!this._ids.length) return;
    const gen = ++this._gen;
    const ctrl = new AbortController();
    this._ctrl = ctrl;
    this._pending = true;
    const rev0 = this._model.revision;
    const results = new Array(this._ids.length).fill(null);
    let left = this._ids.length;
    const live = () => gen === this._gen && !ctrl.signal.aborted;
    const settle = () => {
      left -= 1;
      if (left > 0 || !live()) return;
      this._pending = false;
      this._ctrl = null;
      const assets = results.filter((a) => a && (!this._accept || this._accept(a)));
      if (this._model.applyInitial(assets, rev0)) this._onApply(assets);
      this._onSettle();
    };
    this._ids.forEach((id, i) => {
      let p;
      try { p = Promise.resolve(this._get(id, ctrl.signal)); } catch (err) { p = Promise.reject(err); }
      p.then((asset) => {
        if (!live()) return;
        if (asset && asset.id === id) results[i] = asset;
        else this._warn(`td-media-picker: an initial id could not be loaded (${i + 1} of ${this._ids.length}).`);
        settle();
      }, (err) => {
        if (!live()) return;
        void err; // review SEC-2: never logged raw
        this._warn(`td-media-picker: an initial id could not be loaded (${i + 1} of ${this._ids.length}).`);
        settle();
      });
    });
  }

  /** Cancel now (synchronous): abort, detach, nothing will be applied. */
  invalidate() {
    if (!this._pending) return;
    this._gen += 1;
    if (this._ctrl) this._ctrl.abort();
    this._ctrl = null;
    this._pending = false;
    this._onSettle();
  }
}

/** Trailing debounce with an injectable clock. */
export class Debouncer {
  /** @param {number} ms @param {{ setTimeout?: Function, clearTimeout?: Function }} [clock] */
  constructor(ms, clock = {}) {
    this.ms = ms;
    this._set = clock.setTimeout || ((fn, t) => setTimeout(fn, t));
    this._clear = clock.clearTimeout || ((id) => clearTimeout(id));
    this._id = null;
    this._fn = null;
  }

  get pending() { return this._fn !== null; }

  /** @param {() => void} fn */
  schedule(fn) {
    this.cancel();
    this._fn = fn;
    this._id = this._set(() => this.flush(), this.ms);
  }

  /** Run the pending call now (nothing pending → nothing). */
  flush() {
    const fn = this._fn;
    this.cancel();
    if (fn) fn();
  }

  cancel() {
    if (this._id !== null) this._clear(this._id);
    this._id = null;
    this._fn = null;
  }
}

/**
 * Per-open caches (decision 9): list pages + facet descriptors by request key, assets by id. Discarded on close; never
 * persisted. After an upload / update: the asset is replaced by id and EVERY list + facet entry is dropped.
 */
export class SessionCache {
  constructor() {
    this._lists = new Map();
    this._facets = new Map();
    this._assets = new Map();
  }

  getList(k) { return this._lists.get(k); }
  setList(k, v) { this._lists.set(k, v); }
  getFacets(k) { return this._facets.get(k); }
  setFacets(k, v) { this._facets.set(k, v); }
  getAsset(id) { return this._assets.get(id); }
  /** @param {MediaAsset} a */
  putAsset(a) { if (a) this._assets.set(a.id, a); }
  invalidateLists() { this._lists.clear(); this._facets.clear(); }
  clear() { this.invalidateLists(); this._assets.clear(); }
}

/**
 * Typed option values ↔ positional string tokens (decision 22): string-based controls (td-dropdown / td-chip-input)
 * compare values as strings (`1` and `"1"` collide); they get `o0`, `o1`… and the scalar is mapped back exactly
 * (`Object.is`).
 */
export class ScalarTokens {
  /** @param {Array<{ value: Scalar }>} [options] */
  constructor(options = []) {
    /** @type {Map<string, Scalar>} */
    this._map = new Map();
    this._n = 0;
    for (const o of options) this.add(o.value);
  }

  /** @returns {string[]} */
  get tokens() { return [...this._map.keys()]; }

  /** @param {Scalar} value @returns {string} its token (existing or new) */
  add(value) {
    const t = this.tokenOf(value);
    if (t !== null) return t;
    const tok = `o${this._n++}`;
    this._map.set(tok, value);
    return tok;
  }

  /** @param {unknown} value @returns {string|null} */
  tokenOf(value) {
    for (const [t, v] of this._map) if (Object.is(v, value)) return t;
    return null;
  }

  /** @param {string} token @returns {Scalar|undefined} */
  valueOf(token) { return this._map.get(token); }

  /** @param {string} token */
  has(token) { return this._map.has(token); }
}

/**
 * `{ status: 'selected', selection }` in selection order; usage v0.32 = `{ altText: defaultAltText ?? '', crop: null,
 * focalPoint: null }`. v0.35 (decision 25): `usageById` (a Map id → `{ crop?, focalPoint? }`, from the crop step) fills
 * `crop` / `focalPoint` of that asset (missing ⇒ null). v0.119.0 (QĐ4): a `derivedFromAssetId` string there is copied into
 * the usage (absent otherwise — the 'metadata' shape is unchanged).
 * @param {SelectionModel|{ assets: MediaAsset[] }} model
 * @param {Map<string, { crop?: UsageDraft['crop'], focalPoint?: UsageDraft['focalPoint'], derivedFromAssetId?: string }>} [usageById]
 * @returns {PickerOutcome}
 */
export function buildOutcome(model, usageById) {
  return {
    status: 'selected',
    selection: model.assets.map((asset) => {
      const u = usageById instanceof Map ? usageById.get(asset.id) : undefined;
      return {
        assetId: asset.id,
        asset,
        usage: {
          altText: typeof asset.defaultAltText === 'string' ? asset.defaultAltText : '',
          crop: u?.crop ?? null,
          focalPoint: u?.focalPoint ?? null,
          ...(typeof u?.derivedFromAssetId === 'string' && u.derivedFromAssetId ? { derivedFromAssetId: u.derivedFromAssetId } : {}),
        },
      };
    }),
  };
}

/** @param {'close'|'escape'|'programmatic'} reason @returns {PickerOutcome} */
export function cancelledOutcome(reason) {
  return { status: 'cancelled', reason, selection: [] };
}

/**
 * A UI text: `messages[key]` (string, or a function of `params` — a throw / non-string falls back) over `labels`
 * (dotted keys read nested objects: `error.network`), `{name}` placeholders filled from `params`. Always plain text
 * (the caller uses textContent).
 * @param {object} labels
 * @param {object} messages
 * @param {string} key
 * @param {Record<string, unknown>} [params]
 * @returns {string}
 */
export function formatLabel(labels, messages, key, params = {}) {
  const fill = (t) => String(t).replace(/\{(\w+)\}/g, (m, k) => (Object.prototype.hasOwnProperty.call(params, k) ? String(params[k]) : m));
  const m = messages && Object.prototype.hasOwnProperty.call(messages, key) ? messages[key] : undefined;
  if (typeof m === 'string') return fill(m);
  if (typeof m === 'function') {
    try {
      const out = m(params);
      if (typeof out === 'string') return out;
    } catch { /* fall back */ }
  }
  let v = labels;
  for (const part of key.split('.')) v = v && typeof v === 'object' ? v[part] : undefined;
  return typeof v === 'string' ? fill(v) : '';
}

// ---------------------------------------------------------------------------------------------------------------------
// v0.33.0

/** Longest remote URL accepted by the URL upload tab (decision 22, invariant 31d). */
export const REMOTE_URL_MAX = 2048;

/**
 * Client-side check of the URL typed in the "Tải từ URL" tab (decision 22). **UX only, not security**: private hosts /
 * loopback / metadata IPs are NOT blocked here (DNS rebinding + redirects defeat a client check) — the SERVER must block
 * SSRF (decision 23). Steps, in this order:
 * 1. trim (non-string → '');
 * 2. empty → `'empty'` (the submit button stays disabled; show NO error);
 * 3. > 2048 characters → `'too-long'` ("URL quá dài");
 * 4. `new URL()` throws → `'invalid'` ("URL không hợp lệ");
 * 5. scheme not `http:` / `https:` → `'scheme'` ("Chỉ nhận http hoặc https");
 * 6. `username` or `password` → `'credentials'` ("URL không được chứa thông tin đăng nhập");
 * 7. empty hostname → `'invalid'`.
 * The rules run AFTER WHATWG normalisation: `http:///x` → `http://x/`, `https://@h/` → `https://h/` are valid; an IDN
 * becomes punycode. Send `href` (the normalised form), never the raw input.
 * @param {unknown} s
 * @returns {{ ok: true, href: string } | { ok: false, code: 'empty'|'too-long'|'invalid'|'scheme'|'credentials' }}
 */
export function validateRemoteUrl(s) {
  const t = typeof s === 'string' ? s.trim() : '';
  if (!t) return { ok: false, code: 'empty' };
  if (t.length > REMOTE_URL_MAX) return { ok: false, code: 'too-long' };
  let u;
  try {
    u = new URL(t);
  } catch {
    return { ok: false, code: 'invalid' };
  }
  if (u.protocol !== 'http:' && u.protocol !== 'https:') return { ok: false, code: 'scheme' };
  if (u.username || u.password) return { ok: false, code: 'credentials' };
  if (!u.hostname) return { ok: false, code: 'invalid' };
  if (u.href.length > REMOTE_URL_MAX) return { ok: false, code: 'too-long' }; // punycode / percent-encoding grew it
  return { ok: true, href: u.href };
}

const USAGES_MAX = 50;
const HREF_MAX = 8192;
const isPlain = (v) => isObj(v) && [Object.prototype, null].includes(Object.getPrototypeOf(v));
const hasBadOwnKey = (o) => Object.getOwnPropertyNames(o).some((k) => BAD_KEYS.has(k));

/**
 * Raw `adapter.delete()` result → a normalised `DeleteResult` (decision 24), or THROWS `contractError('server')` for
 * any other shape (the picker then shows the generic error; never the raw value).
 * - `{ status: 'deleted', id }` — `id` must equal the requested id (strict string) → `{ status: 'deleted', id }`.
 * - `{ status: 'blocked', reason: 'in-use', usageCount, usages, truncated? }` → `usageCount` an integer ≥ 0; `usages` a
 *   real array — only the first 50 are inspected / kept (`truncated: true` when more were sent); each item a plain
 *   object without own `__proto__` / `constructor` / `prototype`, with `id` (non-empty string, or an integer →
 *   string) and a non-empty `label` (trimmed, 200 code points); optional `kind` (string, 200 code points) and `href`
 *   (string). A bad item rejects the WHOLE result. `truncated` kept only when boolean. Consistency: `usageCount` ≥ the
 *   number of summaries sent; `truncated: true` needs `usageCount` > that number, `truncated: false` needs it equal —
 *   otherwise the whole result is malformed. A count with no summaries (`usages: []`) is valid.
 * - `href`: by default passed through RAW (≤ 8 KiB) — the renderer MUST gate it with `safeLinkUrl` (invariant 31b).
 *   With `opts.safeLink` (e.g. `safeLinkUrl`) it is gated here instead: refused (`''`) → the key is dropped.
 * The kit never checks usage itself: the server decides and answers `blocked`.
 * @param {unknown} raw
 * @param {string} id the id that was deleted
 * @param {{ safeLink?: (u: string) => string }} [opts]
 * @returns {DeleteResult}
 */
export function normalizeDeleteResult(raw, id, { safeLink } = {}) {
  const bad = () => contractError('server', 'media picker: malformed delete result');
  if (!isObj(raw)) throw bad();
  const o = /** @type {Record<string, any>} */ (raw);
  if (o.status === 'deleted') {
    if (typeof id !== 'string' || !id || o.id !== id) throw bad();
    return { status: 'deleted', id };
  }
  if (o.status !== 'blocked' || o.reason !== 'in-use') throw bad();
  if (!Number.isInteger(o.usageCount) || o.usageCount < 0) throw bad();
  if (!Array.isArray(o.usages)) throw bad();
  // contract consistency (impl review #5): the count covers every listed summary; `truncated` must agree with it
  if (o.usageCount < o.usages.length) throw bad();
  if (o.truncated === true && o.usageCount <= o.usages.length) throw bad();
  if (o.truncated === false && o.usageCount > o.usages.length) throw bad();
  const usages = [];
  for (const u of o.usages.slice(0, USAGES_MAX)) {
    if (!isPlain(u) || hasBadOwnKey(u)) throw bad();
    const uid = typeof u.id === 'string' ? u.id : (Number.isInteger(u.id) ? String(u.id) : '');
    if (!uid || uid.length > ID_MAX || typeof u.label !== 'string') throw bad();
    const label = cut(u.label.slice(0, TEXT_MAX * 8));
    if (!label) throw bad();
    /** @type {UsageSummary} */
    const item = { id: uid, label };
    if (typeof u.kind === 'string' && u.kind.trim()) item.kind = cut(u.kind.slice(0, TEXT_MAX * 8));
    if (typeof u.href === 'string' && u.href && u.href.length <= HREF_MAX) {
      const href = typeof safeLink === 'function' ? safeLink(u.href) : u.href;
      if (typeof href === 'string' && href) item.href = href;
    }
    usages.push(item);
  }
  /** @type {DeleteResult} */
  const out = { status: 'blocked', reason: 'in-use', usageCount: o.usageCount, usages };
  if (o.usages.length > USAGES_MAX) out.truncated = true;
  else if (typeof o.truncated === 'boolean') out.truncated = o.truncated;
  return out;
}

// eslint-disable-next-line no-control-regex
const FILENAME_STRIP = /[/\\:\u0000-\u001f\u007f-\u009f‎‏‪-‮⁦-⁩]/g;

/**
 * A download filename (decision 25): `/ \ :`, C0 / C1 control characters and bidi controls removed, leading dots
 * dropped, trimmed, 200 code points. Empty → the cleaned `fallback` (e.g. `asset.name`) → `'download'`.
 * @param {unknown} s
 * @param {unknown} [fallback]
 * @returns {string}
 */
export function safeFilename(s, fallback = '') {
  const clean = (v) => (typeof v === 'string' ? cut(v.slice(0, TEXT_MAX * 8).replace(FILENAME_STRIP, '').replace(/^[\s.]+/, '')) : '');
  return clean(s) || clean(fallback) || 'download';
}

/**
 * Raw `adapter.download()` result → what the picker may do with it (decision 25), or THROWS:
 * - `{ url, filename, expiresAt? }` → `{ kind: 'url', url, filename }`: `url` through `safeUrl` (pass `safeMediaUrl`
 *   WITHOUT `allowBlob`) and must come back `http(s):` — `blob:` / `data:` / `javascript:` / refused → `code: 'server'`;
 *   `expiresAt` (ISO string) already past (≤ `now`) → `code: 'expired'` (label "Liên kết tải đã hết hạn"),
 *   unparseable / not a string → `'server'`.
 * - `{ blob, filename }` → `{ kind: 'blob', blob, filename }`: `blob instanceof Blob` required. The picker only ever
 *   DOWNLOADS it (same-origin `<a download>` + revoke), never opens it in a tab.
 * - both / neither / not an object → `'server'`.
 * `filename` → `safeFilename(filename, fallbackName)`. Thrown errors come from `contractError` (`err.code`).
 * @param {unknown} raw
 * @param {{ safeUrl: (u: unknown) => string, fallbackName?: string, now?: number }} opts
 * @returns {{ kind: 'url', url: string, filename: string } | { kind: 'blob', blob: Blob, filename: string }}
 */
export function normalizeDownloadResult(raw, { safeUrl, fallbackName = '', now = Date.now() }) {
  const bad = () => contractError('server', 'media picker: malformed download result');
  if (!isObj(raw)) throw bad();
  const o = /** @type {Record<string, any>} */ (raw);
  const hasUrl = o.url !== undefined;
  const hasBlob = o.blob !== undefined;
  if (hasUrl === hasBlob) throw bad();
  const filename = safeFilename(o.filename, fallbackName);
  if (hasBlob) {
    if (typeof Blob === 'undefined' || !(o.blob instanceof Blob)) throw bad();
    return { kind: 'blob', blob: o.blob, filename };
  }
  const url = typeof o.url === 'string' ? safeUrl(o.url) : '';
  if (typeof url !== 'string' || !/^https?:/i.test(url)) throw bad();
  if (o.expiresAt !== undefined) {
    const t = typeof o.expiresAt === 'string' ? Date.parse(o.expiresAt) : NaN;
    if (!Number.isFinite(t)) throw bad();
    if (t <= now) throw contractError('expired', 'media picker: download link expired');
  }
  return { kind: 'url', url, filename };
}

/** Built-in default titles (decision 6); `labels` / `messages` override them per key. */
export const DEFAULT_TITLES = Object.freeze({ title: 'Chọn media', titleImage: 'Chọn ảnh', titleVideo: 'Chọn video',
  titleFile: 'Chọn tài liệu' });
const TITLE_KEY = { image: 'titleImage', video: 'titleVideo', file: 'titleFile' };

const KIND_NOUN = { image: 'ảnh', video: 'video', file: 'tệp', media: 'media' };
const upFirst = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const byNoun = (f) => Object.freeze({ image: f(KIND_NOUN.image), video: f(KIND_NOUN.video), file: f(KIND_NOUN.file), media: f(KIND_NOUN.media) });

/**
 * v0.161.1: the default labels that name the kind of media, by noun — `image` (the pre-0.161.1 wording, byte for byte
 * the default of the base key), `video`, `file`, `media` (mixed / unrestricted kinds). The picker picks the variant by
 * `selection.kinds` (see `kindNoun`); a site's `messages` / `TdMediaPicker.labels` override of the base key wins in
 * every kind (`withKindDefault`).
 */
export const KIND_LABELS = Object.freeze({
  emptyFiltered: byNoun((n) => `Không tìm thấy ${n} phù hợp`),
  emptyLibrary: byNoun((n) => `Chưa có ${n} nào`),
  emptyLibraryHint: byNoun((n) => `Tải ${n} lên để bắt đầu`),
  emptyLibraryHintNoUpload: byNoun((n) => `${upFirst(n)} tải lên sẽ hiện ở đây`),
  uploadAction: byNoun((n) => `Tải ${n} lên`),
  detailEmpty: byNoun((n) => `Chọn một ${n} để xem chi tiết`),
  detailEmptyHint: byNoun((n) => `Bấm vào ${n} trong danh sách bên trái`),
  collectionCount: byNoun((n) => `{n} ${n}`),
  collectionName: byNoun((n) => `{label}, {n} ${n}`),
  itemsHeading: byNoun(upFirst),
  reused: Object.freeze({
    image: '{name} đã có trong thư viện — dùng lại ảnh cũ',
    video: '{name} đã có trong thư viện — dùng lại video cũ',
    file: '{name} đã có trong thư viện — dùng lại tệp cũ',
    media: '{name} đã có trong thư viện — dùng lại bản cũ',
  }),
  urlDescription: byNoun((n) => `Nhập URL ${n} để tải trực tiếp. Hỗ trợ: {accept}`),
  urlDescriptionAny: byNoun((n) => `Nhập URL ${n} để tải trực tiếp.`),
  urlLabel: byNoun((n) => `URL ${n}`),
  urlPlaceholder: Object.freeze({
    image: 'https://example.com/image.jpg',
    video: 'https://example.com/video.mp4',
    file: 'https://example.com/file.pdf',
    media: 'https://example.com/file',
  }),
});

/**
 * v0.161.1: the noun of a session's kinds — exactly one known kind → `'image'` / `'video'` / `'file'`; none (unrestricted),
 * several or unknown → `'media'`.
 * @param {unknown} kinds
 * @returns {'image'|'video'|'file'|'media'}
 */
export function kindNoun(kinds) {
  return Array.isArray(kinds) && kinds.length === 1 && (kinds[0] === 'image' || kinds[0] === 'video' || kinds[0] === 'file') ? kinds[0] : 'media';
}

/**
 * v0.161.1: `labels` with the kind variant of `key` as its default. Unchanged (same object) for an image-only session, a
 * key without variants, or a `labels[key]` a site changed from the image default (its override wins in every kind). A
 * `messages` override is applied by `formatLabel` over whatever `labels` it gets, so it wins too.
 * @param {any} labels
 * @param {unknown} kinds
 * @param {string} key
 * @returns {any}
 */
export function withKindDefault(labels, kinds, key) {
  const v = KIND_LABELS[key];
  if (!v || !labels) return labels;
  const noun = kindNoun(kinds);
  if (noun === 'image' || labels[key] !== v.image) return labels;
  // defineProperty: a plain assignment throws when the inherited property is read-only (a frozen `labels`)
  return Object.create(labels, { [key]: { value: v[noun], enumerable: true } });
}

/**
 * The picker title (decision 6): a non-empty `title` (the `open()` option) wins; else by `selection.kinds` — exactly
 * one kind → `titleImage` / `titleVideo` / `titleFile`, anything else → `title` — read from `labels` (non-empty
 * string), falling back to `DEFAULT_TITLES` ("Chọn ảnh" / "Chọn video" / "Chọn tài liệu" / "Chọn media").
 * @param {string[]|null|undefined} kinds
 * @param {Partial<Record<'title'|'titleImage'|'titleVideo'|'titleFile', unknown>>} [labels]
 * @param {unknown} [title]
 * @returns {string}
 */
export function defaultTitle(kinds, labels = {}, title = '') {
  if (typeof title === 'string' && title.trim()) return title;
  const key = Array.isArray(kinds) && kinds.length === 1 && TITLE_KEY[kinds[0]] ? TITLE_KEY[kinds[0]] : 'title';
  const l = isObj(labels) ? labels[key] : undefined;
  if (typeof l === 'string' && l) return l;
  return DEFAULT_TITLES[key];
}

/**
 * Raw `adapter.upload()` / `adapter.uploadFromUrl()` result → `{ asset, deduplication }`, or null when malformed (v0.32
 * #20, impl review #4): the asset must normalise, and `deduplication` must be exactly `{ outcome: 'created' }` or
 * `{ outcome: 'exact-reused', matchedAssetId }` with `matchedAssetId === asset.id`. Extra keys are dropped. The caller
 * warns (never with the raw result) and shows its upload error on null.
 * @param {unknown} raw
 * @param {{ safeUrl: (u: unknown) => string, metadataKeys?: Iterable<string>|null }} opts
 * @returns {UploadResult|null}
 */
export function normalizeUploadResult(raw, { safeUrl, metadataKeys = null }) {
  if (!isObj(raw)) return null;
  const o = /** @type {Record<string, any>} */ (raw);
  const asset = normalizeAsset(o.asset, { safeUrl, metadataKeys });
  const d = isObj(o.deduplication) ? o.deduplication : null;
  if (!asset || !d) return null;
  if (d.outcome === 'created') return { asset, deduplication: { outcome: 'created' } };
  if (d.outcome === 'exact-reused' && d.matchedAssetId === asset.id) {
    return { asset, deduplication: { outcome: 'exact-reused', matchedAssetId: asset.id } };
  }
  return null;
}

/**
 * Paging state of one picker session (decision 13). Pure: it never calls the adapter — it says WHAT to request and is
 * told what came back. Lane B usage:
 *
 * ```js
 * const ps = new PageState({ mode: opts.pagination, pageSize: opts.pageSize });
 * const r = ps.begin('next');                    // 'next' | 'prev' | 'reload' | a page number (pages mode)
 * if (!r) return;                                // refused: cursor mode busy (single-flight) / no such page
 * const req = buildListRequest(state, { cursor: r.cursor, page: r.page, signal });
 * // success: ps.commit(r.token, normalizedPage) → true (false = stale: superseded / reset — ignore the result)
 * // failure / abort: ps.rollback(r.token)       → page + cursor stack unchanged
 * // query / filter change: ps.reset() then ps.begin('reload') (page 1)
 * // after a delete: ps.begin('reload'); commit; then `const back = ps.stepBackIfEmpty(); if (back) load(back);`
 * ```
 *
 * Modes:
 * - `'cursor'` (default): the kit keeps the stack of cursors of visited pages (no `previousCursor` needed); `r.page` is
 *   undefined (never sent). **Single-flight**: while a request is pending, `begin('next' | 'prev')` returns null;
 *   `begin('reload')` supersedes it. The page / stack only move on `commit()`.
 * - `'pages'`: `r.page` = the 1-based page, `r.cursor` = null; **latest-wins** (every `begin()` supersedes the previous
 *   token). Needs a valid `total`; when a committed page has none (or an invalid one) → `ui` becomes `'cursor'` and
 *   ONE warning is logged per PageState; requests keep sending `page`, and `hasNext` = a full page or a `nextCursor`.
 *
 * Read-outs (after a commit): `page`, `total` (integer ≥ 0 or undefined), `from` / `to` (1-based range of the shown
 * items, undefined without total or on an empty page), `pageCount` (pages UI), `hasPrev`, `hasNext`, `visible` (false
 * when everything fits one page → hide the pager), `ui` ('cursor' | 'pages' — which pager to render), `pending`.
 */
export class PageState {
  /**
   * @param {{ mode?: 'cursor'|'pages', pageSize?: number, warn?: (...a: unknown[]) => void }} [o]
   */
  constructor({ mode = 'cursor', pageSize = PAGE_SIZE_DEFAULT, warn = console.warn } = {}) {
    /** @type {'cursor'|'pages'} */
    this.mode = mode === 'pages' ? 'pages' : 'cursor';
    this.pageSize = Number.isInteger(pageSize) && pageSize >= 1 ? pageSize : PAGE_SIZE_DEFAULT;
    this._warn = warn;
    this._warned = false;
    this._token = 0;
    /** @type {{ token: number, target: number, cursor: string|null }|null} */
    this._req = null;
    this.reset();
  }

  /**
   * Back to page 1 (query / filter change): stack + total cleared; a pending request becomes stale. v0.110.0: an integer
   * `pageSize` ≥ 1 replaces the page size from now on (`pageSize: 'auto'` is measured once per reset).
   * @param {{ pageSize?: number }} [o]
   */
  reset({ pageSize } = {}) {
    if (Number.isInteger(pageSize) && pageSize >= 1) this.pageSize = pageSize;
    this.page = 1;
    /** @type {Array<string|null>} cursor that fetched page i + 1 */
    this._cursors = [null];
    /** @type {number[]} item count of page i + 1 */
    this._counts = [];
    this._next = null;
    /** @type {number|undefined} */
    this.total = undefined;
    this._count = 0;
    this._fallback = false;
    this._token += 1;
    this._req = null;
  }

  /** @returns {boolean} a request is in flight */
  get pending() { return this._req !== null; }

  /** @returns {'cursor'|'pages'} the pager to render */
  get ui() { return this.mode === 'pages' && !this._fallback ? 'pages' : 'cursor'; }

  /** @returns {number|undefined} */
  get pageCount() {
    return this.total === undefined ? undefined : Math.max(1, Math.ceil(this.total / this.pageSize));
  }

  get hasPrev() { return this.page > 1; }

  get hasNext() {
    if (this.mode === 'cursor') return this._next !== null;
    if (this.ui === 'pages') return this.page < /** @type {number} */ (this.pageCount);
    return this._count >= this.pageSize || this._next !== null;
  }

  /** @returns {boolean} false → hide the pager (one page only) */
  get visible() { return this.hasPrev || this.hasNext; }

  /** @returns {number|undefined} */
  get from() {
    if (this.total === undefined || !this._count) return undefined;
    const before = this.mode === 'pages' ? (this.page - 1) * this.pageSize
      : this._counts.slice(0, this.page - 1).reduce((n, c) => n + c, 0);
    return before + 1;
  }

  /** @returns {number|undefined} */
  get to() {
    const f = this.from;
    return f === undefined ? undefined : f + this._count - 1;
  }

  /**
   * Start a page request. Returns null when refused (see the class doc), else `{ token, target, cursor, page }`:
   * `target` = the page that `commit()` will show; `cursor` / `page` go into `buildListRequest()`.
   * @param {'next'|'prev'|'reload'|number} what
   * @returns {{ token: number, target: number, cursor: string|null, page: number|undefined }|null}
   */
  begin(what) {
    let target;
    if (what === 'reload') target = this.page;
    else if (what === 'next') target = this.hasNext ? this.page + 1 : 0;
    else if (what === 'prev') target = this.page > 1 ? this.page - 1 : 0;
    else if (Number.isInteger(what) && what >= 1) {
      if (this.mode === 'cursor' && what !== this.page) return null; // cursors cannot jump
      target = what;
    } else return null;
    if (!target) return null;
    if (this.mode === 'cursor' && this._req && what !== 'reload' && what !== this.page) return null; // single-flight
    let cursor = null;
    if (this.mode === 'cursor') {
      cursor = target === this.page + 1 ? this._next : (this._cursors[target - 1] ?? null);
    }
    const token = ++this._token;
    this._req = { token, target, cursor };
    return { token, target, cursor, page: this.mode === 'pages' ? target : undefined };
  }

  /**
   * The request of `token` succeeded: move to its page. Stale token → false (nothing changes).
   * @param {number} token
   * @param {{ items?: unknown[], count?: number, nextCursor?: string|null, total?: unknown }} result a `normalizePage()`
   *   result (or `{ count }`)
   * @returns {boolean}
   */
  commit(token, result) {
    const req = this._req;
    if (!req || req.token !== token) return false;
    this._req = null;
    const r = isObj(result) ? result : {};
    const count = Array.isArray(r.items) ? r.items.length : (Number.isInteger(r.count) && r.count >= 0 ? r.count : 0);
    this.page = req.target;
    this._count = count;
    this._next = typeof r.nextCursor === 'string' && r.nextCursor ? r.nextCursor : null;
    this.total = Number.isInteger(r.total) && r.total >= 0 ? r.total : undefined;
    if (this.mode === 'cursor') {
      this._cursors.length = req.target;
      this._cursors[req.target - 1] = req.cursor;
      this._counts.length = req.target;
      this._counts[req.target - 1] = count;
    } else {
      this._fallback = this.total === undefined;
      if (this._fallback && !this._warned) {
        this._warned = true;
        try {
          this._warn("td-media-picker: pagination 'pages' needs an integer `total` ≥ 0 from adapter.list() — showing the cursor pager.");
        } catch { /* ignore */ }
      }
    }
    return true;
  }

  /** The request of `token` failed / was aborted: the page and the stack stay. @param {number} token */
  rollback(token) {
    if (this._req && this._req.token === token) this._req = null;
  }

  /**
   * After a delete reload (decision 24): the committed page is empty and is not page 1 → `begin('prev')`; else null.
   * @returns {ReturnType<PageState['begin']>}
   */
  stepBackIfEmpty() {
    if (this._count > 0 || this.page <= 1 || this._req) return null;
    return this.begin('prev');
  }
}
