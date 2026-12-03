[Tài liệu](../README.md) › [Hướng dẫn](README.md) › Modal: footer tự dựng, chồng modal, chặn đóng, nền kính, UI ngoài

# Modal: footer tự dựng, chồng modal, chặn đóng, nền kính, UI ngoài

Công thức vòng đời cho [`TdModal`](../components/modal.md). Tra cứu attribute, property, method, event, hook, token: [trang chuẩn](../components/modal.md).

<a id="td-modal-lifecycle-1"></a>
## 4. Footer tự dựng, đóng bằng code

```js
const saveBtn = document.createElement('button');
saveBtn.type = 'button';
saveBtn.className = 'td-btn td-btn--primary';
saveBtn.textContent = 'Xong';

const id = TdModal.show({
  title: 'Tuỳ chọn',
  body: document.querySelector('#options-template').content.cloneNode(true),
  footer: [saveBtn],
});
saveBtn.addEventListener('click', () => TdModal.closeById(id));
```

<a id="td-modal-lifecycle-2"></a>
## 5. Khởi tạo nội dung sau khi modal đã hiện (`onShow`)

`onShow(root, payload)` chạy **một lần**, sau khi modal chuyển sang `data-state="open"` (khung hình thứ hai), lúc đó
nội dung đã được bố trí nên đo kích thước / khởi tạo thư viện khác là chính xác.

```js
TdModal.show({
  title: 'Bản đồ',
  body: mapContainer,
  size: '3xl',
  onShow: (root, payload) => initMap(root.querySelector('.map'), payload.lat, payload.lng),
  onShowPayload: { lat: 21.03, lng: 105.85 },
});
```

<a id="td-modal-lifecycle-3"></a>
## 6. Chồng modal

Mở modal trong modal hoàn toàn hợp lệ. Modal dưới bị phủ (`[data-covered]`) và bị `inert` (dialog nào cũng nền đặc
từ 0.20.0); modal trên cùng nhận bàn phím. Đóng modal trên thì focus về lại nút đã mở nó trong modal dưới.

```js
TdModal.show({
  title: 'Danh sách',
  body: listEl,
  actions: [{
    label: 'Xoá mục đã chọn',
    variant: 'danger',
    close: false,                         // bấm không đóng modal ngoài
    onClick: async () => {
      if (await TdModal.confirm({ message: 'Xoá các mục đã chọn?' })) removeSelected();
    },
  }],
});
```

<a id="td-modal-lifecycle-4"></a>
## 7. Đóng tất cả (ví dụ khi đăng xuất / đổi route)

```js
TdModal.closeAll();   // đóng từ trên xuống; mỗi modal chạy onClose đúng 1 lần; focus về opener dưới cùng
```

<a id="td-modal-lifecycle-5"></a>
## 8. Chặn đóng khi có thay đổi chưa lưu (`beforeClose`, 0.44.0)

