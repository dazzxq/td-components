/**
 * <td-media-picker> + TdMediaPicker.open() — v0.32.0 (ADR 0013) reworked in v0.33.0 for dcms2
 * parity (CHANGELOG v0.33.0). The reusable media-library interaction shell:
 * full-viewport dialog, toolbar of kit components (upload · search · compact facets · pagination), card grid,
 * loading / empty / error / retry, single / multiple selection (+ maxItems, kept across pages and queries), inline
 * detail panel (always-open metadata form, download, copy link, delete with server-side usage blocking), a nested
 * upload dialog (file + URL, media-picker-upload.js), keyboard / focus / responsive / i18n, text-only rendering. The
 * APP owns the adapter (endpoints, envelopes, auth, permissions, DTO mapping, upload / delete / download security,
 * storage); the picker NEVER mutates host content and never creates usages — it only resolves `SelectedMedia[]`.
 * v0.35.0: with `crop.enabled` (single mode) "Chèn" on an image opens the crop
 * step (crop-dialog.js, nested) before finishing; its coordinates fill `usage.crop` / `usage.focalPoint`.
 *
 * Token-native: needs td.css (modal.css shell + components/media-picker.css). Light DOM, CSP-strict (no style
 * attributes, no <style>, no inline handlers; every adapter / descriptor / message string → textContent; every URL →
 * safeMediaUrl, usage links → safeLinkUrl), no globals.
 *
 * Shell: `openDialogLayer` + the td-modal DOM / CSS (root `.td-modal.td-modal--viewport.td-media-picker`), not
 * TdModal.show() (its × / Escape cannot be gated while edits are unsaved). One picker at a time.
 *
 * DOM (built with DOM APIs; `{id}` = per-open counter id):
 *   <div class="td-modal td-modal--viewport td-media-picker" data-state="opening|open|closing" data-view="grid|detail"
 *        data-mode="single|multiple">
 *     <div class="td-modal__backdrop" aria-hidden="true"></div>
 *     <div class="td-modal__dialog … td-media-picker__dialog" role="dialog" aria-modal="true" aria-labelledby="{id}-title" tabindex="-1">
 *       <div class="td-modal__header"><h2 class="td-modal__title" id="{id}-title">…</h2><button class="td-modal__close">×</button></div>
 *       <div class="td-modal__body td-media-picker__body">
 *         <div class="td-media-picker__toolbar">
 *           [<td-button class="td-media-picker__upload-btn" variant="primary" icon="upload">Tải lên</td-button>]
 *           [<td-input-field class="td-media-picker__search" type="search" size="md">]
 *           <div class="td-media-picker__filters"><div class="td-media-picker__facets">…</div>
 *             <div class="td-media-picker__pager">‹ "Hiển thị a-b / n media" › | <td-pagination></div></div>
 *         </div>
 *         <div class="td-media-picker__content">
 *           <section class="td-media-picker__results" aria-busy aria-labelledby="{id}-rh"><h3 class="td-sr-only" tabindex="-1">
 *             <td-media-grid select-mode="tick"> cards + skeleton (30) | td-empty-state | error + "Thử lại"</section>
 *           <aside class="td-media-picker__detail" data-state="empty|ready" [data-loading]>…</aside>
 *         </div>
 *       </div>
 *       <div class="td-modal__footer td-media-picker__footer">[Đã chọn n/max · Bỏ chọn tất cả] Đóng · Chèn (n)</div>
 *       <span class="td-sr-only td-media-picker__live" role="status"></span>
 *     </div>
 *   </div>
 *
 * Events on the host (bubbles + composed): `selection-change { selection, addedIds, removedIds }` (user changes only),
 * `asset-change { operation: 'upload'|'upload-url'|'update'|'delete', asset?, id?, deduplication? }`,
 * `confirm { selection }`, `cancel { reason }`,
 * `operation-error { operation: 'list'|'facets'|'get'|'upload'|'upload-url'|'update'|'delete'|'download'|'collections', code,
 * retryable }`, v0.66.0 (K8) `collection-change { collection: { id, label } | null, reason: 'enter'|'initial'|'back' }`.
 *
 * v0.66.0 (K8): a collection-enabled session (`adapter.collections`, or
 * `initialCollection`) also builds, inside the results section before the grid, a breadcrumb
 * `<nav class="td-media-picker__crumbs">` and the collection strip `.td-media-picker__colls` (heading, `role=list` of
 * `button.td-media-picker__coll`, the truncated hint). Other sessions keep the v0.65 DOM and requests exactly.
 * v0.74.0: the two sections of that outer level share one heading style, each `h4` with a `span.td-media-picker__section-count`
 * — "Album n" (`.td-media-picker__colls-heading`) and, right before the grid, "Ảnh n" (`h4.td-media-picker__items-heading`,
 * shown ONLY while the strip is shown). Each card's cover (`.td-media-picker__coll-cover`) carries the stacked-photos layer.
 *
 * v0.93.0: OS files dropped on the open picker (always on when the adapter has
 * `upload`; no opt-out). Dragging files over it sets `data-drop="over"` on the results section and shows the lazily built
 * `div.td-media-picker__drop-hint[aria-hidden]`. No `uploadFields` → placeholder cards (media-picker-drop.js:
 * `[data-td-media-item].td-media-picker__card--upload[data-id="td-up-{token}-N"][data-upload][data-waiting][aria-busy]`, canvas
 * preview, td-progress, × / Thử lại / Gỡ) first in the grid, uploaded in place, never selectable until done, then a regular
 * selected card (data-id = asset id) replaced by the page-1 reload. Any `uploadFields` → the upload dialog with the files
 * HELD until its "Tải lên {n} tệp" button. At most 3 `adapter.upload` at once picker-wide (grid + dialog share the slots).
 * v0.95.0: grid-dropped files upload in the BACKGROUND (media-picker-uploads.js, one
 * store per adapter object, at most 3 `adapter.upload` page-wide): closing / removing the picker no longer asks or
 * aborts; a later open with the same adapter + `context` shows their cards again (a file of an earlier open finishes
 * quietly: no selection, no asset-change). ≥ 2 failed cards → `div.td-media-picker__upload-failed.td-alert--danger`
 * ("Thử lại tất cả" / "Gỡ tất cả lỗi"). An `exact-reused` result marks the asset `[data-reused]` +
 * `span.td-badge.td-media-picker__reused` "Đã có trong thư viện" for this open (pinned at the start of the grid until
 * a user navigation when it is not on the page). Caps 100 files / 256 MiB per adapter. `TdMediaPicker.uploads` /
 * `TdMediaPicker.cancelUploads()`.
 * v0.110.0: `loadMore` (opt-in) APPENDS the next page instead of replacing the
 * grid — root `[data-load-more="auto|button"]`, after the grid `div.td-media-picker__more[hidden]` >
 * `div.td-media-picker__sentinel[aria-hidden]` + `p.td-media-picker__more-error[hidden]` + `td-button.td-media-picker__more-btn`
 * ("Tải thêm" / "Thử lại"); the pager slot holds `p.td-media-picker__count` ("n/total" aria-hidden + a td-sr-only
 * sentence) instead of ‹ › / td-pagination. `pageSize: 'auto'` (+ `maxPageSize`) is measured once per reset.
 *
 * @element td-media-picker
 * @property {object} options - OpenMediaPickerOptions (merged over TdMediaPicker.defaults at open())
 * @fires selection-change
 * @fires asset-change
 * @fires confirm
 * @fires cancel
 * @fires operation-error
 * @fires collection-change
 */
import { matchesBelow, mqBelow } from '../utils/breakpoints.js';
import { openDialogLayer } from './dialog-layer.js';
import { nearestScroller } from '../utils/keyboard-viewport.js';
import { TdModal } from './td-modal.js';
import { TdModalStackManager } from './td-modal-stack.js';
import { TdToast } from './td-toast.js';
import { LAYERS } from '../utils/layers.js';
import { fillIconSlots, tdIcon } from '../icons/icon-runtime.js';
import '../icons/uses/td-media-picker.js';
import { formatFileSize } from '../utils/dom-utils.js';
import { safeMediaUrl, safeLinkUrl } from '../utils/media-url.js';
import {
  DefaultsRegistry, resolveOptions, cancelledOutcome, buildOutcome, normalizeAsset, normalizePage, normalizeFacets,
  normalizeFields, normalizeError, canDo, buildListRequest, requestKey, LatestRequest, SelectionModel, InitialLoad,
  Debouncer, SessionCache, formatLabel, PageState, defaultTitle, normalizeDeleteResult, normalizeDownloadResult,
  normalizeCollections, autoPageSize, PAGE_SIZE_DEFAULT, minSizeReason, runBeforeApply, shortFileSize, relativeTime,
  cropDerivativePayload, runCropDerivative, swapAssets, resolveBadgesHook, resolveFactsHook, runCreateDerivative, withKindDefault } from '../utils/media-picker-core.js';
import { createFacetControl, FieldForm, FIELD_LABELS } from './media-picker-fields.js';
import { openUploadDialog, UPLOAD_LABELS } from './media-picker-upload.js';
import { createGridDrop } from './media-picker-drop.js';
import { pageUploadSlots, uploadStats, cancelAllUploads } from './media-picker-uploads.js';
import { openFilterSheet, FILTER_LABELS } from './media-picker-filters.js';
import { openCropDialog, ratioLabel } from './crop-dialog.js';
import { openImageEditDialog, IMAGE_EDIT_LABELS } from './image-edit-dialog.js';
import { editableKind, ratioOff } from '../utils/image-edit-geometry.js';
import { normalizeImageResizePolicy } from '../utils/image-resize.js';
import { createThumbLoader, configureThumbBudget, CLS as THUMB_CLS, ATTR as THUMB_ATTR } from '../utils/thumb-loader.js';
import '../display/td-media-grid.js';
import '../display/td-empty-state.js';
import '../display/td-pagination.js';
import '../display/td-copy.js';
import '../form/td-button.js';
import '../form/td-action-button.js';
import '../form/td-input-field.js';
import './td-alert.js';

const registry = new DefaultsRegistry();

const plainObject = (v) => !!v && typeof v === 'object' && !Array.isArray(v);

/**
 * v0.90.0: the `upload.imageResize` policy of one open, normalised (TypeError on a bad policy, thrown synchronously).
 * Same layering as every other option key: the open's `upload` object (when given) wins over the defaults' one as a
 * whole (`upload` is merged shallowly, per key of the options).
 * @param {object} defaults @param {object|null|undefined} options @returns {Readonly<object>|null}
 */
function resolveImageResize(defaults, options) {
  const pick = (o) => (plainObject(o) && o.upload !== undefined ? o.upload : undefined);
  let up = pick(options);
  if (up === undefined) up = pick(defaults);
  return plainObject(up) && up.imageResize !== undefined ? normalizeImageResizePolicy(up.imageResize) : null;
}
/** @type {Set<() => void>} notified after each configureDefaults() (module-level, no global) */
const defaultsListeners = new Set();

/**
 * @internal Run `fn` after every `TdMediaPicker.configureDefaults()` (td-media-field: fetch a pending preview once an
 * adapter exists). @param {() => void} fn @returns {() => void} unsubscribe
 */
export function onDefaultsChange(fn) {
  defaultsListeners.add(fn);
  return () => defaultsListeners.delete(fn);
}
const SEARCH_DEBOUNCE_MS = 250;
const SKELETON_CARDS = 30;
/** v0.106.0 `columns: 'fixed'`: the column counts (divisors of 24), largest first; card min width = a token, this default */
const FIXED_COLS = [8, 6, 4, 3, 2, 1];
const FIXED_CARD_MIN = 135;
const FIXED_COLS_INITIAL = 4; // no measure yet → a skeleton of 2 rows of 4
const USAGES_SHOWN = 20;
const TONES = ['info', 'success', 'warning', 'danger'];
const KIND_ICON = { image: 'image', video: 'video', file: 'file' };
let uid = 0;
/** @type {TdMediaPicker|null} the one open picker (decision 10) */
let active = null;
const warned = new Set();
const warnOnce = (key, msg) => {
  if (warned.has(key)) return;
  warned.add(key);
  console.warn(msg);
};
const isMac = () => {
  try { return /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent || ''); } catch { return false; }
};

/**
 * Discard-changes confirmation of THIS picker (decision 12): a TdModal.show() whose id we keep, so teardown closes exactly
 * that instance (never TdModal.close() / closeAll()). Body is a DOM node with textContent.
 * @param {(key: string) => string} t
 * @returns {{ id: string, promise: Promise<boolean> }}
 */
function openDiscardConfirm(t, themeRoot) {
  let resolve = (_v) => {};
  const promise = new Promise((r) => { resolve = r; });
  const body = document.createElement('p');
  body.className = 'td-media-picker__confirm-text';
  body.textContent = t('discardMessage');
  const id = TdModal.show({
    title: t('discardTitle'),
    body,
    size: 'sm',
    themeRoot,
    actions: [
      { label: t('keepEditing'), variant: 'secondary', value: false },
      { label: t('discard'), variant: 'danger', value: true },
    ],
    onClose: (v) => resolve(v === true),
  });
  return { id, promise };
}

/**
 * A `<td-button>` (decision 10: every picker button is one, except × and the grid opener).
 * @param {string} label text ('' → icon-only, then `aria` names it)
 * @param {{ variant?: string, size?: string, icon?: string, cls?: string, aria?: string }} [o]
 * @returns {HTMLElement}
 */
function makeButton(label, { variant = 'secondary', size, icon, cls, aria } = {}) {
  const b = document.createElement('td-button');
  b.setAttribute('variant', variant);
  if (size) b.setAttribute('size', size);
  if (icon) b.setAttribute('icon', icon);
  if (aria) b.setAttribute('aria-label', aria);
  if (label) b.setAttribute('label', label);
  if (cls) b.className = cls;
  return b;
}

/** A user action on a `<td-button>` host — ignored while disabled / loading (a programmatic host.click() included). */
/** @private v0.110.0 (QĐ6): an icon-only detail action (`td-action-button` preset; label = accessible name + tooltip) */
function actionButton(action, label, cls) {
  const b = document.createElement('td-action-button');
  b.setAttribute('action', action);
  b.setAttribute('size', 'sm');
  if (label) b.setAttribute('label', label);
  b.className = cls;
  return b;
}

const usable = (b) => !b.hasAttribute('disabled') && !b.hasAttribute('loading');

/**
 * v0.89.0: the grid pane's empty states — (a) a search / filter with no result, (b) a truly empty library. `empty` /
 * `emptyHint` are the pre-0.89 keys: a site override of them still wins for (b) title / (a) hint (see `_tLegacy`). This
 * frozen copy is the reference for "still the default".
 */
const EMPTY_LABELS = Object.freeze({
  empty: 'Không có media nào',
  emptyHint: 'Thử từ khoá khác',
  emptyFiltered: 'Không tìm thấy ảnh phù hợp',
  emptyFilteredHint: 'Đang lọc: {filters}',
  emptyFilterKeyword: 'Từ khoá "{q}"',
  emptyFilterMore: 'và {n} bộ lọc khác',
  clearFilters: 'Xoá bộ lọc',
  emptyLibrary: 'Chưa có ảnh nào',
  emptyLibraryHint: '', // v0.163.0: '' = title only (the upload button says it); a site text still shows
  emptyLibraryHintNoUpload: 'Ảnh tải lên sẽ hiện ở đây',
  uploadAction: 'Tải ảnh lên',
});
/** v0.89.0: the filter hint lists at most this many items (the rest → `emptyFilterMore`); a keyword is cut at 40 chars */
const EMPTY_FILTER_ITEMS = 3;
const EMPTY_KEYWORD_MAX = 40;

export class TdMediaPicker extends HTMLElement {
  /**
   * Default texts (Vietnamese); override per site (`TdMediaPicker.labels.title = 'Media library'`) or per open through
   * `options.messages` (a string or `(params) => string`; dotted keys for nested ones: `'error.network'`). Always text.
   * The upload dialog's texts (media-picker-upload.js UPLOAD_LABELS) are part of this object.
   */
  static labels = {
    // v0.161.1: the keys of `KIND_LABELS` (media-picker-core.js) hold the image wording here; video / file / mixed sessions
    // use their own default unless a site overrides the key (`messages` / `labels`: the override wins in every kind)
    ...UPLOAD_LABELS,
    ...FILTER_LABELS,
    title: 'Chọn media',
    titleImage: 'Chọn ảnh',
    titleVideo: 'Chọn video',
    titleFile: 'Chọn tài liệu',
    close: 'Đóng',
    cancel: 'Đóng',
    confirm: 'Chèn',
    confirmCount: 'Chèn ({n})',
    cropTitle: 'Cắt ảnh',
    /** v0.113.0: the title of the step with `crop.mode = 'focal'` */
    focalTitle: 'Chọn điểm trọng tâm',
    cropBack: 'Quay lại',
    cropConfirm: 'Chèn',
    cropUnavailable: 'Không mở được ảnh để cắt.',
    /** v0.119.0 (QĐ4): `crop.output: 'new-asset'` — the crop step's status while the site cuts the image / its failure */
    cropDerivativeBusy: 'Đang tạo ảnh đã cắt…',
    cropDerivativeError: 'Không tạo được ảnh đã cắt. Thử lại.',
    /** v0.161.0 (ADR 0060): "Sửa ảnh" — the image editor (image-edit-dialog.js) and the `selection.aspectRatio` hint */
    ...IMAGE_EDIT_LABELS,
    created: 'Đã tạo ảnh mới',
    editError: 'Không tạo được ảnh mới. Thử lại.',
    ratioMismatch: 'Ảnh chưa đúng tỉ lệ {ratio}',
    ratioUnknown: 'Chưa kiểm được tỉ lệ',
    cropToRatio: 'Cắt thành {ratio}',
    search: 'Tìm media',
    searchPlaceholder: 'Tìm kiếm media…',
    upload: 'Tải lên',
    results: 'Kết quả',
    grid: 'Media',
    pagination: 'Phân trang media',
    pageItem: 'media',
    pageInfo: 'Hiển thị {from}-{to} / {total} media',
    page: 'Trang {n}',
    prevPage: 'Trang trước',
    nextPage: 'Trang sau',
    resultsCount: '{n} kết quả',
    /** v0.110.0: `loadMore` — the button, the append error, the live note, the count */
    loadMore: 'Tải thêm',
    loadMoreError: 'Không tải được',
    loadedMore: 'Đã tải thêm {n}',
    loadedOf: '{n}/{total}',
    loadedOfLabel: 'Đã tải {n} trên {total} media',
    loaded: '{n} media',
    /** v0.111.0: the toast while the image CDN asks us to slow down */
    thumbGate: 'Thao tác quá nhanh, thử lại sau giây lát',
    ...EMPTY_LABELS,
    retry: 'Thử lại',
    back: 'Quay lại',
    detail: 'Chi tiết',
    detailEmpty: 'Chọn một ảnh để xem chi tiết',
    detailEmptyHint: '', // v0.163.0: '' = title only; a site text still shows
    fileName: 'Tên file',
    save: 'Lưu',
    saved: 'Đã lưu thay đổi',
    discardTitle: 'Bỏ thay đổi?',
    discardMessage: 'Các thay đổi chưa lưu hoặc file đang tải lên sẽ bị huỷ.',
    discard: 'Bỏ thay đổi',
    keepEditing: 'Tiếp tục sửa',
    limit: 'Tối đa {max} mục',
    loadingInitial: 'Đang tải lựa chọn…',
    selected: 'Đã chọn {n}',
    selectedMax: 'Đã chọn {n}/{max}',
    clearSelection: 'Bỏ chọn tất cả',
    detailMore: 'Thêm',
    /** v0.36.0 (review ISSUE-5): the footer selection chip — visible label + accessible name */
    selectedChip: '{n} đã chọn',
    selectedChipMax: '{n}/{max} đã chọn',
    clearSelectionChip: 'Bỏ chọn tất cả ({label})',
    /** v0.138.0: single mode — the selected asset is not in the grid shown (a search / filter / page left it out) */
    selectedSingle: 'Đang chọn: {name}',
    clearSelectedSingle: 'Bỏ chọn {name}',
    selectFirst: 'Hãy chọn ít nhất một mục.',
    notReady: 'Mục này chưa sẵn sàng để chọn.',
    /** v0.117.0 (QĐ3): `selection.minSize` — the card's reason (both axes / one axis) and an image without its size */
    sizeTooSmall: 'Ảnh phải có kích thước tối thiểu {w} × {h} px',
    sizeTooSmallWidth: 'Ảnh phải có chiều rộng tối thiểu {w} px',
    sizeTooSmallHeight: 'Ảnh phải có chiều cao tối thiểu {h} px',
    sizeUnknown: 'Không xác định được kích thước ảnh để kiểm tra kích thước tối thiểu',
    /** v0.117.0 (QĐ4): `beforeApply` returned false / failed without a `userMessage` */
    applyRejected: 'Không thể chèn mục đã chọn',
    /** v0.118.0 `cardMeta: 'relative'`: "{n} {unit} trước" + the unit labels (`relativeUnits.s` … `.y`) */
    relativeTime: '{n} {unit} trước',
    relativeUnits: { s: 'giây', m: 'phút', h: 'giờ', d: 'ngày', w: 'tuần', mo: 'tháng', y: 'năm' },
    applyFailed: 'Không kiểm tra được, thử lại sau',
    conflict: 'Media đã bị thay đổi ở nơi khác.',
    reload: 'Tải lại',
    video: 'Video',
    download: 'Tải về',
    downloadExpired: 'Liên kết tải đã hết hạn',
    copyLink: 'Copy link',
    delete: 'Xoá',
    deleteTitle: 'Xác nhận xoá',
    deleteMessage: 'Bạn có chắc muốn xoá "{name}"? Hành động này không thể hoàn tác.',
    deleteConfirm: 'Xoá',
    deleteCancel: 'Huỷ',
    deleted: 'Đã xoá {name}',
    blockedHeading: 'Không xoá được',
    blockedText: 'Media đang được dùng ở {n} nơi.',
    blockedMore: '… và {k} nơi khác',
    /** v0.66.0 (K8): collections (albums) */
    collections: 'Album',
    /** v0.74.0: the album count while the list is cut ('{n}+'); the grid heading next to a visible strip (video / file pickers use `kind.*`) */
    collectionsMore: '{n}+',
    itemsHeading: 'Ảnh',
    allItems: 'Tất cả',
    location: 'Vị trí',
    collectionCount: '{n} ảnh',
    collectionName: '{label}, {n} ảnh',
    collectionsTruncated: 'Gõ thêm để thu hẹp',
    collectionEntered: '{label}: {n} kết quả',
    collectionLeft: 'Tất cả: {n} kết quả',
    autoSelected: 'Đã chọn sẵn: {name}',
    /** v0.93.0: files dropped on the open picker (uploaded in place in the grid when the site has no uploadFields) */
    dropHint: 'Thả tệp để tải lên',
    dropStarted: 'Đang tải lên {n} tệp',
    dropRejected: '{n} tệp không được nhận',
    dropFolder: 'Không tải được thư mục',
    dropCancel: 'Huỷ tải {name}',
    dropRemove: 'Gỡ {name}',
    dropRetry: 'Thử lại',
    dropRetryLabel: 'Thử lại {name}',
    dropFailed: 'Tải lên {name} thất bại',
    uploadedHidden: 'Đã tải lên {name}, không hiện vì bộ lọc hoặc thứ tự hiện tại',
    uploadProgressLabel: 'Đang tải {name}',
    /** v0.95.0: background uploads (closing keeps them), failure strip, exact-reused mark */
    uploadFailedStrip: '{n} tệp tải lên lỗi',
    retryAll: 'Thử lại tất cả',
    removeAllFailed: 'Gỡ tất cả lỗi',
    retryAllStarted: 'Đang thử lại {n} tệp',
    removedFailed: 'Đã gỡ {n} tệp lỗi',
    reusedBadge: 'Đã có trong thư viện',
    uploadsResumed: '{n} tệp đang tải, {k} tệp lỗi',
    uploadFailedClosed: '{n} tệp tải lên lỗi, mở thư viện để thử lại',
    kind: { image: 'Ảnh', video: 'Video', file: 'File' },
    status: { pending: 'Đang chờ', processing: 'Đang xử lý', failed: 'Lỗi', archived: 'Đã lưu trữ' },
    meta: {
      size: 'Kích thước',
      dimensions: 'Độ phân giải',
      dimensionsValue: '{w} × {h}px',
      type: 'Loại',
      date: 'Tải lên',
      uploadedBy: 'Bởi',
      status: 'Trạng thái',
    },
    error: {
      network: 'Không kết nối được. Kiểm tra mạng rồi thử lại.',
      unauthorized: 'Phiên đăng nhập đã hết. Hãy đăng nhập lại.',
      forbidden: 'Bạn không có quyền thực hiện thao tác này.',
      'not-found': 'Không tìm thấy media.',
      conflict: 'Media đã bị thay đổi ở nơi khác.',
      'rate-limited': 'Thao tác quá nhanh. Thử lại sau giây lát.',
      validation: 'Dữ liệu chưa hợp lệ.',
      server: 'Có lỗi xảy ra. Thử lại sau.',
    },
  };

  /**
   * Texts of the descriptor / facet controls (facet "Tất cả", create row, general-errors list name, create error); the
   * same object the controls read at use time — override per site: `TdMediaPicker.fieldLabels.all = 'All'`.
   */
  static fieldLabels = FIELD_LABELS;

  /**
   * Module-level defaults (decision 6): REPLACES the whole default object on every call (one call in the site
   * bootstrap). Keys: adapter, capabilities, assetFields, uploadFields, messages, context, upload, pageSize,
   * pagination, columns (v0.106.0), thumbLoader + onThumbGate (v0.111.0), badges + detailFacts (v0.132.0). An adapter without list() / get() → TypeError (previous defaults kept). v0.90.0: an invalid
   * `upload.imageResize` policy → TypeError too (previous defaults kept); a valid one is stored normalised.
   * @param {object} defaults
   */
  static configureDefaults(defaults) {
    let next = defaults;
    if (plainObject(defaults) && plainObject(defaults.upload) && defaults.upload.imageResize !== undefined) {
      const imageResize = normalizeImageResizePolicy(defaults.upload.imageResize); // TypeError → nothing changes
      next = { ...defaults, upload: { ...defaults.upload, imageResize } };
    }
    registry.configure(next);
    for (const fn of [...defaultsListeners]) {
      try { fn(); } catch { /* a listener never breaks configure */ }
    }
  }

  /** @returns {object} a shallow copy of the configured defaults */
  static get defaults() { return registry.get(); }

  /**
   * v0.95.0: files dropped into a picker's grid upload in the background (closing / removing the picker keeps them).
   * `running` = optimising or calling `adapter.upload`, `waiting` = queued / waiting for one of the page's 3 slots,
   * `failed` = failed and kept for "Thử lại" — over every adapter of the page (the upload dialog's files are not counted:
   * they end with the picker). For a site's own `beforeunload` / badge.
   * @returns {{ running: number, waiting: number, failed: number }}
   */
  static get uploads() { return uploadStats(); }

