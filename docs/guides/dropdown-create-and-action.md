[Tài liệu](../README.md) › [Hướng dẫn](README.md) › Dropdown: dòng "Thêm mới" và chế độ chọn để thêm

# Dropdown: dòng "Thêm mới" và chế độ chọn để thêm

Công thức cho dòng "＋ Thêm mới" (`create-label`) và `mode="action"` của [`<td-dropdown>`](../components/dropdown.md). Tra cứu attribute / property / event: [trang Dropdown](../components/dropdown.md).

<a id="td-dropdown-create-and-action-10"></a>
## 10. Dòng "＋ Thêm mới" ở cuối menu (`create-label`, 0.22.0)

Cho người dùng thêm một mục **mới** ngay trong dropdown (ví dụ thêm film / máy / lab vào catalog rồi chọn luôn), thay
cho nút riêng bên dưới hoặc option giả kiểu `__new__`:

```html
<td-dropdown id="film" name="film" label="Film" create-label="Thêm film mới"></td-dropdown>
```

Menu có thêm **một dòng hành động cố định ở đáy** (icon `plus`, chữ màu accent, đậm, có đường kẻ phía trên), nằm ngoài
vùng cuộn nên danh sách dài cuộn tới đâu dòng này vẫn luôn thấy:

- **Không bao giờ là một giá trị**: bấm vào không đổi lựa chọn, không phát `change`, không vào `FormData`, không ảnh
  hưởng `required`.
- **Không bị lọc** khi tìm, vẫn hiện khi danh sách rỗng / không có kết quả (thông báo "Không tìm thấy kết quả" nằm phía
  trên danh sách, dòng tạo luôn ở cuối).
- Chưa gõ gì → chữ là `create-label`. Đang gõ trong ô tìm kiếm → chữ là `TdDropdown.labels.createWithQuery` với
  `{query}` = chữ đã gõ (trim hai đầu), mặc định `Thêm “Portra 400”`. Chữ luôn đưa vào dạng **text** (đã escape) — gõ
  `<img onerror>` chỉ hiện ra đúng chuỗi đó.
- Kích hoạt bằng chuột, hoặc `Enter` / `Space` khi dòng đang active (`↑` `↓` `Home` `End` `PageUp` `PageDown` đi tới
  được như một mục cuối danh sách; type-ahead bỏ qua nó).

Khi kích hoạt, **theo đúng thứ tự**:

1. Chụp `query` = chữ trong ô tìm kiếm, **chỉ trim hai đầu**, giữ nguyên hoa / thường và dấu (`''` khi không có ô tìm
   kiếm hoặc chưa gõ).
2. Đóng menu (giải phóng lớp nổi của dropdown) và trả focus về trigger.
3. Gọi `onCreate(query)` (nếu có) rồi phát event `create` với `detail: { query }` — **cùng** bản chụp ở bước 1.

Vì menu đã đóng **trước** khi handler chạy, mở một modal chồng trong handler là an toàn (modal mới nằm trên cùng, nhận
focus; đóng nó thì focus về lại trigger của dropdown). Luồng điển hình — dropdown nằm trong một modal phiếu, bấm
"Thêm film mới" mở modal thứ hai, lưu xong thì mục mới được chọn:

```js
import { TdModal } from '@dazzxq/td-components/modal';

const film = document.getElementById('film');
film.addEventListener('create', (e) => {
  const name = document.createElement('input');
  name.value = e.detail.query;               // "Portra 400" nếu người dùng đã gõ trong ô tìm kiếm
  TdModal.show({
    title: 'Thêm film',
    body: name,
    actions: [
      { label: 'Huỷ' },
      {
        label: 'Lưu',
        variant: 'primary',
        // trả Promise → nút "Lưu" bận tới khi xong, rồi modal tự đóng (ném lỗi / reject → modal giữ nguyên)
        onClick: async () => {
          const saved = await api.createFilm({ name: name.value });   // { id, name } từ server
          film.options = [...film.options, { value: saved.id, label: saved.name }];
          film.setValue(saved.id);                                    // chọn mục mới
        },
      },
    ],
  });
});
```

**Lưu ý:** `setValue()` **không** phát `change` (cũng như `options = […]`). Nếu phần còn lại của form đang nghe
`change` để cập nhật (giá, phụ thuộc…), hãy tự gọi lại logic đó sau `setValue()`, hoặc tự phát:
`film.dispatchEvent(new CustomEvent('change', { bubbles: true, detail: { value: saved.id, item: film.getSelectedItem() } }))`.