`beforeClose({ reason, value })` chạy **trước** khi modal đóng theo yêu cầu của **người dùng**. Trả `false` (đồng bộ
hoặc Promise resolve `false`) → modal ở lại; ném lỗi / reject → ở lại + `console.error` (an toàn cho dữ liệu); giá trị
khác → đóng. Nối với [`trackFormDirty()`](../components/form-validation.md#9-theo-dõi-thay-đổi-chưa-lưu-trackformdirty-0440) chỉ bằng
một dòng:

```js
import { trackFormDirty } from '@dazzxq/td-components/form-validation';

const form = document.createElement('form');           // bọc thân modal trong <form>
form.innerHTML = '…';
const tracker = trackFormDirty(form);

const id = TdModal.show({
  title: 'Sửa sản phẩm',
  body: form,
  beforeClose: () => tracker.confirmDiscard(),          // bẩn → hỏi "Bỏ thay đổi?"; sạch → đóng ngay
  actions: [
    { label: 'Hủy', value: false },
    { label: 'Lưu', variant: 'primary', value: true, onClick: async () => {
      const res = await save(new FormData(form));
      if (!res.ok) return false;                        // lỗi → giữ mở, vẫn bẩn
      tracker.markClean();                              // BẮT BUỘC trước khi trả về, nếu không sẽ bị hỏi
    } },
  ],
});
```

Đường đóng nào chạy guard:

| Đường đóng | `reason` | Chạy `beforeClose`? |
|---|---|---|
| Nút X | `'button'` | Có |
| Escape (chỉ khi `escapeCloses`) | `'escape'` | Có |
| Action có đóng (kể cả "Lưu") | `'action'` (`value` = value của action) | Có — nhớ `markClean()` sau khi lưu thành công |
| `TdModal.requestClose(id, value?)` | `'request'` | Có (cho footer tự dựng) |
| `TdModal.close()` / `closeById()` / `closeAll()` | — | **Không** — code là ý định của app (đăng xuất, đổi route không được treo) |
| Bấm nền (chỉ khi `backdropCloses`, 0.78.0) | `'backdrop'` | Có — không bật thì bấm nền không bao giờ đóng (ADR 0006) |

Trong lúc guard đang chờ (ví dụ hộp hỏi đang mở): bấm X / action / Escape / `requestClose` thêm đều dùng chung lần
chờ đó (action không chạy), modal **không** hiện spinner. Modal bị đóng bằng code trong lúc chờ → kết quả guard bị bỏ
qua. Hộp hỏi là một `TdModal` mở **trên** modal hiện tại: Escape bị lớp trên nuốt, đóng hộp hỏi thì focus về modal
dưới. Hộp thoại Promise (`confirm` / `success` / `error` / `info`) không nhận `beforeClose`.

Footer tự dựng muốn đi qua guard thì dùng `requestClose` thay cho `closeById`:

```js
cancelBtn.addEventListener('click', async () => {
  if (await TdModal.requestClose(id)) console.log('đã đóng');
});
```

<a id="td-modal-lifecycle-6"></a>
## 9. Bấm nền để đóng (`backdropCloses`, 0.78.0)

Mặc định bấm ra nền mờ **không** đóng modal ([vì sao](../concepts/modal-closing.md#vì-sao-không-đóng-khi-click-nền-hoặc-escape)). Với hộp thoại mà
đóng không mất gì (đăng nhập, xem ảnh, thông tin), bật `backdropCloses` (thường đi kèm `escapeCloses`):

```js
TdModal.show({
  title: 'Đăng nhập',
  body: loginForm,
  backdropCloses: true, // cú bấm bắt đầu VÀ kết thúc trên nền mới đóng; kéo bôi chữ từ trong dialog ra nền không đóng
  escapeCloses: true,
  beforeClose: ({ reason }) => reason !== 'backdrop' || !loginForm.dataset.submitting, // tuỳ chọn: chặn khi đang gửi
});
```

Chỉ modal trên cùng phản ứng; khi action đang bận thì không đóng. Hộp thoại Promise (`confirm` / `success` / `error` / `info`) bỏ qua option này.

<a id="td-modal-lifecycle-7"></a>
## 10. Nền kính mờ (`surface: 'glass'`, 0.96.0)

Mặc định dialog **đục** (luật [minimal surfaces](../customization/theming.md)). Trang nào muốn dialog kính mờ thì bật
từng modal:

```js
TdModal.show({ title: 'Xem nhanh', body: previewNode, surface: 'glass' }); // nền 94 % + blur 12px
```

- Chỉ `'glass'` bật; bỏ trống / giá trị khác = đục. Hộp thoại Promise (`confirm` / `success` / `error` / `info`) luôn đục.
- Chỉnh độ trong / độ mờ cho riêng modal bằng token `--td-modal-glass-bg` / `--td-modal-glass-blur` (mặc định = `--td-glass-bg-strong`
  / `--td-glass-blur`, cùng popup nhỏ). Đừng hạ nền dưới khoảng 85 % — chữ trên ảnh nền động sẽ khó đọc (trách nhiệm site).
- Tự về **đục, không blur** khi: trình duyệt không có `backdrop-filter`, người dùng bật giảm trong suốt
  (`prefers-reduced-transparency`), `<html data-td-glass="off">`, tăng tương phản, forced colors.
- Với `fullViewport` thì dialog phủ kín màn hình, không còn gì phía sau để mờ — không thấy khác biệt.

<a id="td-modal-lifecycle-8"></a>
## 11. Mở UI ngoài chồng lên modal (`registerExternalOverlay`, 0.96.0)

Khi modal mở, mọi thứ khác trên trang bị `inert`, Tab bị giữ trong dialog và Escape bị modal "nuốt". UI **không phải của
kit** mở chồng lên modal (ví dụ trình chọn ảnh `wp.media` của WordPress, dialog của thư viện khác) gắn thẳng vào
`<body>` nên trước 0.96.0 bị khoá theo: hiện ra nhưng không bấm, không gõ được. Khai báo nó là **UI ngoài**:

```js
import { registerExternalOverlay } from '@dazzxq/td-components/external-overlay';

const off = registerExternalOverlay('.my-lib-dialog, .my-lib-backdrop'); // selector | Element | (el) => boolean
// off(); // gỡ đăng ký (gọi nhiều lần không sao)
```

Hoặc không cần JS: gắn `data-td-external-overlay` lên phần tử con trực tiếp của `<body>` khi mở nó. Công thức cho
`wp.media`: [WordPress & PHP › wp.media trong modal](../guides/wordpress-php.md#wpmedia-mở-từ-trong-modal--drawer-096).

Khi một UI ngoài **đang hiện** và **nằm trên** lớp chặn trên cùng (so `z-index` tính toán của con trực tiếp của `<body>`;
bằng nhau thì phần tử đứng sau trong DOM thắng; con `z-index: auto` lấy `z-index` cao nhất trong các con trực tiếp của nó):

| | Hành vi |
|---|---|
| `inert` | UI ngoài không bị gắn `inert` (kể cả khi chèn vào sau, hiện lại sau khi ẩn, đăng ký sau, gắn attribute sau). Phần còn lại của trang vẫn `inert`. |
| Tab / Shift+Tab | Kit không can thiệp. |
| Escape | Kit bỏ qua hoàn toàn (không đóng modal, không gọi `beforeClose`, không chặn sự kiện) — handler của UI ngoài nhận phím. |
| Bấm nền | Không đóng modal / drawer (kể cả `backdropCloses: true`). |
| UI ngoài đóng / ẩn | Nếu nó mang focus đi theo (focus rơi về `<body>` hoặc ra ngoài mọi lớp đang mở), focus quay về phần tử cuối cùng đã có focus trong dialog (không có thì chính dialog). Thư viện tự trả focus vào dialog (wp.media làm thế) thì kit không làm gì. |

UI ngoài **ẩn** (`display: none`, `[hidden]`, `visibility: hidden` — wp.media giữ DOM khi đóng) hoặc **nằm dưới** modal thì
coi như không có: vẫn `inert`, modal giữ bàn phím như cũ. Không đăng ký gì → hành vi y như 0.95.0. Áp cho mọi lớp chặn
của kit (modal, [drawer](../components/drawer.md), lightbox, loading), không cần option riêng.

Giới hạn (cố ý): chỉ xét **con trực tiếp của `<body>`**. UI lồng sâu (ô chọn Select2, lịch Flatpickr bọc trong một khung)
thì đăng ký **khung ngoài cùng** nằm thẳng dưới `<body>`. Đừng đăng ký selector rộng (`'div'`): mọi khối con của body khớp
sẽ thoát `inert` khi modal mở.
