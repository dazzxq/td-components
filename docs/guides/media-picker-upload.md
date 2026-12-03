[Tài liệu](../README.md) › [Hướng dẫn](README.md) › Media picker: tải lên (file, URL, thả file, hàng loạt)

<a id="media-picker-upload"></a>
# Media picker: tải lên (file, URL, thả file, hàng loạt)

Dialog tải lên, tối ưu ảnh, tải từ URL (kèm trách nhiệm chống SSRF của server), thả file và tải hàng loạt. Hợp đồng `upload` / `uploadFromUrl`: [Media picker › Hợp đồng adapter](../components/media-picker.md#hợp-đồng-adapter).

<a id="media-picker-dialog-tai-len"></a>
## Dialog tải lên

Nút "Tải lên" mở một dialog **lồng trên picker** (cùng tầng modal, band promotion đặt nó trên picker; cỡ md): header
"Tải lên media" + ×, footer "Đóng". Dưới 720px (0.36.0) là **bottom sheet cao theo nội dung** của [modal](../components/modal.md) (trước:
full viewport với ≈ 110px trống) và **không có footer** — × ở header đủ để đóng.

- **`uploadFields`** nằm trên cùng, dùng chung cho cả hai nguồn. Giá trị được **chụp lúc mỗi tác vụ bắt đầu** (sửa ô sau đó
  không ảnh hưởng file đang tải). Có `upload.imageResize` (0.90.0): chụp lúc file được **nhận** (trước khi tối ưu), dùng đúng giá trị đó khi upload và khi "Thử lại". Field `required` chưa điền → **khoá cả hai nguồn** kèm gợi ý "Điền các trường bắt buộc
  trước khi tải lên." — muốn dialog dùng được ngay thì đừng đánh dấu `required`, hoặc cho field một option mặc định.
- **Tab** ([`td-tabs`](../components/tabs.md) `size="sm"`): "Tải file" (khi có `upload`) và "Tải từ URL" (khi có `uploadFromUrl` và
  `capabilities.uploadFromUrl !== false`). Chỉ có một nguồn → không hiện tab.
- **Đóng dialog khi còn tác vụ chạy** → hỏi "Huỷ các tệp đang tải?"; "Huỷ tải lên" thì abort toàn bộ. Đóng hẳn picker
  cũng abort.
- **Mở do thả file vào picker** (0.93.0, site có `uploadFields`) → trên dropzone có khối "Tệp đã thả (n)": file được
  **giữ**, chỉ tải khi bấm "Tải lên {n} tệp" (giá trị field chụp lúc bấm). Xem [Thả file vào lưới](#thả-file-vào-lưới-0930).

<a id="media-picker-tab-file"></a>
### Tab file

[`<td-dropzone multiple>`](../components/dropzone.md) dạng xếp chồng (`prompt-title` / `prompt-text` / `hint-style="badges"`): icon
lớn, "Kéo thả file vào đây", "hoặc bấm để chọn file", badge định dạng (`upload.acceptLabel` hoặc suy từ `accept`) và
"Tối đa {maxSize}". Cả zone là vùng bấm; nút "Chọn file" vẫn tới được bằng bàn phím.

- Kit gọi `adapter.upload(file, { fields, context, signal, onProgress })` (0.90.0: có policy `upload.imageResize` thì thêm `optimization`, xem [mục dưới](#tối-ưu-ảnh-trước-khi-upload--uploadimageresize-0900)). Gọi `onProgress({ percent })` hoặc
  `onProgress({ loaded, total })` → thanh tiến độ của dòng file. Chưa gọi lần nào → dòng "Đang chờ…".
- **Huỷ** = nút xoá của dòng file → `signal` bị abort (không báo lỗi). 0.93.0: picker gọi **tối đa 3**
  `adapter.upload` cùng lúc (cả picker dùng chung 3 slot), file chờ slot hiện "Đang chờ…"; tải từ URL không tính vào
  giới hạn. `<td-dropzone>` dùng riêng ngoài picker vẫn không giới hạn.
- **Mỗi file xong**: kiểm hợp đồng (`created`, hoặc `exact-reused` với `matchedAssetId === asset.id`) → nạp lại **trang 1**
  → chọn theo chế độ (đơn: file xong sau cùng thắng; nhiều: thêm nếu còn chỗ) → mở chi tiết. `exact-reused` → không thêm
  mục trùng + chú thích "{name} đã có trong thư viện — dùng lại ảnh cũ". Mục chưa `ready` chỉ hiện, không chọn.
- **Tất cả xong**: toast "Đã tải lên {ok}/{total} tệp"; **không có lỗi thì dialog tự đóng**, có lỗi thì giữ mở để thấy dòng
  đỏ (`userMessage` / `labels.error.{code}`; `fieldErrors` → lỗi trên ô `uploadFields`).
- Phát `asset-change { operation: 'upload', asset, deduplication }`.

<a id="media-picker-toi-uu-anh-truoc-khi-upload-upload-imageresize"></a>
### Tối ưu ảnh trước khi upload — `upload.imageResize` (0.90.0)

Opt-in. Đặt policy ở `configureDefaults({ upload: { imageResize } })` hoặc `open({ upload: { imageResize } })`; picker
chuẩn hoá policy rồi đưa xuống `td-dropzone` của tab file, nên ảnh được thu nhỏ / nén lại / lọc metadata ngay trong
trình duyệt trước khi tới `adapter.upload`. Không đặt = y hệt 0.89. **Tất cả key policy, quyết định cho từng file, mã
lỗi và nhãn**: [dropzone › mục 7](../components/dropzone.md#7-tối-ưu-ảnh-trước-khi-upload--imageresize-0900). Công thức thực hành:
[Giới hạn khi upload ảnh](../guides/image-upload-limits.md).

```js
TdMediaPicker.configureDefaults({
  adapter,
  upload: {
    accept: 'image/*',
    maxSize: '5MB', // với ảnh: trần ĐẦU RA (gộp vào maxBytes), không còn chặn ảnh đầu vào lớn
    imageResize: { maxPixels: 12_000_000, maxBytes: 5 * 1024 * 1024, metadata: 'keep-no-gps' },
  },
});
```

- Policy sai → `TypeError` **đồng bộ**: ở `configureDefaults` (defaults cũ giữ nguyên), ở `TdMediaPicker.open()` /
  `picker.open()` (trước khi dựng DOM).
- **`upload` của `open()` thay nguyên `upload` của defaults** (giống `accept` / `maxSize`): `open({ upload: { accept: 'image/png' } })`
  làm mất `imageResize` đặt ở defaults. Muốn giữ, lặp lại `imageResize` trong `open()`.
- **Tự đóng (0.90.0, có hoặc không có policy):** sau lô file và sau khi tải từ URL thành công, dialog chỉ tự đóng khi dropzone
  không còn dòng lỗi (`data-status="error"`). Trước đó một lần tải thành công sau cùng có thể đóng dialog đè lên dòng lỗi cũ.
  Toast `{ok}/{total}` đếm một kết quả cho mỗi file gốc; "Thử lại" thay thế kết quả lỗi của file đó.
- Hộp tải lên: hàng đợi tối ưu dùng chung một slot; picker chỉ tính "xong cả lô" (toast, tự đóng) khi **không còn** dòng
  chờ / đang tối ưu; dòng lỗi tối ưu tính là một file lỗi của lô. Đóng dialog khi còn dòng chờ / đang tối ưu → hỏi xác
  nhận như khi đang tải.
- Trường `uploadFields` được chụp lúc file được nhận (xem [Dialog tải lên](#dialog-tải-lên)).
- **Adapter**: `adapter.upload(file, { fields, context, signal, onProgress, optimization })`. `file` là bản đã tối ưu
  (giữ tên gốc); `optimization` (`changed`, `reasons`, `original`, `output`, `metadata`) có mặt **chỉ khi có policy**
  (`null` với file không phải ảnh); không policy thì key này **không có**. Adapter **không** nhận `originalFile`.
  Dùng `optimization` để ghi nhận kích thước gốc / kết quả ở server. Server vẫn phải tự kiểm file.
- Ảnh đã nén lại có hash khác bản gốc: nếu server dedup theo hash chính xác (`exact-reused`), cùng một ảnh gốc có thể
  ra hai hash khác nhau giữa lần có / không có policy.

<a id="media-picker-tai-tu-url"></a>
### Tải từ URL

```ts
adapter.uploadFromUrl?(url: string, o: { fields: Record<string, unknown>, context?: unknown, signal: AbortSignal,
  onProgress?(p: UploadProgress): void }) => Promise<UploadResult>
```

Giao diện: mô tả "Nhập URL ảnh để tải trực tiếp. Hỗ trợ: {acceptLabel}", ô `<td-input-field type="url">` (placeholder
`https://example.com/image.jpg`), nút "Tải lên" (disabled tới khi URL hợp lệ; **Enter trong ô** cũng gửi). Trong lúc chạy:
nút loading + "Huỷ" (abort) + `td-progress` (indeterminate; có `onProgress` thì hiện số). Mỗi lần **một** tác vụ.

**Kiểm URL ở client chỉ để tiện cho người dùng, không phải bảo mật.** `validateRemoteUrl()` (thuần, trong
`media-picker-core.js`), theo thứ tự: trim → rỗng thì chỉ disabled → dài hơn 2048 "URL quá dài" → `new URL()` hỏng "URL
không hợp lệ" → scheme khác `http:` / `https:` "Chỉ nhận http hoặc https" → có user / password "URL không được chứa
thông tin đăng nhập" → hostname rỗng "URL không hợp lệ". Lỗi hiện khi blur hoặc khi gửi, không hiện lúc đang gõ. Adapter
nhận chuỗi `url.href` **đã chuẩn hoá**.

- Kit **không** chặn host nội bộ / IP riêng ở client: DNS rebinding và redirect vượt qua được, nên chặn ở client chỉ tạo
  cảm giác an toàn giả. Việc chặn thuộc về **server** (checklist dưới).
- Kit **không** xem trước URL ở client (trình duyệt người dùng sẽ phải tải một host tuỳ ý — lộ IP — và `img-src` của site
  cũng chặn). "Xem trước" là asset do server trả về, hiện trong lưới và chi tiết như mọi asset.
- Kết quả đi qua **cùng** bộ kiểm + hậu xử lý như upload file: toast "Đã tải lên từ URL", dialog đóng, nạp trang 1, chọn +
  mở chi tiết, `asset-change { operation: 'upload-url', asset, deduplication }`.
- Lỗi: chỉ `userMessage` hoặc `labels.error.{code}` dưới ô — **không bao giờ** chuỗi thô của host từ xa;
  `fieldErrors.url` hiện ở ô URL, key khác hiện ở `uploadFields`; abort thì im lặng.
- Kit không có logic theo loại media: server muốn từ chối video / file thì trả lỗi `validation`.

#### Trách nhiệm của server khi tải từ URL (SSRF)

Endpoint đứng sau `uploadFromUrl` là một **máy tải URL tuỳ ý theo lệnh người dùng** — kit không bảo đảm điều nào dưới
đây. Server **phải**:

- [ ] **Chặn SSRF**: resolve DNS **một lần** rồi kết nối tới **đúng IP đã kiểm** (không resolve lại);
- [ ] chặn loopback (`127.0.0.0/8`, `::1`), mạng riêng (`10/8`, `172.16/12`, `192.168/16`), link-local (`169.254/16`,
      `fe80::/10`), metadata cloud (`169.254.169.254`, `fd00:ec2::254`), IPv6 ULA (`fc00::/7`), IPv4-mapped IPv6, `0.0.0.0`;
- [ ] kiểm lại **ở mỗi redirect** và giới hạn số redirect (≤ 3);
- [ ] chỉ nhận `http` / `https`, cổng 80 / 443 (trừ khi site cho phép rõ ràng);
- [ ] timeout kết nối + timeout đọc; đọc theo luồng với **trần kích thước** (dừng khi vượt, không tin `Content-Length`);
- [ ] kiểm magic byte, re-encode, áp **cùng** giới hạn loại / kích thước như upload file;
- [ ] kiểm quyền, CSRF, rate limit, ghi audit;
- [ ] không dội lại cho người dùng body / chuỗi lỗi của host từ xa (chỉ `userMessage` đã soạn);
- [ ] dedup SHA-256 như upload (`exact-reused` + `matchedAssetId`).

Site không làm được các điều trên → **đừng** cài `uploadFromUrl` (tab URL sẽ không hiện), hoặc đặt
`capabilities.uploadFromUrl: false`.

<a id="media-picker-tha-file-vao-luoi"></a>
## Thả file vào lưới (0.93.0)

Kéo file từ máy (Finder / Explorer) thả **thẳng vào picker đang mở** — không cần bấm "Tải lên". Luôn bật khi adapter có
`upload` (không có option tắt); không có `upload` → con trỏ báo "không thả được", trang không mở file.

- **Khi kéo vào**: vùng kết quả viền nét đứt + nền nhạt (`data-drop="over"` trên `.td-media-picker__results`) và một nhãn
  "Thả tệp để tải lên" dính ở đầu vùng cuộn. Kéo chữ / link, hoặc kéo một thứ **từ trong** picker → không phản ứng gì.
  Thả lên thẻ album → file vào **view hiện tại** (đang ở trong album nào thì vào album đó, `collectionId` như dialog).
- **Site không có `uploadFields`** → tải **tại chỗ**: mỗi file thành một thẻ chờ đứng **đầu lưới** (ảnh: bản xem trước
  vẽ lên `<canvas>` màu xám + lớp phủ mờ, ô vuông kiểu cover — phần giữa ảnh, không méo (0.93.1; kích thước đọc từ đầu
  file: PNG / GIF / WebP / JPEG kể cả ảnh xoay EXIF; định dạng khác, PNG có EXIF xoay hoặc WebP có EXIF → icon); file khác: icon loại), dưới tên là trạng thái ("Đang chờ…", "Đang tối ưu ảnh…",
  "Đang tải lên…") và [`td-progress`](../components/progress.md). Thẻ đang tải **không chọn được** (tick ẩn, Space / Shift-range bỏ
  qua, không báo "chưa sẵn sàng"); nút × huỷ (abort `signal`, không báo lỗi). Lỗi → thẻ hiện thông báo + "Thử lại" +
  "Gỡ". Xong → thẻ thành thẻ thường đã chọn (đơn: file xong sau cùng thắng; nhiều: thêm nếu còn chỗ, hết chỗ thì báo
  giới hạn), mở chi tiết, phát `asset-change { operation: 'upload' }`, rồi trang 1 nạp lại và thẻ thật thế chỗ. Hết lô
  → một toast "Đã tải lên {ok}/{total} tệp". `exact-reused` mà ảnh cũ đang trên trang → thẻ chờ biến mất ngay, ảnh cũ
  được chọn.
- Đang ở **trang 2+** → về trang 1 ngay (giữ ô tìm kiếm / bộ lọc), lưới không nhấp nháy skeleton. Ảnh mới **không khớp
  bộ lọc / thứ tự** hiện tại → sau khi nạp lại thẻ biến mất, vẫn nằm trong lựa chọn, đọc "Đã tải lên {name} — không
  hiện vì bộ lọc hoặc thứ tự hiện tại".
- **Site có `uploadFields`** (kể cả chỉ field tuỳ chọn) → mở [dialog tải lên](#dialog-tải-lên) với file **được giữ**: khối
  "Tệp đã thả (n)" (tên, cỡ, nút "Bỏ {name}") + nút "Tải lên {n} tệp" — **chưa gọi `adapter.upload` nào** cho tới khi bấm
  nút (field `required` chưa điền → nút khoá). Focus vào field đầu tiên. Đóng dialog lúc file còn giữ → bỏ luôn, không hỏi.
- **Kiểm file như dialog**: `upload.accept` / `upload.maxSize` / `upload.imageResize` / `upload.multiple`. File bị loại
  không thành thẻ: một toast "{n} tệp không được nhận" + lý do từng file trong vùng đọc màn hình. Thả **thư mục** → báo
  "Không tải được thư mục" (file đi kèm vẫn nhận). `upload.multiple: false` → giống dropzone của dialog: mỗi lần
  thả chỉ nhận file đầu (các file sau bị loại, lý do "số lượng") và file mới **thay** thẻ đang tải / lỗi của lần thả trước
  (lần trước bị huỷ, không báo lỗi); thẻ đã xong thì ở lại.
- **Tối đa 3 `adapter.upload` cùng lúc trên cả trang** (0.95.0; trước đó: trên cả picker) — lưới, dialog và upload nền
  của mọi adapter dùng chung 3 slot; thẻ chờ slot có `data-waiting` và chữ "Đang chờ…".
- Đang có lớp khác trên picker (dialog tải lên, hộp xác nhận, crop…) → thả vào picker không làm gì.

<a id="media-picker-tai-hang-loat-chay-nen-dai-loi-anh-trung"></a>
### Tải hàng loạt: chạy nền, dải lỗi, ảnh trùng (0.95.0)

- **Đóng picker không huỷ upload**: ×, "Đóng", Escape, "Chèn", `close()` hay gỡ host khi file thả vào lưới còn đang tải /
  chờ → **không hỏi**, file tải tiếp ở nền. Mở lại picker với **cùng object adapter** và **cùng `context`** → thẻ đang tải /
  lỗi hiện lại đầu lưới (đọc "{n} tệp đang tải, {k} tệp lỗi"). `context` khác → không thấy thẻ của nhau (vẫn chiếm slot).
  `context` được giữ **theo tham chiếu** (kit không đọc, không sao chép): mỗi site / tenant một object riêng, **đừng sửa
  object `context` tại chỗ** khi đổi tenant (file đang chờ sẽ được gửi với giá trị mới) → tạo object mới.
  File của lần mở trước xong khi picker đang mở → thẻ thành thẻ thường, trang 1 nạp lại, **không** tự chọn, **không**
  `asset-change` (file không thả trong lần mở này). Lô xong khi không picker nào hiện nó → một toast: có lỗi → "{n} tệp
  tải lên lỗi — mở thư viện để thử lại", không lỗi → "Đã tải lên {ok}/{total} tệp". **Tải lại / rời trang thì mất**
  (không lưu bền); dialog tải lên vẫn như cũ (đóng picker là bỏ file của dialog, có hỏi).
- **Dải lỗi**: từ **2 thẻ lỗi** trở lên, một dải `td-alert--danger` ngay trên lưới: "{n} tệp tải lên lỗi" + "Thử lại tất
  cả" (mọi thẻ lỗi do upload; ẩn khi chỉ còn lỗi tối ưu ảnh) + "Gỡ tất cả lỗi". Một thẻ lỗi thì dùng "Thử lại" / "Gỡ"
  trên thẻ. Bấm xong dải biến mất → focus về tiêu đề kết quả.
- **"Đã có trong thư viện"**: kết quả `exact-reused` → asset được gắn chip `td-badge` "Đã có trong thư viện" (và nhãn đọc
  màn hình) trong suốt lần mở này, kể cả thẻ thật trên trang. Asset cũ **không** nằm trên trang hiện tại → thẻ của nó
  được **ghim** đầu lưới qua các lần nạp lại do upload; tìm / lọc / đổi trang / vào album → thẻ ghim rời đi (asset vẫn
  được chọn). Trùng xong khi picker đóng → lần mở sau (cùng adapter + `context`) thấy thẻ ghim, không tự chọn.
- **Giới hạn mỗi adapter**: tối đa **100 file chưa xong** và **256 MiB ước tính** (file có `imageResize` tính theo
  min(cỡ file, `maxBytes`, `maxSize`) tới khi tối ưu xong, rồi theo cỡ bản tối ưu; file không có policy tính 0 — chỉ là
  tham chiếu tới File). Vượt → file bị loại với lý do "số lượng" (`rejectCount`, `{n}` = 100).
- **API trang**: `TdMediaPicker.uploads` → `{ running, waiting, failed }` (gộp mọi adapter; không tính dialog);
  `TdMediaPicker.cancelUploads()` → abort hết (hai pha), bỏ file lỗi, không toast, không event, trả số file đã huỷ.
  **Gọi `cancelUploads()` khi đăng xuất** — adapter có thể đang giữ credential. Kit **không** tự gắn `beforeunload`:

```js
// cảnh báo khi rời trang lúc còn upload nền (code của site)
window.addEventListener('beforeunload', (e) => {
  const u = TdMediaPicker.uploads;
  if (u.running + u.waiting > 0) e.preventDefault();
});
// đăng xuất
logoutButton.addEventListener('click', () => { TdMediaPicker.cancelUploads(); /* … */ });
```

- **Server dedup theo sha256** → trả `deduplication.outcome: 'exact-reused'` (không có alias `reused: true`):

```js
upload: async (file, { signal, onProgress, context }) => {
  const res = await sendFile(file, { signal, onProgress, context }); // code của site
  return { asset: toAsset(res.media), deduplication: res.sha256Existing
    ? { outcome: 'exact-reused', matchedAssetId: String(res.media.id) }
    : { outcome: 'created' } };
},
```

- **Toast cuối lô báo tệp trùng (0.106.0)**: kết quả lô (đối số `onBatch` nội bộ / toast) đếm riêng `created`,
  `reused` (server trả `exact-reused`), `reusedInBatch` (trùng một tệp **vừa tạo trong cùng lô**; trùng ảnh có từ trước
  thì không tính vào đây) và `reusedNames` (≤ 5). Không có trùng → câu cũ `uploadDone`; có trùng →
  `uploadDoneReused` / `uploadAllReused` + `uploadReusedInBatch` + tên tệp. Áp cho cả thả vào lưới (picker mở / đã
  đóng) và hộp thoại tải lên. Site chỉ có ảnh muốn chữ "ảnh" thay "tệp" → ghi đè 5 chuỗi qua `messages` /
  `TdMediaPicker.labels` (bảng [Nhãn](../components/media-picker.md#nhãn--tdmediapickerlabels)).
