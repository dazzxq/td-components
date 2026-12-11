[Tài liệu](../README.md) › [Hướng dẫn](README.md) › Media field: cắt ảnh

# Media field: cắt ảnh (`croppable`)

Công thức cắt ảnh cho [`<td-media-field>`](../components/media-field.md): `croppable`, cắt thành ảnh mới, nguồn ảnh, điểm trọng tâm, avatar tròn, PHP. Tra cứu attribute, property, event, token: [trang `td-media-field`](../components/media-field.md).

<a id="media-field-guide-crop"></a>

## 9. Cắt ảnh — `croppable` (0.35.0)

> **⚠ Site phải tự xử lý**: field chỉ gửi toạ độ (`name[crop]`, `name[focal]`); cắt / đổi cỡ ảnh khi render trang là
> việc của endpoint / CDN của site, và checklist [Biến thể ảnh đã cắt](../guides/media-renditions.md) (URL ký HMAC,
> giới hạn biến thể, rate limit, ảnh riêng tư) là **bắt buộc**.

```html
<td-media-field name="og" label="Ảnh chia sẻ (OG)" aspect-ratio="1.91" usage croppable focal-point
                value="a_9f2c" preview-src="https://cdn.example.com/o/a_9f2c.jpg"
                crop='{"v":1,"x":0,"y":0.151124,"width":1,"height":0.698082}' focal='{"v":1,"x":0.4,"y":0.55}'></td-media-field>
```

Gửi form: `og[id]=a_9f2c`, `og[alt]=…`, `og[crop]={"v":1,…}`, `og[focal]={"v":1,"x":0.4,"y":0.55}`.

