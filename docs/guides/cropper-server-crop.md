[Tài liệu](../README.md) › [Hướng dẫn](README.md) › Cropper: dùng toạ độ ở server

# Cropper: dùng toạ độ ở server (cắt thật bằng tham số đã ký)

Công thức biến toạ độ từ [`<td-cropper>`](../components/cropper.md) thành ảnh cắt thật ở server / CDN. Tra cứu attribute, property, event: [trang `cropper`](../components/cropper.md).

<a id="cropper-guide-server-crop"></a>
## 8. Dùng toạ độ ở server (cắt thật bằng tham số đã ký)

Crop / focal là **gợi ý UX của người soạn**, không phải quyền. Server:

1. **Validate lại khi lưu** (đúng như [media field](../components/media-field.md#1-hai-dạng-gửi-form-api-công-khai-chốt-từ-032)):
   `v === 1`, đúng khoá, số hữu hạn trong 0..1, `x + width ≤ 1`, `y + height ≤ 1`, độ dài chuỗi; tuỳ chọn trần chất
   lượng theo `width × W`.
2. **Lưu theo chỗ dùng** (bài viết / OG / thẻ), không ghi đè metadata của asset — một ảnh có nhiều crop ở nhiều nơi.
3. **Tự sinh URL biến đổi đã ký** từ crop đã lưu. **Không bao giờ** nhận toạ độ crop tuỳ ý từ query string của URL công
   khai (ai cũng gọi được → biến CDN thành máy cắt ảnh miễn phí, cache bị phá).

```php
// Ví dụ (PHP thuần, không phụ thuộc CDN cụ thể): crop + focal đã lưu → URL imgproxy-style có chữ ký HMAC.
function td_signed_image_url(array $asset, ?array $crop, ?array $focal, int $outW, int $outH): string
{
    $W = (int) $asset['width'];                // kích thước gốc SAU chuẩn hoá EXIF
    $H = (int) $asset['height'];
    $ops = [];
    if ($crop !== null) {                      // crop đã validate lúc lưu: {x, y, width, height} 0..1
        $x = (int) round($crop['x'] * $W);
        $y = (int) round($crop['y'] * $H);
        $w = max(1, min((int) round($crop['width'] * $W), $W - $x));
        $h = max(1, min((int) round($crop['height'] * $H), $H - $y));
        $ops[] = "crop:{$w}:{$h}:nowe:{$x}:{$y}";           // vùng cắt theo pixel gốc
    } elseif ($focal !== null) {
        $ops[] = sprintf('gravity:fp:%.4f:%.4f', $focal['x'], $focal['y']); // không crop: cắt theo tỉ lệ đích quanh điểm
    }
    $ops[] = "resize:fill:{$outW}:{$outH}";
    $path = '/' . implode('/', $ops) . '/plain/' . rawurlencode($asset['storage_key']);
    $sig  = rtrim(strtr(base64_encode(hash_hmac('sha256', $path, IMG_SIGN_SALT . IMG_SIGN_KEY, true)), '+/', '-_'), '=');
    return 'https://img.example.com/' . $sig . $path;
}

// OG 1200×630: $url = td_signed_image_url($asset, $seo->og_crop, $seo->og_focal, 1200, 630);
```

Tên tham số tuỳ dịch vụ (imgproxy, Cloudflare Images, Thumbor, Imgix…); điều cốt lõi: **chỉ server ký**, chỉ từ giá trị
đã lưu, và preset kích thước đầu ra (`1200×630`) do server quyết.

> **⚠ Site phải tự xử lý** phía kiểm: so chữ ký hằng thời gian, sai → 403 trước khi đọc file, allowlist bề rộng /
> định dạng, crop làm tròn 4 chữ số, trần kích thước, cache hai tầng, rate limit cache miss, ảnh riêng tư có `exp` +
> kiểm quyền. Checklist đầy đủ + ví dụ Cloudflare Worker / endpoint PHP: [Biến thể ảnh đã cắt](media-renditions.md).
