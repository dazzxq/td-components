[Tài liệu nội bộ](README.md) › Architecture

# Architecture

Trạng thái mô tả: **v0.11.0** — mọi component token-native (`td.css` + CSSOM), không còn Tailwind (ADR 0008).

## Cấu trúc

Cây dưới đây **rút gọn** (mỗi nhóm chỉ nêu vài file tiêu biểu); danh sách component đầy đủ: [docs/components/README.md](../components/README.md).

```
index.js                 re-export mọi thứ (import '@dazzxq/td-components')
src/base/                TdBaseElement, TdFormElement, TdCheckableElement, define.js, sample/
src/form/                button, checkbox, toggle, input-field, slider, dropdown, datetime-picker, tree-select, … (nhiều hơn)
src/feedback/            modal, modal-stack, toast, tooltip, loading, … (API imperative, không phải tag; còn nhiều hơn)
src/display/             table, tabs, pagination, empty-state, tree, carousel, … (nhiều hơn)
src/utils/               escape, css-safe, datetime, dom-utils, layers, inert-lock, scroll-lock, floating
src/styles/              tokens + component CSS → build td.css (manifest.json)
src/icons/               icon registry (Lucide); 0.148.0 (ADR 0054): icon-runtime.js + core-names.js (lõi), td-icon.js (facade cài
                         registry.js đầy đủ), core/<tên>.js + uses/<module>.js (sinh từ icon-uses.json), runtime.js (./icons/runtime)
src/theme/               bộ sinh palette `td-theme` (CLI + `./theme`)
src/embed/               bản nhúng (mount / registry)
src/vendor/              engine vendor hoá (rich text)
test/csp/                CSP parity gate (Playwright)
```

Mỗi subpath trong `package.json#exports` trỏ thẳng vào một file source (không bundle). Từ 0.64.0 có thêm `dist/`, bản minify từng file cùng cấu trúc (không bundle, [ADR 0034](decisions/0034-minified-dist.md)); `exports` vẫn trỏ source, PHP chọn bản qua `Td::configure(…, ['assets' => …])`.

## Base classes

**`TdBaseElement extends HTMLElement`** (`src/base/td-base-element.js`)

- `connectedCallback` render lần đầu (`_initialized`); khi element bị gỡ rồi gắn lại (di chuyển trong DOM),
  `disconnectedCallback` đã chạy hết cleanup nên nó **render lại** (`_needsRebind`) để gắn lại listener/timer —
  trừ component `static hydratable = true` (xem dưới).
- `disconnectedCallback` chạy hết `_cleanups`.
- Attribute ↔ property tự sinh từ `observedAttributes`; `booleanAttributes` dùng `hasAttribute`.
- `attributeChangedCallback` → `_doRender()`: `innerHTML = render()` → bước gắn chung `_bindStep()` =
  `afterRender()` → `_applyStyles?.()`.

**Vòng đời hydrate SSR (0.25.0, [ADR 0012](decisions/0012-ssr-hydration.md))**

```text
connectedCallback (lần đầu)
  _setupProperties()            accessor + replay property gán sớm (render bị chặn); tên đã replay → _earlyProps (0.26)
                                0.54.1: replay MỌI setter của class (tự dò prototype), không chỉ tên observed attribute
  _initialized = true
  canHydrate()                  hook, mặc định false — đọc host SAU replay; không được sửa DOM (0.148.0: có thể trả Promise)
  hydratable → gỡ data-td-ssr   dấu đã dùng (nhận hay không), lần render sau không đọc nhầm
  ├─ true  → _hydrated = true; hydrateExisting() (hook, không đụng innerHTML); _bindStep()
  └─ false → _doRender()        innerHTML = render(); _bindStep()   ← như cũ (form: rồi khôi phục state, xem dưới)
connectedCallback (gắn lại sau disconnect)
  chạy + xoá _cleanups          listener gắn TRONG LÚC tách (render khi attribute đổi) không bị nhân đôi
  hydratable && canRebind() → _bindStep()   giữ node + focus, listener gắn đúng một lần
  còn lại (kể cả canRebind() false: markup bị sửa lúc tách) → _doRender()
```

**Bổ sung 0.26.0 (F0 — plan v0.26.0):**

- **Nguồn gốc property sớm:** `_setupProperties()` ghi tên property đã replay (camelCase) vào `this._earlyProps`
  (`Set`, chỉ đọc sau khởi tạo; luôn có, rỗng khi không có gì gán sớm). Hydrate form dùng nó cho thứ tự ưu tiên ADR
  mục 3: tên có trong `_earlyProps` → **giá trị host thắng** state native; ngược lại state **sống** của control native
  thắng attribute host. Giá trị reset luôn là mặc định native (`defaultValue` / `defaultChecked`), không từ property
  sớm. (`TdInputField.setValue()` gọi trong lúc replay còn nhớ giá trị gốc ở `_earlyValue` — control `type=number`
  native sẽ làm sạch mất chuỗi không phải số trước khi hydrate đổi nó sang `text`.)
