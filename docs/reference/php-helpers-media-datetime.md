[Tài liệu](../README.md) › [Tra cứu](README.md) › [Helper PHP](php-helpers.md) › media, ngày giờ, ma trận

<a id="php-helpers-media-datetime"></a>
# Helper PHP: media, ngày giờ, ma trận

Tham số, markup và hợp đồng SSR của `td_media_field`, `td_media_gallery`, `td_datetime_range`, `td_datetime_picker` / `td_date`, `td_check_matrix`. Mục lục các trang helper và bảng hàm: [Helper PHP](php-helpers.md). Cách cài và cấu hình: [Adapter PHP](../guides/php-adapter.md).

<a id="php-helpers-media-datetime-td-media-field"></a>
## td_media_field (0.32.0)

```php
<?= td_media_field('hero', $post->hero_media_id, [
    'label'        => 'Ảnh đại diện',
    'aspect_ratio' => '3/2',
    'required'     => true,
    'preview_src'  => $hero?->thumb_url,     // URL hiển thị, KHÔNG phải giá trị form
    'preview_alt'  => $hero?->original_name,
    'error_text'   => $errors['hero'] ?? '',
]) ?>

<?= td_media_field('og', $seo->og_media_id, [
    'label' => 'Ảnh chia sẻ (OG)', 'aspect_ratio' => '1.91', 'usage' => true,
    'alt'   => $seo->og_alt, 'crop' => $seo->og_crop,   // ['x' => 0.1, 'y' => 0, 'width' => 0.8, 'height' => 1] | null
    'preview_src' => $og?->thumb_url, 'preview_alt' => $og?->original_name,
]) ?>
```