  /**
   * v0.95.0: abort every background upload of the page (waiting ones first, then running ones), drop the failed files
   * and the open batches — no toast, no event. Call it on sign-out (the adapter may hold credentials).
   * @returns {number} files cancelled
   */
  static cancelUploads() { return cancelAllUploads(); }

  /**
   * Open a picker built from options (a temporary host on <body>, removed after the close). Resolution order: these
   * options > TdMediaPicker.defaults (shallow, per key). Throws a TypeError synchronously when no valid adapter
   * resolves. Another picker already open → resolves `{ status: 'cancelled', reason: 'programmatic' }` at once.
   * @param {object} [options] OpenMediaPickerOptions (v0.42.0: + `themeRoot` — an Element whose theme scope the picker and
   *   its dialogs follow, ADR 0020; a `<td-media-picker>` element follows its own scope)
   * @returns {Promise<import('../utils/media-picker-core.js').PickerOutcome>}
   */
  static open(options) {
    resolveOptions(registry.get(), options); // TypeError now (sync), before any DOM
    resolveImageResize(registry.get(), options); // v0.90.0: a bad upload.imageResize → TypeError (sync) too
    if (active) {
      warnOnce('busy', 'td-media-picker: a picker is already open — this open() resolves cancelled / programmatic.');
      return Promise.resolve(cancelledOutcome('programmatic'));
    }
    const host = /** @type {TdMediaPicker} */ (document.createElement('td-media-picker'));
    host._jsOwned = true;
    host.options = options || {};
    document.body.appendChild(host);
    return host.open();
  }

  constructor() {
    super();
    /** @type {object} */
    this.options = {};
    this._open = false;
    this._settled = true;
  }

  /** @returns {boolean} */
  get isOpen() { return this._open; }

  disconnectedCallback() {
    // Removed while open (decision 10, review R1-5): tear down at once — idempotent, settles exactly once.
    if (this._open) this._teardown(cancelledOutcome('programmatic'), true);
  }

  /**
   * Open this (connected) picker with `this.options` over the defaults.
   * @returns {Promise<import('../utils/media-picker-core.js').PickerOutcome>}
   */
  open() {
    const opts = resolveOptions(registry.get(), this.options); // TypeError (sync) without a valid adapter
    // v0.90.0: the normalised image-resize policy rides on the resolved upload options (→ the upload dialog's dropzone)
    opts.upload.imageResize = resolveImageResize(registry.get(), this.options);
    if (active) {
      warnOnce('busy', 'td-media-picker: a picker is already open — this open() resolves cancelled / programmatic.');
      return Promise.resolve(cancelledOutcome('programmatic'));
    }
    if (!this.isConnected) return Promise.resolve(cancelledOutcome('programmatic'));
    active = this;
    this._open = true;
    this._settled = false;
    let resolve = (_o) => {};
    const promise = new Promise((r) => { resolve = r; });
    this._resolve = resolve;
    this._setup(opts);
    return promise;
  }

  /**
   * Close now, without the discard confirmation (the app decided): resolves `cancelled` with `reason`.
   * @param {'close'|'escape'|'programmatic'} [reason='programmatic']
   */
  close(reason = 'programmatic') {
    if (!this._open) return;
    const r = ['close', 'escape', 'programmatic'].includes(reason) ? reason : 'programmatic';
    this._teardown(cancelledOutcome(/** @type {any} */ (r)), false);
  }

  // --- texts ---

  /** @private */
  _t(key, params) {
    // v0.161.1: a default that names the kind of media follows the session's kinds (see `withKindDefault`)
    const L = this._s ? withKindDefault(TdMediaPicker.labels, this._s.kinds, key) : TdMediaPicker.labels;
    return formatLabel(L, this._s ? this._s.messages : {}, key, params || {});
  }

  /** @private v0.161.1: this open's `messages` or `TdMediaPicker.labels` changed `key` from its image default */
  _isCustom(key, imageDefault) {
    const m = this._s ? this._s.messages : null;
    if (m && Object.prototype.hasOwnProperty.call(m, key) && (typeof m[key] === 'string' || typeof m[key] === 'function')) return true;
    const v = TdMediaPicker.labels[key];
    return typeof v === 'string' && v !== imageDefault;
  }

  /**
   * @private v0.89.0: a new label key that replaces an older one. Precedence: this open's `messages` (newKey, then
   * oldKey), then `TdMediaPicker.labels` (newKey when changed from its default, then oldKey when changed from its
   * default), then the default of newKey. An old template without the new `{name}` placeholders is used verbatim.
   */
  _tLegacy(newKey, oldKey, params = {}) {
    const msgs = this._s ? this._s.messages : null;
    const own = (o, k) => !!o && Object.prototype.hasOwnProperty.call(o, k);
    const given = (k) => own(msgs, k) && (typeof msgs[k] === 'string' || typeof msgs[k] === 'function');
    if (given(newKey)) return this._t(newKey, params);
    if (given(oldKey)) return this._t(oldKey, params);
    const L = TdMediaPicker.labels;
    const changed = (k) => own(L, k) && typeof L[k] === 'string' && L[k] !== EMPTY_LABELS[k];
    if (changed(newKey)) return formatLabel(L, null, newKey, params);
    if (changed(oldKey)) return formatLabel(L, null, oldKey, params);
    return formatLabel(withKindDefault(EMPTY_LABELS, this._s ? this._s.kinds : undefined, newKey), null, newKey, params);
  }

  /** @private */
  _emit(name, detail) {
    this.dispatchEvent(new CustomEvent(name, { bubbles: true, composed: true, detail }));
  }

  /** @private v0.42.0 (ADR 0020): toasts raised by the picker follow its theme scope (the bridged root) */
  _toastOptions(duration = 4000) {
    return { duration, themeRoot: this._s && this._s.root ? this._s.root : null };
  }

  /**
   * @private v0.111.0 (CHANGELOG v0.111.0 + C12): one thumbnail loader per open over the
   * results scroller (cards + collection covers), one over the viewport for the detail preview (it sits outside the
   * results scroller); both are paced by the page-wide broker of the image host (thumb-budget.js). `thumbLoader: false`
   * → none (the pre-0.111 markup: `src` + `loading=lazy`); an object → the broker config (`configureThumbBudget`).
   */
  _thumbSetup(s) {
    const cfg = s.opts.thumbLoader;
    s.thumbs = null;
    s.thumbsDetail = null;
    s.thumbGateShown = 0;
    s.thumbUser = true; // the first scan of an open is a user one (reopening retries the failed ids)
    if (cfg === false) return;
    let budget;
    if (plainObject(cfg)) {
      try { budget = configureThumbBudget(cfg) || undefined; } catch { budget = undefined; }
    }
    const onGate = (info) => this._onThumbGate(s, info);
    try {
      s.thumbs = createThumbLoader({ scrollRoot: s.els.results, onGate, budget });
      s.thumbsDetail = createThumbLoader({ onGate, budget });
    } catch {
      if (s.thumbs) s.thumbs.destroy();
      s.thumbs = null;
      s.thumbsDetail = null;
    }
  }

  /**
   * @private v0.111.0 (QĐ4): the broker closed its gate. One notice per gate for both loaders of this open; the
   * `onThumbGate(info)` hook returning `false` keeps the kit's toast off.
   * @param {object} s @param {{ until: number, remainingMs: number }} info
   */
  _onThumbGate(s, info) {
    if (!this._live(s) || !info) return;
    const until = Number(info.until) || 0;
    if (until && until <= s.thumbGateShown) return;
    s.thumbGateShown = until;
    const hook = s.opts.onThumbGate;
    if (typeof hook === 'function') {
      let r;
      try { r = hook({ until, remainingMs: info.remainingMs }); } catch { r = undefined; }
      if (r === false) return;
    }
    const ms = Math.max(4000, Number(info.remainingMs) || 0);
    try { TdToast.warning(this._t('thumbGate'), this._toastOptions(ms)); } catch { /* ignore */ }
  }

  /**
   * @private v0.111.0: (re)scan the results area (cards + covers) — an already managed image is left as it is. The
   * first page render of an open and the one after "Thử lại" are user ones (they clear the failed ids): `consume` ends
   * that window (the page render), other scans (collection strip) only share it.
   * @param {boolean} [consume]
   */
  _thumbScan(consume = false) {
    const s = this._s;
    if (!s || !s.thumbs) return;
    const userInitiated = s.thumbUser === true;
    if (consume) s.thumbUser = false;
    s.thumbs.scan(s.els.results, { userInitiated });
  }

  /**
   * @private v0.111.0: the `<img>` of a thumbnail cell. Without a loader: the pre-0.111 markup (`src` + `loading=lazy`).
   * With one: `data-td-src` only (the loader sets `src` when the budget admits it) and the cell is marked; a repaint
   * with the same picture keeps the previous element and its state (no reload, no flash).
   * @param {HTMLElement} cell @param {string} src @param {any} loader @param {Element|null} prev @param {string} alt
   * @returns {HTMLImageElement}
   */
  _thumbImg(cell, src, loader, prev, alt) {
    if (!loader) {
      const img = document.createElement('img');
      img.alt = alt;
      img.setAttribute('loading', 'lazy');
      img.setAttribute('decoding', 'async');
      img.setAttribute('referrerpolicy', 'no-referrer');
      img.src = src;
      return img;
    }
    cell.setAttribute('data-td-thumb-cell', '');
    if (prev instanceof HTMLImageElement && prev.getAttribute(THUMB_ATTR.src) === src) {
      const old = prev.closest('[data-td-thumb-cell]');
      if (old) for (const c of Object.values(THUMB_CLS)) cell.classList.toggle(c, old.classList.contains(c));
      prev.alt = alt;
      return prev;
    }
    const img = document.createElement('img');
    img.alt = alt;
    img.setAttribute('decoding', 'async');
    img.setAttribute('referrerpolicy', 'no-referrer');
    img.setAttribute(THUMB_ATTR.src, src);
    return img;
  }

  /** @private v0.111.0: the managed image under `el` (a card, a cover, the preview), if any */
  _thumbPrev(el) {
    return el ? el.querySelector(`img[${THUMB_ATTR.src}]`) : null;
  }

  /** @private still the same open session */
  _live(s) {
    return this._s === s && !this._settled;
  }

  // --- setup ---

  /** @private */
  _setup(opts) {
    const id = `td-media-picker-${++uid}`;
    const mode = opts.selection.mode;
    // v0.66.0 (K8): the site's explicit `capabilities.collections: false` wins over `initialCollection` — a legacy session
    const collOff = !!opts.capabilities && opts.capabilities.collections === false;
    const initialCollection = collOff ? null : opts.initialCollection;
    // v0.110.0 `pageSize: 'auto'`: a number until the first measure (once per reset, see `_loadPage`)
    const autoSize = opts.pageSize === 'auto';
    const pageSize = autoSize ? Math.min(PAGE_SIZE_DEFAULT, opts.maxPageSize) : opts.pageSize;
    const s = {
      id,
      opts,
      adapter: opts.adapter,
      caps: opts.capabilities,
      messages: opts.messages,
      context: opts.context,
      kinds: opts.selection.kinds,
      mode,
      model: new SelectionModel({ mode, max: opts.selection.maxItems }),
      cache: new SessionCache(),
      query: opts.initialQuery.trim(),
      filters: { ...opts.initialFilters },
      pageSize,
      autoSize,
      pages: new PageState({ mode: opts.pagination, pageSize, warn: (m) => warnOnce('pages', m) }),
      /** v0.110.0 `loadMore`: `{ trigger, maxItems }` | null (off: each page replaces the grid) */
      lm: opts.loadMore || null,
      lmBusy: 0, // the PageState token of the append in flight (0 = none)
      lmError: false, // the last append failed → "Không tải được" + "Thử lại", no auto load until a click
      lmDry: 0, // appends in a row that added no new card (≥ 3 → no more auto loads)
      lmTotal: undefined, // `total` of the last committed page (−1 per in-place delete)
      lmRaf: 0,
      lastHow: 'reload',
      cols: 0, // v0.106.0 `columns: 'fixed'`: the measured column count (0 = not measured yet)
      /** @type {Map<string, HTMLElement>} grid items by id */
      items: new Map(),
      req: { list: new LatestRequest(), facets: new LatestRequest(), detail: new LatestRequest(),
        update: new LatestRequest(), reload: new LatestRequest(), download: new LatestRequest(),
        collections: new LatestRequest() },
      /** @type {Map<string, LatestRequest>} delete slot per asset (decision 24) */
      del: new Map(),
      deleteConfirmId: null,
      debounce: new Debouncer(SEARCH_DEBOUNCE_MS),
      initial: null,
      facets: new Map(),
      detailId: null,
      detailAuto: false,
      edit: null,
      blocked: null,
      upload: null,
      /** v0.93.0: upload slots shared by the grid drop + upload dialog; v0.95.0: the PAGE-wide pool (3), never closed */
      uploadSlots: pageUploadSlots(),
      /** v0.93.0: files dropped into the grid (media-picker-drop.js), created in _build; list request counter */
      drop: null,
      listSeq: 0,
      /** v0.95.0: assets marked "Đã có trong thư viện" in this open (an exact-reused drop) */
      reusedIds: new Set(),
      /** v0.95.0: until the first page renders, list loads are of source 'open' (pinned reused cards stay) */
      opening: true,
      openNote: null, // v0.95.0: the reopen note held until the first page announces
      /** v0.36.0 (QĐ 49–50): the open filter sheet, the last descriptor list, a descriptor list that arrived meanwhile */
      filterSheet: null,
      facetList: [],
      pendingFacets: null,
      /** @type {MediaQueryList|null} < 720 → the pager sits under the grid (QĐ 51) */
      mqMd: null,
      confirm: null,
      /** @type {{ ctrl: AbortController }|null} the open crop step (v0.35 decisions 24-25) */
      crop: null,
      /** @type {{ ctrl: AbortController, sourceId: string }|null} v0.161.0: the open image editor ("Sửa ảnh") */
      editor: null,
      /** @type {Map<string, string>} v0.161.0 (R1-3): asset made by the editor in this open → its source asset id */
      derivedFrom: new Map(),
      /** v0.117.0 (QĐ3): `selection.minSize` (`{ width?, height? }`) or null */
      minSize: opts.selection.minSize || null,
      /** @type {{ ctrl: AbortController }|null} v0.117.0 (QĐ4): the `beforeApply` call running on "Chèn" (no crop step) */
      gate: null,
      /** @type {Set<string>} object URLs of blob downloads not revoked yet */
      blobUrls: new Set(),
      assetFields: normalizeFields(opts.assetFields, { warn: (m) => warnOnce(`af:${m}`, m) }),
      uploadFields: normalizeFields(opts.uploadFields, { warn: (m) => warnOnce(`uf:${m}`, m) }),
      ctrl: new AbortController(),
      announceQueued: false,
      /** v0.67.0: the FAILED first load carried `autoSelectFirst` → its "Thử lại" is still the opening load (see `_loadPage`) */
      autoRetry: false,
      /** v0.138.0: the failed load was a filter change (`reAuto`) → its "Thử lại" re-picks the provisional auto-selection too */
      reAutoRetry: false,
      /** @type {number|null} v0.138.0: the model revision right after `autoSelectFirst` selected (single mode: the pick stays
       *  provisional — re-picked on every filter change — while the revision has not moved, see `_autoLive`) */
      autoRev: null,
      pendingAnnounce: '',
      // v0.66.0 (K8): a collection-enabled session (adapter.collections, or initialCollection) — the only kind that sends
      // `collectionId` and builds the strip / breadcrumb; `collection` = the one we are in; `collCards` = the strip shown
      // (+ its provenance `key`); `collSnap` = what Back restores ({ query, cards, scrollLeft })
      collEnabled: !collOff && (!!opts.capabilitiesResolved.collections || !!initialCollection),
      collection: null,
      collCards: null,
      collSnap: null,
      /** v0.132.0: a refused `badges` / `detailFacts` hook answer was logged in this open (console.error once per hook) */
      hookErr: { badges: false, detailFacts: false },
    };
    if (initialCollection) {
      // decision 10: open inside the collection; Back returns to the top level with `initialQuery` (no strip snapshot)
      s.collection = { id: initialCollection.id, label: initialCollection.label };
      s.collSnap = { query: s.query, cards: null, scrollLeft: 0 };
      s.query = '';
    }
    // review SEC-3 r2: an asset keeps only the metadata keys of its field descriptors
    s.metaKeys = s.assetFields.map((f) => f.key);
    this._s = s;
    const root = this._build();
    s.root = root;
    const dialog = /** @type {HTMLElement} */ (root.querySelector('.td-media-picker__dialog'));
    s.handle = openDialogLayer({
      root,
      dialog,
      // v0.42.0 (ADR 0020): options.themeRoot, else the host (a <td-media-picker> inside a theme scope)
      themeFrom: typeof Element !== 'undefined' && opts.themeRoot instanceof Element ? opts.themeRoot : this,
      viewport: { root, scroller: nearestScroller(root) }, // v0.36.2: above the keyboard
      layer: LAYERS.modal,
      scrollLock: true,
      // v0.138.1: gutter colour lease = the full-viewport surface itself (none before: the strip showed the page canvas)
      scrim: dialog,
      backdrop: root.querySelector('.td-modal__backdrop'),
      onEscape: () => { this._onEscape(); return true; },
      onOpened: () => {
        if (!this._live(s)) return;
        root.setAttribute('data-state', 'open');
        this._initialFocus();
      },
    });
    // v0.163.0 (CI): title-only empty states built while the root was still detached (the detail pane at _build) got
    // td-empty-state's default paragraph when they connected — drop it now that the root is in the document
    for (const p of root.querySelectorAll('td-empty-state:not([message]) .td-empty-state__message')) p.remove();
    this._thumbSetup(s);
    // v0.106.0 `columns: 'fixed'`: observe the results area (the grid and the skeleton are its children, both fill its
    // content width); the observer ends with the picker (s.ctrl aborts in _teardown)
    if (opts.columns === 'fixed' && typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(() => this._measureCols());
      ro.observe(s.els.results);
      s.ctrl.signal.addEventListener('abort', () => ro.disconnect(), { once: true });
    }
    // v0.110.0 `loadMore` trigger 'auto': ONE IntersectionObserver per open on the sentinel (root = the results scroller,
    // half a viewport ahead); "Tải thêm" stays for the keyboard / no IO. Ends with the picker.
    if (s.lm) {
      if (s.lm.trigger === 'auto' && typeof IntersectionObserver === 'function') {
        const io = new IntersectionObserver((entries) => {
          if (entries.some((en) => en.isIntersecting)) this._loadMore(false);
        }, { root: s.els.results, rootMargin: '0px 0px 50% 0px' });
        io.observe(s.els.sentinel);
        s.ctrl.signal.addEventListener('abort', () => io.disconnect(), { once: true });
      }
      s.ctrl.signal.addEventListener('abort', () => { if (s.lmRaf) cancelAnimationFrame(s.lmRaf); s.lmRaf = 0; }, { once: true });
    }
    // initialIds transaction (decision 15)
    if (opts.selection.initialIds.length) {
      s.initial = new InitialLoad({
        ids: opts.selection.initialIds,
        model: s.model,
        get: (assetId, signal) => Promise.resolve(s.adapter.get(assetId, { context: s.context, signal }))
          .then((raw) => normalizeAsset(raw, { safeUrl: safeMediaUrl, metadataKeys: s.metaKeys })),
        onApply: (assets) => {
          if (this._s !== s) return;
          for (const a of assets) s.cache.putAsset(a);
          this._syncGrid();
          this._renderSelection();
          // v0.160.1: the first page may have auto-previewed a tile before the initial asset arrived; it is not the selection
          this._dropAutoPreviewOffGrid();
        },
        onSettle: () => { if (this._s === s) this._renderSelection(); },
        warn: (...a) => console.warn(...a),
        // v0.117.0 (QĐ3): an initial id below `selection.minSize` is skipped (only passed with a minimum: same path as before)
        ...(s.minSize ? { accept: (a) => !this._sizeReason(a) } : {}),
      });
      s.initial.start();
    }
    this._renderSelection();
    this._loadFacets();
    // v0.67.0 `autoSelectFirst`: only the FIRST list request of the session carries it (a query typed before it returns
    // supersedes it: a stale request never renders, so it never selects); an explicit `initialIds` always wins.
    // `opts.autoSelectFirst` is already resolved (v0.72.0: an explicit value, else single = on / multiple = off)
    const autoFirst = opts.autoSelectFirst === true && !opts.selection.initialIds.length;
    if (s.collection) {
      const c = { ...s.collection };
      this._loadPage('reload', { autoFirst, source: 'open', announce: (n) => this._t('collectionEntered', { label: c.label, n }) });
      queueMicrotask(() => { if (this._live(s)) this._emit('collection-change', { collection: c, reason: 'initial' }); });
    } else {
      this._loadPage('reload', { autoFirst, source: 'open' });
      if (s.collEnabled) this._loadCollections();
    }
  }

  /** @private build the root (static skeleton markup + DOM-API content) */
  _build() {
    const s = this._s;
    const t = (k, p) => this._t(k, p);
    const root = document.createElement('div');
    root.className = 'td-modal td-modal--viewport td-media-picker';
    root.setAttribute('data-state', 'opening');
    root.setAttribute('data-view', 'grid');
    root.setAttribute('data-mode', s.mode);
    root.setAttribute('data-detail-empty', ''); // review ISSUE-4: nothing viewed yet
    if (s.opts.columns === 'fixed') root.setAttribute('data-columns', 'fixed'); // v0.106.0
    if (s.lm) root.setAttribute('data-load-more', s.lm.trigger); // v0.110.0
    // v0.118.0: `cardMeta` 'relative' / a function → one meta line; `nameLines` 2 | 3 → the name clamp
    if (s.opts.cardMeta !== 'absolute') root.setAttribute('data-card-meta', 'single');
    if (s.opts.nameLines > 1) root.setAttribute('data-name-lines', String(s.opts.nameLines));
    // Static markup only (no interpolation); every dynamic value is set through the DOM below.
    root.innerHTML = '<div class="td-modal__backdrop" aria-hidden="true"></div>'
      + '<div class="td-modal__dialog td-glass-surface td-glass-surface--strong td-glass-surface--lg td-media-picker__dialog"'
      + ' role="dialog" aria-modal="true" tabindex="-1">'
      + '<div class="td-modal__header">'
      + '<button type="button" class="td-media-picker__back"><span class="td-modal__close-icon" data-td-icon="back" aria-hidden="true"></span></button>'
      + '<h2 class="td-modal__title"></h2>'
      + '<button type="button" class="td-modal__close"><span class="td-modal__close-icon" data-td-icon="close" aria-hidden="true"></span></button></div>'
      + '<div class="td-modal__body td-media-picker__body">'
      + '<div class="td-media-picker__toolbar"></div>'
      + '<div class="td-media-picker__content">'
      + '<section class="td-media-picker__results" aria-busy="false">'
      + '<h3 class="td-sr-only td-media-picker__results-heading" tabindex="-1"></h3>'
      + '<td-media-grid class="td-media-picker__grid" select-mode="tick"></td-media-grid>'
      + '<div class="td-media-picker__skeleton" aria-hidden="true" hidden></div>'
      + '<td-empty-state class="td-media-picker__empty" icon="image" size="md" heading-level="3" hidden></td-empty-state>'
      + '<div class="td-media-picker__error" role="alert" hidden><p class="td-media-picker__error-text"></p></div>'
      + '</section>'
      + '<aside class="td-media-picker__detail" data-state="empty"></aside>'
      + '</div></div>'
      + '<div class="td-modal__footer td-media-picker__footer">'
      + '<div class="td-media-picker__selbar"></div>'
      + '<div class="td-media-picker__actions"></div></div>'
      + '<span class="td-sr-only td-media-picker__live" role="status"></span>'
      + '</div>';
    const q = (sel) => /** @type {HTMLElement} */ (root.querySelector(sel));
    const dialog = q('.td-media-picker__dialog');
    const title = q('.td-modal__title');
    title.id = `${s.id}-title`;
    title.textContent = defaultTitle(s.kinds, {
      title: t('title'), titleImage: t('titleImage'), titleVideo: t('titleVideo'), titleFile: t('titleFile'),
    }, s.opts.title);
    dialog.setAttribute('aria-labelledby', title.id);
    const x = q('.td-modal__close');
    x.setAttribute('aria-label', t('close'));
    x.addEventListener('click', () => this._requestFinish('cancel', 'close'));
    // review ISSUE-3 (CHANGELOG v0.118.0): < 720 the detail pane's "Quay lại" is a 44 px arrow in the dialog header (CSS shows it
    // only while the pane is open); the pane has no back row of its own any more
    const back = /** @type {HTMLButtonElement} */ (root.querySelector('.td-media-picker__back'));
    back.setAttribute('aria-label', t('back'));
    back.addEventListener('click', () => {
      this._abortGate(); // v0.117.0 (QĐ4): Back stays available during a `beforeApply` call and aborts it
      this._closeDetail();
    });
    root.querySelector('.td-modal__backdrop').addEventListener('mousedown', (e) => e.preventDefault());
    fillIconSlots(root);

    s.els = {
      dialog,
      body: q('.td-media-picker__body'),
      toolbar: q('.td-media-picker__toolbar'),
      results: q('.td-media-picker__results'),
      heading: q('.td-media-picker__results-heading'),
      grid: /** @type {any} */ (q('.td-media-picker__grid')),
      skeleton: q('.td-media-picker__skeleton'),
      empty: q('.td-media-picker__empty'),
      error: q('.td-media-picker__error'),
      errorText: q('.td-media-picker__error-text'),
      detail: q('.td-media-picker__detail'),
      selbar: q('.td-media-picker__selbar'),
      actions: q('.td-media-picker__actions'),
      live: q('.td-media-picker__live'),
    };
    const e = s.els;
    e.heading.id = `${s.id}-rh`;
    e.heading.textContent = t('results');
    e.results.setAttribute('aria-labelledby', e.heading.id);
    e.detail.setAttribute('aria-label', t('detail'));
    e.grid.setAttribute('label', t('grid'));
    this._syncSkeleton();
    if (s.collEnabled) this._buildCollections();
    const retry = makeButton(t('retry'), { size: 'sm', cls: 'td-media-picker__retry' });
    retry.addEventListener('click', () => {
      if (!usable(retry)) return;
      s.thumbUser = true; // v0.111.0 (QĐ3): the next page render retries the failed thumbnails
      this._loadPage(s.lastHow, { autoFirst: s.autoRetry === true, reAuto: s.reAutoRetry === true, ...(s.opening ? { source: 'open' } : {}) });
    });
    e.error.appendChild(retry);
    e.retry = retry;
    if (s.lm) this._buildLoadMore();
    // footer (decision 17)
    // v0.36.0 (review ISSUE-5): ONE chip "n đã chọn ×" = the count AND "Bỏ chọn tất cả" (label + name follow
    // every selection change in _renderSelection)
    const clear = makeButton(t('selectedChip', { n: 0 }), { variant: 'ghost', size: 'sm', icon: 'close', cls: 'td-media-picker__clear' });
    clear.setAttribute('icon-position', 'right');
    clear.addEventListener('click', () => {
      if (!usable(clear)) return;
      this._userChange(() => s.model.clear());
      this._focus(this._searchInput() || e.heading);
    });
    const loadingNote = document.createElement('span');
    loadingNote.className = 'td-media-picker__initial-loading';
    loadingNote.textContent = t('loadingInitial');
    loadingNote.hidden = true;
    // v0.138.0: single mode too — "Đang chọn: {tên} ×", shown only while the selected asset is not in the grid (_renderSelection)
    clear.hidden = true;
    e.selbar.append(clear);
    e.selbar.appendChild(loadingNote);
    Object.assign(e, { clear, loadingNote });
    const cancel = makeButton(t('cancel'), { cls: 'td-media-picker__cancel' });
    cancel.addEventListener('click', () => { if (usable(cancel)) this._requestFinish('cancel', 'close'); });
    const confirm = makeButton(t('confirm'), { variant: 'primary', cls: 'td-media-picker__confirm' });
    confirm.addEventListener('click', () => this._requestFinish('confirm', 'confirm'));
    e.actions.append(cancel, confirm);
    Object.assign(e, { cancel, confirm });
    this._buildToolbar();
    this._bindGrid();
    this._bindDrop();
    this._renderDetail();
    return root;
  }