- **0.54.1 — property gán trước khi nâng cấp** (plan v0.54.1-preupgrade-props): bản sao `<template>`, `createElement`
  trước `define`, node của document DOMParser là `HTMLElement` thường → gán `el.columns = …` tạo own data property che
  accessor của class sau khi nâng cấp. `_setupProperties()` gom mọi own data property có **setter trên chuỗi prototype**
  (dưới `HTMLElement.prototype`; tên `_…` bỏ qua) hoặc là tên observed attribute, theo **thứ tự trang đã gán**, rồi gán
  lại khi render bị chặn (`utils/upgrade-props.js`). Không danh sách tay: setter mới tự được phủ; test
  `td-v0541-preupgrade-props.engines` liệt kê setter của mọi element và đòi một ca cho từng tên. Component không kế thừa
  base (`td-drawer`) gọi `replayPreUpgradeProps(this)` ở `connectedCallback`. Vòng riêng còn lại chỉ ở component cần
  giá trị **trước** `super.connectedCallback()` hoặc có ngữ nghĩa riêng (dropdown / chip-input / choice-group nâng cấp
  `<select>` con, cropper thứ tự presets, check-matrix `_earlyData`, scan-input `values`, diff, tree / tree-select /
  masked-value replay cả ở constructor).
- **Không hoãn (review round 3, ADR 0012 mục 5):** bản đầu 0.26 cho `canHydrate()` trả `'defer'` (chờ `blur` khi
  control lệch đang focus, kèm `deferHydration` / `_deferred` / `_ssrMirror`); ba vòng review liên tiếp tìm lỗi ở
  đường đó nên đã **gỡ hẳn**. `canHydrate()` chỉ trả boolean; mọi lệch markup của control có state → render an toàn
  ngay + khôi phục. Ngoại lệ hẹp 0.148.0 ([ADR 0054](decisions/0054-icons-per-import.md)): `td-timeline` (component hiển thị,
  không phải control form) trả `Promise<boolean>` khi phép so khớp chặt chỉ chờ icon core tải lười; base
  (`_deferHydrate`) giữ nguyên markup, chưa bind, rồi adopt / render theo kết quả của **cùng** phép so khớp chạy lại;
  render xen giữa thắng, tách khỏi DOM lúc chờ → lần nối lại render.
- **Khung hydrate form** (`TdFormElement`): `canHydrate()` của component (dấu đúng tên — schema khác 1 vẫn đi đường
  giữ state, IMPL-1) tìm control → ghi `_ssrDefaults` (mặc định native) → `_ssrDecide(control, khớp, live)`. Nhận tại
  chỗ chỉ khi **cả** bốn cổng qua: so cấu trúc chặt với `render()` (`_markupMatches(true)`: dấu `*` ⇔ `required`, ghi
  chú lỗi ⇔ đang có lỗi — IMPL-4), thuộc tính form không-JS của control khớp host (`_ssrFormAttrsAgree`: field
  `name` `required` `disabled` `readonly` `pattern` `minlength` `min` `max` `step`; checkable `name` `required`
  `disabled`), quét cây `_ssrUnsafe()` (loại node, thẻ HTML / SVG, `type` input, allowlist attribute, **đúng một** phần
  tử form-associated là `_ssrControl`) và bộ khung `_ssrSkeletonOk()` (đúng phần / số lượng). Không qua →
  `_ssrRestore` (+ `refocus` nếu control đang focus) → render ngay → `connectedCallback` của `TdFormElement` gọi
  `_restoreSsrState` (value / selection / checked / indeterminate / id + focus, không event). Gắn lại phần tử đã
  hydrate: `_ssrRevalidate(control)` dùng cùng cổng (strict); không qua → chụp state sống → render + khôi phục
  (IMPL-2). `_ssrControl` / `_ssrState` xoá sau khi nhận / khôi phục (IMPL-3). Review round 4 (ISSUE-8): **nguồn state**
  chỉ là `_ssrStateSource()` — control duy nhất ở đúng ô của bộ khung (`_ssrSlotControl()`: field `div.td-field` >
  `.td-field__control`; checkable `label.{block}` > con đầu `input.{block}__input`), không theo thứ tự query; không có ô
  → chỉ dùng fallback khi dưới host có **đúng một** phần tử form-associated (`_ssrPlausible()`); mơ hồ / nhiều ứng viên
  → `_ssrClean()`: render sạch từ attribute host, không lấy value / checked / mặc định / id của ứng viên nào; focus chỉ
  chuyển sang control mới khi trước đó nằm trong host. Render thay markup bị từ chối (`_ssrFreshRender`) không đọc DOM
  cũ (`TdInputField.render()` lấy `value` của host, state tin cậy được khôi phục sau). Hook con: `_ssrCapture(control, live)`,
  `_restoreSsrState`, `_markupMatches(first)`, `_ssrSkeletonOk()`. `_ssrRetargetLabels(control)`: chỉ `<label
  for="{id control}">` **ngoài** host chuyển `for` sang host. Helper so markup dùng chung (export):
  `ssrClassKey`, `ssrContentNodes`, `ssrSameAttrs`, `ssrSamePart` (phần trang trí / text giống hệt `render()`; ô icon so
  attribute, nội dung do `fillIconSlots` vẽ lại), `ssrIsErrorNote`, `SSR_CONTROL_ATTRS` (allowlist control = tên PHP in
  + `Td::ALLOWED_ATTRS`) + `SSR_ARIA_DATA` (`aria-*`, `data-*` trừ `data-td-*`).
