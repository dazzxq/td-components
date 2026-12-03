[Tài liệu](../README.md) › [Tra cứu](README.md) › Bảo mật: ghi chú theo component

# Mô hình bảo mật: ghi chú theo component (6b–6v)

Mô hình đe doạ và bảo đảm của từng component bổ sung từ v0.37.0 (`td-table`, bộ lọc, `td-theme`, gallery, steps / timeline, menu tuỳ biến, hint, busy helper, overlay ngoài…). Nguyên tắc XSS, hatch, CSP và trách nhiệm của site: [Mô hình bảo mật](../internal/security-model.md).

<a id="security-model-components"></a>

## 6b. Chọn dòng `td-table` (v0.37.0)

[ADR 0018](../internal/decisions/0018-table-row-selection.md). Mô hình đe doạ: dữ liệu dòng (tên hiển thị, khoá) do người dùng khác
tạo; `rowKey` / `rowSelectable` / `onSelectChange` là callback của dev; lựa chọn là **trạng thái phía client**.

- **Khoá → form**: `name` → `setFormValue(FormData)` một mục mỗi khoá (`String(key)`). Kẻ tấn công gửi lên được **mọi
  chuỗi** (sửa DOM / gọi API / tự POST) → server **luôn** ép kiểu + kiểm quyền từng id (docs có ví dụ PHP). Khoá hợp lệ chỉ
  là chuỗi khác rỗng / số hữu hạn / `bigint` (`keyId`); object, `NaN`, rỗng bị loại. Khoá trùng (sau `String(key)`) →
  dòng sau không chọn được: client so trên toàn `data` (review SEC-2: không để `selectedRows` trả dòng khác dòng người
  dùng chọn), server so trong trang (docs: khoá phải duy nhất toàn cục, khoá ghép `tenant:id`). Docs PHP: CSRF token,
  mảng ≤ 500 chuỗi số thập phân, bỏ trùng, quyền + xoá trong một câu có điều kiện tenant / owner (không TOCTOU).
- **Đọc `row-key`** (review SEC-1): chỉ thuộc tính riêng của dòng hoặc getter trên chuỗi prototype của chính nó — dừng ở
  `Object.prototype` (prototype pollution `Object.prototype.id` không thành khoá); getter / proxy ném → dòng không chọn
  được, render không gãy.
- **Khoá không vào DOM**: dòng ↔ khoá qua `data-row-idx` → mảng trong JS; không escape, không lộ kiểu.
- **Tên ô tick** = chữ của ô `primary` sau render (`textContent`, bỏ nhãn card, ≤ 80 ký tự) đặt bằng `setAttribute`;
  thông báo `role=status` bằng `textContent`; mẫu nhãn thay `{label}` / `{n}` / `{max}` bằng **hàm** (chuỗi dữ liệu có
  `$&` / `$1` giữ nguyên chữ). Test: `<img src=x onerror=…>$&$1` trong ô primary → `aria-label` / status là chữ, không thực thi.
- **Callback fail closed**: `rowKey` ném → dòng không chọn được (cảnh báo một lần); `rowSelectable` ném → khoá;
  `onSelectChange` ném → `console.error`, event vẫn phát.
- **Không `style`**: cột chọn / màu dòng chọn chỉ từ `td.css` (CSP gate `td-table.selection*`).

### 6b'. Bảng cây `td-table tree` (v0.57.0)

[ADR 0030](../internal/decisions/0030-tree-table-treegrid.md), plan v0.57.0-tree-table. Mô hình đe
doạ như 6b; thêm: dòng con (lồng, phẳng `parent-key`, hay trả từ `loadChildren`) cũng do người dùng khác tạo; thao tác
hàng ("Xoá") phải luôn trúng **đúng dòng** sau khi cây đổi hình.

- **Cùng luật escape**: dòng con đi qua đúng đường vẽ của dòng gốc (giá trị ô escape, `render` vẫn là cửa tin cậy của dev).
  Tên nút mở / đóng = tên dòng (như ô tick), đặt bằng `setAttribute`; thông báo tải chậm qua `textContent`, mẫu nhãn thay
  bằng hàm. Khoá (kể cả khoá cha) không vào DOM.
- **Đọc `parent-key`** bằng cùng bộ đọc chống prototype pollution của `row-key` (`readKeyField`). Mồ côi / vòng lặp → gốc
  (không treo, không đệ quy vô hạn); khoá trùng → lá (không hai dòng tranh một trạng thái); > 16 cấp bị bỏ.
