[Tài liệu](../README.md) › [Components](README.md) › Modal

# Modal — `TdModal` + `TdModalStackManager`

`TdModal` là API JS tĩnh để mở hộp thoại (dialog) chồng lên trang: hộp thoại tuỳ biến (`show`), hộp thoại xác nhận
trả về `Promise<boolean>` (`confirm`) và hộp thoại thông báo kiểu alert (`success` / `error` / `info`). Nhiều modal có
thể mở chồng lên nhau; `TdModalStackManager` giữ sổ sách của chồng modal đó.

Dùng modal khi người dùng **phải** xử lý xong một việc rồi mới quay lại trang (sửa form, xác nhận xoá). Không dùng modal
cho thông báo thoáng qua (dùng [toast](toast.md)), cho trạng thái "đang xử lý" chặn cả trang (dùng
[loading](loading.md)), cho xem ảnh (dùng [lightbox](lightbox.md)) hay cho menu ngữ cảnh (dùng [menu](menu.md)).

| | |
|---|---|
| Import | `import { TdModal } from '@dazzxq/td-components/modal'` · `import { TdModalStackManager } from '@dazzxq/td-components/modal-stack'` |
| Loại | API JS tĩnh (không phải custom element, không đặt thẻ vào HTML) |
| Form-associated | không |
| Từ phiên bản | 0.1.0 (token-native từ 0.9.0, `escapeCloses` từ 0.10.0, `backdropCloses` từ 0.78.0, `surface` + UI ngoài mở chồng từ 0.96.0) |

Cần `td.css` đã được nạp (modal dùng style của `modal.css`, `button.css` và `spinner.css`, tất cả đã gộp trong
`td.css`). Không cần gọi hàm khởi tạo nào: phần tử modal được tạo khi mở và gỡ khỏi DOM khi đóng.

## Ví dụ nhanh

```js
import { TdModal } from '@dazzxq/td-components/modal';

// Hộp thoại xác nhận: await ra true (bấm Xác nhận) hoặc false (Hủy / nút X / closeAll)
const ok = await TdModal.confirm({
  title: 'Xóa bài viết?',
  message: 'Thao tác này không thể hoàn tác.',
  confirmText: 'Xóa',
  confirmVariant: 'danger',
});
if (ok) {
  // xoá...
}
```

## Cách dùng

### 1. Modal chứa form, nút Lưu gọi API (async action)

Truyền `actions` để kit tự dựng nút `.td-btn` ở footer. Nếu `onClick` trả về một Promise (thenable), modal **giữ nguyên
mở**, nút đó hiện spinner (`aria-busy`), các nút khác và nút X bị vô hiệu hoá cho tới khi Promise xong:

- Promise resolve ra `false` → modal vẫn mở (ví dụ server báo lỗi validate).
- Promise bị reject → modal vẫn mở, các nút bật lại, kit ghi `console.warn`.
- Resolve ra bất kỳ giá trị nào khác → modal đóng, `onClose(value)` nhận `value` của action.

```js
import { TdModal } from '@dazzxq/td-components/modal';

const form = document.createElement('form');
form.className = 'my-edit-form';
const input = document.createElement('input');
input.name = 'title';
input.required = true;
form.append(input);

TdModal.show({
  title: 'Sửa tiêu đề',
  body: form,                       // Node: an toàn, ưu tiên dùng
  size: 'lg',
  actions: [
    { label: 'Hủy', value: 'cancel' },
    {
      label: 'Lưu',
      variant: 'primary',
      value: 'saved',
      onClick: async () => {
        if (!form.reportValidity()) return false;          // false → không đóng
        const res = await fetch('/api/post', { method: 'POST', body: new FormData(form) });
        if (!res.ok) return false;                         // giữ modal mở để người dùng sửa
        // không trả về gì → modal đóng với value 'saved'
      },
    },
  ],
  onClose: (value) => {
    if (value === 'saved') console.log('Đã lưu');
  },
});
```

### 2. Hộp thoại thông báo (alert)

`success`, `error`, `info` mở hộp thoại nhỏ có icon và một nút "Đóng" (`labels.ok`). Promise resolve `true` khi bấm nút đó, `false` khi đóng
bằng cách khác (nút X, `closeAll`).

```js
await TdModal.success({ message: 'Đã lưu bài viết.' });
await TdModal.error({ title: 'Không lưu được', message: 'Mất kết nối tới máy chủ.' });
await TdModal.info({ message: 'Phiên làm việc sắp hết hạn.', okText: 'Đã hiểu' });
```

### 3. Xác nhận có thao tác async

`onConfirm` trả về Promise → nút xác nhận bận cho tới khi Promise xong. Resolve `false` hoặc reject → hộp thoại vẫn mở;
giá trị khác → đóng và `confirm()` resolve `true`. Từ 0.16.0 `onConfirm` **đồng bộ** cũng giống `actions`: trả `false`
hoặc ném lỗi → hộp thoại vẫn mở (lỗi được ghi `console.error`).

```js
const deleted = await TdModal.confirm({
  title: 'Xóa người dùng?',
  message: 'Tài khoản sẽ bị xoá vĩnh viễn.',
  confirmVariant: 'danger',
  onConfirm: async () => {
    const res = await fetch('/api/users/42', { method: 'DELETE' });
    return res.ok;              // false → giữ hộp thoại mở
  },
  onCancel: () => console.log('Người dùng đã huỷ'),
});
```

<a id="3a-nội-dung-nhiều-dòng-message-là-mảng-hoặc-node-0590"></a>
<a id="3b-xác-nhận-bằng-cách-gõ-typetoconfirm-0440"></a>
<a id="3c-khoá-nút-cho-tới-khi-dữ-liệu-sẵn-sàng-setactiondisabled-0950"></a>

→ Chuyển sang [Modal: xác nhận nhiều dòng, gõ để xác nhận, khoá nút](../guides/modal-confirm-recipes.md).

<a id="4-footer-tự-dựng-đóng-bằng-code"></a><a id="5-khởi-tạo-nội-dung-sau-khi-modal-đã-hiện-onshow"></a><a id="6-chồng-modal"></a><a id="7-đóng-tất-cả-ví-dụ-khi-đăng-xuất--đổi-route"></a><a id="8-chặn-đóng-khi-có-thay-đổi-chưa-lưu-beforeclose-0440"></a><a id="9-bấm-nền-để-đóng-backdropcloses-0780"></a><a id="10-nền-kính-mờ-surface-glass-0960"></a><a id="11-mở-ui-ngoài-chồng-lên-modal-registerexternaloverlay-0960"></a>

→ Chuyển sang [Modal: footer tự dựng, chồng modal, chặn đóng, nền kính, UI ngoài](../guides/modal-lifecycle-recipes.md).

## Property & method

### `TdModal`