  /**
   * @private v0.160.1: the "Đang chọn" strip of a SINGLE picker — a pinned entry ABOVE the grid (first in the results section, so first in
   * focus order) for the selected asset that has no card in the grid shown (an `initialIds` item another filter / owner / page left out,
   * or a pick a search dropped). Not a grid item: the result list itself stays the adapter's page. Hidden otherwise; DOM APIs only.
   */
  _buildCurrent() {
    const s = this._s;
    const e = s.els;
    const box = document.createElement('div');
    box.className = 'td-media-picker__current';
    box.setAttribute('role', 'group');
    box.setAttribute('data-selected', '');
    box.hidden = true;
    const thumb = document.createElement('span');
    thumb.className = 'td-media-picker__current-thumb';
    thumb.setAttribute('aria-hidden', 'true');
    const text = document.createElement('span');
    text.className = 'td-media-picker__current-text';
    text.id = `${s.id}-cur`;
    box.setAttribute('aria-labelledby', text.id);
    const clear = makeButton('', { variant: 'ghost', size: 'sm', icon: 'close', cls: 'td-media-picker__current-clear' });
    clear.addEventListener('click', () => {
      if (!usable(clear)) return;
      this._userChange(() => s.model.clear());
      this._focus(this._searchInput() || e.heading);
    });
    box.append(thumb, text, clear);
    e.results.insertBefore(box, e.heading.nextSibling);
    Object.assign(e, { current: box, currentThumb: thumb, currentText: text, currentClear: clear });
    s.currentKey = '';
  }

  /** @private v0.160.1: show / hide the strip for `asset` (null = hide); the thumbnail is rebuilt only when the picture changes */
  _renderCurrent(asset) {
    const s = this._s;
    const e = s.els;
    if (!asset && !e.current) return;
    if (!e.current) this._buildCurrent(); // built on first use: a session that never needs it keeps the exact earlier DOM
    if (!asset) {
      if (!e.current.hidden) {
        e.current.hidden = true;
        e.currentThumb.replaceChildren();
        e.current.removeAttribute('data-id');
        s.currentKey = '';
      }
      return;
    }
    const full = String(asset.name || asset.id);
    const chars = Array.from(full);
    const name = chars.length > EMPTY_KEYWORD_MAX ? `${chars.slice(0, EMPTY_KEYWORD_MAX).join('')}…` : full;
    const text = this._t('selectedSingle', { name });
    if (e.currentText.textContent !== text) e.currentText.textContent = text;
    e.currentText.title = full;
    const label = this._t('clearSelectedSingle', { name });
    if (e.currentClear.getAttribute('aria-label') !== label) e.currentClear.setAttribute('aria-label', label);
    e.current.setAttribute('data-id', asset.id);
    const src = asset.kind !== 'file' ? (asset.urls.thumbnail || asset.urls.preview) : '';
    const key = `${asset.id}|${asset.kind}|${src}`;
    if (s.currentKey !== key) {
      s.currentKey = key;
      e.currentThumb.replaceChildren();
      const icon = () => {
        const ic = document.createElement('span');
        ic.className = 'td-media-picker__thumb-icon';
        const svg = tdIcon(KIND_ICON[asset.kind] || 'file', { size: 'l' });
        if (svg) ic.appendChild(svg);
        e.currentThumb.replaceChildren(ic);
      };
      if (src) {
        const img = document.createElement('img');
        img.alt = '';
        img.decoding = 'async';
        img.addEventListener('error', () => { if (s.currentKey === key) icon(); }, { once: true });
        img.src = src;
        e.currentThumb.appendChild(img);
      } else {
        icon();
      }
    }
    e.current.hidden = false;
  }

  /** @private v0.160.1: single mode — the one selected asset when it has no card in the grid shown, else null */
  _offGridSelected() {
    const s = this._s;
    if (s.mode !== 'single' || s.model.size !== 1) return null;
    const a = s.model.assets[0];
    return a && !this._inGrid(a.id) ? a : null;
  }

  /**
   * @private v0.66.0 (K8, decisions 4-5): breadcrumb + collection strip, before the grid inside the results section
   * (DOM APIs only; built in collection-enabled sessions only, so other sessions keep the v0.65 DOM).
   */
  _buildCollections() {
    const s = this._s;
    const e = s.els;
    const t = (k, p) => this._t(k, p);
    const crumbs = document.createElement('nav');
    crumbs.className = 'td-media-picker__crumbs';
    crumbs.setAttribute('aria-label', t('location'));
    crumbs.hidden = true;
    const all = makeButton(t('allItems'), { variant: 'ghost', size: 'sm', cls: 'td-media-picker__crumb-all' });
    all.addEventListener('click', () => { if (usable(all)) this._leaveCollection(); });
    const sep = document.createElement('span');
    sep.className = 'td-media-picker__crumb-sep';
    sep.setAttribute('aria-hidden', 'true');
    sep.textContent = '/';
    const current = document.createElement('span');
    current.className = 'td-media-picker__crumb-current';
    current.setAttribute('aria-current', 'page');
    const back = makeButton(t('back'), { size: 'sm', icon: 'back', cls: 'td-media-picker__coll-back' });
    back.addEventListener('click', () => { if (usable(back)) this._leaveCollection(); });
    crumbs.append(all, sep, current, back);
    const box = document.createElement('div');
    box.className = 'td-media-picker__colls';
    box.hidden = true;
    const heading = document.createElement('h4');
    heading.className = 'td-media-picker__colls-heading';
    heading.id = `${s.id}-ch`;
    heading.append(document.createTextNode(t('collections')), document.createTextNode(' ')); // the space keeps the name "Album 4"
    const collsCount = document.createElement('span');
    collsCount.className = 'td-media-picker__section-count';
    collsCount.hidden = true;
    heading.appendChild(collsCount);
    const list = document.createElement('div');
    list.className = 'td-media-picker__collections';
    list.setAttribute('role', 'list');
    list.setAttribute('aria-labelledby', heading.id);
    const hint = document.createElement('p');
    hint.className = 'td-media-picker__colls-hint';
    hint.textContent = t('collectionsTruncated');
    hint.hidden = true;
    box.append(heading, list, hint);
    // v0.74.0: the grid's own heading, shown only while the strip is (see _syncSectionHeads)
    const itemsHead = document.createElement('h4');
    itemsHead.className = 'td-media-picker__items-heading';
    itemsHead.id = `${s.id}-ih`;
    itemsHead.hidden = true;
    itemsHead.append(document.createTextNode(''), document.createTextNode(' '));
    const itemsCount = document.createElement('span');
    itemsCount.className = 'td-media-picker__section-count';
    itemsCount.hidden = true;
    itemsHead.appendChild(itemsCount);
    e.results.insertBefore(crumbs, e.grid);
    e.results.insertBefore(box, e.grid);
    e.results.insertBefore(itemsHead, e.grid);
    Object.assign(e, { crumbs, crumbAll: all, crumbCurrent: current, collBack: back, colls: box, collList: list, collHint: hint,
      collsCount, itemsHead, itemsCount });
    this._renderCrumbs();
  }

  /** @private v0.66.0 (K8): the breadcrumb follows `s.collection` (shown only inside one) */
  _renderCrumbs() {
    const s = this._s;
    const e = s.els;
    if (!e.crumbs) return;
    e.crumbs.hidden = !s.collection;
    e.crumbCurrent.textContent = s.collection ? s.collection.label : '';
  }

  /**
   * @private v0.66.0 (K8, decision 1/4): the strip may show — the adapter has `collections` (capability), we are at the
   * top level, and something is typed (or `collections.showWithoutQuery`)
   */
  _collEligible() {
    const s = this._s;
    return !!s.collEnabled && !!s.opts.capabilitiesResolved.collections && !s.collection
      && (!!s.query || s.opts.collections.showWithoutQuery === true);
  }

  /** @private provenance key of a strip: the `{ query, filters }` of the request that produced it (decision 6) */
  _collKey(query = this._s.query) {
    return requestKey({ query, filters: this._s.filters });
  }

  /** @private hide the strip (its cards are dropped) */
  _hideCollections() {
    const s = this._s;
    const e = s.els;
    s.collCards = null;
    if (!e.colls) return;
    e.colls.hidden = true;
    e.collHint.hidden = true;
    if (s.thumbs) s.thumbs.release(e.collList); // v0.111.0 (C12): covers released before they leave
    e.collList.replaceChildren();
    this._syncSectionHeads();
  }

  /**
   * @private v0.74.0: the number next to "Ảnh" — the total of the current query + filters when the adapter gave one, the
   * items shown when a single page is all there is, else null (unknown: no number). null too while loading / on an error.
   * @returns {number|null}
   */
  _itemsCount() {
    const s = this._s;
    const e = s.els;
    if (!e.skeleton.hidden || !e.error.hidden) return null;
    const ps = s.pages;
    if (Number.isInteger(ps.total)) return ps.total;
    if (ps.page === 1 && !ps.hasNext) return s.items.size;
    return null;
  }

  /**
   * @private v0.74.0 (idempotent): "Ảnh" shows ⇔ the strip does; refresh its text + count and the album count. Cheap — safe to
   * call from every place that shows / hides the strip or changes the grid state.
   */
  _syncSectionHeads() {
    const s = this._s;
    const e = s.els;
    if (!e.itemsHead) return;
    const shown = !e.colls.hidden;
    e.itemsHead.hidden = !shown;
    if (!shown) return;
    const cards = s.collCards;
    if (cards) {
      const n = cards.items.length;
      e.collsCount.textContent = cards.truncated ? this._t('collectionsMore', { n }) : String(n);
      e.collsCount.hidden = false;
    } else {
      e.collsCount.hidden = true;
      e.collsCount.textContent = '';
    }
    const k = s.kinds;
    const only = Array.isArray(k) && k.length === 1 ? k[0] : '';
    // v0.161.1: an `itemsHeading` override wins in every kind; else video / file → `kind.*`, mixed / unrestricted → "Media"
    const text = (only === 'video' || only === 'file') && !this._isCustom('itemsHeading', 'Ảnh') ? this._t(`kind.${only}`) : this._t('itemsHeading');
    if (e.itemsHead.firstChild.nodeValue !== text) e.itemsHead.firstChild.nodeValue = text;
    const n = this._itemsCount();
    e.itemsCount.hidden = n === null;
    e.itemsCount.textContent = n === null ? '' : String(n);
  }

  /**
   * @private v0.66.0 (K8, decisions 4, 7): (re)load the strip, latest-wins in `s.req.collections`. Not eligible → abort +
   * hide. A new eligible request hides the old cards at once; a result is dropped unless `{ query, filters, top level }`
   * still match the call. Error → hidden + `operation-error` (`collections`); the grid is never blocked.
   */
  _loadCollections() {
    const s = this._s;
    if (!this._live(s) || !s.els.colls) return;
    s.req.collections.abort();
    this._hideCollections();
    if (!this._collEligible()) return;
    const query = s.query;
    const key = this._collKey(query);
    const filters = buildListRequest({ filters: s.filters, pageSize: 0 }).filters;
    s.req.collections.run((signal) => s.adapter.collections({ query, filters,
      ...(s.context !== undefined ? { context: s.context } : {}), signal })).then((r) => {
      if (r.stale || !this._live(s)) return;
      if (!this._collEligible() || s.query !== query || this._collKey() !== key) return;
      let res;
      try {
        if ('error' in r) throw r.error;
        res = normalizeCollections(r.value, { safeUrl: safeMediaUrl });
      } catch (err) {
        const n = normalizeError(err, null, { operation: 'collections' });
        if (n) this._emit('operation-error', { operation: 'collections', code: n.code, retryable: n.retryable });
        return;
      }
      this._renderCollections({ items: res.items, truncated: res.truncated, key });
    });
  }

  /** @private one strip (text only; `description` → the button title; unsafe / missing cover → an icon) */
  _renderCollections(cards) {
    const s = this._s;
    const e = s.els;
    const t = (k, p) => this._t(k, p);
    if (s.thumbs) s.thumbs.release(e.collList); // v0.111.0 (C12): covers released before the strip is rebuilt
    e.collList.replaceChildren();
    if (!cards.items.length) {
      this._hideCollections();
      return;
    }
    s.collCards = cards;
    for (const c of cards.items) {
      const li = document.createElement('div');
      li.setAttribute('role', 'listitem');
      li.className = 'td-media-picker__coll-item';
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'td-media-picker__coll';
      b.setAttribute('data-id', c.id);
      b.setAttribute('aria-label', c.count !== undefined ? t('collectionName', { label: c.label, n: c.count }) : c.label);
      if (c.description) b.title = c.description;
      const cover = document.createElement('span');
      cover.className = 'td-media-picker__coll-cover';
      cover.setAttribute('aria-hidden', 'true');
      if (c.coverUrl && s.thumbs) {
        // v0.111.0: the cover's own ::before / ::after are taken (stack layer, press tint) → an inner cell
        const cell = document.createElement('span');
        cell.className = 'td-media-picker__coll-thumb';
        cell.appendChild(this._thumbImg(cell, c.coverUrl, s.thumbs, null, ''));
        cover.appendChild(cell);
      } else if (c.coverUrl) {
        cover.appendChild(this._thumbImg(cover, c.coverUrl, null, null, ''));
      } else {
        const ic = document.createElement('span');
        ic.className = 'td-media-picker__coll-icon';
        const svg = tdIcon('layers', { size: 'l' });
        if (svg) ic.appendChild(svg);
        cover.appendChild(ic);
      }
      const name = document.createElement('span');
      name.className = 'td-media-picker__coll-name';
      name.setAttribute('aria-hidden', 'true');
      name.textContent = c.label;
      b.append(cover, name);
      if (c.count !== undefined) {
        const n = document.createElement('span');
        n.className = 'td-media-picker__coll-count';
        n.setAttribute('aria-hidden', 'true');
        n.textContent = t('collectionCount', { n: c.count });
        b.appendChild(n);
      }
      const card = { id: c.id, label: c.label };
      b.addEventListener('click', () => { if (b.isConnected) this._enterCollection(card); }); // a card hidden by a newer request is stale
      li.appendChild(b);
      e.collList.appendChild(li);
    }
    e.collHint.hidden = !cards.truncated;
    e.colls.hidden = false;
    this._syncSectionHeads();
    this._thumbScan(); // v0.111.0: covers through the loader once the strip shows
  }

  /**
   * @private v0.66.0 (K8, decision 5): enter a collection from the strip. Snapshot = the canonical query (the trimmed
   * LIVE search value, even when the debounce has not committed it), the strip + its provenance, its scrollLeft; then
   * the search is cleared directly (never through _applyQuery), facets + page 1 reload inside the collection. No discard
   * confirmation (decision 9).
   * @param {{ id: string, label: string }} card
   */
  _enterCollection(card) {
    const s = this._s;
    if (!this._live(s) || s.collection) return;
    const f = s.els.search;
    const query = f ? String(f.getValue?.() ?? '').trim() : s.query;
    s.collSnap = { query, cards: s.collCards, scrollLeft: s.els.collList.scrollLeft };
    s.debounce.cancel();
    s.req.collections.abort();
    if (f) f.setValue('');
    s.query = '';
    s.collection = { id: card.id, label: card.label };
    this._hideCollections();
    this._renderCrumbs();
    this._loadFacets();
    this._loadPage('reload', { reset: true, reAuto: true, announce: (n) => this._t('collectionEntered', { label: card.label, n }) });
    this._focus(s.els.heading);
    this._emit('collection-change', { collection: { ...s.collection }, reason: 'enter' });
  }

  /**
   * @private v0.66.0 (K8, decision 6): back to the top level (Back, "Tất cả", Escape). The canonical query goes back into
   * the search and is committed; facets + page 1 reload; the saved strip (+ scrollLeft) comes back only when its
   * provenance `{ query, filters }` equals the current one, else `collections()` runs when eligible.
   */
  _leaveCollection() {
    const s = this._s;
    if (!this._live(s) || !s.collection) return;
    const snap = s.collSnap || { query: '', cards: null, scrollLeft: 0 };
    s.collSnap = null;
    s.debounce.cancel();
    const f = s.els.search;
    if (f) f.setValue(snap.query);
    s.query = snap.query;
    s.collection = null;
    this._renderCrumbs();
    this._loadFacets();
    this._loadPage('reload', { reset: true, reAuto: true, announce: (n) => this._t('collectionLeft', { n }) });
    if (snap.cards && snap.cards.key === this._collKey() && this._collEligible()) {
      s.req.collections.abort();
      this._renderCollections(snap.cards);
      s.els.collList.scrollLeft = snap.scrollLeft;
    } else {
      this._loadCollections();
    }
    this._focus(s.els.heading);
    this._emit('collection-change', { collection: null, reason: 'back' });
  }

