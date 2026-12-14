[Tài liệu](../README.md) › [Hướng dẫn](README.md) › Button: loading, run() và nút .td-btn thường

# Button: loading, run() và nút .td-btn thường

Công thức chống bấm hai lần cho [`<td-button>`](../components/button.md). Tra cứu attribute, property, method, event, hook, token: [trang chuẩn](../components/button.md).

<a id="td-button-async-1"></a>
## Trạng thái loading, và `run()` chống bấm hai lần

Cách đơn giản nhất là `run()`: truyền vào một hàm (thường là async), nút tự bật loading khi hàm chạy và tự tắt khi xong,
kể cả khi hàm lỗi.

```js
import '@dazzxq/td-components/button';

const btn = document.querySelector('#save');
btn.addEventListener('click', async () => {
  try {
    const data = await btn.run(() => fetch('/api/save', { method: 'POST' }).then((r) => r.json()));
    console.log('Đã lưu', data);
  } catch (err) {
    console.error('Lưu lỗi', err); // run() ném lại lỗi của hàm → nhớ catch
  }
});
```

Quy tắc của `run(fn)`:

- `fn` không phải hàm → trả về Promise bị reject với `TypeError('TdButton.run: a function is required')`.
- Trong lúc đang chạy, gọi `run()` lần nữa (kể cả gọi lồng ngay bên trong `fn`) trả về **đúng Promise đang chạy**,
  `fn` không chạy lần hai. Đây là cơ chế chống double submit.
- `loading` được bật trước khi `fn` chạy và **luôn** được gỡ trong `finally` (kể cả khi trước đó bạn đã tự đặt
  `loading`, hoặc nút bị gỡ khỏi trang giữa chừng).
- `fn` bắt đầu chạy sau một microtask (không chạy đồng bộ ngay trong lời gọi `run()`).
- Kết quả của `fn` được trả về qua Promise; lỗi của `fn` được ném lại.
- `run()` **không** kiểm tra `disabled`: gọi bằng code trên nút disabled thì `fn` vẫn chạy.

Bật/tắt loading bằng tay:

```js
btn.setLoading(true);   // = btn.setAttribute('loading', '')
btn.setLoading(false);  // = btn.removeAttribute('loading')
```

```html
<td-button loading>Đang gửi</td-button>
```

Khi loading: nút bên trong có `aria-busy="true"` và `aria-disabled="true"`, chữ và icon mờ hẳn (`opacity: 0`, giữ
nguyên kích thước nút, tên nút vẫn đọc được cho trình đọc màn hình — 0.96.0, trước đó là `visibility: hidden`), spinner
hiện ở giữa, con trỏ là `progress`, và **mọi click bị chặn** (không tới listener của bạn). Khác với `disabled`, nút
loading **vẫn giữ focus** và vẫn nằm trong thứ tự Tab, nên người dùng bàn phím không bị mất vị trí.

<a id="td-button-async-2"></a>
## Nút `.td-btn` thường: `setButtonBusy` / `runWithButton` (0.96.0)

Nút in bằng PHP `td_button()` / `td_link()` hoặc viết tay (`<button class="td-btn …">`, `<a class="td-btn …">`) không có
`run()` / `setLoading()`. Hai hàm tự do cho chúng **cùng một trạng thái bận** như `<td-button loading>` (td-button cũng
dùng chung code này):

```js
import { setButtonBusy, runWithButton } from '@dazzxq/td-components/button-busy'; // hoặc từ barrel '@dazzxq/td-components'

setButtonBusy(btn, true);   // bật bận
setButtonBusy(btn, false);  // trả lại nguyên trạng
await runWithButton(btn, () => fetch('/api/save', { method: 'POST' })); // bận trong lúc chạy, luôn gỡ trong finally
```

| Hàm | `target` | Hành vi |
|---|---|---|
| `setButtonBusy(target, busy)` | `button.td-btn`, `a.td-btn`, hoặc `<td-button>` / `<td-action-button>` (host, hay nút bên trong host — quy về host) | Host: gọi `setLoading()`. Nút thường: bật / gỡ trạng thái bận bên dưới. Khác các kiểu trên → ném `TypeError`. |
| `runWithButton(target, fn)` | như trên | Bận **trước** khi `fn` chạy (`fn` chạy sau một microtask), luôn gỡ trong `finally`, trả kết quả / ném lại lỗi. Gọi lại khi đang chạy (kể cả lồng trong `fn`) → **đúng Promise đang chạy**. Host `<td-button>` → chuyển cho `run()` của nó (chung một Promise). `target` sai → ném `TypeError` đồng bộ; `fn` không phải hàm → reject `TypeError`. |

Hợp đồng bận (giống hệt `loading`):

- `aria-busy="true"` + `aria-disabled="true"`, **không bao giờ** `disabled` gốc: nút giữ focus, và nút submit vẫn có
  `name=value` trong `new FormData(form, submitter)`.
- Spinner `.td-btn__spinner` hiện ra; markup viết tay chưa có spinner thì được tạo một lần (bằng DOM, không `innerHTML`).
  Chữ trần (`<button class="td-btn">Lưu</button>`) được gói một lần vào `<span class="td-btn__label">` để mờ đi dưới
  spinner — code của bạn đọc `button.firstChild.nodeValue` sẽ thấy khác; muốn nguyên vẹn thì in sẵn `.td-btn__label` như
  `td_button()`.