- `TdInputField`, `TdCheckableElement` (`TdToggle` / `TdCheckbox`) có `static hydratable = true` nhưng `canRebind()`
  chỉ `true` cho phần tử **đã hydrate** (và markup còn khớp, kiểm chặt: không còn `name` / ràng buộc của bản không-JS)
  → phần tử tạo bằng JS / viết tay vẫn render lại khi gắn lại như trước 0.26.

**Bổ sung 0.51.1 — parity trước nâng cấp ([ADR 0025](decisions/0025-pre-upgrade-parity.md), plan v0.51.1-ssr-fouc):**
mọi helper SSR có bước nâng cấp phải có **cùng hộp** trước / sau (≤ 1 px; gate `test/engines/ssr-fouc.spec.mjs` đo trong
cùng lượt chạy, 3 engine × 390 / 1280 + dark / forced colors / cảm ứng / RTL / `legacy+td` / không JS; fixture
`test/ssr/fouc.fixtures.json`). Chỉ CSS: luật vô hại cho không-JS khoá `td-x:not(:defined)` (select đơn của dropdown /
tree-select: hộp + chevron gradient + kiểu chữ host, cả chế độ native); luật hại không-JS (list multiple một dòng, giữ chỗ
dòng / thanh JS thêm ở scan-input / check-matrix, hộp một dòng của datetime-range, chiều cao nút copy) bọc thêm `@media
(scripting: enabled)`. Không bao giờ khớp host đã define (trừ vỏ `dropdown@1` cho đường hoãn focus). Ngoại lệ: chip
xuống dòng, datetime-local hẹp, bề rộng copy. Component mới có bước nâng cấp → thêm ca vào fixture.

**Bổ sung 0.26.0 phần 2 (plan v0.26.0-ssr-dropdown-empty):**

- **Vỏ dropdown (`dropdown@1`)** — `TdDropdown` **không** hydratable: markup SSR là đúng markup native (`<select>`
  nâng cấp 0.17) + dấu trên host + `select.td-dropdown__native`. Không-xô-lệch là việc của **CSS**: `td.css` tạo dáng
  select đúng hộp trigger (0.51.1: + chevron gradient, `appearance: none`; không ảnh `data:`), host mang kiểu chữ `.td-dropdown` khi còn dấu. Hoãn
  **riêng** của dropdown (không phải cơ chế base đã bỏ ở ADR 0012 mục 5 — control trước nâng cấp của nó chính là select
  native, thay nó khi đang chọn sẽ cướp focus): `connectedCallback()` kiểm **trước mọi thay đổi DOM** — dấu khớp + select
  con trực tiếp đang là `activeElement` → không `_upgradeSelect()`, không `super.connectedCallback()`, gắn **một**
  listener `blur` (capture). Blur → gỡ listener, rồi (microtask — một lần gỡ host có thể blur select khi host còn
  connected) chạy đường thường đúng một lần nếu host còn trên trang và chưa khởi tạo. `disconnectedCallback()` huỷ chờ;
  gắn lại → xét lại từ đầu. Đường thường gỡ dấu (đã dùng).
- **`TdEmptyState` (`empty-state@1`)** — `static hydratable = true`. `canHydrate()`: khung `render()` dựng vào
  `<template>` (class thẻ, cấp heading, chữ tiêu đề / lời nhắn), ô icon đúng tên đã resolve (`inbox` khi không có / lạ) +
  cỡ px, allowlist thuộc tính từng node, và trong `.td-empty-state__actions` chỉ **nút server hợp lệ** (`td_link` element
  mode: host `td-button` có hoặc không còn dấu `button@1`, `<a class="td-btn td-btn--{v} td-btn--sm">` + nhãn + spinner,
  href an toàn và trùng host) với `hidden` đúng khi rỗng. `hydrateExisting()` ghi nhận các node nút server
  (`_ssrActionNodes`); `_renderActions()` giữ / gắn lại đúng các node đó (kể cả sau render lại do đổi attribute) cho tới
  khi gán `actions` từ JS. `afterRender()` tạo lại icon từ registry JS (cùng hộp). `canRebind()` kiểm lại khung + nút
  server; lệch → render lại, bỏ nút server (không state). Gắn lại không còn render lại (trước 0.26 có).
  `actions` / `iconNode` gán trước khi upgrade được replay qua accessor (trước đây bị property riêng che mất).
- PHP: `td_dropdown` element mode giữ native mode byte-identical (`test/ssr/dropdown.native.json` chụp từ code trước
  thay đổi); `td_empty()` luôn element. `Td::icon()` nhận cỡ số nguyên 8–128 px (ô icon của empty state). Fixture:
  `test/ssr/dropdown.fixtures.json` + `empty.fixtures.json` → `test/ssr/fixtures/dropdown.html` + `empty.html`
  (`node test/ssr/build-dropdown-empty-fixture.mjs`; `test/php/td-ssr-dropdown-empty.test.js` báo khi cũ) →
  `src/form/td-dropdown.ssr.browser-test.js` (hộp host / control trước = sau, select focus trong iframe) và
  `src/display/td-empty-state.ssr.browser-test.js` (chỉ module `empty-state`; gốc package trong iframe).

