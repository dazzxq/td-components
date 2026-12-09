[Tài liệu](../README.md) › [Tham chiếu](README.md) › Dropdown: dòng giàu thông tin, ảnh, phông

# Dropdown: dòng giàu thông tin, nhóm, ảnh đầu dòng, xem trước phông

Danh mục dạng dòng của `options` cho [`<td-dropdown>`](../components/dropdown.md): dòng giàu thông tin và nhóm, ảnh đầu dòng, xem trước phông chữ. Cách dùng chung, attribute, event: [trang `td-dropdown`](../components/dropdown.md).

<a id="dropdown-options-rich"></a>

## 1b. Dòng giàu thông tin và nhóm (0.84.0)

Mọi trường dưới đây đều **tuỳ chọn**. Option không dùng trường nào thì ra DOM và hành vi y như 0.83.0. Tên trường cố
định: chúng **không** đổi theo `value-key` / `label-key`.

| Trường | Kiểu | Hiển thị |
|---|---|---|
| `icon` | string | Tên icon trong registry của kit (core, hoặc icon site đã `registerIcons`), vẽ trong ô vuông bo tròn đầu dòng. Tên không có trong registry → không vẽ ô, `console.warn` một lần cho mỗi tên. Không bao giờ nhận SVG / HTML. |
| `iconTone` | `neutral` \| `accent` \| `success` \| `warning` \| `danger` \| `info` | Màu ô icon, lấy theo token của `td-badge`. Giá trị khác → `neutral`. |
| `description` | string | Dòng thứ hai, chữ nhỏ màu phụ, một dòng, dài thì cắt `…`. |
| `status` | `{ tone, text }` | Chấm màu (theo `tone`, như `iconTone`) + chữ ngắn, ở cuối dòng mô tả. Mô tả dài bị cắt trước, trạng thái luôn còn. |
| `meta` | string | Chữ phụ căn phải của dòng (vd "Đã thêm"), hay đi cùng `disabled: true`. |
| `keywords` | string \| string[] | Chỉ dùng để tìm, không hiển thị. |
| `group` | string | Khoá nhóm, chỉ có tác dụng khi đã gán property `groups`. |

```js
dd.groups = [
  { key: 'public', label: 'Đang hiện' },
  { key: 'hidden', label: 'Đang tắt' },
];
dd.options = [
  { value: 'a', label: 'Tặng ốp lưng', group: 'public', icon: 'gift', iconTone: 'danger',
    description: 'Quà tặng', status: { tone: 'success', text: 'Đang hiện' }, keywords: ['qua', 'op lung'] },
  { value: 'b', label: 'Trả góp 0%', group: 'public', icon: 'credit-card', iconTone: 'info',
    description: 'Trả góp', disabled: true, meta: 'Đã thêm' },
  { value: 'c', label: 'Giảm 5%', group: 'hidden' },
  { value: 'd', label: 'Khác' }, // không group → nhóm cuối, không tiêu đề
];
```

- **Nhóm:** `groups` (chỉ property, gán được trước khi component được định nghĩa) quyết định **thứ tự và tiêu đề**.
  - Trong một nhóm, option giữ thứ tự của mảng.
  - Option có `group` lạ hoặc không có `group` → xếp cuối, không tiêu đề.
  - Khi chưa có `groups`, `group` bị bỏ qua (danh sách phẳng như cũ).
  - Nhóm không còn option nào (vd sau khi lọc) thì ẩn cả tiêu đề.
  - Tiêu đề trông khác option (0.140.0): chữ nhỏ in hoa, giãn chữ, màu `--td-color-text-muted`, đường kẻ mảnh
    `--td-color-border` phía trên mọi nhóm không đứng đầu danh sách.
  - Tiêu đề không chọn được, và ↑↓ / Home / End / PageUp / PageDown / type-ahead bỏ qua nó.
  - `getSelectedItem()` và `options` vẫn là mảng gốc của bạn.