  /** @private upload button, search, facets container, pager (decisions 7-10, 13) */
  _buildToolbar() {
    const s = this._s;
    const e = s.els;
    const t = (k, p) => this._t(k, p);
    s.sources = {
      file: canDo('upload', s.adapter, s.caps, null),
      url: canDo('uploadFromUrl', s.adapter, s.caps, null),
    };
    if (s.sources.file || s.sources.url) {
      const up = makeButton(t('upload'), { variant: 'primary', icon: 'upload', aria: t('upload'), cls: 'td-media-picker__upload-btn' });
      up.addEventListener('click', () => { if (usable(up)) this._openUpload(); });
      e.toolbar.appendChild(up);
      e.uploadBtn = up;
    }
    if (s.opts.capabilitiesResolved.search) {
      const f = /** @type {any} */ (document.createElement('td-input-field'));
      f.className = 'td-media-picker__search';
      f.id = `${s.id}-q`;
      f.setAttribute('type', 'search');
      f.setAttribute('size', 'md');
      f.setAttribute('placeholder', t('searchPlaceholder'));
      f.setAttribute('aria-label', t('search'));
      f.setAttribute('autocomplete', 'off');
      f.setAttribute('enterkeyhint', 'search');
      if (s.query) f.setAttribute('value', s.query);
      f.addEventListener('input', () => {
        const v = String(f.getValue?.() ?? f.value ?? '');
        s.debounce.schedule(() => this._applyQuery(v));
      });
      f.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter' && !ev.isComposing) {
          ev.preventDefault(); // never confirms the picker (decision 29)
          s.debounce.cancel();
          this._applyQuery(String(f.getValue?.() ?? f.value ?? ''));
        }
      });
      e.toolbar.appendChild(f);
      e.search = f;
    }
    // v0.36.0 (QĐ 49): < 1024 the facets leave the toolbar for one "Bộ lọc" button (+ count badge) opening the sheet
    const filterWrap = document.createElement('span');
    filterWrap.className = 'td-media-picker__filter';
    filterWrap.hidden = true;
    const filterBtn = makeButton(t('filters'), { icon: 'filter', cls: 'td-media-picker__filter-btn' });
    filterBtn.setAttribute('aria-haspopup', 'dialog');
    filterBtn.addEventListener('click', () => { if (usable(filterBtn)) this._openFilters(); });
    const filterCount = document.createElement('span');
    filterCount.className = 'td-badge td-badge--accent td-media-picker__filter-count';
    filterCount.setAttribute('aria-hidden', 'true');
    filterCount.hidden = true;
    filterWrap.append(filterBtn, filterCount);
    e.toolbar.appendChild(filterWrap);
    Object.assign(e, { filterWrap, filterBtn, filterCount });
    const filters = document.createElement('div');
    filters.className = 'td-media-picker__filters';
    const facets = document.createElement('div');
    facets.className = 'td-media-picker__facets';
    facets.hidden = true;
    // ≥ 720px (ADR 0014; v0.33: 768) the facet group is a horizontal scroller inside the one-row toolbar (impl review #3): a facet that takes
    // focus (Tab, or a programmatic focus — Firefox does not scroll an overflow box for that) is brought into view
    facets.addEventListener('focusin', (ev) => {
      const facet = /** @type {HTMLElement|null} */ (ev.target instanceof Element ? ev.target.closest('.td-media-picker__facet') : null);
      if (!facet || facets.scrollWidth <= facets.clientWidth + 1) return;
      const f = facets.getBoundingClientRect();
      const r = facet.getBoundingClientRect();
      if (r.left < f.left) facets.scrollLeft -= f.left - r.left;
      else if (r.right > f.right) facets.scrollLeft += Math.min(r.right - f.right, r.left - f.left);
    });
    const pager = document.createElement('div');
    pager.className = 'td-media-picker__pager';
    pager.hidden = true;
    filters.append(facets, pager);
    e.toolbar.appendChild(filters);
    e.facets = facets;
    e.pager = pager;
    // cursor UI (built once; shown / hidden by _renderPager)
    const prev = makeButton('', { size: 'sm', icon: 'prev', aria: t('prevPage'), cls: 'td-media-picker__prev' });
    const next = makeButton('', { size: 'sm', icon: 'next', aria: t('nextPage'), cls: 'td-media-picker__next' });
    const info = document.createElement('p');
    info.className = 'td-media-picker__page-info';
    prev.addEventListener('click', () => { if (usable(prev)) this._loadPage('prev', { nav: true, button: prev }); });
    next.addEventListener('click', () => { if (usable(next)) this._loadPage('next', { nav: true, button: next }); });
    const cursorBox = document.createElement('div');
    cursorBox.className = 'td-media-picker__cursor';
    cursorBox.append(info, prev, next);
    // pages UI: the real td-pagination, synced silently through the current-page ATTRIBUTE (never setPage())
    const pg = document.createElement('td-pagination');
    pg.setAttribute('aria-label', t('pagination'));
    pg.setAttribute('item-label', t('pageItem'));
    pg.setAttribute('items-per-page', String(s.pageSize));
    pg.setAttribute('quiet', '');
    pg.addEventListener('page-change', (ev) => {
      const n = Number(ev.detail && ev.detail.page);
      if (Number.isInteger(n) && n >= 1 && n !== s.pages.page) this._loadPage(n, { nav: true });
    });
    pager.append(cursorBox, pg);
    Object.assign(e, { prev, next, pageInfo: info, cursorBox, pagination: pg, filters });
    if (s.lm) {
      // v0.110.0 (QĐ3): `loadMore` shows "n/total" (visible, aria-hidden) + the long sentence for screen readers instead of ‹ ›
      const count = document.createElement('p');
      count.className = 'td-media-picker__count';
      const shown = document.createElement('span');
      shown.setAttribute('aria-hidden', 'true');
      const spoken = document.createElement('span');
      spoken.className = 'td-sr-only';
      count.append(shown, spoken);
      cursorBox.hidden = true;
      pg.hidden = true;
      pager.appendChild(count);
      Object.assign(e, { count, countShown: shown, countSpoken: spoken });
    }
    // v0.36.0 (QĐ 51): < 720 the pager moves under the grid (end of the results scroller); back into the toolbar ≥ 720
    if (typeof matchMedia === 'function') {
      s.mqMd = matchMedia(mqBelow('md'));
      const place = () => this._placePager();
      s.mqMd.addEventListener('change', place);
      s.ctrl.signal.addEventListener('abort', () => s.mqMd && s.mqMd.removeEventListener('change', place), { once: true });
    }
    this._placePager();
  }

  /** @private QĐ 51: the pager node lives in the toolbar (≥ 720) or right after the grid in the results (< 720) */
  _placePager() {
    const s = this._s;
    if (!s || !s.els) return;
    const e = s.els;
    const narrow = s.mqMd ? s.mqMd.matches : false;
    if (narrow) {
      if (e.pager.parentNode !== e.results) e.results.appendChild(e.pager);
    } else if (e.pager.parentNode !== e.filters) {
      e.filters.appendChild(e.pager);
    }
    e.pager.classList.toggle('td-media-picker__pager--below', narrow);
  }

  // --- filter sheet (v0.36.0 QĐ 49–50) ---

  /** @private number of COMMITTED filters (never the sheet draft) → badge + accessible name */
  _syncFilterCount() {
    const s = this._s;
    const e = s.els;
    if (!e.filterBtn) return;
    const n = Object.keys(s.filters).length;
    e.filterCount.textContent = String(n);
    e.filterCount.hidden = n === 0;
    e.filterBtn.setAttribute('aria-label', n ? this._t('filtersActive', { n }) : this._t('filters'));
  }

  /** @private open the sheet on a draft copy of the committed filters */
  _openFilters() {
    const s = this._s;
    if (!this._live(s) || s.filterSheet) return;
    s.filterSheet = openFilterSheet({
      t: (k, p) => this._t(k, p),
      themeFrom: s.root,
      descriptors: s.facetList,
      committed: s.filters,
      idPrefix: `${s.id}-fs`,
      onApply: (draft) => { if (this._live(s)) this._applyFilters(draft); },
      onClosing: (applied) => {
        if (!this._live(s)) return;
        s.filterSheet = null;
        // ISSUE-1: "Áp dụng" reconciles the queued descriptors itself (without requests) in _applyFilters; only a
        // dismissal (draft discarded) applies them here
        if (!applied && s.pendingFacets) {
          const list = s.pendingFacets;
          s.pendingFacets = null;
          this._renderFacets(list);
        }
      },
    });
  }

  /**
   * @private "Áp dụng" (ISSUE-1): descriptors that arrived while the sheet was open are reconciled FIRST, silently (no
   * request); the draft keeps only keys that still have a facet; then ONE atomic commit (filters + toolbar controls +
   * badge) and exactly one facet reload + one list reload — none when nothing changed.
   */
  _applyFilters(draft) {
    const s = this._s;
    let reconciled = false;
    if (s.pendingFacets) {
      const list = s.pendingFacets;
      s.pendingFacets = null;
      reconciled = this._renderFacets(list, { silent: true });
    }
    // review ISSUE-6: every surviving draft value goes through the CURRENT control (a queued descriptor may have changed
    // the facet's type) and is read back normalised — `next` only holds what the controls accept. Programmatic set():
    // no change event → no extra request.
    const next = {};
    for (const [k, c] of s.facets) {
      const raw = draft[k];
      c.set(c.type === 'multiple' && raw !== undefined && !Array.isArray(raw) ? [raw] : raw);
      const v = c.get();
      if (v !== undefined && !(Array.isArray(v) && !v.length)) next[k] = v;
    }
    const same = JSON.stringify(Object.entries(next).sort()) === JSON.stringify(Object.entries(s.filters).sort());
    if (same && !reconciled) return;
    s.filters = next;
    this._syncFilterCount();
    s.debounce.cancel();
    if (s.els.search) s.query = String(s.els.search.getValue?.() ?? '').trim();
    if (reconciled) s.cache.invalidateLists();
    this._loadFacets({ fresh: reconciled });
    this._loadPage('reload', { reset: true, reAuto: true });
    if (s.collEnabled) this._loadCollections(); // v0.66.0 (K8, decision 7): the strip follows the filters
  }

  /** @private the inner <input> of the search field */
  _searchInput() {
    const f = this._s && this._s.els.search;
    return f ? /** @type {HTMLElement|null} */ (f.querySelector('input')) : null;
  }

  // --- upload dialog (decisions 20-22, lane D implements the dialog) ---

  /** @private @param {{ files?: File[] }} [o] v0.93.0: files dropped on the picker, held in the dialog until submitted */
  _openUpload(o = {}) {
    const s = this._s;
    if (!this._live(s) || s.upload) return;
    try {
      s.upload = openUploadDialog({
        t: (k, p) => this._t(k, p),
        themeFrom: s.root,
        adapter: s.adapter,
        context: s.context,
        // v0.66.0 (K8, decision 3): the collection in view (null = top level), collection-enabled sessions only
        ...(s.collEnabled ? { collectionId: s.collection ? s.collection.id : null } : {}),
        sources: { ...s.sources },
        upload: s.opts.upload,
        uploadFields: s.uploadFields,
        metaKeys: s.metaKeys,
        idPrefix: `${s.id}-up`,
        uploadSlots: s.uploadSlots, // v0.93.0 (internal)
        ...(o.files && o.files.length ? { files: o.files } : {}),
        onUploaded: (asset, dedup, operation) => { if (this._live(s)) this._onUploaded(asset, dedup, operation); },
        onError: (d) => {
          if (!this._live(s) || !d) return;
          this._emit('operation-error', { operation: d.operation, code: d.code, retryable: d.retryable });
        },
        announce: (text) => { if (this._live(s)) this._announce(text); },
        onClosed: () => {
          if (!this._live(s)) return;
          s.upload = null;
          this._focusButton(s.els.uploadBtn);
        },
      });
    } catch {
      s.upload = null;
      warnOnce('upload-dialog', 'td-media-picker: the upload dialog could not open.');
    }
  }

  /**
   * @private One validated upload result (file or URL, v0.32 #20): caches dropped, page 1 reloaded, the asset selected
   * per mode (single: the last one wins), detail opened, `asset-change`.
   */
  _onUploaded(asset, dedup, operation) {
    const s = this._s;
    if (!asset || !dedup) return;
    s.cache.putAsset(asset);
    s.cache.invalidateLists();
    // the open upload dialog announces uploaded / reused in its own live region (this one is inert under it)
    if (!s.upload) this._announce(this._t(dedup.outcome === 'exact-reused' ? 'reused' : 'uploaded', { name: asset.name || asset.id }));
    const existing = s.items.get(asset.id);
    if (existing) this._paintItem(existing, asset);
    if (s.detailId === asset.id && !this._editBusy()) this._renderDetail(); // a re-upload refreshes the open detail
    let view = false;
    if (s.gate) {
      // v0.117.0 (QĐ4): the selection is locked while `beforeApply` runs — the upload is only cached / shown
    } else if (!this._selectable(asset)) {
      this._announce(this._lockText(asset)); // v0.117.0 (QĐ3): an undersized upload stays, ineligible, with its reason
    } else if (s.mode === 'single') {
      this._userChange(() => s.model.replace(asset));
      view = true;
    } else if (s.model.has(asset.id)) {
      s.model.update(asset);
      view = true;
    } else if (s.model.remaining > 0) {
      this._userChange(() => s.model.add(asset));
      view = true;
    } else {
      this._announce(this._t('limit', { max: s.model.max }));
    }
    s.model.update(asset);
    this._dropIneligible(asset); // v0.117.0 (QĐ3): a re-upload of a selected asset may now be below minSize
    this._renderSelection();
    // open its detail — never over a dirty form of another asset (that one is kept; the user saves or discards it)
    if (view && !this._editBusy()) this._showDetail(asset.id, { gated: false });
    this._emit('asset-change', { operation: operation === 'upload-url' ? 'upload-url' : 'upload', asset, deduplication: dedup });
    this._loadFacets();
    this._loadPage('reload', { reset: true, keepGrid: true, source: 'upload' });
  }

  /**
   * @private v0.95.0 (owner Q12): a file dropped in an EARLIER open finished while this one shows it — cached,
   * announced, page 1 reloaded; never selected, no `asset-change`, no detail (the file was not dropped in this open).
   */
  _onUploadedQuiet(asset, dedup) {
    const s = this._s;
    if (!asset || !dedup) return;
    s.cache.putAsset(asset);
    s.cache.invalidateLists();
    if (!s.upload) this._announce(this._t(dedup.outcome === 'exact-reused' ? 'reused' : 'uploaded', { name: asset.name || asset.id }));
    const existing = s.items.get(asset.id);
    if (existing) this._paintItem(existing, asset);
    this._loadFacets();
    this._loadPage('reload', { reset: true, keepGrid: true, source: 'upload' });
  }

  // --- list / facets / pages (decisions 9, 13) ---

  /** @private */
  _listState() {
    const s = this._s;
    const st = { query: s.query, filters: s.filters, pageSize: s.pageSize, context: s.context, kinds: s.kinds };
    // v0.66.0 (K8, decision 3): only a collection-enabled session has the key (null = top level)
    if (s.collEnabled) st.collectionId = s.collection ? s.collection.id : null;
    return st;
  }

  /** @private */
  _applyQuery(value) {
    const s = this._s;
    if (!s || this._settled) return;
    const q = String(value ?? '').trim();
    if (q === s.query) return;
    s.query = q;
    this._loadFacets();
    this._loadPage('reload', { reset: true, reAuto: true });
    if (s.collEnabled) this._loadCollections(); // v0.66.0 (K8, decision 4)
  }

  /**
   * @private Load a page. `how`: 'reload' (the current page; with `reset` page 1), 'next' / 'prev', or a page number
   * (pages mode). Cursor navigation is single-flight (PageState refuses while pending); a reset / pages-mode click is
   * latest-wins (the list slot aborts the previous request). Never served from a cache (decision 9).
   * @param {'reload'|'next'|'prev'|number} how
   * @param {{ reset?: boolean, keepGrid?: boolean, nav?: boolean, button?: HTMLElement, stepBack?: boolean,
   *   autoFirst?: boolean }} [o] `autoFirst` (v0.67.0): the session's first load only (and the "Thử lại" of that load when it
   *   failed), see `_autoSelectFirst`
   */
  _loadPage(how, o = {}) {
    const s = this._s;
    if (!this._live(s)) return;
    s.autoRetry = false; // v0.67.0: any other load ends the "retry of the opening load" window (Retry passes `autoFirst` itself)
    s.reAutoRetry = false; // v0.138.0: same for the filter change (Retry passes `reAuto` itself)
    if (s.lm) {
      // v0.110.0 `loadMore`: every list load here is page 1 (appends go through _loadMore); one after appends is a reset.
      // A reset always wins: it supersedes the append in flight (same list slot + PageState token), clears the append state.
      if (how !== 'reload') return;
      if (s.pages.page !== 1) o = { ...o, reset: true };
      this._lmClear();
    }
    // v0.110.0 `pageSize: 'auto'`: measured ONCE per reset (and on the opening load), never on a resize in between
    if (s.autoSize && (o.reset || s.opening)) {
      if (!o.keepGrid) this._showLoading(); // the skeleton is the measure while the grid is hidden
      s.pageSize = this._autoPageSize();
      s.pages.reset({ pageSize: s.pageSize });
    } else if (o.reset) {
      s.pages.reset();
    }
    const r = s.pages.begin(how);
    if (!r) {
      this._renderPager();
      return;
    }
    s.lastHow = how;
    this._runPage(r, o);
  }

  /** @private run a begun PageState request */
  _runPage(r, o = {}) {
    const s = this._s;
    const state = this._listState();
    const seq = ++s.listSeq; // v0.93.0: requests started after a dropped file finished replace its card
    if (!o.keepGrid) this._showLoading();
    s.els.results.setAttribute('aria-busy', 'true');
    this._renderPager(o.button || null);
    s.req.list.run((signal) => s.adapter.list(buildListRequest(state, { cursor: r.cursor, page: r.page, signal }))).then((res) => {
      if (!this._live(s)) return;
      if (res.stale) {
        s.pages.rollback(r.token);
        return;
      }
      s.els.results.setAttribute('aria-busy', 'false');
      if ('error' in res) {
        s.pages.rollback(r.token);
        this._renderPager();
        s.autoRetry = o.autoFirst === true; // v0.67.0: the opening load failed → "Thử lại" is still the opening load
        s.reAutoRetry = o.reAuto === true; // v0.138.0
        this._listError(res.error);
        return;
      }
      let page;
      try {
        page = normalizePage(res.value, { safeUrl: safeMediaUrl, kinds: s.kinds, limit: s.pageSize, metadataKeys: s.metaKeys,
          pagination: s.opts.pagination, warn: (m) => warnOnce(`page:${m}`, m) });
      } catch (err) {
        s.pages.rollback(r.token);
        this._renderPager();
        s.autoRetry = o.autoFirst === true;
        s.reAutoRetry = o.reAuto === true;
        this._listError(err);
        return;
      }
      if (!s.pages.commit(r.token, page)) return; // superseded
      if (page.hidden) warnOnce('kinds', 'td-media-picker: the adapter returned items of other kinds — hidden (filter by `kinds`).');
      for (const a of page.items) s.cache.putAsset(a);
      if (o.stepBack && !page.items.length) {
        const back = s.pages.stepBackIfEmpty();
        if (back) {
          this._runPage(back, { keepGrid: true, source: o.source });
          return;
        }
      }
      this._renderPage(page, !o.nav && !o.keepGrid, o.announce, o.autoFirst === true, seq, o.source, o.reAuto === true);
      s.opening = false;
      if (s.openNote) this._announce(s.openNote); // a first render without its own announcement
      s.openNote = null;
      if (s.lm) {
        s.lmTotal = page.total;
        s.els.results.scrollTop = 0; // a new result set starts at the top
      }
      this._renderPager();
      if (s.lm) this._lmRecheck();
      if (o.nav) {
        s.els.results.scrollTop = 0;
        this._focus(s.els.heading);
        this._announce(this._t('page', { n: s.pages.page }));
      }
    });
  }

  /** @private */
  _listError(err) {
    const s = this._s;
    const n = normalizeError(err, null, { operation: 'list' });
    if (!n) return;
    this._emit('operation-error', { operation: 'list', code: n.code, retryable: n.retryable });
    s.els.errorText.textContent = n.userMessage || this._t(`error.${n.code}`);
    s.els.retry.hidden = !n.retryable;
    s.els.skeleton.hidden = true;
    s.els.empty.hidden = true;
    s.els.grid.hidden = true;
    s.els.error.hidden = false;
    if (s.els.itemsHead) this._syncSectionHeads();
    if (s.lm) this._renderPager(); // the count + "Tải thêm" leave with the grid
  }

  /** @private v0.106.0: the skeleton card count before a measure — 30 ('auto', as before) or 2 rows of the current column count ('fixed') */
  _skeletonCount() {
    const s = this._s;
    return s.opts.columns === 'fixed' ? (s.cols || FIXED_COLS_INITIAL) * 2 : SKELETON_CARDS;
  }

  /**
   * @private v0.111.0 (owner): the shown skeleton fills the frame — columns × (visible rows + 1), the `pageSize: 'auto'`
   * formula — capped at the cards the page will bring (`pageSize`, or `maxPageSize` while 'auto' is not measured yet).
   * One layout read per load; not laid out (0) → the count stays as it is.
   */
  _fitSkeleton() {
    const s = this._s;
    const e = s.els;
    if (e.skeleton.hidden) return;
    if (!e.skeleton.firstElementChild) this._syncSkeleton();
    const card = /** @type {HTMLElement|null} */ (e.skeleton.firstElementChild);
    if (!card) return;
    const cs = getComputedStyle(e.skeleton);
    const cols = String(cs.gridTemplateColumns || '').trim().split(/\s+/).filter((x) => x && x !== 'none').length;
    const rowH = card.offsetHeight + (parseFloat(cs.rowGap) || 0);
    const rs = getComputedStyle(e.results);
    const height = e.results.clientHeight - (parseFloat(rs.paddingTop) || 0) - (parseFloat(rs.paddingBottom) || 0);
    if (!(cols > 0 && rowH > 0 && height > 0)) return;
    const cap = s.autoSize ? s.opts.maxPageSize : s.pageSize;
    this._syncSkeleton(autoPageSize({ cols, height, rowH, maxPageSize: cap }));
  }

  /** @private add / remove skeleton cards until there are exactly `want` (default `_skeletonCount()`) */
  _syncSkeleton(want = this._skeletonCount()) {
    const sk = this._s.els.skeleton;
    while (sk.childElementCount > want) sk.lastElementChild.remove();
    while (sk.childElementCount < want) {
      const card = document.createElement('div');
      card.className = 'td-media-picker__skeleton-card';
      const thumb = document.createElement('div');
      thumb.className = 'td-skeleton td-skeleton--rect td-media-picker__skeleton-thumb';
      const info = document.createElement('div');
      info.className = 'td-media-picker__skeleton-info';
      const l1 = document.createElement('div');
      l1.className = 'td-skeleton td-skeleton--text';
      const l2 = document.createElement('div');
      l2.className = 'td-skeleton td-skeleton--text td-media-picker__skeleton-short';
      info.append(l1, l2);
      card.append(thumb, info);
      sk.appendChild(card);
    }
  }

  /**
   * @private v0.106.0 `columns: 'fixed'`: the largest N in 8/6/4/3/2/1 whose card is still >= `--td-media-picker-fixed-card-min`
   * (default 135px) in the results area (content width = without padding / scrollbar). Written as `data-cols` +
   * `--td-media-picker-cols` on the `.td-media-picker` root (CSSOM, CSP-safe). Width 0 (not laid out) → nothing written.
   */
  _measureCols() {
    const s = this._s;
    const e = s && s.els;
    if (!e || !s.root || !this._live(s)) return;
    const cs = getComputedStyle(e.results);
    const w = e.results.clientWidth - (parseFloat(cs.paddingInlineStart) || 0) - (parseFloat(cs.paddingInlineEnd) || 0);
    if (!(w > 0)) return;
    let gap = parseFloat(getComputedStyle(e.grid).columnGap);
    if (!Number.isFinite(gap)) gap = parseFloat(cs.columnGap);
    if (!Number.isFinite(gap)) gap = 0;
    const raw = getComputedStyle(s.root).getPropertyValue('--td-media-picker-fixed-card-min').trim();
    let min = parseFloat(raw);
    if (!(min > 0)) min = FIXED_CARD_MIN;
    else if (/r?em$/.test(raw)) min *= parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    let n = 1;
    for (const c of FIXED_COLS) {
      if ((w - (c - 1) * gap) / c >= min) { n = c; break; }
    }
    if (n === s.cols) return;
    s.cols = n;
    s.root.setAttribute('data-cols', String(n));
    s.root.style.setProperty('--td-media-picker-cols', String(n));
    this._syncSkeleton();
    this._fitSkeleton();
  }

  /** @private skeleton cards while a page loads */
  _showLoading() {
    const s = this._s;
    const e = s.els;
    e.error.hidden = true;
    e.empty.hidden = true;
    // v0.93.0: dropped-file cards in the grid → the grid stays (no skeleton), like keepGrid
    const keep = !!s.drop && s.drop.placeholders().length > 0;
    e.grid.hidden = !keep;
    e.skeleton.hidden = keep;
    if (e.itemsHead) this._syncSectionHeads();
    this._fitSkeleton();
  }

  /** @private */
  _showResults() {
    const e = this._s.els;
    e.skeleton.hidden = true;
    e.error.hidden = true;
    e.empty.hidden = true;
    e.grid.hidden = false;
  }

  /**
   * @private replace the grid content with a page (silent clear before, silent re-select after)
   * @param {object} page @param {boolean} announce
   * @param {(n: number) => string} [announceText] v0.66.0 (K8): the results count merged into one message
   * @param {boolean} [autoFirst] v0.67.0: select the first selectable asset first (`autoSelectFirst`, first load only)
   * @param {boolean} [reAuto] v0.138.0: a filter change — re-pick a still-provisional auto-selection (`_autoSelectFirst`)
   */
  _renderPage(page, announce, announceText, autoFirst = false, seq = this._s.listSeq, source = undefined, reAuto = false) {
    const s = this._s;
    const grid = s.els.grid;
    if (typeof grid.clear === 'function') grid.clear();
    for (const el of s.items.values()) {
      if (s.thumbs) s.thumbs.release(el); // v0.111.0 (C12): cancel the old page's loads before its cards leave
      el.remove();
    }
    s.items.clear();
    for (const a of page.items) {
      const el = this._itemEl(a);
      s.items.set(a.id, el);
      grid.appendChild(el);
    }
    // v0.93.0: dropped-file cards back at the start; done ones leave when replaced (see media-picker-drop.js)
    // v0.95.0: `source` 'upload' / 'open' keeps a pinned reused card off the page (a user navigation drops it)
    if (s.drop) s.drop.afterRender(page.items.map((a) => a.id), seq, source);
    if (!page.items.length) {
      this._renderEmpty();
      s.els.skeleton.hidden = true;
      s.els.error.hidden = true;
      grid.hidden = !(s.drop && s.drop.placeholders().length); // the empty state shows under the dropped cards
      s.els.empty.hidden = false;
    } else {
      this._showResults();
    }
    // before _syncGrid (drawn selected) and _autoPreview; v0.138.0: a filter change re-picks a provisional auto-selection
    const auto = autoFirst ? this._autoSelectFirst(page) : reAuto ? this._autoSelectFirst(page, true) : null;
    this._syncGrid();
    if (announce) {
      const n = page.total ?? page.items.length;
      let text = announceText ? announceText(n) : this._t('resultsCount', { n });
      if (auto) text = `${text}. ${this._t('autoSelected', { name: auto.name || auto.id })}`; // one message: the last wins
      if (s.openNote) text = `${text}. ${s.openNote}`; // v0.95.0: held reopen note (see the drop announce option)
      s.openNote = null;
      this._announce(text);
    }
    if (s.els.itemsHead) this._syncSectionHeads();
    this._thumbScan(true); // v0.111.0: the new page's thumbnails (the first one of an open / after "Thử lại": user scan)
    this._autoPreview(page);
  }

  /**
   * @private v0.89.0: fill the grid pane's empty state — (a) a search / filter is in force: "Không tìm thấy ảnh phù
   * hợp", the active filters as the hint, "Xoá bộ lọc"; (b) else "Chưa có ảnh nào" + "Tải ảnh lên" (the toolbar's
   * upload handler) when the picker can upload, another hint and no action when it cannot. Text only (attributes /
   * td-empty-state's textContent); `actions` reassignment replaces the previous listeners.
   */
  _renderEmpty() {
    const s = this._s;
    const es = /** @type {any} */ (s.els.empty);
    const filtered = !!s.query || Object.keys(s.filters).length > 0;
    es.setAttribute('data-variant', filtered ? 'filtered' : 'library');
    if (filtered) {
      es.setAttribute('icon', 'search');
      es.setAttribute('title', this._t('emptyFiltered'));
      this._setEmptyMessage(es, this._tLegacy('emptyFilteredHint', 'emptyHint', { filters: this._describeFilters() }));
      es.actions = [{ label: this._t('clearFilters'), variant: 'secondary', onClick: () => this._clearAllFilters() }];
      return;
    }
    const up = s.els.uploadBtn;
    es.setAttribute('icon', 'image');
    es.setAttribute('title', this._tLegacy('emptyLibrary', 'empty'));
    this._setEmptyMessage(es, this._t(up ? 'emptyLibraryHint' : 'emptyLibraryHintNoUpload'));
    es.actions = up
      ? [{ label: this._t('uploadAction'), variant: 'primary', onClick: () => { if (this._live(s) && usable(up)) this._openUpload(); } }]
      : [];
  }

  /**
   * @private v0.163.0: the message of a td-empty-state this picker owns; '' = title only. td-empty-state treats a
   * missing / empty `message` as "use my default text", so the picker drops the message node itself (no
   * aria-describedby points at it: the element has none). Call it AFTER every other attribute is set and the element
   * is connected (a later re-render would bring the default paragraph back).
   * @param {any} es
   * @param {string} text
   */
  _setEmptyMessage(es, text) {
    if (text) es.setAttribute('message', text);
    else es.removeAttribute('message');
    if (!text) { const p = es.querySelector('.td-empty-state__message'); if (p) p.remove(); }
  }

  /**
   * @private v0.89.0: the filters in force, as one line of text — `Từ khoá "<q>"` (cut at 40 chars + "…"), then each
   * filter from the CURRENT facet descriptors: a toggle → its facet label; single / multiple → `<facet>: <option>[, …]`;
   * no descriptor / no matching option → the facet label, else the key. ` · ` between items, at most 3 (+ "và N bộ lọc
   * khác"). Raw values never appear.
   * @returns {string}
   */
  _describeFilters() {
    const s = this._s;
    const parts = [];
    if (s.query) {
      const chars = Array.from(s.query);
      const q = chars.length > EMPTY_KEYWORD_MAX ? `${chars.slice(0, EMPTY_KEYWORD_MAX).join('')}…` : s.query;
      parts.push(this._t('emptyFilterKeyword', { q }));
    }
    const desc = new Map((s.facetList || []).map((f) => [f.key, f]));
    for (const [key, value] of Object.entries(s.filters)) {
      const f = desc.get(key);
      const label = f && f.label ? f.label : key;
      if (!f || f.type === 'toggle') {
        parts.push(label);
        continue;
      }
      const names = [];
      for (const v of Array.isArray(value) ? value : [value]) {
        const o = (f.options || []).find((op) => op.value === v);
        if (o && o.label) names.push(o.label);
      }
      parts.push(names.length ? `${label}: ${names.join(', ')}` : label);
    }
    if (parts.length <= EMPTY_FILTER_ITEMS) return parts.join(' · ');
    return `${parts.slice(0, EMPTY_FILTER_ITEMS).join(' · ')} ${this._t('emptyFilterMore', { n: parts.length - EMPTY_FILTER_ITEMS })}`;
  }

  /**
   * @private v0.89.0 "Xoá bộ lọc" — ONE atomic reset: the pending search debounce cancelled, the search field and
   * `s.query` emptied, every facet control back to its default (programmatic set: no change event, no extra request),
   * `s.filters = {}`, the badge synced, then exactly one facet + one list (page 1) reload (+ the collection strip), focus
   * on the search field. Never goes through `_applyFilters` (its "unchanged" early return precedes the query copy).
   */
  _clearAllFilters() {
    const s = this._s;
    if (!this._live(s)) return;
    const f = s.els.search;
    if (f) f.setValue('');
    s.debounce.cancel();
    s.query = '';
    for (const c of s.facets.values()) c.set(undefined);
    s.filters = {};
    this._syncFilterCount();
    this._loadFacets();
    this._loadPage('reload', { reset: true, reAuto: true });
    if (s.collEnabled) this._loadCollections();
    this._focus(this._searchInput() || s.els.heading);
  }

  /**
   * @private v0.67.0 `autoSelectFirst` (ON by default for a single picker since v0.68.0, OFF by default for a `multiple` one since
   * v0.72.0 — resolveOptions folds that default in; an explicit `true` / `false` always wins): the FIRST list of
   * the session selects its first selectable asset — the exception to the QĐ 69 rule below, "the selection is never touched". Programmatic, like the initialIds result: no
   * revision bump and no `selection-change` (user changes only; `confirm` still carries the selection). The footer
   * ("Chèn", the multiple chip) is re-rendered HERE because `_syncGrid` does not. Not when something is already selected.
   * @returns {object|null} the selected asset
   */
  _autoSelectFirst(page, again = false) {
    const s = this._s;
    if (again ? !this._autoLive() : s.model.size) return null;
    const asset = page.items.find((a) => this._selectable(a));
    if (again) {
      // v0.138.0 (dsuite 04/12): single mode, a filter change while the pick is still provisional — the selection follows the
      // new results (their first selectable asset, else nothing: "Chèn" off) so it never survives out of sight. Programmatic.
      s.model.replaceProgrammatic(asset ? [asset] : []);
      this._renderSelection();
      return asset || null;
    }
    if (!asset) return null;
    s.model.applyInitial([asset], s.model.revision);
    if (s.model.has(asset.id)) s.autoRev = s.model.revision;
    this._renderSelection();
    return s.model.has(asset.id) ? asset : null;
  }

  /** @private v0.138.0: single mode and the `autoSelectFirst` pick still provisional (no selection change since it) */
  _autoLive() {
    const s = this._s;
    return s.mode === 'single' && s.autoRev !== null && s.model.revision === s.autoRev;
  }

  /** @private v0.138.0: the asset has a card in the grid shown (a page card, or a done dropped card) */
  _inGrid(id) {
    const s = this._s;
    return s.items.has(id) || (!!s.drop && s.drop.doneIds().includes(id));
  }

  /**
   * @private v0.160.1: a single picker whose selection is NOT in the grid shows no automatic preview (a tile there would read as the
   * current one): an auto preview already on screen is dropped. A tile the user opened (`detailAuto` false) and a dirty form stay.
   * @returns {boolean} the selection is off-grid
   */
  _dropAutoPreviewOffGrid() {
    const s = this._s;
    if (!this._offGridSelected()) return false;
    if (s.detailAuto && s.detailId && !this._editBusy()) {
      s.req.detail.abort();
      s.detailId = null;
      s.detailAuto = false;
      s.blocked = null;
      this._markViewing();
      this._renderDetail();
    }
    return true;
  }

  /**
   * @private v0.36.0 (ADR 0013 note; review ISSUE-2): ≥ 720 the detail panel always PREVIEWS something after
   * every list load — the asset already viewed when it is still in the results, else the first SELECTED asset that is in
   * the results, else the first result; an empty result clears the panel (empty state). The selection is never touched
   * ("Chèn" stays disabled until the user selects) — except `autoSelectFirst` (v0.67.0; on by default for a single picker only,
   * v0.68.0 / v0.72.0), see `_autoSelectFirst`.
   * < 720 the grid comes first (no auto-open); a dirty form is never replaced.
   */
  _autoPreview(page) {
    const s = this._s;
    if (this._editBusy()) return;
    // v0.160.1: a single picker whose selection is NOT in the grid shows no auto preview — a grid tile there would read as the current one
    // (also when the viewport got narrow after a desktop auto preview: that one is dropped too)
    const off = this._dropAutoPreviewOffGrid();
    if (this._isNarrow()) return;
    if (!page.items.length) {
      if (s.detailId) {
        s.req.detail.abort();
        s.detailId = null;
        s.blocked = null;
        this._markViewing();
        this._renderDetail();
      }
      return;
    }
    if (off) return;
    if (s.detailId && s.items.has(s.detailId)) return;
    const selected = s.model.ids.find((id) => s.items.has(id));
    this._showDetail(selected || page.items[0].id, { gated: false, auto: true });
  }

  /** @private pager (decision 13): hidden on one page; cursor ‹ › + text, or a silent td-pagination */
  _renderPager(busyButton = null) {
    const s = this._s;
    const e = s.els;
    const ps = s.pages;
    if (s.lm) {
      this._renderCount();
      this._lmSync();
      return;
    }
    const visible = !!ps.visible;
    e.pager.hidden = !visible;
    if (!visible) return;
    const pagesUi = ps.ui === 'pages';
    e.cursorBox.hidden = pagesUi;
    e.pagination.hidden = !pagesUi;
    if (pagesUi) {
      const pg = e.pagination;
      const set = (k, v) => { if (pg.getAttribute(k) !== String(v)) pg.setAttribute(k, String(v)); };
      set('total-items', ps.total ?? 0);
      set('items-per-page', ps.pageSize);
      set('current-page', ps.page);
      return;
    }
    // single-flight (cursor): while a page request runs, the clicked button shows `loading`, the other is disabled
    const pending = !!ps.pending;
    if (busyButton && pending) busyButton.setAttribute('loading', '');
    if (!pending) {
      e.prev.removeAttribute('loading');
      e.next.removeAttribute('loading');
    }
    const busy = (b) => b.hasAttribute('loading');
    e.prev.toggleAttribute('disabled', pending ? !busy(e.prev) : !ps.hasPrev);
    e.next.toggleAttribute('disabled', pending ? !busy(e.next) : !ps.hasNext);
    e.pageInfo.textContent = ps.total !== undefined && ps.from !== undefined
      ? this._t('pageInfo', { from: ps.from, to: ps.to, total: ps.total })
      : this._t('page', { n: ps.page });
  }

  // --- v0.110.0 load more (CHANGELOG v0.110.0) ---

  /**
   * @private the end of the grid: an `aria-hidden` sentinel (IntersectionObserver target), the short append error and ONE
   * `<td-button>` ghost sm — "Tải thêm", or "Thử lại" after a failed append. Built only in a `loadMore` open.
   */
  _buildLoadMore() {
    const s = this._s;
    const e = s.els;
    const more = document.createElement('div');
    more.className = 'td-media-picker__more';
    more.hidden = true;
    const sentinel = document.createElement('div');
    sentinel.className = 'td-media-picker__sentinel';
    sentinel.setAttribute('aria-hidden', 'true');
    const err = document.createElement('p');
    err.className = 'td-media-picker__more-error';
    err.hidden = true;
    const btn = makeButton(this._t('loadMore'), { variant: 'ghost', size: 'sm', cls: 'td-media-picker__more-btn' });
    btn.addEventListener('click', () => { if (usable(btn)) this._loadMore(true); });
    more.append(sentinel, err, btn);
    e.grid.after(more);
    Object.assign(e, { more, sentinel, moreError: err, moreBtn: btn });
  }

  /** @private a reset: forget the append state (the append in flight is superseded by the reset's own request) */
  _lmClear() {
    const s = this._s;
    s.lmBusy = 0;
    s.lmError = false;
    s.lmDry = 0;
    if (s.lmRaf) cancelAnimationFrame(s.lmRaf);
    s.lmRaf = 0;
  }

  /** @private may the sentinel load by itself: trigger 'auto', under `maxItems`, no append error, not 3 dry appends in a row */
  _lmAutoOk() {
    const s = this._s;
    return s.lm.trigger === 'auto' && !s.lmError && s.lmDry < 3 && s.items.size < s.lm.maxItems;
  }

  /** @private the count in the pager slot (QĐ3): "n/total" (or "n media" without total); hidden while the grid is */
  _renderCount() {
    const s = this._s;
    const e = s.els;
    const n = s.items.size;
    e.pager.hidden = !n || e.grid.hidden || !e.error.hidden;
    if (e.pager.hidden) return;
    const total = s.lmTotal;
    const shown = total !== undefined ? this._t('loadedOf', { n, total }) : this._t('loaded', { n });
    const spoken = total !== undefined ? this._t('loadedOfLabel', { n, total }) : shown;
    if (e.countShown.textContent !== shown) e.countShown.textContent = shown;
    if (e.countSpoken.textContent !== spoken) e.countSpoken.textContent = spoken;
  }

  /** @private sentinel + "Tải thêm" / "Thử lại": shown under a shown grid while there is more (or after a failed append) */
  _lmSync() {
    const s = this._s;
    const e = s.els;
    if (!e.more) return;
    const gridShown = !e.grid.hidden && s.items.size > 0 && e.error.hidden;
    e.more.hidden = !(gridShown && (s.lmError || s.pages.hasNext));
    e.moreError.hidden = !s.lmError;
    const text = s.lmError ? this._t('loadMoreError') : '';
    if (e.moreError.textContent !== text) e.moreError.textContent = text;
    const label = s.lmError ? this._t('retry') : this._t('loadMore');
    if (e.moreBtn.getAttribute('label') !== label) e.moreBtn.setAttribute('label', label);
    e.moreBtn.toggleAttribute('loading', !!s.lmBusy);
  }

  /** @private the sentinel lies inside the observer's zone (the results box + half its height below) */
  _lmInZone() {
    const e = this._s.els;
    if (e.more.hidden) return false;
    const rr = e.results.getBoundingClientRect();
    if (!(rr.height > 0)) return false;
    const sr = e.sentinel.getBoundingClientRect();
    return sr.top <= rr.bottom + rr.height * 0.5 && sr.bottom >= rr.top;
  }

  /**
   * @private: the observer only fires on a CHANGE — after each page lands, when there is more and the
   * sentinel is still in the zone (a tall screen, a page of duplicates), ONE `next` is booked for the next frame.
   */
  _lmRecheck() {
    const s = this._s;
    if (!s.lm || s.lmRaf || s.pages.pending || !s.pages.hasNext || !this._lmAutoOk()) return;
    s.lmRaf = requestAnimationFrame(() => {
      s.lmRaf = 0;
      if (this._live(s) && this._lmInZone()) this._loadMore(false);
    });
  }

  /**
   * @private Append the next page (QĐ2). Single-flight among list loads: nothing starts while one runs (an append or a
   * reset). `user` = the button (also after an error, past `maxItems`, after dry appends); else the sentinel.
   * @param {boolean} user
   */
  _loadMore(user) {
    const s = this._s;
    if (!this._live(s) || !s.lm || s.pages.pending || !s.pages.hasNext || !s.items.size) return;
    if (!user && !this._lmAutoOk()) return;
    if (!s.els.error.hidden || s.els.grid.hidden) return;
    const r = s.pages.begin('next');
    if (!r) return;
    s.lmBusy = r.token;
    s.lmError = false;
    const state = this._listState();
    s.els.results.setAttribute('aria-busy', 'true');
    this._lmSync();
    s.req.list.run((signal) => s.adapter.list(buildListRequest(state, { cursor: r.cursor, page: r.page, signal }))).then((res) => {
      if (!this._live(s)) return;
      if (s.lmBusy === r.token) s.lmBusy = 0;
      if (res.stale) { // a reset superseded it: that request owns aria-busy and the grid now
        s.pages.rollback(r.token);
        return;
      }
      s.els.results.setAttribute('aria-busy', 'false');
      let page;
      try {
        if ('error' in res) throw res.error;
        page = normalizePage(res.value, { safeUrl: safeMediaUrl, kinds: s.kinds, limit: s.pageSize, metadataKeys: s.metaKeys,
          pagination: s.opts.pagination, warn: (m) => warnOnce(`page:${m}`, m) });
      } catch (err) {
        s.pages.rollback(r.token);
        this._lmFail(err);
        return;
      }
      if (!s.pages.commit(r.token, page)) return; // superseded
      if (page.hidden) warnOnce('kinds', 'td-media-picker: the adapter returned items of other kinds — hidden (filter by `kinds`).');
      this._appendPage(page);
    });
  }

  /** @private a failed append keeps every card: short text + "Thử lại" in place, the operation-error event, no auto load */
  _lmFail(err) {
    const s = this._s;
    const n = normalizeError(err, null, { operation: 'list' });
    if (n) {
      this._emit('operation-error', { operation: 'list', code: n.code, retryable: n.retryable });
      s.lmError = true;
      this._announce(this._t('loadMoreError'));
    }
    this._renderPager();
  }

  /** @private add a page at the end of the grid: one fragment, cards already shown (by id) skipped, focus untouched */
  _appendPage(page) {
    const s = this._s;
    const grid = s.els.grid;
    const done = s.drop ? new Set(s.drop.doneIds()) : null; // v0.93.0: a finished dropped card already shows that asset
    const frag = document.createDocumentFragment();
    let added = 0;
    for (const a of page.items) {
      s.cache.putAsset(a);
      if (s.items.has(a.id) || (done && done.has(a.id))) continue;
      const el = this._itemEl(a);
      s.items.set(a.id, el);
      frag.appendChild(el);
      added += 1;
    }
    grid.appendChild(frag);
    this._thumbScan(); // v0.111.0 (QĐ5): appended thumbnails load only once near the viewport
    s.lmTotal = page.total;
    s.lmDry = added ? 0 : s.lmDry + 1;
    this._syncGrid();
    if (added) this._announce(this._t('loadedMore', { n: added }));
    this._renderPager();
    this._lmRecheck();
  }

  /**
   * @private QĐ4 `pageSize: 'auto'`: columns = tracks of the grid's (or, while it is hidden / empty, the skeleton's)
   * computed `grid-template-columns`; row = a card's layout height + row gap; height = the results' content box.
   * Layout sizes (offsetHeight / clientHeight) so the opening scale motion does not skew them. Not laid out → default.
   * @returns {number}
   */
  _autoPageSize() {
    const s = this._s;
    const e = s.els;
    if (s.opts.columns === 'fixed') this._measureCols();
    const useGrid = !e.grid.hidden && s.items.size > 0;
    const box = useGrid ? e.grid : e.skeleton;
    const card = useGrid ? s.items.values().next().value : e.skeleton.firstElementChild;
    let cols = 0;
    let rowH = 0;
    let height = 0;
    if (box && card && !box.hidden) {
      const cs = getComputedStyle(box);
      cols = String(cs.gridTemplateColumns || '').trim().split(/\s+/).filter((x) => x && x !== 'none').length;
      rowH = (/** @type {HTMLElement} */ (card)).offsetHeight + (parseFloat(cs.rowGap) || 0);
      const rs = getComputedStyle(e.results);
      height = e.results.clientHeight - (parseFloat(rs.paddingTop) || 0) - (parseFloat(rs.paddingBottom) || 0);
    }
    // lane review: a reset that keeps the grid with no card (e.g. the last card deleted) has nothing laid out to measure →
    // keep the size of the last real measurement instead of falling back to the default
    if (!(cols > 0 && rowH > 0 && height > 0)) {
      if (s.autoMeasured) return s.pageSize;
    } else {
      s.autoMeasured = true;
    }
    return autoPageSize({ cols, height, rowH, maxPageSize: s.opts.maxPageSize });
  }

  /** @private */
  _loadFacets({ fresh = false } = {}) {
    const s = this._s;
    if (!s || this._settled || typeof s.adapter.facets !== 'function') return;
    const state = { query: s.query, filters: s.filters };
    // v0.66.0 (K8, decision 3): facets are computed inside the collection; key + request carry it (enabled sessions only)
    const coll = s.collEnabled ? { collectionId: s.collection ? s.collection.id : null } : {};
    Object.assign(state, coll);
    const key = requestKey(state, null);
    // `fresh`: the descriptors changed under us (reconciliation) — a cached older descriptor set must never come back
    const cached = fresh ? undefined : s.cache.getFacets(key);
    if (cached) {
      s.req.facets.abort();
      this._renderFacets(cached);
      return;
    }
    s.req.facets.run((signal) => s.adapter.facets({ query: s.query, filters: buildListRequest({ ...state, pageSize: 0 }).filters,
      ...(s.context !== undefined ? { context: s.context } : {}), ...coll, signal })).then((r) => {
      if (r.stale || !this._live(s)) return;
      if ('error' in r) {
        const n = normalizeError(r.error, null, { operation: 'facets' });
        if (n) this._emit('operation-error', { operation: 'facets', code: n.code, retryable: n.retryable });
        return;
      }
      const list = normalizeFacets(r.value, { warn: (m) => warnOnce(`facets:${m}`, m) });
      s.cache.setFacets(key, list);
      this._renderFacets(list);
    });
  }

  /** @private create / update facet controls; values are kept across descriptor reloads */
  /**
   * @param {Array<object>} list
   * @param {{ silent?: boolean }} [o] silent (ISSUE-1): reconcile only — no reload; returns whether the filters changed
   * @returns {boolean}
   */
  _renderFacets(list, { silent = false } = {}) {
    const s = this._s;
    if (s.filterSheet) { // v0.36.0 QĐ 50: the committed descriptors / controls are frozen while the sheet is open
      s.pendingFacets = list;
      return false;
    }
    s.facetList = list;
    const box = s.els.facets;
    const keys = new Set(list.map((f) => f.key));
    let filtersChanged = false;
    for (const [k, c] of s.facets) {
      if (keys.has(k)) continue;
      c.destroy();
      c.el.remove();
      s.facets.delete(k);
      if (k in s.filters) {
        delete s.filters[k];
        filtersChanged = true; // impl review ISSUE-9: an active filter went away with its facet
      }
    }
    for (const f of list) {
      let c = s.facets.get(f.key);
      if (c && c.type !== f.type) {
        // impl review #8: the type changed → a new control; the typed filter is re-applied when the new control accepts
        // it (read back through the control), else cleared — control and filters stay consistent
        c.destroy();
        c.el.remove();
        s.facets.delete(f.key);
        c = null;
        const before = s.filters[f.key];
        const fresh = createFacetControl(f, { idPrefix: `${s.id}-f`, onChange: () => this._onFacetChange(f.key) });
        s.facets.set(f.key, fresh);
        if (before !== undefined) {
          fresh.set(f.type === 'multiple' && !Array.isArray(before) ? [before] : before);
          const after = fresh.get();
          if (after === undefined || (Array.isArray(after) && !after.length)) delete s.filters[f.key];
          else s.filters[f.key] = after;
          filtersChanged = filtersChanged || JSON.stringify([before]) !== JSON.stringify([s.filters[f.key]])
            || typeof before !== typeof s.filters[f.key];
        }
        c = fresh;
      } else if (c) {
        c.setDescriptor(f);
      } else {
        c = createFacetControl(f, {
          idPrefix: `${s.id}-f`,
          onChange: () => this._onFacetChange(f.key),
        });
        s.facets.set(f.key, c);
        if (s.filters[f.key] !== undefined) c.set(s.filters[f.key]);
      }
      box.appendChild(c.el); // keeps descriptor order
    }
    box.hidden = list.length === 0;
    if (s.els.filterWrap) s.els.filterWrap.hidden = list.length === 0;
    this._syncFilterCount();
    if (!filtersChanged && !s.els.empty.hidden) this._renderEmpty(); // v0.89.0: the hint follows the new descriptors
    if (filtersChanged && silent) return true;
    if (filtersChanged) {
      // impl review ISSUE-9: reconciliation changed the filters → facets (counts) AND list follow the filters now in force
      s.cache.invalidateLists(); // older descriptor sets (and pages) cached for these filters are now stale
      this._loadFacets({ fresh: true });
      this._loadPage('reload', { reset: true, reAuto: true });
      if (s.collEnabled) this._loadCollections(); // v0.66.0 (K8): the filters in force changed
    }
    return filtersChanged;
  }

  /** @private */
  _onFacetChange(key) {
    const s = this._s;
    const c = s.facets.get(key);
    if (!c) return;
    const v = c.get();
    if (v === undefined || (Array.isArray(v) && !v.length)) delete s.filters[key];
    else s.filters[key] = v;
    this._syncFilterCount();
    s.debounce.cancel();
    if (s.els.search) s.query = String(s.els.search.getValue?.() ?? '').trim();
    this._loadFacets();
    this._loadPage('reload', { reset: true, reAuto: true });
    if (s.collEnabled) this._loadCollections(); // v0.66.0 (K8, decision 7)
  }

  // --- grid + selection (decisions 11-12, 15-17) ---

  /** @private */
  _visibleKind(asset) {
    const k = this._s.kinds;
    return !k || !k.length || k.includes(asset.kind);
  }

  /** @private */
  _selectable(asset) {
    return !!asset && asset.status === 'ready' && this._visibleKind(asset) && !this._sizeReason(asset);
  }

  /**
   * @private v0.117.0 (QĐ3): why `selection.minSize` locks this asset — null / 'small' / 'unknown' (see `minSizeReason`;
   * the fixed-ratio test only with a crop step that has a ratio)
   */
  _sizeReason(asset) {
    const s = this._s;
    return s && s.minSize ? minSizeReason(asset, s.minSize, s.opts.cropResolved) : null;
  }

  /** @private v0.117.0 (QĐ3): the visible / announced text of a size reason ('' for none) */
  _sizeText(why) {
    if (!why) return '';
    if (why === 'unknown') return this._t('sizeUnknown');
    const m = this._s.minSize;
    if (m.width !== undefined && m.height !== undefined) return this._t('sizeTooSmall', { w: m.width, h: m.height });
    return m.width !== undefined ? this._t('sizeTooSmallWidth', { w: m.width }) : this._t('sizeTooSmallHeight', { h: m.height });
  }

  /** @private what to announce when a non-selectable asset is picked: its size reason, else "not ready" */
  _lockText(asset) {
    return this._sizeText(asset ? this._sizeReason(asset) : null) || this._t('notReady');
  }

  /**
   * @private v0.117.0 (QĐ3): the tick of a size-locked card is `aria-disabled` (td-media-grid resets the native
   * `disabled` on every sync, and creates the tick in its MutationObserver microtask — a card painted before it is
   * appended gets its tick marked one microtask after the grid's)
   */
  _syncTickLock(item) {
    const apply = () => {
      const tick = item.querySelector('.td-media-grid__tick');
      if (!tick) return false;
      if (item.hasAttribute('data-size-locked')) tick.setAttribute('aria-disabled', 'true');
      else tick.removeAttribute('aria-disabled');
      return true;
    };
    if (!apply()) queueMicrotask(() => queueMicrotask(apply));
  }

  /** @private `{size} · {DD/MM/YYYY HH:mm}` parts that exist */
  _absMeta(asset) {
    return [asset.byteSize ? formatFileSize(asset.byteSize) : '', this._dateTime(asset.createdAt)].filter(Boolean).join(' · ');
  }

  /** @private v0.118.0: the relative time of an ISO date through the `relativeTime` / `relativeUnits.*` labels */
  _relTime(iso, now = Date.now()) {
    const units = {};
    for (const u of ['s', 'm', 'h', 'd', 'w', 'mo', 'y']) units[u] = this._t(`relativeUnits.${u}`);
    return relativeTime(iso, now, { template: this._t('relativeTime'), units });
  }

  /**
   * @private the card meta text (also the open button's accessible name part). v0.118.0 `cardMeta`: 'absolute' (default,
   * today's text) | 'relative' (`{short size} · {5 phút trước}`) | a function `(asset, ctx) => string` (a bad result / throw →
   * the absolute text; the throw is logged once per open).
   */
  _cardMeta(asset) {
    const mode = this._s.opts.cardMeta;
    if (mode === 'relative') {
      return [shortFileSize(asset.byteSize), this._relTime(asset.createdAt)].filter(Boolean).join(' · ');
    }
    if (typeof mode === 'function') {
      const now = Date.now();
      try {
        const out = mode(asset, {
          formatSize: formatFileSize,
          formatShortSize: shortFileSize,
          formatDate: (iso) => this._dateTime(iso),
          formatRelative: (iso) => this._relTime(iso, now),
          now,
        });
        if (typeof out === 'string' && out) return out;
      } catch (err) {
        if (!this._s.cardMetaErr) {
          this._s.cardMetaErr = true;
          try { console.error('td-media-picker: options.cardMeta function threw — using the absolute text.', err); } catch { /* ignore */ }
        }
      }
    }
    return this._absMeta(asset);
  }

  /** @private one grid card (DOM API, text only) — decision 11 */
  _itemEl(asset) {
    const item = document.createElement('div');
    item.setAttribute('data-td-media-item', '');
    item.setAttribute('data-id', asset.id);
    item.className = 'td-media-picker__card';
    const open = document.createElement('button');
    open.type = 'button';
    open.className = 'td-media-picker__open';
    open.setAttribute('data-td-media-open', '');
    item.appendChild(open);
    this._paintItem(item, asset);
    return item;
  }

  /** @private (re)paint a card from an asset snapshot */
  _paintItem(item, asset) {
    const s = this._s;
    item.setAttribute('data-kind', asset.kind);
    item.setAttribute('data-status', asset.status);
    item.toggleAttribute('data-viewing', s.detailId === asset.id);
    const open = /** @type {HTMLElement} */ (item.querySelector('.td-media-picker__open'));
    const statusText = asset.status !== 'ready' ? this._t(`status.${asset.status}`) : '';
    const name = asset.name || asset.id;
    const meta = this._cardMeta(asset);
    // v0.95.0: an asset an exact-reused drop of this open resolved to — "Đã có trong thư viện" (label + chip)
    const reused = !!s.reusedIds && s.reusedIds.has(asset.id);
    item.toggleAttribute('data-reused', reused);
    // CHANGELOG v0.95.0: the open button's name gains ", đã có trong thư viện" (the chip text, first letter lower-cased)
    const badge = reused ? String(this._t('reusedBadge') || '') : '';
    const suffix = badge ? `, ${badge.charAt(0).toLocaleLowerCase()}${badge.slice(1)}` : '';
    open.setAttribute('aria-label', [name, meta, statusText].filter(Boolean).join(' — ') + suffix);
    // v0.117.0 (QĐ3): an image below `selection.minSize` stays visible (its detail opens) but cannot be selected — the
    // reason is on the card and is the opener's description; `data-td-media-pending` keeps it out of Shift ranges
    const sizeWhy = this._sizeText(this._sizeReason(asset));
    const wasLocked = item.hasAttribute('data-size-locked');
    if (sizeWhy) {
      item.setAttribute('data-size-locked', '');
      item.setAttribute('data-td-media-pending', '');
    } else if (wasLocked) {
      item.removeAttribute('data-size-locked');
      item.removeAttribute('data-td-media-pending');
    }
    if (sizeWhy || wasLocked) this._syncTickLock(item);
    const thumb = document.createElement('span');
    thumb.className = 'td-media-picker__thumb';
    thumb.setAttribute('aria-hidden', 'true');
    const src = asset.urls.thumbnail || asset.urls.preview;
    const wantImg = !!src && asset.kind !== 'file';
    // v0.111.0 (C12): the previous managed image is released before the repaint, unless the same picture is kept
    const loader = s.thumbs || null;
    const prev = loader ? this._thumbPrev(open) : null;
    let img = null;
    if (wantImg) {
      if (loader) thumb.setAttribute('data-id', asset.id); // the loader's cell id (attempts are counted per asset)
      img = this._thumbImg(thumb, src, loader, prev, '');
    }
    if (prev && prev !== img) loader.release(prev);
    open.replaceChildren();
    if (img) {
      thumb.appendChild(img);
    } else {
      const ic = document.createElement('span');
      ic.className = 'td-media-picker__thumb-icon';
      const svg = tdIcon(KIND_ICON[asset.kind] || 'file', { size: 'xl' });
      if (svg) ic.appendChild(svg);
      thumb.appendChild(ic);
    }
    if (asset.kind === 'video') {
      const b = document.createElement('span');
      b.className = 'td-media-picker__kind';
      const svg = tdIcon('video', { size: 's' });
      if (svg) b.appendChild(svg);
      thumb.appendChild(b);
    }
    if (statusText) {
      const st = document.createElement('span');
      st.className = 'td-media-picker__status';
      st.textContent = statusText;
      thumb.appendChild(st);
    }
    const info = document.createElement('span');
    info.className = 'td-media-picker__info';
    info.setAttribute('aria-hidden', 'true');
    const nm = document.createElement('span');
    nm.className = 'td-media-picker__name';
    nm.textContent = name;
    nm.title = name;
    const mt = document.createElement('span');
    mt.className = 'td-media-picker__meta';
    mt.textContent = meta;
    info.append(nm, mt);
    const badges = this._assetBadges(asset, 'card');
    if (badges.length) info.appendChild(this._badges(badges));
    if (reused) {
      const chip = document.createElement('span');
      chip.className = 'td-badge td-media-picker__reused';
      chip.textContent = this._t('reusedBadge');
      info.appendChild(chip);
    }
    if (sizeWhy) {
      const why = document.createElement('span');
      why.className = 'td-media-picker__size-reason';
      why.id = `${s.id}-size-${++uid}`;
      why.textContent = sizeWhy;
      info.appendChild(why);
      open.setAttribute('aria-describedby', why.id);
    } else if (wasLocked) {
      open.removeAttribute('aria-describedby');
    }
    open.append(thumb, info);
    if (img && loader && item.isConnected) loader.scan(s.els.results); // a card painted in place (asset update, drop)
  }

  /**
   * @private v0.132.0: the badges to show for `place` — the asset's own, or the site's `badges` hook answer (a refused
   * answer → the asset's own + console.error once per open)
   * @param {any} asset @param {'card'|'detail'} place
   */
  _assetBadges(asset, place) {
    const { badges, error } = resolveBadgesHook(this._s.opts.badges, asset, place);
    if (error !== undefined) this._hookError('badges', error);
    return badges;
  }

  /** @private v0.132.0: log a refused hook answer once per hook per open */
  _hookError(hook, error) {
    const s = this._s;
    if (s.hookErr[hook]) return;
    s.hookErr[hook] = true;
    try { console.error(`td-media-picker: options.${hook} — answer refused, using the defaults:`, error); } catch { /* ignore */ }
  }

  /** @private td-badge row of a (normalised) badge list */
  _badges(list) {
    const wrap = document.createElement('span');
    wrap.className = 'td-media-picker__badges';
    for (const b of list) {
      const sp = document.createElement('span');
      sp.className = TONES.includes(b.tone) ? `td-badge td-badge--${b.tone}` : 'td-badge';
      sp.textContent = b.label;
      wrap.appendChild(sp);
    }
    return wrap;
  }

  /** @private the "đang xem" marker (decision 12) */
  _markViewing() {
    const s = this._s;
    for (const [id, el] of s.items) el.toggleAttribute('data-viewing', id === s.detailId);
    if (s.drop) for (const el of s.drop.placeholders()) el.toggleAttribute('data-viewing', el.getAttribute('data-id') === s.detailId);
  }

  /** @private */
  _bindGrid() {
    const s = this._s;
    const grid = s.els.grid;
    const results = s.els.results;
    const itemOf = (node) => {
      const el = node instanceof Element ? node.closest('[data-td-media-item]') : null;
      return el && grid.contains(el) ? el : null;
    };
    // v0.93.0: a dropped file still uploading / failed — by the drop module's records, never by an id prefix
    const pending = (id) => !!s.drop && s.drop.isPending(id);
    // v0.117.0 (QĐ3): a card below `selection.minSize` — its tick / Ctrl / Shift / Space never reach the grid
    const sizeLocked = (item) => !!item && item.hasAttribute('data-size-locked');
    /** a grid selection gesture on such a card never reaches td-media-grid (no commit, no anchor; Codex impl r1 #2) */
    const swallow = (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
    };
    // Single mode (review R1-2, R2-2): a FLIP in the grid (tick, Ctrl/Cmd/Shift+click, Space) has no "before select"
    // hook — clear the grid SILENTLY in the capture phase of an ancestor (before the grid's own capture listener) when
    // an UNSELECTED item is flipped while the grid has a selection; the grid then sees an empty selection, no anchor.
    const preClear = (item) => {
      if (s.mode !== 'single' || !item) return;
      const id = item.getAttribute('data-id');
      const sel = grid.selectedIds || [];
      if (sel.length && !sel.includes(id)) grid.clear();
    };
    results.addEventListener('click', (ev) => {
      if (ev.button !== 0) return;
      const item = itemOf(ev.target);
      if (!item) return;
      const t = /** @type {Element} */ (ev.target);
      if (t.closest('.td-media-grid__tick')
        || (t.closest('[data-td-media-open]') && (ev.shiftKey || ev.ctrlKey || ev.metaKey))) {
        if (pending(item.getAttribute('data-id'))) swallow(ev);
        else if (sizeLocked(item)) {
          swallow(ev);
          this._announce(this._lockText(s.cache.getAsset(item.getAttribute('data-id'))));
        } else preClear(item);
      }
    }, true);
    results.addEventListener('keydown', (ev) => {
      if (ev.key !== ' ' || ev.ctrlKey || ev.metaKey || ev.altKey) return;
      const t = /** @type {Element} */ (ev.target);
      if (!t.closest || !t.closest('[data-td-media-open]')) return;
      const item = itemOf(t);
      if (item && pending(item.getAttribute('data-id'))) {
        swallow(ev); // the grid never flips it (no page scroll either); its keyup still keeps Space from clicking
        return;
      }
      if (sizeLocked(item)) { // v0.117.0 (QĐ3): Space skips it, the reason is announced
        swallow(ev);
        if (!ev.repeat) this._announce(this._lockText(s.cache.getAsset(item.getAttribute('data-id'))));
        return;
      }
      if (!ev.repeat) preClear(item);
    }, true);
    // select-mode="tick": a plain click / Enter on the opener ALWAYS activates
    grid.addEventListener('activate', (ev) => {
      ev.preventDefault();
      const id = ev.detail.id;
      if (pending(id)) return; // v0.93.0: a card still uploading — silently nothing
      const asset = s.cache.getAsset(id);
      if (!asset) { this._syncGrid(true); return; }
      if (s.mode === 'multiple') {
        this._showDetail(id, { fromGrid: true }); // decision 15: click / Enter = view only
        return;
      }
      this._selectSingle(id, asset);
    });
    grid.addEventListener('select-change', (ev) => this._onGridChange(ev.detail));
  }

  /**
   * @private v0.93.0: OS files dropped anywhere on the dialog. Only drags that
   * carry 'Files' (text / link drags keep their default); a drag started inside the picker (a card thumbnail) is
   * ignored. Enter / leave are counted by depth (Safari's null relatedTarget); reset on drop, dragend and window blur.
   * The results pane shows `data-drop="over"` + the lazily created `.td-media-picker__drop-hint`. Disabled (no file
   * source, settled, a layer over the picker): the drop is still swallowed (`dropEffect = 'none'`, the browser never
   * opens the file), no highlight. Routing: any `uploadFields` → the upload dialog with the files held; else the
   * files are uploaded in place in the grid (media-picker-drop.js), back to page 1 first when on another page.
   */
  _bindDrop() {
    const s = this._s;
    const e = s.els;
    const t = (k, p) => this._t(k, p);
    // v0.95.0: the labels of THIS open for the background store (hooks / toasts after the close) — `messages` only,
    // never the session (a closed picker must not stay reachable from a running upload)
    const messages = s.messages;
    const kinds = s.kinds;
    const tStatic = (k, p) => formatLabel(withKindDefault(TdMediaPicker.labels, kinds, k), messages, k, p || {});
    s.drop = createGridDrop({
      grid: e.grid,
      t,
      tStatic,
      adapter: s.adapter,
      context: s.context,
      metaKeys: s.metaKeys,
      upload: s.opts.upload,
      // the collection in view when the files are dropped (collection-enabled sessions only), like "Tải lên"
      collection: () => (s.collEnabled ? { id: s.collection ? s.collection.id : null } : undefined),
      listSeq: () => s.listSeq,
      hasCard: (id) => s.items.has(id),
      paintCard: (el, asset) => this._paintItem(el, asset),
      onUploaded: (asset, dedup) => { if (this._live(s)) this._onUploaded(asset, dedup, 'upload'); },
      onUploadedQuiet: (asset, dedup) => { if (this._live(s)) this._onUploadedQuiet(asset, dedup); },
      markReused: (id) => {
        if (!this._live(s)) return;
        s.reusedIds.add(id);
        const el = s.items.get(id);
        const a = s.cache.getAsset(id);
        if (el && a) this._paintItem(el, a);
      },
      cacheAsset: (asset) => { if (this._live(s)) s.cache.putAsset(asset); },
      onError: (d) => {
        if (!this._live(s) || !d) return;
        this._emit('operation-error', { operation: d.operation, code: d.code, retryable: d.retryable });
      },
      // v0.95.0: the reopen note ("{n} tệp đang tải, {k} tệp lỗi") comes during setup — the first page's "{n} kết quả"
      // would replace it unheard → held while opening, then one message with the results count (like autoSelected)
      announce: (text) => {
        if (!this._live(s)) return;
        if (s.opening) s.openNote = text;
        else this._announce(text);
      },
      toast: (type, text) => {
        if (!this._live(s)) return;
        try { (type === 'warning' ? TdToast.warning : TdToast.success).call(TdToast, text, this._toastOptions()); } catch { /* ignore */ }
      },
      syncGrid: () => { if (this._live(s)) this._syncGrid(); },
      onCardsChange: () => { if (this._live(s)) this._onDropCards(); },
      focusFallback: () => e.heading,
      isLive: () => this._live(s),
    });
    s.drop.attach(); // v0.95.0: running / failed files of this adapter + context from an earlier open come back
    const dialog = e.dialog;
    const signal = s.ctrl.signal;
    let depth = 0;
    let internal = false;
    const hasFiles = (ev) => {
      const types = ev.dataTransfer && ev.dataTransfer.types;
      return !!types && Array.from(types).includes('Files');
    };
    const enabled = () => this._live(s) && !s.gate && !!s.sources && !!s.sources.file && !!s.handle && s.handle.layer.isTop();
    const setOver = (on) => {
      if (on && !e.dropHint) {
        const hint = document.createElement('div'); // created on the first drag only: older DOM / baselines unchanged
        hint.className = 'td-media-picker__drop-hint';
        hint.setAttribute('aria-hidden', 'true');
        const pill = document.createElement('span');
        pill.className = 'td-media-picker__drop-hint-pill';
        const icon = tdIcon('upload', { size: 'm' });
        if (icon) pill.appendChild(icon);
        const text = document.createElement('span');
        text.textContent = t('dropHint');
        pill.appendChild(text);
        hint.appendChild(pill);
        e.results.appendChild(hint);
        e.dropHint = hint;
      }
      if (on) e.results.setAttribute('data-drop', 'over');
      else e.results.removeAttribute('data-drop');
      if (e.dropHint) e.dropHint.hidden = !on;
    };
    const reset = () => {
      depth = 0;
      setOver(false);
    };
    dialog.addEventListener('dragstart', () => { internal = true; }, { signal });
    dialog.addEventListener('dragend', () => { internal = false; reset(); }, { signal });
    const over = (ev, enter) => {
      if (internal || !hasFiles(ev)) return;
      ev.preventDefault(); // never let the browser open the file over the picker
      const on = enabled();
      try { ev.dataTransfer.dropEffect = on ? 'copy' : 'none'; } catch { /* ignore */ }
      if (!on) {
        reset();
        return;
      }
      if (enter) depth++;
      setOver(true);
    };
    dialog.addEventListener('dragenter', (ev) => over(ev, true), { signal });
    dialog.addEventListener('dragover', (ev) => over(ev, false), { signal });
    dialog.addEventListener('dragleave', (ev) => {
      if (internal || !hasFiles(ev)) return;
      depth = Math.max(0, depth - 1);
      if (!depth) setOver(false);
    }, { signal });
    dialog.addEventListener('drop', (ev) => {
      if (internal || !hasFiles(ev)) return;
      ev.preventDefault();
      reset();
      if (!enabled()) return;
      const dt = ev.dataTransfer;
      const files = [];
      let folders = 0;
      const items = dt.items ? Array.from(dt.items).filter((it) => it.kind === 'file') : [];
      if (items.length) {
        for (const it of items) {
          let entry = null;
          try { entry = typeof it.webkitGetAsEntry === 'function' ? it.webkitGetAsEntry() : null; } catch { entry = null; }
          if (entry && entry.isDirectory) {
            folders++;
            continue;
          }
          const f = it.getAsFile();
          if (f) files.push(f);
        }
      } else {
        files.push(...Array.from(dt.files || []));
      }
      if (folders) {
        this._announce(t('dropFolder'));
        try { TdToast.warning(t('dropFolder'), this._toastOptions()); } catch { /* ignore */ }
      }
      this._onFilesDropped(files);
    }, { signal });
    // a drag that started in the picker and ended outside the window may never fire dragend here (Codex impl r1 #7)
    window.addEventListener('blur', () => { internal = false; reset(); }, { signal });
  }

  /** @private v0.93.0: route dropped files (see _bindDrop) */
  _onFilesDropped(files) {
    const s = this._s;
    if (!this._live(s) || !files.length) return;
    if (s.uploadFields.length > 0) { // owner: any upload field (even optional ones) → the dialog, files held
      this._openUpload({ files });
      return;
    }
    const r = s.drop.accept(files);
    // the upload reloads page 1 when done anyway: go there now, the dropped cards stay shown (keepGrid)
    if (r.accepted.length && s.pages.page !== 1) this._loadPage('reload', { reset: true, keepGrid: true, source: 'upload' });
  }

  /** @private v0.93.0: the dropped-file cards changed — the grid shows while there are some (under an empty state too) */
  _onDropCards() {
    const s = this._s;
    const e = s.els;
    if (!e.error.hidden) return; // a list error hides the grid as before; the uploads go on (live region)
    if (s.drop.placeholders().length) {
      e.grid.hidden = false;
      e.skeleton.hidden = true;
    } else if (!s.items.size) {
      e.grid.hidden = true;
      if (s.els.results.getAttribute('aria-busy') === 'true') e.skeleton.hidden = false;
    }
    if (e.itemsHead) this._syncSectionHeads();
  }

  /**
   * @private Single mode: select `id` + view it (decision 16). Order: grid re-synced to the model at once (a provisional
   * grid flip never shows), a dirty detail form asks FIRST (declined / closed / another session → nothing changes, no
   * event), then model + detail + grid.
   */
  async _selectSingle(id, asset) {
    const s = this._s;
    this._syncGrid(true);
    if (s.detailId !== id && this._editBusy()) {
      if (!(await this._confirmDiscard())) {
        if (this._live(s)) this._syncGrid(true);
        return;
      }
      if (!this._live(s)) return;
      this._dropEdit();
    }
    if (!this._selectable(asset)) {
      this._announce(this._lockText(asset)); // v0.117.0: a size-locked image says why
    } else {
      this._userChange(() => s.model.replace(asset));
    }
    this._showDetail(id, { gated: false, fromGrid: true });
    this._syncGrid(true);
  }

  /** @private a user flip in the grid → the model (the model is the source of truth) */
  _onGridChange({ added: added0 = [], removed: removed0 = [] }) {
    const s = this._s;
    const grid = s.els.grid;
    // v0.93.0: cards still uploading never take part (the capture handlers of _bindGrid already stop the gestures;
    // fallback, e.g. a Shift range across one) — silently out of the grid selection, no notReady
    const pending = (id) => !!s.drop && s.drop.isPending(id);
    const up = added0.filter(pending);
    if (up.length) grid.deselect(up);
    const added = up.length ? added0.filter((id) => !pending(id)) : added0;
    const removed = removed0.filter((id) => !pending(id));
    if (!added.length && !removed.length) return;
    if (s.mode === 'single') {
      if (added.length === 1) {
        const asset = s.cache.getAsset(added[0]);
        if (asset) {
          this._selectSingle(added[0], asset); // decision 16: Space goes through here, same order as a click
          return;
        }
      }
      if (!added.length && removed.length) {
        this._userChange(() => { for (const id of removed) s.model.remove(id); });
      }
      // more than one added must not happen (pre-clear): treat as a sync error — keep the model, rewrite the grid
      this._syncGrid(true);
      return;
    }
    const veto = [];
    let limited = false;
    let notReady = '';
    this._userChange(() => {
      for (const id of removed) s.model.remove(id);
      for (const id of added) {
        const asset = s.cache.getAsset(id);
        if (!this._selectable(asset)) { veto.push(id); notReady = notReady || this._lockText(asset); continue; }
        if (!s.model.add(asset)) { veto.push(id); limited = true; }
      }
    });
    if (veto.length) grid.deselect(veto);
    if (notReady) this._announce(notReady);
    else if (limited) this._announce(this._t('limit', { max: s.model.max }));
    this._syncGrid();
  }

  /**
   * @private run a USER selection change: the initialIds transaction is cancelled synchronously (decision 15) when the
   * model changed; grid / footer re-sync; `selection-change` with the diff.
   * @param {() => void} mutate
   */
  _userChange(mutate) {
    const s = this._s;
    const before = s.model.ids;
    const rev = s.model.revision;
    mutate();
    if (s.model.revision === rev) return;
    if (s.initial) s.initial.invalidate();
    const after = s.model.ids;
    const addedIds = after.filter((id) => !before.includes(id));
    const removedIds = before.filter((id) => !after.includes(id));
    this._syncGrid();
    this._renderSelection();
    this._emit('selection-change', { selection: buildOutcome(s.model, this._provenance()).selection, addedIds, removedIds });
  }

  /** @private mirror the model into the grid (silent) + the grid cap */
  _syncGrid(force = false) {
    const s = this._s;
    const grid = s.els.grid;
    if (s.mode === 'single') this._renderSelection(); // v0.138.0: the "Đang chọn" chip follows the grid shown (s.items)
    if (typeof grid.select !== 'function') return;
    const view = s.drop ? [...s.items.keys(), ...s.drop.doneIds()] : [...s.items.keys()]; // v0.93.0: done dropped cards
    const { gridMax } = s.model.capacity(view);
    if (gridMax === null) grid.removeAttribute('max');
    else grid.setAttribute('max', String(gridMax));
    const want = view.filter((id) => s.model.has(id));
    if (force) grid.clear();
    const have = grid.selectedIds || [];
    const drop = have.filter((id) => !s.model.has(id));
    if (drop.length) grid.deselect(drop);
    const add = want.filter((id) => !have.includes(id));
    if (add.length) grid.select(add);
  }

  /** @private footer: confirm label / state, selection count + "Bỏ chọn tất cả" (multiple), initial-loading note */
  _renderSelection() {
    const s = this._s;
    const e = s.els;
    const n = s.model.size;
    const label = s.mode === 'multiple' && n ? this._t('confirmCount', { n }) : this._t('confirm', { n });
    if (e.confirm.getAttribute('label') !== label) e.confirm.setAttribute('label', label);
    e.confirm.toggleAttribute('disabled', n === 0);
    if (s.mode === 'multiple') {
      const chip = s.model.max === Infinity ? this._t('selectedChip', { n }) : this._t('selectedChipMax', { n, max: s.model.max });
      if (e.clear.getAttribute('label') !== chip) e.clear.setAttribute('label', chip);
      e.clear.setAttribute('aria-label', this._t('clearSelectionChip', { label: chip }));
      e.clear.setAttribute('data-count', String(n));
      e.clear.hidden = n === 0;
    } else {
      // v0.138.0: single mode names the selection only when the grid does not show it (a search / filter / page left it out);
      // v0.160.1: as the "Đang chọn" strip above the grid (thumbnail + ×) instead of the footer chip
      this._renderCurrent(this._offGridSelected());
      e.clear.hidden = true;
    }
    e.loadingNote.hidden = !(s.initial && s.initial.pending);
  }

  // --- detail panel (decisions 18-19) ---

  /** @private */
  _setView(view) {
    this._s.root.setAttribute('data-view', view);
  }

  /** @private */
  _isNarrow() {
    return matchesBelow('md'); // ADR 0014: < 720 (v0.33: < 768)
  }

  /**
   * @private Open the detail of `id`. `gated` (default): a dirty form of ANOTHER asset asks first (keep → nothing
   * changes). The same id keeps the current panel (and what the user typed).
   * @param {string} id
   * @param {{ gated?: boolean, fromGrid?: boolean, auto?: boolean }} [o]
   */
  async _showDetail(id, { gated = true, auto = false } = {}) {
    const s = this._s;
    if (s.detailId === id && s.root.querySelector('.td-media-picker__detail[data-state="ready"]')) {
      if (auto) return;
      s.detailAuto = false;
      this._setView('detail');
      if (this._isNarrow()) this._focusDetailHeading();
      return;
    }
    if (gated && this._editBusy()) {
      if (!(await this._confirmDiscard())) return;
      if (!this._live(s)) return;
    }
    this._dropEdit();
    s.detailId = id;
    s.detailAuto = auto; // v0.160.1: an auto preview (not a user open) is dropped when the selection turns out to be off-grid
    s.blocked = null;
    this._markViewing();
    if (!auto) this._setView('detail'); // an auto preview (QĐ 69) never opens the < 720 pane
    this._renderDetail(true);
    if (this._isNarrow()) this._focusDetailHeading();
    s.req.detail.run((signal) => s.adapter.get(id, { context: s.context, signal })).then((r) => {
      if (r.stale || !this._live(s) || s.detailId !== id) return;
      s.els.detail.removeAttribute('data-loading');
      if ('error' in r) {
        const n = normalizeError(r.error, null, { operation: 'get' });
        if (n) this._emit('operation-error', { operation: 'get', code: n.code, retryable: n.retryable });
        if (!s.cache.getAsset(id)) this._renderDetail();
        return;
      }
      const asset = normalizeAsset(r.value, { safeUrl: safeMediaUrl, metadataKeys: s.metaKeys });
      if (!asset || asset.id !== id) return;
      this._applyFreshAsset(asset);
    });
  }

  /** @private */
  _focusDetailHeading() {
    const s = this._s;
    const h = s.els.detail.querySelector('.td-media-picker__detail-name') || s.root.querySelector('.td-media-picker__back');
    this._focus(/** @type {HTMLElement|null} */ (h));
  }

  /** @private a fresh snapshot of an asset → cache, grid card, selection, detail (a dirty form is kept) */
  _applyFreshAsset(asset) {
    const s = this._s;
    s.cache.putAsset(asset);
    const item = s.items.get(asset.id);
    if (item) this._paintItem(item, asset);
    if (s.model.has(asset.id)) {
      s.model.update(asset);
      if (!this._dropIneligible(asset)) this._renderSelection(); // v0.117.0 (QĐ3): a fresh snapshot may fall below minSize
    }
    if (s.detailId === asset.id && !this._editBusy()) this._renderDetail();
  }

  /** @private (re)render the detail panel; the focus stays on the same control when it was inside */
  _renderDetail(loading = false) {
    const s = this._s;
    const box = s.els.detail;
    const had = document.activeElement && box.contains(document.activeElement) ? document.activeElement : null;
    let restore = null;
    if (had) {
      const field = had.closest('.td-media-picker__field');
      if (field) restore = `.td-media-picker__field[data-key="${CSS.escape(field.getAttribute('data-key') || '')}"]`;
      else {
        const host = had.closest('td-button, td-copy, .td-media-picker__detail-name');
        const cls = host && [...host.classList].find((c) => c.startsWith('td-media-picker__'));
        if (cls) restore = `.${cls}`;
      }
    }
    this._paintDetail(loading);
    if (had && !had.isConnected) {
      const el = restore ? box.querySelector(restore) : null;
      const target = el ? (el.querySelector('input, textarea, button, [tabindex]') || el) : box.querySelector('.td-media-picker__detail-name');
      this._focus(/** @type {HTMLElement|null} */ (target));
    }
  }

  /** @private */
  _paintDetail(loading) {
    const s = this._s;
    const t = (k, p) => this._t(k, p);
    const box = s.els.detail;
    if (s.edit) { try { s.edit.form.destroy(); } catch { /* ignore */ } s.edit = null; }
    const asset = s.detailId ? s.cache.getAsset(s.detailId) : null;
    // v0.111.0 (QĐ2 + C12): the preview goes through the detail loader; the previous one is released before the repaint
    // unless the same picture is shown again (then the element and its state are kept: no reload, no flash)
    const pl = s.thumbsDetail || null;
    const prevImg = pl ? this._thumbPrev(box) : null;
    // v0.159: a video with a playable file renders a <video> (no poster <img>, so no thumb-loader image)
    const videoSrc = asset && asset.kind === 'video' ? (asset.urls.video || '') : '';
    const nextSrc = asset && asset.kind !== 'file' && !videoSrc ? (asset.urls.preview || asset.urls.thumbnail || '') : '';
    const keepImg = prevImg && nextSrc && prevImg.getAttribute(THUMB_ATTR.src) === nextSrc ? prevImg : null;
    if (prevImg && !keepImg) pl.release(prevImg);
    this._releaseVideo(box); // v0.159: the previous video stops + frees its media before the repaint
    box.replaceChildren();
    box.toggleAttribute('data-loading', !!loading && !!asset);
    // review ISSUE-4 (CHANGELOG v0.111.0): 720–1023 the detail column collapses while nothing is viewed (root flag; no :has())
    s.root?.toggleAttribute('data-detail-empty', !asset && !(s.detailId && loading));
    if (!asset) {
      if (s.detailId && loading) {
        box.setAttribute('data-state', 'ready');
        box.appendChild(this._detailSkeleton());
        return;
      }
      box.setAttribute('data-state', 'empty');
      const es = document.createElement('td-empty-state');
      es.className = 'td-media-picker__detail-empty';
      es.setAttribute('icon', 'image');
      es.setAttribute('size', 'md');
      es.setAttribute('heading-level', '3');
      es.setAttribute('title', t('detailEmpty'));
      box.appendChild(es);
      this._setEmptyMessage(es, t('detailEmptyHint'));
      return;
    }
    box.setAttribute('data-state', 'ready');
    // 1. square preview, contain (video: a player when the adapter gave `urls.video`, else the poster only)
    const fig = document.createElement('div');
    fig.className = 'td-media-picker__preview';
    fig.setAttribute('data-kind', asset.kind);
    const src = asset.urls.preview || asset.urls.thumbnail;
    let previewImg = null;
    if (videoSrc) {
      // site data → properties / attributes only (never innerHTML); `videoSrc` / `poster` already went through safeMediaUrl
      const v = document.createElement('video');
      v.className = 'td-media-picker__video';
      v.controls = true;
      v.playsInline = true;
      v.setAttribute('playsinline', ''); // Firefox does not reflect the property into the attribute
      v.setAttribute('preload', 'metadata');
      v.setAttribute('referrerpolicy', 'no-referrer');
      if (src) v.setAttribute('poster', src);
      v.setAttribute('aria-label', asset.name || asset.id);
      v.src = videoSrc;
      fig.appendChild(v);
    } else if (src && asset.kind !== 'file') {
      if (pl) {
        previewImg = this._thumbImg(fig, src, pl, keepImg, asset.defaultAltText || '');
        fig.appendChild(previewImg);
      } else {
        const img = document.createElement('img');
        img.alt = asset.defaultAltText || '';
        img.setAttribute('decoding', 'async');
        img.setAttribute('loading', 'lazy');
        img.setAttribute('referrerpolicy', 'no-referrer');
        img.src = src;
        fig.appendChild(img);
      }
    } else {
      const wrap = document.createElement('span');
      wrap.className = 'td-media-picker__preview-file';
      const ic = document.createElement('span');
      ic.className = 'td-media-picker__thumb-icon';
      ic.setAttribute('aria-hidden', 'true');
      const svg = tdIcon(KIND_ICON[asset.kind] || 'file', { size: 'xl' });
      if (svg) ic.appendChild(svg);
      const fn = document.createElement('span');
      fn.textContent = asset.name || asset.id;
      wrap.append(ic, fn);
      fig.appendChild(wrap);
    }
    if (asset.kind === 'video' && !videoSrc) { // with a player the native controls own the corner
      const b = document.createElement('span');
      b.className = 'td-media-picker__kind';
      b.setAttribute('aria-hidden', 'true');
      const svg = tdIcon('video', { size: 's' });
      if (svg) b.appendChild(svg);
      fig.appendChild(b);
    }
    box.appendChild(fig);
    if (previewImg) pl.scan(box); // a user-opened picture: in view → admitted first, no dwell
    // 2. "TÊN FILE" + value (the pane heading)
    const group = document.createElement('div');
    group.className = 'td-media-picker__field-group';
    const lbl = document.createElement('p');
    lbl.className = 'td-media-picker__label';
    lbl.id = `${s.id}-fn`;
    lbl.textContent = t('fileName');
    const h = document.createElement('h3');
    h.className = 'td-media-picker__detail-name';
    h.tabIndex = -1;
    h.textContent = asset.name || asset.id;
    group.append(lbl, h);
    box.appendChild(group);
    const badges = this._assetBadges(asset, 'detail');
    if (badges.length) box.appendChild(this._badges(badges));
    const ratioNote = this._ratioNote(asset); // v0.161.0: `selection.aspectRatio` hint (images only)
    if (ratioNote) box.appendChild(ratioNote);
    // 3. metadata form — always open when editable, readonly text otherwise (decision 18)
    const editable = canDo('editMetadata', s.adapter, s.caps, asset);
    let saveBtn = null;
    if (s.assetFields.length) {
      const form = new FieldForm(s.assetFields, {
        asset,
        values: asset.metadata,
        idPrefix: `${s.id}-af`,
        signal: s.ctrl.signal,
        readonly: !editable,
        warn: (...a) => console.warn(...a),
        onDirtyChange: () => this._syncSave(),
      });
      const notice = document.createElement('div');
      notice.className = 'td-media-picker__notice';
      notice.setAttribute('role', 'alert');
      notice.hidden = true;
      if (editable) {
        form.el.addEventListener('keydown', (ev) => this._onFormKey(ev));
        saveBtn = makeButton(t('save'), { variant: 'success', size: 'sm', icon: 'check', cls: 'td-media-picker__save' });
        saveBtn.addEventListener('click', () => { if (usable(saveBtn)) this._save(); });
      }
      box.append(form.el, notice);
      s.edit = { form, asset, notice, save: saveBtn, id: asset.id, editable };
    }
    // 4. facts
    const hr1 = document.createElement('hr');
    hr1.className = 'td-media-picker__divider';
    box.appendChild(hr1);
    const dl = document.createElement('dl');
    dl.className = 'td-media-picker__facts';
    // v0.132.0: the built-in rows (label without the colon, value a non-empty string) → the site's `detailFacts` hook
    const defaults = [];
    const row = (k, v) => {
      if (v === '' || v == null) return;
      defaults.push({ key: k, label: String(t(`meta.${k}`)), value: String(v) });
    };
    row('size', asset.byteSize ? formatFileSize(asset.byteSize) : '');
    row('dimensions', asset.width && asset.height ? t('meta.dimensionsValue', { w: asset.width, h: asset.height }) : '');
    row('type', [t(`kind.${asset.kind}`), asset.mimeType].filter(Boolean).join(' / '));
    row('date', this._dateTime(asset.createdAt));
    row('uploadedBy', asset.uploadedByLabel || '');
    if (asset.status !== 'ready') row('status', t(`status.${asset.status}`));
    const { facts, error } = resolveFactsHook(s.opts.detailFacts, asset, {
      defaults, formatSize: formatFileSize, formatDate: (iso) => this._dateTime(iso), now: Date.now(),
    });
    if (error !== undefined) this._hookError('detailFacts', error);
    for (const f of facts) {
      const r = document.createElement('div');
      r.className = 'td-media-picker__fact';
      const dt = document.createElement('dt');
      dt.textContent = `${f.label}:`;
      const dd = document.createElement('dd');
      dd.textContent = f.value;
      r.append(dt, dd);
      dl.appendChild(r);
    }
    box.appendChild(dl);
    // 5. actions: Tải về · Copy · Xoá · Lưu (each only when offered)
    const actions = document.createElement('div');
    actions.className = 'td-media-picker__detail-actions';
    if (canDo('downloadOriginal', s.adapter, s.caps, asset) && typeof s.adapter.download === 'function') {
      // v0.110.0 (dsuite 13/11, QĐ6): icon-only td-action-button, the label is its accessible name + tooltip
      const dlb = actionButton('download', t('download'), 'td-media-picker__download');
      dlb.addEventListener('click', () => {
        if (!usable(dlb)) return;
        dlb.setAttribute('loading', '');
        Promise.resolve(this._download(asset)).finally(() => dlb.removeAttribute('loading'));
      });
      actions.appendChild(dlb);
    }
    const copyUrl = canDo('copyLink', s.adapter, s.caps, asset) ? this._absoluteUrl(asset.urls.video || asset.urls.preview) : '';
    if (copyUrl) {
      const cp = /** @type {any} */ (document.createElement('td-copy'));
      cp.className = 'td-media-picker__copy';
      cp.setAttribute('size', 'sm');
      cp.setAttribute('label', t('copyLink'));
      cp.setAttribute('value', copyUrl);
      actions.appendChild(cp);
    }
    if (this._canEdit(asset)) {
      // v0.161.0 (ADR 0060): "Sửa ảnh" — icon-only like its neighbours (the label is the accessible name + tooltip)
      const eb = actionButton('edit', t('editImage'), 'td-media-picker__edit-image');
      eb.addEventListener('click', () => { if (usable(eb)) this._openEditor(asset.id, false); });
      actions.appendChild(eb);
    }
    if (canDo('delete', s.adapter, s.caps, asset) && typeof s.adapter.delete === 'function') {
      const del = actionButton('delete', t('delete'), 'td-media-picker__delete'); // tone danger (preset)
      del.addEventListener('click', () => { if (usable(del)) this._confirmDelete(asset); });
      actions.appendChild(del);
    }
    if (saveBtn) actions.appendChild(saveBtn);
    // v0.110.0 (QĐ6): three icons + "Lưu" fit every width — no "Thêm" overflow menu any more (`detailMore` label kept)
    if (actions.childNodes.length) {
      const hr2 = document.createElement('hr');
      hr2.className = 'td-media-picker__divider';
      box.append(hr2, actions);
    }
    if (s.blocked && s.blocked.id === asset.id) box.appendChild(this._blockedAlert(s.blocked.result));
    this._syncSave();
  }

  /**
   * @private v0.161.0 (decision 5): "Sửa ảnh" offered for this asset — the adapter has `createDerivative`, the session /
   * asset `editImage` flags allow it, a ready image that is not SVG / GIF, with a safe whole-image preview URL
   */
  _canEdit(asset) {
    const s = this._s;
    return !!asset && asset.status === 'ready' && editableKind(asset) && canDo('editImage', s.adapter, s.caps, asset)
      && typeof s.adapter.createDerivative === 'function' && !!safeMediaUrl(asset.urls && asset.urls.preview);
  }

  /**
   * @private v0.161.0 (decision 9): the `selection.aspectRatio` note of an image in the detail — known size off by more
   * than 1 % → "Ảnh chưa đúng tỉ lệ {ratio}" + "Cắt thành {ratio}" (when "Sửa ảnh" is offered); unknown size → "Chưa kiểm
   * được tỉ lệ"; matching / not an image / no ratio → null. Non-blocking: selection and "Chèn" are unchanged.
   * @returns {HTMLElement|null}
   */
  _ratioNote(asset) {
    const s = this._s;
    const r = s.opts.selection.aspectRatio;
    if (!r || asset.kind !== 'image') return null;
    const off = ratioOff(asset.width, asset.height, r);
    if (off === false) return null;
    const label = ratioLabel(r);
    const note = document.createElement('div');
    note.className = 'td-media-picker__ratio-note';
    note.setAttribute('data-state', off ? 'mismatch' : 'unknown');
    const text = document.createElement('p');
    text.className = 'td-media-picker__ratio-text';
    text.textContent = off ? this._t('ratioMismatch', { ratio: label }) : this._t('ratioUnknown');
    note.appendChild(text);
    if (off && this._canEdit(asset)) {
      const b = makeButton(this._t('cropToRatio', { ratio: label }), { size: 'sm', icon: 'crop', cls: 'td-media-picker__crop-to-ratio' });
      b.addEventListener('click', () => { if (usable(b)) this._openEditor(asset.id, true); });
      note.appendChild(b);
    }
    return note;
  }

  /** @private v0.161.0 (R1-3): usage drafts carrying `derivedFromAssetId` for the selected assets "Sửa ảnh" made */
  _provenance() {
    const s = this._s;
    if (!s || !s.derivedFrom.size) return undefined;
    const m = new Map();
    for (const id of s.model.ids) if (s.derivedFrom.has(id)) m.set(id, { derivedFromAssetId: s.derivedFrom.get(id) });
    return m;
  }

  /**
   * @private v0.161.0 (decisions 6-8, ADR 0060): open the image editor (image-edit-dialog.js, nested) on the asset in the
   * detail. A dirty metadata form is resolved first (the picker's discard confirmation). Its source is `urls.preview`
   * (the WHOLE image, as the crop step) through `safeMediaUrl`; "Lưu thành ảnh mới" runs `adapter.createDerivative`
   * inside the editor (busy, abortable, failure keeps it open with the user message only); a valid NEW image comes
   * back to `_onDerived`. `startWithRatio`: "Cắt thành {ratio}" (the caller's ratio preset selected).
   * @param {string} id @param {boolean} startWithRatio
   */
  async _openEditor(id, startWithRatio) {
    const s = this._s;
    if (!this._live(s) || s.editor || s.crop || s.gate || s.confirm) return;
    if (this._editBusy()) { // decision 8: the dirty metadata form first
      if (!(await this._confirmDiscard())) return;
      if (!this._live(s) || s.editor || s.crop || s.gate) return;
      this._dropEdit();
      this._renderDetail();
    }
    const asset = s.cache.getAsset(id);
    if (!asset || !this._canEdit(asset)) return;
    const src = /** @type {string} */ (safeMediaUrl(asset.urls.preview));
    const dim = (v) => (Number.isInteger(v) && v >= 1 && v <= 100000 ? v : undefined);
    const known = dim(asset.width) !== undefined && dim(asset.height) !== undefined;
    const ctrl = new AbortController();
    const step = { ctrl, sourceId: asset.id };
    s.editor = step;
    const labels = {};
    for (const k of Object.keys(IMAGE_EDIT_LABELS)) labels[k] = this._t(k);
    const normalize = (raw) => normalizeAsset(raw, { safeUrl: safeMediaUrl, metadataKeys: s.metaKeys });
    const opener = /** @type {HTMLElement|null} */ (s.els.detail.querySelector(startWithRatio
      ? '.td-media-picker__crop-to-ratio button' : '.td-media-picker__edit-image button'));
    let pending;
    try {
      pending = Promise.resolve(openImageEditDialog({
        themeRoot: s.root,
        src,
        alt: asset.defaultAltText || asset.name || '',
        naturalWidth: known ? asset.width : undefined,
        naturalHeight: known ? asset.height : undefined,
        ratio: s.opts.selection.aspectRatio || null,
        startWithRatio: startWithRatio === true,
        ...(s.minSize ? { minSize: s.minSize, minSizeMessage: this._sizeText('small'), minSizeUnknownMessage: this._sizeText('unknown') } : {}),
        labels,
        onSave: (edits, { signal }) => runCreateDerivative(s.adapter, {
          sourceAssetId: asset.id, edits, signal, ...(s.context !== undefined ? { context: s.context } : {}),
        }, {
          normalize,
          error: this._t('editError'),
          invalid: (why) => warnOnce(`edit-${why}`, `td-media-picker: adapter.createDerivative() must resolve a NEW image asset with integer width / height (${why}) — rejected.`),
        }),
        confirmDiscard: () => this._confirmDiscard(),
        signal: ctrl.signal,
        opener,
      }));
    } catch (err) {
      pending = Promise.reject(err);
    }
    pending.then((res) => {
      if (!this._live(s) || s.editor !== step) return;
      s.editor = null;
      if (res && res.status === 'created') this._onDerived(asset, /** @type {any} */ (res.asset));
    }, () => {
      if (!this._live(s) || s.editor !== step) return;
      s.editor = null;
      warnOnce('edit-dialog', 'td-media-picker: the image editor could not open.');
    });
  }

  /**
   * @private v0.161.0 (decision 7 + R1-2 / R1-3): a NEW image from "Sửa ảnh" — cached, its card first in the grid (an
   * id already shown is repainted in place: no duplicate), provenance recorded; selection: single → the new image (it
   * replaces the source); multiple → it replaces the source only when the source was selected (never appended); the
   * detail shows it; "Đã tạo ảnh mới" (live region + toast).
   * @param {import('../utils/media-picker-core.js').MediaAsset} source @param {import('../utils/media-picker-core.js').MediaAsset} asset
   */
  _onDerived(source, asset) {
    const s = this._s;
    s.cache.putAsset(asset);
    s.cache.invalidateLists();
    s.derivedFrom.set(asset.id, source.id);
    const existing = s.items.get(asset.id);
    if (existing) this._paintItem(existing, asset);
    else {
      const el = this._itemEl(asset);
      s.items.set(asset.id, el);
      const grid = s.els.grid;
      const first = [...s.items.values()].find((e) => e !== el && e.parentNode === grid) || null;
      grid.insertBefore(el, first);
      if (grid.hidden) this._showResults();
      this._thumbScan();
    }
    if (s.model.has(asset.id)) s.model.update(asset);
    if (!this._selectable(asset)) {
      if (s.mode === 'single' || s.model.has(source.id)) this._announce(this._lockText(asset));
    } else if (s.mode === 'single') {
      this._userChange(() => s.model.replace(asset));
    } else if (s.model.has(source.id)) {
      this._userChange(() => s.model.replaceAt(source.id, asset));
    }
    this._syncGrid();
    this._renderSelection();
    // the detail shows the new image (the result is a fresh snapshot: no extra get)
    this._dropEdit();
    s.req.detail.abort();
    s.detailId = asset.id;
    s.detailAuto = false;
    s.blocked = null;
    this._markViewing();
    this._setView('detail');
    this._renderDetail();
    if (this._isNarrow()) this._focusDetailHeading();
    else this._focus(/** @type {HTMLElement|null} */ (s.els.detail.querySelector('.td-media-picker__detail-name')));
    const msg = this._t('created');
    this._announce(msg);
    try { TdToast.success(msg, this._toastOptions()); } catch { /* ignore */ }
  }

  /** @private skeleton of the panel (dcms2 layout): square preview, name, two fields, facts */
  _detailSkeleton() {
    const wrap = document.createElement('div');
    wrap.className = 'td-media-picker__detail-skeleton';
    wrap.setAttribute('aria-hidden', 'true');
    const add = (cls) => {
      const d = document.createElement('div');
      d.className = cls;
      wrap.appendChild(d);
    };
    add('td-skeleton td-skeleton--rect td-media-picker__skeleton-thumb');
    add('td-skeleton td-skeleton--text td-media-picker__skeleton-short');
    add('td-skeleton td-skeleton--text');
    add('td-skeleton td-skeleton--text');
    add('td-skeleton td-skeleton--text td-skeleton--lines-3');
    return wrap;
  }

  /**
   * @private v0.159: stop + free every <video> under `box` (pause, drop the src, load() = abort the fetch / decoder)
   * @param {Element|null|undefined} box
   */
  _releaseVideo(box) {
    if (!box) return;
    for (const v of box.querySelectorAll('video')) {
      try { v.pause(); v.removeAttribute('src'); v.load(); } catch { /* ignore */ }
    }
  }

  /** @private an http(s) URL made absolute (copy link), '' when unsafe */
  _absoluteUrl(url) {
    const safe = safeMediaUrl(url);
    if (!safe) return '';
    try { return new URL(safe, document.baseURI).href; } catch { return ''; }
  }

  /** @private Save enabled only when the form is dirty and no save runs (decision 18) */
  _syncSave() {
    const s = this._s;
    const ed = s && s.edit;
    if (!ed || !ed.save) return;
    const saving = s.req.update.pending;
    ed.save.toggleAttribute('disabled', !ed.form.dirty && !saving);
    ed.save.toggleAttribute('loading', saving);
  }

  /**
   * @private Enter in a single-line text / url field = save (field scope only); Ctrl/Cmd+Enter anywhere in the form
   * (re-dispatched from the field wrapper by media-picker-fields.js) = save. Never a global Enter.
   */
  _onFormKey(ev) {
    if (ev.key !== 'Enter' || ev.isComposing || ev.altKey) return;
    const mod = isMac() ? ev.metaKey : ev.ctrlKey;
    const t = /** @type {Element} */ (ev.target);
    const singleLine = !ev.ctrlKey && !ev.metaKey && !ev.shiftKey && t instanceof HTMLInputElement
      && !!t.closest('td-input-field') && !!t.closest('.td-media-picker__field');
    if (!mod && !singleLine) return;
    ev.preventDefault();
    ev.stopPropagation();
    this._save();
  }

  /** @private the date-time text `DD/MM/YYYY HH:mm` (vi) through Intl in `locale` */
  _dateTime(iso) {
    if (typeof iso !== 'string' || !iso) return '';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    const locale = this._s.opts.locale || 'vi-VN';
    try {
      const fmt = new Intl.DateTimeFormat(locale, { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit',
        minute: '2-digit', hourCycle: 'h23' });
      if (/^vi\b/i.test(locale)) {
        const p = Object.fromEntries(fmt.formatToParts(d).map((x) => [x.type, x.value]));
        return `${p.day}/${p.month}/${p.year} ${p.hour}:${p.minute}`;
      }
      return fmt.format(d);
    } catch {
      return d.toISOString().slice(0, 16).replace('T', ' ');
    }
  }

  /** @private mobile "Quay lại" from the detail pane (gated when the form is dirty); focus back on the card */
  async _closeDetail() {
    const s = this._s;
    if (this._editBusy()) {
      if (!(await this._confirmDiscard())) return;
      if (!this._live(s)) return;
      this._dropEdit();
      this._renderDetail();
    }
    const id = s.detailId;
    this._setView('grid');
    const item = id ? s.items.get(id) : null;
    const open = item ? /** @type {HTMLElement} */ (item.querySelector('[data-td-media-open]')) : null;
    this._focus(open || this._searchInput() || s.els.dialog);
  }

  /** @private the form is dirty or a save is running */
  _editBusy() {
    const s = this._s;
    return !!s.edit && s.edit.editable && (s.edit.form.dirty || s.req.update.pending);
  }

  /** @private drop the form state of the current detail (abort a running save / reload / option loads) */
  _dropEdit() {
    const s = this._s;
    s.req.update.abort();
    s.req.reload.abort();
    if (s.edit) {
      try { s.edit.form.destroy(); } catch { /* ignore */ }
      s.edit = null;
    }
  }

  /** @private explicit save (no autosave) */
  _save() {
    const s = this._s;
    const ed = s.edit;
    if (!ed || !ed.editable || s.req.update.pending || !ed.form.dirty) return;
    ed.form.clearErrors();
    ed.notice.hidden = true;
    ed.notice.replaceChildren();
    const fields = ed.form.values();
    const patch = { fields };
    if (ed.asset.version !== undefined) patch.version = ed.asset.version;
    const id = ed.id;
    const run = s.req.update.run((signal) => s.adapter.update(id, patch, { context: s.context, signal }));
    this._syncSave();
    run.then((r) => {
      if (r.stale || !this._live(s) || s.edit !== ed) return;
      this._syncSave();
      if ('error' in r) {
        const n = normalizeError(r.error, null, { operation: 'update' });
        if (!n) return;
        this._emit('operation-error', { operation: 'update', code: n.code, retryable: n.retryable });
        if (n.code === 'conflict') {
          this._editNotice(n.userMessage || this._t('conflict'), true);
        } else if (n.fieldErrors.size) {
          ed.form.applyErrors(n);
          if (n.userMessage) this._editNotice(n.userMessage, false);
        } else {
          this._editNotice(n.userMessage || this._t(`error.${n.code}`), false);
        }
        return;
      }
      const asset = normalizeAsset(r.value, { safeUrl: safeMediaUrl, metadataKeys: s.metaKeys });
      if (!asset || asset.id !== id) {
        this._editNotice(this._t('error.server'), false);
        return;
      }
      s.cache.invalidateLists();
      ed.form.snapshot(); // clean now — the re-render below rebuilds the form from the saved values
      this._applyFreshAsset(asset);
      const msg = this._t('saved');
      this._announce(msg);
      try { TdToast.success(msg, this._toastOptions()); } catch { /* ignore */ }
      this._emit('asset-change', { operation: 'update', asset });
      this._loadFacets();
      // v0.110.0 `loadMore`: the card is repainted in place (above); a list reload would drop the appended pages
      if (!s.lm) this._loadPage('reload', { keepGrid: true });
    });
  }

  /** @private alert text in the form; `reload` → "Tải lại" (conflict) */
  _editNotice(text, reload) {
    const s = this._s;
    const ed = s.edit;
    ed.notice.replaceChildren();
    const p = document.createElement('p');
    p.textContent = text;
    ed.notice.appendChild(p);
    if (reload) {
      const b = makeButton(this._t('reload'), { size: 'sm', cls: 'td-media-picker__reload' });
      b.addEventListener('click', () => {
        if (!usable(b)) return;
        s.req.reload.run((signal) => s.adapter.get(ed.id, { context: s.context, signal })).then((r) => {
          if (r.stale || !this._live(s) || s.edit !== ed) return;
          if ('error' in r) {
            const n = normalizeError(r.error, null, { operation: 'get' });
            if (n) {
              this._emit('operation-error', { operation: 'get', code: n.code, retryable: n.retryable });
              this._editNotice(n.userMessage || this._t(`error.${n.code}`), true);
            }
            return;
          }
          const asset = normalizeAsset(r.value, { safeUrl: safeMediaUrl, metadataKeys: s.metaKeys });
          if (!asset || asset.id !== ed.id) return;
          s.cache.putAsset(asset);
          ed.asset = asset;
          ed.form.setValues(asset.metadata, asset); // overwritten only now; visibleWhen sees the new asset (impl review #3)
          ed.form.snapshot();
          ed.notice.hidden = true;
          ed.notice.replaceChildren();
          const item = s.items.get(asset.id);
          if (item) this._paintItem(item, asset);
          if (s.model.has(asset.id)) {
            s.model.update(asset);
            this._dropIneligible(asset); // v0.117.0 (QĐ3)
          }
        });
      });
      ed.notice.appendChild(b);
    }
    ed.notice.hidden = false;
  }

  // --- delete (decision 24) ---

  /** @private the delete slot of one asset */
  _delSlot(id) {
    const s = this._s;
    let r = s.del.get(id);
    if (!r) {
      r = new LatestRequest();
      s.del.set(id, r);
    }
    return r;
  }

  /** @private "Xoá": TdModal.confirm (text message) → adapter.delete inside onConfirm (the dialog stays busy) */
  _confirmDelete(asset) {
    const s = this._s;
    const t = (k, p) => this._t(k, p);
    const name = asset.name || asset.id;
    const done = TdModal.confirm({
      themeRoot: s.root,
      title: t('deleteTitle'),
      message: t('deleteMessage', { name }), // TEXT (never messageHtml): a name like <b>x</b> shows literally
      confirmText: t('deleteConfirm'),
      cancelText: t('deleteCancel'),
      confirmVariant: 'danger',
      onConfirm: () => this._runDelete(asset), // never rejects (a rejection would be logged raw by TdModal)
    });
    const top = TdModalStackManager.stack[TdModalStackManager.stack.length - 1];
    s.deleteConfirmId = top ? top.id : null;
    done.then(() => {
      if (this._s !== s) return;
      s.deleteConfirmId = null;
      // TdModal returns focus to its opener; when the detail re-rendered while the confirm was open (a late `get`),
      // that node is gone and the focus fell back to the dialog → put it on the panel's (new) "Xoá" instead
      if (!this._live(s) || !s.handle.layer.isTop()) return;
      const a = document.activeElement;
      if (a && a !== s.els.dialog && a !== document.body && s.els.dialog.contains(a)) return;
      if (s.detailId !== asset.id) return; // deleted: _onDeleted focuses the results heading
      const del = s.els.detail.querySelector('.td-media-picker__delete button');
      if (del instanceof HTMLElement) this._focus(del);
    });
  }

  /** @private @returns {Promise<void>} never rejects */
  _runDelete(asset) {
    const s = this._s;
    const id = asset.id;
    if (!this._live(s)) return Promise.resolve();
    const slot = this._delSlot(id);
    return slot.run((signal) => s.adapter.delete(id, { context: s.context, signal })).then((r) => {
      if (r.stale || !this._live(s)) return;
      if ('error' in r) {
        this._actionError('delete', r.error);
        return;
      }
      let res;
      try {
        res = normalizeDeleteResult(r.value, id);
      } catch (err) {
        this._actionError('delete', err);
        return;
      }
      if (res.status === 'deleted') this._onDeleted(asset);
      else this._onBlocked(id, res);
    }).catch(() => {});
  }

  /** @private a one-shot action failed (delete / download): operation-error + a toast with the curated text only */
  _actionError(operation, err, text) {
    const n = normalizeError(err, null, { operation });
    if (!n) return; // aborted: silent
    this._emit('operation-error', { operation, code: n.code, retryable: n.retryable });
    const msg = text || n.userMessage || this._t(`error.${n.code}`);
    this._announce(msg);
    try { TdToast.error(msg, this._toastOptions(5000)); } catch { /* ignore */ }
  }

  /** @private `deleted` → out of the selection, caches dropped, the CURRENT page reloaded, the detail empty */
  _onDeleted(asset) {
    const s = this._s;
    const id = asset.id;
    this._userChange(() => s.model.remove(id));
    s.cache.invalidateLists();
    if (s.detailId === id) {
      this._dropEdit();
      s.detailId = null;
      s.blocked = null;
      this._setView('grid');
      this._renderDetail();
    }
    const item = s.items.get(id);
    if (item) {
      if (s.thumbs) s.thumbs.release(item); // v0.111.0 (C12): an in-place delete cancels the card's load first
      item.remove();
      s.items.delete(id);
    }
    const msg = this._t('deleted', { name: asset.name || id });
    this._announce(msg);
    try { TdToast.success(msg, this._toastOptions()); } catch { /* ignore */ }
    this._emit('asset-change', { operation: 'delete', id });
    this._loadFacets({ fresh: true });
    if (s.lm && s.items.size) {
      // v0.110.0 `loadMore`: the card leaves in place, the total −1, NO reload (the scroll position stays)
      if (item && s.lmTotal !== undefined && s.lmTotal > 0) s.lmTotal -= 1;
      // Codex impl r1: keep the transport's total in step too (pages: hasNext / pageCount read it)
      if (item && s.pages && Number.isInteger(s.pages.total) && s.pages.total > 0) s.pages.total -= 1;
      this._syncGrid();
      this._renderPager();
      this._autoPreview({ items: [...s.items.keys()].map((k) => ({ id: k })) });
      this._lmRecheck();
    } else if (s.lm) {
      this._loadPage('reload', { reset: true, keepGrid: true }); // the last card shown went: start over
    } else {
      this._loadPage('reload', { keepGrid: true, stepBack: true });
    }
    requestAnimationFrame(() => { if (this._live(s) && s.handle.layer.isTop()) this._focus(s.els.heading); });
  }

  /** @private `blocked` → a warning alert in the detail panel (removed when the asset changes) */
  _onBlocked(id, result) {
    const s = this._s;
    s.blocked = { id, result };
    if (s.detailId === id) {
      const old = s.els.detail.querySelector('.td-media-picker__blocked');
      const al = this._blockedAlert(result);
      if (old) old.replaceWith(al);
      else s.els.detail.appendChild(al);
    }
    this._announce(this._t('blockedText', { n: result.usageCount }));
  }

  /** @private the "Không xoá được" alert: count + up to 20 usages (links through safeLinkUrl) + "… và k nơi khác" */
  _blockedAlert(result) {
    const t = (k, p) => this._t(k, p);
    const al = document.createElement('td-alert');
    al.className = 'td-media-picker__blocked';
    al.setAttribute('variant', 'warning');
    al.setAttribute('heading', t('blockedHeading'));
    const p = document.createElement('p');
    p.textContent = t('blockedText', { n: result.usageCount });
    al.appendChild(p);
    const shown = result.usages.slice(0, USAGES_SHOWN);
    // usageCount ≥ usages.length (normalizeDeleteResult): everything not rendered is "… và k nơi khác", also when the
    // server sent a count without any summaries
    const remainder = Math.max(0, result.usageCount - shown.length);
    if (shown.length || remainder > 0) {
      const ul = document.createElement('ul');
      ul.className = 'td-media-picker__usages';
      for (const u of shown) {
        const li = document.createElement('li');
        const href = u.href ? safeLinkUrl(u.href) : '';
        let label;
        if (href) {
          label = document.createElement('a');
          label.href = href;
          label.target = '_blank';
          label.rel = 'noopener noreferrer';
        } else {
          label = document.createElement('span');
        }
        label.className = 'td-media-picker__usage';
        label.textContent = u.label;
        li.appendChild(label);
        if (u.kind) {
          const k = document.createElement('span');
          k.className = 'td-media-picker__usage-kind';
          k.textContent = ` (${u.kind})`;
          li.appendChild(k);
        }
        ul.appendChild(li);
      }
      if (remainder > 0) {
        const li = document.createElement('li');
        li.className = 'td-media-picker__usage-more';
        li.textContent = t('blockedMore', { k: remainder });
        ul.appendChild(li);
      }
      al.appendChild(ul);
    }
    return al;
  }

  // --- download (decision 25) ---

  /** @private @returns {Promise<void>} never rejects */
  _download(asset) {
    const s = this._s;
    const id = asset.id;
    if (!this._live(s)) return Promise.resolve();
    return s.req.download.run((signal) => s.adapter.download(id, { rendition: 'original', context: s.context, signal })).then((r) => {
      if (r.stale || !this._live(s)) return;
      if ('error' in r) {
        this._actionError('download', r.error);
        return;
      }
      let res;
      try {
        res = normalizeDownloadResult(r.value, { safeUrl: safeMediaUrl, now: Date.now(), fallbackName: asset.name || id });
      } catch (err) {
        const expired = !!err && /** @type {any} */ (err).code === 'expired';
        this._actionError('download', expired ? Object.assign(new Error('expired'), { code: 'server' }) : err,
          expired ? this._t('downloadExpired') : '');
        return;
      }
      this._saveFile(res);
    }).catch(() => {});
  }

  /**
   * @private A temporary `<a download>` clicked once, then removed — never a navigation of this page, never a blob in a
   * tab / window.open (a text/html blob would run under the site's origin).
   */
  _saveFile(res) {
    const s = this._s;
    const a = document.createElement('a');
    a.className = 'td-media-picker__download-link';
    a.hidden = true;
    a.rel = 'noopener noreferrer';
    a.download = res.filename;
    let blobUrl = '';
    if (res.kind === 'blob') {
      if (!(res.blob instanceof Blob)) return;
      blobUrl = URL.createObjectURL(res.blob);
      s.blobUrls.add(blobUrl);
      a.href = blobUrl; // same origin: the browser honours `download`
    } else {
      a.href = res.url;
      let cross = true;
      try { cross = new URL(res.url, document.baseURI).origin !== location.origin; } catch { cross = true; }
      if (cross) a.target = '_blank'; // `download` is ignored cross-origin: a new tab, never this page
    }
    s.els.dialog.appendChild(a);
    try { a.click(); } finally { a.remove(); }
    if (blobUrl) {
      setTimeout(() => {
        URL.revokeObjectURL(blobUrl);
        s.blobUrls.delete(blobUrl);
      }, 0);
    }
  }

  // --- finish gate (decision 12) ---

  /** @private something would be lost by finishing now */
  _dirty() {
    const s = this._s;
    let uploading = false;
    try { uploading = !!s.upload && s.upload.busy(); } catch { uploading = false; }
    // v0.95.0: files dropped into the grid upload in the background — closing never asks for them
    return this._editBusy() || uploading;
  }

  /** @private the picker's own discard confirmation; one at a time (a second request while it is open → false) */
  _confirmDiscard() {
    const s = this._s;
    if (s.confirm) return Promise.resolve(false);
    const c = openDiscardConfirm((k) => this._t(k), s.root);
    s.confirm = c;
    return c.promise.then((ok) => {
      if (s.confirm === c) s.confirm = null;
      return ok && this._live(s);
    });
  }

  /**
   * @private The ONE finish gate for ×, "Đóng", Escape and "Chèn": clean → finish now; dirty → confirmation; yes →
   * abort everything and finish with the REQUESTED kind (selection as of the consent).
   * @param {'confirm'|'cancel'} kind
   * @param {string} reason
   */
  async _requestFinish(kind, reason) {
    const s = this._s;
    // s.crop: the crop step is open over the picker — its own Quay lại / Chèn decide (no double finish, decision 24)
    if (!s || this._settled || s.confirm || s.crop || s.editor) return; // v0.161.0: the image editor decides too
    if (s.gate && kind === 'confirm') return; // v0.117.0 (QĐ4): one `beforeApply` call at a time (a cancel still closes)
    if (kind === 'confirm' && s.model.size === 0) {
      this._announce(this._t('selectFirst'));
      return;
    }
    if (this._dirty()) {
      const ok = await this._confirmDiscard();
      if (!ok || !this._live(s)) return;
      if (kind === 'confirm' && s.model.size === 0) {
        this._announce(this._t('selectFirst'));
        return;
      }
    }
    if (s.crop) return; // opened while the discard confirmation was answered (cannot happen through the UI)
    // v0.117.0 (QĐ3): the final eligibility guard — no refresh path may confirm an asset below minSize
    if (kind === 'confirm' && this._ineligibleSelected()) {
      for (const a of s.model.assets) this._dropIneligible(a);
      return;
    }
    const cropAsset = kind === 'confirm' ? this._cropTarget() : null;
    if (cropAsset && !this._cropMatches(cropAsset)) {
      this._openCrop(cropAsset);
      return;
    }
    const outcome = kind === 'confirm' ? buildOutcome(s.model, this._provenance()) : cancelledOutcome(/** @type {any} */ (reason));
    if (kind === 'confirm' && typeof s.opts.beforeApply === 'function') {
      this._gateConfirm(outcome);
      return;
    }
    this._teardown(outcome, false);
  }

  /** @private v0.117.0 (QĐ4): the texts of a failed `beforeApply` */
  _gateTexts() {
    return { rejected: this._t('applyRejected'), failed: this._t('applyFailed') };
  }

  /**
   * @private v0.117.0 (QĐ4): "Chèn" without a crop step, `beforeApply` given — the ONE call: "Chèn" loading, the dialog
   * `aria-busy`, the toolbar / results / detail / selection bar `inert` (selection, filters, upload, detail edits
   * locked; × / Đóng / Back / Escape / close() still work and abort it). Success → the normal teardown with THIS
   * outcome; otherwise unlocked again + the message (live region + toast); aborted → silent.
   */
  _gateConfirm(outcome) {
    const s = this._s;
    const ctrl = new AbortController();
    const gate = { ctrl };
    s.gate = gate;
    if (s.initial) s.initial.invalidate();
    this._gateLock(true);
    runBeforeApply(s.opts.beforeApply, outcome.selection, ctrl.signal, this._gateTexts()).then((r) => {
      if (!this._live(s) || s.gate !== gate) return; // closed / aborted meanwhile: a late result is dropped
      s.gate = null;
      if (r.ok && !this._ineligibleSelected()) {
        this._teardown(outcome, false);
        return;
      }
      this._gateLock(false);
      if (r.message) {
        this._announce(r.message);
        try { TdToast.error(r.message, this._toastOptions(5000)); } catch { /* ignore */ }
      }
    });
  }

  /** @private v0.117.0 (QĐ3): a selected asset below minSize (its current snapshot), or null (also without minSize) */
  _ineligibleSelected() {
    const s = this._s;
    if (!s || !s.minSize) return null;
    return s.model.assets.find((a) => this._sizeReason(a)) || null;
  }

  /** @private v0.117.0 (QĐ3): the crop step's asset is no longer selected / eligible → that asset, else null */
