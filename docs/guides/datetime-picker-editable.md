[Tài liệu](../README.md) › [Hướng dẫn](README.md) › Datetime picker: gõ tay

# Datetime picker: gõ tay (`editable`)

Công thức cho phép gõ tay vào [`<td-datetime-picker>`](../components/datetime-picker.md) bằng `editable`. Tra cứu attribute, property, event, hook, token: [trang `td-datetime-picker`](../components/datetime-picker.md).

<a id="datetime-picker-guide-editable"></a>

## 11. Gõ tay (`editable`, 0.63.0)

Nhập ngày cũ (cuộn phim thập niên 1990…) gõ nhanh hơn đi qua lưới năm → lưới tháng. `editable` biến ô thành **ô gõ chữ +
nút lịch** (APG "Date Picker Combobox"); lịch y như mục 10. **Opt-in**: không đặt attribute → giống hệt 0.62 (markup,
hành vi, test của site).

```html
<td-datetime-picker name="chup_tu" mode="date" label="Chụp từ" editable></td-datetime-picker>
```

- **Chỉ máy tính gõ được.** Thiết bị cảm ứng (`(hover: none) and (pointer: coarse)`, theo dõi trực tiếp — máy lai đổi tại chỗ):
  ô `readonly` + `inputmode="none"`, chạm = mở lịch như 0.62, không bàn phím ảo che sheet. Máy có chuột nhưng màn hẹp
  < 720px: gõ được (sheet chỉ khi mở lịch).
- **Chỉ gõ được chữ số + mặt nạ khi gõ (0.63.1):** chữ cái, khoảng trắng, dấu bị chặn; ô tự hiện đúng định dạng **ngay lúc
  gõ**: `11122026` → `11/12/2026`, datetime `111220260930` → `11/12/2026 - 09:30`, month `031994` → `03/1994`. Dấu phân cách do mặt
  nạ viết, chỉ khi có chữ số **tiếp theo** (gõ `11` vẫn là `11`, thêm `1` → `11/1`) — Backspace không kẹt ở dấu, xoá không định dạng
  lại. Phím `/ . - :` hoặc cách **không được ghi** nhưng điền số 0 cho ngày / tháng / giờ / phút mới có một chữ số: gõ `1/3/1994` →
  `01/03/1994`. Chữ số thừa sau năm bị bỏ. **Dán** (hay chèn cả chuỗi một lần: Playwright `fill()`, đọc chính tả — 0.63.2) một ngày đọc được
  (`15/03/1994`, `1994-03-15`, `15.3.1994`…) → đổi sang định dạng hiển thị; thứ khác → chỉ giữ chữ số. IME: làm sạch khi gõ xong (`compositionend`). Con trỏ đứng sau đúng chữ số vừa gõ.
- **Đọc lúc chốt:** như bảng dưới (cũng dùng cho giá trị dán / attribute `value`); gõ thiếu (`15/03/19` — năm 2 chữ số) → lỗi định
  dạng.

| mode | **gõ phím** (chỉ chữ số; phím `/` điền số 0) | **dán** / attribute `value` (đọc được, thành định dạng hiển thị) |
|---|---|---|
| `date` | `15031994`, `15/3/1994` → `15/03/1994` | `15/03/1994`, `15/3/1994`, `15.3.1994`, `15-3-1994`, ISO `1994-03-15` |
| `datetime` | `150319940905`, `15/3/1994 9:05` → `15/03/1994 - 09:05` | ngày như trên + giờ `9:05` / `9h05` / `0905`; ISO `1994-03-15T09:05` |
| `month` | `031994`, `3/1994` → `03/1994` | `3/1994`, `031994`, ISO `1994-03` |
| `year` | `1994` | `1994` |

  **Năm luôn 4 chữ số** — `15/3/94` bị từ chối (lỗi định dạng), không đoán 1994 hay 2094. `datetime` thiếu giờ → lỗi "Vui lòng
  nhập đầy đủ…" (không tự thêm 00:00). `minute-step` **không** áp lên giờ gõ (nó là bước của bánh xe).
- **Chốt** khi: `Enter` (không chặn — form submit ngầm chạy SAU và thấy giá trị mới), rời ô (Tab, bấm ra ngoài, bấm nút lịch),
  và ngay trước khi lịch mở. Chữ không đổi so với lần hiển thị trước → không làm gì. Đang gõ: không kiểm, không đổi lỗi, không
  đổi `value`.

