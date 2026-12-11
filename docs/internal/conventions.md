[Tài liệu nội bộ](README.md) › Conventions

# Conventions

Quy ước code của kit. Docs đặt ở đâu, vòng đời plan (`work/active/`), ADR: [docs-standard.md](docs-standard.md).

## File & đặt tên

- Một component một file: `src/<nhóm>/td-<tên>.js` (nhóm: `form` / `feedback` / `display`; base ở `src/base`, helper ở `src/utils`).
- Tag `td-<tên>`, class `Td<Tên>`. Subpath export trùng tên component (`./toggle` → `td-toggle`).
- Đăng ký có kiểm tra trùng: `if (!customElements.get('td-x')) customElements.define('td-x', TdX)`.
- Không side effect nặng lúc import. Việc cần DOM (adopt sheet, tạo container) làm lazy ở lần connect/show đầu.
  (Ngoại lệ đã biết: `td-tooltip` tự khởi tạo singleton.)
- Scalar qua **attribute** (kebab-case), dữ liệu mảng/object/callback qua **JS property**. Event là `CustomEvent`
  qua `this.emit()`, tên kebab-case (`tab-change`, `page-change`) hoặc tên native (`change`, `input`, `click`).
- Class CSS custom có tiền tố `td-`. Từ v0.5: BEM `td-x__el--mod`, state qua `aria-*` / `data-state` ([ADR 0008](decisions/0008-drop-tailwind-token-css.md)).
- CSS component mới: file `src/styles/components/<tên>.css` trong `manifest.json` **và** một nút `src/styles/css-deps.json`
  (file + dep; key = tên export). Token chỉ file đó đọc khai ở đầu chính file đó, không trong `tokens.css`
  ([ADR 0055](decisions/0055-css-per-component.md)).
- Stories: `*.stories.js`, CSF với template là **chuỗi HTML thường** (không lit-html).
- JS + JSDoc, không TypeScript.

## Ô tick chung (`.td-check`)

- Mọi "tick để chọn" dùng phần hình `.td-check` (`src/utils/check-mark.js`: `createCheckMark()` / `checkMarkHTML()`) —
  không vẽ hộp / ✓ riêng, không lồng `<td-checkbox>` ([ADR 0017](decisions/0017-shared-check-mark.md)). Mark luôn
  `aria-hidden`; ngữ nghĩa ở phần tử chứa (`aria-pressed` / `aria-checked` / `aria-selected`).
- **Consumer mới thêm selector trạng thái của mình (bật / lưng chừng / khoá) vào `src/styles/components/check.css`** —
  danh sách selector nằm một chỗ đó, không viết luật trạng thái của mark trong CSS component.

## Cảm ứng (v0.36.2, [ADR 0019](decisions/0019-touch-standard.md))

- Luật đầy đủ: [design/touch.md](design/touch.md). `npm run check:css` chạy hai lint của `scripts/css-touch.mjs`:
  `:hover` chỉ trong `@media (hover: hover) and (pointer: fine)`; mọi control (gốc của `:hover` / `cursor: pointer`) có
  luật `:is(:active, [data-td-pressed])` ngoài cổng đó. Ngoại lệ bằng comment cùng dòng hoặc dòng trên:
  `/* hover-exempt: <lý do> */`, `/* active-exempt: <lý do> */` (lý do bắt buộc, được review).
- Thêm control mới → thêm luật nhấn (token `--td-color-pressed` / `--td-option-pressed-bg` / `--td-btn-*-pressed`, chỉ
  đổi màu, `transition-duration: 0s`, `-webkit-tap-highlight-color: transparent`) → cập nhật `PRESS_TARGETS` trong
  `src/utils/press.js` (test `css-touch.test.js` in diff). Không tự đặt `data-td-pressed`: `ensurePressStates()` làm việc
  đó (overlay mở trước khi có element nào connect phải gọi nó).
- Ngưỡng kéo / khoá trục / vận tốc / vuốt: `src/utils/gesture.js` (`dragSlop(e.pointerType)` theo sự kiện, không theo
  media query). `touch-action` mới → sửa bảng trong `src/styles/td-touch-action.test.js` + design/touch.md.
- Dialog có ô gõ chữ: `openDialogLayer({ viewport: { root, scroller } })` (`src/utils/keyboard-viewport.js`); con của gốc
  lớp phủ dùng `100%`, không `100dvh`.

## Escaping theo ngữ cảnh

Mỗi ngữ cảnh (text / attribute HTML, màu / kích thước CSS, class name, số) có một helper riêng; style per-instance chỉ qua CSSOM, không bao giờ `style="…"`. Bảng ngữ cảnh → helper đầy đủ và danh sách raw-HTML hatch: [security-model.md](security-model.md).

## Test

Các tầng test, mỗi cổng chứng minh gì, engine, CI, ranh giới test tay và quy tắc thêm test: [test-strategy.md](test-strategy.md).
Lệnh chính xác: script `test`, `test:ci:*`, `test:*`, `check:*` ở `package.json`. Chỉ ghi ở đây những gì trang đó không có:

