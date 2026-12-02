[Tài liệu](../README.md) › [Components](README.md) › Toolbar

# Thanh công cụ — `<td-toolbar>`

Bọc các nút **của site** thành một thanh công cụ đúng chuẩn (WAI-ARIA APG toolbar): `role="toolbar"` + tên, **một** điểm
Tab cho cả thanh, ←/→/Home/End để đi giữa các nút, xuống dòng khi chật, nhóm + vạch ngăn, nút bật/tắt có nền "đang bật".
Dùng cho thanh định dạng của trình soạn thảo (dcms2), thanh lọc, thanh thao tác…

Kit không làm lệnh nào: nút là nút của site, click là click của site. Kit **không** tự đổi `aria-pressed` — trạng thái
bật / tắt do site giữ (trong trình soạn thảo nó theo vùng chọn).

| | |
|---|---|
| Import | `import '@dazzxq/td-components/toolbar'` (class: `import { TdToolbar } from '@dazzxq/td-components'`) |
| Loại | Custom element (nâng cấp markup có sẵn, không `innerHTML`) |
| Form-associated | không |
| Từ phiên bản | 0.133.0 (cần `td.css`) |

## Ví dụ nhanh

```html
<td-toolbar label="Định dạng">
  <div class="td-toolbar__group" role="group" aria-label="Kiểu chữ">
    <button type="button" class="td-btn td-btn--action td-btn--action-sm" aria-pressed="false" aria-label="Đậm">…svg…</button>
    <button type="button" class="td-btn td-btn--action td-btn--action-sm" aria-pressed="false" aria-label="Nghiêng">…svg…</button>
  </div>
  <span class="td-toolbar__sep"></span>
  <td-action-button icon="link" label="Liên kết" size="sm"></td-action-button>
</td-toolbar>
```

```js
import '@dazzxq/td-components/action-button';
import '@dazzxq/td-components/toolbar';
```

## Cách dùng

### 1. Phần tử trong thanh (item)

- Item = control focus được bên trong host, theo thứ tự DOM: `button`, `a[href]`, `input` (không `type="hidden"`),
  `select`, `textarea`, `[role="button"]`. [`<td-button>`](button.md) / [`<td-action-button>`](action-button.md)
  được tính qua `<button>` chúng tạo ra. Lồng sâu (trong nhóm, trong `div` của site) vẫn được tính.
- **Bỏ qua**: `disabled` (native, kể cả trong `<fieldset disabled>`), nằm dưới `[hidden]` / `[inert]`, nằm trong một
  `<td-toolbar>` lồng bên trong (thanh đó tự quản item của nó).
- `aria-disabled="true"` **vẫn là item** (focus được, theo khuyến nghị APG); bấm có chạy hay không là việc của site.
- Ẩn item thì dùng `hidden` (hoặc `disabled`). Class làm `display: none` **không** được thấy (kit không đọc layout).

### 2. Bàn phím (roving tabindex)

- Cả thanh là **một** điểm Tab: đúng một item có `tabindex="0"` (mặc định item đầu; sau đó là item focus gần nhất — bấm
  chuột cũng tính), các item khác `tabindex="-1"`.
- **→** item sau, **←** item trước (vòng tròn: cuối → đầu), **Home** đầu, **End** cuối.
- **↑/↓ không dùng** (nút mở [menu](menu.md) trong thanh dùng ↓ để mở menu). Mũi tên theo hướng vật lý.
- Đang ở ô gõ chữ (`input` dạng chữ / số / range, `textarea`, `select`, `contenteditable`): mũi tên thuộc về ô đó.
  Giữ Alt / Ctrl / Meta, hoặc listener của site đã `preventDefault()` → kit bỏ qua.
- Item thêm / bớt / khoá / ẩn sau này được theo dõi (MutationObserver, chậm một microtask). Item đang giữ điểm Tab biến
  mất → điểm Tab sang item đang ở vị trí đó (hết thì item cuối). `tabindex` gốc của item được trả lại khi nó rời thanh
  hoặc thanh bị gỡ khỏi DOM.

### 3. Xuống dòng, nhóm, vạch ngăn

- Chật thì thanh **xuống dòng** (bản này **không** có menu tràn "…"). Không JS / trước khi nâng cấp vẫn xuống dòng
  (luật CSS đặt trên tag); chỉ role, tên và một-điểm-Tab cần JS (trang server tự in `role="toolbar"` + `aria-label`
  được).
- `.td-toolbar__group` (site thêm `role="group"` + `aria-label`): cả nhóm xuống dòng **cùng nhau** khi còn vừa một
  dòng; rộng hơn cả thanh thì tự xuống dòng bên trong.