| Chữ gõ khi chốt | `value` | ô hiển thị | lỗi | `change` |
|---|---|---|---|---|
| rỗng, không `required` | xoá | placeholder | xoá | `{ value: '', dbValue: '' }` nếu trước đó có giá trị (như nút xoá) |
| rỗng, `required` | xoá | placeholder | "Vui lòng chọn…" (`valueMissing`) | **không** |
| hợp lệ, trong `min`–`max` | dạng hiển thị chuẩn | dạng chuẩn | xoá | **một**, nếu khác giá trị cũ **và** validity của element sạch hoàn toàn (kể cả `setCustomValidity()` của site) |
| đọc được, ngoài `min` / `max` | dạng chuẩn (**không** tự kẹp) | dạng chuẩn | "Không được trước / sau …" | **không** |
| không đọc được / ngày không tồn tại (`31/02/1994`) | chữ thô (`badInput`) | chữ thô | "Định dạng … không hợp lệ" / "Ngày không hợp lệ" | **không** |

- **Lỗi gõ hiện ngay** dưới ô (ghi chú `.td-field-error`, `aria-invalid` + `aria-errormessage` trên **ô gõ**), form invalid nên
  submit bị chặn. Lỗi của site (`error-text` / `setError()`) **thắng**. Lỗi gõ mất khi: chốt hợp lệ / rỗng (trừ `required`),
  lịch ghi giá trị, nút xoá, `setValue()` / `setDBValue()` / attribute `value` đổi từ ngoài, reset form, tắt `editable`, hoặc giá
  trị hết sai (vd. bỏ `required`). Đổi `min` / `max` / `required` / `mode` khi đang có lỗi gõ → lỗi được tính lại theo
  trạng thái mới (message mới, hoặc mất nếu giá trị giờ hợp lệ). Message dùng lại `TdDatetimePicker.messages` (`format*`, `incomplete*`, `date`, `min`, `max`,
  `required*`) — không có message mới.
- **`Escape`** (lịch đóng): trả chữ về giá trị đã chốt, không chốt, không event.
- **Lịch**: nút lịch, `ArrowDown` / `Alt+ArrowDown` trên ô → chốt rồi mở, lịch mở đúng tháng / năm vừa gõ, ngày được chọn
  (chữ không đọc được → mở như giá trị hỏng: hôm nay / `open-at`). Chọn trên lịch ghi như 0.62 (một `change`), ô hiện giá trị
  mới, **focus về ô gõ** (không về nút). Bấm vào ô gõ khi popover đang mở đóng lịch như ở [Bàn phím & trợ năng](../components/datetime-picker.md#bàn-phím--trợ-năng). Popover neo vào
  cả hộp (ô + nút).
- **Sự kiện**: `input` / `change` gốc của ô gõ **không lọt ra** host — công khai chỉ có `change` (CustomEvent có `detail`) của
  element, như 0.62. Listener `change` của site không bao giờ nhận event thiếu `detail`.
- `setValue()` / `setDBValue()` / attribute `value` đổi từ ngoài: ô cập nhật ngay (kể cả khi đang focus — chương trình thắng),
  không `change`. Bật / tắt `editable` lúc chạy: render lại phần ô, giữ giá trị (chữ đang gõ dở và lỗi gõ bỏ), lịch đang mở
  thì đóng, focus theo sang ô mới.
- **Form**: ô gõ **không có `name`** — FormData vẫn một mục, của host (ElementInternals), định dạng `form-value-format` như cũ.
- **PHP**: `td_date('chup_tu', null, ['editable' => true])` / `td_datetime_picker(..., ['editable' => true])` chỉ in thêm
  attribute `editable` trên host. Markup SSR (native input + trigger) **không đổi**; khi JS chạy, element không nhận markup đó
  (khác cấu trúc) mà đi đường "safe render" sẵn có — giữ giá trị native người dùng đã gõ trước khi JS chạy. Hạn chế: nếu người
  dùng đang gõ trong native input đúng lúc JS định nghĩa element thì mất focus (hiếm).
- **Nhãn** (đổi được như mọi label): tên nút lịch `TdDatetimePicker.labels.openCalendar` 'Mở lịch' (datetime),
  `openCalendarDate` / `openCalendarMonth` / `openCalendarYear` 'Chọn ngày' / 'Chọn tháng' / 'Chọn năm'. Placeholder của ô
  = `placeholder` / `labels.placeholder*` như trước.

**Selector cho test (0.63.0):** `.td-dtp--editable` (hộp), `.td-dtp__input` (ô gõ), `.td-dtp__trigger` (vẫn là thứ **mở
lịch** — test bấm nó vẫn chạy), `.td-dtp__trigger--icon`; `.td-cal [data-date]`, `[data-action="confirm"]` không đổi.
Ví dụ (Playwright): `await page.fill('#ngay .td-dtp__input', '15031994'); await page.press('#ngay .td-dtp__input', 'Enter');`.