`td_media_field($name, string|int|null $assetId = null, $o)` in ô chọn ảnh của [Media field](../components/media-field.md)
(hợp đồng `media-field@2` từ 0.79.0). **Luôn element mode** — không có control native nào chọn được ảnh từ thư viện, nên không có
option `element` và `ssr_elements` không ảnh hưởng. Helper **không** in endpoint, quyền, envelope hay `MediaAsset`
serialize: adapter là JS của site ([Media picker](../components/media-picker.md#cấu-hình-mặc-định--configuredefaults)).

- **Không có JS:** host + khung + ảnh xem trước có dáng ngay; ô mở + nút X / cắt `visibility: hidden` (giữ chỗ, không có
  nút chết). Form vẫn gửi **đúng** hình dạng của component nhờ hidden input:
  - reference: `<input type="hidden" class="td-media-field__value" name="hero" value="{assetId}">` (rỗng → `hero=`);
  - usage: hidden `name="og[id]"`, ô alt thật `name="og[alt]"`, hidden `.td-media-field__crop` `name="og[crop]"`
    (`null` hoặc JSON v1); 0.35 + `focal_point`: hidden `.td-media-field__focal` `name="og[focal]"` (`null` hoặc JSON v1).
- **Có JS:** nạp `@dazzxq/td-components/media-field` → nhận markup **tại chỗ** (cùng node nút / ảnh, không xô lệch),
  đặt giá trị vào ElementInternals **trước**, rồi gỡ hidden input + bỏ `name` của ô alt → FormData giống từng byte, đúng
  một bộ mục. Markup bị sửa / thuộc tính lạ → render an toàn, giữ value / alt đang gõ / focus.
- `required` khi chưa có JS **không** được trình duyệt kiểm (hidden input không validate) → server luôn validate.

| Option | Ý nghĩa |
|---|---|
| `$name` | tên field (rỗng → không in `name`, không gửi). `usage` + tên kết thúc `[]` → không in `name` nào (không hidden input, ô alt không `name`) + một `E_USER_WARNING` — giống JS |
| `$assetId` | `assetId` hiện tại (`string` / `int`; `null` / `''` = rỗng → hidden `value=""`) |
| `label`, `helper_text`, `error_text`, `prompt` | nhãn (có `*` khi `required`), ghi chú (`span.td-media-field__help`), lỗi (`span.td-field-error` + `aria-invalid` trên nút mở), chữ khung rỗng (mặc định theo loại đầu của `accept_kind`; 0.79.1: chữ mặc định ẩn, chỉ hiện khi truyền `prompt`) — đều là text |
| `required` | thuộc tính trên host (chỉ có tác dụng khi có JS — không-JS: server validate) |
| `disabled` | host + nút mở / X / cắt + ô alt **và các hidden input** đều `disabled` → không gửi gì (như control native) |
| `aspect_ratio` | `'3/2'` \| `'3:2'` \| `'1.91'` — cùng luật với JS (`W/H`, `W:H` hoặc một số; mỗi phần > 0, ≤ 10000, ≤ 4 chữ số thập phân, không dấu / `e`). Sai → bỏ + một `E_USER_WARNING` |
| `preview_fit` | `'cover'` (mặc định, không in) \| `'contain'` (chỉ có tác dụng với `preview_shape => 'ratio'`) |
| `preview_shape` | 0.77.0: `'ratio'` → in `preview-shape="ratio"` = khung theo `aspect_ratio` / tỉ lệ ảnh như trước 0.77.0 (bỏ khoảng trắng đầu / cuối, không phân biệt hoa thường). Vắng hoặc giá trị khác → không in = ô xem trước **vuông 1:1**, ảnh contain (mặc định mới) |
| `preview_src` | URL ảnh xem trước (chỉ hiển thị). **Với `croppable` (0.35.0) phải là ảnh nguyên, không cắt sẵn** (bất kỳ cỡ) — trang không có adapter JS dùng chính ảnh này cho hộp cắt. Qua `Td::safeUrl()` (bỏ tab / xuống dòng, cắt khoảng trắng; **`http:` chỉ khi site bật `Td::allowHttpLinks(true)`**), rồi chỉ giữ `https:` / `http:` hoặc URL **không scheme** (tương đối, `/…`, `//cdn…`); `mailto:` / `tel:` / `data:` / `javascript:`… và chuỗi > 8192 ký tự → không in `<img>` (khung hiện icon + `preview_alt`, hoặc "Đã chọn (không có ảnh xem trước)") |
| `preview_alt` | tên đọc của asset đang chọn ("Đã chọn: {preview_alt}"; vắng mà có ảnh → "Đã chọn: {assetId}"); tên file khi `kind = 'file'` |
| `kind` | `'image'` (mặc định) \| `'video'` (poster + nhãn "Video") \| `'file'` (icon + tên, không `<img>`) |
| `accept_kind` | chuỗi `'image, video'` (cách bằng dấu phẩy / khoảng trắng) hoặc mảng; giá trị lạ bị bỏ, rỗng → `image`. In ra host dạng `accept-kind="image video"` |
| `usage` | `true` → ô alt + hidden `name[id]` / `name[crop]` + `name[alt]` trên ô alt |
| `alt` | alt mặc định (usage), cắt 500 ký tự |
| `crop` | mảng `['x' => …, 'y' => …, 'width' => …, 'height' => …]` (số, chuẩn hoá 0..1) **hoặc** chuỗi JSON v1 (`{"v":1,…}` — nên in lại được nguyên `$_POST['og']['crop']` sau lỗi validate). `null` / `''` / `'null'` → `null` im lặng; sai (thiếu / thừa key, ngoài 0..1, `x + width > 1`…) → `null` + một `E_USER_WARNING` |
| `croppable` (0.35.0) | `true` → in nút icon "Cắt ảnh" `.td-media-field__crop-btn` (nút icon trong `__tools`, đứng trước X, ẩn tới khi JS chạy) + `span.td-media-field__status` (`role="status"`, báo lỗi nguồn ảnh). Bốn option 0.35 cần `usage`: thiếu → bỏ cả bốn + một `E_USER_WARNING` (fail closed) |
| `crop_ratio` (0.35.0) | `'1.91'` \| `'16/9'` \| `'16:9'` \| `'free'` → thuộc tính `crop-ratio`. Vắng → JS theo `aspect_ratio`, rồi tự do. Sai hoặc tỉ lệ ngoài **[0.01, 100]** → bỏ + một `E_USER_WARNING` (bảng `CROP_RATIO_CASES` JS = PHP) |
| `crop_mode`, `crop_shape` (0.75.0) | chuỗi `pan` / `focal` (0.113.0) / `circle` (cắt khoảng trắng kiểu JS, không phân biệt hoa thường) → in hằng `crop-mode="pan"` / `crop-mode="focal"` / `crop-shape="circle"`. `focal`: ô `og[crop]` luôn `null`, ô `og[focal]` tự in (không cần `focal_point`), nút "Điểm trọng tâm"; attribute `crop` giữ nguyên. Mọi giá trị khác (`box`, `rect`, lạ, không phải chuỗi) → không in gì, im lặng (bảng `CROP_MODE_CASES` / `CROP_SHAPE_CASES` JS = PHP). Cần `usage` (thiếu → bỏ + cùng `E_USER_WARNING`) |
| `hide_label`, `hide_hints` (0.79.0) | `true` → in attribute `hide-label` (nhãn ẩn khỏi mắt, vẫn là tên trợ năng) / `hide-hints` (ẩn `prompt` + chữ tỉ lệ). Thuần CSS, cây DOM không đổi. Xem [Media field › mục 10](../components/media-field.md#10-ẩn-nhãn-và-gợi-ý--hide-label-hide-hints-0790) |
| `hide_alt` (0.79.2) | `true` → in attribute `hide-alt`: ô alt của `usage` ẩn (`display: none`) nhưng input `name[alt]` vẫn được in và vẫn gửi; truyền `alt` đã lưu để lưu lại không mất. Xem [Media field › mục 10](../components/media-field.md#10-ẩn-nhãn-và-gợi-ý--hide-label-hide-hints-0790) |
| `required_ratio` (0.161.0) | `W/H` / `W:H` / số (tỉ lệ 0.01–100) → in attribute `required-ratio`: tỉ lệ server cần, picker hiện cảnh báo + "Cắt thành {ratio}" cho ảnh lệch (không chặn chọn). Sai / ngoài khoảng → bỏ + một `E_USER_WARNING`. Độc lập với `aspect_ratio`. Xem [Media field › Attribute](../components/media-field.md#attribute) |
| `focal_point` (0.35.0) | `true` (+ `usage`) → in hidden `input.td-media-field__focal` `name="og[focal]"` (mục thứ tư, sau `og[crop]`) |
| `focal` (0.35.0) | mảng `['x' => …, 'y' => …]` (0..1) **hoặc** chuỗi JSON v1 `{"v":1,"x","y"}` (in lại được nguyên `$_POST['og']['focal']`). `null` / `''` / `'null'` → `null` im lặng; sai → `null` + một `E_USER_WARNING` |
| `id` | id của **host**; id con suy ra: `{id}-label`, `{id}-state`, `{id}-alt`, `{id}-help`, `{id}-error`. Không có → id duy nhất trong request (`td-{name}-{n}`) |
| `class` | class thêm trên host (sau `td-media-field`) |
| `attrs` | attribute thêm trên host (allowlist chung + `data-*`). Tên component tự đọc (`id` `class` `name` `label` `aspect-ratio` `preview-fit` `accept-kind` `usage` `required` `disabled` `value` `preview-src` `preview-alt` `kind` `alt` `crop` `prompt` `helper-text` `error-text`; 0.35: `croppable` `crop-ratio` `focal-point` `focal`; 0.75: `crop-mode` `crop-shape`; 0.79: `hide-label` `hide-hints`; 0.79.2: `hide-alt`) và mọi `data-td-*` bị bỏ |

Nhãn in sẵn là **tiếng Việt mặc định** (`Td::MEDIA_FIELD_LABELS`, giống `TdMediaField.labels`). Site đổi
`TdMediaField.labels` trong JS → chữ in sẵn không khớp `render()` → lúc nâng cấp field **render lại an toàn** (không nhận
tại chỗ; giá trị, alt đang gõ, focus vẫn giữ — chỉ mất lợi ích "không nháy").

**`http:` ở PHP và JS khác điều kiện:** PHP nhận `http:` khi site bật `Td::allowHttpLinks(true)`; JS (`safeMediaUrl`)
nhận `http:` chỉ khi **trang** là `http:`. Trang `https:` có ảnh xem trước `http:` → PHP in `<img>` nhưng JS từ chối URL đó
→ render lại không có ảnh. Dùng URL `https:` hoặc tương đối.

```html
<!-- td_media_field('og', 'm2', ['label' => 'Ảnh OG', 'aspect_ratio' => '1.91', 'usage' => true, 'alt' => 'Mô tả có sẵn',
     'crop' => ['x' => 0.1, 'y' => 0, 'width' => 0.5, 'height' => 1], 'preview_src' => '/test/fixtures/2.svg',
     'preview_alt' => 'og.jpg'])  — nguyên văn từ fixture test/ssr/fixtures/media-field.html (case usage-full),
     chỉ thêm xuống dòng giữa các phần -->
<td-media-field data-td-ssr="media-field@2" id="td-og-4" class="td-media-field" name="og" label="Ảnh OG" aspect-ratio="1.91" usage value="m2" preview-src="/test/fixtures/2.svg" preview-alt="og.jpg" alt="Mô tả có sẵn" crop="{&quot;v&quot;:1,&quot;x&quot;:0.1,&quot;y&quot;:0,&quot;width&quot;:0.5,&quot;height&quot;:1}">
<span class="td-media-field__label" id="td-og-4-label">Ảnh OG</span>
<div class="td-media-field__frame" data-state="filled" data-kind="image"><svg class="td-media-field__sizer" viewBox="0 0 1.91 1" aria-hidden="true" focusable="false"></svg><button type="button" class="td-media-field__open" aria-haspopup="dialog" aria-labelledby="td-og-4-label td-og-4-state"><img class="td-media-field__img" src="/test/fixtures/2.svg" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer"><span class="td-sr-only" id="td-og-4-state">Đã chọn: og.jpg</span></button><div class="td-media-field__tools"><button type="button" class="td-media-field__tool td-media-field__remove" aria-labelledby="td-og-4-remove-t td-og-4-label" title="Gỡ"><span class="td-media-field__icon" data-td-icon="close" aria-hidden="true"><svg class="td-icon td-icon--m" data-icon="close" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg></span><span class="td-sr-only" id="td-og-4-remove-t">Gỡ</span></button></div></div>
<span class="td-media-field__ratio">1.91:1</span>
<input type="hidden" class="td-media-field__value" name="og[id]" value="m2">
<div class="td-field td-media-field__usage"><label class="td-field__label" for="td-og-4-alt">Mô tả ảnh (alt)</label><input type="text" class="td-field__control td-media-field__alt" id="td-og-4-alt" maxlength="500" name="og[alt]" value="Mô tả có sẵn"></div>
<input type="hidden" class="td-media-field__crop" name="og[crop]" value="{&quot;v&quot;:1,&quot;x&quot;:0.1,&quot;y&quot;:0,&quot;width&quot;:0.5,&quot;height&quot;:1}">
</td-media-field>
```

Nguồn chuẩn của markup là fixture `test/ssr/fixtures/media-field.html` (sinh từ PHP bằng
`test/ssr/build-media-field-fixture.mjs`, test so với `render()` của JS — đủ các case: rỗng, có ảnh, usage, contain,
video, file, disabled, lỗi, URL độc, `name[]`, `attrs`, XSS).
Đọc giá trị ở server (Laravel / PHP thuần, `crop = 'null'`): [Media field › Hai dạng gửi form](../components/media-field.md#1-hai-dạng-gửi-form-api-công-khai-chốt-từ-032).
Cảnh báo (`E_USER_WARNING`) chỉ ghi tên option và kiểu, không in giá trị thô.

<a id="php-helpers-media-datetime-td-media-gallery"></a>
## td_media_gallery (0.43.0)

```php
<?= td_media_gallery('gallery', array_map(fn ($u) => [
        'id'   => $u->asset_id,                    // string | int (int → chuỗi thập phân, 0 → "0")
        'src'  => $u->thumb_url,                   // chỉ để hiển thị; td__media_url (https: / tương đối)
        'name' => $u->original_name,
        'alt'  => $u->alt_text,                    // ≤ 500
        'caption' => $u->caption,                  // 0.51: chữ thường (CRLF → \n, ký tự điều khiển bỏ, ≤ 1000)
        'crop' => $u->crop,                        // ['x' =>…, 'y' =>…, 'width' =>…, 'height' =>…] | '{"v":1,…}' | null
        'focal' => $u->focal,                      // ['x' =>…, 'y' =>…] | '{"v":1,…}' | null
    ], $product->galleryUsages), [
    'label' => 'Ảnh sản phẩm', 'usage' => true, 'croppable' => true, 'focal_point' => true, 'cover' => true,
    'max' => 10, 'aspect_ratio' => '1/1', 'helper_text' => 'Ảnh đầu là ảnh bìa',
    'caption' => true, 'alt_maxlength' => 255, 'caption_maxlength' => 500,   // 0.51
]) ?>
```

`td_media_gallery(string $name, array $items = [], array $o = [])` in [Media gallery](../components/media-gallery.md)
(hợp đồng `media-gallery@2`, [ADR 0021](../internal/decisions/0021-media-gallery-form-shape.md)). **Luôn element mode.**
Không in endpoint, quyền hay asset serialize.

- **Không có JS:** lưới ô có dáng ngay; tay nắm / Cắt / Gỡ / Thêm / Mô tả / Đặt bìa `visibility: hidden` (giữ chỗ). Form gửi **đúng** hình
  dạng của component, theo thứ tự server in, alt sửa được (ô nhập thật có `name`):
  - reference: mỗi ô `<input type="hidden" class="td-media-gallery__value" name="gallery[]" value="{id}">`;
  - usage: hidden `name="gallery[i][id]"`, ô alt `name="gallery[i][alt]"`, [0.51 `caption`: ô chú thích
    `name="gallery[i][caption]"` — `<input>` (line) hoặc `<textarea>` (multiline)], hidden `.td-media-gallery__crop`
    `name="gallery[i][crop]"` (+ `.td-media-gallery__focal` `name="gallery[i][focal]"` với `focal_point`);
  - rỗng: **một** hidden `name="gallery" value=""` ngay sau lưới.
- **Có JS:** nạp `@dazzxq/td-components/media-gallery` → nhận markup **tại chỗ** (cùng node ô / ảnh / ô alt, chữ đang gõ
  giữ nguyên), ElementInternals nhận FormData **trước**, rồi gỡ hidden input + `name` / `value` của ô alt. Markup lệch
  (sửa tay, nhãn site đổi, URL độc, crop hỏng…) → render lại an toàn, giữ alt đang gõ + focus.
- `$items` đi qua `td__media_gallery_items()` = `validateItems()` của JS (bảng `GALLERY_CASES` chung).

| Option | Ý nghĩa |
|---|---|
| `label`, `helper_text`, `error_text`, `prompt` | nhãn (có `*` khi `required`), ghi chú, lỗi (`aria-invalid` trên nút Thêm), chữ khung rỗng — đều là text |
| `required`, `min`, `max` | như attribute ([Attribute](../components/media-gallery.md#attribute)): `max` ≤ 100, `min` kẹp ≤ `max`. Không JS thì trình duyệt không kiểm được (hidden input): **kiểm ở server** |
| `disabled` | mọi nút, ô alt và hidden input `disabled` (không gửi gì) |
| `usage` | dạng `name[i][id\|alt\|crop]` + ô alt |
| `caption` (0.51) | `true` / `'line'` (ô một dòng) / `'multiline'` (textarea) → `name[i][caption]` sau `[alt]`; giá trị khác → `'line'` + một `E_USER_WARNING`; không có `usage` → bỏ + warning. Tắt → không gửi khoá (server **giữ** chú thích; `''` = null). Line in bản đã gộp xuống dòng thành dấu cách, `items` giữ chữ gốc |
| `alt_maxlength`, `caption_maxlength` (0.51) | như attribute `alt-maxlength` / `caption-maxlength` ([§6c](../components/media-gallery.md#attribute)): `int` hoặc chuỗi số thuần (không dùng `Td::intOpt`); giá trị sai / thiếu `usage` / thiếu `caption` = tắt + một `E_USER_WARNING` (không in giá trị). Giới hạn mềm, không cắt |
| `croppable`, `crop_ratio`, `focal_point` | như attribute; cần `usage` (thiếu → bỏ + một `E_USER_WARNING`) |
| `crop_mode`, `crop_shape` (0.75.0) | như field: chỉ `pan` / `focal` (0.113.0: `[i][crop]` luôn `null`, `[i][focal]` tự in) / `circle` được in (`crop-mode` / `crop-shape`), giá trị khác im lặng không in; cần `usage` |
| `cover` | badge "Ảnh bìa" trên ô đầu |
| `aspect_ratio`, `preview_fit`, `accept_kind` | tỉ lệ ô (mặc định 1:1), `cover`/`contain`, loại nhận (chữ "ảnh" / "video" / "file") |
| `empty_layout` | chỉ `'tile'` được in (`empty-layout="tile"`: gallery rỗng = một ô vuông, [attribute](../components/media-gallery.md#attribute)); giá trị khác im lặng không in |
| `id`, `class`, `attrs` | host id (id con suy ra từ nó), class thêm, `attrs` theo allowlist (tên của component + `data-td-*` bị chặn) |

**Fail closed / vượt `max`** (không bao giờ thành "xoá hết"): điều kiện lỗi và các trần cứng ở [trang component](../components/media-gallery.md#bảo-mật) và [security-model §6e](../internal/security-model.md). Riêng PHP:

- Fail closed → in trạng thái lỗi "Không đọc được danh sách ảnh", **không có input nào**, `items="[null]"` + **một** `E_USER_WARNING` chỉ nêu lý do và số lượng — không bao giờ in giá trị.
- Nhiều item hơn `max` → in đủ ô nhưng **không control nào có `name`** + một `E_USER_WARNING` với hai con số. Server thấy "không có key" → giữ nguyên.
- Trường lẻ hỏng thì cắt / bỏ im lặng; mọi chuỗi bị giới hạn **trước** khi mã hoá JSON; không bao giờ ném `JsonException`.

Ví dụ rút gọn (icon SVG lược bớt; nguyên văn ở `test/ssr/fixtures/media-gallery.html`, case `usage`):

```html
<td-media-gallery data-td-ssr="media-gallery@2" id="td-g-3" class="td-media-gallery" name="g" label="Gallery" items="[{&quot;id&quot;:&quot;m1&quot;,…}]" usage croppable crop-ratio="1:1" focal-point cover aspect-ratio="1/1" min="1" max="4">
<div class="td-media-gallery__head"><span class="td-media-gallery__label" id="td-g-3-label">Gallery</span><span class="td-media-gallery__count" id="td-g-3-count">2/4 ảnh</span></div>
<ul class="td-media-gallery__list" role="list" aria-labelledby="td-g-3-label" aria-describedby="td-g-3-count">
<li class="td-media-gallery__item" data-kind="image"><div class="td-media-gallery__media"><svg class="td-media-gallery__sizer" viewBox="0 0 1 1" aria-hidden="true" focusable="false"></svg><img class="td-media-gallery__img" src="/test/fixtures/1.svg" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer"><span class="td-media-gallery__cover">Ảnh bìa</span><button type="button" class="td-sortable__handle td-media-gallery__handle" aria-label="Sắp xếp Ảnh 1 trên 2: Ảnh 1, ảnh bìa" aria-describedby="td-g-3-sort-help">…</button><button type="button" class="td-media-gallery__remove" aria-label="Gỡ Ảnh 1 trên 2: Ảnh 1, ảnh bìa">…</button>
<div class="td-media-gallery__actions"><button type="button" class="td-media-gallery__btn td-media-gallery__cover-btn" aria-label="Đặt Ảnh 1 trên 2: Ảnh 1, ảnh bìa làm ảnh bìa" hidden>…</button><button type="button" class="td-media-gallery__btn td-media-gallery__crop-btn" aria-haspopup="dialog" aria-label="Cắt Ảnh 1 trên 2: Ảnh 1, ảnh bìa">…</button><button type="button" class="td-media-gallery__btn td-media-gallery__edit" aria-expanded="false" aria-label="Mô tả Ảnh 1 trên 2: Ảnh 1, ảnh bìa">…</button></div></div>
<input type="hidden" class="td-media-gallery__value" name="g[0][id]" value="m1">
<label class="td-media-gallery__alt-field"><span class="td-sr-only">Mô tả ảnh 1 (alt)</span><input type="text" class="td-field__control td-media-gallery__alt" maxlength="500" placeholder="Mô tả (alt)" name="g[0][alt]" value="Áo thun trắng"></label>
<input type="hidden" class="td-media-gallery__crop" name="g[0][crop]" value="{&quot;v&quot;:1,…}"><input type="hidden" class="td-media-gallery__focal" name="g[0][focal]" value="{&quot;v&quot;:1,…}"></li>
…
<li class="td-media-gallery__add-cell"><button type="button" class="td-media-gallery__add" data-state="filled" aria-haspopup="dialog">…<span class="td-media-gallery__prompt">Thêm ảnh</span></button></li>
</ul>
<span class="td-sr-only td-media-gallery__status" role="status"></span><span class="td-sr-only td-media-gallery__sort-status" role="status"></span><span class="td-media-gallery__sort-help" id="td-g-3-sort-help" hidden>…</span>
</td-media-gallery>
```

Nguồn chuẩn của markup là fixture `test/ssr/fixtures/media-gallery.html` (sinh bằng
`test/ssr/build-media-gallery-fixture.mjs`; test so với `render()` của JS trên ba engine — rỗng, reference, usage, kinds,
đủ, disabled, vượt `max`, id trùng, `name[]`, id số, lỗi, không tên, `attrs`, XSS). Đọc giá trị ở server (Laravel / PHP
thuần, ba trạng thái): [Media gallery › Hai dạng gửi form](../components/media-gallery.md#1-hai-dạng-gửi-form-api-công-khai-adr-0021).

<a id="php-helpers-media-datetime-td-datetime-range"></a>
## td_datetime_range (0.40.0)

```php
<?= td_datetime_range('range', $_GET['range']['start'] ?? null, $_GET['range']['end'] ?? null, ['label' => 'Thời gian', 'max_days' => 92]) ?>
<?= td_datetime_range('promo', $promo->starts_at, $promo->ends_at, ['mode' => 'datetime', 'minute_step' => 15, 'required' => true]) ?>
<?= td_datetime_range('filter', $from, $to, ['start_name' => 'date_from', 'end_name' => 'date_to', 'required' => 'start']) ?>
```

`td_datetime_range($name, $start, $end, $opts)` in khoảng ngày của [Datetime range](../components/datetime-range.md)
(hợp đồng `datetime-range@1`, **luôn element**):

```
<td-datetime-range data-td-ssr="datetime-range@1" id name mode [start end start-name end-name label placeholder min max
                   max-days minute-step form-value-format required disabled helper-text error-text allow-open-end editable] [attrs…]>
  <div class="td-dtr" data-state="closed">
    [<span class="td-field__label td-dtr__label" id="{id}-label">nhãn[ *]</span>]
    <div class="td-dtr__natives" role="group" [aria-labelledby]>
      <label class="td-dtr__native-label" for="{id}-start">Từ</label>
      <input class="td-dtr__native" type="date|datetime-local" id="{id}-start" data-part="start" name value min max required disabled>
      <label class="td-dtr__native-label" for="{id}-end">Đến</label>
      <input class="td-dtr__native" … data-part="end" …>
    </div>
    <button type="button" class="td-dtr__trigger" …>…</button>   ← anh em của khối native, ẩn khi chưa có JS
  </div>
  [<span class="td-field-error" id="{id}-error" data-for="{id}">lỗi</span>]
</td-datetime-range>
```

- **Không JS**: hai ô ngày native gửi `{name}[start]` / `{name}[end]` (mốc trống = chuỗi rỗng); trình duyệt kiểm `min` /
  `max` / `required` đúng từng mốc.
- **Có JS** (nạp module `datetime-range`): component nhận markup **tại chỗ** qua cổng **riêng** (cổng chung của form chỉ
  cho một control). Thứ tự: giá trị (property gán sớm > **giá trị đang có trong ô native** > thuộc tính) → FormData của host
  → gỡ `name` / `value` / `required` / `min` / `max` rồi xoá khối native (FormData còn **đúng một** cặp) → ô native đang
  focus thì focus chuyển sang trigger. `form.reset()` về giá trị server in ra.
- Markup lệch (input / button thừa, `formaction`, hai ô cùng `data-part`, `type` / `name` / `required` lệch host, trigger
  nằm trong khối native, thuộc tính lạ, ô icon có nội dung…) → render an toàn; giá trị sống chỉ lấy khi mỗi mốc có
  **đúng một** ô.

| Option | Ý nghĩa |
|---|---|
| `$name` | tên form → `{name}[start]` / `{name}[end]` (`''` → không `name`, cần `start_name` + `end_name`) |
| `$start`, `$end` | `dd/mm/yyyy[ - hh:mm]`, `yyyy-mm-dd`, `yyyy-mm-ddThh:mm[:ss]` hoặc DB `yyyy-mm-dd hh:mm[:ss]`; ngày không có / sai → **bỏ** (mốc trống). `datetime` + chỉ ngày: Từ 00:00, Đến 23:59 |
| `mode` | `date` (mặc định) \| `datetime` |
| `label`, `placeholder` | nhãn / chữ khi trống |
| `min`, `max` | cùng định dạng; in ra dạng native (`yyyy-mm-dd` / `yyyy-mm-ddThh:mm`; `max` chỉ ngày = 23:59) trên host **và** hai ô; sai → bỏ |
| `required` | `true` / `'both'` → cả hai (`required` trần); `'start'` / `'end'` → một mốc (`required="start"`); `false` / không có → không |
| `allow_open_end` | 0.59.0: host `allow-open-end` — ngày kết thúc trống = "Không hạn" (trigger `01/10/2026 – Không hạn`) và **không bao giờ** bắt buộc: ô native "Đến" không `required` (`true` / `'both'` → chỉ "Từ"; `'end'` → không mốc nào) |
| `editable` | 0.63.0: host `editable` — gõ hai mốc bằng tay trên máy tính ([datetime-range › Gõ tay](../components/datetime-range.md#gõ-tay-editable-0630)). Chỉ in attribute; markup SSR không đổi (element render an toàn, giữ giá trị native) |
| `disabled`, `max_days` (≥ 1), `minute_step` (1–30, chia hết 60), `form_value_format` (`iso` / `display` / `db`) | attribute của host; giá trị sai → bỏ |
| `start_name`, `end_name` | ghi đè tên hai mục (dcms2: `date_from` / `date_to`) |
| `error` | `error-text` trên host + dòng lỗi + `aria-invalid` / `aria-describedby` trên hai ô native |
| `id`, `class` | id / class của **host** (ô native: `{id}-start` / `{id}-end`, trigger `{id}-trigger`) |
| `full_width` | 0.153.0: truthy → host `<td-datetime-range full-width>`. Chỉ CSS: host lấp hết hàng flex / ô grid ([Field vừa hàng](../components/input-field.md#field-vừa-hàng-full-width-01530)). Không truyền → markup y hệt cũ; `attrs` không đặt được attribute này |
| `attrs` | attribute thêm trên **host** (allowlist). Giữ chỗ: `id` `class` `name` `mode` `start` `end` `start-name` `end-name` `label` `placeholder` `min` `max` `max-days` `minute-step` `form-value-format` `open-at` `required` `disabled` `error-text` `value` `allow-open-end` `editable` + mọi `data-td-*` |

Chữ "Từ" / "Đến" / placeholder / "Không hạn" (0.59.0) = `Td::RANGE_LABELS` (= `TdDatetimeRange.labels`); site đổi chữ phía JS thì markup PHP bị
coi là lệch → render an toàn (vẫn đúng giá trị).

<a id="php-helpers-media-datetime-td-datetime-picker-td-date"></a>
## td_datetime_picker / td_date (0.56.0)

```php
<?= td_date('ngay_giao', $order->ship_date, ['label' => 'Ngày giao', 'min' => date('Y-m-d'), 'required' => true]) ?>
<?= td_datetime_picker('publish_at', $post->publish_at, ['label' => 'Thời gian đăng', 'minute_step' => 15, 'form_value_format' => 'db']) ?>
<?= td_date('sinh_nhat', $user->birthday, ['label' => 'Ngày sinh', 'min' => '1900-01-01', 'helper_text' => 'Theo giấy tờ']) ?>
```

**Một** ô ngày (hoặc ngày-giờ) của [Datetime picker](../components/datetime-picker.md) — hợp đồng `datetime-picker@2`
(0.60.0; 0.56–0.59 in `@1`, module 0.60 nhận **cả hai** — xem "Miền năm" bên dưới), **luôn element** (như `td_datetime_range`). `td_date()` = `td_datetime_picker()` **ép** `mode = date`; `td_datetime_picker()`
mặc định `mode = datetime` **giống element** (không bẫy). Khác `td_field(type=date)`: đó là lịch của trình duyệt; đây là UI
của kit (dd/mm/yyyy, hộp thoại, nhãn tiếng Việt, `min` / `max` của kit) — với JS; không JS vẫn là ô ngày native.

```
<td-datetime-picker data-td-ssr="datetime-picker@2" id name mode [value label placeholder min max minute-step
                    form-value-format open-at required disabled helper-text error-text aria-label] [attrs…]>
  <div class="td-dtp" data-state="closed">
    [<label class="td-field__label" id="{id}-label" for="{id}-native">nhãn[ *]</label>]
    <input class="td-dtp__native" type="date|datetime-local" id="{id}-native" name value min max [step] [required]
           [disabled] [aria-label] [aria-invalid aria-describedby="{id}-error" | aria-describedby="{id}-note"]>
    <button type="button" class="td-dtp__trigger" id="{id}-trigger" role="combobox" …>…</button>   ← ẩn khi chưa có JS
    [<button type="button" class="td-dtp__clear" aria-label="Xoá ngày" [hidden]>…</button>]   ← 0.59.1 clearable (gốc + td-dtp--clearable)
  </div>
  [<div class="td-field__note" id="{id}-note">gợi ý</div>] [<span class="td-field-error" id="{id}-error" data-for="{id}">lỗi</span>]
</td-datetime-picker>
```

- **Không JS**: ô ngày native (tạo dáng **giống hệt trigger**: cùng cao / viền / bo / chữ) gửi `name`; trình duyệt kiểm
  `min` / `max` / `required`. Bấm nhãn → focus ô native.
- **Có JS** (nạp module `datetime-picker`): nhận markup **tại chỗ** qua cổng riêng — giá trị (property gán sớm > **giá trị
  đang có trong ô native** > thuộc tính) → FormData của host → ô native mất `name` / `value` / `required` / `min` / `max` /
  `step` rồi bị gỡ (FormData còn **đúng một** mục) → focus ô native chuyển sang trigger; nhãn trỏ sang trigger.
  `form.reset()` về giá trị server in ra. Không nháy: hộp trước / sau nâng cấp lệch ≤ 1 px (gate `ssr-fouc`, 3 engine).
- Markup lệch (input / button thừa, `formaction`, `type` lệch mode, nhãn `for` khác, `min` khác, thuộc tính lạ, ô icon có
  nội dung…) → render an toàn; giá trị sống chỉ lấy khi có **đúng một** ô.

**Gửi form:**

| | Có JS (`form-value-format`) | Không JS (định dạng native) |
|---|---|---|
| `mode = date` | `iso` / `db` → `2026-06-15`; `display` → `15/06/2026` | `2026-06-15` (**trùng** iso) |
| `mode = datetime` | `iso` → `2026-06-15T09:30:00`; `db` → `2026-06-15 09:30:00`; `display` → `15/06/2026 - 09:30` | `2026-06-15T09:30` (thiếu `:00`; `display` / `db` không áp) |

Server nên nhận cả hai dạng (`new DateTime($_POST['x'])` đọc được cả `2026-06-15T09:30` lẫn `2026-06-15T09:30:00`) — cùng
giới hạn như `td_datetime_range`.

| Option | Ý nghĩa |
|---|---|
| `$name` | tên form (host **và** ô native; `''` → không `name`) |
| `$value` | `dd/mm/yyyy[ - hh:mm]`, `yyyy-mm-dd`, `yyyy-mm-ddThh:mm[:ss]` hoặc DB `yyyy-mm-dd hh:mm[:ss]`; ngày không có / sai → **bỏ** (trống). `datetime` + chỉ ngày → 00:00. Host `value` = định dạng hiển thị (`15/06/2026`), ô native `yyyy-mm-dd` / `yyyy-mm-ddThh:mm` |
| `mode` | `datetime` (mặc định `td_datetime_picker`) \| `date`; `month` / `year` → `date` + một `E_USER_WARNING` (Firefox / Safari không có ô native tháng). `td_date` luôn `date` |
| `min`, `max` | cùng định dạng; in dạng native trên host **và** ô native (`max` chỉ ngày ở `datetime` = 23:59); sai → bỏ |
| **Miền năm** (0.60.0, `datetime-picker@2`) | **không** `min` lẫn `max` → mọi ngày biểu diễn được: năm **1–9999** (như element). Không giá trị nào bị bỏ vì năm, không cảnh báo. Ô native: **không** `min` ngầm; `max` = của site, không có thì `9999-12-31` (datetime `9999-12-31T23:59`) — giới hạn biểu diễn của kit, chỉ trên ô native, không in lên host (ô ngày native không có `max` cho gõ năm 6 chữ số trên Chromium; element không đọc được giá trị đó). Giá trị ngoài `min` / `max` của site vẫn được **giữ** (cả ô native lẫn element báo dưới / trên giới hạn). **0.56–0.59 (`@1`)**: không bound → năm 2000–2099, ô native nhận `min` / `max` ngầm `2000-01-01` / `2099-12-31`, giá trị server ngoài miền bị bỏ + `E_USER_WARNING`. **Nâng cấp cuốn chiếu**: module 0.60 nhận tại chỗ markup `@1` lẫn `@2` (mỗi hợp đồng chỉ khớp ô native của chính nó); module < 0.60 gặp `@2` → render lại an toàn (giữ giá trị đang có trong ô native), và vẫn coi năm ngoài 2000–2099 là không hợp lệ cho tới khi module mới được nạp |
| `required`, `disabled` | host + ô native + trigger (`aria-required`) + dấu `*` trong nhãn |
| `label`, `placeholder`, `aria_label` | nhãn / chữ khi trống (mặc định `Td::DTP_LABELS` = `TdDatetimePicker.labels`) / tên khi không có nhãn (host + ô native) |
| `minute_step` (1–30, chia hết 60), `form_value_format` (`iso` / `display` / `db`), `open_at` (`today` / `min` / `max` / một ngày) | attribute của host (`minute-step` → ô native `step` = phút × 60, chỉ `datetime`); sai → bỏ |
| `helper_text` (alias `hint`), `error` | gợi ý / lỗi ([ADR 0027](../internal/decisions/0027-shared-helper-contract.md)): ghi chú + `aria-describedby` trên ô native; có lỗi thì gợi ý ẩn |
| `id`, `class` | id / class của **host** (ô native `{id}-native`, trigger `{id}-trigger`) |
| `full_width` | 0.153.0: truthy → host `<td-datetime-picker full-width>`. Chỉ CSS: host lấp hết hàng flex / ô grid ([Field vừa hàng](../components/input-field.md#field-vừa-hàng-full-width-01530)). Không truyền → markup y hệt cũ; `attrs` không đặt được attribute này |
| `clearable` | 0.59.0: host `clearable` + `div.td-dtp--clearable` + nút xoá sau trigger (`hidden` khi chưa có giá trị / `required` / `disabled`; vô hình tới khi module chạy — giữ chỗ, không có nút "chết" khi không JS). Tên nút `Td::DTP_LABELS['clear']` |
| `editable` | 0.63.0: host `editable` — gõ ngày bằng tay trên máy tính ([datetime-picker › Gõ tay](../components/datetime-picker.md#11-gõ-tay-editable-0630)). Chỉ in attribute; markup SSR không đổi (element render an toàn, giữ giá trị native) |
| `attrs` | attribute thêm trên **host** (allowlist). Giữ chỗ: `id` `class` `name` `mode` `value` `label` `placeholder` `min` `max` `minute-step` `form-value-format` `open-at` `required` `disabled` `helper-text` `error-text` `aria-label` `clearable` `editable` + mọi `data-td-*` |

<a id="php-helpers-media-datetime-td-check-matrix"></a>
## td_check_matrix (0.47.0)

```php
<?= td_check_matrix('perms', $roles, $permissionGroups, $rolePermissions, [
    'label' => 'Quyền theo vai trò',
    'cells' => ['orders.refund' => ['sales' => ['locked' => true, 'note' => 'Bán hàng không hoàn tiền']]],
    'labels' => ['rows' => 'Quyền'],
]) ?>
```

`td_check_matrix($name, $columns, $rows, $value, $o)` in [Check matrix](../components/check-matrix.md) (hợp đồng
`check-matrix@1`, [ADR 0022](../internal/decisions/0022-check-matrix-grid-form-shape.md)). `$columns`: `[['key' => 'owner',
'label' => 'Chủ cửa hàng', 'description' => …, 'locked' => true], …]` (≤ 32); `$rows`: hàng `['key', 'label',
'description', 'locked']` hoặc nhóm `['key', 'label', 'collapsed', 'locked', 'rows' => [...]]` (một cấp, ≤ 500 hàng, ≤ 64
nhóm); `$value`: `['owner' => ['dashboard.view', …]]`. Luật khoá, trần cứng và cờ bool: [trang component](../components/check-matrix.md).

| Option | Kiểu | Ý nghĩa |
|---|---|---|
| `cells` | array | `['hàng' => ['cột' => ['locked' => bool, 'na' => bool, 'note' => string]]]` — chỉ ô đặc biệt |
| `label` | string | Nhãn hiển thị (tên lưới). Không có → `attrs['aria-label']` → chữ dự phòng "Ma trận chọn" |
| `layout` | `auto` \| `grid` \| `column` | Chế độ hẹp "một cột một lúc" (sau khi JS chạy) |
| `max_height` | string | `none` hoặc số + `px`/`rem`/`em`/`vh`/`svh`/`dvh`/`lvh`/`%` (sai → bỏ, không bao giờ `style=""`) |
| `disabled` | bool | Mọi input `disabled` → không gửi gì |
| `id`, `class`, `attrs` | | Host (`attrs` theo allowlist; tên của component + `data-td-*` bị chặn) |
| `full_width` | bool | **0.153.0** truthy → host `<td-check-matrix full-width>` (lấp hết hàng flex / ô grid, [Field vừa hàng](../components/input-field.md#field-vừa-hàng-full-width-01530)). Không truyền → markup y hệt cũ |
| `labels` | array | Ghi đè chữ (`Td::CHECK_MATRIX_LABELS` = `TdCheckMatrix.labels`) |
| `mode` | `check` \| `override` | **0.95.0** `override` = ba trạng thái kế thừa / cấp / từ chối ([ADR 0040](../internal/decisions/0040-check-matrix-override-mode.md)). Giá trị lạ → `check` + một `E_USER_WARNING` |

**`'mode' => 'override'` (0.95.0, hợp đồng `check-matrix@2`, hằng `Td::SSR_CHECK_MATRIX_OVERRIDE`):** `$value` thành
`['cột' => ['hàng' => 'grant' | 'deny' | 'inherit']]` (dạng danh sách của chế độ check → fail closed), ô có thêm cờ `inherited`
(`true` / `false` / `null`). Hợp đồng FormData, `_v=2` và hành vi hydrate: [trang component](../components/check-matrix.md#chế-độ-kế-thừa--cấp--từ-chối-modeoverride).

- Form không JS gửi đúng FormData của component; server bắt buộc kiểm sentinel `_v` (thiếu → 422): xem
  [FormData](../components/check-matrix.md#formdata-hợp-đồng-công-khai) và [sentinel `_v`](../components/check-matrix.md#sentinel-_v-và-max_input_vars-bắt-buộc-đọc).
- Dữ liệu sai hoặc `name` rỗng / kết thúc `[]` → fail closed (không một input nào + `E_USER_WARNING`):
  [Một đường validate](../components/check-matrix.md#một-đường-validate--sai-là-fail-closed).
- Attribute `data` (JSON chuẩn hoá) là nguồn của cổng hydrate và của reset; ~30–40 KB cho 200 × 12.
