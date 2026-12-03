[Tài liệu](../README.md) › [Tham chiếu](README.md) › Dropdown: cấu trúc DOM và class

# Dropdown: cấu trúc DOM và class

Hợp đồng DOM và class ổn định của [`<td-dropdown>`](../components/dropdown.md). Attribute, property, event, hook, token: [trang `td-dropdown`](../components/dropdown.md).

<a id="td-dropdown-dom"></a>

<a id="td-dropdown-dom"></a>
## Cấu trúc DOM & class

```html
<td-dropdown id="{host}">
  <div class="td-dropdown" data-state="closed|open">
    <label class="td-field__label" id="{host}-label" for="{host}-trigger">Nhãn<span class="td-field__required" aria-hidden="true"> *</span></label>
    <button type="button" class="td-dropdown__trigger" id="{host}-trigger" role="combobox" aria-haspopup="listbox"
            aria-expanded="false" aria-controls="{host}-listbox" [aria-activedescendant] [aria-required] [aria-invalid]>
      <span class="td-dropdown__value" [data-placeholder]>Hà Nội</span>
      <span class="td-dropdown__arrow" data-td-icon="down" aria-hidden="true"><svg class="td-icon td-icon--m" data-icon="down" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="m6 9 6 6 6-6"/></svg></span>
    </button>
  </div>
  <span class="td-field-error" id="{host}-error" data-for="{host}">…</span>   <!-- chỉ khi có lỗi -->
</td-dropdown>

<!-- Con trực tiếp của <body>, tồn tại suốt khi host còn trong DOM -->
<div class="td-dropdown__menu td-glass-surface td-glass-surface--strong" id="{host}-menu" hidden
     data-state="closed|open" data-placement="bottom|top">
  <div class="td-dropdown__search-wrap">
    <input type="text" class="td-dropdown__search" aria-label="{labels.search}" placeholder="{labels.search}..."
           aria-autocomplete="list" aria-controls="{host}-listbox">
  </div>
  <p class="td-dropdown__empty" role="status">Không tìm thấy kết quả</p>
  <div class="td-dropdown__options" role="listbox" id="{host}-listbox" aria-labelledby="{host}-label">
    <div class="td-dropdown__scroller" role="presentation">           <!-- vùng cuộn (nhận max-height) -->
      <div class="td-dropdown__option td-dropdown__option--clear" role="option" id="{host}-opt-clear"
           aria-selected="false" data-value="__CLEAR__" data-nav="0"><span class="td-dropdown__option-label">Không chọn</span></div>
      <div class="td-dropdown__option" role="option" id="{host}-opt-0" aria-selected="true" data-value="hn"
           data-index="0" data-nav="1" [data-active]>
        <span class="td-dropdown__option-label">Hà Nội</span>
        <span class="td-dropdown__check" data-td-icon="check" aria-hidden="true">…</span>
      </div>
    </div>
    <!-- chỉ khi có create-label: con cuối của listbox, ngoài vùng cuộn -->
    <div class="td-dropdown__option td-dropdown__option--create" role="option" id="{host}-opt-create"
         aria-selected="false" data-nav="2">
      <span class="td-dropdown__create-icon" data-td-icon="plus" aria-hidden="true">…</span>
      <span class="td-dropdown__option-label">Thêm film mới</span>
    </div>
  </div>
</div>
```

