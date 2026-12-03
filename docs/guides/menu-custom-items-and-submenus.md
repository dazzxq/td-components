[Tài liệu](../README.md) › [Hướng dẫn](README.md) › Menu: mục tuỳ biến và menu con

# Menu: mục tuỳ biến và menu con

Công thức mục `custom` và menu con cho [`TdMenu`](../components/menu.md). Tra cứu attribute, property, method, event, hook, token: [trang chuẩn](../components/menu.md).

<a id="td-menu-custom-1"></a>
## 7. Mục tuỳ biến — `type: 'custom'` (0.53.0)

Menu chứa được **nội dung bất kỳ** do bạn dựng: thanh chọn [`td-choice-group variant="segmented"`](../components/choice-group.md),
[`td-tabs`](../components/tabs.md), một công tắc, một form nhỏ, khối thông tin (avatar + email)… Kit không có item cứng kiểu
`segmented` / `theme`: bạn trả về một **Element**, kit đặt nó vào một hàng của menu.

```js
{
  type: 'custom',                       // bắt buộc
  render(ctx) { return element; },      // bắt buộc: Element MỚI, chưa gắn vào trang — hoặc null (không có hàng)
  label: 'Giao diện',                   // tuỳ chọn: caption hiển thị (TEXT) + tên của hàng (role="group")
  id: 'theme',                          // tuỳ chọn: data-item="theme" trên hàng
  order: 500, when: (ctx) => true,      // như mọi item (registry / ẩn hiện)
}
```

`render(ctx)` được gọi **mỗi lần mở** (giống danh sách dạng hàm: luôn đọc trạng thái hiện tại), với:

```text
ctx = {
  ...opts.ctx, ...data-td-menu-*,   // như ctx của menu (mục 6)
  anchor, name,
  item,                             // object item của bạn (không bị sửa)
  close(),                          // đóng menu (lý do 'select', focus về trigger); gọi sau khi đã đóng: không làm gì
  signal,                           // AbortSignal — abort khi menu đóng (mọi lý do): gắn listener với { signal }
}
```

`close` / `signal` thắng khoá trùng tên trong `opts.ctx`; `onSelect` / `when` của các mục khác không thấy chúng.

- **Bấm / nhập trong nội dung không đóng menu.** Muốn đóng sau khi chọn → gọi `ctx.close()`.
- **Dọn dẹp:** listener gắn với `{ signal: ctx.signal }` tự gỡ khi menu đóng; `signal` abort khi element **còn** trong
  DOM, trước `onClose`.
- `onSelect`, `href`, `icon`, `hint`, `danger`, `disabled`, `checked` trên item custom bị bỏ qua — nội dung tự lo.

### Chỉ nhận Element (không nhận chuỗi HTML)

| `render` trả / làm | Kết quả |
|---|---|
| `Element` chưa gắn vào trang | Được đặt vào hàng **nguyên trạng** (không clone, không thêm attribute / class / style) |
| `null` / `undefined` | Không có hàng, không cảnh báo (như `when` → `false`) |
| Chuỗi (kể cả HTML) | Bỏ hàng + `console.warn` "…strings are not rendered (no HTML)" — **không bao giờ** thành DOM |
| Số, `DocumentFragment`, Text node, Promise… | Bỏ hàng + `console.warn` "…must return an Element" |
| Element **đang gắn** trong trang | Bỏ hàng + `console.warn` "…must return a detached Element" (đặt vào menu sẽ giật nó khỏi trang) |
| Ném lỗi | Bỏ hàng + `console.warn` "…render() threw — row omitted" (chuỗi cố định, không ghi lỗi) |

Mọi trường hợp bỏ hàng: `ctx.signal` của hàng đó abort ngay. Không còn hàng nào → `open()` trả `null`.

Markup viết sẵn → dùng `<template>` rồi **clone** (không `innerHTML` từ chuỗi):

```html
<template id="tpl-quick-note">
  <form class="quick-note"><td-input-field label="Ghi chú" name="note"></td-input-field>
    <td-button type="submit" variant="primary" size="sm">Lưu</td-button></form>
</template>
```

```js
{ type: 'custom', label: 'Ghi chú nhanh', render: ({ close, signal }) => {
  const form = document.importNode(document.getElementById('tpl-quick-note').content, true).firstElementChild;
  form.addEventListener('submit', (e) => { e.preventDefault(); saveNote(new FormData(form)); close(); }, { signal });
  return form;
} }
```

### Công thức: chuyển theme trong menu tài khoản

