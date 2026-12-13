[Tài liệu](../README.md) › [Hướng dẫn](README.md) › Dùng kit trên trang public

# Dùng kit trên trang public (frontsite)

Trang public (bài viết, trang chủ, landing) khác trang quản trị: tốc độ tải là ưu tiên, phần lớn người xem không bao giờ
mở overlay, có thể chạy khi JS chưa tải xong hoặc bị chặn, và thường đã có CSS / header riêng. Trang này gom những gì
kit cung cấp cho trường hợp đó; chi tiết nằm ở trang được link.

<a id="public-site-budget"></a>
## Ngân sách hiệu năng

| Phần | Cỡ (gzip) | Ghi chú |
|---|---|---|
| `td.css` (cả kit) | ~77 KB | Đơn giản nhất, nhưng thừa cho trang public |
| `dist/css/profiles/frontsite.css` | ~20 KB | Một file: base + lightbox, glass, icon, menu, input-field, checkbox, toggle, button, dropdown, native-select, modal ([Profile](css-per-component.md#css-per-component-profile)) |
| `dist/css/base.css` | ~2,3 KB | Layer + token lõi + `.td-sr-only`; bắt buộc đứng đầu khi nạp file lẻ |
| Icon | chỉ icon component tự vẽ | Từ 0.148.0 import một component không kéo cả registry icon; tên icon do site truyền vào được điền sau qua một lần `import()` registry ([Tải icon theo component](../components/icons.md#tải-icon-theo-component-01480)) |
| Menu của lightbox | 0 tới khi dùng | Từ 0.147.0 `td-lightbox.js` `import()` `td-menu.js` khi người dùng mở menu tải về / "Thêm" lần đầu |

Số đo chính xác theo phiên bản: `test/css/` (ngân sách CSS) và `test/dist/icon-closure.test.js` (icon theo entry).

<a id="public-site-loading"></a>
## Nạp CSS và JS

**CSS** — chọn **một** cách cho mỗi trang ([Luật nạp](css-per-component.md#css-per-component-rules)):

- Trang chỉ dùng các component trong profile → một `<link>` tới `dist/css/profiles/frontsite.css`.
- Trang cần component khác (toast, tooltip…) → danh sách key qua PHP `td_stylesheet_tags(['lightbox', 'toast'], $nonce)`
  (hợp + khử trùng closure, `base.css` đứng đầu; [PHP](css-per-component.md#css-per-component-php)). Không trộn profile với
  file lẻ, không trộn `dist/css/` với `td.css`.

**JS** — import đúng component cần, không import entry gốc (`@dazzxq/td-components` kéo mọi thứ). Overlay chỉ mở khi người
dùng bấm thì tải muộn bằng `import()`, để module không nằm trên đường tải trang:

```js
document.addEventListener('click', async (e) => {
  const a = e.target.closest('a[data-lightbox]');
  if (!a) return;
  e.preventDefault();
  const { TdLightbox } = await import('@dazzxq/td-components/lightbox');
  TdLightbox.open([{ src: a.href }]);
});
```

Host import `dist/` (vendor) cũng giữ được side effect của module icon: từ 0.150.0 `package.json#sideEffects` liệt kê
cả đường `./dist/src/…`, nên bundler không bỏ `dist/src/icons/uses/*.js` (lỗi của 0.148.0–0.149.0: nút toolbar lightbox
trống tới khi registry tải xong).

<a id="public-site-no-js"></a>
## Khi chưa có JS

Adapter PHP in **control native** mang class của kit (input, checkbox, toggle, select…): `td.css` tạo dáng giống
component, form vẫn submit / validate khi JS chưa tải hoặc bị chặn, rồi module nâng cấp tại chỗ khi tới
([Mô hình adapter PHP](../concepts/php-adapter-model.md), [Adapter PHP](php-adapter.md)). Thành phần chỉ có ý nghĩa khi có
JS (lightbox, modal) thì để link / nút thường làm phương án dự phòng (ví dụ `<a href="ảnh-gốc.jpg">`).

<a id="public-site-csp"></a>
## CSP

Kit không dùng `style="…"` hay chèn `<style>`; mọi giá trị riêng đi qua CSSOM. `style-src 'self'` và `script-src 'self'`
(hoặc origin CDN của kit) là đủ, kể cả các chunk tải muộn (`import()` registry icon, menu lightbox). Có import map inline
thì dùng nonce. Mẫu header và cách gắn nonce: [CSP](csp.md).

<a id="public-site-classes"></a>
## Va chạm tên class với CSS của site

- `td-classes.json` liệt kê mọi class `td.css` định nghĩa, dùng làm cổng CI ở phía site
  ([Tên class](class-names.md)); class kit chỉ dùng làm hook JS (không có rule) nằm ở
  [bảng riêng](class-names.md#class-names-js-hooks).
- CSS của kit nằm trong `@layer td.tokens, td.component, td.utilities`: rule không layer của site luôn thắng rule kit cùng
  độ đặc hiệu. Nạp CSS của site **sau** kit ([Tuỳ biến style](../customization/styling.md)).

<a id="public-site-scroll-lock"></a>
## Khoá cuộn và thanh cuộn cổ điển

Khi modal / lightbox / drawer / loading mở, kit khoá cuộn trên `<html>`. Với thanh cuộn cổ điển (Windows, macOS "luôn
hiện thanh cuộn", ~15px) từ 0.150.0 mặc định là **cách đệm**: bề rộng thanh cuộn được cộng vào `padding-inline-end` của
`<html>` và đặt vào biến `--td-scroll-lock-gap`. Lớp phủ phủ kín tới mép phải (không còn vệt), toast và nút lên đầu trang
không nhích. Chi tiết và hai lựa chọn khác: [Modal › khoá cuộn](../components/modal.md#tuỳ-biến-giao-diện).

- Phần tử `position: fixed` neo mép phải **của site** (nút chat, header full-width dùng `right: 0` vẫn đúng) muốn đứng
  yên khi khoá: `inset-inline-end: calc(16px + var(--td-scroll-lock-gap, 0px))`.
- Site đặt `html { scrollbar-gutter: stable }`: kit giữ rãnh đó (không đệm) và tô rãnh theo màu lớp phủ.
- Muốn cách giữ rãnh của bản ≤ 0.149: `:root { --td-scroll-lock-strategy: gutter; }`.

<a id="public-site-top-bar"></a>
## Thanh cố định ở đầu trang

Site có thanh dính ở đầu `<body>` (dải cảnh báo, banner) cần lớp phủ của kit bắt đầu dưới thanh đó, không ghi đè CSS kit: đặt token
`--td-overlay-inset-block-start` bằng chiều cao thanh, ví dụ `:root { --td-overlay-inset-block-start: var(--ds-critical-h); }`
(thanh tự ghi chiều cao vào `--ds-critical-h`). Modal, drawer, lightbox, loading và toast neo trên dịch xuống; chiều cao tối đa
theo viewport giảm tương ứng. Mặc định `0px`. Dropdown / menu / popover neo theo phần tử nên không cần. Chi tiết:
[Token](../reference/tokens.md#overlay-inset-block-start).

Trang không khai báo `viewport-fit=cover` trong `<meta name="viewport">` mà thấy header modal / drawer có dải trống phía trên trên Safari iOS 26 (trình duyệt vẫn báo inset trên khi thanh công cụ thu nhỏ): đặt `:root { --td-safe-area-inset-block-start: 0px; }`. Trang có `viewport-fit=cover` giữ mặc định. Chi tiết: [Token](../reference/tokens.md#safe-area-inset-block-start).

<a id="public-site-z-index"></a>
## Z-index

Lớp nổi của kit lấy z-index từ token `--td-z-*`; từ 0.150.0 chúng nằm trên 10000 (lightbox 10350, modal 10400, popover
10450, loading 10480, toast 10500, tooltip 10510) nên đè được header cố định thường gặp (999 / 9999). Header của site cao
hơn nữa thì **dịch cả bộ** token lên cùng một khoảng, giữ thứ tự, đừng đổi riêng một token
([Token › Z-index](../reference/tokens.md#z-index)). Site đã tự cộng +10000 trước 0.150.0 nên bỏ phần ghi đè đó.
Dropdown / menu của site đặt cứng z-index (ví dụ 10010) sẽ chìm dưới modal / khung editor của kit: lấy theo token,
ví dụ `z-index: calc(var(--td-z-tooltip) + 1)` cho lớp phải nằm trên mọi lớp nổi của kit.

## Xem thêm

- [CSS theo component](css-per-component.md)
- [Icon](../components/icons.md)
- [Lightbox](../components/lightbox.md)
- [Adapter PHP](php-adapter.md)
- [CSP](csp.md)
- [Tên class](class-names.md)
