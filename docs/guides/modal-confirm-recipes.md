[Tài liệu](../README.md) › [Hướng dẫn](README.md) › Modal: xác nhận nhiều dòng, gõ để xác nhận, khoá nút

# Modal: xác nhận nhiều dòng, gõ để xác nhận, khoá nút

Công thức xác nhận nâng cao cho [`TdModal`](../components/modal.md). Tra cứu attribute, property, method, event, hook, token: [trang chuẩn](../components/modal.md).

<a id="td-modal-confirm-1"></a>
## 3a. Nội dung nhiều dòng (`message` là mảng hoặc Node, 0.59.0)

`message` của `confirm` / `success` / `error` / `info` nhận thêm **mảng** (mỗi chuỗi là một đoạn `<p>`, luôn là **text**)
hoặc một **Node** (Element / DocumentFragment do bạn dựng — gắn nguyên trạng). Danh sách: đưa một `<ul>` vào mảng.

```js
const ul = document.createElement('ul');
for (const p of selected) {
  const li = document.createElement('li');
  li.textContent = p.name;            // dữ liệu → textContent, không bao giờ innerHTML
  ul.appendChild(li);
}
await TdModal.confirm({
  title: 'Xoá sản phẩm?',
  message: [`${selected.length} sản phẩm sau sẽ bị xoá:`, ul, 'Không thể hoàn tác.'],
  confirmVariant: 'danger',
});
```

- Chuỗi (trong mảng hay đứng riêng) **không bao giờ** được hiểu là HTML: `'<b>x</b>'` hiện đúng chữ `<b>x</b>`.
- Phần tử mảng: chuỗi / số → một `<p>`; Node → gắn nguyên; `null` / `undefined` → bỏ qua.
- Node bị **di chuyển** vào hộp thoại (không clone): mỗi lần gọi tạo node mới. Nội dung chỉ để đọc — cần form thì dùng
  `TdModal.show({ body })`. Node của bạn phải sạch CSP (không `style="…"`).
- `message` là chuỗi → y hệt trước 0.59.0. `messageHtml` vẫn thắng `message` và giữ nguyên giao diện.
- Toàn bộ khối được đọc làm mô tả của hộp thoại (`aria-describedby`); `typeToConfirm` vẫn chạy bình thường.

<a id="td-modal-confirm-2"></a>
## 3b. Xác nhận bằng cách gõ (`typeToConfirm`, 0.44.0)

Cho thao tác **không hoàn tác được** (xoá vĩnh viễn, purge media…): người dùng phải gõ đúng một chuỗi thì nút xác nhận
mới hoạt động.

```js
const ok = await TdModal.confirm({
  title: 'Xoá vĩnh viễn 12 ảnh?',
  message: 'Ảnh sẽ bị xoá khỏi máy chủ, không thể hoàn tác.',
  confirmText: 'Xoá vĩnh viễn',
  confirmVariant: 'danger',        // nên dùng danger — kit không tự đổi màu
  typeToConfirm: 'XOA',
  onConfirm: () => api.purge(ids), // async: nút bận, ô gõ chỉ đọc; reject / false → mở lại, giữ chữ đã gõ
});
```

Hành vi:

- Dưới nội dung có một ô `.td-field` với nhãn `Gõ XOA để xác nhận` (phrase in đậm, font mono). **Focus đầu** vào ô
  này (không phải nút Hủy như `confirm` thường) — nút xác nhận đang khoá nên Enter nhầm không gây hại.
- Nút xác nhận có `aria-disabled="true"` (vẫn focus được, trình đọc màn hình đọc "mờ") cho tới khi gõ khớp. Khớp →
  vùng `role="status"` đọc **một lần** `Đã khớp, có thể xác nhận`. Gõ lệch lại → khoá lại.
- Bấm nút / Enter khi **chưa khớp**: không đóng, ô nhận `aria-invalid="true"` + lỗi `Chưa khớp — hãy gõ đúng XOA`,
  focus về ô. Gõ tiếp → lỗi biến mất. Enter khi đã khớp = bấm xác nhận.
- Kết quả Promise, `onConfirm` (đồng bộ / async), `onCancel`, `role="alertdialog"` **không đổi**.

**Luật so khớp** (áp dụng cho cả phrase lẫn chữ đã gõ): chuẩn hoá Unicode NFC (bộ gõ macOS / một số IME cho dạng
tổ hợp NFD — cùng chữ vẫn khớp) → bỏ khoảng trắng hai đầu → mọi chuỗi khoảng trắng (kể cả NBSP khi dán) thành một dấu
cách. **Phân biệt hoa thường** (`xoa` ≠ `XOA`) và **phân biệt dấu** (`XOA` ≠ `XÓA`) — như GitHub / Vercel / AWS.