- `canRebind()` (mặc định `true`): component hydratable kiểm lại markup khi gắn lại; `TdButton` dùng cùng phép so
  cấu trúc + **allowlist attribute** như `canHydrate()` (review round 1 SEC-1).
- `static hydratable` (mặc định `false`): chỉ component **khai báo** mới đổi vòng đời gắn lại — v0.25 chỉ
  `TdButton`; v0.26 thêm `TdInputField`, `TdToggle`, `TdCheckbox` (gắn lại tại chỗ chỉ khi đã hydrate, xem trên) và
  `TdEmptyState` (gắn lại tại chỗ cho mọi phần tử còn khớp khung). `afterRender()` của component hydratable phải **idempotent** trên DOM sẵn có (đồng bộ state tại chỗ,
  `listen()` lại), vì nó chạy sau render, sau hydrate và mỗi lần gắn lại.
- Dấu SSR `data-td-ssr="<tên>@<schema>"`: `ssrMarker(el)` (export của `td-base-element.js`) → `{ name, schema }` hoặc
  `null`; `_ssrMatches(name, schema)` so khớp chính xác. `schema` là phiên bản **cấu trúc markup** của component
  (`TdButton.SSR_SCHEMA = 1`), chỉ tăng khi giả định hydrate đổi.
- `canHydrate()` của component quyết định theo **chính sách từng thuộc tính**: thuộc tính *cấu trúc* lệch → từ chối
  (render lại), thuộc tính *trạng thái* → áp tại chỗ trong `afterRender()`. `TdButton` so cấu trúc control với
  `render()` dựng vào `<template>` (không chạm DOM sống): thẻ, class, `type` / `target` / `rel` / `download`, icon,
  nhãn, spinner. Constructor không đọc con (đúng spec custom element).
- Lưới an toàn CSS cho host viết tay chưa define: `<tag>:not(:defined):not([data-td-ssr])` → `display` + chiều cao
  giữ chỗ (button 2.5 / 2 / 3rem, input-field + dropdown 2.5rem, toggle + checkbox 1.5rem) — không giả style.
  Riêng vỏ dropdown có dấu (`dropdown@1`) thì được tạo dáng thật (select đúng hộp trigger) — xem bổ sung 0.26.0 phần 2.
- Test: fixture dùng chung `test/ssr/button.fixtures.json` → PHP sinh `test/ssr/fixtures/button.html`
  (`node test/ssr/build-button-fixture.mjs`; `test/php/td-ssr.test.js` báo khi file cũ) → nhóm web-test-runner `ssr`
  (`*.ssr.browser-test.js`, Chromium + Firefox + WebKit) define muộn và so DOM / hộp / focus / FormData. v0.26:
  `test/ssr/form.fixtures.json` → `test/ssr/fixtures/form.html` (`node test/ssr/build-form-fixture.mjs`;
  `test/php/td-ssr-form.test.js` báo khi cũ; `test/ssr/form.native.json` = output native của 0.25 để chứng minh native
  mode giữ nguyên từng byte) → `src/form/td-form.ssr.browser-test.js` (kịch bản cần control đang focus lúc define chạy
  trong iframe, mỗi iframe một registry).
- Helper có cleanup tự động: `listen()`, `setTimeout()`, `setInterval()`. `emit(name, detail)` phát
  `CustomEvent` với `bubbles + composed`. `escapeHtml()`, `safeColor()`.

**Ngoại lệ form-associated (0.37.0, [ADR 0018](decisions/0018-table-row-selection.md)):** `TdTable` khai báo
`static formAssociated = true` + `attachInternals()` (có guard cho DOM shim) **mà không** kế thừa `TdFormElement`: chỉ
để gửi khoá dòng đã chọn khi có `name` (`setFormValue(FormData)`), không `value` / validation / `required`.
`formResetCallback` bỏ chọn (+ `select-change` `trigger: 'reset'`), `formDisabledCallback` khoá ô tick. Hệ quả: host
`disabled` / `<fieldset disabled>` → trình duyệt chặn cú bấm chuột vào mọi phần tử trong bảng.

**`TdFormElement extends TdBaseElement`** (`src/base/td-form-element.js`), xem [ADR 0003](decisions/0003-elementinternals-form-association.md)

- `static formAssociated = true` + `attachInternals()`: submit qua `FormData`, `required`, constraint validation.
- `_setFormValue(value, state)`, `_setValidity(...)`, `checkValidity()`/`reportValidity()`.
- `formResetCallback` → `_restoreDefaults()` (giá trị mặc định chụp lúc connect, tách khỏi state sống).
- `formStateRestoreCallback` → `_restoreState()` (override ở input-field, dropdown, datetime-picker).
- `formDisabledCallback`: `_effectiveDisabled` = attr `disabled` OR `<fieldset disabled>` tổ tiên, không phản chiếu ra attribute.
- `<label for>` ngoài trỏ vào host; click label focus control bên trong.

