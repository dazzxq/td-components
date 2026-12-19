[Tài liệu](../README.md) › [Hướng dẫn](README.md) › Media picker: chọn, xoá, tải về, copy link

# Media picker: chọn đơn / nhiều, xoá, tải về, copy link

Công thức cho phần chọn asset và các thao tác trên asset của [`TdMediaPicker`](../components/media-picker.md). Tra cứu option và adapter: [trang `media-picker`](../components/media-picker.md).

<a id="media-picker-selection"></a>
## Chọn: đơn / nhiều

- **Chế độ đơn**: click / Enter / Space trên card = **chọn + xem** chi tiết. Không có tick. Chọn mục khác thay mục đang
  chọn; nếu form chi tiết đang bẩn thì hỏi trước, "Không" → lựa chọn và chi tiết giữ nguyên.
- **Chế độ nhiều** (giống dcms2): click card hoặc Enter = **chỉ xem** chi tiết, không đổi lựa chọn. Tick (góc trên-phải,
  luôn hiện) và phím tắt bên dưới đổi lựa chọn. Vượt `maxItems` → bị chặn + thông báo "Tối đa {max} mục".
- **Mở ra có sẵn một lựa chọn chỉ ở chế độ một ảnh** (từ 0.68.0; picker `multiple` mở ra chưa chọn gì từ 0.72.0): [`autoSelectFirst`](#tự-chọn-ảnh-đầu-khi-mở--autoselectfirst-0670) chọn asset đầu tiên chọn được của lần tải đầu, "Chèn" bật ngay. Chế độ nhiều, hoặc `autoSelectFirst: false`: mở ra chưa chọn gì, "Chèn" tắt, và từ 720px picker chỉ **xem trước** asset đầu ([Panel chi tiết](../concepts/media-picker-layout.md#panel-chi-tiết-luôn-mở)) — xem, không chọn. Muốn picker nhiều ảnh chọn sẵn ảnh đầu: `autoSelectFirst: true`.

**Phím tắt chọn** (thật bằng chuột + bàn phím, test 3 engine). "Cmd" trên macOS, "Ctrl" trên Windows / Linux — trên macOS
Ctrl+click là menu chuột phải, nên chỉ Cmd dùng được:

| Thao tác | Chế độ nhiều | Chế độ đơn |
|---|---|---|
| Click / Enter trên card | Xem chi tiết (không đổi lựa chọn) | Chọn đúng mục này + xem |
| Cmd / Ctrl + click | Bật / tắt mục, đặt mốc (anchor) | Như click thường |
| Shift + click | **Thêm** cả dải từ mốc tới mục (không bỏ chọn ngoài dải; dừng ở `maxItems`). Mốc không còn trên trang (đã đổi trang / lọc) → bật / tắt một mục | Như click thường |
| Space / Shift + Space | Bật / tắt / thêm dải | Chọn + xem |
| Tick | Bật / tắt | (không có tick) |

Lựa chọn tích luỹ qua nhiều trang. Shift+click không bôi đen chữ trên lưới. Không có Ctrl/Cmd+A (picker phân trang —
"tất cả" mơ hồ) và Ctrl/Cmd+Space (đụng phím đổi bộ gõ / Spotlight).

### Tự chọn ảnh đầu khi mở — `autoSelectFirst` (0.67.0)

```js
TdMediaPicker.open({ adapter });                                                         // chọn MỘT ảnh: tự chọn ảnh đầu (không cần option)
TdMediaPicker.open({ adapter, selection: { mode: 'multiple' } });                        // chọn NHIỀU ảnh (0.72+): không tự chọn
TdMediaPicker.open({ adapter, autoSelectFirst: true, selection: { mode: 'multiple' } }); // …muốn thì bật riêng cho lần mở đó
TdMediaPicker.configureDefaults({ adapter, autoSelectFirst: false });                    // một lần ở bootstrap: TẮT cho cả site, kể cả ô td-media-field
TdMediaPicker.open({ adapter, autoSelectFirst: false });                                 // hoặc tắt riêng một lần mở
```

Picker **chọn sẵn asset đầu tiên chọn được** của danh sách lúc mở: "Chèn" bật ngay và khung chi tiết (≥ 720px) xem trước đúng
asset đó. **Mặc định theo chế độ (0.72.0): bật với picker chọn một ảnh, tắt với picker `multiple`** (album, [`td-media-gallery`](../components/media-gallery.md)): mở picker
nhiều ảnh ra thì chưa chọn gì, "Chèn" tắt, và từ 720px panel chi tiết chỉ xem trước ảnh đầu. Tính theo `selection.mode`, không theo `maxItems`
(picker `multiple` còn một chỗ trống vẫn là `multiple`). Có `selection.initialIds` (không rỗng) thì không chọn sẵn gì thêm.

Lịch sử: 0.36.0 (QĐ 69) cố ý không tự chọn, để một cú bấm "Chèn" vội ở ô logo, banner, SEO… không chèn nhầm ảnh mới nhất;
0.67.0 thêm option này ở dạng opt-in; owner kit đảo lại ở **0.68.0**: bật mặc định, cả `multiple`; **0.72.0** (owner: picker nhiều ảnh thì không)
giữ bật cho picker một ảnh và trả `multiple` về "mở ra chưa chọn gì".

Giá trị đã đặt thắng ở cả hai chế độ: chỉ boolean `false` mới tắt, mọi giá trị khác có mặt (kể cả `true`) bật; `null` / vắng = chưa đặt (rơi
về mặc định theo chế độ; một lớp dưới đã `false` thì `null` không bật lại). **Lưu ý khi nâng lên 0.72:** `configureDefaults({ autoSelectFirst: true })`
(viết từ 0.67.0, khi đó là cách bật; từ 0.68.0 nó thừa với picker một ảnh) giờ bật **cả** picker `multiple` — bỏ dòng đó nếu không muốn.

| Quy tắc | Chi tiết |
|---|---|
| Khi nào | Chỉ **lần tải danh sách đầu tiên** của phiên ("khi mở"). Lần đầu bị lỗi thì "Thử lại" vẫn là lần mở đó (thử lại thành công thì chọn sẵn). Không chọn sẵn lại ở phân trang / tải thêm, "Thử lại" của một lần tải **khác** lần đầu, hay tải lại sau khi upload. Tìm kiếm, đổi bộ lọc và vào / ra bộ sưu tập chỉ **chọn lại** khi lựa chọn còn "tạm" (dòng dưới, chỉ chế độ một ảnh) |
| Tạm (0.138.0, chỉ chế độ một ảnh) | Lựa chọn do `autoSelectFirst` là **tạm** cho tới khi người dùng tự đổi lựa chọn (chọn, bỏ chọn, bấm chip). Trong lúc còn tạm, mỗi lần đổi **bộ lọc** — tìm, facet, sheet "Bộ lọc", "Xoá bộ lọc", vào / ra album, cả "Thử lại" sau một lượt lỗi của chúng — picker chọn lại asset chọn được đầu tiên của kết quả mới; không có asset nào chọn được thì bỏ chọn ("Chèn" tắt) và lượt lọc sau vẫn chọn lại được. Lập trình, như lần chọn đầu: không `selection-change`, live region đọc "{n} kết quả. Đã chọn sẵn: {tên}". Sang trang, tải thêm, nạp lại sau tải lên / xoá: không đổi. Picker `multiple`: không đổi (lựa chọn giữ qua mọi lượt tìm) |
| Gõ tìm sớm | Gõ tìm trước khi trang đầu về → danh sách đầu bị thay thế, không tự chọn gì |
| Chọn gì | Asset **đầu tiên chọn được** (`status: 'ready'`, đúng `selection.kinds`): ảnh đang xử lý hoặc lỗi bị bỏ qua, lấy ảnh kế tiếp; không có ảnh nào chọn được thì không chọn gì. Cả chế độ đơn lẫn nhiều đều chỉ chọn **một** asset |
| Bỏ qua khi | `selection.initialIds` có phần tử, kể cả khi tải ảnh đó thất bại. Ô [`td-media-field`](../components/media-field.md) đã có ảnh truyền sẵn id của nó, nên chỉ ô còn trống được tự chọn |
| Sự kiện | **Không** phát `selection-change` (sự kiện đó chỉ cho thay đổi của người dùng, như khi áp `initialIds`). Kết quả `confirm` mang selection như thường; đóng picker vẫn trả `selection: []` |
| Trợ năng | Không chuyển focus. Live region đọc **một** thông báo: "{n} kết quả. Đã chọn sẵn: {tên}" (`labels.autoSelected`, tên = `asset.name` hoặc id) |
| Kết hợp | Mở bằng [`initialCollection`](media-picker-collections.md#bộ-sưu-tập-0660) thì "danh sách đầu" là của bộ sưu tập đó |

<a id="media-picker-single-chip"></a>
### Chip "Đang chọn" ở chế độ một ảnh (0.138.0)

*Từ 0.160.1 chip này là một dải phía trên lưới (tiêu đề giữ nguyên để anchor đã công bố không đổi).*

Trước 0.138.0, chọn một ảnh rồi tìm / sang trang làm ảnh đó rời lưới nhưng "Chèn" vẫn bật và chèn đúng ảnh không còn thấy (lỗi dsuite 04/12).
0.138.0 thêm chip ở footer; 0.160.1 (lỗi dcms2: `td-media-field` mở picker với `initialIds` là ảnh của người khác / bị bộ lọc loại / ở trang sau, lưới lại xem trước một thẻ khác như thể đó là ảnh hiện tại) chuyển nó thành **dải phía trên lưới**.
Khi asset đang chọn **không có thẻ trong lưới đang hiện** (kể cả `initialIds` không có trong kết quả), phần kết quả hiện, trước lưới, một dải
`.td-media-picker__current` (`role="group"`, có `data-selected`, viền xanh như thẻ đang chọn): thumbnail (ảnh trang trí `alt=""`; asset `file`, không có URL hoặc ảnh lỗi → icon), chữ
**"Đang chọn: {tên}"** (`labels.selectedSingle`; tên = `asset.name` hoặc id, cắt 40 ký tự + "…") và nút × (`.td-media-picker__current-clear`, 44px, tên truy cập "Bỏ chọn {tên}" = `labels.clearSelectedSingle`).
Dải đứng trước lưới trong thứ tự focus; asset **không** bị chèn vào danh sách kết quả. Dữ liệu là asset mà `adapter.get(id)` đã trả cho `initialIds` (field chỉ truyền id), nên không đổi hợp đồng adapter.
Bấm × = người dùng bỏ chọn (có `selection-change`), "Chèn" tắt, focus về ô tìm. Chọn một thẻ trong lưới thì thay lựa chọn và dải ẩn. Lựa chọn nằm trong lưới thì không có dải (khung xanh lá đã đủ; xem trước như cũ).
Chừng nào lựa chọn nằm ngoài lưới, picker một ảnh **không tự xem trước** thẻ đầu tiên (để không thẻ nào giống "ảnh hiện tại"); xem trước tự động nào đã hiện trước khi `get` của `initialIds` xong cũng bị bỏ. Thẻ người dùng chủ động mở thì giữ nguyên. Footer của chế độ một ảnh không còn chip; chế độ nhiều không đổi (chip đếm).

<a id="media-picker-delete"></a>
## Xoá

Nút "Xoá" hiện khi `canDo('delete')`: có `adapter.delete`, `capabilities.delete: true` (mặc định **false**), per-asset
không thu hẹp.

1. Hộp xác nhận `TdModal.confirm`: "Xác nhận xoá" / `Bạn có chắc muốn xoá "{tên}"? Hành động này không thể hoàn tác.`
   (chữ thuần, không HTML) / "Xoá" (danger) · "Huỷ".
2. `adapter.delete(id, { context, signal })` chạy **trong** hộp xác nhận (hộp giữ mở, nút busy). Mỗi asset một slot
   latest-wins; đóng picker thì abort.
3. Kết quả:
   - `{ status: 'deleted', id }` (id khớp) → bỏ khỏi lựa chọn, nạp lại **trang hiện tại** (trang rỗng và không phải trang 1
     → lùi một trang), panel chi tiết về trạng thái rỗng (không tự chọn mục khác), toast "Đã xoá {tên}",
     `asset-change { operation: 'delete', id }`.
   - `{ status: 'blocked', reason: 'in-use', usageCount, usages, truncated? }` → ngay trong panel chi tiết một
     `<td-alert variant="warning" heading="Không xoá được">`: "Media đang được dùng ở {n} nơi." + danh sách usage (tối đa 20
     dòng hiển thị, `usages` nhận tối đa 50; nhãn cắt 200 ký tự). Usage có `href` an toàn (qua `safeLinkUrl`) là link
     `target="_blank" rel="noopener noreferrer"`; `href` không an toàn (`javascript:` …) → chỉ là chữ. Còn nữa hoặc
     `truncated` → "… và {k} nơi khác". Alert tự gỡ khi đổi asset.
   - Hình dạng khác → lỗi `server`. Lỗi (`forbidden`, `conflict`, …) → toast `userMessage`; abort im lặng.

> **Kit không bao giờ tự kiểm usage — server quyết định.** Nút Xoá chỉ hỏi lại người dùng rồi gọi adapter; việc media có
> đang được dùng (bài viết, sản phẩm, banner…) hay không, và người dùng có quyền xoá hay không, **chỉ server biết**.
> **Một `delete` không kiểm usage + quyền ở server là không an toàn** (link chết khắp site, xoá được media của người
> khác). Server trả `blocked` kèm `usages` để kit hiện; xoá mềm / xoá cứng cũng là quyết định của server.

<a id="media-picker-download"></a>
## Tải về bản gốc

Nút "Tải về" hiện khi `canDo('downloadOriginal')` (mặc định **false**) và có `adapter.download`. Kit gọi
`adapter.download(id, { rendition: 'original', context, signal })` (nút loading trong lúc chờ), rồi:

| Kết quả | Kit làm |
|---|---|
| `{ url, filename, expiresAt? }` | `url` qua `safeMediaUrl` và phải là `http(s):` (không `blob:` / `data:` / `javascript:` → lỗi `server`). `expiresAt` đã qua → lỗi "Liên kết tải đã hết hạn". Tạo `<a href download="{filename}" rel="noopener noreferrer">` tạm, click, gỡ. URL **khác origin** → thêm `target="_blank"` (trình duyệt bỏ qua `download` khác origin và mở URL) — **không bao giờ** điều hướng trang hiện tại |
| `{ blob, filename }` | `blob instanceof Blob` bắt buộc. `URL.createObjectURL` → `<a download>` cùng origin → click → `revokeObjectURL` ở macrotask kế tiếp (đóng picker thu hồi mọi URL còn sót). **Không bao giờ mở blob trong tab** — một blob `text/html` mở ra sẽ chạy dưới origin của site |

- `filename`: cắt 200 ký tự, bỏ `/ \ :` và ký tự điều khiển; rỗng thì dùng `asset.name`.
- **CDN khác origin**: `download="{filename}"` **bị bỏ qua**, tên file do header của CDN quyết. Muốn tải về đúng tên thì
  server ký URL kèm `Content-Disposition: attachment; filename="…"` (S3 / R2: `response-content-disposition`), hoặc adapter tự
  `fetch` file (CORS + `connect-src` phải cho phép) rồi trả `{ blob, filename }`.
- Lỗi → toast. Nút "Tải về" có cho mọi loại media (dcms2 chỉ ở chế độ file), miễn capability cho phép.

<a id="media-picker-copy-link"></a>
## Copy link

Bật bằng `capabilities.copyLink: true` (mặc định **false**). Nút là [`<td-copy size="sm">`](../components/copy.md) "Copy link", giá trị là
`asset.urls.preview` sau `safeMediaUrl`, ở dạng **tuyệt đối**. Với video có `urls.video` (0.159) thì copy **file video** đó thay vì poster.

- Đây là link **hiển thị**, **không phải danh tính** — form vẫn lưu `assetId`. Site muốn copy bản gốc công khai (như dcms2)
  thì map `urls.preview` sang URL đó trong adapter.
- `urls.preview` là URL ký có hạn → **đừng** bật `copyLink` (link copy ra sẽ chết).