| Thuộc tính | Tác dụng |
|---|---|
| `croppable` | Bật cắt ảnh: nút icon **"Cắt ảnh"** (cạnh X) + bước cắt khi chọn ảnh qua picker |
| `crop-mode` | 0.75.0: `pan` \| `box` (mặc định). `pan` = hộp cắt giữ khung cố định, người dùng kéo / phóng **ảnh** (avatar) — xem [Cropper › mode](../components/cropper.md#hai-kiểu-thao-tác--mode-0730). Cắt khoảng trắng, không phân biệt hoa thường; giá trị lạ = `box`, im lặng. Áp cho cả nút "Cắt ảnh" và bước cắt của picker (thắng `pickerOptions.crop`). Cần `usage` + `croppable` |
| `crop-mode="focal"` | 0.113.0: chỉ chọn **điểm trọng tâm**, không bao giờ cắt — xem [Chỉ điểm trọng tâm](#chỉ-điểm-trọng-tâm--crop-modefocal-01130) |
| `crop-shape` | 0.75.0: `circle` \| `rect` (mặc định). `circle` = khung tròn trong hộp cắt; chỉ có tác dụng khi `crop-mode="pan"` **và** tỉ lệ cắt đang là 1:1 (ví dụ `crop-ratio="1"`), ngoài ra cropper cảnh báo một lần và vẽ khung chữ nhật. Chỉ đổi hình khung; ảnh xem trước và `name[crop]` không đổi (vẫn hình vuông) — muốn avatar tròn, bo tròn ảnh xem trước bằng CSS của site (xem dưới). Giá trị lạ = `rect` |
| `crop-ratio` | Tỉ lệ khung cắt: `W/H` \| `W:H` \| số \| `free`; tỉ lệ phải trong **[0.01, 100]**. **Vắng** (hoặc sai / ngoài khoảng: một cảnh báo) → theo `aspect-ratio` của khung (khung ngoài [0.01, 100] → tự do + cảnh báo); vắng cả hai → tự do (như dcms2 tách tỉ lệ cắt khỏi tỉ lệ hiển thị) |
| `focal-point` | Bật điểm trọng tâm: công cụ trong hộp cắt (khi `croppable`) + mục thứ tư `name[focal]` |
| `focal` | Điểm trọng tâm mặc định, JSON v1 `{"v":1,"x","y"}` (0..1). Sai → `null` |
| `focal-optional` | 0.119.0: kèm `focal-point` (kiểu `box` / `pan`): điểm trọng tâm được để trống trong hộp cắt (`name[focal]` = `null`). 0.120.0: `crop-mode="focal"` cũng nhận (không cần `focal-point`): mở hộp chọn điểm mà chưa có điểm thì để trống, "Dùng giữa ảnh" xoá điểm (`input` + `change`, `name[focal]` rỗng); `crop` không bao giờ được đặt |
| `crop-presets` | 0.119.0: JSON `[{"label":"Banner","ratio":14},{"label":"Tự do","ratio":null}]` — nút tỉ lệ của hộp cắt **cho field này** (cả nút "Cắt ảnh" lẫn bước cắt của picker). Mục sai bị bỏ; JSON sai / không phải mảng → bỏ qua + cảnh báo một lần; rỗng → `TdCropper.presets` |
| `crop-ratio-label` | 0.119.0: hậu tố tiêu đề khi khoá tỉ lệ: `crop-ratio="14/1" crop-ratio-label="Banner 14:1"` → "Cắt ảnh · Banner 14:1" (trim, ≤ 40) |
| `crop-output` | 0.119.0: `metadata` (mặc định, như cũ) \| `new-asset` — site cắt thành ảnh mới qua `adapter.createCropDerivative` ([dưới](#cắt-thành-ảnh-mới--crop-outputnew-asset-01190)) |
| `crop-always` | 0.129.0: boolean — giữ bước cắt của picker cả khi ảnh **đã đúng** tỉ lệ `crop-ratio` (mặc định: ảnh đúng tỉ lệ ± 1px thì "Chèn" dùng luôn ảnh, không mở hộp cắt). Nút "Cắt ảnh" luôn mở hộp |

- Sáu thuộc tính cắt ảnh (`croppable`, `crop-ratio`, `crop-mode`, `crop-shape`, `focal-point`, `focal`) chỉ có tác dụng ở **chế độ `usage`** (dạng reference không có mục crop): thiếu `usage` → cảnh báo console một
  lần, bỏ qua (fail closed).
- `focal-point` **không** kèm `croppable` → chỉ round-trip giá trị server in ra (như crop ở 0.32), không có UI sửa focal.
- **Nút "Cắt ảnh"** (`.td-media-field__crop-btn`, nút icon tròn trong `.td-media-field__tools`, đứng **trước** X, `aria-haspopup="dialog"`, tên trợ năng "Cắt ảnh {nhãn}") hiện khi: `croppable`
  + `usage` + đã có `value` + `kind="image"` + có nguồn ảnh an toàn (dưới). Bấm → hộp cắt
  ([`TdCropper.openDialog`](../components/cropper.md#hộp-thoại--tdcropperopendialogopts), chung khoá mở-hai-lần với picker) mở từ crop /
  focal hiện tại. **"Áp dụng"** có thay đổi → cập nhật, phát `input` + `change`, focus về nút cắt. Không đổi gì / **"Huỷ"** →
  giữ **nguyên chuỗi crop / focal gốc đúng từng byte** (không làm tròn lại dữ liệu server), không event.
- **Chọn ảnh qua picker** khi `croppable` → "Chèn" mở bước cắt (picker option `crop`), kết quả áp ngay vào field.
- Khung phủ toàn ảnh → `crop = null` ("dùng nguyên ảnh").
- **Mở lại crop đã lưu (0.119.0)**: chọn qua picker khi field đã có `value` + `crop` / `focal` → bước cắt của picker mở từ crop /
  focal đó (picker `crop.initial` / `crop.focalPoint`), chỉ với **chính ảnh đó**; chọn ảnh khác → khung mặc định. "Chèn" không sửa gì →
  giữ đúng byte, không event.

### Cắt thành ảnh mới — `crop-output="new-asset"` (0.119.0)

```html
<td-media-field name="og" usage croppable crop-ratio="1.91" crop-output="new-asset"></td-media-field>
```

Cần adapter có `createCropDerivative` ([media picker › Cắt ảnh](../components/media-picker.md#cắt-ảnh--option-crop-0350)); không có adapter /
hàm, hoặc `crop-mode="focal"` → cảnh báo một lần, dùng `metadata`. Server cắt ảnh, trả **asset mới**; field:

- **Toàn ảnh, không điểm trọng tâm (0.128.0)**: "Áp dụng" / "Chèn" mà khung phủ toàn ảnh (lệch ≤ 1 pixel mỗi trục; khoá tỉ lệ
  thì nghĩa là ảnh đã đúng tỉ lệ đó, vd ảnh vuông + `crop-ratio="1:1"`) → **không gọi** `createCropDerivative`, giữ ảnh gốc
  như chế độ `metadata`: `value` không đổi, crop = `null`; chỉ có `input` + `change` khi crop / focal cũ bị xoá. Có điểm trọng tâm thì
  vẫn gọi (gửi `{ x: 0, y: 0, width: 1, height: 1 }` + `focalPoint`).

- **Picker**: kết quả là ảnh mới → `value` = id mới, `name[crop]` / `name[focal]` = `null`, `input` + `change`. Alt đang sửa
  được giữ khi ảnh nguồn là `value` hiện tại.
- **Nút "Cắt ảnh"**: "Áp dụng" → nút busy, footer `cropDerivativeBusy`; rồi `beforeApply` (của `pickerOptions` / defaults, nếu có)
  trên lựa chọn mới. Thành công → commit **một lần**: `value` = id mới, ảnh xem trước của asset mới, crop / focal = `null`, đúng
  một cặp `input` + `change`. Lỗi → hộp ở lại, footer `err.userMessage` (không bao giờ hiện `err.message` thô) hoặc `cropDerivativeError`, "Áp dụng" lần nữa gọi lại;
  Huỷ / Escape (abort) / `beforeApply` từ chối → value, ảnh xem trước, crop / focal giữ nguyên.
- `detail.selection[0].usage.derivedFromAssetId` (id ảnh nguồn) **chỉ** có trong `input` / `change` của lần cắt đó — không phải
  state của field (`field.selection` không có).

### Nguồn ảnh cho hộp cắt

Hộp cắt tính toạ độ trên ảnh nó hiển thị, nên ảnh đó **phải là ảnh nguyên, không cắt sẵn** (bất kỳ cỡ). Field chọn nguồn
theo thứ tự, **fail closed**:

1. **Có adapter** (`pickerOptions.adapter` > `field.adapter` > defaults): nếu field chưa có asset đầy đủ (trang SSR, khôi
   phục form, `.value =`) hoặc asset thiếu `width/height` → bấm "Cắt ảnh" gọi `adapter.get(value)` (nút `aria-busy` trong
   lúc chờ; đổi value / gỡ field → abort) rồi dùng **`asset.urls.preview` + `asset.width/height`** — **không** dùng
   `preview-src` (có thể là thumbnail của site). `get` lỗi → không mở hộp, báo lỗi qua live region của field (chỉ
   `userMessage` / nhãn `cropError`, trong `span.td-media-field__status`); không âm thầm rơi về `preview-src`.
2. **Không có adapter** (trang PHP / HTML thuần): dùng `preview-src`. **Hợp đồng:** với `croppable`, `preview-src` / PHP
   `preview_src` **phải là ảnh nguyên, không cắt sẵn**. Không biết kích thước gốc → kết quả không có `pixels` (field chỉ
   gửi `normalized` nên đủ).
3. Biết kích thước gốc (bước 1) mà ảnh tải về lệch tỉ lệ > 1 % → hộp cắt báo lỗi, "Áp dụng" khoá — không bao giờ ra toạ độ
   từ ảnh đã cắt.

`urls.preview` của adapter cũng phải là ảnh nguyên khi bật crop ([media picker › hợp đồng adapter](../components/media-picker.md#hợp-đồng-adapter)).

### Crop / focal đổi khi nào

`crop` / `focal` dưới đây là chuỗi gửi đi trong `name[crop]` / `name[focal]`. Mọi đường cập nhật state **trước** rồi mới
phát event, nên `detail.selection` luôn là state mới.

| Đường | crop | focal | Event |
|---|---|---|---|
| Picker → ảnh **mới**, `croppable` | crop của bước cắt (`null` khi toàn ảnh) | focal của bước cắt hoặc `null` | `input` + `change` |
| Picker → ảnh mới, không `croppable` | `null` (như 0.34) | `null` | `input` + `change` |
| Picker → **cùng** ảnh, `croppable` | làm mới ảnh xem trước **và** áp crop mới | áp focal mới | `input` + `change` **chỉ khi** crop hoặc focal đổi (so số, sai số 1e-6; bằng → giữ chuỗi gốc) |
| Picker → cùng ảnh, không `croppable` | giữ (như 0.34) | giữ | không |
| Hộp cắt "Áp dụng" có thay đổi | crop mới / `null` (toàn ảnh) | focal mới / `null` | `input` + `change` |
| 0.119 `crop-output="new-asset"`: picker / hộp cắt thành công (value = id ảnh mới) | `null` | `null` | `input` + `change` (kèm `derivedFromAssetId`) |
| 0.128 `crop-output="new-asset"`, khung phủ toàn ảnh + không focal: **không** tạo ảnh mới, value giữ ảnh gốc | `null` | `null` | `input` + `change` chỉ khi crop / focal cũ bị xoá (`focal-optional`), không `derivedFromAssetId` |
| Hộp cắt "Huỷ" / không đổi gì | giữ đúng byte | giữ đúng byte | không |
| X ("Gỡ") | `null` | `null` | `input` + `change` |
| `.value = id` (code) | `null` | `null` | không |
| `setSelection(sel)` | `usage.crop.normalized` (như 0.34, không làm tròn) | `usage.focalPoint` (không làm tròn) | không |
| `setSelection(null)` / `[]` | `null` | `null` | không |
| Đổi thuộc tính `crop` / `focal` | từ thuộc tính | từ thuộc tính | không |
| Đổi thuộc tính `value` (+ preview) | `null` trừ khi `crop` cùng đổi | `null` trừ khi `focal` cùng đổi | không |
| `form.reset()` | thuộc tính `crop` | thuộc tính `focal` | không |
| Khôi phục form (Back / bfcache) | `state.crop` (sai → `null`) | `state.focal` (thiếu / sai → `null`) | không |

Chỉ crop do **UI cắt** tạo ra (bước cắt của picker, "Áp dụng") đi qua bộ chuẩn hoá (6 chữ số thập phân, luôn hợp lệ với
`parseCrop`); mọi đường khác giữ đúng ngữ nghĩa 0.34.

### Chỉ điểm trọng tâm — `crop-mode="focal"` (0.113.0)

Site tự cắt ảnh ở server theo điểm trọng tâm (render ảnh gốc), người dùng chỉ chọn **một điểm**:

```html
<td-media-field name="og" usage croppable crop-mode="focal" aspect-ratio="1.91"></td-media-field>
```

- Nút icon (cạnh X) dùng icon **crosshair** (0.144.0; các kiểu khác vẫn là `crop`; PHP in cùng icon) và đọc **"Điểm trọng tâm"** (nhãn `TdMediaField.labels.focalEdit`) và mở hộp chọn điểm có tiêu đề `focalTitle` "Chọn điểm trọng tâm"
  ([Cropper › mode focal](../components/cropper.md)): không khung cắt, không tỉ lệ, bắt đầu từ `focal` hiện tại (chưa có → giữa ảnh).
  Bước của picker khi chọn ảnh cũng là bước chọn điểm (`pickerOptions` field tự dựng:
  `crop: { enabled: true, mode: 'focal', allowFocalPoint: true, focalPoint }`, `focalPoint` = giá trị `focal` hiện có).
- **Khung xem trước (0.144.0)**: `focal-previews='[{"label":"16:9","ratio":1.7778},{"label":"4:5","ratio":0.8}]'` (JSON, tối đa 4 mục;
  chỉ có tác dụng với `crop-mode="focal"`) thêm một dải khung theo tỉ lệ **dưới ảnh** trong hộp chọn điểm, cập nhật theo điểm đang kéo — xem
  [Cropper › focalPreviews](../components/cropper.md). Từ 0.146.0 bước chọn điểm của **picker** (chọn ảnh mới) cũng có dải này: field chuyển nó vào
  option `focalPreviews` của picker (thắng `pickerOptions.focalPreviews`). JSON hỏng → cảnh báo một lần, không có dải.
- `focal-point` được **ngầm bật**: luôn gửi `og[focal]` (JSON v1 hoặc `null`), không cần thuộc tính `focal-point`.
- `og[crop]` **luôn `null`**, `selection[0].usage.crop` luôn `null`, ảnh xem trước không áp CSS cắt. Thuộc tính `crop`
  (hoặc `usage.crop` của `setSelection` / kết quả picker) bị **bỏ qua** cho trạng thái hiệu lực nhưng **không bị xoá**:
  đổi `crop-mode` về `box` thì thấy lại crop cũ. Kết quả picker / hộp chọn điểm không bao giờ đặt crop.
- `crop-ratio` / `crop-shape` bị bỏ qua ở chế độ này; `aspect-ratio` vẫn chỉ là khung xem trước. Vẫn cần `usage` +
  `croppable` (thiếu `croppable` → không có nút / bước chọn điểm, chỉ round-trip `focal` như `focal-point`).
- Đổi `crop-mode` lúc chạy → nhãn nút, mục `og[focal]`, `og[crop]` và ảnh xem trước cập nhật tại chỗ, không phát sự kiện.
- PHP: `'crop_mode' => 'focal'` in `crop-mode="focal"`, hidden `og[crop]` = `null` và tự in hidden `og[focal]`.

### Avatar tròn (0.75.0)

```html
<td-media-field name="avatar" usage croppable crop-ratio="1" crop-mode="pan" crop-shape="circle" preview-fit="cover"></td-media-field>
```

Hộp cắt là khung tròn cố định giữa vùng cắt, người dùng kéo / phóng ảnh phía dưới; kết quả vẫn là `name[crop]` hình vuông.
Kit **không** bo tròn ảnh xem trước của field (đó là CSS của site; chọn tự làm tròn là quyết định riêng). Recipe cho
khung 1:1 (`aspect-ratio="1"`): `td-media-field[name="avatar"] :is(.td-media-field__frame, .td-media-field__open) { border-radius: 50%; }` — nút
`.td-media-field__open` chứa ảnh và đã cắt phần thừa (`overflow: hidden`); khung chỉ cần bo cùng để viền tròn theo. Kiểm tra bằng mắt trên site của bạn.

### PHP

```php
<?= td_media_field('og', $seo->og_media_id, [
    'label' => 'Ảnh chia sẻ (OG)', 'aspect_ratio' => '1.91', 'usage' => true,
    'croppable'   => true,                       // in nút icon "Cắt ảnh" (ẩn tới khi JS chạy, như X)
    'crop_ratio'  => '1.91',                     // tuỳ chọn; vắng → theo aspect_ratio; 'free' → tự do
    // 'crop_mode' => 'pan', 'crop_shape' => 'circle',  // 0.75.0, tuỳ chọn: in crop-mode="pan" / crop-shape="circle"
    // 'crop_mode' => 'focal',                        // 0.113.0: chỉ điểm trọng tâm — og[crop] luôn null, tự in og[focal]
    'focal_point' => true,                       // in hidden og[focal]
    'alt'   => $seo->og_alt,
    'crop'  => $seo->og_crop,                    // mảng x/y/width/height | JSON v1 | null — in như 0.34
    'focal' => $seo->og_focal,                   // ['x' => 0.4, 'y' => 0.55] | '{"v":1,"x":0.4,"y":0.55}' | null
    'preview_src' => $og?->preview_url,          // với croppable: ẢNH NGUYÊN, không thumbnail cắt sẵn
    'preview_alt' => $og?->original_name,
]) ?>
```

`focal` / `crop_ratio` sai → bỏ + một `E_USER_WARNING`. `crop_mode` / `crop_shape` (0.75.0) chỉ nhận `pan` / `circle` (0.113.0: `crop_mode` nhận thêm `focal`), luật chuẩn hoá đủ ở [Adapter PHP › td_media_field](../guides/php-adapter.md#td_media_field-0320). Phần in crop **không đổi** so với 0.34 (cùng byte). Bốn option
0.35 thiếu `usage` → bỏ cả bốn + một `E_USER_WARNING`. Không có JS: hidden `og[crop]` / `og[focal]` gửi lại đúng giá trị server in ra; nút "Cắt ảnh" ẩn.
Bảng option đầy đủ: [Adapter PHP › td_media_field](../guides/php-adapter.md#td_media_field-0320).