- Được **dán**, kéo thả, đọc chính tả (mục đích là xác nhận ý định, không phải bí mật — phrase hiện ngay trên màn hình).
- Bộ gõ tiếng Việt / CJK: chữ đang gõ dở (composition) không được tính; Enter để chốt chữ của bộ gõ không xác nhận.
- Ô tắt gợi ý / tự sửa / tự viết hoa (`autocomplete="off"`, `autocapitalize="none"`, `autocorrect="off"`,
  `spellcheck="false"`), không có `maxlength`.
- **Fail closed:** có truyền `typeToConfirm` nhưng sai — không phải chuỗi (kể cả `null` / `undefined` viết rõ), rỗng
  hoặc chỉ khoảng trắng sau chuẩn hoá, hay dài hơn 100 ký tự (code point) — thì `confirm()` trả Promise **bị reject**
  (`TypeError`, thông điệp cố định, không lặp lại giá trị của bạn), **không mở** hộp thoại nào và **không gọi**
  `onConfirm`. Không cắt ngắn ngầm. Không truyền option → `confirm` thường như cũ.

**Chọn phrase bền với bộ gõ Telex / VNI:** dùng chữ IN, ngắn, **không dấu**, tránh cặp `aa / ee / oo / dd / w` và
`s / f / r / x / j` ngay sau nguyên âm (Telex biến chúng thành dấu). `XOA`, `XOA-VINH-VIEN`, mã đơn `DH10240` là an
toàn; `XOÁ`, `DELETE` (Telex `ee` → `ê`) thì không.

Chỉ có trên `confirm()` — dialog khác cần kiểu này thì tự dựng bằng `footer`.

<a id="td-modal-confirm-3"></a>
## 3c. Khoá nút cho tới khi dữ liệu sẵn sàng (`setActionDisabled`, 0.95.0)

Nút "Xoá" chỉ mở khi bản xem trước (tải async) đã xong. `TdModal.setActionDisabled(id, index, disabled)` đổi trạng
thái **gốc** của nút: trạng thái này giữ nguyên qua mọi vòng bận của action khác (khi "Xem trước" chạy, mọi nút khác
tạm `disabled`; xong thì từng nút về trạng thái gốc **hiện tại** của nó, không về `disabled` lúc `show()`).

```js
const id = TdModal.show({
  title: 'Xoá album',
  body,
  actions: [
    { label: 'Hủy' },
    { label: 'Xem trước', close: false, onClick: () => loadPreview() },  // Promise → bận
    { label: 'Xoá', variant: 'danger', disabled: true, onClick: () => api.remove() },
  ],
});

// … bản xem trước đã sẵn sàng:
TdModal.setActionDisabled(id, 2, false);
// … dữ liệu đổi, cần khoá lại:
TdModal.setActionDisabled(id, 2, true);
```

- `index` là vị trí trong **mảng `actions` bạn truyền** (phần tử không phải object vẫn giữ chỗ, chỉ số bạn thấy trong
  code luôn đúng).
- Trả `true` khi đã ghi nhận; `false` (không throw) khi id không có / modal đã đóng / modal không có `actions` (footer
  tự dựng, `confirm()` / `success()` / `error()` / `info()`) / `index` không phải số nguyên hoặc không ứng với nút nào.
- Modal rảnh → áp ngay. Đang bận → nút khác áp khi vòng bận kết thúc; chính nút đang bận giữ trạng thái bận, nhả xong mới
  nhận giá trị mới.
- Nút đang giữ focus mà bị khoá → focus chuyển về khung dialog trước (không rơi ra ngoài modal, Tab vẫn trong modal).
- **Không** gán `ctx.button.disabled` trong `onClick`: kit ghi đè nó khi một vòng bận kết thúc. Dùng API này.

## 3d. Nhãn ngắn và nút rộng trên điện thoại (`shortLabel`, `grow`)