- Fixture Tailwind cho CSP gate (profile `legacy+td` = host Tailwind + td.css): `npm run build:csp-fixture` (CLI Tailwind pin version, devDependency).
- Storybook: `npm run storybook` (dev), `npm run build-storybook` (build tĩnh). Storybook 10 + Vite 8; addon duy nhất là `@storybook/addon-a11y` (controls / actions / viewport có sẵn trong core).

## Release

Quy trình phát hành (bump version, build, CI, merge, tag, báo consumer, checklist iPhone thật): [release-process.md](release-process.md).

**Hợp đồng nguồn CSS (05/11, dwp):** dwp photos tự build một file CSS con từ `src/styles/` của bản kit đã vendor.
Vì vậy package phải tiếp tục ship `src/styles/` + `manifest.json` (đã có qua `files: ["src", …]`), và manifest giữ dạng máy
đọc được. K4 làm ở v0.149.0 (ADR 0055): tên file + thứ tự `manifest.json` giữ nguyên, `tokens.css` / `theme-dark.css` chỉ còn token
lõi (được ≥ 3 component đọc); token của một tính năng nằm đầu file của tính năng đó (`components/button.css`, `check.css`,
`switch.css`, `icon.css`, `glass.css` …) — subset nguồn phải lấy file component cùng token của nó. Lựa chọn khuyên dùng thay
tự build: `dist/css/manifest.json` (closure đã giải, [css-per-component](../guides/css-per-component.md)). Đổi cấu trúc `manifest.json`, đổi thứ tự `@layer`, tách / gộp / đổi tên file component CSS
→ ghi rõ trong `CHANGELOG.md` để tool của dwp báo lỗi thay vì âm thầm thiếu rule.

## Vòng đời listener và rò rỉ

- Component: listener / timer đăng ký qua `listen` / `setTimeout` / `setInterval` của base, gỡ khi rời DOM
  ([base-element](../components/base-element.md#dọn-dẹp-listen-settimeout-setinterval)).
- Util có API `destroy()` / `stop()` / `unmount()` gỡ đúng thứ nó đã thêm; gọi chúng khi tháo là việc của **bên gọi**.
- Đã audit (v0.135.0) — **cố ý không gỡ**, có hạn, không phải rò rỉ; review sau khỏi báo lại:
  - `utils/press.js` `ensurePressStates()`: một bộ listener mỗi document (`WeakSet`), dùng chung mọi instance.
  - `utils/sortable-controller.js` `trackClicks()`: một capture listener mỗi window, chỉ giữ click cuối.
  - `utils/form-dirty.js`: tracker sống tới `destroy()` tường minh (site sở hữu vòng đời); tự huỷ khi disconnect sẽ hỏng
    form bị di chuyển.
  - `utils/thumb-budget.js`: sổ broker theo `budgetKey` sống cả vòng đời trang.

## Quyết định bền vững (từ lịch sử phát triển)

- `emit()` luôn `bubbles: true, composed: true`.
- Test Node dùng `node --test` + DOM shim, không thêm dependency test.
- Storybook 10.x + Vite 8 (từ 12/11; ESM-only). Máy dev cần Node `^20.19` hoặc `≥ 22.12` (CI chạy 22). `engines.node >= 20` trong `package.json` là hợp đồng cài kit của consumer (kit không chạy Node), cố ý không nâng theo tooling dev.
- Dữ liệu phức tạp (options, columns, tabs) set qua JS property, không qua attribute.
- API form thống nhất: `getValue()` / `setValue()` / `setError()` + `checkValidity()`.
- Menu dropdown portal ra `document.body` với `position: fixed`.
- Modal/empty-state dùng `<button>` HTML thường, không phụ thuộc `td-button`. Icon là SVG inline, không Font Awesome
  (ngoại lệ: attribute `icon` của `td-button` nhận class icon của host).
- Icon core trong component (0.148.0, [ADR 0054](decisions/0054-icons-per-import.md)): import `../icons/icon-runtime.js` (không
  import facade `td-icon.js`) + `import '../icons/uses/<basename>.js';`; mọi tên icon core module tự vẽ khai trong
  `src/icons/icon-uses.json` (chuỗi trùng tên mà không phải icon → `notIcons`). `check:icons` chạy bộ dò độc lập
  `scripts/check-icon-uses.mjs` chặn thiếu khai / thiếu import / cạnh tới registry.
- Tabs đổi active bằng cập nhật DOM trực tiếp để indicator trượt mượt; toggle cập nhật DOM nhẹ để transition chạy.
- `TdModal.loading()` đã bỏ, dùng `TdLoading.show()/hide()`.
- `td-modal` mặc định không đóng khi click backdrop và không đóng bằng ESC; opt-in `backdropCloses` / `escapeCloses` ([ADR 0006](decisions/0006-modal-no-backdrop-close.md), [modal.md](../components/modal.md)).
- Flag mặc định-bật (`searchable`, `allow-clear`) chỉ tắt bằng giá trị falsy tường minh (`"false"`/`"0"`/`"off"`); setter JS ghi `="false"` chứ không `removeAttribute`.
- Không dùng class Tailwind trong markup component (guard test `src/styles/no-tailwind.test.js`); chỉ `td-*`.
