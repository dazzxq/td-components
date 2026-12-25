[Tài liệu](../README.md) › [Hướng dẫn](README.md) › Input field: hiện mật khẩu, tiền tố / hậu tố

# Input field: hiện / ẩn mật khẩu và tiền tố / hậu tố

Công thức cho [`<td-input-field>`](../components/input-field.md): nút hiện / ẩn mật khẩu (`revealable`) và tiền tố / hậu tố (chữ, icon, phần tử của trang). Tra cứu attribute, property, event, token: [trang `td-input-field`](../components/input-field.md).

<a id="input-field-guide-reveal-affixes"></a>

## Hiện / ẩn mật khẩu (`revealable`, 0.115.0)

```html
<form method="post" action="/login">
  <td-input-field name="email" type="email" label="Email" autocomplete="username"></td-input-field>
  <td-input-field name="password" type="password" label="Mật khẩu" autocomplete="current-password" revealable></td-input-field>
  <td-button type="submit">Đăng nhập</td-button>
</form>
```

- `revealable` (boolean; property `revealable`) đặt một nút hình mắt ở **cuối** ô. Bấm là đổi `<input>` bên trong giữa
  `type="password"` và `type="text"` **tại chỗ** (không render lại: giá trị, focus, con trỏ giữ nguyên). Chỉ có tác dụng
  với `type="password"`; type khác bỏ qua (không cảnh báo). Ô có nút luôn nằm trong hộp `.td-field__box` (như có affix),
  dùng chung được với `prefix` / `suffix` (nút đứng sau hậu tố). Nhãn nổi (`label-mode="floating"`) trên ô này luôn nổi,
  như mọi ô có hộp.
- Nút: `aria-label` "Hiện mật khẩu" khi đang ẩn, "Ẩn mật khẩu" khi đang hiện (`TdInputField.messages.reveal` /
  `messages.conceal`, ghi đè được cho cả trang — áp cả cho markup SSR), `aria-pressed` theo trạng thái, `aria-controls`
  trỏ tới ô. Icon `eye` khi đang ẩn, `eye-off` khi đang hiện.
- `autocomplete`, `name`, giá trị gửi trong form **không đổi** — trình quản lý mật khẩu vẫn chạy.
- **Chuột / chạm:** bấm nút không lấy focus khỏi ô (đang gõ thì gõ tiếp, con trỏ giữ chỗ; ô chưa focus thì vẫn không focus —
  không bật bàn phím ảo). **Bàn phím:** nút là một điểm dừng Tab sau ô (không có phím tắt nào khác để hiện mật khẩu);
  Enter / Space đổi trạng thái, focus ở lại trên nút; Shift+Tab quay về ô.
- `disabled` (hoặc `<fieldset disabled>`): nút bị tắt, mật khẩu ẩn lại. `readonly` vẫn hiện được (để đọc mật khẩu tạo
  sẵn).
- Trạng thái chỉ sống trong phiên, **không** có attribute (không bao giờ vào SSR hay DOM được lưu lại).

```js
const pw = document.querySelector('td-input-field[name="password"]');
pw.revealed;        // false — chỉ đọc
pw.reveal();        // hiện (không làm gì khi thiếu revealable, type khác password, disabled, hoặc chưa render)
pw.conceal();       // ẩn
pw.toggleReveal();  // đổi — việc nút làm
pw.addEventListener('td-reveal', (e) => console.log(e.detail.revealed)); // một event mỗi lần đổi
```

**Tự ẩn lại** (trình duyệt thấy ô mật khẩu khi hỏi lưu mật khẩu):

- event `submit` của form chứa ô (nút submit, Enter, `form.requestSubmit()`) — trước mọi handler `submit` của trang;
- reset form; `pagehide` (không để mật khẩu đang hiện trong back/forward cache); ô bị gỡ khỏi trang;
- bỏ `revealable` hoặc đổi `type` khỏi `password` (thêm lại thì bắt đầu ở trạng thái ẩn).

**Không** tự ẩn khi gửi bằng `form.submit()` hay AJAX (`fetch`, không có event `submit`): gọi `field.conceal()` trước khi
gửi, hoặc gửi qua nút submit / `form.requestSubmit()`.

```js
form.addEventListener('submit', async (e) => {     // form AJAX: event submit vẫn chạy → ô đã tự ẩn ở đây
  e.preventDefault();
  await fetch('/login', { method: 'POST', body: new FormData(form) });
});
pw.conceal(); form.submit();                         // form.submit(): tự ẩn trước
```

