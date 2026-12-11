[Tài liệu](../README.md) › [Hướng dẫn](README.md) › Media picker: cắt ảnh, kích thước tối thiểu, cổng trước khi chèn

<a id="media-picker-crop-and-gates"></a>
# Media picker: cắt ảnh, kích thước tối thiểu, cổng trước khi chèn

Cách bật bước cắt ảnh, chặn ảnh quá nhỏ và kiểm tra trước khi "Chèn". Hợp đồng adapter và kết quả: [Media picker](../components/media-picker.md).

<a id="media-picker-cat-anh-option-crop"></a>
## Cắt ảnh — option `crop` (0.35.0)

> **⚠ Site phải tự xử lý**: picker chỉ trả toạ độ (`usage.crop`, `usage.focalPoint`); cắt / đổi cỡ ảnh khi render là việc
> của endpoint / CDN của site — checklist **bắt buộc** (URL ký HMAC, giới hạn biến thể, rate limit, ảnh riêng tư):
> [Biến thể ảnh đã cắt](../guides/media-renditions.md).

```js
const outcome = await TdMediaPicker.open({
  selection: { mode: 'single', kinds: ['image'] },
  crop: { enabled: true, aspectRatio: 3 / 2, allowFocalPoint: true },   // kiểu dcms2 post-avatar-thumb
});
if (outcome.status === 'selected') {
  const { assetId, usage } = outcome.selection[0];
  save({ assetId, alt: usage.altText, crop: usage.crop?.normalized ?? null, focal: usage.focalPoint });
}
```

Luồng (giống dcms2: cắt **sau khi chọn**):

1. Người dùng chọn một ảnh, bấm **"Chèn"**. Cổng kết thúc vẫn chạy trước (form chi tiết bẩn → hỏi "Bỏ thay đổi?").
2. `crop.enabled` + chế độ **đơn** + asset `kind === 'image'` ⇒ mở **bước cắt** (hộp thoại lồng trên picker, dùng
   [`<td-cropper>`](../components/cropper.md)): tiêu đề "Cắt ảnh" (+ " · 3:2" khi khoá tỉ lệ), ảnh = `urls.preview`, kích thước gốc = `width/height`, khung ban đầu =
   hình lớn nhất đúng tỉ lệ (căn giữa) hoặc toàn ảnh khi tự do.
3. **"Quay lại"** (hoặc Escape / ×) → về picker, lựa chọn còn nguyên, focus về "Chèn". **"Chèn"** (của bước cắt) →
   picker kết thúc `selected` với `usage.crop` + `usage.focalPoint`. Nút "Chèn" khoá khi ảnh đang tải hoặc lỗi (preview
   lệch tỉ lệ, không tải được).
4. Video / file → không có bước cắt, kết thúc ngay với `crop: null`. Không có URL preview an toàn → bước cắt không mở,
   picker giữ nguyên + thông báo `cropUnavailable` (không bao giờ kết thúc thiếu crop app đã yêu cầu).

- **Toàn ảnh = `null`**: khung phủ toàn ảnh ⇒ `usage.crop = null` ("dùng nguyên ảnh", như dcms2 dùng ảnh gốc khi không
  cắt).
