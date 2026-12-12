# ADR 0057 — `setButtonLabel`: đổi chữ nút `.td-btn` mà không chạm DOM nội bộ của kit

Trạng thái: **chấp nhận** — 2026-12-13. Bổ sung [ADR 0043](0043-button-busy-helper.md) (module `button-busy`).
Liên quan: [Button](../../components/button.md#đổi-chữ-bằng-code-setbuttonlabel), [button-async](../../guides/button-async.md#đổi-chữ-nút-td-btn-thường-setbuttonlabel).

## Bối cảnh

`<td-button>` đã có attribute / property `label` (đổi tại chỗ, chỉ text). Nút in bằng PHP `td_button()` hoặc viết tay
(`button.td-btn`, `a.td-btn`) không có host: site phải `querySelector('.td-btn__label').textContent = …` — tức là với tay vào
DOM nội bộ của kit (dsuite: 11 chỗ). Chủ sở hữu quy định site không được ghi đè / chạm nội bộ kit; cần một hook công khai.

## Quyết định

1. **Thêm hàm thứ ba** `setButtonLabel(target, text)` vào `@dazzxq/td-components/button-busy` + barrel (Amends 0043 mục 1:
   không còn "đúng hai hàm"). Cùng tập `target` với `setButtonBusy`, cùng `TypeError` cho kiểu khác. Chỉ là hàm mới, không
   đổi mặc định nào.
2. **Chỉ text**: ghi bằng `textContent`, không bao giờ HTML. `null` / `undefined` → `''`; giá trị khác → `String()`.
3. **Nút thường**: chữ vào `.td-btn__label` (chữ trần được gói một lần như `setButtonBusy`; nút chưa có label thì tạo một
   `span` bằng `createElement`, đặt trước spinner, không có spinner thì cuối nút). Node nút / icon / spinner giữ nguyên (focus giữ).
4. **Host `<td-button>` / `<td-action-button>`** (hoặc control bên trong, quy về host): đặt attribute `label`; component tự vẽ.
   Rỗng → `label` rỗng → quay về chữ ban đầu của host (luật sẵn có của `label`).
5. Không thêm attribute, token hay CSS. Spinner thủ công (`.td-btn__spinner.hidden`) thay bằng `setButtonBusy` / `loading` đã có.

## Hệ quả

- Site bỏ được mọi `querySelector('.td-btn__label')`; nút đang bận vẫn đổi chữ được (label mờ dưới spinner).
- Đổi chữ không đổi tên truy cập cho nút chỉ-icon có `aria-label` (aria-label thắng); nút chỉ-icon nhận thêm chữ hiện ra.