PHP: `td_field('password', '', ['type' => 'password', 'element' => true, 'revealable' => true, 'autocomplete' =>
'current-password'])` in host `revealable` + nút trong hộp (hydrate tại chỗ, xem
[hợp đồng SSR](../reference/input-field-dom.md#hợp-đồng-ssr-input-field1--hydrate-tại-chỗ-0260)). Chế độ native (không `element`, không JS) **bỏ qua**
`revealable`: không có JS thì nút không làm gì được.

## Tiền tố / hậu tố: chữ, icon, phần tử của trang (0.55.0)

```html
<td-input-field name="site" label="Website" prefix="https://" suffix=".vn"></td-input-field>
<td-input-field name="battery" type="number" label="Dung lượng pin" suffix="mAh" unit-label="mi-li-am-pe giờ"></td-input-field>
<td-input-field name="q" type="search" label="Tìm sản phẩm" prefix-icon="search"></td-input-field>

<!-- phần tử của trang (nút xoá, <td-icon>, nút tự dựng…). Nút hiện mật khẩu tự dựng như dưới vẫn chạy, nhưng bản
     chuẩn của kit là `revealable` (xem trên) — chỉ tự dựng khi cần hành vi khác -->
<td-input-field name="password" type="password" label="Mật khẩu" autocomplete="current-password">
  <button type="button" slot="suffix" class="pw-toggle" aria-label="Hiện mật khẩu" aria-pressed="false"><span data-td-icon="eye" aria-hidden="true"></span></button>
</td-input-field>
```

- `prefix` / `suffix` là **chữ** (escape), `prefix-icon` / `suffix-icon` là **tên icon** trong registry
  ([Icons](../components/icons.md); tên lạ → không vẽ gì). Cùng một bên được có cả icon và chữ: icon luôn ở **mép ngoài**
  (`[icon] https://` … `mAh [icon]`). Affix **không bao giờ** nằm trong giá trị / FormData.
- Có ít nhất một affix thì control vào trong hộp `.td-field__box` (hộp mang viền / nền / focus ring; bấm vào hộp hay
  affix là focus ô). Không affix: markup **giống hệt** 0.54.
- Chỉ cho `type` `text` · `search` · `email` · `url` · `tel` · `password` · `number`. `textarea`, `contenteditable`,
  `date`, `month`, `datetime-local`, `time`: affix bị bỏ + một cảnh báo console (markup như không có affix).
- **Phần tử của trang:** con trực tiếp `[slot="prefix"]` / `[slot="suffix"]` được **chuyển** (cùng node, không clone, không
  parse lại) vào `span.td-field__affix--slot` cạnh control, sống qua mọi lần render lại. Bên có slot thì chữ / icon của bên
  đó bị ẩn (+ một cảnh báo khi đặt cả hai). Nhiều con cùng bên → giữ thứ tự. Con `[slot]` chỉ được đọc ở **lần render đầu**:
  thêm sau đó thì không được nhận (cảnh báo một lần) — tạo phần tử với con trước khi gắn vào trang, hoặc tạo lại field.
  **Slot affix chỉ dành cho host không có `data-td-ssr`**: trên host SSR (markup PHP — PHP không bao giờ in slot) con
  `[slot]` bị cổng hydrate từ chối → render an toàn, con bị bỏ (không vào form) + một cảnh báo.
  Kit **không** đụng ngữ nghĩa của nó: icon trang trí → bạn tự `aria-hidden="true"`; nút → bạn tự đặt tên (`aria-label`),
  `type="button"` (nếu không nút trong `<form>` là nút submit), tự xử lý click. Bấm vào nút / link / ô trong slot không cướp
  focus về ô nhập. Tab: ô nhập → nội dung slot hậu tố (thứ tự DOM). Trên cảm ứng nút của bạn nên ≥ 44 px.
- Đổi các attribute affix lúc chạy là render lại hộp nhưng **giữ** focus, con trỏ và giá trị (không phát `change`).
- Chữ affix dài bị cắt bằng `…` (tối đa nửa bề rộng hộp); mô tả cho trình đọc màn hình vẫn đủ. Từ 0.80.0 affix chữ ngắn
  (`https://`) giữ nguyên bề rộng, không bị cắt trừ khi rộng hơn nửa ô (trước đó bị bóp thành `http…` kể cả khi còn chỗ).

**Trợ năng:** chữ / icon hiển thị là trang trí (`aria-hidden`). Đơn vị được đọc qua **mô tả** (`aria-describedby` →
`span#{host}-unit[hidden]`, đứng **đầu** mô tả): `unit-label` → nếu không có thì `suffix` → nếu không thì `prefix` (một luật
cho cả kit, giống [number-input](../components/number-input.md)). Tên truy cập vẫn là nhãn (không bị đổi thành "Giá đồng"), đơn vị không bị
đọc hai lần, và vẫn ở lại trong mô tả khi có lỗi. Có cả tiền tố và hậu tố (`https://` … `.vn`) chỉ một được đọc (hậu tố) —
muốn đọc khác thì đặt `unit-label`.

Không bóc tiền tố khỏi giá trị dán vào (dán `https://a.vn` vào ô có `prefix="https://"` giữ nguyên chuỗi) — xử lý ở site nếu
cần.
