[Tài liệu](../README.md) › [Tra cứu](README.md) › Bảo mật: media picker

# Mô hình bảo mật: media picker / media field

Mô hình đe doạ và các bảo đảm của media picker / media field (v0.32.0). Nguyên tắc XSS, hatch, CSP và trách nhiệm của site: [Mô hình bảo mật](../internal/security-model.md).

<a id="security-model-media-picker"></a>

## 6. Media picker / media field

v0.32.0, ranh giới ở [ADR 0013](../internal/decisions/0013-media-picker-boundary.md). Mô hình đe doạ: dữ liệu adapter (tên file,
metadata, nhãn facet / descriptor, chữ lỗi) do **người dùng khác** tạo ra (tên file upload, alt, tag) → coi là không
tin cậy; adapter và descriptor do dev của site viết nhưng chạy trong trình duyệt → không phải lớp phân quyền.

- **URL — một cổng duy nhất `safeMediaUrl`** (`src/utils/media-url.js`): mọi `src` của picker và field (thumbnail,
  preview, poster, `preview-src`) resolve theo `document.baseURI` rồi chỉ nhận `https:`, `http:`
  khi chính trang là `http:` (không hạ cấp), `blob:` chỉ khi gọi với `allowBlob` (preview cục bộ); từ chối
  `javascript:`, `data:`, `file:`, `mailto:`, mọi scheme khác, chuỗi > 8 KiB → không có `<img>`. PHP `td_media_field()`:
  `Td::safeUrl()` rồi loại thêm `mailto:` / `tel:`. URL **không bao giờ** là danh tính hay giá trị form (danh tính =
  `assetId`).
- **Chỉ render text**: mọi chuỗi từ adapter / descriptor / `messages` / nhãn (tên, badge, facet, option, `label`,
  `helpText`, `userMessage`, `fieldErrors`, `preview-alt`, `prompt`) gán bằng `textContent` / escape. Không descriptor,
  message hay hook nào nhận HTML — picker **không thêm hatch** nào vào §2. Không `style="…"`, không `<style>`, không
  handler inline; DOM dựng bằng DOM API. Hộp xác nhận "bỏ thay đổi" truyền Node (không chuỗi HTML) cho `TdModal.show`.
- **Capability không phải quyền**: cờ `capabilities` (top-level và per-asset, per-asset chỉ thu hẹp) chỉ ẩn / hiện nút.
  Server phải kiểm quyền cho **mọi** request mà adapter gửi (list theo scope, get, upload, update, delete, download).
- **Upload**: `accept` / `maxSize` của dropzone chỉ là UX. Server phải kiểm magic byte (không tin `Content-Type` /
  đuôi file), re-encode ảnh (bỏ metadata / payload lạ), giới hạn dung lượng và kích thước điểm ảnh, đặt tên lưu trữ do
  server sinh, dedup bằng hash; không phục vụ file upload từ cùng origin với quyền chạy script.
- **Lỗi**: UI chỉ hiện `userMessage` (cắt 200 code point) hoặc nhãn `labels.error.{code}`; **không bao giờ**
  `err.message` (exception thô, SQL, đường dẫn lưu trữ). `fieldErrors` chỉ nhận own key chuỗi (bỏ `__proto__` /
  `constructor` / `prototype`), giá trị mảng chuỗi (≤ 5 / key, mỗi chuỗi ≤ 200). Console chỉ nhận chuỗi `<thao tác> failed (<code>)` — không bao giờ lỗi gốc / response / URL (có thể mang token). Lỗi
  upload chuyển cho dropzone dưới dạng `new Error(userMessage || labels.uploadError)` để dropzone (vốn hiện
  `err.message`) không lộ chuỗi thô. Event `operation-error` không mang chữ lỗi.