Từ 0.84.0, khi option dùng trường mới (xem [mục 1b](dropdown-options-rich.md#1b-dòng-giàu-thông-tin-và-nhóm-0840)):

```html
<!-- trigger: option đã chọn có icon (tắt bằng trigger-icon="none") -->
<span class="td-dropdown__value"><span class="td-dropdown__value-icon" data-td-icon="{icon}" aria-hidden="true">…</span>Kho Hà Nội</span>

<!-- 0.134.0: renderValue trả nội dung (phần đầu trigger giữ nguyên) -->
<span class="td-dropdown__value">[đầu trigger]<span class="td-dropdown__value-render" aria-hidden="true">{Node / chữ của site}</span><span class="td-sr-only">Mới</span></span>

<!-- 0.95.0: option đã chọn có image (tắt bằng trigger-icon="none") -->
<span class="td-dropdown__value"><img class="td-dropdown__value-image" src="{image}" alt="" width="20" height="20" decoding="async">Lễ hội 2026</span>

<!-- 0.95.0: dòng có image — ảnh thay ô icon / chấm màu, phần còn lại như dòng giàu thông tin -->
<div class="td-dropdown__option td-dropdown__option--rich" role="option" …>
  <img class="td-dropdown__image" src="{image}" alt="" width="32" height="32" loading="lazy" decoding="async">
  <span class="td-dropdown__text">…</span>
</div>

<!-- vùng trạng thái khi đang gõ và có kết quả: ẩn với mắt, chỉ trình đọc màn hình đọc -->
<p class="td-dropdown__empty" role="status" data-count>12 kết quả</p>

<!-- trong .td-dropdown__scroller: một nhóm (chỉ khi đã gán groups) -->
<div class="td-dropdown__group" role="group" aria-labelledby="{host}-grp-0">
  <div class="td-dropdown__group-label" role="presentation" id="{host}-grp-0">Kho hàng</div>
  <div class="td-dropdown__option td-dropdown__option--rich" role="option" id="{host}-opt-0" aria-selected="false"
       aria-labelledby="{host}-opt-0-label" aria-describedby="{host}-opt-0-desc {host}-opt-0-meta" data-value data-index data-nav>
    <span class="td-dropdown__icon" data-tone="success" data-td-icon="archive" aria-hidden="true">…</span>
    <span class="td-dropdown__text">
      <span class="td-dropdown__option-label" id="{host}-opt-0-label">Kho Hà Nội</span>
      <span class="td-dropdown__desc" id="{host}-opt-0-desc"><span class="td-dropdown__desc-text">Cầu Giấy</span><span class="td-dropdown__status" data-tone="success"><span class="td-dropdown__status-dot" aria-hidden="true"></span>Đang mở</span></span>
    </span>
    <span class="td-dropdown__meta" id="{host}-opt-0-meta">128 SP</span>
  </div>
</div>
<!-- option không thuộc nhóm nào: con trực tiếp của .td-dropdown__scroller, sau các nhóm -->
```

Từ 0.85.0 (`trigger-meta` ở cả hai chế độ; còn lại chỉ ở `mode="action"`, [mục 11](../components/dropdown.md#11-chế-độ-chọn-để-thêm-modeaction-0850)):

```html
<button type="button" class="td-dropdown__trigger" id="{host}-trigger" role="combobox" … aria-describedby="{host}-trigger-meta">
  <span class="td-dropdown__value" data-action><span class="td-dropdown__value-icon" data-td-icon="plus" aria-hidden="true">…</span>Thêm mẫu khuyến mãi</span>
  <span class="td-dropdown__trigger-meta" id="{host}-trigger-meta">4/10</span>
  <span class="td-dropdown__arrow" data-td-icon="down" aria-hidden="true">…</span>
</button>
<!-- sau khối .td-dropdown, trong host: vùng thông báo ẩn với mắt -->
<span class="td-sr-only td-dropdown__live" aria-live="polite" aria-atomic="true">Đã chọn Tặng ốp lưng</span>
```

Từ 0.86.0, khi `load` lỗi, nút nạp lại nằm ngay sau dòng trạng thái (không bao giờ nhận focus):

```html
<p class="td-dropdown__empty" role="status">Không tải được</p>
<button type="button" class="td-dropdown__retry" tabindex="-1">Thử lại</button>
<div class="td-dropdown__options" role="listbox" id="{host}-listbox">…</div>
```

**0.22.0 đổi cấu trúc menu:** `.td-dropdown__options` (listbox) **không còn cuộn** — vùng cuộn và `max-height` chuyển
sang `.td-dropdown__scroller` bên trong; dòng `.td-dropdown__empty` chuyển lên **trước** listbox. CSS của site nhắm
`.td-dropdown__options` để đổi chiều cao / thanh cuộn → đổi sang `.td-dropdown__scroller`. Mỗi dòng mang `data-nav`
(chỉ số trong mô hình điều hướng).

Trạng thái dùng để style (không có class JS bật/tắt):

| Ở đâu | Attribute trạng thái |
|---|---|
| `.td-dropdown` | `data-state="open|closed"` |
| `.td-dropdown__trigger` | `aria-expanded`, `:disabled`, `aria-invalid="true"` |
| `.td-dropdown__value` | `data-placeholder` khi chưa chọn; `data-action` ở `mode="action"` (0.85.0) |
| `.td-dropdown__options` | `aria-busy="true"` khi `load` đang chạy (0.86.0) |
| `.td-dropdown__scroller` | `data-many` khi hơn 200 option đang hiện (0.86.0, `content-visibility: auto` cho từng dòng) |
| `.td-dropdown__menu` | `[hidden]`, `data-state`, `data-placement="top|bottom"`, `data-load="loading|error"` khi `load` đang chạy / lỗi (0.86.0) |
| `.td-dropdown__option` | `aria-selected="true"` (đã chọn), `data-active` (đang trỏ bằng phím/chuột), `aria-disabled="true"` (option vô hiệu hoá, 0.17.0) |

JS chỉ ghi toạ độ/độ rộng menu và `max-height` của vùng cuộn (`.td-dropdown__scroller`) qua CSSOM. Host không có `id` sẽ được gán tự động
(`td-td-dropdown-N`).