/**
   * @private v0.129.0: does `asset` already have the locked ratio, so the crop step is skipped (the whole image is used,
   * `usage.crop = null`)? Only a box / pan step with a locked `aspectRatio`, no focal tool, no stored `crop.initial` of
   * this asset, `crop.skipWhenMatching` not false, and known `width` / `height` within one pixel of the ratio.
   * @param {import('../utils/media-picker-core.js').MediaAsset} asset
   */
  _cropMatches(asset) {
    const s = this._s;
    const cfg = s.opts.cropResolved;
    if (!cfg || cfg.mode === 'focal' || cfg.allowFocalPoint || cfg.skipWhenMatching === false) return false;
    const r = cfg.aspectRatio;
    if (typeof r !== 'number' || !(r > 0)) return false;
    const pre = s.opts.selection.initialIds;
    if (cfg.initial && pre.length === 1 && pre[0] === asset.id) return false; // reopening a stored crop
    const W = asset.width;
    const H = asset.height;
    if (!Number.isInteger(W) || !Number.isInteger(H) || W < 1 || H < 1) return false;
    return Math.abs(W - H * r) <= 1 || Math.abs(H - W / r) <= 1;
  }

  _cropIneligible(asset) {
    const s = this._s;
    if (!s || !s.minSize) return null;
    if (!s.model.has(asset.id)) return s.cache.getAsset(asset.id) || asset;
    return this._ineligibleSelected();
  }

  /**
   * @private v0.117.0 (QĐ3, impl review ISSUE-3): a fresh snapshot made a SELECTED asset ineligible → deselect it (grid,
   * footer, count, `selection-change`), abort a running `beforeApply` / close the crop step, announce the reason.
   * No minSize / not selected / still eligible → false (nothing done).
   */
  _dropIneligible(asset) {
    const s = this._s;
    if (!s || !s.minSize || !asset || !s.model.has(asset.id) || !this._sizeReason(asset)) return false;
    this._abortGate();
    if (s.crop) s.crop.ctrl.abort();
    this._userChange(() => s.model.remove(asset.id));
    this._announce(this._lockText(asset));
    return true;
  }

  /** @private v0.117.0 (QĐ4): abort the running `beforeApply` call (no-op when none) and unlock the picker */
  _abortGate() {
    const s = this._s;
    if (!s || !s.gate) return;
    const g = s.gate;
    s.gate = null;
    g.ctrl.abort();
    if (this._live(s)) this._gateLock(false);
  }

  /** @private v0.117.0 (QĐ4): lock / unlock the picker surface around a `beforeApply` call */
  _gateLock(on) {
    const s = this._s;
    const e = s.els;
    for (const el of [e.toolbar, e.results, e.detail, e.selbar]) if (el) el.toggleAttribute('inert', on);
    e.confirm.toggleAttribute('loading', on);
    if (on) e.dialog.setAttribute('aria-busy', 'true');
    else e.dialog.removeAttribute('aria-busy');
  }

  // --- crop step (v0.35 decisions 23-26) ---

  /**
   * @private The asset "Chèn" must crop first: `crop` resolved (single mode only — resolveOptions drops it for
   * multiple), exactly one selected asset, `kind === 'image'`. Video / file → null (finish now, crop null).
   * @returns {import('../utils/media-picker-core.js').MediaAsset|null}
   */
  _cropTarget() {
    const s = this._s;
    if (!s.opts.cropResolved || s.mode !== 'single' || s.model.size !== 1) return null;
    const asset = s.model.assets[0];
    return asset && asset.kind === 'image' ? asset : null;
  }

  /**
   * @private Open the crop step: the shared crop dialog (crop-dialog.js), nested over the picker. Its source is the
   * asset's `urls.preview` (adapter contract: the WHOLE, uncropped image, any size) through `safeMediaUrl`; the
   * original size comes from `asset.width/height` when both are positive integers (then `pixels` is filled and a
   * preview of another ratio fails closed in the dialog: Chèn locked). No safe preview URL → fail closed: the crop step
   * does not open, the picker stays open (selection kept) and its live region says so — never a finish without the
   * crop the app asked for. Quay lại / Escape / × → back to the picker, focus on "Chèn". Applied → the ONE end path with
   * `usage.crop` (whole image → null, already by the dialog) + `usage.focalPoint` (only with `allowFocalPoint`).
   * v0.113.0: `cropResolved.mode === 'focal'` → the dialog in focal mode from `cropResolved.focalPoint`, title `focalTitle`;
   * the outcome is `{ crop: null, focalPoint }`.
   * v0.119.0: `crop.initial` / the box-mode `crop.focalPoint` seed the dialog only while `asset` is the single
   * preselected asset of this open (QĐ1); `presets` / `ratioLabel` / `focalPointOptional` pass through (QĐ2 / QĐ3);
   * `output: 'new-asset'` (QĐ4) runs `adapter.createCropDerivative` inside the dialog's apply gate, then `beforeApply`
   * on the provisional swapped selection; only a fully approved gate caches the derived asset and swaps it in.
   * @param {import('../utils/media-picker-core.js').MediaAsset} asset
   */
  _openCrop(asset) {
    const s = this._s;
    if (!this._live(s) || s.crop) return;
    const cfg = s.opts.cropResolved;
    const focal = cfg.mode === 'focal';
    const src = safeMediaUrl(asset.urls && asset.urls.preview);
    if (!src) {
      this._announce(this._t('cropUnavailable'));
      return;
    }
    const dim = (v) => (Number.isInteger(v) && v >= 1 && v <= 100000 ? v : undefined);
    const naturalWidth = dim(asset.width);
    const naturalHeight = dim(asset.height);
    const known = naturalWidth !== undefined && naturalHeight !== undefined;
    const ctrl = new AbortController();
    /**
     * @type {{ ctrl: AbortController, outcome?: object, derived?: object }} `outcome`: the one `beforeApply` approved
     * (v0.117.0); `derived`: v0.119.0 the approved derivative (cached + swapped in only after the gate succeeded)
     */
    const step = { ctrl };
    s.crop = step;
    // v0.113.0 (QĐ3 / QĐ4b): the focal mode never yields a crop, whatever the dialog returns
    const usageOf = (res) => ({ crop: focal ? null : res.crop || null, focalPoint: cfg.allowFocalPoint ? (res.focalPoint || null) : null,
      // v0.161.0 (R1-3): an asset "Sửa ảnh" made in this open keeps its provenance (absent otherwise: the v0.160 usage)
      ...(s.derivedFrom.has(asset.id) ? { derivedFromAssetId: s.derivedFrom.get(asset.id) } : {}) });
    // v0.119.0 (QĐ1): the stored crop / focal belong to the single preselected asset of this open only
    const pre = s.opts.selection.initialIds;
    const own = pre.length === 1 && pre[0] === asset.id;
    const startFocal = focal ? (cfg.focalPoint ? { ...cfg.focalPoint } : null) // v0.113.0 QĐ3b: unchanged
      : own && cfg.allowFocalPoint && cfg.focalPoint ? { ...cfg.focalPoint } : null;
    // v0.119.0 (QĐ4): resolveOptions keeps `output` only with a box / pan step and the adapter method
    const derive = !focal && cfg.output === 'new-asset';
    const hook = typeof s.opts.beforeApply === 'function' ? s.opts.beforeApply : null;
    /** v0.119.0 (QĐ4): the gate — derivative (provisional) → `beforeApply` on the swapped selection → ok */
    const onApply = (res, { signal }) => {
      const bad = this._cropIneligible(asset);
      if (bad) return Promise.resolve({ ok: false, message: this._lockText(bad) });
      // v0.128.0: the whole image with no focal point keeps the source (no duplicate derivative) — the metadata branch
      if (!derive || (!res.crop && !res.focalPoint)) {
        const outcome = buildOutcome(s.model, new Map([[asset.id, usageOf(res)]]));
        if (!hook) { // only reachable with `derive` (the gate is wired for a hook OR a derivative)
          if (s.crop === step) step.outcome = outcome;
          return Promise.resolve({ ok: true });
        }
        return runBeforeApply(hook, outcome.selection, signal, this._gateTexts()).then((r) => {
          if (r.ok && s.crop === step) step.outcome = outcome;
          return r;
        });
      }
      const normalize = (raw) => normalizeAsset(raw, { safeUrl: safeMediaUrl, metadataKeys: s.metaKeys });
      return runCropDerivative(s.opts.adapter, cropDerivativePayload(asset.id, res, signal),
        { normalize, error: this._t('cropDerivativeError') }).then((d) => {
        if (!d.ok) return d;
        if (signal.aborted || s.crop !== step) return { ok: false, aborted: true };
        const derived = d.asset;
        // provisional: the live selection / cache stay on the source until the whole gate succeeds
        const outcome = buildOutcome({ assets: swapAssets(s.model.assets, asset.id, derived) }, new Map([[derived.id, {
          crop: null, focalPoint: null, derivedFromAssetId: asset.id,
        }]]));
        const approve = () => {
          if (s.crop === step) { step.outcome = outcome; step.derived = derived; }
          return { ok: true };
        };
        if (!hook) return approve();
        return runBeforeApply(hook, outcome.selection, signal, this._gateTexts()).then((r) => (r.ok ? approve() : r));
      });
    };
    const opener = /** @type {HTMLElement|null} */ (s.els.confirm.querySelector('button')) || s.els.confirm;
    let pending;
    try {
      pending = Promise.resolve(openCropDialog({
        themeRoot: s.root,
        src,
        alt: asset.defaultAltText || asset.name || '',
        naturalWidth: known ? naturalWidth : undefined,
        naturalHeight: known ? naturalHeight : undefined,
        aspectRatio: cfg.aspectRatio,
        mode: cfg.mode, // v0.75.0: resolved ('box' | 'pan'); v0.113.0 'focal' (no frame, only the focal point)
        shape: cfg.shape,
        crop: own && cfg.initial && !focal ? { ...cfg.initial } : null, // v0.119.0 (QĐ1): the stored crop, same asset only
        focalPoint: startFocal,
        allowFocalPoint: cfg.allowFocalPoint,
        // v0.119.0 (QĐ2 / QĐ3): only a set value reaches the dialog
        ...(cfg.focalPointOptional ? { focalPointOptional: true } : {}), // v0.120.0 (QĐ7b): focal mode too
        ...(cfg.presets && !focal ? { presets: cfg.presets.map((p) => ({ ...p })) } : {}),
        ...(cfg.ratioLabel && !focal ? { ratioLabel: cfg.ratioLabel } : {}),
        // v0.146.0: the ratio previews strip of the focal step only (resolveOptions already cleaned the items)
        ...(focal && s.opts.focalPreviews ? { focalPreviews: s.opts.focalPreviews.map((p) => ({ ...p })) } : {}),
        title: this._t(focal ? 'focalTitle' : 'cropTitle'),
        confirmLabel: this._t('cropConfirm'),
        cancelLabel: this._t('cropBack'),
        nested: true,
        signal: ctrl.signal,
        opener,
        // v0.117.0 (QĐ3): the crop itself must meet `selection.minSize` (the dialog keeps "Áp dụng" disabled below it)
        ...(s.minSize && !focal ? { minSize: s.minSize, minSizeMessage: this._sizeText('small') } : {}),
        // v0.117.0 (QĐ4): `beforeApply` runs inside the crop step, on its "Áp dụng", with the exact final selection;
        // v0.119.0 (QĐ4): so does the derivative of `crop.output: 'new-asset'` (before `beforeApply`)
        ...(hook || derive ? { onApply } : {}),
        ...(derive ? { busyMessage: this._t('cropDerivativeBusy') } : {}),
      }));
    } catch (err) {
      pending = Promise.reject(err);
    }
    pending.then((res) => {
      if (!this._live(s) || s.crop !== step) return;
      s.crop = null;
      if (res && res.status === 'applied') {
        const bad = this._cropIneligible(asset); // v0.117.0 (QĐ3): the final guard (a refresh during the crop step)
        if (bad) {
          this._announce(this._lockText(bad));
          this._focusButton(s.els.confirm);
          return;
        }
        // v0.119.0 (QĐ4): the gate succeeded — NOW cache the derived asset and commit the swap
        if (step.derived) {
          s.cache.putAsset(step.derived);
          s.model.swap(asset.id, step.derived);
        }
        // v0.117.0 (QĐ4): with `beforeApply`, the outcome it approved (the dialog resolves `applied` only after that)
        const outcome = step.outcome || buildOutcome(s.model, new Map([[asset.id, usageOf(res)]]));
        this._teardown(/** @type {any} */ (outcome), false);
        return;
      }
      this._focusButton(s.els.confirm); // Quay lại / Escape / ×: the selection is kept
    }, () => {
      if (!this._live(s) || s.crop !== step) return;
      s.crop = null;
      warnOnce('crop-dialog', 'td-media-picker: the crop dialog could not open.');
      this._announce(this._t('cropUnavailable'));
      this._focusButton(s.els.confirm);
    });
  }

  /**
   * @private Escape on the picker layer (popups / nested dialogs handle theirs): clears a non-empty search first; then
   * (v0.66.0) leaves the collection; else closes
   */
  _onEscape() {
    const s = this._s;
    if (!s || this._settled) return;
    const f = s.els.search;
    if (f && f.contains(document.activeElement) && String(f.getValue?.() ?? '')) {
      f.setValue('');
      s.debounce.cancel();
      this._applyQuery('');
      return;
    }
    if (s.collection) { // v0.66.0 (K8, decision 8): inside a collection Escape goes back, never closes
      this._leaveCollection();
      return;
    }
    this._requestFinish('cancel', 'escape');
  }

  /**
   * @private The single end path (idempotent): abort every request / upload / option load, close the confirmations
   * of THIS picker, release the layer (now when `immediate`, else after the exit transition), settle once, emit.
   * @param {import('../utils/media-picker-core.js').PickerOutcome} outcome
   * @param {boolean} immediate
   */
  _teardown(outcome, immediate) {
    if (this._settled) return;
    this._settled = true;
    this._open = false;
    if (active === this) active = null;
    const s = this._s;
    if (s) {
      for (const r of Object.values(s.req)) r.abort();
      for (const r of s.del.values()) r.abort();
      if (s.initial) s.initial.invalidate();
      s.debounce.cancel();
      s.ctrl.abort();
      // v0.111.0: this open's surfaces end (loads / timers / observers); the page-wide broker lives on
      for (const l of [s.thumbs, s.thumbsDetail]) { if (l) { try { l.destroy(); } catch { /* ignore */ } } }
      s.thumbs = null;
      s.thumbsDetail = null;
      // v0.95.0: the slot pool is page-wide (never closed). The dialog's queue cancels in two phases (its waiters first,
      // then its running uploads): a freed slot can only start a background (grid) upload, never a dialog file.
      if (s.upload) { try { s.upload.destroy(); } catch { /* ignore */ } s.upload = null; }
      // v0.95.0: the grid drop only DETACHES — its files go on uploading in the background store
      if (s.drop) { try { s.drop.destroy(); } catch { /* ignore */ } s.drop = null; }
      s.uploadSlots = null;
      if (s.filterSheet) { try { s.filterSheet.destroy(); } catch { /* ignore */ } s.filterSheet = null; }
      if (s.crop) { const c = s.crop; s.crop = null; c.ctrl.abort(); } // v0.35 decision 25: the crop step closes too
      if (s.editor) { const ed = s.editor; s.editor = null; ed.ctrl.abort(); } // v0.161.0: so does the image editor
      if (s.gate) { const g = s.gate; s.gate = null; g.ctrl.abort(); } // v0.117.0 (QĐ4): a running beforeApply is aborted
      if (s.edit) { try { s.edit.form.destroy(); } catch { /* ignore */ } s.edit = null; }
      for (const c of s.facets.values()) { try { c.destroy(); } catch { /* ignore */ } }
      for (const u of s.blobUrls) { try { URL.revokeObjectURL(u); } catch { /* ignore */ } }
      s.blobUrls.clear();
      if (s.confirm) {
        const c = s.confirm;
        s.confirm = null;
        try { TdModal.closeById(c.id); } catch { /* ignore */ }
      }
      if (s.deleteConfirmId) {
        const did = s.deleteConfirmId;
        s.deleteConfirmId = null;
        try { TdModal.closeById(did); } catch { /* ignore */ }
      }
      this._releaseVideo(s.els && s.els.detail); // v0.159: close / disconnect stop the detail video
      s.cache.clear();
      const handle = s.handle;
      const jsOwned = !!this._jsOwned;
      if (immediate) {
        handle.release();
      } else {
        const reason = outcome.status === 'cancelled' ? outcome.reason : 'confirm';
        handle.close(reason).then(() => {
          if (jsOwned && this.isConnected && !this._open) this.remove();
        });
      }
    }
    const resolve = this._resolve;
    this._resolve = null;
    if (outcome.status === 'selected') this._emit('confirm', { selection: outcome.selection });
    else this._emit('cancel', { reason: outcome.reason });
    if (resolve) resolve(outcome);
    if (immediate && this._jsOwned && this.isConnected) this.remove();
  }

  // --- focus / announce ---

  /** @private initial focus: search → first opener → dialog */
  _initialFocus() {
    const s = this._s;
    const activeEl = document.activeElement;
    if (activeEl && activeEl !== s.els.dialog && s.root.contains(activeEl)) return; // the user moved on
    if (s.handle && !s.handle.layer.isTop()) return;
    const first = /** @type {HTMLElement|null} */ (s.els.grid.querySelector('[data-td-media-open]'));
    this._focus(this._searchInput() || first || s.els.dialog);
  }

  /** @private */
  _focus(el) {
    if (!el || typeof el.focus !== 'function') return;
    try { el.focus({ preventScroll: true }); } catch { /* ignore */ }
  }

  /** @private focus the inner control of a td-button host */
  _focusButton(b) {
    if (!b) return;
    this._focus(/** @type {HTMLElement|null} */ (b.querySelector('button, a')) || b);
  }

  /** @private one picker live-region update per task (the last message wins) */
  _announce(text) {
    const s = this._s;
    if (!s || !text) return;
    s.pendingAnnounce = text;
    if (s.announceQueued) return;
    s.announceQueued = true;
    queueMicrotask(() => {
      s.announceQueued = false;
      const live = s.els.live;
      if (live.textContent === s.pendingAnnounce) live.textContent = '';
      live.textContent = s.pendingAnnounce;
    });
  }
}

if (!customElements.get('td-media-picker')) customElements.define('td-media-picker', TdMediaPicker);