- Cách hỗ trợ là `setButtonBusy()` / `runWithButton()` / `loading`. Từ 0.156.0 chỉ cần `aria-busy="true"` trên `.td-btn`
  (site tự đặt, hoặc server in sẵn) là `.td-btn__spinner` **có sẵn** (như `td_button()` in) hiện ra, kể cả khi nó còn
  `hidden`. Markup viết tay không có spinner thì CSS không tạo được: dùng `setButtonBusy()` (tự dựng spinner). Chặn click, `aria-disabled` và focus thì vẫn chỉ do `setButtonBusy()` lo.
- Link `a.td-btn`: `href` được gỡ tạm (đặt `tabindex` **trước** khi gỡ `href`, thêm `role="link"`), hết bận thì trả lại
  đúng `href` / `tabindex` / `role` / `aria-disabled` đã có (khôi phục `href` **trước** khi gỡ `tabindex`). Link vốn không
  dùng được (không `href`, hoặc `aria-disabled="true"` của bạn) giữ `tabindex="-1"` trong lúc bận.
- Click bị nuốt bởi **một** listener capture trên `document` (cài lần đầu có nút bận, không bao giờ gỡ): chuột, chạm,
  Enter / Space, click vào icon / SVG bên trong nút, và **implicit submission** (Enter trong ô nhập khi nút gửi mặc định
  đang bận) đều không tới trang.
- Bật bận hai lần không chụp lại trạng thái bận (idempotent). Nút `aria-busy` do server in sẵn: `setButtonBusy(b, false)`
  chỉ gỡ dấu bận.

Giới hạn của guard: chỉ có từ lần bận **đầu tiên** của document đó (nút `aria-busy` server in sẵn mà chưa từng qua helper /
`td-button` thì chưa được bảo vệ); listener capture trên `window` hoặc đăng ký trên `document` trước đó vẫn chạy trước;
`form.submit()` / `form.requestSubmit()` gọi bằng code không đi qua nút nên không bị chặn.

### Đổi chữ nút `.td-btn` thường: `setButtonLabel`

```js
import { setButtonLabel } from '@dazzxq/td-components/button-busy'; // hoặc từ barrel '@dazzxq/td-components'

setButtonLabel(btn, 'Đã sao chép');
setTimeout(() => setButtonLabel(btn, 'Sao chép'), 1500);
```

| `target` | Hành vi |
|---|---|
| `button.td-btn`, `a.td-btn` | Chữ vào `.td-btn__label` bằng `textContent` (luôn là text, không bao giờ HTML). Chữ trần được gói vào `.td-btn__label` một lần; nút chưa có label (ví dụ nút chỉ icon) được tạo một `<span class="td-btn__label">` trước spinner (không có spinner thì ở cuối). Node nút, icon, spinner và focus giữ nguyên. |
| `<td-button>` / `<td-action-button>` (host, hay nút bên trong host) | Đặt attribute `label` (component tự vẽ lại tại chỗ). `null` / `''` → quay về chữ ban đầu của host. |
| Khác | Ném `TypeError`. |

`null` / `undefined` → `''`; giá trị khác được ép bằng `String()`. Không gọi hàm thì chữ in sẵn không đổi (mặc định không đổi).
Nút đang bận vẫn đổi chữ được (label mờ dưới spinner). Nút chỉ icon có `aria-label`: `aria-label` vẫn là tên truy cập.

**Chuyển từ code cũ:** `btn.querySelector('.td-btn__label').textContent = x` → `setButtonLabel(btn, x)`;
`btn.querySelector('.td-btn__spinner').hidden = !busy` → `setButtonBusy(btn, busy)` (hoặc `<td-button loading>`, `run()`):
spinner, `aria-busy`, chặn click và giữ focus do kit lo, site không chạm `.td-btn__spinner`.

### Mẫu AJAX với nút thường

```js
form.addEventListener('submit', (e) => {
  e.preventDefault();                                  // đồng bộ, TRƯỚC runWithButton
  const submitter = e.submitter;                       // nút được bấm (null khi requestSubmit() không truyền nút)
  runWithButton(submitter ?? form.querySelector('[type=submit]'), async () => {
    // FormData(form, submitter) ném TypeError khi submitter là null → chỉ truyền khi có
    const body = submitter ? new FormData(form, submitter) : new FormData(form);
    const res = await fetch(form.action, { method: 'POST', body });
    if (!res.ok) throw new Error(res.status);          // lỗi → bận được gỡ, caller catch
  }).catch(showError);
});
```

`new FormData(form, submitter)` lấy đúng `name=value` của nút được bấm vì nút bận **không** bị `disabled` gốc. Enter
trong ô nhập cũng có `submitter` (nút gửi mặc định). `submitter` là `null` khi gọi `form.requestSubmit()` không đối số
(hoặc `dispatchEvent` tay) — khi đó phải dùng `new FormData(form)` một tham số như mẫu trên.

### Submit thường (không AJAX) + bfcache

```js
form.addEventListener('submit', (e) => {
  if (e.submitter) setButtonBusy(e.submitter, true);   // không preventDefault: trang sắp điều hướng
});
// Back / Forward trả trang từ bfcache với nút còn bận → gỡ
addEventListener('pageshow', (e) => {
  if (e.persisted) for (const b of document.querySelectorAll('.td-btn[aria-busy="true"]')) setButtonBusy(b, false);
});
```

Giới hạn: **không** dùng công thức này cho `target="_blank"`, `download`, link mở cửa sổ khác hay form trả file (trang
không điều hướng nên nút bận mãi — dùng `runWithButton` với thao tác thật). Validate native lỗi thì không có `submit`, nút
không bận (đúng).

> **Bận không thay cho idempotency phía server.** Chặn bấm hai lần chỉ bớt một nguồn yêu cầu trùng; nhiều tab, retry mạng,
> bfcache restore vẫn gửi trùng được — server vẫn phải xử lý an toàn khi nhận lại cùng yêu cầu.