Gỡ attribute (`removeAttribute('create-label')` hoặc `createLabel = ''`) → dòng biến mất. Dropdown `disabled` không mở
được nên dòng cũng không kích hoạt được. Adapter PHP: `td_dropdown(..., ['create_label' => 'Thêm film mới'])` (dòng chỉ
có khi JS đã nạp — bản `<select>` native không có nó).

<a id="td-dropdown-create-and-action-11"></a>
## 11. Chế độ "chọn để thêm" (`mode="action"`, 0.85.0)

Dùng khi dropdown là một **nút thêm**, không phải ô chọn giá trị. Ví dụ "+ Thêm mẫu khuyến mãi": mỗi lần chọn là thêm một mục vào danh sách bên dưới.

```html
<td-dropdown id="ds-campaign-add" mode="action" placeholder="Thêm mẫu khuyến mãi" trigger-meta="4/10"
             aria-label="Thêm mẫu khuyến mãi" create-label="Tạo mẫu khuyến mãi mới" max-height="8"></td-dropdown>
```

```js
const add = document.getElementById('ds-campaign-add');
add.groups = [{ key: 'public', label: 'Đang hiện' }, { key: 'hidden', label: 'Đang tắt' }];
add.options = templates.map((t) => ({ value: t.id, label: t.name, group: t.group, icon: t.icon }));
add.addEventListener('pick', (e) => {
  addTemplate(e.detail.item);                         // site tự thêm vào danh sách của mình
  add.setAttribute('trigger-meta', `${count()}/10`);  // cập nhật số đếm trên trigger
  if (count() >= 10) add.disabled = true;             // đủ trần → tắt cả ô
});
```

Hợp đồng:

- **Không giữ giá trị.** Chọn một option thì phát `pick` `{ value, item }` (và `onPick(item)` chạy trước). Sau đó menu đóng và focus về trigger. Ngoài ra:
  - không phát `change`;
  - không vào `FormData`, kể cả khi có `name`;
  - `required` không có tác dụng;
  - không có dòng "Không chọn" (`allow-clear` bị bỏ qua) và không có dấu tích.
- `getValue()` / `value` luôn `null`. `setValue()`, attribute `value`, form reset và khôi phục trạng thái đều bị bỏ qua.
- **Trigger** luôn hiện chữ `placeholder`, màu chữ thường (đây là nhãn của nút, không phải gợi ý mờ). Icon đầu:
  - mặc định `plus`;
  - `trigger-icon="tên-icon"` dùng icon khác (phải có trong registry);
  - `trigger-icon="none"` thì không có icon.
- **`trigger-meta`**: chữ phụ mờ ở cuối trigger (ví dụ `4/10`), dùng được ở cả hai chế độ. Trình đọc màn hình đọc nó như mô tả (`aria-describedby`), không gộp vào tên. Đổi attribute thì cập nhật tại chỗ.
- **`keep-open`**: chọn xong menu vẫn mở để thêm nhiều mục liền:
  - ô tìm giữ nguyên chữ đã gõ;
  - dòng active nhảy sang option kế tiếp còn chọn được (bỏ qua dòng "Thêm mới"), không có thì lùi về option trước.
  - Nếu site gán lại `options` ngay trong handler `pick` (ví dụ đánh dấu mục vừa thêm là `disabled` + `meta: 'Đã thêm'`), menu vẫn giữ chữ tìm và dòng active (từ 0.86.0 cũng vậy ở chế độ select).
  - Dòng "Thêm mới" (`create-label`) vẫn đóng menu như 0.22.0.
- Option `disabled` không phát `pick`. Host `disabled` thì không mở được.
- **Trợ năng:**
  - trigger vẫn là `role="combobox"`, nên luôn đặt `label` hoặc `aria-label`;
  - sau mỗi lần chọn, một vùng `aria-live="polite"` ẩn với mắt đọc "Đã chọn {nhãn}" (`TdDropdown.labels.picked`; `''` = tắt).
- Đổi `mode` lúc đang chạy sẽ đóng menu, render lại và bỏ lựa chọn cũ.
- Adapter PHP không có chế độ này: dropdown hành động chỉ có khi JS chạy. Bản `<select>` native sẽ gửi giá trị, trái với hợp đồng.
