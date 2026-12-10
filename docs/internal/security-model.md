[Tài liệu nội bộ](README.md) › Mô hình bảo mật

# Security

## 1. XSS: sanitize theo ngữ cảnh

Component render bằng `innerHTML`, nên mỗi giá trị phải đi qua sanitizer đúng với **ngữ cảnh** nó rơi vào.

| Ngữ cảnh | Ở đâu | Helper / luật |
|---|---|---|
| **Text HTML** | label, message, title, label option, giá trị ô bảng | `escapeHtml()` |
| **Attribute HTML** (có ngoặc kép) | `value=""`, `placeholder=""`, `data-*`, class icon, `field-id` | `escapeHtml()` (escape `& < > " '`, đủ cho attribute có ngoặc) |
| **Giá trị CSS** | `color` / `track-color` / `active-color` / `text-color` | `safeColor()`: chỉ nhận hex / tên màu / `rgb()` / `hsl()`, còn lại về mặc định. Chặn `color="red;}…"` và thoát khỏi attribute |
| **Kích thước CSS** | `width/minWidth/maxWidth` của cột bảng | `safeCssDimension()`: số + đơn vị |
| **Class name** | size / type / variant / `align` | whitelist |
| **Số** | `rows`, `max-length`, `min/max/step`, số trang | `Number()` / `clampNumber()`, không dùng chuỗi thô |

Sanitizer: `src/utils/escape.js`, `src/utils/css-safe.js`. `TdBaseElement` có `this.escapeHtml()` và `this.safeColor()`.
CSSOM (`el.style.setProperty(prop, value)`) parse `value` như **một** giá trị CSS, nên `;`/`}` không thể chèn thêm
khai báo. Đây là lớp phòng thủ thứ hai, không thay cho `safeColor`.

Mặc định mọi chuỗi đều được escape; raw HTML chỉ có khi opt-in tường minh.

## 2. Raw-HTML hatch (trusted, trách nhiệm của dev)

Không bao giờ đưa input của người dùng cuối qua các đường này:

- `TdModal.show({ body })`: `body` dạng chuỗi là HTML thô (ưu tiên truyền Node). `confirm/success/error/info`: `message` là text; `messageHtml` là HTML tin cậy (0.9.0).
  0.59.0: `message` còn nhận Node (DOM tin cậy của dev, chèn nguyên trạng) hoặc mảng (chuỗi = text trong `<p>`, Node = nguyên trạng) — không bao giờ HTML; không phải hatch mới.
- `td-table` column `render(row, rowIdxInPage[, ctx])` (`ctx` ở bảng cây, 0.57.0): trả về **Node** (khuyên dùng) hoặc chuỗi HTML thô (trusted, chỉ markup của dev — không bao giờ nhúng dữ liệu hàng chưa escape). Ô không có `render` hiển thị giá trị dạng text.
- `td_setting_row()` (PHP, 0.145.0): `$control` và option `hint` dạng `TdTrustedHtml` (`Td::html(...)`) được in nguyên văn — chỉ markup của dev; cấm bọc input người dùng cuối bằng `Td::html()`. Chuỗi thường được escape; `$label` luôn là text. (`td_carousel` cũng chỉ nhận `Td::html()` cho nội dung tin cậy.)
- `td-empty-state` `icon`: ~~chuỗi `<svg` chèn nguyên văn~~ — **đã đóng (0.8.0)**: chuỗi SVG (deprecated) chỉ được render sau khi qua allowlist hình học dùng chung (`svgStringToDefinition`, parse `image/svg+xml`, dựng lại bằng `createElementNS`; `script`/`foreignObject`/`use`/`on*`/`style`/`url()` → từ chối, về `inbox`). Hatch được hỗ trợ: property `iconNode` (SVGElement tin cậy).

- `TdMenu` item `iconNode`: `SVGElement` tin cậy (được clone); `href`: https, http chỉ khi trang là http (không hạ cấp từ HTTPS), link tương đối xét theo protocol sau resolve. `TdFormValidation`: rule tự viết mà throw → field không hợp lệ (fail closed). Nhãn/hint của menu, chip, gợi ý và thông báo của
  `TdFormValidation` luôn là text; `renderOption`/`renderChip` chỉ nhận Node hoặc text (0.12.0 — không có hatch HTML mới).