- **`crop.mode` / `crop.shape` (0.75.0)**: `mode: 'pan'` làm bước cắt thành kiểu avatar (khung cố định, kéo / phóng ảnh bên dưới —
  [Cropper › mode](../components/cropper.md#hai-kiểu-thao-tác--mode-0730)); `shape: 'circle'` vẽ khung tròn, chỉ khi `pan` **và** `aspectRatio: 1`
  (ngoài ra cropper cảnh báo một lần và vẽ chữ nhật). `resolveOptions` chuẩn hoá thành `'box' | 'pan'` / `'rect' | 'circle'`:
  cắt khoảng trắng, không phân biệt hoa thường, giá trị lạ hay không phải chuỗi = `box` / `rect`, im lặng. Vắng = như 0.74.0. Kết quả
  (`usage.crop`) vẫn là hình chữ nhật/vuông theo toạ độ ảnh gốc; `circle` chỉ là hình khung. [Media field](../components/media-field.md) tự đặt hai
  key này từ `crop-mode` / `crop-shape`.
- `usage.focalPoint` chỉ có khi `allowFocalPoint: true` và người dùng bật điểm trọng tâm.
- **`crop.mode: 'focal'` (0.113.0) — chỉ điểm trọng tâm**: `crop: { mode: 'focal' }` tự bật bước (vắng `enabled` vẫn bật;
  `enabled: false` tường minh vẫn tắt). Bước là hộp chọn điểm (tiêu đề nhãn `focalTitle` "Chọn điểm trọng tâm", không khung,
  không tỉ lệ — [Cropper › mode focal](../components/cropper.md)); `resolveOptions` ép `allowFocalPoint: true`, `aspectRatio: null` (không
  cảnh báo), `shape: 'rect'`. `crop.focalPoint` (`{ x, y }` 0..1, kẹp + làm tròn như `clampFocal`; sai → bỏ qua im lặng) là
  điểm bắt đầu (chưa có → giữa ảnh), thành `cropResolved.focalPoint`. Kết quả luôn `usage = { crop: null, focalPoint }`.
  [Media field](../components/media-field.md) `crop-mode="focal"` tự đặt key này kèm `focal` hiện có.
  **`focalPreviews` (0.146.0)**: option top-level (ngoài `crop`) `focalPreviews: [{ label: '16:9', ratio: 16 / 9 }, …]` (≤ 4 mục) thêm dải khung xem trước
  dưới ảnh ở bước này, đúng như hộp chọn điểm đứng riêng ([Cropper › focalPreviews](../components/cropper.md)). `resolveOptions` làm sạch: mục sai
  (thiếu nhãn, `ratio` không phải số > 0) / thừa quá 4 bị bỏ + một cảnh báo; vắng hoặc `null` = không dải; kiểu `box` / `pan` bỏ qua.

  ```js
  const r = await TdMediaPicker.open({ selection: { mode: 'single', kinds: ['image'] },
    crop: { mode: 'focal', focalPoint: saved ?? undefined } });
  if (r.status === 'selected') save({ id: r.selection[0].assetId, focal: r.selection[0].usage.focalPoint }); // crop luôn null
  ```
- **`crop.initial` (0.119.0) — mở lại crop đã lưu**: `{ normalized: { x, y, width, height } }` hoặc hộp trơn `{ x, y, width, height }`
  (0..1, `width` / `height` > 0, nằm trong ảnh); sai → bỏ qua + cảnh báo **một lần**. Chỉ áp khi ảnh vào bước cắt **chính là**
  ảnh chọn sẵn duy nhất (`selection.initialIds` có đúng một id, trùng id đó) — chọn ảnh khác thì khung mặc định. Kiểu `box` /
  `pan` (focal bỏ qua). Cùng luật, `crop.focalPoint` ở kiểu `box` / `pan` (cần `allowFocalPoint: true`) là điểm trọng tâm bắt đầu
  của ảnh đó. Áp dụng mà không sửa gì → kết quả giống hệt toạ độ đã lưu.

  ```js
  TdMediaPicker.open({ selection: { mode: 'single', kinds: ['image'], initialIds: [saved.id] },
    crop: { enabled: true, aspectRatio: 3 / 2, allowFocalPoint: true, initial: saved.crop, focalPoint: saved.focal } });
  ```
- **`crop.focalPointOptional` (0.119.0)**: `true` + `allowFocalPoint` (kiểu `box` / `pan`), hoặc (0.120.0) `mode: 'focal'`
  (không cần `allowFocalPoint`) ⇒ cropper được đặt `focal-optional`: điểm trọng tâm được để trống (`usage.focalPoint = null`).
  Ở `mode: 'focal'` không tự đặt điểm giữa ảnh, `usage.crop` luôn `null`; `crop.focalPoint` đặt sẵn vẫn được đặt trước.
  Vắng → như cũ (focal mode luôn có điểm).
- **`crop.presets` / `crop.ratioLabel` (0.119.0) — theo lần mở**: `presets` = `[{ label, ratio }]` như
  [`TdCropper.presets`](../components/cropper.md) (nhãn trim ≤ 40; `ratio` null = tự do hoặc số trong `(0, 10000]`; mục sai bị bỏ; rỗng → preset
  toàn cục), chỉ cho lần mở này, không sửa `TdCropper.presets`. `ratioLabel` (trim, ≤ 40) thay hậu tố tiêu đề khi khoá tỉ lệ:
  `aspectRatio: 14, ratioLabel: 'Banner 14:1'` → "Cắt ảnh · Banner 14:1" (vắng → "Cắt ảnh · 14:1").
- **Ảnh đã đúng tỉ lệ → bỏ qua bước cắt (0.129.0)**: "Chèn" với một ảnh mà `aspectRatio` đang khoá và `asset.width` / `height` (số nguyên dương) đúng tỉ lệ đó ± 1px → **không mở** hộp cắt, dùng nguyên ảnh (`usage.crop = null`; `beforeApply` / `minSize` như thường). Vẫn mở khi: tự do, `mode: 'focal'`, `allowFocalPoint`, có `crop.initial` của ảnh đang mở lại, thiếu kích thước, hoặc `crop.skipWhenMatching: false` (field: attribute `crop-always`).
- **`crop.output: 'new-asset'` (0.119.0) — site cắt thành ảnh mới**: mặc định `'metadata'` (như cũ: chỉ trả toạ độ). `'new-asset'`
  cần `adapter.createCropDerivative` (thiếu → cảnh báo một lần, dùng `'metadata'`; `mode: 'focal'` → cảnh báo một lần, `'metadata'`).
  Bấm "Chèn" của bước cắt:
  1. nút busy, cropper khoá, footer hiện `cropDerivativeBusy` ("Đang tạo ảnh đã cắt…");
  2. kit gọi `createCropDerivative({ sourceAssetId, crop: { normalized }, focalPoint, signal })`; `focalPoint` là `{ x, y }`
     hoặc null. **0.128.0**: khung phủ toàn ảnh mà không có điểm trọng tâm → **không gọi**, giữ ảnh nguồn như `'metadata'`
     (`usage.crop = null`, không `derivedFromAssetId`; `beforeApply` vẫn chạy) — ảnh đã đúng tỉ lệ khoá thì không sinh bản sao.
     Toàn ảnh **có** điểm trọng tâm vẫn gọi, gửi `{ x: 0, y: 0, width: 1, height: 1 }`;
  3. có `beforeApply` → chạy **sau** đó, trên lựa chọn đã thay bằng ảnh mới, cùng `signal`;
  4. thành công → asset mới (chuẩn hoá như asset của `list`) thay ảnh nguồn **tại cùng vị trí** (id trùng một mục khác → giữ
     một mục), `usage = { altText, crop: null, focalPoint: null, derivedFromAssetId: <id nguồn> }`.

  Reject / ném lỗi / trả không phải asset hợp lệ → bước cắt ở lại với khung + điểm trọng tâm, footer hiện `err.userMessage` (chuỗi; `err.message` thô không bao giờ hiện)
  hoặc `cropDerivativeError`; "Chèn" lần nữa gọi lại adapter (server nên idempotent). Escape / × → abort `signal`, kết quả về
  muộn bị bỏ. **Giao dịch**: chỉ khi cả cổng (ảnh mới rồi `beforeApply`) cho qua kit mới cache asset và thay lựa chọn —
  `beforeApply` từ chối thì lựa chọn vẫn là ảnh nguồn. `selection.minSize` vẫn kiểm theo pixel của khung cắt.
- `selection.mode = 'multiple'` + `crop` → cảnh báo console **một lần**, bỏ crop (như dcms2: chọn nhiều không crop).
- `aspectRatio` không phải số hữu hạn trong `[0.01, 100]` (gồm hai đầu) → bị từ chối + cảnh báo một lần, cắt **tự do**. Muốn nhập `"16:9"` thì tự đổi
  sang `16 / 9` (field làm việc này từ thuộc tính `crop-ratio`).
- `close()` bằng code hoặc host bị gỡ khi bước cắt đang mở → cả bước cắt lẫn picker đóng, `cancelled / programmatic`.
- **Không có nút "Cắt" trong panel chi tiết**: panel là metadata **của asset**; crop là dữ liệu **của chỗ dùng** (một ảnh
  có crop khác nhau ở OG, thẻ, bìa) — một lối vào duy nhất.
- `crop` đặt được qua `configureDefaults` như mọi key khác, nhưng [media field](../components/media-field.md) **luôn** tự đặt `crop`
  ở tham số `open()` (ưu tiên cao nhất): field không `croppable` mở picker với `crop: { enabled: false }`.
- Picker **không** cắt ảnh, không tự tạo file mới (với `output: 'new-asset'` thì **server** cắt qua adapter), không sửa host (ADR 0013 QĐ 3). App lưu toạ độ theo chỗ dùng; server cắt
  thật bằng tham số đã ký — xem [Cropper › Dùng toạ độ ở server](../components/cropper.md#8-dùng-toạ-độ-ở-server-cắt-thật-bằng-tham-số-đã-ký).

<a id="media-picker-kich-thuoc-toi-thieu-selection-minsize"></a>
## Kích thước tối thiểu — `selection.minSize` (0.117.0)

```js
const r = await TdMediaPicker.open({
  selection: { mode: 'single', kinds: ['image'], minSize: { width: 1200, height: 630 } }, // ảnh OG
  crop: { enabled: true, aspectRatio: 1200 / 630 },
});
```

- Chỉ áp cho ảnh (`kind === 'image'`); video và file không bị ảnh hưởng. Vắng / `null` = như trước (DOM cũ, không thêm gì).
- Điều kiện chọn được, theo kiểu bước cắt:
  - mọi kiểu (không cắt, `mode: 'focal'`, cắt tự do, khoá tỉ lệ): `asset.width` / `asset.height` phải ≥ từng trục đã cho;
  - khoá tỉ lệ (`crop.aspectRatio`, kiểu `box` / `pan`): thêm điều kiện khung lớn nhất đúng tỉ lệ trong ảnh phải ≥ **cả hai**
    trục (ảnh 1200 × 800 với 16:9 chỉ cho khung 1200 × 675);
  - thiếu một kích thước cần kiểm (kể cả cạnh còn lại khi khoá tỉ lệ) → không chọn được, lý do riêng `sizeUnknown`. Kit
    **không** đoán từ thumbnail.
- Thẻ không đủ điều kiện **vẫn hiện**, mở chi tiết được; chỉ khoá phần chọn: tick `aria-disabled`, click / Enter ở chế độ đơn
  mở chi tiết và đọc lý do thay vì chọn; Space, chọn dải (Shift), `autoSelectFirst` và `initialIds` bỏ qua thẻ. Lý do hiện
  trên thẻ (`.td-media-picker__size-reason`) và là `aria-describedby` của nút mở thẻ. Thẻ mang `[data-size-locked]`.
- Bước cắt (tự do / khoá tỉ lệ): nút "Chèn" của bước cắt bị khoá kèm lý do (`.td-crop-dialog__message`) khi vùng cắt (pixel
  gốc) nhỏ hơn mức tối thiểu. `<td-cropper>` chưa có ràng buộc kích thước nhỏ nhất, nên kit **kiểm vùng cắt mỗi lần đổi**
  (`crop-input` / `crop-change`) và khi bấm, chứ không chặn ngay lúc kéo / phóng.
- Mục **đang chọn** mà bản mới (từ `adapter.get()` khi mở chi tiết, lưu, tải lại, tải lên lại) không còn đủ điều kiện → bị
  bỏ chọn (`selection-change`), đọc lý do; đang ở bước cắt / đang chạy `beforeApply` thì bước đó đóng / bị abort. "Chèn" kiểm
  lại lần cuối trước bước cắt và trước khi kết thúc.
- Tải lên vẫn mở. Ảnh vừa tải lên mà nhỏ hơn mức tối thiểu vẫn nằm trong thư viện nhưng không chọn được trong picker này
  (đọc lý do).
- Nhãn: `sizeTooSmall` (hai trục), `sizeTooSmallWidth` / `sizeTooSmallHeight` (chỉ một trục), `sizeUnknown`.
- **Server phải kiểm lại** kích thước ảnh **và** vùng cắt cuối khi nhận form: `minSize` chỉ là ràng buộc giao diện, giá trị
  `width` / `height` đến từ adapter, và request có thể bị sửa.
- `minSize` không liên quan tới `upload.maxSize` (dung lượng file tải lên), hai option độc lập.

<a id="media-picker-cong-truoc-khi-chen-beforeapply"></a>
## Cổng trước khi chèn — `beforeApply` (0.117.0)

```js
TdMediaPicker.open({
  selection: { mode: 'single', kinds: ['image'] },
  beforeApply: async (selection, { signal }) => {
    const res = await fetch('/api/media/check', { method: 'POST', body: JSON.stringify(selection.map((s) => s.assetId)), signal });
    if (res.status === 409) throw { userMessage: 'Ảnh này đang bị khoá' };
    return res.ok;           // false → "Không thể chèn mục đã chọn"
  },
});
```

- Gọi **một lần** với đúng `selection` mà `PickerOutcome` sẽ trả (sau bước cắt / điểm trọng tâm). Vắng = luồng cũ, không đổi.
- Kết quả: `undefined`, `true` hay mọi giá trị khác `false` → kết thúc như thường (`confirm` + `selected`). `false` → ở lại,
  hiện `applyRejected`. Ném lỗi / reject có `userMessage` (chuỗi) → hiện chuỗi đó (cắt 200 ký tự). Lỗi khác → `console.error`
  + `applyFailed` (không bao giờ hiện chữ lỗi gốc). `AbortError` hoặc `signal` đã abort → im lặng.
- Trong lúc chờ: nút "Chèn" `loading`, dialog `aria-busy="true"`; thanh công cụ, lưới, panel chi tiết và thanh lựa chọn
  `inert` (không đổi lựa chọn, bộ lọc, tải lên, sửa chi tiết; thả file bị bỏ qua). ×, "Đóng", Escape, Back (đầu dialog) và
  `close()` vẫn dùng được và **abort** `signal`. Chỉ một lời gọi một lúc; kết quả về muộn (hook không nghe `signal`) bị bỏ.
- Có bước cắt: cổng chạy trên nút "Chèn" **của bước cắt**: nút busy, cropper khoá, hộp cắt `aria-busy`; `false` / lỗi → bước cắt
  ở lại, lỗi hiện ngay trong footer bước cắt, vùng cắt giữ nguyên để thử lại; "Quay lại" / × / Escape → abort, về picker.
- Không có bước cắt: lỗi hiện qua live region + toast của picker (như lỗi xoá / tải về).
- Chỉ sau khi thành công mới teardown, phát `confirm` và resolve `selected`; `confirm` vẫn chỉ là thông báo (không huỷ được).
- **Server vẫn phải kiểm lại** khi nhận form: `beforeApply` chạy ở trình duyệt, chỉ để báo sớm cho người dùng.