Dùng `TdFormElement`: checkbox, toggle, input-field, slider, dropdown, datetime-picker.
`td-button` chỉ là `TdBaseElement` (không form-associated); `type=submit|reset` hoạt động nhờ `<button>` light-DOM bên trong.

**Feedback** (modal, toast, loading, tooltip) là class tĩnh, không phải custom element: container singleton
gắn vào `document.body` khi cần. Tooltip tự khởi tạo singleton khi import.

**Bổ sung 0.94.0 — `td-icon-picker` (`icon-picker@1`, plan v0.94.0-icons-picker):**

- `TdIconPicker extends TdFormElement`, `static hydratable = true`. `render()` rỗng, `afterRender()` dựng cây bằng
  `createElement` / `createElementNS` + `textContent` (không `innerHTML`); đây cũng là cây `td_icon_picker()` in ra
  (nhãn, nút ô `button.td-icon-picker__trigger` với glyph + chữ + chevron, nút xoá). Host mang `data-td-ssr="icon-picker@1"`
  và `name` (form tách / clone tìm `td-*[name]` trước nâng cấp). Cổng nhận markup so từng node với `render()`; input ẩn
  `input.td-icon-picker__native` chỉ có ở SSR, **gỡ sau khi** `ElementInternals` đã nhận giá trị (FormData không trùng).
  Lệch → render lại an toàn.
- Chữ trên ô = **tên canonical**, độc lập metadata → JS và PHP giống nhau, không nháy chữ khi dữ liệu tìm kiếm tới.
- **Tách dữ liệu tìm kiếm khỏi registry:** `src/icons/icons-search.json` (nguồn soạn) → `icons-search.js` (sinh bởi
  `build:icons`, validator chung `icon-search-schema.js`) nạp bằng `import()` ở lần mở popup đầu (hook tĩnh
  `TdIconPicker.loadSearchData`, một promise module-level dùng chung; lỗi → bỏ promise để lần sau thử lại). Registry vẫn
  **một** (188 icon): tách phá SSR parity. `module-graph.json` không có cạnh tĩnh tới `icons-search.js`.
- Mô hình tìm kiếm thuần `src/utils/icon-search-model.js` (`buildIconIndex` / `searchIcons` / `isIconIndexCurrent`, test
  Node); chỉ mục dựng lại khi tập tên đã đăng ký hoặc metadata đổi (so theo identity).
- Popup: `role="dialog"` portal `<body>` (lớp `popover`, `bridgeTheme`, `placeFloating`), dựng mỗi lần mở; mỗi nhóm một
  `role="grid"` roving tabindex; ô tạo một lần mỗi lần mở và chỉ di chuyển khi lọc. Không virtualization.
- ADR [0039](decisions/0039-owner-drawn-icons.md) bổ sung ADR 0010: icon core có thể là `source: "td"` (owner tự vẽ).

## Mô hình style (CSP strict, td.css + CSSOM)

Xem [ADR 0008](decisions/0008-drop-tailwind-token-css.md) (CSSOM per-instance từ [ADR 0005](decisions/0005-csp-strict-cssom-adopted-sheets.md)).

| Loại style | Cách áp |
|---|---|
| Layout/màu thường | class BEM trong `src/styles/components/*.css` (build vào `td.css`) |
| Giá trị per-instance (màu, %, px) | CSSOM trong `_applyStyles()`: `applyStyles(el, map)` / `el.style.setProperty` |
| Selector, pseudo-class, `::before`, `@keyframes`, `@media` | cũng trong file CSS của component (`td.css`); không CSS-in-JS, không constructable sheet (`adopt-styles.js` đã xoá ở 0.10.0) |
| SVG | presentation attribute (`fill`, `opacity`…) |

Giá trị động bên trong selector rule đi qua CSS custom property set bằng CSSOM.
Biến runtime toàn trang (0.95.0: `--td-selection-bar-offset` trên `<html>`) theo luật **một writer**: chỉ một module ghi
(selection-bar giữ bộ đếm thanh đang hiện, thanh cuối cùng ẩn thì gỡ biến), component khác chỉ đọc qua `var()`.
Không có `style="…"` và không chèn `<style>` trong output của lib.

## Lõi biết root (v0.116.0, ADR 0045)

Component chạy được cả trong light DOM lẫn trong một shadow root (bản [td embed](../guides/embed.md)) mà light DOM không
đổi hành vi, vì ở đó `getRootNode()` là Document. Luật cho code mới: đọc focus bằng `activeIn(node)` (`utils/root.js`,
`node.getRootNode().activeElement`), không `document.activeElement` / `ownerDocument.activeElement`; tìm phần tử bị
chạm / bấm từ `e.composedPath()` (listener cấp document thấy target bị đổi thành host), không `e.target.closest()`;
nghe event không composed (`submit`) trên `this.getRootNode()`; event của kit phát với `composed: true`. Đăng ký thẻ
qua `defineElement()` (`base/define.js`), không gọi thẳng `customElements.define`: module `embed/suppress.js` tắt
auto-define để bản embed đăng ký vào scoped registry (`test/embed/embed-bundle.test.js` canh việc này). Không tạo
custom element con bằng `document.createElement('td-…')` trong component của bộ embed.

## Render & cleanup