- `TdMenu` item `type: 'custom'` (0.53.0, ADR 0026): `render(ctx)` → **Element** (DOM tin cậy của dev, đặt nguyên trạng,
  không clone / sanitize). **Chuỗi bị từ chối** (cảnh báo cố định, không bao giờ thành DOM) — không có hatch HTML; dữ liệu
  người dùng vào nội dung qua `textContent` / attribute như mọi Node hook. Xem §6m.

- `TdHovercard` (0.14.0): chuỗi từ `content()` và fragment tải từ URL đi vào `innerHTML` — chỉ markup của dev hoặc fragment cùng origin do server đã escape, không bao giờ input thô của người dùng. Fragment có nội dung người dùng tạo thì site PHẢI gắn `TdHovercard.sanitize`; dưới Trusted Types chuỗi thường thất bại an toàn (trạng thái lỗi). Dữ liệu theo phiên: phải gọi `TdHovercard.clearCache()` khi logout / login / đổi tenant hoặc quyền. Giới hạn (URL cùng origin, cache, kích thước, thời gian) và cách dùng: [Hovercard › Bảo mật](../components/hovercard.md#bảo-mật).

- **PHP `td_carousel($slides)`** (0.50.0, **opt-in tường minh** sau Codex review S1): chỉ slide bọc trong
  `Td::html($markup)` (`TdComponents\TdTrustedHtml`) được in **nguyên văn** bên trong `div.td-carousel__slide` — markup do
  template **của site** sinh (thẻ sản phẩm…), kit không lọc. Chuỗi thường là **chữ** (escape bằng `Td::e`). Không bao giờ
  bọc HTML do người dùng nhập (mô tả, bình luận…) trong `Td::html()`; template phải tự escape dữ liệu khi dựng thẻ. Phần
  tử khác bị bỏ (+ `E_USER_WARNING`). Phía JS **không** có hatch tương ứng: `<td-carousel>` không bao giờ đọc / ghi
  `innerHTML` của slide (chỉ di chuyển node của site một lần và đặt `class` / `role` / `aria-*` trên slide).

Dưới CSP strict, nội dung đi qua các hatch này cũng phải "sạch CSP" (không `style="…"`, không `<style>`), vì lib
không bảo đảm được phần đó.

Component mới phải tránh thêm hatch. Nếu cần (vd. `panel(ctx)` của lightbox), nhận **Element** chứ không nhận chuỗi
HTML ([ADR 0009](decisions/0009-td-lightbox-hooks.md)).

## 3. CSP

**Cam kết (từ v0.3.0):** output do lib tự sinh chạy dưới `Content-Security-Policy: default-src 'self'` **không** có
`style-src 'unsafe-inline'`: không `style="…"` khai báo, không chèn `<style>`.

Kết quả đo thực nghiệm (Playwright + header CSP thật, 2026-06-10):

| Cách style | Dưới CSP strict |
|---|---|
| `style="…"` khai báo (kể cả qua `innerHTML`) | **Bị chặn** |
| Chèn `<style>` bằng JS | **Bị chặn** (`.sheet === null`) |
| CSSOM: `el.style.x = …`, `setProperty`, `cssText` | Cho phép |
| `new CSSStyleSheet()` + `adoptedStyleSheets` (kể cả `@keyframes`) | Cho phép |

Đo thêm ở dwp (commit `34d3fa9a`): `style-src-attr 'none'` chặn attribute `style` nhưng **vẫn cho phép** ghi CSSOM `el.style`.

**Kiểm chứng:** `npm run test:csp` chạy mọi component × mọi state dưới header strict: 0 violation, parity computed
style với baseline, animation của spinner thực sự chạy. Danh mục construct đã gỡ: [test/csp/INVENTORY.md](../../test/csp/INVENTORY.md).

**Giới hạn hiện tại:**
- Không còn phụ thuộc `adoptedStyleSheets`: mọi style nằm trong `td.css` (file ship kèm), giá trị per-instance đi qua
  CSSOM (`el.style.setProperty`). `adopt-styles.js` đã xoá ở 0.10.0. (Lịch sử: 0.3–0.9 component legacy dùng
  constructable sheet; bảng §3 giữ kết quả đo.)
- **CSP nonce-only (v0.5.0, đo 2026-09-27)** — `default-src 'self'; style-src 'nonce-…'; style-src-attr 'none'`:
  `td.css` qua `<link nonce>` chạy với 0 violation trên Chromium, Firefox 151 và WebKit (Safari 26.4); ghi CSSOM
  `el.style.setProperty` được áp dụng trên cả ba engine. Gate: `npm run test:tokens` (probe `adoptedStyleSheets` vẫn chạy
  nhưng chỉ để ghi nhận, không component nào cần nó).

## 4. Checklist khi viết component

- [ ] Mọi giá trị vào template đã qua helper đúng ngữ cảnh (bảng §1).
- [ ] Không `style="…"`, không `<style>`, không `@keyframes` chèn bằng JS.
- [ ] Style per-instance qua CSSOM; màu từ attribute qua `safeColor`.
- [ ] Selector id/attribute ghép từ dữ liệu phải qua `CSS.escape()`.
- [ ] Icon là SVG tĩnh trong source hoặc tạo bằng DOM API, không `innerHTML` từ dữ liệu ngoài.
- [ ] URL từ dữ liệu ngoài qua whitelist scheme (menu/lightbox mặc định: `https:`; `http:` chỉ khi chính trang là
  `http:`; hovercard: chỉ http(s) cùng origin).
- [ ] Có test XSS trong `*.browser-test.js` và state mới trong CSP matrix.

## 5. Bí mật của td-masked-value (v0.31.0)

Hợp đồng (plan v0.31.0 quyết định 15–21; trang người dùng
[masked-value.md](../components/masked-value.md#bảo-mật)):

- **Kit không bao giờ thấy giá trị thật ngoài kết quả `reveal()`.** Chuỗi che do server tính; kit không có hàm che, và PHP `td_masked_value()` không có tham số giá trị thật (lý do: [php-adapter › td_masked_value](../guides/php-adapter.md#td_masked_value-0310)).
- Giá trị đang hiện chỉ nằm trong một text node và một field private; che lại ghi đè text, xoá field, gỡ `<td-copy>`. Danh sách nơi giá trị không bao giờ xuất hiện, hợp đồng lỗi `reveal-error` (detail do kit sinh), khoá in-flight, `signal` + bộ đếm thế hệ, và những gì kit **không** bảo đảm: [masked-value.md](../components/masked-value.md#1-hợp-đồng-reveal) và [Bảo mật](../components/masked-value.md#bảo-mật).
- Test: `src/display/td-v031-masked-value.engines.browser-test.js` (lỗi có `message` / field chứa giá trị → không lọt vào
  DOM / attribute / live region / event JSON + key đệ quy / console stub), `test/php/td-ssr-masked-value.test.js` (chữ ký
  bằng reflection).

<a id="6-media-picker--media-field"></a>
→ Chuyển sang [Mô hình bảo mật: media picker / media field](../reference/security-model-media-picker.md#security-model-media-picker).

<a id="6b-chọn-dòng-td-table-v0370"></a><a id="6b-bảng-cây-td-table-tree-v0570"></a><a id="6c-bộ-lọc-ngoài-ẩn-cột-td-filter-chips-v0390"></a><a id="6d-palette-td-theme-cli-builder-và-cầu-portal-theme-v0420"></a><a id="6e-gallery-ảnh-td-media-gallery-v0430"></a><a id="6f-xác-nhận-bằng-cách-gõ--theo-dõi-thay-đổi-chưa-lưu-v0440"></a><a id="6g-td-steps-td-timeline-v0450"></a><a id="6h-td-diff-v0460"></a><a id="6i-td-check-matrix-v0470"></a><a id="6j-td-choice-group--number-stepper-v0490"></a><a id="6k-td-rating-td-carousel-v0500"></a><a id="6l-td-toggle-tone--locked-td-choice-group-segmented-v0520"></a><a id="6m-tdmenu-mục-tuỳ-biến-v0530"></a><a id="6n-gợi-ý-helper-text-td-hint-td_hint-v0540"></a><a id="6o-tiền-tố--hậu-tố-locale-của-number-v0550"></a><a id="6p-td-selection-bar-v0950"></a><a id="6q-ảnh-option-td-dropdown-v0950"></a><a id="6r-cửa-sổ-preload-của-lightbox-v0950"></a><a id="6s-td-card--td_card-v0950"></a><a id="6t-td-page-actions-mirror--td_page_actions-v0960"></a><a id="6u-busy-helper-setbuttonbusy--runwithbutton-v0960-adr-0043"></a><a id="6v-ui-ngoài-mở-chồng-lớp-chặn-v0960-adr-0042"></a>
→ Chuyển sang [Mô hình bảo mật: ghi chú theo component (6b–6v)](../reference/security-model-components.md#security-model-components).

## 7. Trách nhiệm của site

Những thứ kit **cố ý không làm** và site phải làm, nếu không thì có lỗ hổng dù kit đúng. Trang người dùng tương ứng:
[guides/security.md](../guides/security.md), [guides/media-renditions.md](../guides/media-renditions.md).

- **Biến đổi ảnh** (v0.36.0, plan v0.36.0 M12): kit chỉ xuất toạ độ crop / focal ([ADR 0015](decisions/0015-td-cropper.md)),
  không bao giờ tạo pixel. Endpoint / CDN cắt ảnh của site là một máy xử lý ảnh công khai → bắt buộc theo
  [guide biến thể ảnh](../guides/media-renditions.md):
  - **Chữ ký**: URL ký HMAC-SHA256 trên chuỗi chuẩn hoá `asset id | crop (4 chữ số) | w | fmt | v [| exp]`, secret trong
    env, so sánh hằng thời gian (`hash_equals` / `crypto.subtle.verify`, không `==` / `strcmp`), sai → 403 **trước** khi
    đọc file / biến đổi; `kid` + hai khoá hợp lệ khi xoay.
  - **Giới hạn biến thể**: allowlist bề rộng + định dạng (webp / avif / jpeg), crop làm tròn trước khi ký, ảnh ra ≤ vùng
    cắt gốc và ≤ trần cứng (vd. 4096 px), từ chối ảnh gốc quá nhiều điểm ảnh; cache CDN + cache đĩa khoá = hash tham số
    đã ký.
  - **Rate limit**: WAF / rate limit trên cache miss theo IP; giới hạn tác vụ đồng thời + timeout / bộ nhớ ở server.
  - **Ảnh riêng tư**: URL ký không phải phân quyền — kiểm phiên + quyền mỗi request, `exp` ngắn, không cache công khai.
- Validate lại mọi giá trị form (`name[crop]`, `name[focal]`, `assetId`, OTP, checkbox) ở server — xem §6 và các ghi chú
  dưới.

**Ghi chú v0.36.0** (plan v0.36.0-polish):

- **`td-otp-input` chuẩn hoá input** khi gõ, dán, kéo thả, autofill (`otpNormalize` trong `src/utils/otp.js`; PHP
  `td__otp_value` cùng luật, bảng parity): luật chi tiết ở [otp-input.md](../components/otp-input.md). Đây là **UX**: server
  vẫn chuẩn hoá + so mã (hoa / thường theo quy ước của server — `pattern` native nhận cả chữ thường), giới hạn số lần
  thử, hết hạn mã.
- **`td-copy for=` đọc field của kit**: `for` trỏ tới phần tử `td-*` có property `value` kiểu chuỗi (`td-input-field`,
  `td-number-input`…) → copy `host.value`; copy thất bại → chọn chữ trong control native **bên trong chính host đó**. Như
  field native, `td-copy` copy bất kỳ giá trị nào nó trỏ tới (kể cả ô mật khẩu) — site đừng trỏ `for` vào field bí mật;
  giá trị không bao giờ vào attribute / live region / `detail` của event.
- **`td-action-button` nhãn là text**: nhãn preset / `label` / host `aria-label` chỉ vào `aria-label` + `data-tooltip`
  (escape ngữ cảnh thuộc tính); không có chữ hiển thị, không hatch HTML. PHP `td_action_button()` escape cùng luật, `attrs`
  qua allowlist (`on*`, `style`, `data-td-*` bị chặn); `href` qua `Td::safeUrl` như `td_button`. Quyền của hành động là
  việc của server (nút chỉ là UI).

**Ghi chú v0.38.0 — `td-scan-input`** (plan v0.38.0-scan-input QĐ 7, 9, 18, 19; trang
người dùng [scan-input.md](../components/scan-input.md#bảo-mật)):

- **Giá trị quét là input người dùng** (máy quét = bàn phím; tem in có thể chứa bất cứ thứ gì, kể cả `<b>` / `"`): chuẩn
  hoá (bỏ C0 / C1, trim, ≤ `maxlength` 128 code point, cắt cứng cả khi đang gõ) rồi chỉ vào DOM qua `textContent` /
  `setAttribute` (`data-value`, `aria-label` "Bỏ {mã}") — không `innerHTML` từ dữ liệu, không selector ghép từ mã.
- **Thông báo từ `validate` là chữ** (`textContent`, cắt 300 code point); kết quả không đúng hình (`undefined`, số,
  `valid` không phải boolean) → **không hợp lệ** (fail closed). Lỗi throw / reject **không bao giờ** được log (review
  SEC-4): chỉ một `console.error` chữ cố định; UI hiện `messages.validateFailed`; app tự log chẩn đoán đã lược bỏ.
- Trần cứng 1000 mã hợp lệ + đang chờ ở chế độ `multiple` (SEC-2, cả khi không có `max`); timer timeout của từng lần
  chờ bị huỷ khi xong / huỷ / đổi thế hệ (SEC-3). Kết quả cũ không xoá lỗi của lần quét mới hơn (SEC-1). Không hatch HTML mới (§2 không đổi).
- **Kết quả muộn bị bỏ** bằng bộ đếm thế hệ (reset / form reset / restore / gán giá trị / disconnect) — đúng cả khi
  `validate` phớt lờ `AbortSignal`; tối đa 16 lần chờ (không hàng đợi vô hạn).
- **SSR `multiple`**: cổng riêng kiểm cấu trúc + allowlist thuộc tính từng node (hidden chỉ `type` / `class` / `name` /
  `value` / `disabled`, khớp từng cặp với `li[data-value]`); lệch (hidden thừa, `formaction`, giá trị lệch) → **không lấy
  giá trị nào** từ markup (danh sách rỗng + một cảnh báo), gỡ mọi hidden / textarea khỏi form. PHP `td_scan_input` escape
  mọi giá trị, `attrs` qua allowlist (owned names + `data-td-*` giữ chỗ).
- **Âm báo** dùng Web Audio (không file, không `media-src`); không lưu gì vào storage. `validate` chạy ở trình duyệt nên
  **không phải kiểm soát bảo mật**: server chuẩn hoá + kiểm lại mọi mã khi lưu (và tự tách dòng của mục textarea không JS).

**Ghi chú v0.40.0 — `td-datetime-range`** (plan v0.39.0-filters-range QĐ 17–26; trang
người dùng [datetime-range.md](../components/datetime-range.md#bảo-mật)):

- **Không hatch HTML mới**: nhãn preset (`presets[].label`, có thể từ cấu hình site), thông báo, giá trị hiển thị đều qua
  `textContent` / `setAttribute`; `data-id` của preset qua `setAttribute`. Preset `resolve` là code của site — throw / trả
  sai → preset `aria-disabled` + một `console.error` (fail closed, không áp giá trị).
- **State khôi phục** (`formStateRestoreCallback`) chỉ nhận JSON `{"v":1,"start","end"}` ≤ 512 ký tự, mỗi mốc là chuỗi
  ≤ 64; khác → bỏ. Chuỗi khôi phục đi qua cùng parser / validity như giá trị gõ tay.
- **SSR `datetime-range@1`** (bề mặt chèn markup): cổng **riêng** (cổng chung `TdFormElement` không đổi, vẫn đúng một
  control) so khớp **từng node**: `div.td-dtr` + nhãn + trigger = `render()` (thuộc tính chính xác; ô icon phải **rỗng** —
  `ssrSamePart` bỏ qua nội dung ô icon nên phải kiểm riêng), khối native = đúng 4 con (label / input × 2) với thuộc tính
  tính lại từ host (`type` theo `mode`, tên phân giải, `min` / `max`, `required` **theo mốc**, `disabled`, `aria-*` lỗi) —
  chỉ `value` được tự do và phải là giá trị native hợp lệ; đúng **3** phần tử form-associated (2 input + trigger, theo đúng
  thứ tự); host chỉ một con thêm là ghi chú lỗi khớp `error-text`. Lệch bất kỳ → render an toàn, **không** lấy giá trị từ
  ứng viên mơ hồ (mỗi mốc phải đúng một `input[data-part]`, giá trị phải parse được như ngày native). Nhận markup: state
  → FormData của host → gỡ `name` / `value` / `required` / `min` / `max` → xoá khối native (FormData không bao giờ có hai
  bộ). PHP `td_datetime_range` chuẩn hoá ngày (checkdate, giờ / phút) — giá trị sai bị bỏ, không in nguyên văn; mọi chữ
  escape; `attrs` (trên host) qua allowlist, tên của component + `data-td-*` giữ chỗ.
- Kiểm tra thứ tự / `max-days` / `required` chạy ở trình duyệt → **không phải kiểm soát bảo mật**: server kiểm lại định
  dạng, thứ tự, độ dài khoảng (truy vấn dùng prepared statement — ví dụ trên trang component).

**Ghi chú v0.48.0 — `td-color-picker`** (plan v0.48.0-color-picker QĐ 1–4, 14–15, 19,
21; trang người dùng [color-picker.md](../components/color-picker.md#bảo-mật)):

- **Input màu → CSS (bề mặt CSS injection):** chuỗi gõ / dán / `value` / preset / kết quả `EyeDropper` chỉ đi qua
  `parseColorInput()` (= `parseColor()` của lõi màu — regex neo, đã fuzz ở v0.42 — + hex trần) → `toHex()`. CSSOM
  (`style.setProperty`, không `style="…"`) chỉ nhận chuỗi khớp `^#[0-9a-f]{6}$` (kiểm lại ngay trước khi ghi — `setVar()`)
  hoặc số đã kẹp 0..1; chuỗi thô của người dùng **chỉ** nằm trong `input.value` và giá trị form (`badInput`). Gradient
  vùng 2 chiều / sắc độ / ô cờ là CSS tĩnh trong `td.css` (không `data:` URI).
- **Không hatch HTML mới:** popup dựng bằng DOM API; nhãn preset (`presets[].label`, có thể từ cấu hình site) qua
  `setAttribute('aria-label' | 'title')`, chữ tương phản qua `textContent`; `data-value` của preset là hex đã kiểm.
- **SSR `color-picker@1`:** cổng chung của form (đúng **một** phần tử form-associated — ô chữ; ô màu SSR là `<span>`),
  so khớp từng node với `render()` (ô màu đúng `span.td-color__swatch[aria-hidden]` rỗng, ô chữ `type=text` + thuộc tính
  cố định + allowlist; `pattern` lần đầu chỉ được là `#[0-9a-fA-F]{6}`). Lệch (thêm `formaction`, `type=color`, input ẩn
  thứ hai, `<button>` lạ…) → render an toàn, giữ chữ đang gõ. Nút mở popup / nút xoá chỉ được tạo **sau** cổng (bước
  bind). Nhận markup: FormData của host trước → gỡ `name` / `value` / `required` / `pattern` / `title`.
- **Công việc có giới hạn (Codex review SEC-01):** preset — tối đa 192 mục được xem (mảng: chép ≤ 192 phần tử, không
  duyệt độ dài mảng thưa; chuỗi: tách tối đa 192 mã), chuỗi > 12 288 byte UTF-8 bị bỏ **trước** khi tách; một cảnh báo
  chữ cố định (không phản chiếu input). Nhãn preset cắt về 240 ký tự **trước** khi trim; byte UTF-8 đếm như
  TextEncoder (cặp surrogate = 4, surrogate lẻ = 3). JS và PHP cùng giới hạn (case parity `PRESET_CAP_CASES`).
- **PHP:** `td_color_value()` là điểm chuẩn hoá phía server (không phải chuỗi / > 64 ký tự → `null`; regex neo `/D`);
  `td_color_picker()` escape mọi thuộc tính, `value` không hợp lệ ≤ 64 ký tự được giữ nguyên **đã escape** + warning,
  dài hơn thì **không in** (không phản chiếu chuỗi lớn), preset lỗi bị bỏ, `attrs` qua allowlist (tên của component + `data-td-*` giữ chỗ). Kiểm định dạng ở trình duyệt **không phải** kiểm
  soát bảo mật: server luôn gọi `td_color_value()` rồi mới lưu.

**Ghi chú v0.94.0 — `td-icon-picker`, dữ liệu tìm kiếm icon** (plan v0.94.0-icons-picker §8.7;
trang người dùng [icon-picker.md](../components/icon-picker.md#bảo-mật-và-csp)):

- **Metadata tìm kiếm là dữ liệu site → validator duy nhất.** `registerIconSearchData()` (JS), `Td::registerIconSearchData()`
  (PHP), file kit và hook `TdIconPicker.loadSearchData` đều đi qua `validateSearchEntry()` (`src/icons/icon-search-schema.js`;
  PHP có bản đôi, test so cùng giới hạn): đúng khoá `label` + `keywords{en,vi}`, mọi chuỗi NFC + trim + 1–48 ký tự + không
  ký tự điều khiển, 1–12 từ khoá mỗi ngôn ngữ không trùng sau fold, khoá lạ / kiểu sai → lỗi. Tên metadata không được là
  icon core (kit sở hữu) hoặc đã có. Đăng ký **cả lô hoặc không gì**. Dữ liệu tải qua hook: mục sai bị bỏ + một cảnh
  báo (không phản chiếu nội dung).
- **Công việc có giới hạn:** mỗi lần gọi / mỗi dữ liệu tải, query, `suggestions`, `icons` và chuỗi danh sách tên đều bị chặn ở một ngưỡng cố định, JS và PHP cùng giới hạn; các con số: [icon-picker › Gợi ý và giới hạn tập icon](../components/icon-picker.md#gợi-ý-suggestions-và-giới-hạn-tập-icon-icons) và [Tìm kiếm](../components/icon-picker.md#tìm-kiếm-và-dữ-liệu-tìm-kiếm).
- **Không HTML mới:** nhãn / từ khoá / tên vào DOM bằng `textContent` / `setAttribute('aria-label')`; hình icon chỉ qua
  `tdIcon()` (allowlist registry). Test XSS: nhãn site `<img onerror>` hiện nguyên văn.
- **Server là ranh giới tin cậy:** giá trị form chỉ là tên icon; picker chặn ở client nhưng client bất kỳ POST được
  chuỗi tuỳ ý → `td_icon_value()` (chuỗi khớp `^[a-z][a-z0-9-]{0,63}$` `/D` **và** `Td::hasIcon()`; khác → `null`) phải
  được gọi trước khi lưu. Tên chỉ đăng ký bên JS bị PHP từ chối (đăng ký cả hai phía).
- **CSP:** không `style=""`, không `<style>`, không `blob:` / `data:`; dynamic import cùng origin (`script-src 'self'`).
  Bề rộng popup + `max-height` ghi qua CSSOM.
- **Registry:** icon `source: "td"` (ADR 0039) vẫn qua allowlist tag / thuộc tính, khung 24, ≤ 64 node như mọi icon.

**Ghi chú v0.96.1 — `td-icon-picker` nhóm / nhãn / none / nạp lười** (plan v0.96.0-icon-picker):

- `groups` là dữ liệu site → `validateIconGroups()` (`src/icons/icon-search-schema.js`, PHP không nhận groups); sai → bỏ cả danh sách + một cảnh báo. Giới hạn (số nhóm, luật `key`, tổng tên): [icon-picker › Nhóm và hàng lọc](../components/icon-picker.md#nhóm-và-hàng-lọc-groups).
- Nhãn nhóm, `value-label`, "Không icon" vào DOM bằng `textContent`; id heading lấy từ bộ đếm, không từ `key`. PHP: `value_label` và nhãn tìm kiếm qua `Td::e()`; `value_label` sai bị bỏ.
- `none_value` / `none-value` giá trị là **từ cho phép thêm**, không phải icon: khớp regex `/D`, không trùng icon đã đăng ký; phía server vẫn BẮT BUỘC `td_icon_value($v, ['none_value' => …])` (không option → từ đó là tên lạ → `null`).
- Nạp lười chạy qua hook `loadSearchData` do site sở hữu (cùng origin, `script-src 'self'`); kit không thêm đường nạp mới, không `blob:` / `data:`, không `style=""`.
