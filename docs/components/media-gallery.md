[Tài liệu](../README.md) › [Components](README.md) › Media gallery

# Gallery ảnh — `<td-media-gallery>`

Ô form cho **danh sách ảnh có thứ tự**: gallery sản phẩm, ảnh bài viết, slide. Thêm nhiều ảnh một lần qua
[media picker](media-picker.md) (chế độ nhiều ảnh), gỡ từng ảnh, **sắp lại** bằng kéo (chuột: cả ô ảnh) / chạm-để-chuyển / bàn phím, alt +
cắt ảnh + điểm trọng tâm + chú thích (0.51) **theo từng ảnh** (chỉ toạ độ / chữ thường). Giá trị gửi form là **danh sách `assetId` theo thứ tự** — không
bao giờ là URL. Ảnh đầu là ảnh bìa (quy ước, không có trường riêng).

Chỉ cần **một** ảnh → dùng [Media field](media-field.md). Hiển thị gallery ngoài trang công khai → dùng
[Media grid](media-grid.md) `layout="justified"` ([công thức](#hiển-thị-gallery-ở-trang-công-khai)).

| | |
|---|---|
| Import | `import '@dazzxq/td-components/media-gallery'` (class: `import { TdMediaGallery } from '@dazzxq/td-components'`) |
| Loại | Custom element |
| Form-associated | có |
| Từ phiên bản | 0.43.0 (cần `td.css`; cần một adapter — xem [media picker](media-picker.md#cấu-hình-mặc-định--configuredefaults)). Quyết định: [ADR 0021](../internal/decisions/0021-media-gallery-form-shape.md). Chú thích + giới hạn độ dài: 0.51.0; `crop-mode` / `crop-shape`: 0.75.0; lưới gọn (ô "+", X đỏ, kéo cả ô, mô tả thu gọn, đặt ảnh bìa), DOM + marker `media-gallery@2`: 0.81.0 |

## Ví dụ nhanh

```html
<form method="post" action="/products/42">
  <td-media-gallery name="gallery" label="Ảnh sản phẩm" usage croppable cover max="10" aspect-ratio="1/1"
                    items='[{"id":"a_9f2c","src":"https://cdn.example.com/t/a_9f2c.jpg","name":"ao-trang.jpg","alt":"Áo thun trắng"},
                            {"id":"a_77b1","src":"https://cdn.example.com/t/a_77b1.jpg","name":"ao-den.jpg"}]'></td-media-gallery>
  <button type="submit">Lưu</button>
</form>

<script type="module">
  import { TdMediaPicker } from '@dazzxq/td-components/media-picker';
  import '@dazzxq/td-components/media-gallery';
  import { mediaAdapter } from '/assets/app/media-adapter.js';   // code của site
  TdMediaPicker.configureDefaults({ adapter: mediaAdapter });
</script>
```

Gửi form: `gallery[0][id]=a_9f2c`, `gallery[0][alt]=Áo thun trắng`, `gallery[0][crop]=null`, `gallery[1][id]=a_77b1`,
`gallery[1][alt]=`, `gallery[1][crop]=null`.

Server PHP in sẵn bằng [`td_media_gallery()`](#render-phía-server-php) — form gửi được cả khi chưa có JS.

## Cách dùng

### 1. Hai dạng gửi form (API công khai, ADR 0021)

| Dạng | Bật bằng | Có ảnh (theo thứ tự hiển thị, i = 0…n−1 liên tục) | Rỗng |
|---|---|---|---|
| **Reference** (mặc định) | — | `name[]=<id>` — mỗi ảnh một mục | đúng **một** mục `name=` (chuỗi rỗng) |
| **Usage** | thuộc tính `usage` | `name[i][id]`, `name[i][alt]`, [`name[i][caption]` khi có `caption`], `name[i][crop]` (+ `name[i][focal]` khi có `focal-point`), đúng thứ tự khoá này | `name=` |

Server đọc **theo kiểu** của giá trị — ba trạng thái, giống [Media field](media-field.md#1-hai-dạng-gửi-form-api-công-khai-chốt-từ-032):

| Request có | Nghĩa | Server làm |
|---|---|---|
| **không có key** `name` | gallery `disabled`, hỏng dữ liệu (fail closed) hoặc đang vượt `max` | **giữ nguyên** những gì đã lưu |
| `name` = chuỗi rỗng | người dùng đã gỡ hết | xoá hết ảnh của chỗ dùng này |
| `name` = mảng | danh sách mới | **thay toàn bộ**, vị trí = thứ tự trong mảng |

- `crop` / `focal` giống từng byte với field: chuỗi JSON v1 (`{"v":1,"x","y","width","height"}` / `{"v":1,"x","y"}`,
  toạ độ 0..1 theo ảnh gốc) **hoặc chuỗi `null`**.
- `name` lồng được (`product[gallery]` → `product[gallery][0][id]`). `name` kết thúc bằng `[]` → **không gửi gì** + cảnh báo
  (gallery tự nối `[]` / `[i]`; fail closed).
- Tối đa **100** ảnh (`TdMediaGallery.MAX_ITEMS`): 100 × 5 mục (có caption + focal) = 500 biến, dưới `max_input_vars` 1000
  mặc định của PHP.
- **Khoá con `[caption]`** (0.51, [§6b](#6b-chú-thích-caption--caption-051)) có **ba trạng thái** trong một hàng:
  **không có** `[caption]` = **giữ** chú thích đang lưu của ảnh đó; `[caption]=` (rỗng, hoặc chỉ khoảng trắng sau trim) =
  **null** (xoá); có chữ = lưu chữ. Gallery tắt `caption` không bao giờ gửi khoá; bật thì luôn gửi (kể cả rỗng).

**Chuẩn hoá chữ trước khi đếm (0.51).** Khi submit, trình duyệt đổi mọi xuống dòng LF thành **CRLF** (cả textarea no-JS
lẫn FormData của component — đã đo trên Chromium / Firefox / WebKit), và kit đếm độ dài **sau khi trim** theo bộ khoảng
trắng của `String.prototype.trim` (= `Td::JS_WS`). Server phải làm **đúng hai bước đó** trước `max:N` / `mb_strlen`, nếu
không một chú thích kit coi là hợp lệ có thể bị 422 (mỗi xuống dòng thành 2 ký tự, khoảng trắng hai đầu bị đếm). Hàm dùng
chung cho hai ví dụ dưới (PHP 8.0+):

```php
/**
 * Luật của kit: CRLF / CR → LF, trim theo bộ khoảng trắng ECMAScript; rỗng → null. Không phải chuỗi, quá 16 KiB thô
 * (kiểm TRƯỚC mọi xử lý — chặn chuỗi nhiều MB) hoặc UTF-8 hỏng → false (validate từ chối, 422). Độ dài (code point) kiểm
 * sau đó bằng `max:N` / `mb_strlen`.
 */
function gallery_text(mixed $v): string|null|false
{
    if (!is_string($v) || strlen($v) > 16384) {          // 500 code point × 4 byte × 2 (CRLF) < 16 KiB
        return false;
    }
    $v = str_replace(["\r\n", "\r"], "\n", $v);
    if (preg_match('//u', $v) !== 1) {
        return false;
    }
    $ws = '\t\n\x{0B}\f\r \x{A0}\x{1680}\x{2000}-\x{200A}\x{2028}\x{2029}\x{202F}\x{205F}\x{3000}\x{FEFF}'; // = Td::JS_WS
    $t = (string) preg_replace('/^[' . $ws . ']+|[' . $ws . ']+$/u', '', $v);
    return $t === '' ? null : $t;
}
```

Kit đếm **không gộp** khoảng trắng giữa chữ; server gộp rồi mới đếm (như dsuite) thì luôn đếm **ít hơn hoặc bằng** kit — vẫn
an toàn. `max:N` của Laravel đếm `mb_strlen` (code point) — cùng đơn vị với kit.

**Laravel:**

```php
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

if ($request->has('gallery')) {                          // không có key = disabled / fail closed / vượt max → giữ nguyên
    $raw = $request->input('gallery');                   // ConvertEmptyStringsToNull: '' → null = đã gỡ hết
    if ($raw !== null && $raw !== '' && !is_array($raw)) { // chỉ hai hình hợp lệ: rỗng (gỡ hết) hoặc mảng
        throw ValidationException::withMessages(['gallery' => 'Gallery không hợp lệ.']);
    }
    if (is_array($raw) && count($raw) > 10) {            // max CỦA SERVER — kiểm TRƯỚC mọi vòng lặp / chuẩn hoá
        throw ValidationException::withMessages(['gallery' => 'Tối đa 10 ảnh.']);
    }
    $rows = is_array($raw) ? array_values($raw) : [];    // null / '' → [] = gỡ hết
    foreach ($rows as $i => $r) {                        // chuẩn hoá TRƯỚC validate (luật đếm của kit)
        if (!is_array($r)) {                             // usage: mỗi hàng là mảng
            throw ValidationException::withMessages(['gallery' => 'Gallery không hợp lệ.']);
        }
        foreach (['alt', 'caption'] as $k) {
            if (array_key_exists($k, $r)) {              // vắng [caption] = giữ: không thêm khoá
                $rows[$i][$k] = gallery_text($r[$k] ?? '');   // ConvertEmptyStringsToNull đã biến '' thành null
            }
        }
    }
    if (is_array($raw)) {
        $request->merge(['gallery' => $rows]);
    }
    $request->validate([                                 // lỗi → 422 (không bao giờ cắt)
        'gallery'           => ['nullable', 'array', 'max:10'],
        'gallery.*.id'      => ['required', 'string', 'max:512', 'distinct'],
        'gallery.*.alt'     => ['nullable', 'string', 'max:255'],             // dsuite: + alt-maxlength="255"
        'gallery.*.caption' => ['sometimes', 'nullable', 'string', 'max:500'], // 0.51: + caption-maxlength="500"
        'gallery.*.crop'    => ['nullable', 'string', 'max:512'],
        'gallery.*.focal'   => ['nullable', 'string', 'max:128'],
    ]);
    $ids = array_column($rows, 'id');
    $oldCaptions = $product->mediaUsages()->where('role', 'gallery')->pluck('caption', 'asset_id'); // vắng [caption] = giữ
    // MỘT truy vấn: mọi id tồn tại, đúng loại, người dùng có quyền — so số lượng
    $ok = Media::whereIn('id', $ids)->where('kind', 'image')->where('status', 'ready')
        ->where('owner_id', $request->user()->id)->count();
    if ($ok !== count($ids)) {
        throw ValidationException::withMessages(['gallery' => 'Có ảnh không hợp lệ.']);
    }
    DB::transaction(function () use ($product, $rows, $oldCaptions) {
        $product->mediaUsages()->where('role', 'gallery')->delete();
        foreach ($rows as $pos => $row) {
            $product->mediaUsages()->create([
                'asset_id' => $row['id'], 'role' => 'gallery', 'position' => $pos,
                'alt_text' => $row['alt'] ?? null,                         // đã chuẩn hoá + kiểm ≤ 255
                'crop_json' => parse_crop($row['crop'] ?? 'null'),     // cùng hàm kiểm của media field (null khi sai)
                'focal_point_json' => parse_focal($row['focal'] ?? 'null'),
                // 0.51: array_key_exists — KHÔNG dùng `$row['caption'] ?? null` (biến "vắng" thành "xoá")
                'caption' => array_key_exists('caption', $row) ? $row['caption'] : ($oldCaptions[$row['id']] ?? null),
            ]);
        }
    });
}
```

Dạng reference (`images[]`): cùng luật hình dạng (vắng = giữ, `''` / null = gỡ hết, mảng = thay, **hình khác → 422**),
`'images' => ['nullable', 'array', 'max:10']`, `'images.*' => ['string', 'max:512', 'distinct']`.

**PHP thuần:**

```php
$fail = static function (string $msg): void { http_response_code(422); exit($msg); };
if (array_key_exists('gallery', $_POST)) {               // không có key → giữ nguyên
    $raw = $_POST['gallery'];
    if ($raw === '') {
        $rows = [];                                      // '' (chuỗi) = gỡ hết
    } elseif (is_array($raw)) {
        if (count($raw) > 10) { $fail('Tối đa 10 ảnh.'); } // max CỦA SERVER — kiểm TRƯỚC khi chép / lặp
        $rows = array_values($raw);
    } else {
        $fail('Gallery không hợp lệ.');                  // hình khác: không bao giờ coi là "gỡ hết"
    }
    $ids = [];
    foreach ($rows as $i => $r) {
        if (!is_array($r)) { $fail('Gallery không hợp lệ.'); }               // reference: is_string($r) thay cho dòng này
        $id = is_string($r['id'] ?? null) ? $r['id'] : '';                   // reference: $id = $r
        if ($id === '' || strlen($id) > 512 || isset($ids[$id])) { $fail('Ảnh không hợp lệ.'); }
        $ids[$id] = true;
        foreach (['alt' => 255, 'caption' => 500] as $k => $max) {
            if (!array_key_exists($k, $r)) {
                continue;                                // vắng [caption] = giữ chú thích đang lưu
            }
            $t = gallery_text($r[$k]);                   // CRLF → LF + trim như kit
            if ($t === false || ($t !== null && mb_strlen($t, 'UTF-8') > $max)) { $fail("$k quá dài."); } // không bao giờ cắt
            $rows[$i][$k] = $t;                          // null = xoá
        }
    }
    // SELECT COUNT(*) FROM media WHERE id IN (…) AND kind = 'image' AND owner_id = ? → phải bằng count($ids)
    // rồi trong MỘT transaction: DELETE usages role=gallery của bản ghi này; INSERT lại theo $pos
    // (caption: array_key_exists('caption', $rows[$pos]) ? $rows[$pos]['caption'] : caption cũ của asset đó)
}
```

### 2. Thêm ảnh

Nút **Thêm ảnh** là **ô cuối của lưới** (0.81: `li.td-media-gallery__add-cell` — cùng cỡ với ô ảnh, đúng tới từng pixel từ 0.130.2; tỉ lệ rất rộng (≈ ≥ 2.3:1) thì ô Thêm giữ chiều cao biểu tượng + chữ; gallery rỗng: ô chiếm cả hàng, cao `--td-media-gallery-empty-h`, "Chọn ảnh" + tỉ lệ; muốn **một ô vuông** thay vì dải trọn hàng: `empty-layout="tile"` — cỡ = một cột lưới (`--td-media-gallery-tile-min`), chữ `--td-text-xs`, biểu tượng `1.5rem`, vẫn giữ vùng chạm `--td-touch-min` trên màn cảm ứng; có ảnh rồi thì ô Thêm vẫn như cũ). Bấm → `TdMediaPicker.open()` với:

```js
{ selection: { mode: 'multiple', initialIds: [], maxItems: max - count, kinds }, crop: { enabled: false },
  title: label, themeRoot: gallery }
```

- **Mở ra chưa chọn gì** (0.72.0): picker của gallery là `multiple`, nên [`autoSelectFirst`](media-picker.md#tự-chọn-ảnh-đầu-khi-mở--autoselectfirst-0670) mặc định tắt — "Chèn" tắt tới khi người dùng chọn. Muốn chọn sẵn ảnh đầu: `gallery.pickerOptions = { autoSelectFirst: true }`.
- Ảnh chọn được **nối cuối** theo thứ tự người dùng chọn trong picker. Alt ban đầu = `usage.altText` → `asset.defaultAltText`;
  crop / focal = `null` (picker chỉ cắt ở chế độ một ảnh — cắt từng ảnh sau bằng nút **Cắt**).
- Ảnh **đã có** trong gallery bị bỏ qua và đọc "Bỏ qua {n} ảnh đã có" (một asset không xuất hiện hai lần). Picker trả thừa
  (adapter bỏ qua `maxItems`) → chỉ lấy phần vừa đủ, phần còn lại đọc "Bỏ qua {n} ảnh vượt quá giới hạn".
- Đây là chế độ **thêm**, không phải "sửa cả tập": bỏ chọn trong picker không xoá ảnh của gallery, và không có N lời gọi
  `adapter.get` lúc mở.
- Đủ `max` → ô Thêm ẩn (cả `li` lẫn nút), dòng đếm "Đã đủ {max} ảnh"; focus chuyển sang tay nắm của ảnh mới đầu tiên.
- Mỗi lần thêm: `input` + `change` (`reason: 'add'`) và vùng thông báo đọc "Đã thêm {n} ảnh. {count}/{max} ảnh."
- Không có adapter ở đâu cả → một cảnh báo console, không mở gì. Resolve adapter giống field: `pickerOptions.adapter` >
  `gallery.adapter` > `TdMediaPicker.configureDefaults()`; `selection` / `crop` luôn do gallery đặt.

### 3. Gỡ ảnh

**X đỏ tròn** ở góc trên-cuối ảnh (0.81; trước đó là nút thùng rác ở hàng nút dưới ảnh; `aria-label="Gỡ Ảnh 2 trên 5: ao-den.jpg"`). Không hỏi xác nhận (chưa lưu tới khi gửi form).
`input` + `change` (`reason: 'remove'`), đọc "Đã gỡ {name}. Còn {count} ảnh.". Focus sang nút Gỡ của ô **kế tiếp** →
ô trước → nút Thêm.

### 4. Sắp lại thứ tự

Dùng chung bộ điều khiển với [`td-sortable`](sortable.md):

- **Chuột (0.81): kéo cả ô ảnh** — nhấn vào bất kỳ chỗ nào trên ảnh (trừ nút) rồi kéo; ngưỡng 4 px, DOM không đổi khi đang
  kéo, thả = một lần di chuyển. Click đuôi của cú kéo bị nuốt (không mở mô tả). Nhấn vào nút / ô nhập không bắt đầu kéo.
- **Cảm ứng / bút:** kéo **tay nắm** (góc trên-đầu của ảnh, luôn hiện), không kéo cả ô — thân ảnh vẫn cuộn trang bình thường
  (không thêm `touch-action`, [chuẩn cảm ứng](../internal/design/touch.md)).
- **Chạm-để-chuyển** (WCAG 2.5.7): chạm tay nắm ô A rồi chạm tay nắm ô B → A về chỗ B.
- **Bàn phím:** Tab tới tay nắm → Space / Enter nhấc → mũi tên di chuyển **theo lưới** (↑ ↓ đi một hàng), Home / End →
  Space / Enter thả, Escape huỷ.
- `change` (`reason: 'reorder'`) phát **đúng một lần khi thả**, không phát khi đang nhấc. FormData đi theo thứ tự mới
  ngay lập tức.
- Công cụ (tay nắm, X, hàng nút) chỉ hiện khi rê chuột / focus / đang mở với chuột (`(hover: hover) and (pointer: fine)`,
  `opacity`, vẫn Tab tới được); trên cảm ứng luôn hiện.

### 5. Ảnh bìa — `cover`

Ảnh bìa **luôn là ảnh đầu** (quy ước dsuite / dwp — không có cờ `is_cover`, server lấy `[0]`). Thuộc tính `cover` chỉ
**hiển thị**: badge "Ảnh bìa" trên ô đầu + ", ảnh bìa" trong tên đọc. Đặt một ảnh làm bìa = đưa nó lên đầu (nhấc + Home,
hoặc chạm-để-chuyển vào ô đầu) — hoặc bấm nút **Đặt làm ảnh bìa** (0.81, dsuite K3).

Với `cover`, mỗi ô có nút sao `td-media-gallery__cover-btn` (`aria-label="Đặt {name} làm ảnh bìa"`, **ẩn ở ô đầu**). Bấm → ảnh về
vị trí đầu như một lần sắp lại: `input` + `change` (`reason: 'reorder'`), đọc "Đã đặt {name} làm ảnh bìa" (`labels.madeCover`),
focus về tay nắm của ảnh đó.

### 6. Alt (chế độ `usage`)

Mỗi ô có ô nhập alt (placeholder "Mô tả (alt)", nhãn cho trình đọc màn hình "Mô tả ảnh {n} (alt)", tối đa 500 ký tự).
Ô hẹp nên nhãn nhìn thấy chỉ là placeholder — đánh đổi có chủ đích.

**Thu gọn (0.81):** alt và chú thích của từng ô ẩn mặc định cho lưới gọn; mở bằng nút **Mô tả** (`td-media-gallery__edit`,
`aria-expanded`, `aria-label="Mô tả {name}"`) hoặc bấm vào ảnh (không kéo). **Mỗi lần một ô** — mở ô khác thì ô trước đóng.
Ô có trường **lỗi** (`aria-invalid`, quá giới hạn) luôn mở; focus vào một trường (ví dụ `reportValidity()`) cũng mở ô đó.
Chỉ ẩn bằng CSS khi có script (`@media (scripting: enabled)`), nên **không có JS thì các trường vẫn hiện và sửa được**, và
FormData không đổi (ẩn không phải `disabled`). `input` mỗi lần gõ, `change` khi rời ô
(`reason: 'alt'`); event native của ô nhập bị chặn tại host (không trùng).

### 6b. Chú thích (caption) — `caption` (0.51)

```html
<td-media-gallery name="gallery" usage caption items='[{"id":"a_9f2c","alt":"Áo","caption":"Mặt trước"}]'></td-media-gallery>
<td-media-gallery name="gallery" usage caption="multiline" …></td-media-gallery>
```

- Chỉ ở dạng **usage** (reference không có trường theo ảnh): thiếu `usage` → bỏ qua + một cảnh báo.
- `caption` / `caption="line"` (mặc định): ô **một dòng** `<input type="text">` — không gõ được xuống dòng; dán chữ nhiều
  dòng → mỗi chuỗi xuống dòng thành **một dấu cách**. `caption="multiline"`: `<textarea rows="2">`, giữ `\n`. Giá trị
  khác → `line` + một cảnh báo. Cùng tên field `name[i][caption]` ở cả hai chế độ.
- **Chữ thường, không HTML** (chỉ `textContent` / `value`; PHP `Td::e`). Chuẩn hoá ở mọi lối vào (`items`, khôi phục,
  `setSelection`, picker, chữ gõ): CRLF / CR → `\n`, bỏ ký tự điều khiển C0 (trừ tab, `\n`), DEL, C1; **cắt ở 1000 ký tự**
  (trần cứng, như alt 500). Không trim giá trị gửi đi (server trim; rỗng = null).
- Gallery giữ chú thích **gốc**: ở chế độ line ô chỉ hiện bản đã gộp xuống dòng (`a b`), dữ liệu gốc (`a\nb`) vẫn còn tới
  khi người dùng sửa ô đó — lần lưu kế gửi bản một dòng (đúng cái người dùng thấy).
- `input` mỗi lần gõ, `change` khi rời ô, `reason: 'caption'`. `trackFormDirty` thấy thay đổi (so FormData) — không cần
  cấu hình.
- Tắt `caption` → **không** gửi `[caption]` (server giữ chú thích), markup / FormData / state khôi phục giống hệt 0.50.

### 6c. Giới hạn độ dài — `alt-maxlength`, `caption-maxlength` (0.51)

```html
<td-media-gallery name="gallery" usage caption alt-maxlength="255" caption-maxlength="500" …></td-media-gallery>
```

- Mặc định **tắt**. Giá trị: số nguyên thập phân chặt (`^[1-9][0-9]{0,6}$`, không dấu, không khoảng trắng, không số 0 đầu)
  trong 1…500 (alt, cần `usage`) / 1…1000 (caption, cần `caption`). Sai → tắt + một cảnh báo (không kẹp).
- **Đếm:** số ký tự (code point — emoji = 1) **sau khi trim** theo bộ khoảng trắng của `String.prototype.trim` (PHP
  `Td::JS_WS`) — JS và PHP đếm giống hệt. Chú thích dòng đếm bản đã gộp xuống dòng.
- **Bộ đếm** `{count}/{max}` hiện từ **80 %** giới hạn; bằng giới hạn / vượt → màu lỗi. **Vượt** → dòng lỗi ngay dưới ô
  ("Chú thích tối đa 500 ký tự."), ô có `aria-invalid="true"` + `aria-describedby` (bộ đếm + lỗi), gallery
  `validity.customError` ("Ảnh {n}: …") → submit native bị chặn, bong bóng ở đúng ô.
- **Không bao giờ cắt** và **vẫn gửi đủ chữ** (kể cả `novalidate` / `form.submit()` / no-JS): server là chốt cuối và trả
  422. (Khác vượt `max` — gửi một phần danh sách sẽ mất ảnh, nên vượt `max` không gửi gì.)
- Dữ liệu cũ đã vượt (alt 400 ký tự với `alt-maxlength="255"`) → lỗi hiện ngay khi tải, cả PHP no-JS.
- Trình đọc màn hình: mô tả (bộ đếm / lỗi) đọc khi vào ô; thêm **một** câu lịch sự "Chú thích ảnh 2: còn 12 ký tự." sau
  khi ngừng gõ 1 giây (`TdMediaGallery.LIMIT_ANNOUNCE_DELAY`), không lặp câu giống, không đọc theo phím.
- Đổi attribute lúc chạy: bật / tắt → render lại (focus giữ); chỉ đổi số → cập nhật tại chỗ.

### 7. Cắt ảnh / điểm trọng tâm theo từng ảnh — `croppable`, `focal-point`

Cần `usage` (thiếu → bỏ + một cảnh báo). Nút **Cắt** trên ô ảnh (không có cho video / file) mở
[hộp cắt dùng chung](cropper.md) cho **đúng ảnh đó**:

- Nguồn ảnh theo đúng thứ tự fail-closed của [Media field](media-field.md#nguồn-ảnh-cho-hộp-cắt): có adapter →
  `adapter.get(id)` (nút `aria-busy` trong lúc chờ) → `urls.preview` + `width` / `height`; không adapter → `src` của item
  (chỉ khi do server / code đặt, không phải do adapter tạo).
- `crop-ratio` là **một** tỉ lệ cho cả gallery: vắng → `aspect-ratio` → tự do.
- **`crop-mode="pan"` / `crop-shape="circle"` (0.75.0)** áp cho hộp cắt của **mọi** ô: khung cố định giữa vùng cắt, kéo / phóng ảnh
  bên dưới ([Cropper › mode](cropper.md#hai-kiểu-thao-tác--mode-0730)); `circle` chỉ vẽ tròn khi `pan` và tỉ lệ cắt đang là 1:1
  (`crop-ratio="1"` hoặc gallery `aspect-ratio` 1:1). Cắt khoảng trắng, không phân biệt hoa thường, giá trị lạ = mặc định
  (`box` / `rect`). Đọc lúc mở hộp (đổi giữa chừng → hộp kế tiếp theo); cần `usage` (thiếu → cùng cảnh báo với `croppable`).
- **`crop-mode="focal"` (0.113.0)**: nút trên mỗi ô đọc **"Điểm trọng tâm {name}"** (`labels.focalEdit`) và mở hộp chọn
  điểm (tiêu đề `labels.focalTitle` "Chọn điểm trọng tâm", không khung / tỉ lệ, bắt đầu từ `focal` của ô; chưa có → giữa ảnh).
  `focal-point` được ngầm bật (luôn gửi `name[i][focal]`), mọi `name[i][crop]` **luôn `null`**, `selection[i].usage.crop`
  luôn `null`, ô không áp CSS cắt. `items[].crop` vào bị bỏ qua cho trạng thái hiệu lực nhưng vẫn giữ (đổi về `box` → thấy
  lại); kết quả hộp chọn điểm không đặt crop. Picker "Thêm" vẫn chọn nhiều, không có bước cắt / chọn điểm (`crop: { enabled: false }`).
  Đổi `crop-mode` lúc chạy → nhãn, FormData và ảnh xem trước cập nhật tại chỗ, không phát sự kiện. PHP `'crop_mode' => 'focal'`.
- "Áp dụng" có đổi → `input` + `change` (`reason: 'crop'`). Huỷ / không đổi → giữ chuỗi gốc **đúng từng byte**.
- Ô ảnh xem trước đúng vùng cắt khi tỉ lệ vùng cắt khớp tỉ lệ ô (± 2 %), như field.
- **Một luồng cắt mỗi gallery.** Luồng bị huỷ im lặng (không mở hộp / không áp kết quả) khi ảnh đó bị gỡ, id đổi
  (`value =`, `setSelection`, reset, khôi phục form), adapter / context đổi, gallery rời trang hoặc bị `disabled`. Sắp lại
  trong lúc chờ **không** huỷ: kết quả áp vào **đúng ảnh** đã bấm, không theo vị trí.

### 8. `min`, `max`, `required`, vượt `max`

- `max`: số nguyên 1…100 (lớn hơn → 100; vắng / sai → 100). `min` kẹp ≤ `max`; `required` ≡ `min ≥ 1`.
- Thiếu: rỗng → `valueMissing` ("Vui lòng chọn ảnh."), còn lại `rangeUnderflow` ("Cần ít nhất {min} ảnh."). Lỗi gắn vào
  nút Thêm; hợp đồng lỗi chung (`setError()`, `error-text`).
- **Vượt `max`** (server in ra nhiều hơn `max`, hoặc site hạ `max` lúc chạy): mọi ảnh vẫn **hiện và giữ** (không mất
  dữ liệu), người dùng gỡ bớt được, nút Thêm ẩn, dòng đếm đỏ "Vượt giới hạn: {count}/{max} ảnh", validity `rangeOverflow` ("Tối đa {max} ảnh."), và **không gửi mục
  FormData nào** — server thấy "không có key" nên giữ nguyên. Lý do: `novalidate` / `form.submit()` bỏ qua validity, nên
  hợp đồng phải an toàn ngay ở tầng dữ liệu. Gỡ về ≤ `max` → FormData bật lại ngay.

### 9. Dữ liệu hỏng → fail closed (không bao giờ thành "xoá hết")

Attribute `items` sai JSON / quá 256 KiB / quá 100 ảnh / item thiếu `id`, id trùng, id không phải chuỗi hoặc dài quá 512
ký tự, hoặc `name` kết thúc `[]` → gallery hiện "Không đọc được danh sách ảnh", khoá thao tác, **không gửi mục nào** +
một cảnh báo console (không in giá trị). Coi dữ liệu hỏng là rỗng rồi gửi `name=` sẽ âm thầm xoá gallery thật — nên kit
không làm vậy. Trường lẻ thì **cắt / bỏ**, không từ chối: alt > 500 ký tự bị cắt, crop / focal sai → `null`, `src` không an
toàn → bỏ ảnh xem trước (giữ item), tên hiển thị cắt 512 ký tự, `kind` lạ → `image`. PHP: chuỗi UTF-8 hỏng → bỏ trường đó (không bao giờ lỗi 500).

### 10. Đặt giá trị từ code

```js
const g = document.querySelector('td-media-gallery');
g.value;                       // ['a_9f2c', 'a_77b1'] (bản sao)
g.value = ['a_77b1', 'x_1'];   // im lặng; id còn giữ alt / crop / ảnh; id mới lấy ảnh xem trước bằng adapter.get
g.setSelection([{ assetId: 'a_1', asset, usage: { altText: 'Áo', crop: { normalized: { x: 0, y: 0, width: 1, height: 0.5 } } } }]);
g.setSelection(null);          // rỗng
g.selection;                   // [{ assetId, asset, usage: { altText, crop, focalPoint } }] theo thứ tự
```

Mọi lối vào đi qua **một** hàm kiểm (`validateItems`): `value =` / `setSelection()` không hợp lệ (trùng, id sai, vượt `max`,
không phải mảng) → **từ chối, không đổi gì**, một cảnh báo console, không event. API không bao giờ tự tạo trạng thái vượt
`max`. Khôi phục form (bfcache / autofill) chỉ mang id / alt / crop / focal — **không** URL; ảnh xem trước lấy lại bằng
`adapter.get` (tối đa 4 request song song, huỷ khi adapter đổi hoặc gallery rời trang; item có `src` từ server thì **không**
gọi lúc tải).

### 11. Lưu thứ tự ngay (không chờ submit) — kiểu dsuite `PUT …/media-order`

```js
gallery.addEventListener('change', async (e) => {
  if (e.detail.reason !== 'reorder') return;
  const res = await fetch(`/api/products/${id}/media-order`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf },
    body: JSON.stringify({ role: 'gallery', ids: e.detail.value }),
  });
  if (!res.ok) TdToast.error('Không lưu được thứ tự ảnh.');
});
```

Server làm như submit: kiểm `distinct`, mọi id thuộc bản ghi + có quyền, ghi lại `position` trong một transaction.

### Hiển thị gallery ở trang công khai

Field là để **soạn**. Trang công khai dùng [Media grid](media-grid.md#9-lưới-justified--layoutjustified-0330) justified
với URL ảnh đã ký theo crop đã lưu ([checklist renditions](../guides/media-renditions.md)):

```php
<td-media-grid label="Ảnh sản phẩm" layout="justified">
<?php foreach ($product->gallery as $u): ?>
  <div data-td-media-item data-td-ar="<?= $u->width ?>/<?= $u->height ?>">
    <img src="<?= e(signed_rendition_url($u, 'w800')) ?>" alt="<?= e($u->alt_text) ?>" loading="lazy">
  </div>
<?php endforeach ?>
</td-media-grid>
```

### Render phía server (PHP)

```php
echo td_media_gallery('gallery', $product->galleryItems(), [
    'label' => 'Ảnh sản phẩm', 'usage' => true, 'croppable' => true, 'cover' => true, 'max' => 10, 'aspect_ratio' => '1/1',
]);
// $items: [['id' => 'a_9f2c', 'src' => $thumbUrl, 'name' => 'ao.jpg', 'alt' => '…', 'caption' => '…', 'crop' => [...] | '{"v":1,…}' | null], …]
// 0.51: 'caption' => true | 'line' | 'multiline', 'alt_maxlength' => 255, 'caption_maxlength' => 500
// 0.75: 'crop_mode' => 'pan', 'crop_shape' => 'circle' (in crop-mode="pan" crop-shape="circle"; giá trị khác → không in)
// 0.113: 'crop_mode' => 'focal' (in crop-mode="focal"; mọi name[i][crop] = null, tự in name[i][focal])
```

In host `<td-media-gallery data-td-ssr="media-gallery@2">` + đúng cây `render()` + hidden input gửi đúng FormData ở
trên khi **chưa có JS** (thứ tự = thứ tự server in; alt sửa được vì là ô nhập thật). Tay nắm / Cắt / Gỡ / Thêm (và các nút mới Mô tả / Đặt bìa) ẩn
(`visibility: hidden`, giữ chỗ) tới khi module chạy. Có JS → nhận **tại chỗ** (cùng node, không xô lệch, FormData giống
từng byte). Trang đã cache với marker `@1` (trước 0.81) được JS **render lại** an toàn, không nhận tại chỗ. Chi tiết option: [PHP adapter › td_media_gallery](../guides/php-adapter.md#td_media_gallery-0430).

## Responsive & cảm ứng

- Host là container `td-media-gallery` (ADR 0014); lưới cố định `repeat(auto-fill, minmax(--td-media-gallery-tile-min, 1fr))`
  — **không justified** (hàng đổi chiều cao khi sắp lại sẽ làm ô đích nhảy dưới ngón tay). Mặc định `8rem`: 2 cột ở
  320–430 px, 4+ cột từ 768 px. Container < 360 px: khe nhỏ hơn.
- Nút trên ô (tay nắm, X, sao / cắt / mô tả) là nút tròn nổi **trên** ảnh (0.81; không còn hàng nút dưới ảnh), vùng chạm ≥ 44 × 44 px khi
  `pointer: coarse` (nút nhìn nhỏ, vùng chạm được nới), luôn hiện trên cảm ứng.
- Hover chỉ trong `(hover: hover) and (pointer: fine)`; trạng thái nhấn chỉ đổi màu (ADR 0019).

## Attribute

| Attribute | Giá trị | Mặc định | Ghi chú |
|---|---|---|---|
| `name` | chuỗi | — | Không có → không gửi. Kết thúc `[]` → fail closed |
| `label` | chuỗi | — | Nhãn (có `*` khi `required`) |
| `items` | JSON | — | `[{"id","src"?,"name"?,"kind"?,"alt"?,"caption"?,"crop"?,"focal"?}]` — giá trị mặc định / reset. `crop` / `focal` là **chuỗi** JSON v1. Đổi sau khi nâng cấp = đặt lại danh sách |
| `usage` | boolean | — | Dạng usage + ô alt |
| `caption` | `""` · `line` · `multiline` | — | (0.51, cần `usage`) chú thích theo ảnh → `name[i][caption]` |
| `alt-maxlength` | 1…500 | — | (0.51, cần `usage`) giới hạn mềm của alt |
| `caption-maxlength` | 1…1000 | — | (0.51, cần `caption`) giới hạn mềm của chú thích |
| `croppable` | boolean | — | (cần `usage`) nút Cắt từng ảnh |
| `crop-ratio` | `W/H` · `W:H` · số · `free` | `aspect-ratio`, rồi tự do | Một tỉ lệ cho cả gallery, [0.01, 100] |
| `crop-mode` | `box` · `pan` · `focal` | `box` | (0.75.0, cần `usage`) `pan` = khung cố định, kéo / phóng ảnh (avatar); 0.113.0 `focal` = chỉ điểm trọng tâm, `name[i][crop]` luôn `null` |
| `crop-shape` | `rect` · `circle` | `rect` | (0.75.0, cần `usage`) `circle` = khung tròn; chỉ khi `pan` + tỉ lệ cắt 1:1 |
| `focal-point` | boolean | — | (cần `usage`) gửi `name[i][focal]` + chọn trong hộp cắt |
| `cover` | boolean | — | Badge "Ảnh bìa" trên ô đầu |
| `aspect-ratio` | `W/H` · `W:H` · số | `1:1` | Tỉ lệ ô |
| `preview-fit` | `cover` · `contain` | `cover` | |
| `empty-layout` | `tile` | — | Gallery **rỗng** hiện một ô vuông cỡ ô ảnh thay vì dải gạch đứt trọn hàng; vắng hoặc giá trị khác = dải như cũ. Chỉ CSS, không phân biệt hoa thường, đổi lúc chạy áp ngay. PHP: option `empty_layout` (chỉ `tile`) |
| `accept-kind` | `image` · `video` · `file` (danh sách) | `image` | `kinds` của picker; loại đầu quyết định chữ |
| `min` | số nguyên ≥ 0 | 0 | Kẹp ≤ `max` |
| `max` | 1…100 | 100 | |
| `required` | boolean | — | ≡ `min ≥ 1` |
| `disabled` | boolean | — | Cũng theo `<fieldset disabled>`; không gửi gì |
| `prompt` | chuỗi | "Chọn ảnh" | Chữ khung rỗng |
| `helper-text` / `error-text` | chuỗi | — | Ghi chú / lỗi (hợp đồng lỗi chung). 0.54.0: có lỗi thì ghi chú ẩn; đổi `helper-text` không render lại; `setHelper()` / `helperMessage`; nội dung giàu: `<td-hint>` con — [Hint](hint.md) |

## Property & method

| Tên | Kiểu | Ghi chú |
|---|---|---|
| `value` | `string[]` | Đọc: bản sao các id theo thứ tự. Gán: im lặng, qua `validateItems` (sai → từ chối) |
| `selection` | `SelectedMedia[]` (chỉ đọc) | `{ assetId, asset, usage: { altText, crop, focalPoint, caption? } }` — `caption` (0.51) chỉ có khi bật `caption` |
| `setSelection(arr \| null)` | method | Im lặng, qua `validateItems` |
| `adapter` | `MediaPickerAdapter \| null` | Adapter riêng của gallery |
| `pickerOptions` | `object \| null` | Option trộn lên `TdMediaPicker.configureDefaults()` khi mở (trừ `selection` / `crop`) |
| `thumbLoader` | `undefined \| false \| object` | 0.112: ảnh xem trước đi qua [thumb loader](thumb-loader.md) (ngân sách WAF chung của host ảnh, thử lại, không hiện icon ảnh vỡ). Mặc định bật; `false` → như 0.111; object → cấu hình broker (`configureThumbBudget`, vd `{ budgetKey: 'cdn', wafBudget: { limit: 2000 } }`). Gán được trước khi định nghĩa element; đổi khi đang chạy thì áp ngay |
| `setError(msg)` / `clearError()` | method | Hợp đồng lỗi chung |
| `TdMediaGallery.MAX_ITEMS` | `100` | Trần cứng |
| `TdMediaGallery.LAZY_CONCURRENCY` | `4` | `adapter.get` song song tối đa |
| `TdMediaGallery.LIMIT_ANNOUNCE_DELAY` | `1000` | (0.51) ms ngừng gõ trước câu thông báo giới hạn |

## Event

| Event | `detail` | Khi |
|---|---|---|
| `input` | `{ value, selection, reason }` | Thêm / gỡ / thả sau khi sắp / mỗi lần gõ alt / chú thích / áp cắt |
| `change` | `{ value, selection, reason }` | Như trên; alt / chú thích: khi rời ô |

`reason`: `'add'` · `'remove'` · `'reorder'` · `'alt'` · `'caption'` (0.51) · `'crop'`. Gán `value`, `setSelection()`, reset form, khôi phục,
đổi `items` **không** phát event. Không có `order-change` (dùng `change` + `detail.value`).

## Nhãn — `TdMediaGallery.labels`

Tiếng Việt, ghi đè được theo site (`TdMediaGallery.labels.add.image = 'Add photos'`). Trang SSR có nhãn khác nhãn của
PHP (`Td::MEDIA_GALLERY_LABELS`) được render lại an toàn (không nhận tại chỗ). Khoá: `prompt.{kind}`, `add.{kind}`,
`kinds.{kind}`, `countMax` (vắng `max` → 100), `full`, `over`, `item`, `coverSuffix`, `cover`, `handle`, `remove`, `crop`, `alt`,
`altPlaceholder`, `noPreview`, `video`, `broken`, `sortHelp`, `added`, `skipped`, `tooMany`, `removed`, `required`,
`min`, `max`, `cropTitle`, `cropError`; 0.113.0: `focalEdit` ("Điểm trọng tâm {name}", cũng có trong `Td::MEDIA_GALLERY_LABELS`), `focalTitle` (chỉ JS); 0.51: `caption`, `captionPlaceholder`, `counter`, `altTooLong`, `captionTooLong`
(cũng có trong `Td::MEDIA_GALLERY_LABELS`), `tooLongItem`, `limitLeft`, `limitOver` (chỉ JS); 0.81: `edit` ("Mô tả {name}"), `makeCover` ("Đặt {name} làm ảnh bìa") — cũng có trong `Td::MEDIA_GALLERY_LABELS` — và `madeCover` (chỉ JS). Thông báo khi nhấc / di chuyển / thả dùng `TdSortable.labels`.

## Tuỳ biến giao diện

| Token | Mặc định | |
|---|---|---|
| `--td-media-gallery-tile-min` | `8rem` | Bề rộng tối thiểu một ô (số cột tự tính) |
| `--td-media-gallery-gap` | `var(--td-space-xs)` | Khe lưới |
| `--td-media-gallery-empty-h` | `8rem` | Chiều cao khung "Chọn ảnh" khi rỗng. Cũng khi rỗng: `--td-media-gallery-empty-prompt-size` (cỡ chữ lời nhắc, mặc định `1em` = kế thừa; `var(--td-text-xs)` với `empty-layout="tile"`) và `--td-media-gallery-empty-icon-size` (cỡ biểu tượng, `1.75rem`; `1.5rem` với `tile`) — chỉ có giá trị dự phòng, không khai báo ở `:root` |
| `--td-media-gallery-radius` | `var(--td-radius-md)` | 0.130.2: bo góc ô ảnh, phần ảnh và ô Thêm; `0` = ô vuông. Ảnh nằm trong phần ảnh (`overflow: hidden`) nên bị cắt theo đúng góc này, không cần đè `.td-media-gallery__media img`; công thức slot vuông góc cả field + gallery: [media-field › bỏ bo góc](media-field.md#bỏ-bo-góc-khung-và-ô-ảnh-của-gallery) |
| `--td-media-gallery-tool-size` | `1.75rem` | 0.81: đường kính nút tròn nổi trên ảnh (tay nắm, sao, cắt, mô tả); vùng chạm vẫn ≥ `--td-touch-min` |
| `--td-media-gallery-tool-bg` | `rgb(0 0 0 / 60%)` | 0.81: nền nút tròn nổi |
| `--td-media-gallery-tool-fg` | `#fff` | 0.81: màu biểu tượng nút tròn nổi |
| `--td-media-gallery-remove-bg` | `var(--td-solid-danger-bg)` | 0.81: nền X đỏ gỡ ảnh |
| `--td-media-gallery-remove-fg` | `var(--td-solid-danger-fg)` | 0.81: màu dấu X |

Màu chỉ lấy từ token ngữ nghĩa (`--td-color-surface`, `-surface-muted`, `-text`, `-text-muted`, `-border`, `-hover`,
`-pressed`) — palette sinh bằng `td-theme` đọc được ([Theming](../customization/theming.md)).

## Cấu trúc DOM & class

```html
<td-media-gallery class="td-media-gallery" name="g" label="Ảnh" usage croppable cover items="[…]">
  <div class="td-media-gallery__head">
    <span class="td-media-gallery__label" id="{id}-label">Ảnh</span>
    <span class="td-media-gallery__count" id="{id}-count">2/10 ảnh</span>
  </div>
  <ul class="td-media-gallery__list" role="list" aria-labelledby="{id}-label" aria-describedby="{id}-count">
    <li class="td-media-gallery__item" data-kind="image">
      <div class="td-media-gallery__media">
        <svg class="td-media-gallery__sizer" viewBox="0 0 1 1" aria-hidden="true" focusable="false"></svg>
        <img class="td-media-gallery__img" src="…" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer">
        <span class="td-media-gallery__cover">Ảnh bìa</span>
        <button type="button" class="td-sortable__handle td-media-gallery__handle" aria-label="Sắp xếp Ảnh 1 trên 2: …"
                aria-describedby="{id}-sort-help">…grip…</button>
        <button type="button" class="td-media-gallery__remove" aria-label="Gỡ …">…close…</button>
        <div class="td-media-gallery__actions">   <!-- chỉ khi cover || croppable || usage -->
          <button type="button" class="td-media-gallery__btn td-media-gallery__cover-btn" aria-label="Đặt … làm ảnh bìa" hidden>…star…</button> <!-- cover; hidden ở ô đầu -->
          <button type="button" class="td-media-gallery__btn td-media-gallery__crop-btn" aria-haspopup="dialog" aria-label="Cắt …">…</button>
          <button type="button" class="td-media-gallery__btn td-media-gallery__edit" aria-expanded="false" aria-label="Mô tả …">…</button> <!-- usage -->
        </div>
      </div>
      <!-- usage: các trường là con trực tiếp của li (thu gọn bằng CSS) -->
      <label class="td-media-gallery__alt-field"><span class="td-sr-only">Mô tả ảnh 1 (alt)</span>
        <input type="text" class="td-field__control td-media-gallery__alt" maxlength="500" placeholder="Mô tả (alt)"></label>
      <!-- 0.51, alt-maxlength: -->
      <span class="td-media-gallery__counter" id="{id}-0-alt-count" [data-state="limit|over"] [hidden]>8/10</span>
      <span class="td-media-gallery__error" id="{id}-0-alt-error" [hidden]>Mô tả (alt) tối đa 10 ký tự.</span>
      <!-- 0.51, caption (line = input, multiline = textarea rows="2"): -->
      <label class="td-media-gallery__caption-field"><span class="td-sr-only">Chú thích ảnh 1</span>
        <textarea class="td-field__control td-media-gallery__caption" rows="2" maxlength="1000" placeholder="Chú thích"></textarea></label>
      <!-- 0.51, caption-maxlength: td-media-gallery__counter / __error như trên ({id}-0-caption-count / -error) -->
    </li>
    <li class="td-media-gallery__add-cell">   <!-- ô cuối lưới; hidden khi đủ max -->
      <button type="button" class="td-media-gallery__add" data-state="filled" aria-haspopup="dialog">
        <svg class="td-media-gallery__sizer" …></svg>…Thêm ảnh</button>   <!-- filled có sizer để vuông như ô; empty: không sizer -->
    </li>
  </ul>
  <span class="td-sr-only td-media-gallery__status" role="status"></span>
  <span class="td-sr-only td-media-gallery__sort-status" role="status"></span>
  <span class="td-media-gallery__sort-help" id="{id}-sort-help" hidden>…</span>
</td-media-gallery>
```

Trạng thái: `data-kind` trên ô, `data-state` / `hidden` / `aria-invalid` / `:disabled` trên nút Thêm,
`data-td-dragging` (lưới) + `data-td-sort-state` (ô) khi sắp, `data-td-open` (ô đang mở mô tả; `error` khi mở vì có lỗi).
Marker SSR `data-td-ssr="media-gallery@2"`; selector `.td-media-gallery__bar` **không còn** (0.81). Giữ nguyên cho site: `.td-media-gallery__item` có `img` bên trong, tên truy cập của nút Thêm. Video có `span.td-media-gallery__badge`; file / không có
ảnh có `span.td-media-gallery__file` > `span.td-media-gallery__name`. Hỏng: `span.td-media-gallery__broken` thay cho
lưới + nút Thêm.

**Class chỉ dùng làm hook JS (0.150.0):** `td-media-gallery__crop`, `td-media-gallery__focal`, `td-media-gallery__sort-help`, `td-media-gallery__sort-status`, `td-media-gallery__status`, `td-media-gallery__value`. JS gắn các class này; chúng cố ý không có rule trong `td.css` (phần tử được style bằng class khác, là giá trị mặc định, hoặc không cần style) nên không có trong `td-classes.json`. Xem [Tên class › Hook JS](../guides/class-names.md#class-names-js-hooks).

## Bàn phím & trợ năng

- Thứ tự Tab: tay nắm → Gỡ (X) → Đặt bìa → Cắt → Mô tả → alt → chú thích của ô 1 → … → Thêm. Enter trong ô chú thích một dòng submit form
  (như ô alt); trong textarea là xuống dòng. Mũi tên chỉ tác dụng trên tay nắm đang nhấc — không cướp
  phím của ô alt.
- Lưới là `ul[role=list]` có tên (nhãn) + mô tả (dòng đếm). Tên đọc của mỗi nút có vị trí: "Gỡ Ảnh 2 trên 5: tên ảnh"
  (tên = tên file → alt → id), cập nhật sau mỗi lần sắp.
- Hai vùng thông báo không nói chồng: của gallery (thêm / gỡ / bỏ qua / lỗi) và của bộ sắp xếp (nhấc / di chuyển / thả).
- `img alt=""` (tên nằm ở các nút + nhãn).
- Giới hạn độ dài (0.51): bộ đếm / lỗi gắn vào ô bằng `aria-describedby`, ô vượt có `aria-invalid`; câu thông báo dùng vùng
  thông báo của gallery, không nói khi đang sắp xếp. Id của bộ đếm / lỗi theo vị trí, cập nhật sau mỗi lần sắp.
- Cảm ứng: ô alt / chú thích ≥ 16 px chữ khi `pointer: coarse` (iOS không zoom), bộ đếm / lỗi ≥ 14 px.

## Bảo mật

- Giá trị form chỉ là `assetId` / alt / crop / focal đã kiểm định dạng. URL chỉ để hiển thị (`safeMediaUrl` /
  `td__media_url`, `referrerpolicy="no-referrer"`).
- Mọi chuỗi đi qua `textContent` / attribute đã escape; PHP qua `Td::e`. Không `style=""` (vùng cắt / vị trí khi kéo là
  CSSOM).
- Trần cứng: 100 ảnh, `items` ≤ 256 KiB, id ≤ 512, alt 500, chú thích 1000 (0.51; chỉ 4000 ký tự đầu được đọc, mọi lối vào), tên hiển thị 512, crop 512, focal 128, URL 8192 byte, 4 `adapter.get` song song.
- Chú thích (0.51) chỉ là chữ: không HTML / markdown / link, ký tự điều khiển bị bỏ; ký tự định hướng / zero-width giữ
  nguyên (chữ của người dùng) — server muốn lọc thì tự lọc. `alt-maxlength` / `caption-maxlength` là **UX**, không phải
  kiểm soát: server tự kiểm độ dài (chuẩn hoá CRLF trước) và trả 422.
- Console không bao giờ in giá trị hay lỗi gốc của adapter (chỉ mã lỗi).
- **Server phải:** kiểm `count ≤ max` **của server**, `distinct`, mọi id tồn tại / đúng loại / người dùng có quyền
  (**một** `whereIn`, so số lượng), cắt alt, kiểm crop / focal (cùng code với field), ghi theo vị trí trong transaction.
  Crop chỉ là gợi ý → render bằng URL ký. Không coi `[0]` là quyền gì cả. Không có key = giữ nguyên.

## Lưu ý & lỗi thường gặp

| Triệu chứng | Nguyên nhân | Sửa |
|---|---|---|
| Lưu xong gallery mất hết ảnh | Server coi "không có key" là rỗng | Chỉ xoá khi `name` là chuỗi rỗng; không có key = giữ nguyên |
| Server nhận mảng có phần tử rỗng | `name` kết thúc `[]` (gallery không gửi gì) hoặc tự in `name[]=` | Đặt `name="gallery"`, gallery tự nối `[]` / `[i]` |
| "Không đọc được danh sách ảnh" | `items` trùng id / sai JSON / id là số | Server in id dạng chuỗi (PHP `td_media_gallery` tự đổi int → chuỗi) |
| Form gửi không có ảnh dù đang hiện | Đang vượt `max` | Gỡ bớt về ≤ `max`, hoặc tăng `max` |
| Nút Thêm không mở picker | Chưa có adapter | `TdMediaPicker.configureDefaults({ adapter })` hoặc `gallery.adapter = …` |
| Chọn lại ảnh cũ bị "bỏ qua" | Một asset chỉ một lần trong gallery | Có chủ đích (server `distinct`) |
| Lưu xong mất hết chú thích (0.51) | Server đọc `$row['caption'] ?? null` — "không có khoá" (gallery tắt `caption`) thành "xoá" | `array_key_exists('caption', $row)`: vắng = giữ, `''` = null |
| Server trả 422 dù bộ đếm chưa vượt | Đếm CRLF của trình duyệt là 2 ký tự | Chuẩn hoá `\r\n` → `\n` trước khi validate ([§1](#1-hai-dạng-gửi-form-api-công-khai-adr-0021)) |
| Chú thích không sửa được, chỉ hiện ảnh | PHP và JS khác phiên bản kit (JS cũ không biết `caption` → render lại an toàn, không gửi `[caption]` → server giữ) | Cập nhật PHP và JS cùng phiên bản |
| Xuống dòng của chú thích biến thành dấu cách | Gallery ở chế độ `line` | `caption="multiline"` nếu chú thích cần nhiều dòng |

## Xem thêm

[Media field](media-field.md) · [Media picker](media-picker.md) · [Cropper](cropper.md) · [Sortable](sortable.md) ·
[Media grid](media-grid.md) · [PHP adapter](../guides/php-adapter.md#td_media_gallery-0430) ·
[Media renditions](../guides/media-renditions.md) · [ADR 0021](../internal/decisions/0021-media-gallery-form-shape.md)