Footer bottom sheet (< 720px) hẹp: nhãn dài như "Lưu thay đổi" dễ xuống dòng. Đặt `shortLabel` cho action đó và (tuỳ ý)
`grow: true` cho nút chính; từ 720px trở lên không có gì đổi. Tuỳ chọn: [Action](../components/modal.md#action-nút-footer).

```js
TdModal.show({
  title: 'Chỉnh sửa hồ sơ',
  body: form,
  actions: [
    { label: 'Hủy' },
    { label: 'Lưu thay đổi', shortLabel: 'Lưu', variant: 'primary', grow: true, onClick: () => save() },
  ],
});
```

Dưới 720px nút hiện "Lưu" (một dòng, rộng hơn nút Hủy); tên truy cập và tooltip vẫn là "Lưu thay đổi". Trên cảm ứng tooltip không
bật khi chạm (quy tắc chung), nên `shortLabel` phải vẫn tự nói được ý của nút.

<a id="3e-tay-cầm-tới-nút-action-getaction-setactionstate-labelledby"></a>
## 3e. Tay cầm tới nút action (`getAction`, `setActionState`, `labelledBy`)

Cần đổi trạng thái nút "Lưu" từ code bên ngoài (form validate xong mới mở nút, đang gửi thì khoá, đổi chữ)? Đặt `id` cho
action rồi dùng `TdModal.setActionState()` — không query `.td-modal__footer button`, không gán `button.disabled` /
`aria-busy` tay (kit ghi đè sau mỗi vòng bận).

```js
const id = TdModal.show({
  title: 'Chỉnh sửa hồ sơ',
  body: form,
  actions: [
    { label: 'Hủy' },
    { id: 'save', label: 'Lưu', variant: 'primary', disabled: true, close: false },
  ],
});

form.addEventListener('input', () => TdModal.setActionState(id, 'save', { disabled: !form.checkValidity() }));

async function submit() {
  TdModal.setActionState(id, 'save', { busy: true, label: 'Đang lưu…' }); // nút bận, nút khác + X khoá, Escape không đóng
  try {
    await api.save(new FormData(form));
    TdModal.closeById(id);
  } catch {
    TdModal.setActionState(id, 'save', { busy: false, label: 'Lưu' });
  }
}

TdModal.getAction(id, 'save')?.focus(); // nút đã dựng, nếu cần focus / đo
```

- `ref` là `id` của action hoặc chỉ số trong mảng `actions` bạn truyền (cùng quy ước với `setActionDisabled`).
- `disabled` là trạng thái **gốc** (giống `setActionDisabled`); `busy` dùng cùng cơ chế khoá với `onClick` trả Promise.
  `busy: true` khi một action khác đang bận bị từ chối (trả `false`).
- `busy` của `setActionState` và vòng bận do `onClick` trả Promise là hai nguồn độc lập: nút bận tới khi cả hai nhả, mỗi
  bên chỉ nhả phần của mình (`busy: false` không cắt ngang một Promise đang chờ).
- Có `shortLabel`: `label` mới là nhãn đầy đủ (tên truy cập + tooltip dưới 720px), nhãn ngắn giữ nguyên.
- Mọi hàm trả `false` / `null` (không throw) khi modal đã đóng hoặc không có `actions`.

**Tên của dialog là một tiêu đề trong body (`labelledBy`).** Mặc định dialog được đặt tên bằng `title`. Khi nội dung có tiêu đề
riêng đúng hơn, cho nó một `id` và truyền `labelledBy` (thay cho việc sửa `aria-label` / `aria-labelledby` bằng tay):

```js
TdModal.show({
  title: 'Soạn bài',               // vẫn hiện ở header
  body: '<h3 id="post-heading">Bài: Cách chọn laptop</h3>…',
  labelledBy: 'post-heading',       // dialog.aria-labelledby = "post-heading", không còn aria-label
});
```

`id` phải thuộc phần tử trong `body` (không phải tiêu đề dựng sẵn); không có → `console.warn` và giữ tên mặc định.

<a id="3f-footer-chia-đều-và-class-cho-từng-phần-footerlayout-class"></a>
## 3f. Footer chia đều và class cho từng phần (`footerLayout`, `class`)

Footer có 3–4 nút trên màn hình hẹp, hoặc muốn tô riêng dialog / tiêu đề / body theo giao diện site? Dùng tuỳ chọn của kit thay vì
ghi đè `.td-modal__*` trong CSS site. Tuỳ chọn: [show()](../components/modal.md#tuỳ-chọn-show).

```js
TdModal.show({
  title: 'Chọn phiên bản',
  body: form,
  footerLayout: 'fill',            // các nút chia đều hàng, không xuống dòng chữ
  class: 'shop-modal',             // .td-modal
  dialogClass: 'shop-modal__dialog',
  titleClass: 'shop-modal__title',
  bodyClass: 'shop-modal__body',
  actions: [{ label: 'Hủy' }, { label: 'Thêm vào giỏ', variant: 'primary' }],
});
```

```css
/* CSS của site, đặt theo class của chính site (không đụng .td-modal__*) */
.shop-modal__title { font-weight: 700; }
.shop-modal__body { background: var(--td-color-surface-muted); }
```

Class phải là tên class thường và không bắt đầu bằng `td-`; class sai bị bỏ kèm `console.warn`. Hộp thoại Promise (`confirm`,
`success`, …) bỏ qua các tuỳ chọn này. Không đặt gì → modal giữ nguyên như trước.
