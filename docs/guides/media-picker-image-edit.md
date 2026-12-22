[Tài liệu](../README.md) › [Hướng dẫn](README.md) › Media picker: sửa ảnh trước khi chèn

<a id="media-picker-image-edit"></a>
# Media picker: sửa ảnh trước khi chèn (0.161.0)

Cho người dùng cắt, xoay, lật, chỉnh sáng / tương phản / bão hoà **ngay trong picker**, rồi chèn **một bản sao mới**. Kit chỉ gửi *công thức* (`edits`); **server của site tạo pixel** và trả về asset mới.
Hợp đồng adapter chung: [Media picker](../components/media-picker.md), [Adapter (tra cứu)](../reference/media-picker-adapter.md). Vì sao thiết kế như vậy: [ADR 0060](../internal/decisions/0060-media-picker-image-edit.md).

> **⚠ Site phải tự xử lý**: `createDerivative` là endpoint đọc ảnh, giải mã và tạo file mới của **site**. Kiểm quyền, giới hạn kích thước / pixel, thời gian xử lý, rate limit, từ chối ảnh động / vector
> và dọn asset mồ côi là việc của server — xem [Việc server phải làm](#mpie-server-policy). Kit không bao giờ tạo pixel (không canvas, không `fetch` ảnh) — [ADR 0015](../internal/decisions/0015-td-cropper.md).

<a id="mpie-what"></a>
## Trình sửa ảnh làm gì

Nút **"Sửa ảnh"** hiện ở panel chi tiết khi chọn một ảnh. Nó mở hộp thoại lồng với ba nhóm công cụ:

- **Cắt**: tỉ lệ của chỗ dùng (`selection.aspectRatio`) đứng đầu nếu có, rồi Tự do, 1:1, 4:3, 3:2, 16:9.
- **Xoay / Lật**: xoay 90° trái / phải, lật ngang, lật dọc.
- **Điều chỉnh**: Độ sáng, Tương phản, Độ bão hoà (−100…+100); nút "Ảnh gốc" để so sánh.

Bấm **"Lưu thành ảnh mới"** → kit gọi `adapter.createDerivative` → asset mới vào đầu lưới và được chọn (ảnh gốc **không đổi**). Xem trước chỉ là CSS (`transform` + `filter`); ảnh server tạo ra mới là sự thật.

<a id="mpie-enable"></a>
## Bật tính năng

Cần **cả hai**: adapter có method `createDerivative` và `capabilities.editImage` không bị tắt.

```js
const adapter = {
  list, get, upload,                                   // như thường lệ
  async createDerivative({ sourceAssetId, edits, signal, context }) {
    const res = await fetch('/media/derive', {
      method: 'POST', signal, headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf },
      body: JSON.stringify({ sourceAssetId, edits }),
    });
    if (!res.ok) {
      // MediaAdapterError là Error có `code` (validation | unauthorized | forbidden | conflict | not-found | rate-limited | network | server) + `userMessage`
      throw Object.assign(new Error('derive failed'), { code: res.status === 403 ? 'forbidden' : 'server', userMessage: (await res.json()).message });
    }
    return toMediaAsset(await res.json());              // asset MỚI, kind 'image', width / height nguyên dương
  },
};
```

- `capabilities: { editImage: false }` (top-level, qua `open()` / `configureDefaults` / `pickerOptions`) tắt hẳn; `asset.capabilities.editImage === false` tắt cho từng ảnh (chỉ thu hẹp, không bật được). Capability chỉ là gợi ý trình bày: **server vẫn phải kiểm quyền mỗi lời gọi** ([ADR 0013](../internal/decisions/0013-media-picker-boundary.md) QĐ 2).
- Kit ẩn nút với `kind !== 'image'`, `image/svg+xml` và `image/gif` (khi biết mime).
- Không có method = không có nút, picker chạy y như cũ. `createCropDerivative` (bước cắt sau "Chèn", `crop.output: 'new-asset'`) là method **khác**, không đổi.

<a id="mpie-edits"></a>
## Công thức `edits` — `ImageEditsV1`

```ts
type ImageEditsV1 = {
  v: 1;
  rotate: 0 | 90 | 180 | 270;                         // tuyệt đối, theo chiều kim đồng hồ
  flip: { horizontal: boolean; vertical: boolean };   // lật SAU khi xoay
  crop: { normalized: { x: number; y: number; width: number; height: number } } | null; // null = cả ảnh
  adjustments: { brightness: number; contrast: number; saturation: number };            // hệ số, trung tính 1, đoạn [0, 2]
};
```

Kit luôn gửi đủ mọi trường, đã chuẩn hoá / kẹp; **server vẫn phải validate nghiêm** (không tin kit): `v === 1`, `rotate` đúng bốn giá trị, hai boolean thật, mọi số hữu hạn, `x ≥ 0`, `y ≥ 0`, `width > 0`, `height > 0`,
`x + width ≤ 1`, `y + height ≤ 1` (cho sai số ~1e-6), mỗi hệ số trong [0, 2]; khoá lạ hoặc thiếu → từ chối. Ví dụ hợp lệ / không hợp lệ: [`test/fixtures/image-edits-v1.json`](../../test/fixtures/image-edits-v1.json).

<a id="mpie-order"></a>
### Thứ tự thao tác và hệ toạ độ

Thứ tự **chuẩn** (server làm đúng thứ tự này):

1. **Chuẩn hoá EXIF** (xoay theo tag Orientation rồi bỏ tag) — mọi toạ độ tính trên ảnh *đang hiển thị*.
2. `rotate` (clockwise, tuyệt đối từ ảnh đã chuẩn hoá). 90 / 270 hoán đổi rộng ↔ cao.
3. `flip` (`vertical` = lật trên-dưới, `horizontal` = lật trái-phải), trong ảnh đã xoay.
4. `crop`: `normalized` là phần của **ảnh sau bước 2 + 3** (`x` / `width` nhân với rộng, `y` / `height` nhân với cao của ảnh đó). Gốc ở góc trên-trái.
5. `adjustments`: độ sáng → tương phản → bão hoà (công thức bên dưới) trên pixel đã cắt.
6. Encode (thường cùng định dạng nguồn; JPEG không có alpha: nếu nguồn có alpha thì encode PNG / WebP hoặc flatten có chủ đích).

Đổi toạ độ crop sang pixel: `left = round(x·W')`, `top = round(y·H')`, `width = clamp(round(width·W'), 1, W' − left)`, `height` tương tự (W', H' = cỡ ảnh sau xoay + lật). Chỉ là khuyến nghị — nhưng nếu chỗ dùng đòi tỉ lệ cứng
(favicon 1:1), server **tự kiểm lại tỉ lệ ảnh ra**: làm tròn có thể lệch 1 px.

<a id="mpie-result"></a>
## Kết quả server phải trả

`createDerivative` trả một `MediaAsset` (cùng hình dạng như `list` / `get`), và kit **từ chối kết quả** (coi như lỗi: hiện nhãn `editError`, một cảnh báo console, không đổi gì trong picker) nếu:

- `kind` không phải `'image'`, hoặc `width` / `height` không phải số nguyên dương;
- `id` **trùng** `sourceAssetId` (kết quả luôn là asset mới; ảnh gốc không bị ghi đè).

Nên có `derivedFromAssetId` trong dữ liệu asset (không bắt buộc); kit tự đặt `usage.derivedFromAssetId = sourceAssetId` trên `SelectedMedia` của asset do trình sửa tạo, để field và server biết nguồn gốc. Asset trả về có `id` đã có trong lưới → kit cập nhật tại chỗ, không nhân đôi thẻ.

<a id="mpie-errors"></a>
## Lỗi

Ném `MediaAdapterError` (một `Error` có `code`, `userMessage`, `fieldErrors?`, `retryable?` — [kiểu](../reference/media-picker-adapter.md)); kit **chỉ hiện `userMessage`** (text thuần), trình sửa ở lại để thử lại hoặc sửa. Lỗi hay gặp nên có thông điệp riêng: không đủ quyền, ảnh quá lớn, định dạng không hỗ trợ (ảnh động, vector),
hết giờ xử lý. Đóng hộp thoại / đóng picker khi đang lưu sẽ huỷ qua `signal` — server nên dừng việc nếu request bị ngắt.

<a id="mpie-ratio"></a>
## Tỉ lệ bắt buộc: `selection.aspectRatio` và `required-ratio` (favicon)

`selection.aspectRatio` (số `w / h` trong [0.01, 100], sai → `TypeError` lúc `open()`; **không** lấy từ defaults) là *gợi ý có kiểm*, khác với `crop.aspectRatio` (bước cắt sau "Chèn"):

- ảnh biết kích thước mà lệch tỉ lệ quá 1 % → cảnh báo không chặn "Ảnh chưa đúng tỉ lệ 1:1" + nút **"Cắt thành 1:1"** (khi có `editImage`) mở thẳng trình sửa với preset đó;
- ảnh không biết kích thước → "Chưa kiểm được tỉ lệ".

```html
<!-- ô favicon: server đòi 1:1 -->
<td-media-field name="favicon" required-ratio="1" ...></td-media-field>
```

`required-ratio` (property `requiredRatio`) là thuộc tính **riêng**; `aspect-ratio` của field (khung xem trước) không bị đổi nghĩa. Giá trị sai / ngoài [0.01, 100] bị bỏ qua + một `console.warn`, không ném. Cảnh báo không thay được kiểm tra của server:
**server vẫn từ chối favicon không vuông**.

<a id="mpie-formulas"></a>
## Công thức điều chỉnh (Filter Effects Level 1)

Xem trước của kit dùng `filter: brightness() contrast() saturate()`; để server khớp, dùng **đúng công thức** của [Filter Effects Module Level 1](https://www.w3.org/TR/filter-effects-1/) trong sRGB, kênh 0…1 (chia 255):

| Bước | Công thức mỗi kênh `C` (0…1) |
|---|---|
| Độ sáng `b` | `C' = b · C` |
| Tương phản `c` | `C' = c · C + (0.5 − 0.5 · c)` |
| Bão hoà `s` | `[R' G' B'] = M(s) · [R G B]` |

```
M(s) = | 0.213 + 0.787s   0.715 − 0.715s   0.072 − 0.072s |
       | 0.213 − 0.213s   0.715 + 0.285s   0.072 − 0.072s |
       | 0.213 − 0.213s   0.715 − 0.715s   0.072 + 0.928s |
```

**Quy tắc kẹp và làm tròn (bắt buộc để khớp fixture):** thứ tự độ sáng → tương phản → bão hoà; **kẹp mỗi bước về [0, 1]** (kết quả bước này là đầu vào đã kẹp của bước sau — nên không gộp được hai bước tuyến tính thành một phép nhân);
**làm tròn một lần ở cuối** `round(C · 255)` (nửa làm tròn lên). Alpha không đổi. Server làm việc với 8-bit nên chấp nhận lệch **± 1 mỗi kênh** so với fixture.

<a id="mpie-fixtures"></a>
### Fixture và test

[`test/fixtures/image-edits-v1.json`](../../test/fixtures/image-edits-v1.json) có các công thức `edits` → pixel đầu vào / đầu ra mong đợi (cùng công thức ở trên; trường hợp cố ý kiểm kẹp giữa các bước), ví dụ hợp lệ chỉ để kiểm schema và các `edits` **không** hợp lệ phải bị từ chối.
Test node `src/utils/image-edits-v1-fixtures.test.js` tính lại mọi giá trị bằng cài đặt tham chiếu nhỏ trong file test. Server nên nạp file JSON này trong test của mình: cho từng `cases[].pixels[]`, tạo ảnh 1×1, chạy phần điều chỉnh, so với `expected` (± 1 mỗi kênh).

<a id="mpie-sharp"></a>
## Công thức server — Node (sharp / libvips)

Kiểm trên sharp 0.35 / libvips 8.18: hình học khớp từng pixel; điều chỉnh khớp fixture trong ± 1.

```js
import sharp from 'sharp';

const MAX_BYTES = 25 * 1024 * 1024;                 // file nguồn tối đa (kiểm TRƯỚC khi giải mã)
const LIMIT = { limitInputPixels: 50_000_000 };      // pixel đầu vào tối đa (ảnh ra không lớn hơn: chỉ xoay / lật / cắt)
const FORMATS = new Set(['jpeg', 'png', 'webp']);    // định dạng ra do SERVER chọn, không lấy từ request
sharp.concurrency(1);                                // + hàng đợi có giới hạn và timeout ở tầng ứng dụng
const sat = (s) => [
  [0.213 + 0.787 * s, 0.715 - 0.715 * s, 0.072 - 0.072 * s],
  [0.213 - 0.213 * s, 0.715 + 0.285 * s, 0.072 - 0.072 * s],
  [0.213 - 0.213 * s, 0.715 - 0.715 * s, 0.072 + 0.928 * s],
];
// Chốt một bước về 8-bit: kẹp [0, 255] giữa các bước (như Filter Effects) và tách thứ tự thao tác của sharp.
const settle = async (img) => {
  const { data, info } = await img.raw().toBuffer({ resolveWithObject: true });
  return sharp(data, { raw: { width: info.width, height: info.height, channels: info.channels } });
};

export async function render(input, e, { format }) {
  if (!FORMATS.has(format)) throw new Error('unsupported output format');
  if (input.length > MAX_BYTES) throw new Error('too large');
  const meta = await sharp(input, LIMIT).metadata();
  if (!['jpeg', 'png', 'webp'].includes(meta.format) || (meta.pages ?? 1) > 1) throw new Error('unsupported');

  // 1. EXIF (rotate() không tham số = auto-orient), luôn RGBA để alpha đi qua nguyên vẹn
  let img = await settle(sharp(input, LIMIT).rotate().ensureAlpha());
  // 2. xoay, 3. lật — mỗi cái một bước: sharp KHÔNG chạy theo thứ tự gọi
  img = await settle(img.rotate(e.rotate));
  if (e.flip.vertical) img = await settle(img.flip());       // lật trên-dưới
  if (e.flip.horizontal) img = await settle(img.flop());     // lật trái-phải
  // 4. cắt
  if (e.crop) {
    const { width: W, height: H } = await img.metadata();
    const n = e.crop.normalized;
    const left = Math.min(W - 1, Math.round(n.x * W)), top = Math.min(H - 1, Math.round(n.y * H));
    img = await settle(img.extract({
      left, top,
      width: Math.max(1, Math.min(W - left, Math.round(n.width * W))),
      height: Math.max(1, Math.min(H - top, Math.round(n.height * H))),
    }));
  }
  // 5. điều chỉnh: mỗi bước một lần settle để có kẹp giữa các bước
  const { brightness: b, contrast: c, saturation: s } = e.adjustments;
  img = await settle(img.linear([b, b, b, 1], [0, 0, 0, 0]));
  const off = 255 * (0.5 - 0.5 * c);
  img = await settle(img.linear([c, c, c, 1], [off, off, off, 0]));
  img = img.recomb(sat(s));                                   // alpha giữ nguyên
  // 6. encode; JPEG không có alpha nên flatten có chủ đích (nền trắng), bỏ metadata (sharp mặc định không giữ)
  if (format === 'jpeg') img = img.flatten({ background: '#ffffff' });
  return img.toFormat(format).toBuffer();
}
```

**Vì sao không dùng `.modulate()`**: `modulate({ brightness, saturation })` của sharp làm việc trong không gian LCH (nhân độ sáng L và độ chroma C), không phải phép nhân sRGB và ma trận trọng số 0.213 / 0.715 / 0.072 của `brightness()` / `saturate()`;
kết quả khác xem trước thấy rõ. Dùng `.linear()` cho độ sáng / tương phản và `.recomb()` với ma trận `M(s)` cho bão hoà. **Vì sao tách bước (`settle`)**: nối `.linear().linear().recomb()` trong một pipeline giữ số thực giữa các bước nên mất phép kẹp từng bước —
trên fixture lệch tới 200 mức ở vùng sáng / tối. Thứ tự `rotate` / `flip` / `extract` của sharp phụ thuộc thứ tự gọi, nên cũng tách bước.

<a id="mpie-imagick"></a>
## Công thức server — PHP (Imagick)

Kiểm trên Imagick 3.8 / ImageMagick 7.1 (Q16-HDRI): hình học khớp từng pixel; điều chỉnh khớp fixture từng giá trị, kể cả ảnh có alpha (alpha không đổi).

```php
function td_sat_matrix(float $s): array {
    return [
        [0.213 + 0.787 * $s, 0.715 - 0.715 * $s, 0.072 - 0.072 * $s],
        [0.213 - 0.213 * $s, 0.715 + 0.285 * $s, 0.072 - 0.072 * $s],
        [0.213 - 0.213 * $s, 0.715 - 0.715 * $s, 0.072 + 0.928 * $s],
    ];
}

/** @param string $format 'JPEG' | 'PNG' | 'WEBP' */
function td_render_derivative(string $blob, array $e, string $format): string {
    if (!in_array($format, ['JPEG', 'PNG', 'WEBP'], true)) {         // định dạng ra do SERVER chọn, không lấy từ request
        throw new RuntimeException('unsupported output format');
    }
    if (strlen($blob) > 25 * 1024 * 1024) {                          // file nguồn tối đa, kiểm TRƯỚC khi giải mã
        throw new RuntimeException('too large');
    }
    $im = new Imagick();
    $im->setResourceLimit(Imagick::RESOURCETYPE_AREA, 50_000_000);   // pixel đầu vào tối đa
    $im->setResourceLimit(Imagick::RESOURCETYPE_MEMORY, 256 * 1024 * 1024);
    $im->setResourceLimit(Imagick::RESOURCETYPE_DISK, 1024 * 1024 * 1024);
    $im->setResourceLimit(Imagick::RESOURCETYPE_TIME, 20);           // giây
    $im->setResourceLimit(Imagick::RESOURCETYPE_THREAD, 1);
    $im->readImageBlob($blob);
    if ($im->getNumberImages() > 1 || !in_array($im->getImageFormat(), ['JPEG', 'PNG', 'WEBP'], true)) {
        throw new RuntimeException('unsupported');                   // ảnh động / định dạng lạ
    }
    $im->autoOrient();                                               // 1. EXIF
    $im->setImageColorspace(Imagick::COLORSPACE_SRGB);
    if ($e['rotate'] !== 0) {                                        // 2. xoay (dương = clockwise)
        $im->rotateImage(new ImagickPixel('none'), $e['rotate']);
    }
    if ($e['flip']['vertical'])   { $im->flipImage(); }              // 3. lật trên-dưới
    if ($e['flip']['horizontal']) { $im->flopImage(); }              //    lật trái-phải
    if ($e['crop'] !== null) {                                       // 4. cắt
        $n = $e['crop']['normalized'];
        $W = $im->getImageWidth(); $H = $im->getImageHeight();
        $left = min($W - 1, (int) round($n['x'] * $W)); $top = min($H - 1, (int) round($n['y'] * $H));
        $im->cropImage(max(1, min($W - $left, (int) round($n['width'] * $W))),
                       max(1, min($H - $top, (int) round($n['height'] * $H))), $left, $top);
        $im->setImagePage(0, 0, 0, 0);                               // bỏ canvas ảo của crop
    }
    $a = $e['adjustments'];                                          // 5. điều chỉnh, kẹp từng bước, CHỈ kênh RGB (alpha giữ nguyên)
    $prevMask = $im->setImageChannelMask(Imagick::CHANNEL_RED | Imagick::CHANNEL_GREEN | Imagick::CHANNEL_BLUE);
    $im->functionImage(Imagick::FUNCTION_POLYNOMIAL, [(float) $a['brightness'], 0.0]);
    $im->clampImage();
    $im->functionImage(Imagick::FUNCTION_POLYNOMIAL, [(float) $a['contrast'], 0.5 - 0.5 * $a['contrast']]);
    $im->clampImage();
    $m = td_sat_matrix((float) $a['saturation']);
    $k = [];                                                         // ma trận 5×5, truyền DẠNG PHẲNG 25 số
    for ($r = 0; $r < 5; $r++) for ($c = 0; $c < 5; $c++) $k[] = ($r < 3 && $c < 3) ? $m[$r][$c] : ($r === $c ? 1.0 : 0.0);
    $im->colorMatrixImage($k);
    $im->clampImage();
    $im->setImageChannelMask($prevMask);
    if ($format === 'JPEG') {                                        // 6. encode; JPEG không có alpha: flatten có chủ đích
        $im->setImageBackgroundColor('white');
        $im = $im->mergeImageLayers(Imagick::LAYERMETHOD_FLATTEN);
    }
    $im->setImageFormat($format);
    $im->stripImage();                                               // bỏ metadata (EXIF / GPS)
    return $im->getImageBlob();
}
```

`functionImage(FUNCTION_POLYNOMIAL, [a, b])` tính `a·x + b` trên giá trị chuẩn hoá 0…1. **Phải khoá mask kênh về RGB** (`setImageChannelMask`) trong phần điều chỉnh: mặc định các hàm này tác động cả alpha, ảnh PNG / WebP trong suốt sẽ đổi độ trong suốt. **`clampImage()` sau mỗi bước là bắt buộc** với bản HDRI (không kẹp, độ sáng 1.5 cho giá trị > 1 đi tiếp vào bước sau và kết quả lệch tới vài chục mức).
Imagick 3.8.1 nhận ma trận màu dạng phẳng (25 hoặc 36 số), không nhận mảng lồng. `autoOrient()` cần Imagick ≥ 3.8; bản cũ dùng `getImageOrientation()` + xoay / lật tay rồi `setImageOrientation(Imagick::ORIENTATION_TOPLEFT)`.

<a id="mpie-gd"></a>
### GD **không** tương đương

`imagefilter()` của GD **không** dùng được thay thế: `IMG_FILTER_BRIGHTNESS` *cộng* một offset (−255…255) thay vì nhân; `IMG_FILTER_CONTRAST` dùng thang −100…100 với công thức riêng, không phải `c·C + 0.5 − 0.5c`;
GD không có phép bão hoà theo ma trận trên. Bản dựng bằng GD sẽ cho ảnh khác bản xem trước. Không có sharp / Imagick thì **ẩn tính năng** (không khai báo `createDerivative`, hoặc `capabilities.editImage: false`) thay vì xấp xỉ.

<a id="mpie-server-policy"></a>
## Việc server phải làm (chính sách của site)

- **Quyền**: người gọi được xem *và* sửa / tạo asset từ `sourceAssetId`; trả cùng một lỗi cho "không có" và "không được phép" để không lộ asset riêng tư. CSRF / 2FA như các endpoint ghi khác.
- **Chỉ nhận ảnh raster tĩnh**: từ chối SVG, GIF / WebP / APNG nhiều khung, định dạng lạ. Kiểm bằng magic byte / metadata của thư viện ảnh, không tin phần mở rộng hay mime từ client.
- **Giới hạn**: số pixel đầu vào và đầu ra, bộ nhớ, thời gian, kích thước file, số lần gọi / người / phút, số job chạy đồng thời (hàng đợi có giới hạn). Hai công thức ở trên chỉ minh hoạ phần giới hạn trong thư viện ảnh (byte, pixel, bộ nhớ / đĩa / thời gian của Imagick, `sharp.concurrency`); rate limit, timeout của request và hàng đợi là việc của endpoint. Định dạng ra luôn do server chọn từ danh sách cho phép — cùng checklist với [Biến thể ảnh đã cắt](media-renditions.md) và [Giới hạn khi upload ảnh](image-upload-limits.md).
- **Validate `edits`** nghiêm ở trên; không bao giờ nối giá trị của `edits` vào lệnh shell hay đường dẫn.
- **Chuẩn hoá EXIF trước, bỏ metadata sau** (GPS, bản xem trước nhúng): file ra không mang metadata của nguồn trừ khi site chủ ý giữ.
- **Asset mới = bản ghi mới**: id mới, cùng chủ sở hữu / album theo chính sách site, ghi `derivedFromAssetId`. Dedup SHA-256 nếu site có: kết quả trùng file đã có có thể trả asset cũ — kit vẫn chấp nhận (id khác `sourceAssetId`).
- **Asset mồ côi**: người dùng bấm "Lưu" rồi không "Chèn" thì bản sao vẫn nằm trong thư viện. Kit **không xoá** (không biết server lưu gì). Dọn theo chính sách site: lịch dọn ảnh `derivedFromAssetId` chưa được dùng sau N ngày, hạn mức mỗi người, hoặc để người dùng tự xoá ở picker (`adapter.delete`).
- **Thử lại**: mỗi lần "Lưu" là một lời gọi mới; request bị ngắt giữa chừng có thể đã tạo asset. Cân nhắc khoá chống tạo trùng (cùng người + nguồn + `edits` trong vài giây).
