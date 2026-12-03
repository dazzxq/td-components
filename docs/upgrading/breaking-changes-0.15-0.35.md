[Tài liệu](../README.md) › [Nâng cấp](README.md) › Thay đổi phá vỡ 0.15 – 0.35

# Thay đổi phá vỡ: 0.35.0 → 0.15.0

Các bản từ **0.35.0 xuống 0.15.0** (mới → cũ): chính xác site phải sửa gì sau khi nâng cấp. Nhãn mức, bảng tóm tắt và các bản mới nhất: [Thay đổi phá vỡ theo phiên bản](breaking-changes.md).

<a id="breaking-changes-0-15-0-35"></a>

## 0.35.0

**Đổi hành vi (nhỏ)** — cắt ảnh chỉ bằng toạ độ ([ADR 0015](../internal/decisions/0015-td-cropper.md),
[ADR 0013 › Bổ sung v0.35](../internal/decisions/0013-media-picker-boundary.md#bổ-sung-v035)). Không có thay đổi phá vỡ
API: mọi phần thêm đều opt-in, FormData mặc định giữ nguyên từng byte.

- **Picker: `crop.enabled` giờ có tác dụng.** 0.32–0.34 option này chỉ cảnh báo console và trả `usage.crop = null`. Từ
  0.35, `TdMediaPicker.open({ crop: { enabled: true, … } })` (hoặc `configureDefaults({ crop })`) + chọn **một ảnh** ⇒
  "Chèn" mở **bước cắt** trước khi kết thúc, `usage.crop` / `usage.focalPoint` có giá trị thật (toàn ảnh vẫn `null`).
  Site đã bật sẵn `crop` "cho tương lai" mà chưa muốn bước cắt → bỏ option đó. Cảnh báo "crop UI ships in v0.35" không
  còn; thay bằng cảnh báo một lần khi chọn nhiều + crop (bỏ crop) hoặc `aspectRatio` sai / ngoài **[0.01, 100]** (bị từ
  chối, cắt tự do) — cùng khoảng cho field `crop-ratio`, PHP `crop_ratio`, `<td-cropper aspect-ratio>`.
- **Adapter khi bật crop:** `urls.preview` phải là **ảnh nguyên, không cắt sẵn** (bất kỳ cỡ). Preview lệch tỉ lệ so với
  `width/height` > 1 % ⇒ bước cắt báo lỗi, "Chèn" khoá. Adapter trả thumbnail vuông làm `preview` phải đổi trước khi bật
  crop.
- **Media field không `croppable`: không đổi** — "Chèn" vẫn kết thúc ngay, cùng ảnh không event, FormData ba mục như cũ.
  Field luôn gửi `crop: { enabled: false }` cho picker, nên `configureDefaults({ crop: { enabled: true } })` **không** làm
  field cũ hiện bước cắt.
- **Getter `field.selection`**: `usage.focalPoint` trả **giá trị thật** khi field có `focal-point` (0.34 luôn `null`).
  Field không `focal-point` vẫn `null`.
- `name[focal]` chỉ xuất hiện khi bật `focal-point` — server cũ không đổi gì vẫn nhận đúng ba mục.
- Import map PHP tự liệt kê từ `package.json` (thêm `cropper`); site gõ import map tay thêm
  `"@dazzxq/td-components/cropper"` nếu dùng.

Nguồn: [CHANGELOG.md](../../CHANGELOG.md) 0.35.0.

---

## 0.34.0

**Đổi giao diện + đổi DOM (nhỏ)** — responsive toàn kit:

- `<td-table>` **tự thành card khi bảng < 720px**. Muốn giữ bảng cuộn ngang như cũ: `layout="table"`.
- `textContent` của một ô bảng giờ **bắt đầu bằng nhãn cột ẩn** (dùng cho card / trình đọc màn hình) — code đọc chữ ô
  bằng `textContent` cần đọc phần giá trị (xem `docs/components/table.md`).
- Modal thường thành bottom sheet khi < 720px (trước ≤ 640); drawer toàn màn hình < 480; lightbox đổi mốc 767/900 → 720/1024.
- `td-media-grid` justified: site chỉ đè `--td-media-grid-row-ratio` giờ chỉ ảnh hưởng lưới ≥ 1024px; lưới hẹp dùng
  `--td-media-grid-row-ratio-md` / `-sm`.
- Dropdown / tree-select không tự focus ô tìm trên thiết bị cảm ứng.

Nguồn: [CHANGELOG.md](../../CHANGELOG.md) 0.34.0.

---

## 0.33.0

**Đổi giao diện + đổi văn bản — không breaking API.** Hợp đồng adapter chỉ thêm phần tuỳ chọn (`uploadFromUrl`,
`capabilities.uploadFromUrl` / `copyLink`, `pagination: 'pages'` + `MediaListRequest.page`, `upload.acceptLabel`, xem
[ADR 0013 › Bổ sung v0.33](../internal/decisions/0013-media-picker-boundary.md#bổ-sung-v033)); adapter v0.32 chạy y nguyên.
Nguồn: [CHANGELOG.md](../../CHANGELOG.md) 0.33.0.

**`td-media-picker` — chữ hiển thị đổi.** Test so đúng chữ phải cập nhật. Site đã ghi đè nhãn (`TdMediaPicker.labels` / `messages`) cần soát ba điểm:

- Tiêu đề giờ lấy theo `selection.kinds` từ các key mới `titleImage` / `titleVideo` / `titleFile`; `title` chỉ còn dùng khi `kinds` khác ba trường hợp đó. Site muốn một tiêu đề cố định thì truyền `title` cho `open()` hoặc ghi đè cả bốn key.
- Nút xác nhận có hai key: `confirm` ("Chèn", chưa chọn / chế độ đơn) và `confirmCount` ("Chèn ({n})", chế độ nhiều).
- Các key bị bỏ cùng UI cũ: `filters`, `filtersCount`, `loadMore`, `loadedMore`, `count`, `emptyFiltered`, `edit`, `cancelEdit`, `deselect` (ghi đè chúng giờ không có tác dụng, không lỗi).

| Chỗ | Trước (0.32) | Sau (0.33) |
|---|---|---|
| Nút xác nhận (`confirm`) | "Chọn ({n})" | "Chèn" / "Chèn ({n})" |
| Nút huỷ ở footer (`cancel`) | "Huỷ" | "Đóng" |
| Tiêu đề mặc định (`title`) | "Thư viện media" | theo `selection.kinds`: `['image']` "Chọn ảnh", `['video']` "Chọn video", `['file']` "Chọn tài liệu", khác "Chọn media" (`title` của `open()` vẫn thắng) |

**`td-media-picker` — hành vi / giao diện đổi:**

- **Full viewport ở mọi kích thước** (`.td-modal--viewport`), bỏ bottom sheet; breakpoint 768px (trước 640px).
- **`pageSize` mặc định 40 → 30.** Muốn giữ 40 thì truyền `pageSize: 40` cho `open()` / `configureDefaults`.
- **"Tải thêm" → phân trang**: mỗi trang **thay** nội dung lưới (lựa chọn vẫn giữ qua các trang). Mặc định `‹` / `›`
  theo cursor; adapter trả `total` thì có thể bật `pagination: 'pages'` để có `td-pagination` số trang.
- **Bỏ khay thumb 40px** ở footer; giữ số đếm "Đã chọn {n}/{max}" + "Bỏ chọn tất cả".
- Không tự chọn mục đầu (như 0.32); click card ở chế độ nhiều = **xem chi tiết**, bật / tắt chọn qua tick (góc trên-phải),
  Space hoặc Ctrl/Cmd+click. Form chi tiết luôn mở inline (bỏ nút "Sửa thông tin"). Tải lên chuyển sang dialog lồng.
- Bỏ nút "Bộ lọc (n)" trên màn hẹp: facet hiện inline. Toolbar một hàng từ 768px (facet nhiều thì cuộn ngang trong
  hàng), chỉ xuống dòng dưới 768px.
- CSS / test site nhắm vào DOM bên trong picker (`.td-media-picker__*`) phải kiểm lại: vỏ, toolbar, card và footer đã dựng
  lại bằng component kit (`td-button`, `td-input-field`, `td-dropdown`, …); DOM mới xem
  [media-picker.md](../components/media-picker.md).

**`td-media-grid` — đổi giao diện ô:**

- **Ô đã chọn**: bỏ phép thu 0.88 (`--td-media-grid-selected-scale` mặc định thành `1`) và bỏ nền; đánh dấu bằng **vòng
  inset** vẽ trên opener (`--td-media-grid-selected-ring`). Muốn hiệu ứng thu nhỏ kiểu cũ: `:root
  { --td-media-grid-selected-scale: 0.88; }`.
- **Grid sở hữu kích thước ảnh**: `<img>` / `<video>` đầu tiên trong opener được đặt `width` / `height: 100%`,
  `max-width: none`, `object-fit` bằng CSSOM inline `!important`. Hệ quả: **CSS của site đặt lên `img` trong grid
  (`width`, `height`, `object-fit`) không còn tác dụng**, kể cả `!important`. Muốn khác thì dùng token:
  `--td-media-grid-fit` (`cover` / `contain`), `--td-media-grid-ratio` (tỉ lệ khung ô; mặc định `auto`, chiều cao ô theo
  ảnh như trước). Giá trị inline gốc của site được khôi phục khi item rời grid.
- Thêm (tuỳ chọn): `layout="justified"`, `select-mode="tick"`, `--td-media-grid-tick-inline`. Không đặt thì bố cục lưới
  giữ như cũ.

Xem [theming.md › Token riêng của từng component](../customization/theming.md#token-riêng-của-từng-component) cho danh sách
token mới.

---

## 0.32.0

**Không có thay đổi phá vỡ** — chỉ bổ sung. Site tự viết import map: thêm `@dazzxq/td-components/media-picker`,
`/media-field`. Nguồn: [CHANGELOG.md](../../CHANGELOG.md) 0.32.0.

---

## 0.31.0

**Đổi văn bản (nhỏ)** — `TdRepeater.labels.moved` giờ là "Đã chuyển tới vị trí {n} trên {count}." (trước "{n} / {count}");
site tự đặt `TdRepeater.labels.moved` không bị ảnh hưởng. Còn lại chỉ bổ sung. Import map tự viết: thêm
`@dazzxq/td-components/sortable`, `/masked-value`. Nguồn: [CHANGELOG.md](../../CHANGELOG.md) 0.31.0.

---

## 0.30.0

**Không có thay đổi phá vỡ** — chỉ bổ sung. Site tự viết import map: thêm `@dazzxq/td-components/repeater`,
`/number-input`. Nguồn: [CHANGELOG.md](../../CHANGELOG.md) 0.30.0.

---

## 0.29.0

**Không có thay đổi phá vỡ** — chỉ bổ sung. Site tự viết import map: thêm `@dazzxq/td-components/tree`,
`/tree-select`. Nguồn: [CHANGELOG.md](../../CHANGELOG.md) 0.29.0.

---

## 0.28.0

**Không có thay đổi phá vỡ** — chỉ bổ sung (chip-input không đặt `selection-only` chạy như cũ). Nguồn:
[CHANGELOG.md](../../CHANGELOG.md) 0.28.0.

---

## 0.27.0

**Không có thay đổi phá vỡ** — chỉ bổ sung. Site tự viết import map: thêm `@dazzxq/td-components/otp-input`,
`/drawer`, `/copy`. Nguồn: [CHANGELOG.md](../../CHANGELOG.md) 0.27.0.

---

## 0.26.1

**Không có thay đổi phá vỡ** — sửa lỗi. Nguồn: [CHANGELOG.md](../../CHANGELOG.md) 0.26.1.

---

## 0.26.0

**Không phá vỡ với site chưa bật element mode.** Nguồn: [CHANGELOG.md](../../CHANGELOG.md) 0.26.0.

Site **đã bật** `Td::configure(…, ['ssr_elements' => true])` từ 0.25: từ 0.26 cờ này áp thêm cho `td_field`, `td_toggle`,
`td_checkbox`, `td_dropdown` (`<select>` thêm class `td-dropdown__native`, có hộp giống nút chọn). Kiểm:

1. `id` truyền vào là id của **ô native** (như trước); host nhận `{id}-host`. CSS / JS bám `#id` vẫn trúng ô.
2. `td_toggle` / `td_checkbox`: `class` / `attrs` lên **host** `<td-toggle>` / `<td-checkbox>` (trước: lên `<label>`);
   `input_attrs` vẫn xuống ô. `aria-label` qua `input_attrs` bị bỏ — dùng option `aria_label`.
3. Không muốn cho helper nào: truyền `['element' => false]` cho lần gọi đó.

---

## 0.25.0

**Không có thay đổi phá vỡ** — element mode là **opt-in**, mặc định `td_button()` / `td_link()` vẫn in nút native như cũ.
Nguồn: [CHANGELOG.md](../../CHANGELOG.md) 0.25.0.

Khi **bật** element mode (`['element' => true]` hoặc `Td::configure(…, ['ssr_elements' => true])`):

1. `id` và `class` truyền vào helper nằm trên **host** `<td-button>`, không còn trên `<button>` bên trong. CSS / JS site
   nhắm `#id` / `.class` vào nút bên trong → đổi sang `#id > .td-btn` hoặc dùng API component.
2. `attrs` vẫn đi xuống nút native; `aria-*` trạng thái + `aria-label` được nâng lên host (JS chuyển xuống như 0.19).
3. Nên thêm `Td::modulePreloads([...])` sau import map để JS nạp sớm hơn (không bắt buộc).

---

## 0.24.0

**Đổi giao diện nhỏ ở lightbox + bổ sung.** Nguồn: [CHANGELOG.md](../../CHANGELOG.md) 0.24.0.

1. Trên máy dùng chuột, nút **trước / sau** của lightbox chuyển từ toolbar ra **hai bên** ảnh (cùng phần tử, cùng
   `data-action`). CSS / test của site định vị hoặc đếm nút trong `.td-lightbox__toolbar` cần cập nhật; trên cảm ứng
   nút vẫn ở toolbar.
2. Bấm nền để đóng chỉ khi cú bấm bắt đầu trên nền.
3. Filmstrip mặc định **tắt** — bật bằng `filmstrip: true` hoặc `'auto'`.
4. `item.src` / `poster` / `thumb` trong `ctx.item`, `detail` sự kiện, `href` tải xuống giờ là **URL tuyệt đối** (đã
   chuẩn hoá theo `document.baseURI`). Code site so sánh với chuỗi tương đối cần so theo URL tuyệt đối.
5. Tải sẵn ảnh kề mặc định chỉ cho ảnh **cùng origin**; ảnh trên CDN tin cậy khác origin: `preload: 'all'`.

---

## 0.23.0

**Không có thay đổi phá vỡ** — chỉ thêm component `<td-media-grid>`. Site dùng import map tự liệt kê subpath: thêm
`@dazzxq/td-components/media-grid`. Nguồn: [CHANGELOG.md](../../CHANGELOG.md) 0.23.0.

---

## 0.22.1

**Không có thay đổi phá vỡ.** Modal mở / đóng theo kiểu dcms; khoá cuộn không còn làm trang nhảy ngang. Site đã đặt
`--td-modal-ease` riêng: từ bản này token đó là đường cong **fade** (đường cong phóng là `--td-modal-enter-ease`);
`--td-modal-enter-dur` là thời lượng phóng (300ms). Nguồn: [CHANGELOG.md](../../CHANGELOG.md) 0.22.1.

---

## 0.22.0

**Bổ sung + đổi DOM nhỏ của menu dropdown.** Nguồn: [CHANGELOG.md](../../CHANGELOG.md) 0.22.0.

1. Vùng cuộn của menu là `.td-dropdown__scroller` (trong `.td-dropdown__options`, vẫn là `role="listbox"`). CSS / code
   site từng đặt `max-height` / `overflow` / `scrollTop` trên `.td-dropdown__options` → chuyển sang
   `.td-dropdown__scroller`.
2. `.td-dropdown__empty` ("Không có kết quả") giờ đứng **trước** listbox.
3. Site đang tự làm option giả kiểu `value="__new__"` để thêm mục: chuyển sang `create-label` + sự kiện `create`
   (xem [dropdown](../components/dropdown.md)).

---

## 0.21.1

**Không có thay đổi phá vỡ** — sửa lỗi khi kết hợp component. Popup giờ tự đóng khi trigger bị cuộn khuất / ẩn / gỡ
hoặc bị modal mở sau phủ; lightbox mở từ modal nằm trên. Code site nào dựa vào việc popup **còn mở** trong các tình huống
đó (hiếm) cần mở lại sau. `TdMenu` `onClose(reason)` có thể nhận `'covered'`. Nguồn: [CHANGELOG.md](../../CHANGELOG.md) 0.21.1.

---

## 0.21.0

**Đổi giao diện + đổi DOM toast.** Nguồn: [CHANGELOG.md](../../CHANGELOG.md) 0.21.0.

1. **Nút primary mặc định đen.** Site muốn primary theo màu thương hiệu:

   ```css
   :root {
     --td-btn-primary-bg: var(--td-accent-fill);
     --td-btn-primary-fg: var(--td-accent-contrast);
     --td-btn-primary-hover: color-mix(in srgb, var(--td-accent-fill) 92%, #000);
   }
   ```

   Đặt đủ ba token (chữ `-fg` mặc định ở dark là `#18181b`, phải map về `--td-accent-contrast`). Đổi `--td-accent` một
   mình **không** còn đổi nút primary hay `.td-glass-tint`.

2. **Nút success / danger / warning / info thành pastel** (chữ đậm trên nền nhạt). Site đặt `--td-btn-{v}-bg` riêng thì
   đặt kèm `--td-btn-{v}-hover` (và `-fg` nếu nền đậm, ví dụ `#fff`). Alias `-tint` của 0.20 vẫn chạy (hover tự đậm hơn),
   nhưng chữ giờ là màu đậm pastel → nền tint đậm thì đặt thêm `--td-btn-{v}-fg: #fff`.
3. **Tooltip đen.** Muốn chip sáng như 0.20: `--td-tooltip-bg` / `--td-tooltip-fg`.
4. **Toast đổi DOM:** không còn `.td-toast__icon`, không còn class `td-glass-surface` trên toast; có
   `.td-sr-only` tiền tố loại. Code / test / CSS của site bám vào icon toast phải bỏ. Màu toast:
   `--td-toast-{type}-bg/-fg/-border` (pastel đặc, không blur). `--td-toast-error-border` có tác dụng trở lại;
   `--td-toast-fg`, `-close-fg`, `-glass-bg`, `--td-toast-{type}-icon` hết tác dụng.
5. **Modal có animation** (260ms vào). Test E2E của site chờ modal mở cần chờ `data-state="open"` hoặc tắt bằng
   `--td-modal-enter-from: none` + `--td-modal-enter-dur: 0s` (từ 0.22.1 thêm `--td-modal-fade-dur: 0s`,
   `--td-modal-scrim-dur: 0s`; enter giờ là 300ms).
6. **Viền focus ô nhập nhạt hơn.** Site cần viền focus đậm như cũ: `--td-field-focus: var(--td-focus)`,
   `--td-field-focus-ring: var(--td-focus-ring)`.

---

## 0.20.0

**Đổi giao diện lớn — không đổi markup / class / API JS.** Liquid Glass giả bằng CSS được thay bằng "Minimal surfaces":
nền + một viền mảnh + một shadow mềm; chỉ popup nhỏ (menu, dropdown, gợi ý chip-input, hovercard, toast) còn blur 12px
trên nền 94%. Nguồn: [CHANGELOG.md](../../CHANGELOG.md) 0.20.0.

1. **Nút đặc.** Không còn kính, bóng loáng, phát sáng, lún khi bấm. Màu primary vẫn theo `--td-accent`.
2. **Modal, tooltip, loading, scroll-top đặc** (không blur). Site từng tự ép modal / menu đặc (ví dụ override
   `--td-glass-bg-strong` thành gần 100%) có thể bỏ override cho modal; popup nhỏ muốn đặc hẳn thì đặt
   `--td-glass-bg-strong: var(--td-glass-solid)`.
3. **Toast trung tính**, màu trạng thái ở icon. `--td-toast-*-wash` / `--td-toast-error-border` hết tác dụng.
4. **Token kính cũ hết tác dụng** (vẫn khai báo, không lỗi). Đổi sang:

   | Token cũ | Thay bằng |
   |---|---|
   | `--td-btn-{primary,success,danger,info,warning}-tint` | `--td-btn-{…}-bg` (tên cũ vẫn chạy như alias tới bản lớn sau) |
   | `--td-btn-secondary-glass` | `--td-btn-secondary-bg` |
   | `--td-btn-secondary-edge` | `--td-btn-secondary-border` |
   | `--td-btn-*-alpha`, `--td-btn-*-film`, `--td-btn-sheen` | — (nút đặc) |
   | `--td-glass-edge`, `-side-edge`, `-bottom`, `-outline`, `-sheen`, `-glow*`, `-*-scale`, `-dim*`, `-tint*`, `-clear-edge`, `-clear-glyph-shadow` | — (bỏ hiệu ứng) |

5. **Site cần viền 3:1 cho nút secondary** (từng map `--td-control-border-soft` sang viền đậm): giờ đặt thêm
   `--td-btn-secondary-border`.
6. **Nút `color` tuỳ biến** hover luôn **đậm** hơn (trước có lúc sáng hơn khi chữ tối) — màu rất sáng + chữ tối thì
   kiểm lại tương phản khi hover.

---

## 0.19.0

**Đổi hành vi nhỏ + đổi giao diện nhỏ + bổ sung** (ARIA của nút, lý do lỗi / trạng thái chờ của dropzone, `accept-label`,
token font badge, `setDBValue('')`). Nguồn: [CHANGELOG.md](../../CHANGELOG.md) 0.19.0.

1. **`<td-datetime-picker>` mặc định mở tại hôm nay** (kẹp vào `[min, max]`). 0.18.0 mở tại `min` khi năm của `min`
   trước 2000. Site cần mở ở đầu khoảng thì thêm `open-at="min"`:

   ```html
   <!-- trước (0.18.0): tự mở năm 1950 -->
   <td-datetime-picker min="1950-01-01"></td-datetime-picker>
   <!-- sau (0.19.0): giữ hành vi cũ -->
   <td-datetime-picker min="1950-01-01" open-at="min"></td-datetime-picker>
   ```

2. **`setDBValue('' | null | undefined)` giờ xoá giá trị** (trước bị bỏ qua). Code nào gọi `setDBValue('')` để "không
   làm gì" thì bỏ lời gọi đó.
3. **Badge `stamp` dùng font mono** (đổi giao diện, dấu hẹp hơn). Giữ sans:
   `:root { --td-badge-stamp-font-family: var(--td-font-sans); }`. Ghi đè màu `--td-badge-*-fg` / `-bg` → site tự kiểm
   tương phản.
4. **`<td-button>` chuyển `aria-pressed` / `aria-expanded` / `aria-haspopup` / `aria-controls` xuống control bên
   trong.** Site từng tự đặt các attribute này lên `querySelector('button')` bên trong thì bỏ code đó, đặt trên
   `<td-button>`.
5. **`<td-dropzone>` hiện `err.message` khi hook `upload` reject** — message phải an toàn để người dùng đọc (không lộ
   stack / chi tiết nội bộ). Không muốn hiện: reject với giá trị không có `message` chuỗi (ví dụ `reject()` hoặc `reject('lỗi')`) → nhãn chung. File chưa có tiến độ không còn
   `aria-valuenow="0"`.

---

## 0.18.0

**Đổi hành vi nhỏ + bổ sung** (progress, dropzone, alert, badge, chế độ ngày/tháng/năm, type month/datetime-local/time,
submitter name/value). Nguồn: [CHANGELOG.md](../../CHANGELOG.md) 0.18.0.

1. **PHP `td_dropdown` `searchable`**: chuỗi `'false'` / `'0'` / `'off'` / `'no'` / `''` giờ **tắt** tìm kiếm (trước là
   bật do PHP coi chuỗi khác rỗng là true). Không truyền / `null` vẫn tự động (> 8 mục).
2. **`hasIcon()` / `tdIcon()` hiểu alias**: `hasIcon('pen')`, `hasIcon('external-link')`… giờ trả `true`. Code kiểu
   `if (!hasIcon(x)) registerIcons({ [x]: … })` với tên trùng alias sẽ không đăng ký nữa (icon đích được dùng); icon
   site đã đăng ký trùng tên alias vẫn thắng alias.
3. **`<td-button>` có `name` / `value`**: giờ được chuyển xuống `<button>` bên trong → nút submit gửi cặp `name=value`.
   Site từng đặt `name` trên `<td-button>` mà không muốn gửi thì gỡ attribute.
4. **`<td-datetime-picker>`**: attribute `value` / `setValue()` nhận thêm ISO (`2026-06-15T10:30`), trước bị `badInput`.
   Mode mặc định `datetime` và giá trị form `yyyy-mm-ddThh:mm:00` **không đổi**.
5. **`php/td.php`** chạy được trên PHP 8.0 (trước ghi ≥ 8.1).

Site phải sửa: chỉ khi dựa vào các hành vi cũ ở mục 1–4.

---

## 0.17.0

**Đổi hành vi nhỏ + nhiều bổ sung** (adapter PHP chính thức, ghost/link button, password meter, scroll-top…). Nguồn:
[CHANGELOG.md](../../CHANGELOG.md) 0.17.0.

1. **`td-dropdown.value` trả giá trị đang chọn** (giống `td-input-field.value` từ 0.16.0); gán `.value` = `setValue()`.
   Code đọc `.value` để lấy giá trị ban đầu phải đọc `getAttribute('value')`.
2. **`<td-dropdown>` chứa `<select>` con giờ được nâng cấp:** kit đọc các `<option>` thành `options`, lấy `name` /
   `required` / `disabled` từ select, rồi **gỡ** select (component submit thay). Trước 0.17.0 select con bị bỏ qua. Site
   từng tự đặt `<select>` bên trong làm fallback và tự gán `options` bằng JS: `options` gán bằng JS trước khi gắn vẫn
   thắng; nếu không muốn nâng cấp, đưa select ra ngoài host. `<select multiple>` không được nâng cấp (giữ native).
3. **Site đã tự viết adapter PHP** (ví dụ `135/src/Ui/*`): thay bằng `php/td.php` của kit — tên hàm và option tương
   thích; xem [Adapter PHP](../guides/php-adapter.md) mục chuyển từ adapter riêng. Khác biệt: `td_link` in `a.td-btn`
   dạng ghost (giữ kiểu cũ bằng `'class' => '…'`), `td_toggle` không có `value` mặc định (gửi `on`).

Site phải sửa: chỉ khi dựa vào các hành vi cũ ở mục 1–3.

---

## 0.16.0

**Đổi hành vi** (không đổi tên API nào). Nguồn: [CHANGELOG.md](../../CHANGELOG.md) 0.16.0.

1. **`td-input-field.value` trả giá trị đang nhập.** Trước đây trả attribute `value` ban đầu (chỉ `getValue()` đúng).
   Code nào dựa vào `.value` = giá trị ban đầu phải đọc `getAttribute('value')`.

   ```js
   // trước (sai nhưng có người dựa vào): field.value === giá trị server render
   const initial = field.getAttribute('value'); // sau: đọc attribute nếu cần giá trị ban đầu
   const current = field.value;                // = field.getValue()
   ```

2. **`td-slider`**: `required` bị bỏ (range không bao giờ "trống"); `setValue(7)` với `step="5"` → `5` (snap như
   `<input type=range>`); không có `value` → giá trị là `min` (trước là `0` và báo lỗi underflow khi `min > 0`).
3. **`td-dropdown`**:
   - Gán lại `options` **giữ** lựa chọn hiện tại nếu giá trị còn trong danh sách mới; nếu không còn thì **bỏ**
     (trước: kéo về attribute `value`, hoặc — với `updateData()` — giữ và vẫn submit giá trị không còn tồn tại).
   - Có cả `onSelect` và `onChange` → **cả hai** chạy (`onSelect` trước). Trước đây `onChange` chặn `onSelect`; nếu
     bạn đặt cả hai mà chỉ muốn một, gỡ cái kia.
4. **`TdModal.confirm`**: `onConfirm` đồng bộ trả `false` hoặc throw → hộp thoại **giữ nguyên** (như `actions`).
   Trước đây vẫn đóng và resolve `true`.
5. **`TdDateTime.toAbsolute`**: chỉ thay cụm chữ **toàn token** (`DD/MM/YYYY`, `YYYYMMDD`…), không thay trong từ
   (`'Ngay DD thang MM'` giữ "Ngay", "thang"); `[…]` in nguyên văn. Timestamp `0` giờ là 01/01/1970 (trước: chuỗi rỗng).
   `toRelative` tương lai: `Trong N phút|giờ|ngày|tháng|năm` (dưới 1 phút vẫn `Vừa xong`).
6. **Token mặc định lên `:root`**: `--td-lb-*`, `--td-checkbox-box`, kích thước switch mặc định, `--td-spinner-size`,
   `--td-empty-state-pad/-gap`, `--td-pagination-item-size`. Override `:root` của site trước đây **không** ăn, giờ ăn —
   nếu site từng để sẵn các override này (vô tác dụng), kiểm tra lại hình. Trên màn cảm ứng, override
   `--td-pagination-item-size` / `--td-lb-btn` giờ thắng mức 44px kit ép trước đây.
7. **Dark theme**: nút primary + trang active theo `--td-accent` (qua `--td-accent-fill`). Site dark đã đổi
   `--td-accent` sẽ thấy nút primary đổi màu theo; muốn giữ #2563eb: `:root[data-td-theme="dark"] { --td-accent-fill: #2563eb; }`.

Bổ sung (không phá vỡ): nhãn/thông báo dịch được (`messages`/`labels` của input-field, slider, checkbox, toggle,
dropdown, pagination, empty-state, toast, loading, modal), `TdToast` handle `close()` + `TdToast.clear()`,
`TdLoading.wrap(fn, { message, maxDuration })`, `pattern`/`minlength` cho input-field, property gán sớm không mất.

Đóng gói: package không còn chứa test/stories; `engines.node >= 20`; `./icons` không còn export
`_validateIconDefinition` (hàm nội bộ).

Site phải sửa: chỉ khi dựa vào các hành vi cũ ở mục 1–7.

---

## 0.15.1

**Không có thay đổi phá vỡ.** Bản tài liệu + một sửa lỗi nhỏ.

- Tài liệu người dùng viết lại dạng hub-spoke (`docs/README.md`); tài liệu nội bộ chuyển vào `docs/internal/`. Link
  cũ `docs/components.md` → `docs/components/README.md` (mỗi component một trang), `docs/migration/class-map.md` →
  [class-map.md](class-map.md).
- Sửa: trigger video của lightbox dùng prefix `td` (đơn lẻ hoặc trong `[data-td-lightbox-group]`) giờ hiện con trỏ
  `pointer` như 0.15.0 đã định (trước đó một rule cũ vẫn ép `zoom-in`). Site nào đã tự thêm
  `[data-td-lightbox-type="video"] { cursor: pointer; }` để né lỗi có thể bỏ dòng đó.

Site phải sửa: không có.

---

## 0.15.0

**Không có thay đổi phá vỡ.** TdLightbox bổ sung API cho ngang bằng lightbox của dwp.

Bổ sung:

- Handle trả về từ `TdLightbox.open()` có thêm `setPanel(false | true | renderer)`, `refreshPanel()`,
  `addToolbarButton(spec)` (trả về đối tượng có `remove()`; cùng `id` thì thay thế) và `removeToolbarButton(id)`.
- `itemEl` / `groupEl` có trong ctx của hook panel / toolbar / download và trong `detail` của các sự kiện
  `td-lightbox-open`, `td-lightbox-change`, `td-lightbox-close`; `TdLightbox.open(items, { groupEl })`.
- `TdLightbox.bind(root, { attrPrefix: 'dwp' })` đọc markup `data-dwp-lightbox-*`; `filter(el, event)` trả `false`
  để bỏ qua một cú click.

Có thể khiến site nhìn khác:

- **Con trỏ trên trigger:** phần tử ảnh có `data-td-lightbox` / `data-td-lightbox-item` (và bản `data-dwp-…`) giờ có
  con trỏ `zoom-in`; trigger video (`data-…-lightbox-type="video"`) có con trỏ `pointer`. Chỉ áp dụng cho hai tiền
  tố dựng sẵn `td` và `dwp`; tiền tố khác qua `attrPrefix` không có con trỏ này. Muốn giữ con trỏ cũ, ghi đè trong
  CSS không layer của site:

  ```css
  [data-td-lightbox],
  [data-td-lightbox-item] {
    cursor: default;
  }
  ```

- **Vuốt bottom sheet trên điện thoại** dùng touch event thay vì Pointer Events (sửa lỗi bị `pointercancel` khi
  panel cuộn được). Không có API nào đổi.

Cần làm: không có gì bắt buộc.