- Render bằng `innerHTML` chuỗi template; mọi giá trị đi qua sanitizer theo ngữ cảnh ([security.md](security-model.md)).
  Ngoại lệ: markup SSR khớp hợp đồng được nhận tại chỗ (`canHydrate()` / `hydrateExisting()`, 0.25.0 — xem trên) và
  các component tự nâng cấp tại chỗ (`td-alert`).
- Bind event trong `afterRender()` bằng `this.listen()` để tự gỡ khi disconnect.
- Component có animation state (toggle, tabs) cập nhật DOM nhẹ thay vì render lại toàn bộ để transition chạy.
- Phần tử portal ra `body` (menu dropdown, toast, tooltip, modal) phải tự dọn khi disconnect/đóng.

## Lớp nổi (v0.9.0) — `utils/layers.js`

Mọi overlay đăng ký `register({ layer, element, blocking, keyboard, onEscape, onTab, includeInTrap })` khi mở và
`release()` khi đóng. Số layer = token z (`LAYERS` trong `utils/layers.js`, giữ đồng bộ với `tokens.css`); bảng số + lớp nào dùng
lớp nào: [tokens.md › Z-index](../reference/tokens.md#z-index).

- **Inert** (`inert-lock.js`): `blocking` (modal, lightbox, loading) làm `inert` mọi con của `body` bên dưới, trừ phần
  tử đăng ký ở layer cao hơn; đăng ký floating (menu, tooltip, toast) không inert gì, chỉ được miễn khỏi lease thấp hơn.
- **Bàn phím**: một listener `keydown` capture duy nhất. Escape → boundary cao nhất (luôn bị nuốt trừ khi `onEscape`
  trả `false`); Tab → boundary cao nhất có `onTab`, `'pass'` chuyển xuống dưới. Toast đăng ký `keyboard:'none'` +
  `includeInTrap` nên nút đóng của nó nằm trong vòng Tab của modal. Component KHÔNG tự bắt Escape/Tab trên document.
- `trapTab(e, container, layer)` là trap dùng chung; `utils/floating.js` (`placeFloating`, `isReferenceHidden`) định
  vị menu/tooltip.
- **Vòng đời theo "chủ" (v0.21.1)** — option nội bộ của `register()`, không đổi API công khai:
  - Đăng ký floating khai `anchor` (trigger) + `onCovered()`. Một đăng ký **blocking mới** có layer **thấp hơn** popup
    đang mở (modal 400 / lightbox 350 < popover 450) gọi `onCovered()` của các popup mở trước nó → popup đóng, không trả
    focus về trigger (đã inert). Loading (480) không phủ popup (giữ inert + khôi phục), trừ tooltip (`coverAlways`).
  - `coverFloatingIn(root)` / `floatingContains(root, node)`: modal / lightbox đang đóng đóng luôn các popup có anchor
    bên trong (ngay, không đợi transition thoát) và coi focus trong popup đó là "focus ở trong dialog".
    `childFloatingIn(container)`: hovercard giữ mở khi có popup con (TdMenu mở từ nút trong card), đóng con trước.
  - `watchReference(el, onChange)` (`floating.js`): ResizeObserver (trigger bị ẩn / đổi kích thước),
    MutationObserver (trigger rời DOM), `transitionend` / `animationend` của tổ tiên (modal chạy hiệu ứng vào) →
    reposition (đóng khi `isReferenceHidden`). Dùng cho dropdown, chip-input, TdMenu, hovercard, tooltip.
  - Escape: boundary cao nhất có `wantsEscape(e) !== false`. Tooltip chỉ nhận Escape khi là đăng ký boundary mới nhất
    (`isNewest()`) hoặc focus đang ở trigger của nó — tooltip hover không cướp Escape của dropdown / menu.
- **Cầu theme (v0.42.0, [ADR 0020](decisions/0020-theme-scope-portal.md))**: `bridgeTheme(portalRoot, anchor, { themeRoot })`
  chép attribute `data-td-theme` + snapshot allowlist `THEME_TOKENS` của vùng (khác `<html>`) lên gốc popup bằng CSSOM
  lúc mở, `unbridge()` lúc đóng. Gắn ở `openDialogLayer({ themeFrom })` và tại chỗ mở của dropdown / chip-input /
  tree-select / menu / hovercard / tooltip / toast / loading; lightbox không bridge.
- **Hai đường đóng của dialog (v0.44.0, phụ lục [ADR 0006](decisions/0006-modal-no-backdrop-close.md))**: đường
  **có guard** (người dùng xin đóng: modal X / action / Escape `escapeCloses` / `TdModal.requestClose`; drawer Escape /
  nền / × / `requestClose()`) chạy `beforeClose` bất đồng bộ của component trước, rồi mới gọi đường đóng cũ; đường
  **không guard** (`close()` / `closeById()` / `closeAll()`, drawer `close()` / `open = false`) đi thẳng. Guard nằm ở
  `td-modal.js` (`_requestClose`) / `td-drawer.js` (`requestClose`); `dialog-layer.js` không đổi. Hộp hỏi của guard là
  một `TdModal` mở bên trên (registry xử lý inert / focus / Escape như mọi lớp lồng).
- **Dải modal / lightbox (v0.21.1)** `[LAYERS.lightbox, LAYERS.popover)`: blocking mở trên một blocking **cao hơn** trong
  dải (lightbox mở từ modal) được nâng: layer logic = `min(popover − 1, layer trên + 1)` (registry + inert lease), z-index
  thị giác = z-index **computed** của phần tử bên dưới + 1 (CSSOM, theo token site đã đổi). `restackBand()` tính lại
  khi đăng ký / gỡ và sau `TdModalStackManager._sync()` (khi bật `BASE_Z_INDEX`). Cùng layer (modal trên modal) không
  nâng — thứ tự đăng ký + thứ tự DOM đã đúng. Loading / toast / tooltip không bao giờ bị vượt. Lớp bên dưới đóng →
  bỏ tham chiếu `promotedOver`, z-index về giá trị thường; `release()` luôn gỡ z-index inline đã ghi. Modal được nâng
  đóng → focus về opener nằm trong lớp bên dưới (lightbox), không về modal trước (đang inert). Lightbox coi "lớp lạ" theo
  thứ tự registry (`!isTop()`), nên modal mở sau ở cùng layer trần (449) vẫn chặn phím của lightbox.

## Sơ đồ phụ thuộc

```
td-base-element ──► utils/escape, utils/css-safe
td-form-element ──► td-base-element
form/* (trừ button) ──► td-form-element ;  button ──► td-base-element
td-datetime-picker ──► feedback/td-modal ──► td-modal-stack
td-table ──► td-pagination, td-empty-state
modal, lightbox, loading, dropdown, tooltip, toast ──► utils/layers ──► utils/inert-lock
dropdown, chip-input, menu, hovercard, tooltip ──► utils/floating
td-datetime-picker ──► utils/datetime
td-media-grid ──► utils/media-selection-group (0.95.0)
td-selection-bar ──► td-media-grid (import) ; nhóm lấy qua customElements.get('td-media-grid')._selectionGroup (+ whenDefined)
card: thuần CSS, không module
dom-utils: độc lập, không component nào bắt buộc dùng
```

Nhóm chọn (0.95.0): bộ điều phối nhóm nằm trong `utils/media-selection-group.js` và **chỉ** được với tới qua class đã đăng ký
(`customElements.get('td-media-grid')._selectionGroup`, @internal) — không import trực tiếp từ selection-bar — để một thanh
của bundle thứ hai nói chuyện với đúng store của lưới đã đăng ký (store là Map theo module).

## Kiến trúc style (ADR 0008 — nền tảng từ v0.5.0, mọi component từ v0.10.0)

Chốt ở [ADR 0008](decisions/0008-drop-tailwind-token-css.md) (2026-09-27). Áp dụng cho **mọi component** (không còn
component legacy; peer Tailwind bỏ ở 0.11.0).

- **Token** `--td-*` + **layer** khai báo một lần, đứng đầu: `@layer td.tokens, td.component, td.utilities;`.
  v0.42.0 (ADR 0020): token màu / bóng trên `:root, [data-td-theme]` (vùng theme giải lại), token hình học trên `:root`;
  biến thể (`dark`, theme có tên) `[data-td-theme][data-td-theme="x"]` — selector từ `src/theme/selectors.js`, build
  lint (`scripts/css-theme.mjs`). Palette sinh sẵn: `src/theme/` (`color.js`, `palette.js`, `serialize.js`, CLI `bin/td-theme.mjs`).
  Site override token bằng CSS **không layer** (thắng mọi layer), không sửa lõi.
- **Một file `td.css` duy nhất**, build bằng script node concat tất định từ `src/styles/*.css` theo manifest:
  prelude layer → tokens → foundations → components → utilities. File build được commit; CI build lại và diff.
  - Vite: `import '@dazzxq/td-components/td.css'`. PHP: `<link rel="stylesheet" nonce>`.
  - v0.149.0 ([ADR 0055](decisions/0055-css-per-component.md)): cùng nguồn còn sinh `dist/css/` (`scripts/build-css-parts.mjs`):
    `base.css` (layers + tokens + theme-dark + utilities, không class component), một file nguyên tử mỗi file nguồn,
    `profiles/frontsite.css`, `manifest.json` (closure từng key, sắp theo thứ tự manifest). Đồ thị phụ thuộc khai tay ở
    `src/styles/css-deps.json`, `scripts/css-deps.mjs` kiểm (var / keyframes / container đóng, lớp JS có CSS). Hành vi
    `td.css` không đổi; `check:css-parts` so tương đương theo layer.
  - v0.96.0 ([ADR 0042](decisions/0042-modal-external-overlays-wp.md)): `compat/td-<hệ>.css` ở gốc package (không build,
    không `dist/`, không trong `td.css`) — rule **không layer**, chỉ `revert-layer`, để gỡ CSS không layer của môi trường
    chủ (đầu tiên: `td-wp-admin.css`). Lint: `src/styles/td-v096-wp-admin-compat-css.test.js`.
  - **Không** fallback `adoptedStyleSheets`, không CSS-in-JS từng component, không dò sentinel
    (race: component connect trước khi `<link>` tải xong → rule trùng lặp xếp sau đè lên).
- **Class**: BEM của kit 135 (`.td-x__el--mod`). State qua `aria-*` / `:checked` / `data-state`; JS không
  bật tắt class hiển thị. Một bộ từ vựng, có bảng mapping cũ → mới, không alias legacy.
- **SSR**: td sở hữu markup contract trung lập ngôn ngữ + golden HTML fixture. PHP helper (`td_ui_*` ở 135,
  `dwp_ui_*` ở dwp) nằm ở repo site, là adapter mỏng.
- **Bề mặt (minimal surfaces, 0.20.0 — ADR 0011)**: nền + một viền mảnh + một shadow mềm; blur 12px chỉ cho popup
  nhỏ; control đặc. Component đọc `var(--_td-glass-X, var(--td-glass-X))`. Không khai báo alias private trên `:root`.
  Fallback a11y gán biến private kèm `!important` trên marker `.td-glass-surface`.
  Chi tiết: [design/liquid-glass.md](design/liquid-glass.md).
- **Đã xong (0.10.0/0.11.0)**: mọi component token-native, peer Tailwind đã bỏ. `td.css` vẫn không reset; CSP harness
  giữ profile `legacy+td` (Tailwind của host + td.css) làm kiểm tra "host không làm hỏng component".

### Nền tảng đã có (v0.5.0)

| File | Layer | Nội dung |
|---|---|---|
| `src/styles/layers.css` | — | Câu khai báo thứ tự layer duy nhất (phải đứng đầu manifest) |
| `src/styles/tokens.css` | `td.tokens` | Token **lõi** (v0.149.0, ADR 0055: được ≥ 3 component đọc): type, spacing, gray, radius, shadow, z-index, motion, touch, option row, màu semantic, accent, control, phần chung của button / bề mặt `--td-glass-*`. Token chỉ một tính năng đọc nằm đầu file tính năng (`button.css`, `check.css`, `switch.css`, `icon.css`, `glass.css`) |
| `src/styles/theme-dark.css` | `td.tokens` | `:root[data-td-theme="dark"]` — dark **chỉ bật khi site đặt attribute**, không tự theo OS. 0.41.0: `light` / `auto` (`color-scheme`); nhánh tối của `auto` = bản sao **sinh lúc build** của mọi rule dark (`scripts/css-theme.mjs`, QĐ4 plan v0.41.0) |
| `src/styles/glass.css` | `td.component` + `td.tokens` | Recipe `.td-glass-surface(--strong/--lg/--clear)`, nhóm bề mặt đặc (modal / loading / tooltip / scroll-top), `.td-glass-tint` + khối fallback (`.td-glass-dim` deprecated) |
| `src/styles/utilities.css` | `td.utilities` | `.td-sr-only` |
| `src/styles/manifest.json` | — | Thứ tự build |
| `src/styles/css-deps.json` | — | v0.149.0: đồ thị CSS theo component (base, nút, profile, tag → key) cho `dist/css/` |
| `td.css` (root) | — | File build (commit), `npm run build:css`; `npm run check:css` fail nếu cũ |

### Viết CSS cho component token-native

1. Tạo `src/styles/components/<tên>.css`, bọc trong `@layer td.component { … }`, thêm vào `manifest.json`
   (sau `glass.css`, trước `utilities.css`) **và** một nút trong `src/styles/css-deps.json` (file + dep; tag vào `tags` nếu
   nằm trong ma trận CSP), chạy `npm run build` (`check:css-parts` báo file mồ côi / var treo / lớp thiếu CSS). Token chỉ
   component này đọc khai ở đầu chính file đó (`@layer td.tokens`), không thêm vào `tokens.css`.
2. Chỉ đọc token (`var(--td-*)`); giá trị per-instance (vị trí, kích thước động) ghi bằng CSSOM
   `el.style.setProperty('--td-x', …)` — CSP cho phép.
3. Class BEM `.td-x__el--mod`; trạng thái qua `aria-*` / `[hidden]` / `data-state`, không bật tắt class hiển thị.
4. Bề mặt nổi: thêm class recipe (`td-glass-surface …`) vào phần tử, **không** tự viết `backdrop-filter`. Blur chỉ cho
   popup nhỏ; bề mặt lớn / nhiều chữ thì thêm selector vào nhóm đặc trong `glass.css`. Mọi recipe mới có filter phải
   nằm trong selector list của khối fallback trong `glass.css`. Control (nút…) luôn đặc.
5. Không reset/normalize toàn cục (td.css nằm cạnh CSS của site, kể cả site có Tailwind). `npm run test:csp:combined` bảo đảm điều này.

### Site tuỳ biến thế nào

Site ghi đè token bằng CSS **không layer** (luôn thắng `td.tokens`), kể cả theo vùng (`[data-td-theme]`); bỏ blur bằng `<html data-td-glass="off">`. Ví dụ và luật đầy đủ: [theming.md](../customization/theming.md#ghi-đè-ở-đâu-css-không-layer-vs-layer) và [tắt kính](../customization/theming.md#tắt-kính-data-td-glassoff). Không bao giờ ghi đè `--_td-*`. Gate kiểm chứng: `npm run test:tokens` (Chromium/Firefox/WebKit × CSP `'self'` và nonce-only).