- **Tìm kiếm:** mặc định tìm trên `label`, `description` và `keywords` (không dấu, không phân biệt hoa thường).
  - `search-fields="label"` trở lại hành vi trước 0.84.0. Nhận một danh sách con của `label description keywords`, cách nhau bởi dấu cách hoặc dấu phẩy.
  - Trình đọc màn hình nghe số kết quả khi đang gõ ("12 kết quả", từ `TdDropdown.labels.resultCount`). Câu này ẩn với mắt; "Không tìm thấy kết quả" vẫn hiện như cũ.
- **Trigger:** option đã chọn có `icon` thì trigger hiện icon (màu chữ, không ô nền) + nhãn, không có mô tả (có `image`
  thì ảnh thay icon, [mục 1c](#1c-ảnh-đầu-dòng-image-0950)).
  - `trigger-icon="none"` để trigger chỉ có chữ.
  - Ở chế độ chọn giá trị, các giá trị `trigger-icon` khác bị bỏ qua. Ở chế độ "chọn để thêm" chúng là tên icon cố định ([mục 11](../components/dropdown.md#11-chế-độ-chọn-để-thêm-modeaction-0850)).
- **`max-height`** vẫn là **số dòng**. Khi có dòng giàu thông tin hoặc nhóm, chiều cao được đo thật: đúng N dòng option nhìn thấy, tính từ trên xuống, tiêu đề nhóm cộng thêm chiều cao nhưng không tính là một dòng. PageUp / PageDown nhảy N dòng.
- **Trợ năng:**
  - Tên của option chỉ là nhãn (`aria-labelledby`). Mô tả, trạng thái và chữ phụ được đọc như phần mô tả (`aria-describedby`).
  - Nhóm là `role="group"`, tên là tiêu đề nhóm.
  - Ô icon và chấm trạng thái là `aria-hidden`.
  - Màu của trạng thái chỉ để trang trí: chữ `text` phải tự nói đủ nghĩa.

PHP (`td_dropdown`, in `<optgroup>` và `data-*` cho bản nâng cấp đọc lại):

```php
<?= td_dropdown('warehouse', [
    ['label' => 'Kho hàng', 'options' => [
        ['value' => 'hn', 'label' => 'Kho Hà Nội', 'icon' => 'archive', 'icon_tone' => 'success',
         'description' => 'Cầu Giấy', 'status' => ['text' => 'Đang mở', 'tone' => 'success'], 'meta' => '128 SP',
         'keywords' => ['ha noi', 'mien bac']],
    ]],
    ['value' => 'other', 'label' => 'Khác'], // ngoài nhóm → xếp cuối
], 'hn', ['element' => true, 'label' => 'Nơi xuất']) ?>
```

Mỗi trường chỉ được in khi hợp lệ: tên icon đúng mẫu, tone thuộc danh sách (và chỉ khi có icon), chữ không rỗng. Mọi giá
trị đều escape.

## 1c. Ảnh đầu dòng (`image`, 0.95.0)

`image` (string, tuỳ chọn) là URL một **ảnh nhỏ** (ảnh bìa album, logo, ảnh sản phẩm). Ảnh vuông 32px đứng đầu dòng,
dòng thành dòng giàu thông tin (cao hơn 40px). Tên trường cố định, không đổi theo `value-key` / `label-key`.

```js
dd.options = [
  { value: 'a12', label: 'Lễ hội 2026', image: '/media/albums/12/cover-96.webp', description: '48 ảnh' },
  { value: 'a13', label: 'Khai trương', image: 'https://cdn.example.com/a13-96.webp' },
  { value: 'none', label: 'Chưa có ảnh bìa', icon: 'image' }, // không ảnh → icon như 0.84.0
];
```

- **Thứ tự ưu tiên đầu dòng:** `image` > `icon` > chấm `swatch`. Option có ảnh hợp lệ thì **không** vẽ ô icon và chấm
  màu, ở cả dòng và trigger.
- **Trigger:** option đang chọn có ảnh → ảnh 20px trước nhãn, chiều cao trigger không đổi, nhãn dài vẫn một dòng và cắt
  `…`. `trigger-icon="none"` tắt cả ảnh. Chế độ `mode="action"` không bao giờ hiện ảnh trên trigger.
- **Cổng URL:** giống `image` của [`td-choice-group`](../components/choice-group.md) (`safeMediaUrl`): `https:`, `http:` (trên trang
  `http:`), đường dẫn tương đối / scheme-less, tối đa 8 KiB. `javascript:`, `data:`, `blob:`, giá trị không phải chuỗi →
  **không vẽ ảnh**, không báo lỗi; option vẫn hiện (rơi về `icon` / chấm nếu có).
- Ảnh tải `loading="lazy"`: chỉ khi menu mở, hoặc khi option có ảnh đang được chọn (trigger).
- `alt=""`: tên của option vẫn là nhãn chữ; ảnh không mang thông tin riêng. Không tìm kiếm theo `image`.
- Ảnh lỗi / đang tải → ô nền xám (`--td-color-fill`) giữ nguyên khung, dòng không giật.
- `max-height` vẫn đếm **dòng**: chiều cao được đo theo dòng có ảnh thật (5 dòng ảnh hiện đủ 5 dòng).

PHP: `'image' => '…'` trong mỗi option của `td_dropdown` → `data-image` (cùng cổng `td__media_url` như
`td_choice_group`: `https:` / scheme-less; `http:` chỉ khi `Td::allowHttpLinks(true)`; sai → không in).

## 1d. Xem trước phông chữ (`font`, 0.97.0)

`font` (string, tuỳ chọn) là một giá trị CSS `font-family`. Nhãn của dòng đó hiện bằng chính phông này, cả trên trigger
khi option đang được chọn. Dùng cho ô chọn phông chữ:

```js
dd.options = [
  { value: 'system', label: 'Mặc định hệ thống' },
  { value: 'roboto', label: 'Roboto', font: '"Roboto", sans-serif' },
  { value: 'georgia', label: 'Georgia', font: 'Georgia, serif' },
  { value: 'mono', label: 'Courier New', font: '"Courier New", monospace' },
];
```

- **Kit không tải phông.** Site tự khai báo `@font-face` (hoặc `<link>` tới nhà cung cấp phông) và cho phép nguồn đó
  trong `font-src` của CSP. Phông chưa tải xong thì trình duyệt dùng phông kế tiếp trong danh sách, nên luôn kết thúc bằng
  một phông chung (`serif`, `sans-serif`, `monospace`). Menu đang mở tự đo lại chiều cao khi phông tải xong.
- Chỉ đổi phông của **nhãn** (dòng menu, trigger). Mô tả, chữ phụ, trạng thái giữ phông của kit. Một `renderOption`
  trả Node thì Node đó thừa hưởng phông.
- Ghi bằng CSSOM (`style.fontFamily`), không `style="…"`, hợp CSP chặt. Giá trị trình duyệt không hiểu, rỗng, dài quá 200
  ký tự, hoặc là từ khoá chung (`inherit`, `initial`, `unset`, `revert`, `revert-layer`) → bỏ qua, nhãn dùng phông thường.
- Tìm kiếm và gõ chữ để nhảy vẫn theo `label` / `keywords`, không theo tên phông.
- Dùng chung được với `image`, `icon`, `description`.

SSR: `<option data-font="Georgia, serif">`. PHP: `'font' => 'Georgia, serif'` trong mỗi option của `td_dropdown` →
`data-font` (bỏ giá trị không phải chuỗi, rỗng, dài quá 200 ký tự, có ký tự điều khiển hoặc `; { } < >`, hoặc là từ khoá
chung). Không JS: `<select>` gốc vẫn chọn và gửi form bình thường, chỉ không có phần xem trước phông.