Ghép mục custom với [segmented](../components/choice-group.md#công-thức-chuyển-theme-tự-động--sáng--tối) và API theme của kit
(`data-td-theme` trên `<html>` + cookie, [Theming › Light / dark / auto](../customization/theming.md#light--dark--auto)).
Kit không có code theme riêng.

```js
import { TdMenu } from '@dazzxq/td-components/menu';
import '@dazzxq/td-components/choice-group';

const THEMES = [
  { value: 'auto', label: 'Tự động', icon: 'monitor' },
  { value: 'light', label: 'Sáng', icon: 'sun' },
  { value: 'dark', label: 'Tối', icon: 'moon' },
];
const currentTheme = () => {
  const v = document.documentElement.getAttribute('data-td-theme');
  return THEMES.some((t) => t.value === v) ? v : 'auto';
};

TdMenu.bind(profileCard, () => [
  { label: 'Hồ sơ', href: '/profile' },
  { separator: true },
  {
    type: 'custom', id: 'theme', label: 'Giao diện',
    render: ({ signal }) => {
      const g = document.createElement('td-choice-group');
      g.setAttribute('variant', 'segmented');
      g.setAttribute('size', 'sm');
      g.setAttribute('stretch', '');              // 0.53.1: thanh lấp hàng (bố cục một-cho-cả-thanh ở chỗ hẹp)
      g.setAttribute('value', currentTheme());
      g.options = THEMES;                         // không đặt aria-label: hàng đã mang tên "Giao diện"
      g.addEventListener('change', (e) => {
        const v = e.detail.value;                 // 'auto' | 'light' | 'dark'
        // đặt data-td-theme + cookie td_theme: xem theming.md#không-chớp-trắng-no-fouc
      }, { signal });                             // tự gỡ khi menu đóng
      return g;
    },
  },
  { separator: true },
  { label: 'Đăng xuất', icon: 'log-out', danger: true, onSelect: logout },
], { label: 'Tài khoản' });
```

- Đổi theme **không** đóng menu (người dùng thấy ngay kết quả); muốn đóng → `ctx.close()` trong `change`.
- Lần vẽ đầu đúng theme nhờ PHP in `data-td-theme` từ cookie đã whitelist + `theme-boot.js` (công thức ở
  [choice-group](../components/choice-group.md#công-thức-chuyển-theme-tự-động--sáng--tối)); menu chỉ đổi attribute + cookie.
- `label` của item **hoặc** tên của widget, không cả hai (tránh trình đọc màn hình đọc "Giao diện" hai lần).

### Menu panel: ngữ nghĩa và bàn phím

Một menu có hàng custom **không còn là `role="menu"` thuần** (ARIA không cho radio / ô nhập nằm trong menu). Kit chuyển
popup thành **menu panel** ([ADR 0026](../internal/decisions/0026-menu-panel-custom-rows.md)): hộp thoại không modal
(`role="dialog"`, tên = trigger / `label`), các mục thường nằm trong khúc `role="menu"` (giữ nguyên vai trò, `aria-checked`,
type-ahead), hàng custom là nhóm có tên. Trình đọc màn hình: "Tài khoản, hộp thoại" → "Hồ sơ, mục menu" → "Giao diện,
nhóm, Sáng, nút radio, đã chọn". Menu **không** có hàng custom giữ đúng markup và hành vi cũ.

| Phím | Trên mục thường | Trong nội dung custom |
|---|---|---|
| `↑` / `↓` | Hàng trước / sau (vòng lại). Hàng custom = **một điểm dừng**: vào ở control đầu (↓) / cuối (↑); nhóm radio vào ở radio đang chọn; hàng không có gì focus được (khối tĩnh) bị bỏ qua | Rời hàng — **trừ** control tự dùng ↑ ↓: ô chữ, `number`, `range`, `select`, `textarea`, `contenteditable`, `role` slider / spinbutton / listbox / combobox / textbox / tree / treegrid / grid, và mọi thứ trong `[data-td-menu-keys="content"]` |
| `←` `→` `Home` `End` `Enter` `Space`, gõ chữ | Như menu thường (Home / End, kích hoạt, type-ahead — bỏ qua hàng custom) | Của nội dung (segmented ← → đổi chọn ngay; td-tabs ← → Home End) |
| `Tab` / `Shift+Tab` | Điểm dừng kế / trước: **mỗi mục thường** + **mọi** control của hàng custom, theo thứ tự; qua mép → đóng, focus đi tiếp từ trigger (như menu thường) | như cột bên |
| `Escape` | Đóng, focus trigger | **Luôn đóng** (kể cả trong ô nhập), focus trigger. Popup con đang mở (dropdown) → Escape đầu đóng popup con |

- Bấm chuột / chạm vào control trong hàng: focus theo control đó ở mọi trình duyệt (Safari không tự focus radio / nút
  khi bấm — kit bù). Bấm vào caption / chữ tĩnh → focus panel (↓ đi tiếp được).
- Popup mở từ nội dung (`td-dropdown`, color picker…) được coi là bên trong panel: bấm trong danh sách của nó không đóng
  panel; panel đóng thì popup con đóng trước. Mở **`TdMenu` khác** từ nội dung sẽ đóng panel (một menu một lúc).
- Nội dung lớn lên / co lại (td-tabs đổi nội dung) → panel tự đặt lại vị trí.

<a id="td-menu-custom-2"></a>
## 8. Menu con — `items` (0.118.0)

Thêm `items` vào một mục → mục đó thành **mục cha**: có mũi tên `›` ở cuối và mở một menu con. Menu con thuộc **cùng
phiên** với menu gốc (vẫn "một menu một lúc"), không phải một `TdMenu.open()` thứ hai
([ADR 0046](../internal/decisions/0046-menu-submenu.md)).

```js
TdMenu.bind(button, (ctx) => [
  { label: 'Sửa', icon: 'pencil', onSelect: edit },
  { label: 'Chuyển sang', icon: 'folder', items: albums.map((a) => ({
    label: a.title, onSelect: () => moveTo(a.id), when: () => a.id !== ctx.albumId,
  })) },
  { separator: true },
  { label: 'Xoá', danger: true, onSelect: remove },
], { ctx: { albumId } });
```

**Chỉ một cấp.** Apple Human Interface Guidelines ([Menus](https://developer.apple.com/design/human-interface-guidelines/menus),
[Context menus](https://developer.apple.com/design/human-interface-guidelines/context-menus)) và hướng dẫn UX của Windows
([Menus](https://learn.microsoft.com/en-us/windows/win32/uxguide/cmd-menus)) đều khuyên giữ menu con ở một cấp: menu lồng
sâu khó với tới bằng chuột, khó dò và khó nhớ. `items` bên trong một mục con bị bỏ qua (cảnh báo một lần, mục vẫn là mục
thường). Cần nhiều cấp hơn (cây thư mục, danh mục nhiều tầng) → mở một hộp thoại chọn ([`TdModal`](../components/modal.md) kèm cây
hoặc danh sách có tìm kiếm) thay vì menu.

| Quy tắc | Chi tiết |
|---|---|
| Mục cha | Chỉ mở menu con: `onSelect` / `onClick` / `href` / `newTab` / `download` / `type: 'checkbox' \| 'radio'` / `checked` bị bỏ qua (**một** cảnh báo). Vẫn có `icon`, `hint`, `danger`, `disabled`, `id`, `when`, `order` |
| Mục con | Như mục gốc: `onSelect`, `href` (cùng chính sách URL), `download`, checkbox, radio (nhóm radio chỉ tính trong menu con), `disabled`, `hint`, `danger`, `when(ctx)` với cùng `ctx`. `type: 'custom'` trong menu con bị bỏ (cảnh báo) |
| Menu con rỗng | Mọi mục con bị ẩn / không hợp lệ → **mục cha bị bỏ**, separator quanh nó tự gộp |
| `type: 'custom'` + `items` | Vẫn là hàng custom, `items` bị bỏ (cảnh báo) |
| Registry | Mục `define` / `register` làm mục cha được |
| Chọn mục con | Như chọn mục gốc: đóng **cả cây** (`onClose('select')`), focus trigger, rồi gọi `onSelect(ctx)` — `ctx` giống hệt mục gốc (không có trường `parent`). Checkbox con: bật / tắt tại chỗ, cây vẫn mở |
| Menu không có `items` | Markup, id, focus, listener giữ nguyên như 0.117.0 |

**Hai kiểu hiển thị**, chọn lúc mở menu con:

- **Flyout** (chuột / trackpad, màn ≥ 480px): menu con nằm sát cạnh menu gốc, phía cuối dòng (bên phải ở LTR) nếu vừa,
  không thì phía đầu dòng, không bên nào vừa thì bên rộng hơn và kẹp vào viewport (lề 8px, có thể đè menu gốc). Mục con
  đầu tiên thẳng hàng với mục cha; sát đáy màn thì đẩy lên. Cao tối đa `min(448px, viewport − 16px)`, dài hơn thì cuộn.
  Rê chuột lên mục cha **dừng ~120ms** thì mở (lướt qua thì không). Đi chéo từ mục cha sang menu con qua các mục khác
  không làm đóng nhờ **tam giác an toàn** (ân hạn 300ms). Rê sang mục khác thẳng → menu con đóng; rê ra khoảng trống →
  menu con vẫn mở. Bấm mục cha → mở ngay và focus mục con đầu. Mục cha đang mở giữ nền đậm (`aria-expanded="true"`).
- **Drill-down** (màn < 480px, hoặc thiết bị cảm ứng không có con trỏ mịn — kể cả iPad ngang): menu con **thay** menu gốc
  tại chỗ (cùng vị trí, cùng bề rộng, cao tối đa như menu gốc và không đè trigger), hàng đầu là `‹ {nhãn mục cha}` để quay
  lại (tên truy cập "Quay lại: {nhãn}", tiền tố từ `TdMenu.labels.back`). Không có logic hover.

Kiểu hiển thị không đổi khi đổi cỡ cửa sổ lúc menu con đang mở (đóng mở lại để đổi). Menu con đi theo menu gốc khi cuộn /
đổi cỡ; mục cha bị cuộn khuất trong menu gốc → chỉ menu con đóng.
