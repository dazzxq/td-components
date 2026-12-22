# Tài liệu td-components

td-components là **bộ UI kit duy nhất** cho mọi site: dwp (WordPress), 135 (PHP thuần) và các site sau này. Mỗi
component là một Web Component (Custom Element) render vào **light DOM** — không Shadow DOM — nên CSS của trang và
token `--td-*` chạm được tới nó. Toàn bộ giao diện nằm trong **một file `td.css`**. Kit chạy dưới **CSP nghiêm ngặt**
(không `style="…"`, không chèn `<style>`), nhãn mặc định **tiếng Việt**, giao diện **minimal surfaces** (nền + viền mảnh + bóng mềm, blur nhẹ cho popup; từ 0.20.0 thay Liquid Glass).

Triết lý: **lõi nhỏ + hook**. Site tuỳ biến bằng token CSS, attribute/property và hook (callback) — không bao giờ sửa
code của kit.

Phiên bản hiện tại: `version` trong [package.json](../package.json) · Lịch sử thay đổi: [CHANGELOG.md](../CHANGELOG.md)

---

## Thư mục nào để làm gì

Mỗi trang có một vai trò ([Diátaxis](https://diataxis.fr)); thông tin nào ở đâu: [bảng chỗ duy nhất](internal/docs-standard.md#ownership).

| Thư mục | Vai trò | Dùng khi |
|---|---|---|
| [getting-started/](getting-started/requirements.md) | Tutorial (học) | lần đầu dùng kit |
| [guides/](guides/README.md) · [customization/](#tuỳ-biến) · [upgrading/](upgrading/README.md) | How-to (làm) | cần làm xong một việc cụ thể |
| [components/](components/README.md) · [reference/](reference/README.md) | Reference (tra) | tra attribute / property / event / hook / token của một component; token và helper PHP xuyên component |
| [concepts/](concepts/README.md) | Explanation (hiểu) | hiểu mô hình, đánh đổi |
| [internal/](internal/README.md) | Người phát triển kit | ADR, kiến trúc, quy ước, roadmap, lớp QA |

---

## Đọc theo thứ tự nào?

| Bạn muốn… | Đọc |
|---|---|
| Biết máy/trình duyệt/site cần gì | [Yêu cầu](getting-started/requirements.md) |
| Cài vào project (Vite, PHP thuần, WordPress) | [Cài đặt](getting-started/installation.md) |
| Render markup component từ PHP (SSR) | [Adapter PHP](guides/php-adapter.md) |
| Dùng kit trên trang public (nhẹ, nhanh, có / không JS) | [Trang public](guides/public-site.md) |
| Có một trang chạy được trong 5 phút | [Bắt đầu nhanh](getting-started/quick-start.md) |
| Hiểu kit hoạt động ra sao (attribute, property, event, form, lớp nổi) | [Cách hoạt động](concepts/how-it-works.md) |
| Hiển thị đúng từ điện thoại tới desktop (breakpoint, container query, vùng chạm) | [Responsive](concepts/responsive.md) |
| Tra cứu một component | [Danh sách component](components/README.md) |
| Đổi màu, font, bo góc, dark mode, bỏ blur | [Theming](customization/theming.md) |
| Sinh theme màu từ nền + màu nhấn (tự cân tương phản), vùng tối trong trang sáng | [Theming › Palette tuỳ biến (`td-theme`)](customization/theming.md#palette-tuỳ-biến-td-theme-0420) · [Theme theo vùng](customization/theming.md#theme-theo-vùng) |
| Viết CSS đè lên component | [Styling](customization/styling.md) |
| Cắm logic riêng của site (hook, callback) | [Danh mục hook](customization/hooks.md) |
| Tự viết component mới, thêm icon, dịch nhãn | [Mở rộng](customization/extending.md) |
| Nâng cấp lên bản mới | [Nâng cấp](upgrading/README.md) |

---

## Bắt đầu

- [Yêu cầu hệ thống](getting-started/requirements.md) — trình duyệt hỗ trợ, cần gì / không cần gì, CSP.
- [Cài đặt](getting-started/installation.md) — npm/GitHub, Vite, PHP thuần + import map, WordPress.
- [Bắt đầu nhanh](getting-started/quick-start.md) — form + dropdown + toggle + nút + toast + modal.
- [Khái niệm](concepts/README.md) — mục lục trang giải thích (kèm [mô hình adapter PHP](concepts/php-adapter-model.md)).
- [Cách hoạt động](concepts/how-it-works.md) — light DOM, attribute vs property, event, vòng đời, form, lớp nổi, CSP.
- [Responsive](concepts/responsive.md) — breakpoint kit, container query vs media query, vùng chạm 44px, lớp phủ theo màn hình.

## Component

[Danh sách component](components/README.md) là catalog duy nhất: nhóm (form, lớp nổi & phản hồi, hiển thị, nền tảng),
dạng (thẻ / API tĩnh), import, form-associated và một dòng mô tả cho từng component, link tới trang reference.

## Tra cứu (reference)

Tra cứu xuyên component ([mục lục](reference/README.md)); tra từng component ở [danh sách component](components/README.md).

- [Token `--td-*`](reference/tokens.md) — mọi token theo nhóm.
- [Helper PHP](reference/php-helpers.md) — tham số từng helper `php/td.php` ([điều khiển](reference/php-helpers-controls.md) · [ô nhập](reference/php-helpers-inputs.md) · [hiển thị](reference/php-helpers-display.md) · [media, ngày giờ](reference/php-helpers-media-datetime.md)).

## Tuỳ biến

- [Mô hình theme](concepts/theming-model.md) — token, layer, cách kit tính palette (giải thích).
- [Theming](customization/theming.md) — token `--td-*`, light / dark / auto, palette `td-theme` (CLI + builder), theme theo vùng, bề mặt nổi (`--td-glass-*`), viền, chuẩn tương phản.
- [Styling](customization/styling.md) — `@layer`, cách đè CSS an toàn, class BEM ổn định, giá trị per-instance.
- [Hook](customization/hooks.md) — danh mục mọi hook/callback/option theo component + công thức mẫu.
- [Mở rộng](customization/extending.md) — viết component mới, đăng ký icon, registry menu, đổi ngôn ngữ nhãn.

## Hướng dẫn

[Mục lục đầy đủ](guides/README.md). Theo component:

- Bảng dữ liệu — [dữ liệu client/server/URL](guides/table-data.md) · [ô, cột, header dính, card](guides/table-layout.md) · [chọn dòng](guides/table-selection.md) · [bảng cây](guides/table-tree.md).
- Dropdown — [nạp bất đồng bộ](guides/dropdown-async-data.md) · [tự vẽ dòng](guides/dropdown-custom-render.md) · [portal](guides/dropdown-portal.md) · [trong form](guides/dropdown-forms.md) · [thêm mới / action](guides/dropdown-create-and-action.md); tra cứu: [DOM](reference/dropdown-dom.md) · [dòng giàu thông tin](reference/dropdown-options-rich.md).
- Media picker — [tải lên](guides/media-picker-upload.md) · [album](guides/media-picker-collections.md) · [cắt ảnh và cổng](guides/media-picker-crop-and-gates.md) · [sửa ảnh trước khi chèn](guides/media-picker-image-edit.md) · [thẻ và lưới](guides/media-picker-card-options.md) · [adapter mẫu](guides/media-picker-adapter-example.md) · [từ dcms2](guides/media-picker-from-dcms2.md) · [phân trang](guides/media-picker-pagination.md) · [chọn / xoá / tải về](guides/media-picker-selection-actions.md); tra cứu: [adapter](reference/media-picker-adapter.md) · [giới hạn dữ liệu](reference/media-picker-data-limits.md) · [nhãn, DOM](reference/media-picker-labels-dom.md); giải thích: [bố cục](concepts/media-picker-layout.md) · [ranh giới kit / app](concepts/media-picker-boundary.md).

Chung:

- [Form](guides/forms.md) — form-associated, FormData, validation, lỗi từ server, submit AJAX.
- [Trợ năng (a11y)](guides/accessibility.md) — bàn phím, ARIA, focus, các đánh đổi có chủ đích.
- [Cảm ứng](guides/touch.md) — hover chỉ cho chuột, hình nhấn, tooltip khi chạm, bàn phím ảo trong dialog, vuốt lightbox; token `--td-*-pressed`.
- [Bảo mật](guides/security.md) — text vs HTML, các "cửa" HTML tin cậy, URL, checklist cho site.
- [CSP](guides/csp.md) — header nên dùng, nonce, những gì kit không bao giờ làm.
- [Biến thể ảnh đã cắt](guides/media-renditions.md) — **bắt buộc** khi dùng crop / focal: URL ký, giới hạn biến thể, chống lạm dụng endpoint cắt ảnh.
- [Giới hạn khi upload ảnh](guides/image-upload-limits.md) — `imageResize`: thu nhỏ / nén ảnh trong trình duyệt trước khi upload.
- [WordPress & PHP](guides/wordpress-php.md) — tích hợp vào dwp và 135.
- [Adapter PHP](guides/php-adapter.md) — `php/td.php`: import map, `td.css`, markup render phía server.
- [Kiểm tra va chạm tên class (`td-classes.json`)](guides/class-names.md) — danh sách class kit định nghĩa, để host tự dò trùng.
- [Dùng kit trên trang public](guides/public-site.md) — ngân sách hiệu năng, nạp CSS / JS theo phần, khi chưa có JS, CSP, khoá cuộn với thanh cuộn cổ điển, z-index.
- [Nhúng vào trang lạ (td embed)](guides/embed.md) — đặt một số component vào shadow root trên trang của bên thứ ba (userscript, CMS).

## Nâng cấp

- [Quy trình nâng cấp](upgrading/README.md) — chính sách version, từng bước, checklist sau nâng cấp.
- [Thay đổi phá vỡ theo phiên bản](upgrading/breaking-changes.md) — từng phiên bản, cần sửa gì khi lên (bản cũ: [0.36–0.59](upgrading/breaking-changes-0.36-0.59.md) · [0.15–0.35](upgrading/breaking-changes-0.15-0.35.md) · [0.4–0.14](upgrading/breaking-changes-0.4-0.14.md)).
- [Bảng đổi class](upgrading/class-map.md) — class cũ (Tailwind/DCMS) → class mới.

---

## Xem trực tiếp

- **Demo:** `npm run demo` (mở `demo.html` qua Vite — mở file trực tiếp bằng `file://` sẽ trống vì trình duyệt chặn
  ES module).
- **Storybook:** `npm run storybook` → http://localhost:6006 (mọi component, mọi trạng thái; mục
  *Foundations/Surfaces › Showcase* để xem các bề mặt).

## Cho người phát triển kit

ADR, bộ luật minimal surfaces + cảm ứng, kiến trúc, quy ước, lớp QA, roadmap, plan đang làm: [docs/internal/](internal/README.md).
Chuẩn tổ chức tài liệu: [docs-standard.md](internal/docs-standard.md).