- **FormData của field** (API công khai): `name=<assetId>` hoặc `name[id]` / `name[alt]` / `name[crop]` (crop JSON v1 đã
  validate: số hữu hạn, 0..1, `x + width ≤ 1`, `y + height ≤ 1`, ≤ 512 ký tự; sai → `null`). Usage + `name` kết thúc `[]`
  → không gửi (fail closed, JS = PHP). Server vẫn phải kiểm `assetId` (tồn tại, đúng loại, quyền dùng), cắt alt, validate
  lại crop. State khôi phục form chỉ gồm `{"v":1,"id","alt","crop"}` — không URL xem trước (URL ký), không nhãn server;
  khôi phục → ảnh lấy lại bằng `adapter.get(id)` theo phiên hiện tại.
- **Giới hạn payload adapter** (`LIMITS`): ≤ min(limit, 100) mục / trang, chuỗi hiển thị ≤ 500 code point, ≤ 10 badge,
  ≤ 20 facet, ≤ 200 option, ≤ 50 field descriptor; phần thừa bỏ + một cảnh báo chỉ có số lượng. Xử lý cũng có giới
  hạn: mỗi danh sách chỉ duyệt tối đa 4 × giới hạn. `metadata` chỉ giữ key của `assetFields`; giá trị vượt
  `VALUE_LIMITS` (text 10 000, textarea 100 000, url 2 048, multiselect 200 mục) → trường bị khoá, không gán, không gửi.
  `readonly` (và mọi control trừ `multiselect`) chỉ nhận scalar (chuỗi ≤ 10 000, số hữu hạn, boolean, null); object /
  mảng → khoá, không bao giờ `JSON.stringify` / duyệt giá trị adapter.
- **Preview lười của field**: đổi adapter / context → huỷ `get` đang chờ trước khi lấy lại; kết quả kiểm thế hệ request +
  thế hệ nguồn + adapter + context (chống TOCTOU khi adapter cũ phớt lờ signal).
- **Referrer**: mọi `<img>` có `referrerpolicy="no-referrer"` cố định — URL ký và đường dẫn trang quản trị không lộ qua
  `Referer` tới CDN / bucket. Hệ quả cho site: CDN chống hotlink phải chấp nhận referer rỗng; CSP `img-src` phải cho
  origin ảnh của adapter (`blob:` chỉ khi muốn thumbnail xem trước của dropzone).
- **Request**: mọi lời gọi adapter nhận `AbortSignal`; kết quả của request cũ bị bỏ kể cả khi adapter phớt lờ signal
  (không có trạng thái "kết quả cũ thắng" hiện dữ liệu sai ngữ cảnh). Trang list không bao giờ lấy từ cache; chỉ
  facet + asset theo id được giữ trong một lần mở (xoá khi đóng), không
  localStorage (không lưu dữ liệu media của người dùng trước cho người dùng sau trên máy chung).
- **Không toàn cục**: không biến trên `window`; `configureDefaults` là registry cấp module.