- **Đúng dòng**: tra cứu khoá → nút **sở hữu** của mô hình (không đánh chỉ số `data` bằng chỉ số cây — Codex r1 #4);
  `row-action` đọc `data-row-idx` lúc bấm; menu "Thao tác" của card đọc dòng lúc mở và kiểm lại lúc chọn (dòng đã rời
  bảng → không phát). Test: mở / đóng / `moveRow` phía trên rồi thao tác → `row` đúng.
- **`loadChildren`**: nhận `signal`, bị `abort()` khi `data` mới / ngắt; kết quả muộn (thế hệ cũ) bị bỏ — phản hồi cũ
  không bao giờ chèn vào cây mới. Kết quả không phải mảng = lỗi. Lỗi chỉ hiện chữ cố định (`labels`), không hiện
  `error.message`.
- **Kit không ghi dữ liệu app**: `data` / object dòng không bị sửa (test `Object.freeze` sâu); `moveRow` chỉ đổi cây trong
  bảng — server **luôn** kiểm quyền + ràng buộc cha (vòng, độ sâu) khi lưu; `canDrop` / `max-depth` chỉ là UX.
- **Không `style`**: thụt lề qua CSSOM `--td-table-tree-level` (số nguyên do kit tính), CSP gate `td-table.v057-*`.

## 6c. Bộ lọc ngoài, ẩn cột, `td-filter-chips` (v0.39.0)

Plan v0.39.0-filters-range QĐ 1–16. Mô hình đe doạ: giá trị bộ lọc đến từ **URL / form
của người dùng** (sửa được, chia sẻ được qua link) → không tin cậy ở mọi nơi kit chạm tới.

- **`td-table` không đọc / ghi `location` / `history`** và không render `filters` ở đâu cả: chỉ sao nông + đóng băng
  object app đưa (`__proto__` bỏ qua), trả lại qua `request-change` / `getState()`. App parse URL bằng `URLSearchParams`,
  server whitelist cột sort / kiểm từng tham số. `setState({ sort })` chỉ nhận `key` của cột `sortable` đã khai báo (khác →
  bỏ sort). **Race**: `requestId` tăng dần + `setState` bỏ phản hồi có `requestId` cũ — phản hồi về muộn không bao giờ ghi
  đè dữ liệu của yêu cầu mới hơn (kể cả khi app quên `AbortController`).
- **Ẩn cột** chỉ là trình bày (`hidden`), **không phải phân quyền**: dữ liệu của cột ẩn vẫn nằm trong `data` / DOM (ô có
  `hidden`). Cột người dùng không được xem → server đừng gửi. Nhãn cột trong menu "Cột" là `textContent`.
- **`td-filter-chips`**: dựng bằng DOM API — `label` / `value` / `key` / `id` là `textContent` / `setAttribute`, không
  có hatch HTML; ký tự điều khiển bị bỏ, độ dài bị cắt (`src/utils/filter-chips-model.js`, PHP `td__filter_items` cùng
  luật — test parity; review SEC-1: trần 200 chip **và** 800 mục được xét (`MAX_CANDIDATES`, hợp lệ hay không; JS duyệt theo
  chỉ số tới `min(length, 800)` — không bao giờ `for…of` trên mảng thưa dài), chuỗi thô cắt ở 4 × giới hạn **trước** regex / tách code point,
  bộ đếm hậu tố id theo base — O(n), một cảnh báo mỗi lần gọi). `href` / `clear-href` (review SEC-2, chống điều hướng
  mở): JS `cleanHref` giải theo `document.baseURI`, chỉ http(s) **cùng origin** (`url.origin === location.origin`),
  từ chối `//host`, `\`, scheme không kèm `//`; PHP `td__filter_href` chỉ nhận URL **tương đối** (không scheme, không
  `//`, không `\`) vì không biết origin. Bảng `HREF_CASES` (`src/utils/filter-chips-model.js`) là parity JS ↔ PHP.
  Không có opt-in cross-origin. Event `filter-remove` / `filter-clear`
  huỷ được (dispatch tay `cancelable: true`); không huỷ + link → trình duyệt điều hướng (không `target`, cùng tab).
- **Cổng SSR `filter-chips@1`** (bề mặt chèn markup): nhận tại chỗ chỉ khi **toàn bộ** cây khớp hợp đồng — tag, tập thuộc
  tính **chính xác** từng nút (thuộc tính lạ như `onclick` / `style` → từ chối), chữ cố định (`": "`, "Xoá tất cả"), lá
  chỉ có text, `aria-label` của × bằng chuỗi tính lại từ nhãn / giá trị, `href` qua lại `cleanHref` không đổi, "Xoá tất cả"
  có mặt ⇔ ≥ 2 chip bỏ được, và item đọc được đã ở dạng chuẩn hoá (không trùng id, đúng độ dài). Lệch bất kỳ → không lấy
  item nào từ markup, render rỗng + một cảnh báo; `items` gán sớm luôn thắng. Nội dung ô icon bị thay bằng icon registry.
- Test: `src/display/td-filter-chips.ssr.engines.browser-test.js` (markup bị sửa: `aria-label`, `data-removable`,
  `href="javascript:"`, `onclick`, phần tử thừa, dấu phân cách, phần tử trong giá trị, thiếu "Xoá tất cả"),
  `src/display/td-v039-filter-chips.engines.browser-test.js` (XSS label / value, `javascript:` href),
  `src/utils/filter-chips-model.test.js`, `test/php/td-ssr-filter-chips.test.js`.

## 6d. Palette `td-theme` (CLI, builder) và cầu portal theme (v0.42.0)

Bề mặt input mới: chuỗi màu và tên theme do **người dùng của CLI / builder** nhập (dev hoặc admin của site), thành CSS.

| Bề mặt | Luật | Ở đâu |
|---|---|---|
| Seed màu | Chỉ `#rgb` / `#rrggbb` / `rgb()` (`rgba()` không alpha < 1) — regex neo đầu-cuối, số có giới hạn chữ số, ≤ 64 ký tự, số không hữu hạn (`1e999`) bị từ chối; không `eval`, không `new Function`, không parse bằng DOM. Sai → `ThemeInputError` (CLI thoát 2, không in CSS) | `src/theme/palette.js` `parseSeed`, `src/theme/color.js` `parseColor` |
| Tên theme (`--name`) | Whitelist `^[a-z][a-z0-9-]{0,31}$`, không `light` / `dark` / `auto` → không thể thoát khỏi chuỗi selector `[data-td-theme="…"]` | `checkThemeName`, `selectors.js` `variantSelector` (ném lỗi nếu lọt) |
| CSS sinh ra | **Không bao giờ chép chuỗi input thô**, kể cả trong comment: seed được đọc thành số rồi in lại dạng hex; token là output của `toCss()` (hex / `rgb(R G B / P%)`) hoặc chuỗi cố định (bóng, vòng focus). Dòng cảnh báo AA chỉ chứa mã + tên token. Test: seed chứa `*/`, `<`, `;`, `}` bị từ chối trước khi tới serializer; mỗi dòng có tối đa một `*/` | `src/theme/serialize.js`, `serialize.test.js` |
| CLI | `node:util.parseArgs` strict (không tham số lạ / vị trí / lặp), mọi giá trị ≤ 64 ký tự; **không đọc / ghi file** (stdout / stderr); thông báo lỗi chỉ nêu tên cờ, không lặp lại input (chặn escape sequence của terminal); tính xong mọi thứ rồi mới ghi (lỗi nội bộ → thoát 3, stdout rỗng) | `bin/td-theme.mjs`, `bin/td-theme.test.mjs` (input độc hại) |
| Builder | Không inline script / style; xem trước bằng **constructable stylesheet** (`adoptedStyleSheets`, được phép dưới CSP strict — §3); CSS / JSON / chẩn đoán / bảng cặp viết bằng `textContent`; tải về qua Blob URL; chỉ import tương đối trong package. Không mở bằng `file://` | `src/theme/builder/*`, `test/theme/theme.spec.mjs` (CSP `'self'` + `style-src-attr 'none'`: 0 violation, input độc hại bị chặn tại chỗ) |
| Cầu portal (`bridgeTheme`) | Chỉ chép **allowlist** `THEME_TOKENS` (có version) + `color-scheme` + attribute `data-td-theme`, giá trị lấy từ `getComputedStyle` của vùng (đã là giá trị CSS hợp lệ), ghi bằng CSSOM `style.setProperty` (một giá trị, không chèn được khai báo); không đụng tên đã có inline; gỡ đúng những gì đã đặt | `src/utils/layers.js`, `td-v042-theme-scope.engines.browser-test.js`, CSP state `td-theme-scope.*` |

Ngoài phạm vi: một file CSS sinh ra do **site** sửa tay rồi phục vụ — là CSS của site (tin cậy như mọi CSS của site).

## 6e. Gallery ảnh `td-media-gallery` (v0.43.0)

Ranh giới ở [ADR 0021](../internal/decisions/0021-media-gallery-form-shape.md); mọi luật của §6 (URL một cổng, chỉ text, console không
in giá trị / lỗi gốc của adapter) áp dụng nguyên. Thêm:

- **Fail closed không bao giờ thành "xoá hết":** `items` hỏng hoặc `name` kết thúc `[]` → không có mục FormData **và** không có state khôi phục (một state rỗng khôi
phục lại sẽ gửi `name=` = xoá). Danh sách điều kiện: [trang component](../components/media-gallery.md#bảo-mật).
- **Vượt `max` không gửi gì** (JS `setFormValue(null)`, PHP: không control nào có `name`) — validity có thể bị bỏ qua
  (`novalidate`, `form.submit()`), nên hợp đồng an toàn ở tầng dữ liệu.
- **Một đường validate** (`validateItems` = `td__media_gallery_items`, bảng `GALLERY_CASES`): API (`value =`,
  `setSelection`) không hợp lệ bị từ chối, không đổi state; picker bỏ id sai / trùng.
- **Trần cứng:** số liệu đầy đủ ở [trang component](../components/media-gallery.md#bảo-mật) (một chỗ duy nhất).
- **Luồng cắt theo thế hệ + identity** (QĐ 12b): kết quả `adapter.get` / hộp cắt chỉ áp khi chưa abort, cùng thế hệ nguồn,
  cùng `li` còn trong lưới và cùng id — adapter phớt lờ `AbortSignal` cũng không ghi được gì; áp vào đúng ảnh, không theo
  index. Lazy get cùng luật (thế hệ + adapter + context + item + id).
- **Cổng hydrate riêng:** dấu `media-gallery@2`, allowlist attribute host, từng phần so với `render()` (attribute chính
  xác, text chính xác), hidden input đúng lớp / tên / giá trị / vị trí / `disabled`, ô alt chỉ thêm được `name` / `value`
  của bản no-JS. Lệch → render an toàn (không lấy node nào của markup lạ), chỉ giữ alt đang gõ + focus (theo id item).
- **Server phải** kiểm lại toàn bộ (count, distinct, quyền, crop / focal): danh sách ở [trang component](../components/media-gallery.md#bảo-mật).
- **v0.51.0 chú thích + giới hạn độ dài** (plan v0.51.0-gallery-caption, phụ lục ADR
  0021):
  - **Chỉ là chữ:** control được render **rỗng**, giá trị gán bằng property `.value`; nhãn / bộ đếm / lỗi qua
    `textContent` / `escapeHtml`; PHP `Td::e` (textarea in `"\n" . Td::e($caption)` — `</textarea>` thành
    `&lt;/textarea&gt;`, test XSS ở JS + PHP). Không HTML / markdown / link.
  - **Một hàm chuẩn hoá** `normCaption` = `td__media_caption` (bảng `test/ssr/media-text.cases.json`): CRLF / CR → LF,
    bỏ C0 trừ tab / LF, DEL, C1; UTF-8 hỏng (PHP) → `''`; **trần cứng 1000 code point** (cắt). **Ngân sách đọc thô**
    (Codex review r1 SEC-01): chỉ 4000 code point đầu được đọc **trước** mọi regex / replace (JS: bước đi theo code point
    có giới hạn; PHP: `substr` 16 000 byte rồi duyệt từng chuỗi UTF-8 hợp lệ theo khối, dừng ở code point thứ 4000 — byte
    sau đó không bao giờ được xem, UTF-8 hỏng **trong** 4000 code point đầu → `''`, review r2 #1) — mọi lối vào
    (picker, `setSelection`, khôi phục, `$items`) có chi phí cố định; PHP không đọc chú thích khi `caption` tắt (bảng
    `bounded` của `media-text.cases.json`, test 30 MB). Ký tự định hướng /
    zero-width giữ nguyên (chữ của người dùng — trang hiển thị của site tự quyết `unicode-bidi`).
  - **Ngân sách:** trần `items` / state khôi phục giữ 256 KiB (100 × 1000 chú thích BMP = 100 k đơn vị); 100 × 5 mục =
    500 biến `max_input_vars`.
  - **Giới hạn mềm không phải kiểm soát:** `alt-maxlength` / `caption-maxlength` chỉ đặt `customError` (chặn submit có
    validate) — không cắt, FormData vẫn gửi đủ, `novalidate` / `form.submit()` / no-JS bỏ qua được → **server tự kiểm độ
    dài** và trả 422. Parser chặt (`parseLimit` = `td__media_limit_opt`, bảng `media-limit.cases.json`); cảnh báo không
    in giá trị.
  - **CRLF trên dây:** trình duyệt gửi xuống dòng là CRLF (đã đo 3 engine) → server chuẩn hoá trước khi đếm.
  - **Vắng `[caption]` = giữ** (đã chốt với dsuite): gallery tắt `caption` / lệch phiên bản không bao giờ gửi `''` thay
    cho "không đụng tới" → không xoá chú thích ngoài ý muốn. Server phải đọc bằng `array_key_exists`, không `?? null`.
  - **Cổng hydrate:** control chú thích so như alt (chỉ lần nhận đầu mới cho `name` + `value` / **một** text node của
    textarea, giá trị so với state); bộ đếm / lỗi so từng byte; thứ tự hidden value < alt < chú thích < crop / focal.
    Ô chưa sửa không bao giờ ghi đè chú thích gốc (chế độ line chỉ hiện bản chiếu).
## 6f. Xác nhận bằng cách gõ + theo dõi thay đổi chưa lưu (v0.44.0)

| Bề mặt | Luật | Ở đâu |
|---|---|---|
| `typeToConfirm` (phrase) + chữ người dùng gõ | Chỉ là **text**: phrase vào `<strong>` bằng `textContent`, template nhãn (`TdModal.labels.typeToConfirm*`) tách ở `{phrase}` thành text node — không `innerHTML`, không `style`. So khớp sau chuẩn hoá (NFC, trim, gộp khoảng trắng), `===`; dài ≤ 100 code point. **Fail closed** (review r1 SEC-1): option có mặt mà sai (không phải chuỗi, rỗng / trắng, > 100) → `confirm()` reject `TypeError` thông điệp cố định, không mở dialog, không gọi `onConfirm` — không bao giờ rơi về confirm thường. Option được đọc **đúng một lần** (getter / Proxy ném → cùng lỗi; review r2 A). Phrase **không phải bí mật** (hiện trên màn hình) — cho dán. Kiểm tra là UX chống bấm nhầm, **không phải** kiểm soát quyền: server vẫn phải xác thực / phân quyền thao tác xoá | `src/utils/confirm-phrase.js`, `td-modal.js` `_typeToConfirm`, test XSS trong `td-v044-type-confirm.engines.browser-test.js`, CSP state `td-modal.type-confirm*` |
| Guard đóng (`beforeClose`) | Throw / reject → **ở lại** (fail safe cho dữ liệu) + `console.error` **chuỗi cố định**, không bao giờ in object lỗi của caller (review r1 SEC-3, cũng áp dụng cho `ignore()` và hộp `confirmDiscard` của tracker; `.then` của kết quả guard được đọc trong vùng bảo vệ — getter ném = từ chối, review r2 E); đang chờ: không chạy lại guard, không chạy action; đóng bằng code luôn thắng (không treo đăng xuất) | `td-modal.js` `_requestClose`, `td-drawer.js` `requestClose`, `td-v044-close-guard.browser-test.js` |
| `trackFormDirty` | Chỉ đọc `FormData` (không gửi đi đâu, không lưu storage); tên field `ignore` so bằng `===` / hàm của app; `beforeunload` chỉ `preventDefault()` + `returnValue = ''` (không thông điệp tuỳ biến); submit native chỉ được miễn **một lần**, chỉ khi `isTrusted` và điều hướng chính cửa sổ này (không `method=dialog`, target rỗng / `_self` theo attribute có mặt trước `<base target>`), xét `defaultPrevented` cuối cùng, hết hạn sau 1 s hoặc lần nhấn / chạm kế tiếp (review r1 SEC-2, r2 B-D); listener `window` chỉ có khi form bẩn | `src/utils/form-dirty.js`, `td-v044-form-dirty.engines.browser-test.js`, `test/engines/form-dirty.spec.mjs` |

## 6g. `td-steps`, `td-timeline` (v0.45.0)

Plan v0.45.0-steps-timeline. Dữ liệu (nhãn bước, tiêu đề / người làm / chi tiết sự
kiện, `href`) đến từ app — thường từ dữ liệu người dùng nhập (ghi chú đơn, tên khách) → không tin cậy.

- **Text, không HTML**: cả hai dựng bằng DOM API (`textContent` / `setAttribute`); không markdown, không `**bold**`, không
  tự nhận diện link (lỗi 3 của dcms2). Ký tự điều khiển bị bỏ, độ dài bị cắt, trần số phần tử (20 bước; 1 000 mục mỗi lần
  gán, 4 000 mục được xét, **5 000 mục tổng** qua `append` / "Xem thêm" — review SEC-02: vượt → bỏ phần thừa, một cảnh báo,
  tắt "Xem thêm") — `src/utils/steps-model.js`, `timeline-model.js`; PHP `td__steps_items` /
  `td__timeline_items` cùng luật (test parity).
- **Link** (`href` của bước, của tiêu đề, `actor.href`, `more-href`): cùng chính sách `cleanHref` (JS: http(s) cùng origin)
  / `td__filter_href` (PHP: chỉ tương đối) với `td-filter-chips` — bảng `HREF_CASES`.
- **Hook lười `renderDetails`** trả **Node** (app dựng — trách nhiệm của app, như mọi hook trả Node) hoặc chuỗi (luôn là
  chữ). Kết quả cũ bị bỏ theo thế hệ + `AbortSignal`, và kết quả của hook đã bị thay (SEC-01) không bao giờ hiện; trần
  `DETAIL_CONCURRENCY` (SEC-04) giữ chỗ fail closed nên nhiều mục `expanded: true` hay đổi hook không bắn ra hàng trăm
  request cùng lúc. Cơ chế abort, hàng đợi và các lúc xả: [timeline.md §5](../components/timeline.md#5-nội-dung-mở-rộng).
- **Không lộ lỗi / dữ liệu của app** (review SEC-03): `load-more-error` chỉ mang `{ kind: 'rejected' }`, không kèm lỗi gốc;
  mọi `console.warn` của hai component là chuỗi cố định (mã cảnh báo, hằng số, số đếm) — không bao giờ lặp lại giá trị /
  lỗi của caller (kể cả tên icon lạ).
- **Cổng SSR `steps@1` / `timeline@1`** (bề mặt chèn markup): đọc model từ markup (mỗi trường từ nút riêng, lá chỉ có text,
  `href` qua lại bộ lọc không đổi, đã chuẩn hoá) rồi **dựng lại cây từ model và so từng nút** với markup
  (`src/utils/ssr-tree.js`: tag, namespace, tập thuộc tính chính xác, text) — thuộc tính lạ (`onclick`, `style`), phần tử
  thừa, `data-state` lệch luật trạng thái, hai `aria-current`, `<time>` lệch nhóm / múi giờ, cấu trúc nhóm "Không rõ thời
  gian" sai → không nhận, vẽ rỗng + một cảnh báo. Hai ngoại lệ có chủ ý: chữ nhãn ngày (tính lại ngay) và ô icon — review
  ISSUE-1: ô **rỗng** hoặc chứa **đúng** SVG registry của tên đó (cùng cây, thuộc tính, namespace như `tdIcon()` / PHP
  `Td::icon()` in ra); SVG khác bất kỳ (thêm thuộc tính, thêm phần tử, `path` khác) → không nhận. `time-zone` trình duyệt không biết → vẽ lại từ model đã
  đọc (đã qua kiểm) theo múi giờ trình duyệt.
- Test: `src/display/td-{steps,timeline}.ssr.engines.browser-test.js` (markup bị sửa), `td-v045-*.engines.browser-test.js`
  (XSS mọi trường, `javascript:` href), `src/utils/{steps,timeline}-model.test.js`, `test/php/td-ssr-steps-timeline.test.js`.

## 6h. `td-diff` (v0.46.0)

Bề mặt input: **dữ liệu audit không tin cậy** — giá trị do người dùng khác nhập, khoá JSON tuỳ ý, cấu trúc lớn / sâu /
vòng lặp — đi vào DOM (JS) và HTML (PHP `td_diff` / `td_diff_snapshots`). Plan: v0.46.0-diff (git history).

| Bề mặt | Luật | Ở đâu |
|---|---|---|
| Chữ (khoá, nhãn, giá trị, option enum, `labels`, JSON view) | **Text only**: template đã `escapeHtml` (JS) / `Td::e` (PHP), không có hatch HTML, không link hoá, không markdown. C0 (trừ `\t` `\n`) / C1 bị bỏ; điều khiển hướng + Default_Ignorable_Code_Point (U+00AD, 034F, 061C, 115F–1160, 17B4–17B5, 180B–180F, 200B–200F, 202A–202E, 2060–206F, 3164, FEFF, FFA0, FFF0–FFF8, 1BCA0–1BCA3, 1D173–1D17A, TAG E0000–E0FFF; trừ bộ chọn biến thể FE00–FE0F) **hiện ra** `⟨U+…⟩` (span muted) — trang audit cho thấy đúng thứ đã lưu (Trojan Source, ASCII smuggling); mỗi giá trị và nhãn trong phần tử `unicode-bidi: isolate` (giá trị + `dir="auto"`) — Codex round 1 S3 |
| Định danh hàng (khoá) | **Khoá nguyên văn** (không chuẩn hoá, surrogate lẻ giữ nguyên) tới 1 000 ký tự; nhãn hiển thị cắt 200 nhưng hai khoá khác nhau luôn là hai hàng (không giấu thay đổi do cắt). Khoá > 1 000 ký tự: định danh riêng mỗi bên (không bao giờ ghép) + ghi chú quá lớn. Đoạn đường dẫn của `FieldDef` so nguyên văn — round 1 S1. PHP input gốc có UTF-8 hỏng: U+FFFD chỉ để hiển thị; khoá hỏng có định danh riêng (không ghép), giá trị so bằng byte gốc có trần, `FieldDef` có đoạn hỏng bị bỏ — round 2 A | `keyId` / `td__diff_keyid`, fixture `r1-prefix-collide`, `r1-nfc-nfd`, `r1-overcap-key` | `src/utils/diff-markup.js`, `td__diff_markup` (`php/td.php`) |
| Che (`masked`) | **Trình bày, không phải bảo mật**: server phải bỏ / che trước khi gửi. Item che: chỉ **chuỗi** được in (đã che ở server); giá trị khác không bao giờ được `String()` / duyệt / đưa vào JSON view (`"[ĐÃ ẨN]"`). Nhánh snapshot che theo `FieldDef` (khớp **tiền tố theo đoạn có kiểu**): không đọc (kể cả getter); mảng giá trị đơn có phần tử / đường dẫn che bên dưới = **một** lá che ở chính mảng (không hàng theo chỉ số, phần tử che không đọc, JSON view in cả mảng là `"[ĐÃ ẨN]"`) — round 1 I3 | `src/utils/diff-model.js`, test spy getter |
| Duyệt object (JS) | Chỉ plain object (`Object.prototype` / `null`) + mảng; khoá riêng (`Object.keys` trong `try`); getter ném / Proxy ném → `[không đọc được]`; class instance / Map / function → `[không hỗ trợ]` (không gọi `toString`); vòng lặp (theo tổ tiên) → `[vòng lặp]`; `__proto__` từ `JSON.parse` là một hàng thường | `diff-model.js` (`shapeOf`, `keysOf`, `flatten`) |
| DoS | Mọi trần chạy **trước** việc tốn kém: 10 000 nút / bên, 1 000 khoá / mảng / item, 500 hàng, độ sâu 6, 10 000 ký tự / giá trị, 300 000 / diff (**gồm chữ phần tử mảng**), mảng giá trị đơn đọc / giữ ≤ 200 phần tử mỗi bên (độ dài gốc giữ cho "+{n}"), **ngân sách việc chung 100 000** (phần tử được đọc, bước so sánh, phần tử tập, item — **giữ trước** chi phí của từng thao tác; không đủ → bỏ qua, mảng sau thành tóm tắt, so sánh "không so sánh được", ghi chú — round 2 D), container vượt trần không bao giờ được so sâu (tóm tắt không so được; so sâu gặp container > 1 000 phần tử / khoá → "không so sánh được" trước khi đọc giá trị — round 2 C), tập cắt ở 200 phần tử: khác biệt chỉ trong phần đã đọc → "không so sánh được" trừ khi bên kia đọc hết (round 2 B), JSON view 100 000 đơn vị (serializer riêng có ngân sách — không `JSON.stringify` trên input), so sánh sâu ≤ 10 000 bước. Chuỗi thô (giá trị, khoá, đoạn `FieldDef`) cắt **trước** mọi regex / kiểm UTF-8 / so sánh / khoá tập: JS ≤ 8 × trần đơn vị, PHP `substr` ≤ 16 × trần byte; chuỗi dài hơn 4 × trần so bằng tiền tố (giống → "không so sánh được"). Mảng thưa duyệt theo chỉ số tới trần. PHP: chuỗi JSON > 2 MB không decode, độ sâu 64 — round 1 S2 / I2 / I4 | `LIMITS` (`diff-model.js`) = hằng trong `td__diff_*`; test biên ± 1 + fuzz |
| Số | Số không an toàn / không hữu hạn không bao giờ hiện chữ số (sai) — `[số quá lớn]` / `[không hỗ trợ]`, luôn "Đổi" + "không so sánh được" (không giấu thay đổi thật); `json_encode(INF)` không bao giờ được gọi | `canonicalNumber` / `td__diff_number` |
| SSR `diff@1` | Nhận markup chỉ khi đúng dấu + hình tối thiểu; **không đọc dữ liệu ngược từ DOM** (không có state / event nào lấy từ markup — markup là HTML của chính site); dấu khác → một cảnh báo (không nội dung) + render từ property | `td-diff.js`, `td-diff.ssr.engines.browser-test.js` |
| PHP host | `attrs` allowlist (`on*`, `style`, `data-td-*`, tên của component bị chặn); `view` / `unchanged` theo whitelist; cảnh báo chỉ chứa mã lỗi | `td__diff_host`, `test/php/td-ssr-diff.test.js` |

## 6i. `td-check-matrix` (v0.47.0)

Bề mặt input mới: dữ liệu quyền (khoá hàng / cột, nhãn, ghi chú) của **app** + markup SSR có thể bị sửa trước khi JS tải
+ FormData là hợp đồng công khai của **form phân quyền** ([ADR 0022](../internal/decisions/0022-check-matrix-grid-form-shape.md);
trang người dùng [check-matrix.md](../components/check-matrix.md#bảo-mật)).

| Bề mặt | Luật | Ở đâu |
|---|---|---|
| Dữ liệu (JS property / `setData` / attribute `data` / khôi phục form / PHP) | **Một** đường validate (`validateMatrix` = `td__check_matrix_data`, bảng `MATRIX_CASES` chạy chung). Lỗi cấu trúc → **fail closed toàn bộ**: không control, **không mục FormData nào** — không bao giờ bỏ riêng một hàng (hàng vắng = thu hồi ở mọi cột), không bao giờ gửi marker rỗng thay dữ liệu. Khoá: regex `^[A-Za-z0-9][A-Za-z0-9_.:-]{0,127}$` (không `[` `]`, không `_` đầu — `_v` dành cho sentinel) hoặc số nguyên ≥ 0; cờ boolean đúng kiểu; trần 500 / 32 / 10 000 / 64, attribute `data` ≤ 512 KiB **UTF-8** ở cả hai phía (JS `matrixJsonBytes`, PHP `strlen` của đúng JSON nó in; vượt → fail closed `data-size`, PHP không in input nào — review r1 #2, test biên ±1 với ma trận dày ghi chú dùng chung `test/fixtures/check-matrix-dense.js`), state ≤ 256 KiB. Cảnh báo chỉ nêu loại lỗi, **không in giá trị** (test với khoá "SECRET"). **Khoá trùng tên thành viên của Object** (`constructor`, `toString`, `assign`, `prototype`, `hasOwnProperty`… — hợp lệ theo regex) — review r1 #1: mọi map khoá theo dữ liệu app trong model / component là `Object.create(null)` + `Object.hasOwn`, giá trị công khai (`value`) dựng bằng `Object.fromEntries` (định nghĩa, không gán qua chuỗi prototype); trước đó `cells.constructor.assign = …` ghi đè `Object.assign` toàn cục. Test: serialize / FormData đúng, `Object` / `Object.prototype` không đổi. PHP: mảng + `(object)` (stdClass) không có chuỗi prototype — an toàn | `src/utils/check-matrix-model.js`, `php/td.php` |
| Escape | Nhãn / mô tả / ghi chú → chữ (`escMatrix` = `htmlspecialchars(ENT_QUOTES)` từng byte); khoá chỉ vào `name` / `value` của form không JS (đã qua regex, vẫn escape); id từ id host + chỉ số, **không bao giờ từ dữ liệu**; không selector ghép từ dữ liệu; mẫu nhãn thay bằng hàm (`$&` giữ nguyên chữ); không lối HTML | `src/utils/check-matrix-render.js`, `td-v047-check-matrix.engines.browser-test.js` (XSS) |
| Ô khoá | `disabled` native + không bao giờ đổi qua ô / hàng / cột / nhóm / tất cả / phím / chạm / chế độ hẹp (ô hàng loạt đang ẩn bị từ chối bằng kiểm tra hiển thị). **Chỉ là UI**: sửa DOM / tự POST gửi được mọi cặp → server tự cưỡng chế khoá, chống leo quyền, CSRF, `lock_version` | component + docs |
| FormData + `max_input_vars` | Đủ tập, ô khoá-tick gửi đúng một lần; sentinel `name[_v]=1` **cuối cùng** — PHP cắt im lặng mục vượt `max_input_vars` (mục cắt = quyền thu hồi); server bắt buộc 422 khi thiếu `_v` (test PHP chứng minh `_v` mất trước) | `test/php/td-ssr-check-matrix.test.js` |
| Hydrate SSR (`check-matrix@1`) | Cổng so **từng node** với `renderMatrix({ ssr })` của `data` (attribute đúng tập + giá trị, chữ, số marker / hidden / sentinel, `name` / `value` mỗi checkbox khớp ô, id / `aria-controls` nhóm, ô icon chỉ nhận một SVG allowlist). Lệch bất kỳ (thêm `formaction` / `onclick` / hidden input, đổi cột của checkbox, input nhét trong ô icon, `data` hỏng) → **không lấy giá trị nào từ markup**, render an toàn từ `data`. Gắn lại (review r1 #4): `canRebind()` so **từng node** với `render()` của model / state hiện tại — chỉ cho phép trạng thái sống đã liệt kê (`tabindex` -1→0, `data-changed` / `data-col-active` / `data-active` / `data-layout-js` / `data-td-pressed` không giá trị, `aria-labelledby` của table, `aria-label` / `disabled` của ô hàng loạt trên thanh, chữ của dòng ghi chú / live region, SVG allowlist trong ô icon); lệch chỉ số, kind, `disabled` của ô khoá, id, quan hệ ARIA, attribute / handler / node thừa → render lại an toàn | `td-check-matrix.ssr.engines.browser-test.js` |
| CSP | Không `style=""` (PHP và JS); CSSOM theo instance chỉ một scalar `--td-check-matrix-max-height` (regex chặt + `CSS.supports`, không `calc()` / `var()` / `url()` / `;`) | CSP states `td-check-matrix.*` (gồm `max-height` 24rem và `calc(1px)` bị từ chối) |
| `mode="override"` (v0.95.0, [ADR 0040](../internal/decisions/0040-check-matrix-override-mode.md)) | Giá trị là enum chính xác `inherit` / `grant` / `deny` (so nghiêm ngặt JS + PHP). SSR `check-matrix@2` **không bao giờ được nhận tại chỗ**: cổng so từng node, chỉ đọc `<select>` của ô không khoá có giá trị thuộc enum, ngược lại render từ `data`; `mode` / marker / `data.v` phải khớp nhau. Server phải bắt buộc `_v === "2"`, ép khoá về chuỗi, từ chối mọi thứ ngoài ba chuỗi và **tự cưỡng chế khoá** | `src/form/td-check-matrix.js`, `php/td.php`, `td-v095-check-matrix.engines.browser-test.js` |
## 6j. `td-choice-group` + number stepper (v0.49.0)

| Bề mặt | Luật | Ở đâu |
|---|---|---|
| Text (`label`, `hint`, `unavailableLabel`, nhãn nhóm, `messages`) | `escapeHtml` / `textContent`; PHP `Td::e()` | `td-choice-group.js`, `php/td.php` `td_choice_group` |
| `value` của lựa chọn | Chỉ vào attribute đã escape; **so sánh chuỗi** khi tìm lựa chọn — không bao giờ ghép thành selector (`data-td-value` chỉ cho test / CSS của site) | `td-choice-group.js` |
| Màu swatch → sink **SVG `fill`** (presentation attribute, không phải inline style — CSP `style-src` không áp) | Chỉ qua `safeColor` (JS, `setAttribute('fill', …)` sau render) / `Td::safeColor` (PHP): hex 3/4/6/8, `rgb()` / `hsl()` chỉ số, tên chữ cái ≤ 24, ≤ 64 ký tự; từ chối `url(`, `var(`, `calc(`, `;`, `"`, `expression`, kiểu không phải chuỗi. Bảng ca chung `test/ssr/safe-color.cases.json` chạy cả Node lẫn PHP | `src/utils/css-safe.js`, `php/td.php`, `choice-options.test.js`, `td-safe-color.test.js` |
| URL ảnh swatch → sink `<img src>` | JS `safeMediaUrl` (https, http chỉ trên trang http, tương đối; không `data:` / `blob:` / `javascript:`; ≤ 8 KiB). PHP `td__media_url` (https / không scheme; `http:` chỉ khi `Td::allowHttpLinks(true)`). Bảng ca theo từng phía `test/ssr/media-url.cases.json`. Không `background-image: url()` (URL không vào ngữ cảnh CSS), không `srcset` | `src/utils/media-url.js`, `php/td.php`, `td-ssr-choice.test.js` |
| Dữ liệu `options` | Một cổng `normalizeOptions` cho property **và** cho dữ liệu đọc lại từ markup SSR (màu / URL kiểm lại); bản sao đông cứng, event `detail.option` không bao giờ là object nội bộ | `src/utils/choice-options.js` |
| Khối lượng công việc (review S1) | `CHOICE_LIMITS` = `Td::CHOICE_LIMITS` (test so hai bên): đọc ≤ 400 phần tử, nhận ≤ 100 lựa chọn, giới hạn code point từng trường kiểm **trước** mọi trim / regex (label / hint 200, note 100 bị cắt; value 200, swatch 128, image 8192 bị từ chối) → chi phí tỉ lệ với giới hạn, không với input. **Một** cảnh báo gộp (số đếm, không giá trị) ở JS, **một** `E_USER_WARNING` ở PHP. Test: 100 000 phần tử, chuỗi 5 MB | `choice-options.test.js`, `td-ssr-choice.test.js` |
| Giá trị chuẩn (review S2) | `canonicalValue` = `td__choice_value`: số → `String()` kiểu JS; chuỗi phải hợp lệ UTF-8 (PHP) / không surrogate lẻ (JS), không C0 / DEL / C1 (`\r` `\n` `\t` cũng từ chối), 1–200 code point, không trim; so trùng và in ra bằng giá trị chuẩn. Bảng ca chung `test/ssr/choice-value.cases.json` (+ surrogate lẻ cho JS, byte thô cho PHP) | `src/utils/choice-options.js`, `php/td.php` |
| SSR `choice-group@1` (bề mặt chèn markup) | **Preflight** trước mọi liệt kê (review r3): một lượt đi `firstChild` / `nextSibling` qua toàn cây với ngân sách — số node mọi loại (24 / lựa chọn + 64), độ sâu 8, ≤ 202 anh em mỗi container, ≤ 16 thuộc tính mỗi phần tử, độ dài thuộc tính (`value` 400, `fill` 256, `src` 16 384, còn lại 256), text / comment ≤ 4096 — vi phạm đầu tiên → không nhận (render mới + một cảnh báo cố định; dấu hiệu là một `Symbol`, không trùng dữ liệu); rồi đọc khung có giới hạn (≤ 100 lựa chọn, cắt theo cap trước khi chép). Cổng **riêng** (N radio): khung đọc theo đúng vị trí; lựa chọn đọc lại qua `normalizeOptions` (từ chối gì → không nhận); so với `render()` cho đúng các lựa chọn đó — allowlist thuộc tính radio (`type` `class` `id` `value` `name` `form` `autocomplete` `aria-labelledby` `aria-describedby` `checked` `required` `disabled`), `name` / `required` / `disabled` khớp host, mặt nút khớp **từng node** (circle chỉ thêm đúng `fill` của lựa chọn, `img` so `src` sau chuẩn hoá); phần tử form-associated **chỉ** là các radio. Lệch → render an toàn (không lấy state từ ứng viên ngoài khung) | `td-choice-group.js` `canHydrate`, `td-choice-group.ssr.engines.browser-test.js` |
| FormData | Radio ở nhóm riêng `form=""` (không form owner, [ADR 0023](../internal/decisions/0023-unowned-radio-group.md)) → không bao giờ vào FormData; chỉ host gửi | engines test |
| Stepper | Không thêm đường dữ liệu mới: bấm − / + đi qua `_stepBy` → `_commitValue` chuẩn BigInt sẵn có (cùng cổng 30 chữ số). SSR: hai nút được so đúng `render()` (`_ssrStepOk`) rồi mới được miễn khỏi luật "đúng một control" (`TdFormElement._ssrVerifiedParts()`); cây con của chúng vẫn qua allowlist thẻ / thuộc tính; nút `type=submit` / thuộc tính lạ → từ chối | `td-number-input.js`, `td-number-input.ssr.engines.browser-test.js` |

Server **vẫn phải** kiểm giá trị lựa chọn thuộc tập hợp lệ của sản phẩm, tồn kho và giới hạn giỏ (kit chỉ là UI).

## 6k. `td-rating`, `td-carousel` (v0.50.0)

- **Chữ chỉ là text**: nhãn (`TdRating.labels`, `TdCarousel.labels`, `label` của carousel) đi qua `textContent` /
  `setAttribute` (JS) và `Td::e` (PHP); template `{value}` / `{n}`… thay **một lượt** (giá trị không bao giờ được mở rộng
  lại). Không có option `labels` ở PHP (R13). Không có hatch HTML mới phía JS.
- **Số được kiểm theo dạng trước khi dùng**: `value`, `max`, `count` của rating chỉ nhận đúng dạng số (luật + khoảng:
  [rating.md#attribute](../components/rating.md#attribute)); carousel `per_view` / `dots` / `step` cũng kiểm theo dạng.
  Sai → mặc định / không có đánh giá (+ cảnh báo), không bao giờ chèn chuỗi thô vào attribute / CSS.
- **CSP**: tô sao chính xác và khung carousel chỉ dùng CSSOM (`style.setProperty('--_td-rating-fill', …)`); PHP không in
  `style="…"` (bậc `data-fill` 10 % do `td.css`). Probe hướng cuộn RTL dựng phần tử ẩn bằng CSSOM. CSP states
  `td-rating.*`, `td-carousel.*`: 0 violation.
- **Khung carousel (Codex review S2)**: mọi node khung kit sở hữu (viewport, track, controls, nút, bộ đếm, khung chấm,
  từng chấm `button[type=button]`, vùng thông báo) phải đúng thẻ + class + **allowlist attribute** (`FRAME_ATTRS` trong
  `td-carousel.js`); có attribute khác (`onclick`, `form`, `formaction`, `popovertarget`, `style`…) → **thay** bằng node mới
  của kit (không gỡ tại chỗ). Gắn lại sau khi tách (`canRebind()` = false) chạy lại cùng phép kiểm: node còn đúng giữ nguyên
  (identity + focus), node bị sửa lúc tách bị thay; slide không bao giờ bị chạm. Vòng 2: viewport được kiểm **ở mọi
  nhánh** (kể cả khi thiếu track), và chỉ chứa đúng track — phần tử khác trong viewport thành **slide** (nội dung của site,
  như con lạc của host; kit không lọc nội dung slide), không bao giờ là một phần của khung.
- **Cổng SSR**: `rating@1` nhận tại chỗ chỉ khi markup khớp, lệch thì render lại từ attribute
  ([rating.md](../components/rating.md#php--td_rating)). `carousel@1` không bao giờ render lại slide; phần **khung** lệch
  (nút là `<a href="javascript:…">`, phần tử thừa trong thanh điều khiển) bị thay bằng phần của kit / bỏ đi.
- **`attrs` của PHP**: allowlist, tên kit sở hữu bị chặn (`td__reserve`); luật đầy đủ ở
  [rating.md](../components/rating.md#php--td_rating).
- Test: `test/php/td-ssr-rating.test.js`, `test/php/td-ssr-carousel.test.js` (escape `<script>`, `attrs` độc hại, option
  `labels` bị bỏ qua), `src/display/td-v050-rating.engines.browser-test.js` / `td-v050-carousel.engines.browser-test.js`
  (markup bị sửa không chạy được `onclick` / link `javascript:`).

## 6l. `td-toggle` tone / locked, `td-choice-group` segmented (v0.52.0)

- **`locked` là UI, không phải kiểm soát truy cập.** Sau nâng cấp, mọi kích hoạt của người dùng (chuột, chạm, Space,
  `<label>` bao / `<label for>` ngoài) bị huỷ trong `_onInputClick` (cùng đường với `controlled` / pending), không `change`,
  `commit()` bị bỏ qua. **Trước nâng cấp và khi tắt JS** control là checkbox native: không có `readonly` cho checkbox, CSP
  cấm `onclick`, `disabled` làm mất focus + mất khỏi form → Space và `<label for>` ngoài **vẫn lật được** (CSS
  `pointer-events: none` trong `@media (scripting: enabled)` chỉ chặn chuột / chạm trên công tắc). Hành vi này có test
  (`src/form/td-toggle.ssr.engines.browser-test.js`). **Server phải bỏ qua / từ chối thay đổi của field đang khoá.**
- **Chữ chỉ là text**: `status-text`, `locked-reason`, `TdToggle.messages.*` → `textContent` (JS) / `Td::e` (PHP), cắt ở
  200 code point cả hai phía; `tone` theo allowlist (`success` / `warning`, PHP: giá trị khác → một cảnh báo cố định, không
  in giá trị). Chữ của span mô tả khi nhận markup SSR là **trạng thái** (ghi lại từ attribute / `messages`), không bao giờ là
  HTML: khung SSR chỉ nhận span text-only (`children.length === 0`).
- **Icon (`icon` của choice-group, slot `lock` / `clock` của toggle)**: tên qua regex `/^[a-z][a-z0-9-]{0,63}$/` + registry
  (JS `hasIcon`, PHP `Td::icon`) trước khi vào attribute `data-td-icon`; SVG luôn dựng từ registry (`fillIconSlots` /
  `Td::icon`). Khi nhận markup segmented, ô icon chỉ được chứa `<svg>` (namespace SVG) hoặc rỗng — có thứ khác → không nhận;
  SVG được vẽ lại từ registry.
- **`attrs` / `input_attrs` của PHP**: tên kit sở hữu (`tone`, `status-text`, `locked`, `locked-reason`, `aria-readonly`) bị
  chặn (`td__reserve`); `aria-describedby` của site được giữ và nối trước id của kit.
- Test: `test/php/td-v052-php.test.js` (escape `<script>` / `<img onerror>`, tên giữ chỗ, cắt 200), `src/form/td-v052-toggle-*.engines.browser-test.js`,
  `src/form/td-v052-choice-segmented.engines.browser-test.js` (icon `"><img…>` bị bỏ), `test/engines/toggle-locked-a11y.spec.mjs`.

## 6m. `TdMenu` mục tuỳ biến (v0.53.0)

- **Không đường chuỗi → DOM.** `render(ctx)` phải trả `Element` (`instanceof Element`); chuỗi (kể cả HTML / `TrustedHTML`
  ép thành chuỗi), số, `DocumentFragment`, Text node, Promise → hàng bị bỏ + `console.warn` **cố định** (không ghép dữ
  liệu của caller). `label` của item custom → `textContent`; `id` → `setAttribute('data-item')`.
- **Element của caller không bị đổi**: kit chỉ append (không clone, không thêm attribute / class / style, không
  `fillIconSlots` trong nội dung). Element **đang gắn** trong trang bị từ chối (append sẽ giật nó khỏi trang).
- **Không rò listener / tham chiếu**: mỗi hàng một `AbortController`; `signal` abort khi menu đóng (mọi lý do) hoặc khi hàng
  bị bỏ (kể cả `render` ném sau khi đã gắn listener); session không giữ element sau khi đóng. `ctx.close()` cũ không đóng
  menu mới hơn.
- **CSP**: kit chỉ thêm class + text; nội dung của caller phải sạch CSP (không `style="…"`, không `<style>`).
- Nội dung trong menu **không phải kiểm soát quyền** — thao tác vẫn phải được server kiểm.
- Test: `src/feedback/td-v053-menu-custom.browser-test.js` (chuỗi `<img onerror>` không thành DOM, mọi đường từ chối,
  abort theo từng lý do đóng, 50 lần mở / đóng), `src/feedback/td-v053-menu-custom.engines.browser-test.js`, CSP state
  `td-menu.panel-*`.

## 6n. Gợi ý: `helper-text`, `<td-hint>`, `td_hint()` (v0.54.0)

- **`helper-text` / `setHelper()` / PHP `helper_text` luôn là chữ**: `textContent` (JS), `Td::e()` (PHP) — không có đường
  chuỗi → HTML. `on-text` / `off-text` của `td-toggle` cũng vậy (≤ 200 code point, cắt như `status-text`).
- **`<td-hint>` không bao giờ đọc / ghi `innerHTML`**: không render; con của nó là node của trang (DOM tin cậy của dev, như
  hàng custom ADR 0026). Control kit lấy `<td-hint>` con ra trước lần render đầu và gắn lại **đúng node đó** (không clone,
  không sanitize, không đọc HTML) — nội dung của site phải sạch CSP.
- **Liên kết `for`**: chỉ đọc / ghi `aria-describedby` (token id), gỡ **đúng token đã ghi** (không xoá id của trang); tìm
  đích bằng `getElementById` trong cùng tree scope (không vượt shadow root). Không đọc / ghi attribute nào khác của đích.
- **Chờ control kit chưa define (Codex impl r2):** một broker cấp module — đúng **một** `customElements.whenDefined(tag)` cho
  mỗi tag trong suốt vòng đời module; hint đăng ký / huỷ (WeakRef ổn định mỗi hint, không trùng, không giữ hint đã bỏ);
  gỡ / gắn lại đích, ngắt / nối hint, render lại control cha bao nhiêu lần cũng không thêm reaction nào. Chỉ tag `td-*` chờ
  (chỉ control kit có hợp đồng liên kết); phần tử khác (kể cả custom element của site) được nối `aria-describedby` ngay.
  Khi tag được define, chỉ hint **còn kết nối** được kiểm lại. Test: 2 000× mỗi đường → 1 lần `whenDefined`.
- **PHP `td_hint($for, $content)`**: chuỗi = chữ; markup **chỉ** qua `Td::html()` (`TdTrustedHtml`, hatch tường minh đã có
  của `td_carousel` — §2); không bao giờ bọc nội dung người dùng nhập. `for` / `id` / `class` / `data-td-*` là tên của kit
  trong `attrs`; `$for` rỗng / có khoảng trắng → không in gì.
- Gợi ý **không phải kiểm soát** gì cả (chỉ mô tả). Test: `src/base/td-v054-helper.engines.browser-test.js`,
  `src/form/td-v054-hint.engines.browser-test.js`, `test/php/td-v054-php.test.js` (escape, `Td::html`, tên giữ), CSP state
  `td-hint.for-native`, `td-input-field.v054-rich-hint`.

## 6o. Tiền tố / hậu tố, `locale` của number (v0.55.0)

- **Affix chữ** (`prefix` / `suffix` / `unit-label`, PHP `prefix` / `suffix` / `unit_label`) luôn là **chữ**: `escapeHtml()`
  trong `render()`, `Td::e()` trong PHP; không có đường chuỗi → HTML.
- **Icon** (`prefix-icon` / `suffix-icon`, PHP `prefix_icon` / `suffix_icon`) là **tên** tra registry: JS escape vào
  `data-td-icon`, `fillIconSlots()` dựng SVG bằng DOM API từ định nghĩa đã kiểm (tên lạ → ô rỗng); PHP `Td::icon()` (tên lạ →
  `''`). Ô icon trong markup SSR chỉ được so theo attribute — SVG bên trong được vẽ lại từ registry khi bind (không tin SVG
  của server), và vẫn đi qua allowlist thẻ / attribute SVG của `_ssrUnsafe()`.
- **Con `[slot="prefix"|"suffix"]`** là node của chính trang (DOM tin cậy của dev, như `<td-hint>` con / hàng custom ADR
  0026): kit chỉ **chuyển chỗ** (không clone, không đọc / ghi `innerHTML`, không sanitize), không đổi attribute của nó. Không
  có API nhận chuỗi HTML cho affix (PHP cũng không — Q4).
- **Slot affix chỉ trên host không có `data-td-ssr`; trên host SSR chúng bị cổng hydrate từ chối** (Codex security r1
  SEC-01): markup SSR sửa được trước khi JS tải, nên con `[slot]` của host SSR **không** được lấy ra trước `canHydrate()` —
  chúng là node lạ như mọi node khác → `_markupMatches` / `_ssrUnsafe` từ chối → render an toàn, con bị bỏ (một
  `<input type=hidden>` / `<button formaction>` tiêm vào không bao giờ vào form; FormData chỉ có field). Khi gắn lại, chỉ vỏ
  slot **đúng node kit tạo, còn nguyên** (một attribute `class` đúng, chỉ chứa node slot ban đầu) được gỡ trước khi so;
  vỏ bị sửa / vỏ lạ vẫn hiện trước cổng (→ render lại) và lần mount sau dựng vỏ mới chỉ với node slot ban đầu.
  Codex impl r2: `<td-hint slot="prefix|suffix">` con của host SSR cũng là con slot (không phải gợi ý) — không bị lấy ra
  trước cổng, cùng bị từ chối và bỏ.
- **`locale`** chỉ chọn trong tập dấu cố định (`.` `,` khoảng trắng, rỗng): bảng tĩnh; ngoài bảng thì ký tự Intl trả về phải
  thuộc đúng tập đó (NBSP / NNBSP chuẩn hoá) — không bao giờ chèn ký tự tuỳ ý vào hiển thị hay vào `parseLoose`. Giá trị gửi
  đi vẫn chỉ là chuỗi chuẩn. Cảnh báo PHP chỉ ghi tên option + kiểu + độ dài (không giá trị).
- **Phím thập phân ảo:** `.` / `,` chỉ được đổi thành dấu thập phân của ô khi `decimals > 0` và ô chưa có dấu đó — qua cùng
  `_structureOk()` + `edit()` như mọi phím (không có đường chèn ký tự mới).
- Test: `src/form/td-v055-affix.engines.browser-test.js`, `src/form/td-v055-number.engines.browser-test.js`,
  `test/php/td-v055-php.test.js` (escape chữ / tên icon / `unit_label`, byte cũ), `test/ssr/number-locale.cases.json`.

## 6p. `td-selection-bar` (v0.95.0)

- Nhãn là chữ (không lối HTML) và `detail.ids` đến từ DOM nên server phải kiểm quyền từng id: luật đầy đủ ở [selection-bar.md › Bảo mật](../components/selection-bar.md#bảo-mật).
- Biến runtime `--td-selection-bar-offset` chỉ đặt qua CSSOM trên `<html>` (một writer), giá trị là số px đã đo — không chuỗi từ site.

## 6q. Ảnh option `td-dropdown` (v0.95.0)

`image` đi qua `safeMediaUrl` (JS) / `td__media_url` (PHP) — cùng cổng và cùng trần 8 KiB như ảnh của choice-group (§6j) — rồi
`escapeHtml` / `Td::e` vào thuộc tính `src` trong nháy kép. Không bao giờ vào `url()` của CSS. Không `referrerpolicy` (đồng bộ
choice-group). Chỉ được tải khi menu mở (`loading="lazy"`) hoặc cho option đang chọn trên trigger. Site muốn CDN phải mở `img-src`.

## 6r. Cửa sổ preload của lightbox (v0.95.0)

`ahead` / `behind` trần 5. Preload khác origin **tắt mặc định**; `allowCrossOrigin` chỉ thu hẹp: hàm được gọi với (URL chuẩn hoá,
bản sao item) **chỉ cho ảnh khác origin**, bọc `try/catch`, ném lỗi = từ chối; `true` = mọi origin. Request suy đoán dùng
`referrerPolicy = 'no-referrer'`. URL vẫn qua cổng SEC-01/02 trước mọi request. `Save-Data` tắt preload. Request cũ đang bay bị
huỷ (gỡ handler, `src = ''`).

Nút toolbar bật/tắt (v0.96.0): `pressed(ctx)` chỉ tính là bật khi trả đúng `=== true` (throw / giá trị khác → tắt, fail closed);
`pressedIcon` chỉ là tên qua `icon()` (registry, `NAME_RE`), không HTML. Thenable nhận bằng `typeof r.then === 'function'` trong
`try` (getter `then` ném lỗi không làm vỡ), chốt settle một lần (resolve + reject / gọi hai lần → chỉ lần đầu), callback trễ của
nút đã thay / phiên đã đóng bị bỏ (so danh tính entry + `session.token`). `console.warn` chỉ thông điệp tĩnh + đối tượng lỗi, một
lần mỗi id + loại mỗi phiên.

## 6s. `.td-card` / `td_card()` (v0.95.0)

CSS-only, không JS. `href` qua `Td::safeUrl`, **`mailto:` / `tel:` bị từ chối** (thẻ tĩnh `div.td-card`, không link chết);
`target` trong `Td::TARGETS`, `_blank` → `rel="noopener noreferrer"`. Ảnh **fail closed**: `src` và **từng** URL trong `srcset` qua
`td__media_url`, một ứng viên hỏng → bỏ cả `srcset`; không `src` dùng được → ô placeholder (icon registry). Tiêu đề / meta / badge là
chữ (`Td::e`). `attrs` qua allowlist; `role`, `tabindex`, `aria-label`, `aria-labelledby`, `data-td-*` là của kit và bị bỏ.

## 6t. `td-page-actions` mirror + `td_page_actions()` (v0.96.0)

- **Bản sao uỷ quyền, không `cloneNode`**: `safeClone` dựng lại nút mới — gốc chỉ `a` / `button` (`type="button"`);
  attribute theo allowlist (`class`, `aria-label`, `aria-disabled`, `aria-hidden`, `title`; link thêm `target` / `rel` /
  `download`, `_blank` luôn có `noopener`); `href` qua `safeButtonHref` (gốc khoá → không `href`). Bỏ `id`, `data-*`, ARIA
  idref, `style`, `on*`; bỏ hẳn `script` / `style` / `template` / `iframe` / `object` / `embed` / `img` / form control /
  media / `canvas`; SVG dựng lại theo allowlist của bộ icon (`SVG_TAGS` / `SVG_ATTRS`); HTML khác thành chữ; sâu ≤ 8.
  → không trùng id, hook `data-*` của site không bắn hai lần, không `javascript:` qua bản sao.
- Bấm bản sao = `click()` nút gốc (cùng đường người dùng bấm → không vượt kiểm quyền / confirm của site); gốc khoá kiểm
  lúc click. `mousedown` trên bản sao bị chặn (không cướp focus).
- Container mirror `aria-hidden="true"` + bản sao `tabindex="-1"`; menu mở từ bản sao trả focus về nút gốc khi đóng.
  `mirror` chỉ nhận id (trong cùng root) hoặc `Element`; host / con / tổ tiên của host bị từ chối.
- CSP: không attribute `style`; chỉ CSSOM `setProperty` cho khoá `--td-*` chép từ host / nút gốc.
- Menu `data-td-menu`: `ctx` từ `data-td-menu-*` của nút gốc (khoá dành riêng của TdMenu bị loại); nhãn là chữ.
- PHP `td_page_actions()`: nhãn `Td::e`; `href` qua `Td::safeUrl` (hỏng → `<button>` + warning); `target` trong
  `Td::TARGETS`, `_blank` → `rel="noopener noreferrer"`; `attrs` qua allowlist, `data-td-*` của site bị bỏ; marker của kit
  (`data-td-tone` ∈ {primary, danger}, `data-td-in-menu`, `data-td-menu`, `hidden`) do kit đặt qua tham số nội bộ của
  `td__button`.
## 6u. Busy helper `setButtonBusy` / `runWithButton` (v0.96.0, ADR 0043)

Một listener `click` capture trên `document` (cài lần đầu có nút bận, không bao giờ gỡ, `WeakSet` theo document) chỉ **chặn**
(`preventDefault` + `stopImmediatePropagation`) click có `.td-btn[aria-busy="true"]` trên `composedPath()`; không phát sinh
hành động. Spinner / nhãn cho markup viết tay dựng bằng `createElement` / `createElementNS` (không `innerHTML`, không `style`).
Snapshot link (`href`, `tabindex`, `role`, `aria-disabled`) trong `WeakMap`, trả lại **nguyên văn** chuỗi site đã đặt (không phải
đầu vào mới, không nới whitelist; `<td-button>` vẫn qua `_linkHref()`). Không `instanceof` / `Function.name`. Bận không thay cho
idempotency phía server (docs button).
## 6v. UI ngoài mở chồng lớp chặn (v0.96.0, ADR 0042)

`registerExternalOverlay(matcher)` (selector | Element | hàm) + attribute `data-td-external-overlay`, chỉ xét **con trực
tiếp của `<body>`**. Matcher là input của developer (cùng mức tin như callback). Selector được kiểm trên một
`DocumentFragment` trước khi lưu; sai / kiểu khác → `console.error` **cố định**, trả hàm no-op, không throw. Hàm ném lỗi →
coi như không khớp, `console.error` cố định (không in `err` / chuỗi của site). Kit chỉ **bỏ** `inert` / bẫy Tab / bắt Escape /
đóng-bằng-nền cho phần tử khớp đang hiện và nằm trên lớp chặn trên cùng; không ghi attribute / class / style lên nó, không
`aria-hidden`, không `inert` ngược. Rủi ro còn lại: selector rộng làm nội dung phía sau modal thao tác được → đây là UX, server
vẫn kiểm quyền (xem §7). Không đăng ký gì → đường cũ (fast path, observer không notify).