| Chữ ký | Trả về | Mô tả |
|---|---|---|
| `TdModal.show(options)` | `string` (id modal) | Mở một modal. Xem [Tuỳ chọn `show()`](#tuỳ-chọn-show). |
| `TdModal.confirm(options)` | `Promise<boolean>` | Hộp thoại xác nhận (`role="alertdialog"`, size `sm`). `true` = bấm nút xác nhận; `false` = Hủy, nút X hoặc `closeAll()`. Resolve **đúng một lần**. |
| `TdModal.success(options)` | `Promise<boolean>` | Thông báo thành công (icon success, nút "Đóng" màu `success`). Bấm nút → `true`, đóng cách khác → `false`. |
| `TdModal.error(options)` | `Promise<boolean>` | Thông báo lỗi (icon error, nút "Đóng" màu `danger`). |
| `TdModal.info(options)` | `Promise<boolean>` | Thông báo thông tin (icon info, nút "Đóng" màu `primary`). |
| `TdModal.close()` | `void` | Đóng modal trên cùng. |
| `TdModal.closeById(id)` | `void` | Đóng modal theo id (ở bất kỳ vị trí nào trong chồng). Id không tồn tại → không làm gì. |
| `TdModal.closeAll()` | `void` | Đóng mọi modal, trên cùng trước. |
| `TdModal.requestClose(id, value?)` | `Promise<boolean>` | 0.44.0: xin đóng **qua** `beforeClose` (reason `'request'`). `true` = đã đóng; `false` = guard từ chối, action đang bận hoặc id không tồn tại. `close` / `closeById` / `closeAll` **không** qua guard. |
| `TdModal.setActionDisabled(id, index, disabled)` | `boolean` | 0.95.0: đổi trạng thái `disabled` **gốc** của nút `actions[index]` lúc modal đang mở; bền qua vòng bận của action khác. `false` = id không có / đã đóng / không có `actions` / `index` sai. Xem [3c](../guides/modal-confirm-recipes.md#3c-khoá-nút-cho-tới-khi-dữ-liệu-sẵn-sàng-setactiondisabled-0950). |
| `TdModal.getAction(id, ref)` | `HTMLButtonElement \| null` | K-DSU-15: nút footer đã dựng của một action — `ref` là `actions[].id` (chuỗi) hoặc chỉ số trong mảng `actions` gốc (số nguyên). `null` = id modal không có / đã đóng / không có `actions` / `ref` sai. Dùng để lấy focus, đo, gắn tooltip; **đừng** query `.td-modal__footer button`. Xem [3e](../guides/modal-confirm-recipes.md#3e-tay-cầm-tới-nút-action-getaction-setactionstate-labelledby). |
| `TdModal.setActionState(id, ref, { busy?, disabled?, hidden?, label? })` | `boolean` | K-DSU-15: đổi trạng thái một nút `actions` lúc modal đang mở; chỉ áp các khoá có mặt. `disabled` = trạng thái **gốc** (đúng như `setActionDisabled`); `hidden` (0.164.0) = ẩn / hiện nút (`button.hidden`, giữ nguyên `disabled` gốc; nút đang focus bị ẩn thì focus về dialog); `label` = chữ của nút (text; có `shortLabel` thì là nhãn đầy đủ, nhãn ngắn giữ nguyên); `busy: true` = nút bận (`aria-busy` + spinner), action khác + nút X `disabled`, Escape / nền / X không đóng (cùng khoá như `onClick` trả Promise), `busy: false` = nhả. Hai nguồn bận độc lập: `setActionState` và Promise của `onClick`; nút bận tới khi cả hai nhả, mỗi bên chỉ nhả phần của mình. `false` = id/ref không có, modal đã đóng, `state` không phải object, hoặc `busy: true` khi action khác đang bận (các khoá còn lại vẫn áp). |
| `TdModal.setTitle(id, text, { pending? })` | `boolean` | 0.164.0: đổi tiêu đề của modal **đang mở** (text, không HTML); `showHeader: false` thì `aria-label` đi theo. `pending: true` = thanh `td-skeleton` thay chữ + `span.td-sr-only` `labels.loading` (tên truy cập "Đang tải"); `setTitle(id, text)` kế tiếp thay nó. `false` = id không có / đã đóng. |
| `TdModal.labels` | `object` | Nhãn mặc định, sửa được: `{ close: 'Đóng', confirm: 'Xác nhận', cancel: 'Hủy', ok: 'Đóng', confirmTitle: 'Xác nhận', confirmMessage: 'Bạn có chắc chắn?', successTitle: 'Thành công', errorTitle: 'Lỗi', infoTitle: 'Thông tin', loading: 'Đang tải', typeToConfirmLabel: 'Gõ {phrase} để xác nhận', typeToConfirmMismatch: 'Chưa khớp, hãy gõ đúng {phrase}', typeToConfirmMatched: 'Đã khớp, có thể xác nhận' }` (`*Title` / `confirmMessage` từ 0.16.0, ba khoá `typeToConfirm*` từ 0.44.0, `loading` từ 0.164.0). |

Không có `TdModal.loading()` — đã bỏ, dùng [`TdLoading`](loading.md).

### `TdModalStackManager` (`@dazzxq/td-components/modal-stack`)

Phần lớn site **không cần** đụng tới lớp này; `TdModal` tự gọi. Các thành phần công khai:

| Thành phần | Kiểu | Mô tả |
|---|---|---|
| `stack` | `Array` | Các instance modal đang mở, dưới → trên. Chỉ đọc (đừng sửa tay). |
| `getTop()` | `() => object \| null` | Instance trên cùng (có `id`, `element`, `dialog`, …). |
| `getStackSize()` | `() => number` | Số modal đang mở. Hữu ích để biết "có modal nào đang mở không". |
| `generateId()` | `() => string` | Sinh id dạng `td-modal-<timestamp>-<random>`. |
| `push(instance)` / `pop()` / `removeById(id)` | | Sổ sách nội bộ; **không** đóng modal. Dùng `TdModal.closeById()` thay thế. |
| `closeAll()` | `() => void` | Giống `TdModal.closeAll()` (gọi `close()` của từng instance). |
| `ensureScrollState()` | `() => void` | Đồng bộ lại khoá cuộn trang với chồng modal (sau khi có lỗi giữa vòng đời modal). |
| `BASE_Z_INDEX` | `number \| null` | Mặc định `null` (dùng token `--td-z-modal`). **Đã lỗi thời.** Gán số → mỗi modal nhận `z-index` inline `BASE + i × Z_INDEX_INCREMENT` và in 1 cảnh báo. Nên override bộ token `--td-z-*` thay vì dùng cái này. |
| `Z_INDEX_INCREMENT` | `number` | `100`. Chỉ có tác dụng khi `BASE_Z_INDEX` là số. |
| `BACKDROP_BASE_OPACITY` / `BACKDROP_OPACITY_INCREMENT` | `number` | `0.5` / `0.05`. Chỉ còn để tương thích (tính vào `instance.backdropOpacity`); không còn được áp lên giao diện — scrim dùng token `--td-glass-scrim`. |

Mỗi instance trong `stack` có thêm `stackIndex`, `zIndex`, `backdropOpacity` (chỉ đọc, để tương thích).

```js
import { TdModalStackManager } from '@dazzxq/td-components/modal-stack';

window.addEventListener('beforeunload', (e) => {
  if (TdModalStackManager.getStackSize() > 0) e.preventDefault(); // còn modal đang mở (có thể chứa form dở)
});
```

## Hook & tuỳ chọn

### Tuỳ chọn `show()`

| Tuỳ chọn | Kiểu | Mặc định | Mô tả |
|---|---|---|---|
| `title` | `string` | `'Modal'` | Tiêu đề, luôn render dạng **text**. |
| `body` | `Node \| string` | `''` | Nội dung. `Node` (ưu tiên) được gắn vào body. `string` được gán bằng `innerHTML` — **cửa HTML tin cậy**, chỉ dành cho markup do developer viết, không bao giờ chứa dữ liệu người dùng. |
| `footer` | `HTMLElement \| HTMLElement[] \| null` | `null` | Phần tử footer tự dựng, gắn nguyên trạng. Bị bỏ qua nếu có `actions`. |
| `actions` | `Array<Action>` | — | Nút footer do kit dựng (thắng `footer`). Xem [Action](#action-nút-footer). |
| `size` | `string` | `'md'` | `xs` (20rem), `sm` (24rem), `md` (32rem), `lg` (42rem), `xl` (48rem), `2xl` (56rem), `3xl` (64rem), `4xl` (72rem), `5xl` (80rem), `full` (100%). Giá trị lạ → `md`. |
| `width` | `string` | `null` | Chiều rộng tuỳ ý (giá trị CSS `width` hợp lệ, ví dụ `'700px'`, `'min(90vw, 50rem)'`). Không nhận `url()`, `var()`, `;{}`, dài quá 200 ký tự. Sai → bỏ qua + `console.warn`. Vẫn bị chặn bởi bề rộng màn hình. |
| `height` | `string` | `null` | Chiều cao tuỳ ý, cùng luật như `width`. |
| `fullViewport` | `boolean` | `false` | Dialog phủ kín màn hình, không bo góc, không thành bottom sheet trên điện thoại. `width`/`height` bị bỏ qua. Body mặc định không padding và `overflow: hidden`. Từ 0.33.0 có **safe area** (tai thỏ / thanh home): header / footer **cộng thêm** `env(safe-area-inset-*)` vào padding gốc (cạnh trên của header qua token [`--td-safe-area-inset-block-start`](../reference/tokens.md#safe-area-inset-block-start), mặc định `env(safe-area-inset-top, 0px)`, từ 0.154.1), body chỉ nhận inset hai bên (khi không đặt `bodyPadding`); xem ghi chú dưới bảng class. |
| `closable` | `boolean` | `true` | Hiện nút X. `false` chỉ **ẩn nút X** — người dùng phải chọn một nút footer. |
| `escapeCloses` | `boolean` | `false` | Cho phép phím Escape đóng modal (trừ khi đang có action bận). Chỉ bật cho hộp thoại mà đóng không mất dữ liệu (ví dụ bộ chọn ngày). Xem [Vì sao không đóng khi click nền / Escape](../concepts/modal-closing.md#vì-sao-không-đóng-khi-click-nền-hoặc-escape). |
| `backdropCloses` | `boolean` | `false` | 0.78.0: bấm vào nền mờ đóng modal. Chỉ tính cú bấm **bắt đầu và kết thúc trên nền** (bôi chữ trong dialog rồi kéo ra nền không đóng), chỉ modal trên cùng, không đóng khi đang có action bận, đi qua `beforeClose` (`reason: 'backdrop'`). Không áp dụng cho hộp thoại Promise (`confirm` / `success` / `error` / `info`). Cùng luật với `escapeCloses`: chỉ bật cho hộp thoại mà đóng không mất dữ liệu. |
| `showHeader` | `boolean` | `true` | `false` → ẩn header (cả nút X); `title` trở thành `aria-label` của dialog. |
| `labelledBy` | `string` | — | K-DSU-15: `id` của một phần tử **nằm trong `body`** làm tên của dialog: `aria-labelledby` trỏ tới nó, `aria-label` bị bỏ. `id` không có trong body (kể cả tiêu đề dựng sẵn hay phần tử ngoài trang) → `console.warn`, giữ tên mặc định. Không đặt → không đổi. |
| `showFooter` | `boolean` | `true` | `false` → không render `footer`/`actions`. Footer cũng tự ẩn khi rỗng. |
| `onClose` | `(value) => void` | `null` | Gọi **đúng một lần** cho mọi đường đóng (X, action, `close`/`closeById`/`closeAll`, Escape khi `escapeCloses`), **sau khi** focus đã được trả về. `value` = `value` của action đã bấm, còn lại là `undefined`. Lỗi bị bắt và `console.error`. |
| `onShow` | `(root, payload) => void` | — | Gọi một lần sau khi modal ở trạng thái `open` (khung hình thứ hai). Không gọi nếu modal đã bị đóng trước đó. Lỗi bị bắt và `console.warn`, modal vẫn mở bình thường. `root` là phần tử `.td-modal`. |
| `onShowPayload` | `any` | — | Tham số thứ hai của `onShow`. |
| `autoFocus` | `boolean` | `true` | `false` → focus vào chính dialog thay vì field đầu tiên / phần tử `autofocus` (tránh bàn phím ảo bật lên trên điện thoại). |
| `focusTarget` | `HTMLElement` | `null` | Phần tử nhận focus ban đầu. Chỉ được dùng khi nó đã gắn vào DOM **và** nằm trong dialog (vì vậy thường là phần tử bạn truyền trong `body`). Thắng `autofocus`. |
| `bodyPadding` | `string` | — | Padding của body (giá trị CSS `padding` hợp lệ, ví dụ `'0'`, `'2rem 1rem'`). Dùng chuỗi có đơn vị: số trần như `16` bị từ chối (chỉ `0` hợp lệ). |
| `bodyOverflow` | `string` | — | `visible` \| `hidden` \| `auto` \| `scroll` \| `clip`. Giá trị khác → bỏ qua + `console.warn`. |
| `themeRoot` | `Element` | — | 0.42.0: hiển thị theo theme của vùng `[data-td-theme]` chứa phần tử này ([theming › Theme theo vùng](../customization/theming.md#popup-mở-từ-trong-vùng), ADR 0020). Không truyền → theme của trang. |
| `surface` | `'solid' \| 'glass'` | `'solid'` | 0.96.0: `'glass'` = dialog kính mờ (class `td-modal--glass`, token `--td-modal-glass-bg` / `--td-modal-glass-blur`). Giá trị khác = đục. Hộp thoại Promise bỏ qua. Xem [Nền kính mờ](../guides/modal-lifecycle-recipes.md#10-nền-kính-mờ-surface-glass-0960). |
| `motion` | `'default' \| 'fade'` | `'default'` | 0.102.0: `'fade'` = modal này chỉ mờ dần khi mở / đóng (không phóng, không trượt sheet; class `td-modal--fade`), ở mọi bề rộng. Giá trị khác = chuyển động mặc định, kể cả `fullViewport`. Hộp thoại Promise bỏ qua. Xem "Chuyển động" trong [Tuỳ biến giao diện](#tuỳ-biến-giao-diện). |
| `footerLayout` | `'fill'` | — | K-DSU-6: `'fill'` = các nút của footer chia đều bề rộng hàng (`flex: 1 1 auto`) và không xuống dòng chữ (`white-space: nowrap`) ở **mọi** bề rộng (class `td-modal--footer-fill`). Giá trị khác / không đặt = footer như cũ. Hộp thoại Promise bỏ qua. `flex-wrap` giữ nguyên (bottom sheet < 720px luôn một hàng). Gồm hiệu ứng của [`grow`](#nhãn-ngắn-và-nút-rộng-hơn-trên-điện-thoại-shortlabel-grow) cho mọi nút ở mọi bề rộng (`grow` thành thừa, vô hại); `shortLabel` vẫn đổi chữ dưới 720px. Xem [công thức](../guides/modal-confirm-recipes.md#3f-footer-chia-đều-và-class-cho-từng-phần-footerlayout-class). |
| `class`, `dialogClass`, `titleClass`, `bodyClass` | `string` | — | K-DSU-6: class của **site** (nhiều class cách nhau bằng khoảng trắng) thêm vào `.td-modal` (root), `.td-modal__dialog`, `.td-modal__title`, `.td-modal__body`, để site tô giao diện bằng CSS của mình mà không phải chạm `.td-modal__*` từ JS. Mỗi class phải là tên class thường (chữ, số, `_`, `-`; không bắt đầu bằng số / `-`) và **không** bắt đầu bằng `td-` (namespace của kit); class sai bị bỏ + `console.warn`, class đúng còn lại vẫn áp. Không phải chuỗi → bỏ qua + `console.warn`. Không đặt → không đổi. Hộp thoại Promise bỏ qua. Xem [công thức](../guides/modal-confirm-recipes.md#3f-footer-chia-đều-và-class-cho-từng-phần-footerlayout-class). |
| `beforeClose` | `({ reason, value }) => boolean \| void \| PromiseLike<boolean \| void>` | — | 0.44.0: guard của các đường đóng do người dùng (X, Escape khi `escapeCloses`, bấm nền khi `backdropCloses`, action có đóng, `requestClose`). `false` / throw / reject → ở lại. Xem [Chặn đóng khi có thay đổi chưa lưu](../guides/modal-lifecycle-recipes.md#8-chặn-đóng-khi-có-thay-đổi-chưa-lưu-beforeclose-0440). |

### Action (nút footer)

```ts
{
  label: string,                 // text của nút (luôn là text)
  variant?: 'primary' | 'secondary' | 'danger' | 'success' | 'warning' | 'info',  // mặc định / lạ → 'secondary'
  value?: any,                   // truyền cho onClose(value) khi action làm modal đóng
  close?: boolean,               // false → bấm không đóng modal (mặc định đóng)
  id?: string,                   // K-DSU-15: tên gọi của action cho TdModal.getAction() / setActionState() (duy nhất trong dialog; trùng → bỏ cái sau + console.warn)
  disabled?: boolean,            // trạng thái disabled gốc lúc mở; đổi lúc chạy bằng TdModal.setActionDisabled() (0.95.0)
  shortLabel?: string,           // nhãn ngắn khi viewport < 720px; nhãn đầy đủ = tên truy cập + tooltip (xem bên dưới)
  grow?: boolean,                // true → dưới 720px nút chiếm phần bề rộng còn trống của hàng nút ở footer
  onClick?: (ctx: { id: string, value: any, button: HTMLButtonElement }) => boolean | void | PromiseLike<any>,
}
```

Bảng kết quả của `onClick`:

| `onClick` … | Kết quả |
|---|---|
| không có, hoặc trả về `undefined` / giá trị khác `false` | Đóng modal (trừ khi `close: false`), `onClose(value)`. |
| trả về `false` (đồng bộ) | Giữ mở. |
| ném lỗi (throw) | Giữ mở, `console.error`. |
| trả về Promise | Nút bận (`aria-busy="true"` + `aria-disabled="true"` + spinner), các action khác và nút X `disabled`. Khi xong: resolve `false` → giữ mở; reject → giữ mở + `console.warn`; giá trị khác → đóng (trừ khi `close: false`). |

Trong lúc bận, bấm lại nút đó hay nút khác đều bị bỏ qua, và Escape cũng không đóng modal kể cả khi `escapeCloses`.
Đóng bằng code (`closeById`, `closeAll`) thì **vẫn** đóng được; kết quả Promise về sau bị bỏ qua.

Khi vòng bận kết thúc, mỗi nút về trạng thái `disabled` **gốc** của nó: lúc đầu là `disabled` của action, sau đó là giá
trị bạn đặt bằng `TdModal.setActionDisabled()` (0.95.0). Vì vậy gán thẳng `ctx.button.disabled` không bền (bị ghi đè sau
vòng bận) — xem [3c](../guides/modal-confirm-recipes.md#3c-khoá-nút-cho-tới-khi-dữ-liệu-sẵn-sàng-setactiondisabled-0950).

#### Nhãn ngắn và nút rộng hơn trên điện thoại (`shortLabel`, `grow`)

Hai tuỳ chọn **không bắt buộc**, mỗi action tự bật; không đặt thì footer giữ nguyên (không thêm thuộc tính, không đổi CSS).
Site không cần ghi đè CSS của kit. Công thức: [3d](../guides/modal-confirm-recipes.md#3d-nhãn-ngắn-và-nút-rộng-trên-điện-thoại-shortlabel-grow).

| Tuỳ chọn | ≥ 720px | < 720px (bottom sheet, breakpoint `md` — [utilities](utilities.md)) |
|---|---|---|
| `shortLabel: 'Lưu'` | Hiện `label`. | Hiện `shortLabel` trên một dòng (`data-td-short`); `label` đầy đủ là `aria-label` + [tooltip](tooltip.md) (`data-tooltip`, nạp lười). Đổi theo ngay khi đổi cỡ cửa sổ. |
| `grow: true` | Không đổi. | `data-td-grow` + `flex-grow: 1`: nút chiếm phần bề rộng còn trống của hàng nút. |

`shortLabel` chỉ có tác dụng khi là chuỗi khác rỗng và khác `label` (luôn là text); `grow` chỉ nhận `true`. CSS theo component:
closure `modal` đã kèm `tooltip.css`.

### Tuỳ chọn `confirm()`

| Tuỳ chọn | Kiểu | Mặc định | Mô tả |
|---|---|---|---|
| `title` | `string` | `TdModal.labels.confirmTitle` (`'Xác nhận'`) | Tiêu đề (text). |
| `message` | `string \| Node \| Array<string \| Node>` | `TdModal.labels.confirmMessage` (`'Bạn có chắc chắn?'`) | Nội dung (text). 0.59.0: mảng (mỗi chuỗi một đoạn, text) hoặc Node — [3a](../guides/modal-confirm-recipes.md#3a-nội-dung-nhiều-dòng-message-là-mảng-hoặc-node-0590). |
| `messageHtml` | `string` | — | Nội dung HTML **tin cậy** (chỉ markup của developer); thắng `message`. |
| `confirmText` | `string` | `TdModal.labels.confirm` (`'Xác nhận'`) | Nhãn nút xác nhận. |
| `cancelText` | `string` | `TdModal.labels.cancel` (`'Hủy'`) | Nhãn nút huỷ. |
| `confirmVariant` | `'primary' \| 'danger' \| 'success' \| 'warning'` | `'primary'` | Màu nút xác nhận. Giá trị khác → `primary`. |
| `onConfirm` | `() => any` | — | Gọi khi bấm xác nhận. Đồng bộ: trả `false` hoặc ném lỗi (ghi `console.error`) → giữ mở (**đổi hành vi 0.16.0**, trước đó resolve `true` và đóng); giá trị khác → `true` và đóng. Trả Promise → nút bận; resolve `false` hoặc reject → giữ mở; giá trị khác → `true` và đóng. |
| `onCancel` | `() => void` | — | Gọi đúng một lần khi bị huỷ (nút Hủy, X, `closeAll`). Lỗi bị nuốt. |
| `typeToConfirm` | `string` | — | 0.44.0: phải gõ đúng chuỗi này (≤ 100 ký tự) thì nút xác nhận mới hoạt động. Có truyền mà sai → Promise reject `TypeError`, không mở hộp thoại. Xem [Xác nhận bằng cách gõ](../guides/modal-confirm-recipes.md#3b-xác-nhận-bằng-cách-gõ-typetoconfirm-0440). |
| `themeRoot` | `Element` | — | 0.42.0: như `themeRoot` của `show()` ([bảng option `show`](#tuỳ-chọn-show)). |
| `initialFocus` | `'cancel' \| 'confirm'` | `'cancel'` | 0.98.0: nút nhận focus ban đầu. `'confirm'` cho thao tác lặp lại, không nguy hiểm (bấm Enter là xong). Giá trị khác → `'cancel'`. Có `typeToConfirm` thì ô gõ luôn thắng. |

Focus ban đầu của `confirm` nằm ở nút **Hủy** (an toàn cho thao tác nguy hiểm: nhấn Enter nhầm không xoá gì); có
`typeToConfirm` thì ở ô gõ.

Từ 0.98.0, `initialFocus: 'confirm'` đưa focus đầu sang nút xác nhận, dành cho thao tác lặp lại nhiều lần mà không
nguy hiểm (ví dụ "Chuyển bước tiếp" trên bàn xử lý đơn). Thao tác xoá / không hoàn tác được thì giữ mặc định. Phím đã
mở hộp thoại không kích hoạt nút xác nhận: giữ Enter (lặp phím) hoặc nhả Space sau khi hộp mở đều bị bỏ qua, phải nhấn
phím mới.

```js
const ok = await TdModal.confirm({ message: 'Chuyển đơn sang "Đang giao"?', initialFocus: 'confirm' });
```

### Tuỳ chọn `success()` / `error()` / `info()`

| Tuỳ chọn | Mặc định (`success` / `error` / `info`) | Mô tả |
|---|---|---|
| `title` | `TdModal.labels.successTitle` / `errorTitle` / `infoTitle` (`'Thành công'` / `'Lỗi'` / `'Thông tin'`) | Tiêu đề (text). |
| `message` | `''` (cả ba) | Nội dung (text); 0.59.0: mảng / Node như `confirm()`. 0.163.0: `success` / `error` không còn nội dung mặc định ("Thao tác đã hoàn tất" / "Đã xảy ra lỗi"): chỉ icon + tiêu đề, không có đoạn rỗng và không có `aria-describedby`. |
| `messageHtml` | — | HTML **tin cậy**; thắng `message`. |
| `okText` | `TdModal.labels.ok` (`'Đóng'`; 0.163.0, trước đó `'OK'`) | Nhãn nút duy nhất. Khi hộp thoại hỏi người dùng làm gì đó, dùng `confirm()` và truyền `confirmText` là động từ ("Xoá", "Gửi"), không dùng "OK" / "Xác nhận" chung chung. |
| `themeRoot` | — | 0.42.0: như `themeRoot` của `show()` ([bảng option `show`](#tuỳ-chọn-show)). |

### Nhãn (i18n)

```js
import { TdModal } from '@dazzxq/td-components/modal';

TdModal.labels.close = 'Close';     // aria-label nút X (đọc khi mỗi modal được tạo)
TdModal.labels.confirm = 'Confirm';
TdModal.labels.cancel = 'Cancel';
TdModal.labels.ok = 'OK';
// từ 0.16.0: tiêu đề / nội dung mặc định của các hộp thoại Promise
TdModal.labels.confirmTitle = 'Confirm';
TdModal.labels.confirmMessage = 'Are you sure?';
TdModal.labels.successTitle = 'Success';
TdModal.labels.errorTitle = 'Error';
TdModal.labels.infoTitle = 'Information';
// từ 0.44.0 (typeToConfirm): `{phrase}` được thay bằng phrase (luôn là text); nhãn thiếu `{phrase}` → phrase nối vào cuối
TdModal.labels.typeToConfirmLabel = 'Type {phrase} to confirm';
TdModal.labels.typeToConfirmMismatch = 'Does not match — type {phrase}';
TdModal.labels.typeToConfirmMatched = 'Matches, you can confirm';
```

Từ 0.163.0 `success` / `error` không có nội dung mặc định (trước đó "Thao tác đã hoàn tất" / "Đã xảy ra lỗi"). Muốn có
nội dung thì truyền `message` mỗi lần; `confirm()` giữ nút "Xác nhận" mặc định, nên truyền `confirmText` là động từ cụ thể.

## Tuỳ biến giao diện

Token riêng của modal (đặt trong `:root` hoặc một selector hẹp hơn, xem [theming](../customization/theming.md)):

| Token | Mặc định | Tác dụng |
|---|---|---|
| `--td-modal-w-xs` … `--td-modal-w-5xl` | `20rem`, `24rem`, `32rem`, `42rem`, `48rem`, `56rem`, `64rem`, `72rem`, `80rem` | Bề rộng tối đa theo `size`. |
| `--td-modal-w-full` | `100%` | Bề rộng của `size: 'full'`. |
| `--td-modal-gap` | `var(--td-space-md)` | Khoảng cách từ dialog tới mép màn hình. |
| `--td-modal-radius` | `var(--td-glass-radius)` | Bo góc dialog. |
| `--td-modal-sheet-radius` | `24px` | Bo góc trên của bottom sheet (< 720px; trước 0.34.0: ≤ 640px). |
| `--td-modal-pad-x` | `var(--td-space-lg)` | Padding ngang header / body / footer. |
| `--td-modal-pad-y` | `var(--td-space-md)` | Padding dọc của body. |
| `--td-modal-enter-dur` | `300ms` | (0.22.1, trước là `260ms`) Thời lượng **transform** khi hiện (phóng từ `scale(0.95)` / sheet trượt lên). |
| `--td-modal-enter-ease` | `cubic-bezier(0.34, 1.56, 0.64, 1)` | (0.22.1) Đường cong transform khi hiện — kiểu lò xo, vượt nhẹ quá 1 rồi về. |
| `--td-modal-fade-dur` | `200ms` | (0.22.1) Thời lượng **mờ dần** (opacity) khi hiện. |
| `--td-modal-fade-ease` | `var(--td-modal-ease)` | (0.22.1) Đường cong opacity khi hiện. |
| `--td-modal-ease` | `cubic-bezier(0.25, 0.46, 0.45, 0.94)` | Tên cũ (0.21.0, khi đó là đường cong chung lúc hiện). Từ 0.22.1 là đường cong **mờ dần** (`--td-modal-fade-ease` lấy từ nó); site đã ghi đè vẫn có tác dụng lên phần opacity. Đường cong transform giờ là `--td-modal-enter-ease`. |
| `--td-modal-exit-dur` | `200ms` | (0.22.1, trước là `180ms`) Thời lượng transform khi ẩn (thu về `scale(0.95)`). Đặt dài hơn thì kit chờ đủ rồi mới gỡ khỏi DOM. |
| `--td-modal-exit-fade-dur` | `150ms` | (0.22.1) Thời lượng mờ dần khi ẩn — cả dialog lẫn scrim. |
| `--td-modal-exit-ease` | `cubic-bezier(0.4, 0, 0.2, 1)` | (0.22.1, trước là ease-in) Đường cong khi ẩn (transform, opacity, scrim). |
| `--td-modal-scrim-dur` / `--td-modal-scrim-ease` | `120ms` / `ease-out` | (0.22.1, trước là `240ms` / `ease-in-out`) Scrim mờ dần khi hiện. |
| `--td-modal-sheet-ease` | `cubic-bezier(0.32, 0.72, 0, 1)` | (0.22.1) Đường cong sheet trượt lên trên điện thoại — không vượt (vượt sẽ hở khe dưới đáy). |
| `--td-modal-glass-bg` | `var(--td-glass-bg-strong)` (94 %) | (0.96.0) Nền dialog khi `surface: 'glass'`. Theo theme (sáng / tối). |
| `--td-modal-glass-blur` | `var(--td-glass-blur)` (`blur(12px)`) | (0.96.0) Độ mờ phía sau dialog khi `surface: 'glass'`. |
| `--td-modal-enter-from` | `scale(0.95)` | (0.22.1, trước là `translateY(12px) scale(0.98)`) Tư thế bắt đầu của dialog (desktop). `none` = chỉ mờ dần. Từ 0.102.0 modal toàn màn hình cũng dùng token này (trước đó luôn là `none`); một modal riêng: `motion: 'fade'`. |

Token dùng chung có ảnh hưởng: `--td-z-modal` (`10400`), `--td-glass-scrim` (màu lớp phủ nền, không làm mờ),
các token bề mặt (`--td-glass-solid`, `--td-glass-border`, `--td-glass-shadow-lg`, `--td-glass-fg`).

Custom property **theo từng modal** — kit ghi bằng CSSOM từ tuỳ chọn JS lên `.td-modal__dialog`; đừng tự đặt trong CSS
chung trừ khi bạn muốn áp cho mọi modal:

| Property | Từ tuỳ chọn |
|---|---|
| `--td-modal-w` | `width` |
| `--td-modal-h` | `height` |
| `--td-modal-body-pad` | `bodyPadding` |
| `--td-modal-body-overflow` | `bodyOverflow` |

**Chừa chỗ thanh cuộn trong thân (0.126.0)** — `.td-modal__body` có `scrollbar-gutter: var(--td-modal-body-gutter, stable)`:
với thanh cuộn cổ điển (Windows, macOS "luôn hiện thanh cuộn"), thân chừa sẵn rãnh thanh cuộn nên nội dung không nhích
sang trái khi thân dài ra và bắt đầu cuộn. Thanh cuộn overlay (macOS mặc định, điện thoại) không chiếm chỗ → không đổi gì.
Thân không cuộn thì không chừa rãnh (không có dải trống): modal `fullViewport`, `bodyOverflow` là `visible` / `hidden` / `clip` (kit tự đặt biến = `auto` trên dialog), và các thân không cuộn của kit (lịch dạng sheet của datetime-picker / datetime-range, bước cắt ảnh, media-picker). Về hành vi cũ: `:root { --td-modal-body-gutter: auto; }`
(hoặc đặt trên một `.td-modal` cụ thể).

```css
/* Modal rộng hơn một chút cho toàn site, sheet ít bo hơn */
:root {
  --td-modal-w-md: 36rem;
  --td-modal-sheet-radius: 16px;
}
```

Giao diện (0.20.0, minimal surfaces): dialog **nền đặc** `--td-glass-solid` (trắng / `#1c1c1e` ở dark), viền mảnh
`--td-glass-border`, một bóng mềm `--td-glass-shadow-lg`, không blur; scrim phía sau không làm mờ.
Tương phản cao → nền `--td-color-surface`, viền rõ, không bóng.

**Chuyển động (0.22.1, mang từ dcms-modal sang):**

- **Mở:** scrim mờ dần 0 → 1 trong 120ms (`ease-out`); dialog mờ dần trong 200ms
  (`cubic-bezier(0.25, 0.46, 0.45, 0.94)`) và phóng từ `scale(0.95)` về kích thước thật trong 300ms với đường cong lò
  xo `cubic-bezier(0.34, 1.56, 0.64, 1)` (vượt nhẹ ~1–2% rồi về — cảm giác "bật" như dcms).
- **Đóng:** thu về `scale(0.95)` trong 200ms, mờ dần (dialog + scrim) trong 150ms, cùng đường cong
  `cubic-bezier(0.4, 0, 0.2, 1)`. Kit đọc transition dài nhất trong computed style rồi mới gỡ modal khỏi DOM.
- **Điện thoại (< 720px — 0.34.0, trước đó ≤ 640px):** bottom sheet vẫn trượt từ dưới lên (300ms, `--td-modal-sheet-ease`, không vượt) và mờ dần
  200ms; khi đóng trượt xuống 200ms / mờ 150ms.
- **Toàn màn hình (`fullViewport`, 0.102.0):** chuyển động như modal thường: từ 720px phóng từ `scale(0.95)` + mờ dần,
  dưới 720px trượt từ dưới lên như sheet (không vượt), giống media picker từ 0.62.0. Trước 0.102.0 chỉ mờ dần; muốn
  giữ kiểu cũ cho một modal thì `motion: 'fade'`, cho cả site thì `.td-modal--viewport .td-modal__dialog {
  --td-modal-enter-from: none; }` trong CSS của site (ngoài `@layer`, nên thắng ở mọi bề rộng).
- **`motion: 'fade'` (0.102.0):** modal đó chỉ mờ dần, ở mọi bề rộng (kể cả sheet trên điện thoại).
- **`prefers-reduced-motion: reduce`:** chỉ mờ dần 120ms (`linear`), không trượt, không scale; khi đóng kit chờ hết lần mờ dần đó (đọc từ computed style) rồi mới gỡ modal.
- **Trang không bị giật ngang (0.22.1; 0.150.0 đổi mặc định):** khi modal mở, trang bị khoá cuộn (`overflow: hidden`
  trên `<html>`). Với thanh cuộn kiểu cổ điển (Windows, macOS bật "luôn hiện thanh cuộn") việc này làm mất thanh cuộn →
  trang rộng thêm ~15px. Kit giữ trang đứng yên theo một trong ba cách, chọn một lần khi overlay đầu tiên mở:
  - **Mặc định (0.150.0): đệm.** Cộng bề rộng thanh cuộn vào `padding-inline-end` của `<html>` và đặt biến
    `--td-scroll-lock-gap` (bề rộng đó, px) trên `<html>`. Không giữ rãnh, nên lớp phủ (modal, drawer, lightbox, loading)
    phủ kín tới mép phải, không còn vệt; modal không thụt theo biến này (0.150.0, trước đó `inset-inline-end:
    var(--td-scroll-lock-gap)` làm bottom sheet hụt ~15px). Phần tử cố định của kit vẫn hiện trong lúc khoá (toast,
    [nút lên đầu trang](scroll-top.md)) cộng biến vào mép cuối nên không nhích. Phần tử `position: fixed` neo mép phải của
    site muốn đứng yên thì làm tương tự: `inset-inline-end: calc(<giá trị> + var(--td-scroll-lock-gap, 0px))`. Khi modal đóng,
    thanh cuộn hiện lại lúc dialog đang mờ dần (150ms) nên dialog đang đóng dịch tối đa nửa bề rộng thanh cuộn.
  - **Site có `html { scrollbar-gutter: stable }`:** kit tôn trọng rãnh của site: không đệm, không đặt biến, rãnh vẫn còn
    (và được tô màu, xem dưới).
  - **Chọn giữ rãnh (cách mặc định tới 0.149):** đặt token `--td-scroll-lock-strategy: gutter` trên `:root` (CSS của site,
    đọc một lần khi khoá) → kit đặt `scrollbar-gutter: stable` inline trên `<html>` trong lúc khoá. Rãnh chỉ có nền của
    `<html>` nên kit tô nó (mục dưới). Giá trị khác hoặc không đặt = mặc định.

  Cách giữ rãnh nào không giữ được (trình duyệt không hỗ trợ `scrollbar-gutter`, hoặc Chromium với `::-webkit-scrollbar`
  tự style) thì chuyển sang cách đệm. Giá trị inline cũ của site trên `<html>` được trả lại y nguyên khi đóng modal cuối cùng.
- **Dải thanh cuộn được tô màu scrim (0.91.0; 0.150.0: chỉ khi còn rãnh — site có `scrollbar-gutter: stable` hoặc chọn
  `--td-scroll-lock-strategy: gutter`; cách đệm không tô vì lớp phủ đã che kín):** dải giữ chỗ ấy chỉ có nền của `<html>` và lớp phủ `position: fixed`
  không che tới, nên trước đây còn một vệt sáng bên phải. Khi có overlay mở (modal, drawer, loading, lightbox), kit tô
  `background-color` inline của `<html>` bằng màu scrim của các overlay đang mở (0.138.2: hoà lần lượt từ dưới lên, trước đó
  chỉ overlay trên cùng) lên màu nền trang (nền `<html>`,
  không có thì `<body>`, không có nữa thì trắng): không cần cấu hình, đổi tức thì (không fade), chỉ khi thực sự có dải
  giữ chỗ (thanh cuộn overlay kiểu macOS mặc định không có dải thì kit không đụng nền). Nền inline cũ (kể cả
  `!important`) được trả lại khi overlay cuối đóng.
- **Modal `fullViewport` và media picker: dải mang màu bề mặt (0.138.1):** bề mặt tràn màn hình nằm sát dải, nên dải
  lấy màu nền của chính dialog (hoà lên màu nền trang) thay vì màu scrim: không còn vệt xám cạnh panel trắng (hay vệt
  gần đen cạnh panel tối). Modal căn giữa mở chồng lên thì dải thành scrim của nó phủ lên màu bề mặt, đóng lại thì về màu
  bề mặt. Hộp cắt ảnh (0.138.2) cũng vậy: màu scrim khi nằm giữa, màu bề mặt khi tràn màn hình (< 720px hoặc thấp ≤ 500px,
  đổi ngay khi xoay / đổi cỡ cửa sổ); mở từ media picker thì scrim của nó phủ lên màu bề mặt picker.
- **Site tự đặt `html { scrollbar-gutter: stable }` (0.99.0):** dải giữ chỗ của site cũng được tô, kể cả khi trang
  ngắn không cuộn (dải trống, trước đây kit đo ra 0 nên để lại vệt sáng). Trang dài thì kit không cộng thêm padding,
  nên không còn hai dải chồng nhau. Kit đo dải bằng một phần tử `position: fixed` tạm thời (chỉ ghi qua CSSOM), không
  cần cấu hình gì.

Đây là ngoại lệ có chủ ý với luật "không scale trang trí" của minimal surfaces — chỉ áp cho modal. Logic trạng thái
(`data-state="opening|open|closing"`) không đổi; chỉ có CSS. Muốn modal chỉ mờ dần (không phóng):

```css
:root { --td-modal-enter-from: none; }
/* Muốn phóng êm, không vượt (không "bật" lò xo): */
:root { --td-modal-enter-ease: cubic-bezier(0.4, 0, 0.2, 1); }
```

<a id="overlay-inset"></a>
**Thanh cố định đầu trang (0.152.0):** Lớp gốc (kể cả nền mờ) bắt đầu dưới thanh đó và thấp đi tương ứng, nên hộp thoại không bị thanh che và không tràn đáy. Site có thanh dính ở đầu `<body>` (ví dụ dải cảnh báo) đặt `:root { --td-overlay-inset-block-start: var(--chieu-cao-thanh); }`; mặc định `0px` không đổi gì. Chi tiết: [Token › Lớp phủ dưới thanh đầu trang](../reference/tokens.md#overlay-inset-block-start).

## Cấu trúc DOM & class

Mỗi modal đang mở là một phần tử gắn thẳng vào `<body>`:

```html
<div id="td-modal-…" class="td-modal td-modal--md" data-state="open">   <!-- + td-modal--glass khi surface: 'glass'; + td-modal--footer-fill khi footerLayout: 'fill'; + class của site khi `class` -->
  <div class="td-modal__backdrop" aria-hidden="true"></div>
  <div class="td-modal__dialog td-glass-surface td-glass-surface--strong td-glass-surface--lg"
       role="dialog" aria-modal="true" aria-labelledby="td-modal-…-title" tabindex="-1">
    <div class="td-modal__header">
      <h2 class="td-modal__title" id="td-modal-…-title">Tiêu đề</h2>
      <button type="button" class="td-modal__close" aria-label="Đóng">
        <span class="td-modal__close-icon" data-td-icon="close" aria-hidden="true"><svg class="td-icon td-icon--m" data-icon="close" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg></span>
      </button>
    </div>
    <div class="td-modal__body">…</div>
    <div class="td-modal__footer">…nút .td-btn…</div>
  </div>
</div>
```

| Class / attribute | Ý nghĩa |
|---|---|
| `.td-modal--{xs…5xl\|full}` | Size. |
| `.td-modal--viewport` | `fullViewport: true`. Cao `100dvh` (không dùng `vh`). |
| `[data-state="opening\|open\|closing"]` | Vòng đời. Modal `closing` không nhận click, dialog của nó có `inert`; phần tử bị gỡ sau tối thiểu 240ms (dài hơn nếu `--td-modal-exit-dur` hoặc thời lượng đo được lớn hơn) (reduced motion: sau lần mờ dần 120ms). |
| `[data-covered]` | Có modal khác chồng lên trên → dialog chuyển nền đặc. |
| `.td-modal__header[hidden]`, `.td-modal__close[hidden]`, `.td-modal__footer[hidden]` | Ẩn theo `showHeader`, `closable`, footer rỗng. |
| `role="alertdialog"` + `aria-describedby="{id}-message"` | Trên các hộp thoại Promise (`confirm`, `success`, `error`, `info`). |
| `.td-modal__message`, `.td-modal__message--{success\|error\|info}`, `.td-modal__icon`, `.td-modal__text` | Khối nội dung của hộp thoại Promise. |
| `.td-modal__text--blocks` | 0.59.0: `message` là mảng / Node — `div.td-modal__text.td-modal__text--blocks` > `p` / node của bạn (bỏ margin mặc định, cách nhau `--td-space-sm`). |
| `.td-modal__confirm-field.td-field` > `label.td-field__label[for]` (+ `strong.td-modal__phrase`) + `input.td-field__control` + `span.td-field-error[hidden]` + `span.td-modal__confirm-status.td-sr-only[role=status]` | 0.44.0 `typeToConfirm`: ô gõ dưới nội dung (dùng lại field.css). Nút xác nhận `[aria-disabled="true"]` khi chưa khớp; ô `[aria-invalid="true"]` + `aria-errormessage` khi bấm lúc chưa khớp. |

Chỉ `.td-modal__body` cuộn; header và footer luôn đứng yên. Trên màn hình < 720px (0.34.0; trước đó ≤ 640px) modal thường thành bottom sheet (không có cử
chỉ kéo); `fullViewport` thì không, vẫn phủ kín. Khi modal mở, trang được khoá cuộn (một khoá cho cả chồng, đặt trên `<html>` và khôi phục
đúng giá trị `overflow` cũ).

**Chrome gọn dưới 720px (0.36.0).** Đo ở 360 / 390px, header + footer chiếm ~70 % một hộp xác nhận một câu. Giờ dưới
720px (mọi modal, kể cả `fullViewport` và hộp thoại lồng của media picker): header `padding-block: 0.375rem`, **bỏ đường
kẻ dưới** (viền trong suốt) → cao ≤ 56px; footer `padding-block: 0.5rem` → ≤ 64px. Modal thường (không `fullViewport`):
nút footer **một hàng** (không xuống dòng), **dồn về cuối** như trên màn rộng (0.114.1; 0.36.0–0.114.0 chia đều bề rộng
`flex: 1 1 0`, nhưng nút ghost không có nền và viên nút không giãn theo nên trông lệch). Với
`fullViewport` safe area vẫn cộng vào: header `calc(0.375rem + var(--td-safe-area-inset-block-start))`, footer `calc(0.5rem +
env(safe-area-inset-bottom))`. Từ 720px trở lên không đổi.

**Safe area của `fullViewport` (0.33.0).** Trên máy có tai thỏ / thanh home (cần `<meta name="viewport"
content="…, viewport-fit=cover">` thì inset mới khác 0), `.td-modal--viewport` **cộng** inset vào padding gốc chứ không
thay: header `padding-top: calc(var(--td-space-sm) + var(--td-safe-area-inset-block-start))` (token mặc định `env(safe-area-inset-top, 0px)`, từ 0.154.1; trang không có `viewport-fit=cover` có thể đặt `0px`, xem [Token](../reference/tokens.md#safe-area-inset-block-start)), footer `padding-bottom` tương tự
với inset dưới, header / footer hai bên `calc(var(--td-modal-pad-x) + env(safe-area-inset-left|right, 0px))`. Body chỉ
nhận inset trái / phải (không cộng `--td-modal-pad-x`), và chỉ khi không đặt `bodyPadding` (`bodyPadding` vẫn thắng).
Inset bằng 0 (máy tính, đa số trình duyệt) → padding y như trước.

Kit không đọc markup server-render cho modal — modal luôn do JS dựng. Nếu cần nội dung soạn sẵn ở phía server, đặt nó
trong `<template>` rồi truyền `template.content.cloneNode(true)` làm `body`.

**Class chỉ dùng làm hook JS (0.150.0):** `td-modal__confirm-status`. JS gắn các class này; chúng cố ý không có rule trong `td.css` (phần tử được style bằng class khác, là giá trị mặc định, hoặc không cần style) nên không có trong `td-classes.json`. Xem [Tên class › Hook JS](../guides/class-names.md#class-names-js-hooks).

## Bàn phím & trợ năng

- **Mở:** focus vào dialog ngay lập tức, rồi (sau khi bố trí xong) chuyển tới: `focusTarget` → phần tử `autofocus`
  đầu tiên dùng được trong body / footer (0.57.1 — đã gắn DOM, focus được, không disabled, không ẩn; host như
  `<td-input-field autofocus>` chuyển focus vào ô nhập của nó) → field đầu tiên trong body (`input`, `textarea`,
  `select` không disabled) → phần tử focus được đầu tiên không phải nút X → nút X → chính dialog. `autoFocus: false` →
  chính dialog. `confirm` → nút Hủy.
- **Tab / Shift+Tab:** bị giữ trong dialog (focus bị kéo lại nếu lọt ra ngoài). Nút đóng của [toast](toast.md) đang hiện
  cũng nằm trong vòng Tab, để toast không bị "kẹt" sau modal.
- **Escape:** mặc định **không làm gì** nhưng bị modal "nuốt" — không lọt xuống lightbox hay lớp dưới. Với
  `escapeCloses: true`, Escape đóng modal (trừ khi đang bận). Nếu có lớp cao hơn đang mở bên trong modal (menu dropdown,
  tooltip) thì Escape đóng lớp đó trước.
- **Bấm nền:** mặc định không đóng (focus vẫn ở trong dialog). Với `backdropCloses: true`, cú bấm (chuột hoặc chạm)
  bắt đầu và kết thúc trên nền đóng modal trên cùng.
- **UI ngoài mở chồng (0.96.0):** khi một UI ngoài đã khai báo (`registerExternalOverlay` / `data-td-external-overlay`)
  đang hiện trên modal, Tab và Escape thuộc về nó, nó không bị `inert`, bấm nền không đóng modal; nó đóng mà mang focus
  đi thì focus quay về dialog. Hai `aria-modal` cùng lúc là chuyện của thư viện ngoài — kit không gắn `aria-hidden` lên
  UI ngoài hay lên dialog. Xem [Mở UI ngoài chồng lên modal](../guides/modal-lifecycle-recipes.md#11-mở-ui-ngoài-chồng-lên-modal-registerexternaloverlay-0960).
- **Nền:** mọi thứ bên dưới (trang, modal thấp hơn, lightbox) bị `inert` — không click, không focus, trình đọc màn hình
  bỏ qua. Dropdown, menu, tooltip, toast mở ra từ bên trong modal vẫn dùng được.
- **Đóng:** focus trả về phần tử đã mở modal (nếu modal này đang ở trên cùng), **trước** khi `onClose` chạy. Nếu phần tử
  đó không còn, focus về dialog đang ở trên cùng. Đóng một modal ở dưới thì focus không bị xê dịch. `closeAll()` → focus
  về opener của modal dưới cùng.
- **Tên:** dialog được đặt tên bởi `<h2>` tiêu đề (`aria-labelledby`), hoặc `aria-label` = `title` khi
  `showHeader: false`. Hộp thoại Promise có `aria-describedby` trỏ tới nội dung.
- Trên thiết bị cảm ứng (`pointer: coarse`) nút X có vùng chạm tối thiểu `--td-touch-min`.
- Forced colors (Windows High Contrast): viền header/footer, nút X, icon dùng màu hệ thống.

<a id="vì-sao-không-đóng-khi-click-nền-hoặc-escape"></a>

→ Chuyển sang [Modal: vì sao không đóng khi click nền hoặc Escape](../concepts/modal-closing.md).

## Bảo mật

| Nơi nhận nội dung | Cách render | Được đưa dữ liệu người dùng? |
|---|---|---|
| `title`, `message`, `label` của action, `confirmText`, `cancelText`, `okText` | text (`textContent`) | Có |
| `message` dạng mảng (0.59.0) | chuỗi → `<p>` + `textContent`; Node → gắn nguyên | Có (chuỗi; Node thì như `body` dạng Node) |
| `message` dạng `Node` (0.59.0) | gắn nguyên node | Có (miễn là bạn tự tạo node bằng DOM API / `textContent`) |
| `body` dạng `Node` | gắn nguyên node | Có (miễn là bạn tự tạo node bằng DOM API / `textContent`) |
| `body` dạng `string` | `innerHTML` | **Không** — cửa HTML tin cậy |
| `messageHtml` | `innerHTML` | **Không** — cửa HTML tin cậy |
| `width`, `height`, `bodyPadding` | CSSOM, kiểm tra bằng `CSS.supports`, cấm `url()` / `var()` | Không nên (chỉ giá trị của developer) |

Nếu cần hiển thị dữ liệu người dùng có định dạng, hãy dựng node bằng `document.createElement` + `textContent`, hoặc
escape theo ngữ cảnh trước (xem [hướng dẫn bảo mật](../guides/security.md)). Modal không dùng `style="…"` hay chèn
`<style>` nên chạy được dưới CSP nghiêm ngặt.

## Cảm ứng

- Khi bàn phím ảo mở, gốc lớp phủ co theo vùng nhìn thấy (`visualViewport`): dialog giữa, sheet `< 720` và `--viewport` nằm gọn trên bàn phím, footer luôn thấy; thân dialog cuộn tới ô đang nhập (cả nhãn và dòng lỗi). Kit không gọi `focus()` / `scrollIntoView()` và không can thiệp khi người dùng đang pinch zoom.
- Site override chiều cao con của modal: dùng `100%` (của gốc), không `100dvh`. Nút đóng có hình nhấn.

Chuẩn chung: [Cảm ứng](../guides/touch.md).

## Lưu ý & lỗi thường gặp

- **Popup trong modal (0.21.1):** modal mới mở bằng code (timer, hết phiên…) đóng mọi dropdown / menu / hovercard
  / tooltip đang mở của lớp dưới — không còn popup nổi trên modal mới, focus và Escape thuộc modal mới. Modal đóng → các
  popup trong nó đóng ngay; focus đang ở ô tìm kiếm của dropdown vẫn được trả về opener của modal.
- **Lightbox mở từ trong modal (0.21.1)** nằm trên modal và dùng được (bàn phím, focus); đóng → modal dùng lại bình
  thường. Modal mở từ lightbox đó lại nằm trên lightbox. Lớp mở sau thắng (z-index CSSOM = z-index thực của lớp dưới +
  1, theo đúng token `--td-z-*` site đã đổi và `TdModalStackManager.BASE_Z_INDEX`); loading / toast / tooltip / popup
  vẫn ở trên.
- **Node truyền vào `body` bị "chuyển" vào modal và bị xoá cùng modal khi đóng.** Nếu bạn lấy một phần tử đang có trên
  trang (`document.querySelector('#form')`), nó sẽ biến mất khỏi trang sau khi đóng. Hãy tạo node mới hoặc clone từ
  `<template>`.
- **Đổi hành vi 0.16.0 — `onConfirm` đồng bộ trả `false` hoặc ném lỗi giữ hộp thoại mở** (giống `onClick` của
  `actions`; lỗi được ghi `console.error`). Trước 0.16.0 hai trường hợp này resolve `true` và đóng. `confirm()` chỉ
  resolve khi người dùng xác nhận thành công hoặc huỷ / đóng, nên code dựa vào "ném lỗi vẫn đóng" cần sửa lại.
- **Chọn focus ban đầu bằng `autofocus` (0.57.1).** Không đặt gì thì focus rơi vào **input đầu tiên** của body — với
  một bảng có cột công tắc (switch) đứng trước form, đó là công tắc của dòng đầu, không phải ô bạn muốn gõ. Đặt
  `autofocus` lên field chính (hoặc nút chính, kể cả nút trong `footer` tự dựng) là đủ, không cần giữ tham chiếu để
  truyền `focusTarget`:

  ```js
  TdModal.show({
    title: 'Sửa nhóm',
    body: `${tableHtml}<td-input-field label="Tên nhóm" autofocus></td-input-field>`,
  });
  ```

  Phần tử `autofocus` bị disabled / ẩn được bỏ qua (lấy cái dùng được tiếp theo, hết thì về thứ tự cũ).
  `focusTarget` vẫn thắng; `autoFocus: false` vẫn focus chính dialog.
- **`closable: false` không làm modal "không đóng được"** — nó chỉ ẩn nút X. Hãy luôn cho người dùng ít nhất một nút
  footer để thoát.
- **`bodyPadding: 16` (số) bị từ chối** với `console.warn`; viết `'16px'` hoặc `'1rem'`.
- **Kiểm tra `console.warn` khi `width`/`height` không có tác dụng** — giá trị bị loại vì không hợp lệ hoặc chứa `var()`.
- **`onShow` không chạy nếu modal bị đóng ngay trong cùng khung hình** mở nó.
- Z-index: mọi modal dùng chung `--td-z-modal` (10400) và xếp theo thứ tự DOM. Nếu site có header cố định với z-index
  lớn hơn 10400, hãy nâng **cả bộ** token `--td-z-*` thay vì dùng `TdModalStackManager.BASE_Z_INDEX`.
- [Loading](loading.md) (`--td-z-loading` 10480) phủ lên trên modal; [toast](toast.md) (10500) và [tooltip](tooltip.md)
  (10510) hiện trên cả hai.
- **UI ngoài (wp.media, dialog thư viện khác) mở từ trong modal không bấm được** → chưa khai báo nó là UI ngoài
  ([mục 11](../guides/modal-lifecycle-recipes.md#11-mở-ui-ngoài-chồng-lên-modal-registerexternaloverlay-0960)), hoặc nó nằm lồng sâu (đăng ký khung ngoài cùng
  dưới `<body>`), hoặc `z-index` của nó thấp hơn modal (nâng `z-index` của nó).
- **Khi wp.media mở trên modal, nền tối chồng hai lớp** (scrim của td + nền của wp.media) — cố ý, kit không đụng giao
  diện UI ngoài.

## Xem thêm

- [Lớp nổi, inert và bàn phím](../concepts/how-it-works.md)
- [Hook & callback theo component](../customization/hooks.md)
- [Theming (token, bề mặt, dark)](../customization/theming.md) · [Styling & override CSS](../customization/styling.md)
- [Trợ năng](../guides/accessibility.md) · [Bảo mật](../guides/security.md) · [CSP](../guides/csp.md)
- [Button](button.md) (class `.td-btn` dùng cho footer tự dựng) · [Datetime picker](datetime-picker.md) (ví dụ `escapeCloses`)