- `.td-toolbar__sep`: vạch dọc 1px; kit đặt `role="separator"` + `aria-orientation="vertical"` nếu chưa có. Vạch rơi
  vào đầu / cuối một dòng sau khi xuống dòng vẫn hiện (chấp nhận, kit không đo layout).

### 4. Nút bật / tắt

`.td-btn--action` trong thanh có `aria-pressed="true"` nhận nền "đang bật" (`--td-toolbar-on-bg`). Site đổi
`aria-pressed`:

```js
// bật / tắt độc lập (Đậm, Nghiêng…) — trong trình soạn thảo: tính lại từ vùng chọn sau mỗi lần đổi
bold.addEventListener('click', () => {
  editor.toggleBold();
  bold.setAttribute('aria-pressed', editor.isBold() ? 'true' : 'false');
});

// chọn một (Căn lề): đúng một nút "true", các nút còn lại "false"
alignGroup.addEventListener('click', (e) => {
  const b = e.target.closest('button[aria-pressed]');
  if (!b) return;
  for (const o of alignGroup.querySelectorAll('button[aria-pressed]')) {
    o.setAttribute('aria-pressed', o === b ? 'true' : 'false');
  }
  editor.align(b.dataset.align);
});
```

### 5. Công thức: thanh của trình soạn thảo

- Giữ focus trong vùng soạn thảo khi bấm nút: `toolbar.addEventListener('mousedown', (e) => { if (e.target.closest('button')) e.preventDefault(); })`
  (bàn phím vẫn đi vào thanh bằng Tab như thường).
- Trình soạn thảo chỉ đọc → site đặt `disabled` cho các nút (thanh không có attribute `disabled` riêng).
- Nhãn hiện khi rê: `data-tooltip` trên nút ([tooltip](tooltip.md)); tên cho trình đọc màn hình: `aria-label`.

## Attribute

| Attribute | Kiểu | Mặc định | Mô tả |
|---|---|---|---|
| `label` | string | — | Tên thanh (`aria-label` trên host). Không có `label`: giữ `aria-label` / `aria-labelledby` của site; không có gì → `TdToolbar.labels.toolbar`. `aria-label` của site bị `label` thay sẽ được trả lại khi bỏ `label`. |

## Property & method

| Tên | Kiểu | Mô tả |
|---|---|---|
| `label` | string | Phản chiếu attribute. |
| `refresh()` | `() => void` | Đọc lại tên và item ngay (không chờ microtask của observer; ghi lại tên mặc định sau khi đổi `TdToolbar.labels`). |
| `TdToolbar.labels` | `{ toolbar }` | `'Thanh công cụ'`. Dịch trước khi nâng cấp. |

Không có event riêng.

## Tuỳ biến giao diện

| Token | Mặc định | Ghi chú |
|---|---|---|
| `--td-toolbar-gap` | `4px` | Khoảng cách giữa item / nhóm (= `.td-action-group`) |
| `--td-toolbar-gap-coarse` | `8px` | Khoảng cách khi `(pointer: coarse)` (nút action là ô 44 × 44 thật) |
| `--td-toolbar-sep-color` | `--td-color-border` | Màu vạch ngăn |
| `--td-toolbar-on-bg` | `--td-color-hover-strong` | Nền nút đang bật |
| `--td-toolbar-on-fg` | `--td-color-text` | Icon nút đang bật |

Thanh không có nền / viền / bóng riêng (minimal surfaces): site đặt nó trong khung của mình. Hover, hình nhấn, cỡ cảm ứng
là của nút ([action button](action-button.md)). Forced colours: nút đang bật dùng `Highlight`.

## Cấu trúc DOM & class

```html
<td-toolbar label="Định dạng" role="toolbar" aria-label="Định dạng">
  <div class="td-toolbar__group" role="group" aria-label="Kiểu chữ">
    <button class="td-btn td-btn--action td-btn--action-sm" aria-pressed="true" tabindex="0">…</button>
    <button class="td-btn td-btn--action td-btn--action-sm" aria-pressed="false" tabindex="-1">…</button>
  </div>
  <span class="td-toolbar__sep" role="separator" aria-orientation="vertical"></span>
  <td-action-button …><button class="td-btn td-btn--action …" tabindex="-1">…</button></td-action-button>
</td-toolbar>
```

## Giới hạn

- Không có menu tràn "…" (chỉ xuống dòng) — có thể thêm ở bản sau nếu cần.
- Không có thanh dọc (`aria-orientation="vertical"`), không ↑/↓.
- `<td-rich-text>` của kit vẫn dùng thanh riêng của nó (chưa chuyển sang `<td-toolbar>`).
