[Tài liệu](../README.md) › [Khái niệm](README.md) › Mô hình theme

# Mô hình theme: token, layer và cách kit tính palette

Trang giải thích (không phải công thức): vì sao đổi một token là cả kit đi theo, token public / private khác nhau thế nào, và `td-theme` tính palette ra sao. Muốn làm: [Theming bằng token](../customization/theming.md). Muốn tra token: [Token `--td-*`](../reference/tokens.md).

<a id="theming-model-tokens"></a>
## Token hoạt động thế nào

`td.css` (file CSS duy nhất của kit) mở đầu bằng một câu khai báo thứ tự layer:

```css
@layer td.tokens, td.component, td.utilities;
```

- `td.tokens`: nơi khai báo giá trị mặc định của mọi token trên `:root` (file nguồn `src/styles/tokens.css`,
  `theme-dark.css` và khối `@layer td.tokens` đầu mỗi file `src/styles/components/*.css`).
- `td.component`: CSS của từng component (class BEM `.td-…`), chỉ đọc token.
- `td.utilities`: tiện ích nhỏ (hiện chỉ có `.td-sr-only`).

Một token tham chiếu token khác, ví dụ:

```css
--td-checkbox-color: var(--td-accent);
--td-field-border: var(--td-control-border-soft);
```

Nhờ vậy đổi **một** token gốc (như `--td-accent`) là mọi token "con" đi theo — với điều kiện bạn ghi đè ở đúng chỗ
(xem [Ba bẫy hay gặp](../customization/theming.md#ba-bẫy-hay-gặp-khi-ghi-đè-token)).

Có hai loại token:

| Loại | Tiền tố | Bạn được ghi đè? |
|---|---|---|
| Public | `--td-…` | Có, đây là "hợp đồng theme" |
| Private | `--_td-…` (có gạch dưới) | **Không**. Kit dùng chúng cho fallback trợ năng; xem [cuối trang](../customization/theming.md#không-bao-giờ-đụng-vào-token-private) |

<a id="theming-model-palette"></a>
## Palette tự tính: `td-theme` làm gì

Cách dùng (seed, CLI, builder, file sinh ra): [Palette tuỳ biến](../customization/theming.md#palette-tuỳ-biến-td-theme-0420).

### Kit tính gì

Nền sáng hay tối (*scheme*) = cực đen / trắng tương phản cao hơn trên `bg`. Từ đó, trong không gian OKLCH (giữ hue,
chỉ dịch độ sáng; chroma chỉ giảm khi ra ngoài sRGB), mọi màu được **làm tròn về hex rồi mới đo** WCAG 2.x trên **mọi nền
nó có thể nằm**:

- chữ chính gần cực (mục tiêu 7:1), chữ label, chữ phụ (`-muted`) ≥ 4.7:1 trên mọi bề mặt + nền hover, chữ mờ
  (`-subtle`) ≥ 3.2:1 — thứ bậc chính > label > phụ > mờ luôn giữ;
- viền control: light giữ nét mềm ~1.5:1 (lựa chọn của owner), **dark ≥ 3:1** với mọi màu kề; viền strict ≥ 3:1;
- hover / pressed / fill / skeleton / nút secondary là pha cực vào bề mặt — **không bao giờ** đẩy nền vào vùng chữ
  không đọc được (khi cần, hover đổi chiều thay vì mờ đi);
- accent tách *mực* (chữ, ≥ 4.7 trên mọi bề mặt) và *nền đặc* (nhãn trắng / đen trên nó ≥ 4.7); mỗi màu trạng thái có
  mực, pastel, nền alert, icon;
- bóng, overlay, tooltip theo scheme;
- sau bộ hợp đồng, file sinh còn ghi **token component phụ thuộc sáng / tối** (nền hover / nhấn của nút thao tác, nhãn
  nút ghost khi hover, mục "tạo mới" của dropdown, dòng chọn / sọc bảng, pill tab, nền dropzone, badge accent, tóm tắt lỗi
  form…) — tính tĩnh từ chính palette, nên một theme tối đặt ở khe trang hay dưới tên riêng (nơi rule dark của kit không
  áp) vẫn đúng, và không cần `color-mix()`.

Không cần đọc thêm gì để dùng; file sinh ra **liệt kê đủ hợp đồng** theo thứ tự cố định.

### Dải chết: vì sao có màu nền "không đạt" và kit làm gì

Với nền xám tầm trung (luminance ≈ 0.17–0.19, kiểu `#767676`–`#777777`), **không có màu chữ nào** — kể cả đen tuyền hay
trắng tuyền — đạt 4.7:1. Đây là giới hạn toán học, không phải lỗi của kit. Kit **giữ nguyên nền của site** (không tự đổi
màu thương hiệu), dùng cực đen / trắng tốt nhất và báo mã ổn định `TD_THEME_CONTRAST_UNSATISFIABLE` cho từng cặp trượt.
Cách sửa nằm ở site: nhích `bg` sáng hơn hoặc tối hơn một chút.

## Xem thêm

- [Theming bằng token](../customization/theming.md)
- [how-it-works.md](how-it-works.md)
- [ADR 0008](../internal/decisions/0008-drop-tailwind-token-css.md)
