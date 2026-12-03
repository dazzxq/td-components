[Tài liệu](../README.md) › [Hướng dẫn](README.md) › Dropdown: menu trong shadow root (portal)

# Dropdown: menu trong shadow root (portal)

Công thức đặt menu của [`<td-dropdown>`](../components/dropdown.md) vào shadow root (`portal="local"` / `portalRoot`). Tra cứu attribute / property / event: [trang Dropdown](../components/dropdown.md).

<a id="td-dropdown-portal-14"></a>
## 14. Menu trong shadow root (`portal="local"` / `portalRoot`, 0.121.0)

Mặc định menu là con của `document.body` (thoát `overflow` / `transform` của khung chứa). Khi dropdown nằm trong một
**shadow root** (ví dụ UI của userscript trong shadow root closed trên trang lạ), menu ở `<body>` là chỗ script của
trang chạm được (giả `input` vào ô tìm, `.click()` option). Bật tuỳ chọn để menu nằm ngay trong shadow root đó:

> **Đây là đóng gói DOM, không phải biện pháp bảo mật.** `portal="local"` giữ menu khỏi các truy vấn ở cấp document
> (`document.querySelector…`) và khỏi script chỉ duyệt light DOM. Nó **không** cô lập được script của trang khi trang và
> userscript chạy chung một JS realm: trang có thể bọc `Element.prototype.attachShadow` trước khi userscript chạy để giữ
> lại cả root closed, hoặc vá prototype của kit. Cần cô lập thật thì chạy trong một **isolated world**: content script
> của extension, hoặc sandbox của trình quản lý userscript (ví dụ một `@grant` khác `none`).

```js
const shell = document.createElement('div');
document.body.append(shell);
const root = shell.attachShadow({ mode: 'closed' }); // giữ tham chiếu `root` ở phía mình
const css = document.createElement('link');
css.rel = 'stylesheet';
css.href = TD_CSS_URL;   // kit KHÔNG tự chèn stylesheet: tự nạp td.css vào shadow root
root.append(css);

const dd = document.createElement('td-dropdown');
dd.setAttribute('aria-label', 'Chuyên mục');
dd.setAttribute('portal', 'local');   // menu = con của `root`, không phải của <body>
dd.options = [{ value: 'a', label: 'Thời sự' }, { value: 'b', label: 'Thể thao' }];
root.append(dd);
```

- Thứ tự chọn chỗ đặt menu: property `portalRoot` (một **Element hoặc ShadowRoot đang trong DOM**) → `portal="local"`
  khi host nằm trong một ShadowRoot → `document.body`. Giá trị `portalRoot` không hợp lệ (Text, Document, node đã
  tách khỏi DOM…) bị bỏ qua kèm **một** `console.warn`, rồi xét tiếp attribute. `portal` mang giá trị khác, hoặc
  `portal="local"` khi host ở light DOM → `<body>` như cũ.
- Đổi `portal` / `portalRoot` khi đang gắn DOM: menu đang mở thì đóng, rồi **chính node menu đó** chuyển sang chỗ mới.
  Chuyển host sang chỗ khác (disconnect + connect) → menu dựng lại ở chỗ được chọn lúc đó.
- Click / chạm ngoài, focus, bàn phím (mũi tên, Enter, Esc, Tab), tìm kiếm chạy y như ở `<body>`, cả với root closed.
- Vị trí: menu vẫn `position: fixed`; nếu host (hoặc tổ tiên của nó) có `transform` (dịch, **thu phóng** như hiệu ứng
  mở của modal), menu tự bù để nằm đúng dưới trigger.
- Theme: menu theo `data-td-theme` của tổ tiên host (ngoài shadow root, qua kế thừa) và của phần tử bên trong root.

**Giới hạn:**
- Kit không chèn stylesheet nào: phải tự nạp `td.css` trong shadow root. Token khai trên `:root` không khớp bên trong
  shadow root; trang lạ thì dùng bản embed ([ADR 0045](../internal/decisions/0045-td-embed.md), token đặt trên
  `.td-embed-root`), hoặc trang đã nạp `td.css` ở document để token kế thừa vào.
- Mới áp cho `td-dropdown`. Các popup khác (td-tree-select, td-chip-input, td-datetime-picker, td-color-picker,
  td-icon-picker, td-menu, tooltip, hovercard) và overlay như `TdModal.open()` vẫn portal ra `<body>`: menu trong shadow
  root **không** nổi lên trên một overlay nằm ở `<body>`. Modal của bạn cần nằm cùng shadow root (khi đó menu ở trên nó).
- inert-lock chỉ đụng con của `<body>`; một overlay chặn ở `<body>` làm host inert thì menu cũng inert (đúng ý).
- Bù vị trí chỉ cho dịch + thu phóng; **xoay / skew** không hỗ trợ.
- Chạm vào chính hộp của shadow host (padding của nó, ngoài mọi phần tử con) đóng menu nhờ listener pha bubble ở
  `document`; nếu app gọi `stopPropagation()` cho `pointerdown` trong root thì riêng loại chạm này không đóng menu.
- Host và menu có thể ở hai root khác nhau (host trong root A, `portalRoot` là root B hoặc một phần tử light DOM):
  click / chạm ngoài và bấm lại trigger để đóng vẫn đúng.
- Cuộn, transition / animation của tổ tiên **bên trong** root được theo dõi (menu đặt lại).
- Root lồng nhau (một shadow root nằm trong shadow root khác, ví dụ `portalRoot` là root B bên trong root A) **không**
  hỗ trợ: chỉ một tầng root cho host và một tầng cho menu.
- Transition / animation của tổ tiên **ngoài** root (phần tử chứa shadow host) không được theo dõi: menu đặt lại ở lần
  cuộn / resize kế tiếp.
