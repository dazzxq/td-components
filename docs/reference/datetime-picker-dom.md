[Tài liệu](../README.md) › [Tham chiếu](README.md) › Datetime picker: cấu trúc DOM và class

# Datetime picker: cấu trúc DOM và class

Hợp đồng DOM và class ổn định của [`<td-datetime-picker>`](../components/datetime-picker.md). Attribute, property, event, hook, token: [trang `td-datetime-picker`](../components/datetime-picker.md).

<a id="datetime-picker-dom"></a>

## Cấu trúc DOM & class

```html
<td-datetime-picker id="{host}">
  <div class="td-dtp" data-state="closed|open">
    <label class="td-field__label" id="{host}-label" for="{host}-trigger">Hẹn giờ<span class="td-field__required" aria-hidden="true"> *</span></label>
    <button type="button" class="td-dtp__trigger" id="{host}-trigger" role="combobox" aria-haspopup="dialog"
            aria-expanded="false" [aria-controls="{dialog-id}" khi mở] [aria-required] [aria-invalid]>
      <span class="td-dtp__value" [data-placeholder]>15/06/2026 - 10:30</span>
      <span class="td-dtp__icon" data-td-icon="calendar" aria-hidden="true"><svg class="td-icon td-icon--m" data-icon="calendar" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M8 2v4"/><path d="M16 2v4"/><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M3 10h18"/></svg></span>
    </button>
    <!-- 0.59.0, chỉ khi clearable (gốc thêm class td-dtp--clearable): -->
    [<button type="button" class="td-dtp__clear" aria-label="Xoá ngày" [hidden]><span class="td-dtp__clear-icon" data-td-icon="close" data-td-icon-size="s" aria-hidden="true">svg</span></button>]
  </div>
  <span class="td-field-error" id="{host}-error" data-for="{host}">…</span>   <!-- chỉ khi có lỗi -->
</td-datetime-picker>
```

0.63.0 `editable` (máy tính; cảm ứng: ô `readonly inputmode="none"`) — trigger thành nút icon, thêm ô gõ:

```html
<div class="td-dtp td-dtp--editable [td-dtp--clearable]" data-state="closed|open">
  <label class="td-field__label" id="{host}-label" for="{host}-input">Chụp từ</label>
  <input type="text" class="td-dtp__input" id="{host}-input" role="combobox" aria-haspopup="dialog" aria-expanded="false"
         aria-autocomplete="none" autocomplete="off" spellcheck="false" placeholder="dd/mm/yyyy" value="15/03/1994"
         [aria-controls khi mở] [aria-required] [aria-invalid] [aria-errormessage] [aria-describedby] [disabled]>
  <button type="button" class="td-dtp__trigger td-dtp__trigger--icon" id="{host}-trigger" aria-label="Chọn ngày"
          aria-haspopup="dialog" aria-expanded="false" [disabled]><span class="td-dtp__icon" data-td-icon="calendar" aria-hidden="true">svg</span></button>
  [button.td-dtp__clear …]   <!-- như trên -->
</div>
```

Hộp vẽ bằng `::before` của `.td-dtp--editable` (cùng hình trigger 0.62: nền, viền, bo, cao), trạng thái đọc từ các phần:
`:focus-within` (vòng focus — ô gõ không có vòng riêng), `data-state="open"`, `aria-invalid` trên ô gõ (viền đỏ), ô
`disabled`. Màu nền / viền theo token field ở trên; chế độ tương phản cao: viền `CanvasText`, focus `Highlight`, lỗi gạch đứt.

Markup PHP (0.56.0; từ 0.60.0 là `data-td-ssr="datetime-picker@2"` — JS vẫn nhận `@1` của markup in trước 0.60 trong lúc
nâng cấp dần, `@2` không có `min` / `max` ngầm 2000–2099, chỉ `max="9999-12-31"` khi site không đặt `max`) có thêm `input.td-dtp__native` (ô ngày native, `id="{host}-native"`)
giữa nhãn và trigger, nhãn `for="{host}-native"`; trước khi nâng cấp ô native mang hộp của trigger và trigger bị ẩn
(`td-datetime-picker:not(:defined)`); khi nâng cấp component gỡ ô native và trỏ nhãn sang trigger.

Lịch (0.60.0). `{p}` = `{host}-dtp{n}`, `n` tăng mỗi lần mở. Cây này là `div.td-dtp-pop` ở popover (gắn ở `<body>`, kèm
`role="dialog"`, `aria-label`, `td-glass-surface td-glass-surface--strong`) và là thân TdModal ở sheet (`td-dtp-pop--sheet`):