**Bổ sung v0.33** ([ADR 0013 › Bổ sung v0.33](../internal/decisions/0013-media-picker-boundary.md#bổ-sung-v033), plan
v0.33.0 quyết định 22-27, 31):

- **Tải từ URL (`uploadFromUrl`)**: kiểm URL ở client (`validateRemoteUrl`: trim, ≤ 2048 ký tự, `new URL()` hợp lệ,
  chỉ `http:` / `https:`, không `username` / `password`, có hostname) **chỉ là UX, không phải bảo mật**; giá trị gửi đi là
  `href` đã chuẩn hoá. Client **cố ý không** chặn host nội bộ / IP riêng (DNS rebinding, redirect vượt qua được) và
  **không** xem trước URL người dùng nhập (trình duyệt không request tới host đó; "xem trước" là asset do server trả về,
  qua `safeMediaUrl`). **SSRF là việc của server**: resolve DNS một lần và kết nối đúng IP đã kiểm; chặn loopback / mạng
  riêng / link-local / `169.254.169.254` / IPv6 ULA và mapped / `0.0.0.0`; kiểm lại mỗi redirect (≤ 3); chỉ cổng 80 / 443;
  timeout + trần kích thước khi đọc luồng (không tin `Content-Length`); magic byte + re-encode + cùng giới hạn như upload;
  quyền, CSRF, rate limit, audit; không dội body / lỗi của host từ xa. Lỗi chỉ hiện `userMessage` / nhãn, abort im lặng.
- **Xoá (`delete`)**: **server quyết định**, kit không bao giờ tự kiểm usage — `delete` không kiểm usage + quyền ở server
  là không an toàn. Hộp xác nhận dùng `message` dạng text (không `messageHtml`): tên `<b>x</b>` hiện nguyên văn. Kết quả
  `blocked` được chuẩn hoá (`usageCount` nguyên ≥ 0, `usages` ≤ 50 mục, hiện ≤ 20, `label` ≤ 200, mảng có `__proto__` /
  không phải mảng → lỗi hợp đồng) và render **text-only**; `href` của usage chỉ thành `<a target="_blank"
  rel="noopener noreferrer">` khi qua `safeLinkUrl` (`https:`, `http:` khi trang là `http:`, đường dẫn tương đối), còn lại
  (ví dụ `javascript:`) là chữ thường. Đóng picker khi đang xoá → abort.
- **Tải về (`download`)**: nhánh `{ url }` qua `safeMediaUrl` và **từ chối** `blob:` / `data:` / `javascript:` (không an
  toàn → lỗi `server`); tải bằng `<a download rel="noopener noreferrer">` tạm, URL khác origin thêm `target="_blank"`,
  không bao giờ điều hướng trang hiện tại; `expiresAt` đã qua → lỗi. Nhánh `{ blob }` bắt buộc `instanceof Blob`,
  `URL.createObjectURL` → `<a download>` cùng origin → `revokeObjectURL` ở macrotask kế tiếp, thu hồi luôn URL còn sót khi
  đóng picker; **blob chỉ được tải về, không bao giờ mở trong tab / `window.open`** (blob `text/html` mở ra sẽ chạy dưới
  origin của site). `filename` làm sạch: ≤ 200 ký tự, bỏ `/ \ :` và ký tự điều khiển, rỗng → `asset.name`.
- **Copy link (`copyLink`, mặc định `false`)**: giá trị là `urls.preview` sau `safeMediaUrl`, dạng tuyệt đối (video có `urls.video` thì `urls.video`); URL không
  an toàn → không có nút. `urls.video` đi qua cùng cổng `safeMediaUrl` (không `blob:`, `data:`, `javascript:`), chỉ gán bằng thuộc tính của `<video>`
  (không `innerHTML`, không `style`); URL bị từ chối → bỏ khoá, quay về poster. Đây là link **hiển thị, không phải danh tính** (danh tính vẫn là `assetId`); site dùng URL ký có
  hạn thì đừng bật.
- **Latest-wins + abort** thêm slot: trang, `delete` theo asset, `download`, `uploadFromUrl`; đóng picker hoặc dialog lồng
  thì abort tất cả. `td-media-grid` đặt kích thước ảnh / biến justified bằng CSSOM `style.setProperty` (không `style="…"`),
  khôi phục giá trị inline gốc của site khi item rời grid.

Test: phần XSS / an toàn của `td-media-picker.engines.browser-test.js` (chuỗi `<img src=x onerror=…>` ở mọi trường chỉ là
text, URL `javascript:` / `data:` / `file:` không thành `src`, không thuộc tính `style` / `on*`), `media-url.test.js`,
`media-picker-core.test.js` (`normalizeError`; từ v0.33 `validateRemoteUrl`, `normalizeDeleteResult`,
`normalizeDownloadResult`, `safeFilename`, `safeLinkUrl`), test SSR PHP (`preview_src` độc → không `img`, `attrs` allowlist).

**Bổ sung v0.35 — `td-cropper` + cắt ảnh trong picker / field** ([ADR 0015](../internal/decisions/0015-td-cropper.md),
[ADR 0013 › Bổ sung v0.35](../internal/decisions/0013-media-picker-boundary.md#bổ-sung-v035), plan
v0.35.0 quyết định 2, 26, 28a, 29, 33):

- **Không bao giờ tạo pixel** (QĐ 2): `src/form/td-cropper.js`, `src/feedback/crop-dialog.js`, `src/utils/crop-geometry.js`
  không dùng `<canvas>`, `toBlob`, `toDataURL`, `getImageData`, `fetch(`, `createObjectURL` (guard test tĩnh trong
  `crop-geometry.test.js`); không upload, không thuộc tính `crossorigin`. Ảnh chỉ hiển thị bằng `<img>` ⇒ không đọc
  pixel, không cần CORS, không có bề mặt "tainted canvas" / rò rỉ ảnh khác origin. Kết quả **chỉ là số**.
- **URL ảnh**: `src` của cropper / hộp cắt chỉ qua `safeMediaUrl` (cùng cổng picker / field), **không** `blob:` / `data:`
  (`allowBlob` không bật), `referrerpolicy="no-referrer"`. URL sai → `image-error { kind: 'src' }`, không có `<img src>`.
  CSP chỉ cần `img-src` cho origin ảnh.
- **Parse chặt mọi số từ thuộc tính**: `natural-*` regex số nguyên 1–100 000; `aspect-ratio` / `crop-ratio` qua
  `parseAspectRatio`; `crop` qua `parseCrop` (≤ 512 ký tự, khoá đúng `v,x,y,width,height`); `focal` qua `parseFocal`
  (≤ 128 ký tự, khoá đúng `v,x,y`, 0..1); `Number.isFinite` + kẹp ở mọi đầu vào hình học. PHP `td_media_field` parse
  `focal` cùng luật (bảng parity `FOCAL_CASES`, sai → `null` + một `E_USER_WARNING`, cảnh báo không in giá trị thô).
- **Text-only**: `alt`, nhãn, câu live region gán bằng `textContent` / `setAttribute`; không hatch HTML mới (§2 không
  đổi). Vị trí khung / ảnh / điểm đặt bằng CSSOM custom property `--_tdc-*` (`--_td-mf-crop-*` cho xem trước của field),
  gỡ khi disconnect — không `style="…"`, không `<style>`.
- **Fail closed với ảnh đã cắt sẵn** (QĐ 5, 26, 28a): biết kích thước gốc mà ảnh tải về lệch tỉ lệ > 1 % → trạng thái
  `error` `ratio`, nút xác nhận khoá — không bao giờ ra toạ độ tính trên ảnh đã cắt. Field có adapter lấy nguồn từ
  `adapter.get()` (`urls.preview` + `width/height`), không âm thầm dùng `preview-src`; lỗi chỉ hiện `userMessage` / nhãn.
- **FormData** (QĐ 29): `name[crop]` không đổi (tên, JSON v1, byte gốc khi không sửa); `name[focal]` = mục thứ tư **opt-in**
  (`focal-point`), `{"v":1,"x","y"}` hoặc `null`. State khôi phục thêm khoá `focal` (đã validate) — vẫn không URL, không
  nhãn server.
- **Toạ độ chỉ là UX** (QĐ 33): server **phải** validate lại crop + focal (`v`, đúng khoá, số hữu hạn 0..1,
  `x + width ≤ 1`, `y + height ≤ 1`, độ dài), không coi crop là quyền, lưu theo chỗ dùng. Tham số biến đổi ảnh của URL
  công khai **chỉ** do server sinh + ký từ giá trị đã lưu (preset đầu ra do server quyết) — không bao giờ nhận crop tuỳ ý
  từ query string (CDN thành máy cắt ảnh miễn phí, cache poisoning / DoS). Trần chất lượng (OG ≥ 1200 × 630) kiểm `pixels`
  ở server; `MIN_PX` của kit chỉ là hằng tương tác.
- **EXIF** (QĐ 6): server chuẩn hoá hướng ảnh khi re-encode upload (đã bắt buộc ở trên); kit không đọc EXIF ở client.

Test: guard tĩnh QĐ 2 (`crop-geometry.test.js`), fuzz 10 000 ca `toOutput` → luôn qua `parseCrop`, `FOCAL_CASES` parity
JS = PHP, engines a11y (`alt` = `<img src=x onerror=…>` chỉ là text; `src` `javascript:` / `data:` / `blob:` → `image-error
src`; không thuộc tính `style` ngoài `--_tdc-*` trên host), CSP gate state `td-cropper` + bước cắt picker.

**Bổ sung v0.66 — bộ sưu tập (K8)** ([ADR 0013 › Bổ sung v0.66](../internal/decisions/0013-media-picker-boundary.md#bổ-sung-v066-k8), plan
v0.66.0): `adapter.collections()` trả dữ liệu do người dùng khác tạo (tên album, mô tả,
ảnh bìa) → cùng mô hình không tin cậy:

- **`normalizeCollections`** (`media-picker-core.js`) chạy trước DOM, trả **object mới** (không bao giờ object của adapter): kết
  quả không phải `{ items: [] }` → lỗi `server`; ≤ 20 thẻ và duyệt tối đa 4 × 20 phần tử (mảng 1 triệu phần tử tốn như mảng
  nhỏ); `id` chuỗi không rỗng ≤ 512 ký tự, trùng → giữ cái đầu; `label` bắt buộc, cắt 200 code point; `count` số nguyên ≥ 0 (sai →
  bỏ); chỉ đọc own property, getter ném lỗi → bỏ thẻ.
- **`coverUrl` qua `safeMediaUrl` và từ chối `blob:`** (như `download`): `javascript:` / `data:` / `file:` / `blob:` → thẻ hiện
  icon thay ảnh, không có `<img src>`. `<img>` có `alt=""`, `referrerpolicy="no-referrer"`, `loading="lazy"`.
- **Text-only**: `label` gán bằng `textContent`; `count` đi qua nhãn `collectionCount` rồi `textContent`; tên truy cập
  (`aria-label`) dựng từ `labels.collectionName` bằng `setAttribute`. **`description` chỉ đi vào thuộc tính `title`** (thuộc tính DOM,
  không HTML, không dòng hiển thị riêng) — `<img src=x onerror=…>` ở mọi trường chỉ là chữ.
- **`collectionId` là dữ liệu của app, không phải quyền**: kit gửi lại nguyên vẹn id đã nhận (hoặc `initialCollection.id` do site
  truyền, ≤ 512 ký tự); server **phải** kiểm quyền xem / ghi vào bộ sưu tập ở từng request (`list`, `facets`, `upload`,
  `uploadFromUrl`) và coi `collectionId` là input không tin cậy như mọi tham số khác. Phiên không có bộ sưu tập không gửi key này.
- **Latest-wins + abort**: thêm slot `collections`; bị abort khi xoá hết chữ tìm, vào bộ sưu tập, đóng picker; kết quả về muộn bị bỏ
  (đối chiếu `{ query, filters, cấp ngoài }` lúc gọi). Lỗi chỉ phát `operation-error { operation: 'collections', code, retryable }`
  (không chữ lỗi, không dội body của adapter).

Test: `media-picker-core.test.js` (normalizer: giới hạn, id trùng, `coverUrl` không an toàn, `count` sai, `truncated` không phải
boolean), `td-v066-media-picker-collections.engines.browser-test.js` (ca XSS: `label` HTML hiện thành chữ, `description` nguyên văn trong
`title`, `coverUrl` `javascript:` / `data:` → icon).

- **Upload nền từ lưới (v0.95.0, [ADR 0041](../internal/decisions/0041-media-picker-background-uploads.md)):** file thả vào lưới tiếp tục
  upload **sau khi picker đóng** (store theo **object adapter**; `context` / `collectionId` chụp lúc thả, không đọc lại). Adapter
  vẫn gửi request bằng credential nó đang giữ → site **phải** gọi `TdMediaPicker.cancelUploads()` khi đăng xuất / đổi tài khoản.
  `context` là **tham chiếu** chụp lúc thả (kit không clone: `context` là `unknown`, có thể chứa hàm / instance) → site
  **không được sửa object `context` tại chỗ** để đổi tenant (file đang chờ / thử lại sẽ mang giá trị mới, và `Object.is` vẫn
  khớp); đổi tenant = object mới. Thẻ của một store chỉ hiện cho picker có **cùng object adapter VÀ cùng `context`** (`Object.is`); không lưu gì (reload trang = mất);
  tên file vẫn là `textContent`; không URL `blob:`.