```html
<div class="td-dtp-pop" id="{p}-pop" data-mode="datetime|date|month|year" role="dialog" aria-label="Chọn ngày" data-state="open" data-placement="bottom|top">
  <div class="td-dtp-pop__scroll">                                   <!-- vùng cuộn duy nhất của popover -->
    <div class="td-cal" data-view="days|months|years">
      <div class="td-cal__head">
        <button type="button" class="td-cal__nav" data-dir="prev" aria-label="Tháng trước" [aria-disabled="true"]>…</button>
        <div class="td-cal__titles">
          <button type="button" class="td-cal__title" data-pick="month" aria-label="Tháng 6, chọn tháng" aria-pressed="false">Tháng 6</button>
          <button type="button" class="td-cal__title" data-pick="year" aria-label="2026, chọn năm" aria-pressed="false">2026</button>
          <span class="td-cal__heading" hidden>…</span>              <!-- chỉ ở mode year: tiêu đề không phải nút -->
        </div>
        <button type="button" class="td-cal__nav" data-dir="next" …>…</button>
      </div>
      <p class="td-sr-only td-cal__live" id="{p}-live" aria-live="polite">Tháng 6 năm 2026</p>
      <div class="td-cal__days">
        <table class="td-cal__grid" role="grid" aria-labelledby="{p}-live">
          <thead><tr><th class="td-cal__weekday" scope="col" abbr="Thứ Hai" aria-label="Thứ Hai">T2</th> … ×7</tr></thead>
          <tbody><tr>
            <td class="td-cal__day" role="gridcell" data-date="2026-06-15" tabindex="0" aria-selected="true" aria-current="date"
                aria-label="Thứ Hai, 15 tháng 6 năm 2026, hôm nay" [aria-disabled="true"] [data-outside]>15</td> … ×7 × 6 tuần
          </tr></tbody>
        </table>
      </div>
      <div class="td-cal__cells" data-kind="months" role="grid" hidden> <!-- 4 × 3 -->
        <div class="td-cal__row" role="row"><div class="td-cal__cell" role="gridcell" data-month="1" tabindex="-1" aria-selected="false">Tháng 1</div> …</div>
      </div>
      <div class="td-cal__cells" data-kind="years" role="grid" hidden>   <!-- 4 × 3, 12 năm một trang -->
        <div class="td-cal__row" role="row"><div class="td-cal__cell" role="gridcell" data-year="2017" …>2017</div> …</div>
      </div>
    </div>
    <!-- chỉ mode datetime (0.61.0): màn giờ `div.td-time-step[hidden]` = [button.td-cal__nav.td-time-step__back[data-action=back] + p.td-time-step__heading] + : -->
    <div class="td-dtp-pop__time" role="group" aria-labelledby="{p}-time">
      <p class="td-sr-only" id="{p}-time">Giờ</p>
      <div class="td-dtp-pop__wheels">
        <div class="td-dtp-wheel"><div class="td-dtp-wheel__list" role="listbox" id="{p}-hour" aria-label="Giờ" tabindex="0" data-part="hour"
             aria-activedescendant="{p}-hour-10"><div class="td-dtp-wheel__option" role="option" id="{p}-hour-10" aria-selected="true" data-value="10">10</div> …</div></div>
        <span class="td-dtp-wheel__sep" aria-hidden="true">:</span>
        <div class="td-dtp-wheel"><!-- minute --></div>
      </div>
    </div>
    <p class="td-dtp-pop__error" id="{p}-error" role="alert" hidden></p>   <!-- chỉ datetime -->
  </div>
  <div class="td-dtp-pop__actions">                                    <!-- popover: hàng nút ngoài vùng cuộn; sheet (0.61.0): CÙNG các nút `data-action` ở chân TdModal -->
    <button type="button" class="td-btn td-btn--secondary td-btn--sm" data-action="today|now">…</button>   <!-- date/month/year: một nút `today` (Hôm nay · Tháng này · Năm nay); datetime: `today` "Hôm nay" (màn ngày) + `now` "Bây giờ" (màn giờ) -->
    <button type="button" class="td-btn td-btn--primary td-btn--sm" data-action="confirm">Chọn</button>    <!-- chỉ datetime, chỉ hiện ở màn giờ -->
  </div>
</div>
```

| Ở đâu | Attribute trạng thái |
|---|---|
| `.td-dtp` | `data-state="open|closed"` |
| `.td-dtp__trigger` | `aria-expanded`, `aria-controls` (khi mở: id thật của hộp thoại — popover: `{host}-dtp{n}-pop`; sheet: id của TdModal), `:disabled`, `aria-invalid="true"` |
| `.td-dtp__value` | `data-placeholder` khi trống |
| `.td-cal` | `data-view="days|months|years"` |
| ô ngày / tháng / năm | `aria-selected`, `aria-current="date"` (hôm nay, chỉ ô ngày), `aria-disabled="true"`, `data-outside`, `tabindex` (đúng **một** ô `0`) |
| `.td-cal__nav` | `aria-disabled="true"` khi kỳ bên cạnh nằm ngoài khoảng (không dùng `disabled`: focus ở lại) |
| `.td-cal__title` | `aria-pressed` (nút tháng ở lưới tháng, nút năm ở lưới năm) |
| `.td-dtp-pop__error` | `[hidden]` khi không có lỗi |
| `.td-dtp-wheel__option` | `aria-selected="true"` |

Class `.td-dtp-panel*` (hộp thoại ba ô số) **đã gỡ hẳn** (0.61.0; `<td-datetime-range>` cũng dùng lịch). Selector ổn định cho test: bảng ở [mục 10](../components/datetime-picker.md#10-lịch-0600).

JS không ghi style nào; bánh xe cuộn bằng `scrollTo`, dùng CSS scroll-snap.
