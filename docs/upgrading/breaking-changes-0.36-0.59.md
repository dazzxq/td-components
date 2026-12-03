[Tài liệu](../README.md) › [Nâng cấp](README.md) › Thay đổi phá vỡ 0.36 – 0.59

# Thay đổi phá vỡ: 0.59.2 → 0.36.0

Các bản từ **0.59.2 xuống 0.36.0** (mới → cũ): chính xác site phải sửa gì sau khi nâng cấp. Nhãn mức (Phá vỡ / Đổi hành vi / Đổi giao diện), bảng tóm tắt và các bản mới nhất: [Thay đổi phá vỡ theo phiên bản](breaking-changes.md).

<a id="breaking-changes-0-36-0-59"></a>

## 0.59.2

**Mức: sửa lỗi giao diện, không breaking.** Markup JS / PHP không đổi.

- **`td-table` dạng thẻ (`layout="cards"` hoặc `auto` dưới ngưỡng `card-below`) khi thanh trên bị ẩn** (`hide-single-page`
  với một trang, không có `title` / menu cột; hoặc chưa có phân trang — bảng rỗng, server chưa có `total-items`): từ
  0.59.0 thanh chip sắp xếp nằm sát mép trên (~5 px). Giờ chip đầu tiên (kể cả chip "Chọn tất cả") cách mép như nội dung
  đầu của thanh trên (~17 px, `--td-space-md`); khoảng dưới thanh chip giữ nguyên. Thẻ không có cột sắp xếp / chọn
  không có dải trống. Có `title` thì thanh trên vẫn hiện, không đổi gì. Dạng bảng không đổi.
- Site đã tự bù khoảng cách này bằng CSS riêng: bỏ phần bù đó.

## 0.59.1

**Mức: thêm tính năng (opt-in), không breaking.** Không đặt `label-position` / `label_position` thì markup JS / PHP và
giao diện giống từng byte 0.59.0 (baseline CSP cũ không đổi; hợp đồng SSR `toggle@1` / `checkbox@1` không đổi).

- **Nhãn đứng trước control:** `<td-toggle label-position="start">` / `<td-checkbox label-position="start">`, property
  `labelPosition`, PHP `td_toggle` / `td_checkbox` option `label_position` ([toggle](../components/toggle.md),
  [checkbox](../components/checkbox.md), [PHP adapter](../guides/php-adapter.md#nhãn-đứng-trước-label_position-0591)).
  Chỉ CSS (`order`): DOM, tên truy cập, thứ tự focus không đổi; RTL tự đảo.
- **Tên mới của kit** (tránh trùng nếu site đã tự đặt): attribute host `label-position`, class `td-switch--label-start`,
  `td-checkbox--label-start`. Chế độ element của PHP: `attrs['label-position']` của site giờ bị bỏ qua (attribute của
  kit — dùng option `label_position`).

## 0.59.0

**Mức: thêm tính năng (opt-in), không breaking.** Không đặt option mới thì markup JS / PHP giống từng byte 0.58.0
(baseline CSP cũ không đổi).

- **Phân trang một trang:** `hide-single-page` trên `td-pagination` / `td-table` ([pagination § 2b](../components/pagination.md),
  [table § 2b](../components/table.md)) — không bật mặc định: hai thanh của site vẫn y như cũ.
- **Hộp thoại nhiều dòng:** `TdModal.confirm/success/error/info({ message: [...] | Node })` ([modal § 3a](../components/modal.md)).
  `message` chuỗi và `messageHtml` không đổi.
- **Số có dấu:** `<td-number-input signed>` / `td_number_input(…, ['signed' => true])` — chỉ hiển thị
  ([number-input § 2b](../components/number-input.md)).
- **Ngày:** `<td-datetime-picker clearable>` / `td_date(…, ['clearable' => true])` (nút xoá); `<td-datetime-range
  allow-open-end>` / `'allow_open_end' => true` ("Không hạn").
- **Cảnh báo mới (đổi hành vi dev):** `td-action-button` với `icon` không có trong registry giờ in **một** `console.warn` mỗi
  tên (vẫn dùng icon preset nếu có); PHP `td_action_button` in `E_USER_WARNING`. Trước đây im lặng. Không đổi markup.
- **Icon core mới `price`** (Lucide banknote, alias `banknote`): `registerIcons({ price: … })` / `Td::registerIcons` của site
  với đúng tên này giờ **ném lỗi** — đổi tên icon site (vd. `site-price`).

## 0.58.0

**Mức: thêm tính năng (opt-in), không breaking.**

- **Nhãn nổi:** `<td-input-field label-mode="floating">` / `td_field(…, ['label_mode' => 'floating'])`
  ([input-field § Nhãn nổi](../components/input-field.md#nhãn-nổi--label-modefloating-0580)). Ô không dùng không đổi gì
  (`render()` / PHP giống từng byte, baseline CSP cũ không đổi).
- **Khác kiểu thường khi bật:** ô cao 48 / 56 / 64 px theo `size` (kiểu thường 32 / 40 / 48); trong `.td-field`, control
  (hoặc `.td-field__box`) đứng **trước** `<label>`; class mới `td-field--floating`, `td-field--always-float`,
  `td-field--ph-label`; không có `placeholder` thì placeholder của control = chữ nhãn (luôn ẩn). Token mới
  `--td-field-float-*` ([theming](../customization/theming.md)). Palette `td-theme`: không đổi (algorithm 4).
- `number-input`, `dropdown` và các control khác chưa có nhãn nổi.

## 0.57.2

**Mức: đổi giao diện nhỏ (chỉ bảng cây) + thêm hook.**

- **Chữ thông tin phân trang của bảng cây:** trang tính theo gốc, nên chữ cũ "Hiển thị 1-3 / 3 mục" trong khi 6 dòng đang
  hiện gây hiểu nhầm. Giờ: "Hiển thị 1-3 / 3 **nhóm** · **6 dòng**" (số dòng đang hiện trên trang — gốc + con cháu đang mở,
  không tính dòng "Đang tải…" / lỗi; tự cập nhật khi mở / đóng, tải con, `moveRow`, `data` mới). `item-label` của hai thanh
  phân trang trong bảng cây giờ là `TdTable.labels.treeItemLabel`. Muốn chữ cũ cho cả site:
  `Object.assign(TdTable.labels, { treeItemLabel: 'mục', treePageInfo: '{info}' })`; cho một bảng:
  `table.formatPageInfo = ({ from, to, total }) => 'Hiển thị ' + from + '-' + to + ' / ' + total + ' mục'` (`ctx.text`
  của bảng cây đã có số dòng).
  Bảng **phẳng không đổi** (snapshot giống từng byte).
- **Mới:** `td-table` `formatPageInfo(ctx)` (mọi bảng), attribute `total-rows` (server mode, tuỳ chọn), nhãn
  `treeItemLabel` / `treePageInfo`; `td-pagination` `formatInfo(ctx)`. Kết quả hook là text; không phải chuỗi / ném → chữ
  mặc định + một cảnh báo ([table § 13](../components/table.md#13-bảng-cây--dòng-lồng-nhau-tree--từ-0570),
  [pagination § 6](../components/pagination.md#6-chữ-thông-tin-riêng-cho-một-thanh-formatinfo--từ-0572)).
- **Hợp đồng server mode của bảng cây (giờ viết rõ):** một trang = danh sách gốc **kèm toàn bộ con cháu**; không bao giờ
  cắt trang theo dòng phẳng; `total-items` = số gốc; `total-rows` (tuỳ chọn) = tổng số dòng.

## 0.57.1

**Mức: đổi hành vi nhỏ + đổi giao diện có điều kiện.**

- **`TdModal` tôn trọng `autofocus`:** thứ tự focus ban đầu giờ là `focusTarget` → phần tử `autofocus` đầu tiên dùng được
  trong body / footer (bỏ qua cái disabled / ẩn; host như `<td-input-field autofocus>` → ô nhập của nó) → thứ tự cũ.
  Modal không có `autofocus` không đổi gì. Modal đã có `autofocus` (trước bị bỏ qua) giờ mở với focus ở đó — thường là
  điều bạn muốn ([modal § Bàn phím & trợ năng](../components/modal.md#bàn-phím--trợ-năng)). `td-drawer` chưa đổi.
- **Cỡ chữ lỗi theo `--td-field-note-size`:** `.td-field-error` dùng `var(--td-field-error-size, var(--td-field-note-size))`.
  Mặc định giống từng pixel (cả hai `--td-text-xs`, cảm ứng `--td-text-sm`). Site đã tăng `--td-field-note-size` (vd.
  0.875rem): lỗi giờ cũng 14 px (trước kẹt 12 px, nhỏ hơn gợi ý). Muốn giữ như cũ:
  `:root { --td-field-error-size: var(--td-text-xs); }` (lưu ý: khi đó trên cảm ứng lỗi cũng 12 px — đặt thêm trong
  `@media (pointer: coarse)` nếu cần).

## 0.57.0

**Mức: thêm tính năng; đổi hành vi nhỏ.**

- **Bảng cây** (`<td-table tree row-key="id">`, mục 13 của [table.md](../components/table.md#13-bảng-cây--dòng-lồng-nhau-tree--từ-0570)):
  opt-in. Không `tree` → DOM / role / phím / event như 0.54 (snapshot trong test).
- **Menu "Thao tác" của card** (cột > 2 action, dạng card): dòng được đọc lúc menu **mở** (trước: chỉ số đóng băng lúc vẽ)
  và kiểm lại lúc **chọn** mục. Dòng đã rời bảng trong lúc menu mở (trang đổi, `data` mới, nhánh đóng) → **không** phát
  `row-action` (trước: phát cho dòng đang nằm ở chỉ số cũ — có thể là dòng khác, lỗi "xoá nhầm dòng"). Không phải sửa code.
- `getState()` thêm khoá `expandedKeys` (mảng rỗng ở bảng phẳng). Test so `getState()` bằng `deep.equal` cả object phải
  thêm khoá này.
- Bảng cây ở client mode: `getState().totalItems` và `total-items` của phân trang là **số gốc** (phân trang theo gốc).

## 0.56.0

**Mức: thêm tính năng + đổi hành vi nhỏ.**

- **Tên icon core mới:** `archive`, `restore`, `category`, `brand`, `product`, `ban` (+ alias `archive-restore`,
  `folder-tree`, `tag`, `trademark`, `package`). `registerIcons({ archive: … })` (JS) / `Td::registerIcons(['archive' => …])`
  (PHP) của site giờ **ném lỗi** vì trùng tên core — đổi tên icon site (`site-archive`) hoặc dùng icon core. Site đăng ký
  icon trùng tên **alias** thì icon site vẫn thắng như trước. (Đã quét dsuite / dwp / 135: không site nào đăng ký các tên này.)
- **Preset nút thao tác mới:** `archive` (Lưu trữ, warning), `restore` (Khôi phục, standard), `discontinue` (Ngừng kinh doanh,
  warning). Site đã `TdActionButton.registerPreset('archive', …)` vẫn chạy (ghi đè preset của kit); PHP giờ đăng ký được bằng
  `Td::registerActionPresets()` — trước đó phải truyền `icon` + `label` mỗi lời gọi.
- **`td-repeater` `rows-change` có thêm `reason: 'set'`** (gán `value`). Code chỉ đọc `rows` / đặt tên không phải sửa; code
  `switch (reason)` liệt kê đủ nhánh mà không có `default` thì thêm `'set'`.
- **`td-repeater` quan sát `disabled` / `readonly`:** repeater đang mang sẵn một trong hai thuộc tính này (trước vô nghĩa)
  giờ **khoá** thật sau khi nâng cấp ([repeater § 8](../components/repeater.md#8-khoá-disabled--readonly-0560)).
- **PHP:** thêm `td_datetime_picker()` / `td_date()` — markup mọi helper khác giống từng byte.

## 0.55.0

**Mức: đổi hành vi rất nhỏ; thêm tính năng.**

- **Đổi hành vi — phím thập phân của `td-number-input`:** khi `decimals > 0` và ô **chưa** có dấu thập phân (ngoài vùng chọn),
  gõ `.` hoặc `,` — kể cả khi đó là **dấu nhóm** của ô (`.` ở ô tiếng Việt) — chèn **dấu thập phân của ô**. Trước 0.55 phím
  dấu nhóm bị chặn. Lý do: bàn phím `decimal` của iOS / Android hiện dấu theo **máy** (máy tiếng Anh chỉ có `.`), và dấu nhóm
  do kit tự thêm nên người dùng không bao giờ cần gõ nó. `decimals = 0` hoặc đã có dấu thập phân: như cũ (bị chặn). Dán / tự
  điền không đổi. Test site gõ `.` mong bị chặn trong ô có số lẻ → cập nhật.
- **Thêm:** `td-input-field` `prefix` / `suffix` / `prefix-icon` / `suffix-icon` / `unit-label` + con `[slot="prefix"|"suffix"]`
  (type `text` · `search` · `email` · `url` · `tel` · `password` · `number`); `td-number-input` `prefix-icon` / `suffix-icon`,
  slot, `locale`; PHP `td_field` (`prefix`, `suffix`, `prefix_icon`, `suffix_icon`, `unit_label`), `td_number_input`
  (`prefix_icon`, `suffix_icon`, `locale`). Không dùng option mới → markup PHP và `render()` giống từng byte 0.54 (hợp đồng
  SSR vẫn `@1`).
- **CSS:** luật hộp của `td-number-input` chuyển từ `number-input.css` sang `field.css` dưới `:is(.td-number__box,
  .td-field__box)` với cùng độ ưu tiên — giá trị tính không đổi (baseline CSP giống từng byte). `--td-number-affix-fg` /
  `--td-number-affix-gap` mặc định thành `var(--td-field-affix-fg)` / `var(--td-field-affix-gap)` (cùng giá trị); site đặt
  token cũ vẫn thắng.
- **Token mới** `--td-field-note-size` (cỡ chữ mọi gợi ý; mặc định như cũ — `--td-text-xs`, cảm ứng `--td-text-sm`): site
  muốn gợi ý to hơn đặt token này thay vì đổi `--td-text-xs` của cả kit.

## 0.54.0

**Mức: đổi hành vi + đổi giao diện nhỏ; thêm tính năng.**

- **Hint và lỗi:** khi control đang hiện lỗi, hint ẩn và rời `aria-describedby`. Trước đây `td-input-field` (luật D17),
  `td-number-input`, `td-choice-group`, `td-media-field`, `td-media-gallery` hiện cả hai. PHP in note `hidden` khi có cả hint và lỗi.
  Viết câu lỗi tự đủ nghĩa (đừng dựa vào hint đứng cạnh).
- **Checkbox / toggle:** hint và lỗi nằm dưới nhãn, thụt thẳng mép nhãn; khi có hint / lỗi host xếp dạng cột.
- **`helper-text` đổi lúc chạy** cập nhật tại chỗ (không vẽ lại, giữ focus) — code dựa vào việc vẽ lại sau khi đổi `helper-text`
  cần đổi sang attribute khác.
- **PHP:** `td_toggle` / `td_checkbox` có `helper_text` / `on_text` / `off_text` luôn in chế độ element; các helper chế độ element
  giữ `attrs['aria-describedby']` của site (trước bị bỏ). Không dùng option mới và không truyền `aria-describedby` → output giống
  từng byte 0.53.x.
- **Thêm `helper_text` cho `td_checkbox` / `td_toggle` = đổi sang chế độ element:** host `<td-checkbox>` / `<td-toggle>` mới là
  control của form (gửi `value` qua ElementInternals); `<input>` bên trong chỉ để hiển thị, sau nâng cấp không còn `name` / `value`
  — JS của site đọc `querySelector('input[name=…]').value` sẽ không tìm thấy ô (hoặc đọc ra `"on"`). Đọc `el.checked` / `el.value`
  trên host hoặc `new FormData(form)` ([checkbox.md](../components/checkbox.md#trong-form), [toggle.md](../components/toggle.md#trong-form)).
- **Import map:** thêm `"@dazzxq/td-components/hint"`.

## 0.53.1

**Mức: đổi giao diện nhỏ (segmented `sm`).**

- `td-choice-group variant="segmented" size="sm"`: đệm ngang 10 → 6 px, icon 20 → 16 px, khoảng icon 6 → 4 px, chữ `text-xs`.
  Giữ cũ: đặt lại các token `--td-choice-seg-px` / `--td-choice-seg-icon` / `--td-choice-seg-icon-gap` / `--td-choice-seg-font`.
- Bố cục cả thanh (`data-layout`) thay cho việc từng ô tự xuống dòng; thanh quá hẹp cuộn ngang bên trong.

## 0.52.0

**Mức: thêm tính năng; palette `td-theme` lên algorithm 4.**

- `<td-toggle>`: `tone="success|warning"` (màu rãnh khi bật + icon trên núm + chữ trạng thái cho trình đọc màn hình),
  `status-text`, `locked` / `locked-reason` (giữ nguyên trạng thái, vẫn gửi form, không phát `change`, mô tả "Không thể
  thay đổi: …"). Khoá chỉ là giao diện: trước khi JS nạp / không JS, Space hoặc `<label for>` ngoài vẫn đổi được checkbox
  native — **server phải bỏ qua / từ chối thay đổi field bị khoá**.
- `<td-choice-group variant="segmented">` (+ `size`, `icon-only`, option `icon`); icon mới `lock`, `clock`, `sun`, `moon`,
  `monitor`.
- Bộ sinh palette (`bin/td-theme.mjs`): `ALGORITHM_VERSION` 3 → 4. Chỉ `--td-btn-disabled-fg` đổi (nay cũng đạt ≥ 2.2:1 trên
  nền hover). File đã commit vẫn dùng được; sinh lại thì header và đúng dòng đó khác.

## 0.49.0

**Mức: thêm tính năng; một thay đổi hành vi rất nhỏ.**

- Mới: `<td-choice-group>` (`./choice-group`, PHP `td_choice_group`, hợp đồng SSR `choice-group@1`) và chế độ `stepper` của
  `<td-number-input>` (PHP `'stepper' => true`, chỉ chế độ element; schema SSR vẫn `number-input@1` — markup không có
  `stepper` giữ nguyên từng byte, chỉ id tự sinh của các ô in sau trong cùng request tăng thêm khi có ca mới).
- `safeColor()` thêm giới hạn **64 ký tự** sau khi cắt khoảng trắng (cùng bảng ca với `Td::safeColor` mới của PHP). Màu
  hợp lệ thật không bao giờ dài thế; một `rgb(…)` dài bất thường giờ về giá trị dự phòng.
- `TdFormElement` (cho component tự viết kế thừa nó): `_ariaTarget()` — phần tử nhận `aria-invalid` / `aria-errormessage` /
  `aria-describedby` (mặc định = `_focusTarget()`, như cũ); `_ssrVerifiedParts()` — phần tử đã so khớp đúng `render()` được
  miễn luật "đúng một control" khi nhận SSR (mặc định rỗng, như cũ).
- Đổi cấu trúc (`stepper` bật / tắt, `label`, `size`…) của `<td-number-input>` đang focus giờ **giữ focus** trên ô mới (trước
  mất focus).

## 0.46.0

**Mức: thêm tính năng, không phá vỡ.** Thêm `<td-diff>` ([diff.md](../components/diff.md)) — so sánh trước / sau theo
trường cho màn audit log — và PHP `td_diff()` / `td_diff_snapshots()` / `Td::diffModel()` (hợp đồng SSR `diff@1`).

- Import map tự liệt kê: thêm `@dazzxq/td-components/diff`.
- Palette `td-theme`: thuật toán **3** — chỉ thêm `--td-diff-added-bg` / `--td-diff-removed-bg` (nền ô, tính cho nền của
  palette), mọi giá trị khác như thuật toán 2. File cũ vẫn chạy (thiếu token → giá trị light / dark của kit); sinh lại khi
  tiện để nền ô khớp palette. `--preset light|dark` = giá trị kit.
- Không đổi gì ở component khác.

## 0.42.1

**Mức: đổi giao diện chỉ ở dark, chỉ hai trạng thái nhấn.** Không đặt `data-td-theme` / light: giống từng pixel 0.42.0
(golden light 0 khác biệt). Dark (`data-td-theme="dark"` / `auto` ở OS tối): hai cặp chữ / nền khi nhấn dưới ngưỡng 4.7
của kit, nay đạt (gate cặp render chặn cả dark built-in):

| Chỗ | 0.42.0 | 0.42.1 |
|---|---|---|
| Link trong `.td-form-summary` khi nhấn | phủ `--td-color-pressed` (trắng 14 %) — chữ lỗi 3.30:1 | token mới `--td-form-summary-pressed-bg` (mặc định `var(--td-color-pressed)`; dark `rgb(0 0 0 / 40%)`): nền tint **tối đi** khi nhấn — 6.34:1 |
| Nút × của `td-chip-input` (hover; nhấn = lớp đó hai lần) | `--td-chip-remove-hover` dark `rgb(255 255 255 / 16%)` — chữ khi nhấn 4.22:1 | `rgb(255 255 255 / 13%)` — 4.88:1 (hover 6.83:1) |

Muốn giữ cũ (không khuyến nghị, dưới AA): `:root[data-td-theme="dark"] { --td-form-summary-pressed-bg: rgb(255 255 255 / 14%);
--td-chip-remove-hover: rgb(255 255 255 / 16%); }`. File `td-theme` sinh ra: header ghi `palette algorithm 2` (thêm dòng
`--td-form-summary-pressed-bg`, mọi giá trị khác như cũ); file thuật toán 1 vẫn đúng, sinh lại khi tiện. `--preset dark`
ra đúng giá trị dark mới của kit.

## 0.42.0

**Mức: thêm tính năng; đổi hành vi chỉ khi site đặt `data-td-theme` lên một phần tử con của trang.** Không đặt hoặc
chỉ đặt trên `<html>`: giá trị computed của mọi token như 0.41 (golden light + dark 0 khác biệt, CSP parity không chụp
lại). Chi tiết: [theming.md › Palette tuỳ biến](../customization/theming.md#palette-tuỳ-biến-td-theme-0420) và
[Theme theo vùng](../customization/theming.md#theme-theo-vùng); quyết định: [ADR 0020](../internal/decisions/0020-theme-scope-portal.md).

**Thêm:**

- CLI `npx td-theme` (`package.json#bin`) + module `@dazzxq/td-components/theme` (`generatePalette`, `toCss`, …) + trang
  `src/theme/builder/theme-builder.html`: sinh file CSS tĩnh (bọc `@layer td.tokens`) từ `bg` + `accent` (+ surface,
  trạng thái), tự cân WCAG AA, mã chẩn đoán ổn định. Nạp **sau** `td.css`, trước CSS site.
- Theme theo vùng: `data-td-theme="dark" | "light" | "auto" | "<tên>"` trên bất kỳ phần tử nào.
- Popup ra `<body>` (dropdown, chip-input, tree-select, menu, hovercard, tooltip, modal, drawer, toast, loading, media
  picker, crop dialog) mở từ trong vùng theo vùng. Overlay gọi bằng code nhận option `themeRoot` (`TdModal.show/confirm/…`,
  `TdToast.*`, `TdLoading.show`, `TdMenu.open`, `TdDrawer.open`, `TdMediaPicker.open`, `TdCropper.openDialog`).

**Đổi hành vi (chỉ site dùng vùng):**

| Trước (0.41) | Từ 0.42.0 |
|---|---|
| `<section data-td-theme="dark">` không có tác dụng | vùng tối thật (token màu giải lại trên vùng) |
| `:root { --td-accent: red }` (CSS không layer) tô cả phần tử bên trong mọi `<section data-td-theme>` | **không** tới được bên trong vùng: vùng khai báo lại token **màu** của theme đó. Muốn: thêm `[data-td-theme] { --td-accent: red }` (mọi vùng) hoặc `[data-td-theme="dark"] { … }` |
| Popup mở từ vùng ra theme của `<html>` | ra theme của vùng: token **ngữ nghĩa** (hợp đồng theme, + `color-scheme`) đặt trên phần tử có attribute đi theo; token **riêng của component** đặt trên vùng (`.promo[data-td-theme] { --td-checkbox-color }`) và override cục bộ không đánh dấu (`.card { --td-accent }`) thì **không** — trừ rule chọn theo giá trị attribute (`[data-td-theme="dark"] { … }`), vì attribute được chép sang popup |

Token **hình học** (độ rộng, chữ, khoảng cách, bo góc, z-index, chuyển động, thang xám) vẫn chỉ trên `:root`: override
của site tới được mọi vùng như cũ.

**Selector trong `td.css` đổi (không đổi giá trị):** khối token màu `:root` → `:root, [data-td-theme]`; khối dark
`:root[data-td-theme="dark"]` → `:root[data-td-theme="dark"], [data-td-theme][data-td-theme="dark"]` (nhánh `auto` tương
tự); light tường minh → `[data-td-theme="light"], [data-td-theme="auto"]`. Rule `:root[data-td-theme="dark"] { … }` của site
(không layer) vẫn thắng như trước. CSS / test của site **đọc text** của `td.css` theo selector cũ thì cập nhật.

`dom-utils` (`contrastRatio`, `getAccessibleTextColor`, `relativeLuminance`): API + kết quả không đổi (nay dùng chung
`src/theme/color.js`).

## 0.41.0

**Mức: đổi giao diện chỉ ở dark + thêm tính năng + một sửa lỗi light.** Không đặt `data-td-theme` → light giống từng
pixel 0.40 (khoá bằng test golden: mọi token `--td-*` đều giải ra đúng giá trị cũ), **trừ** viền ô chọn dòng của
`td-table` (dưới, `lightDeltas` trong golden). Chi tiết: [theming.md › Light / dark / auto](../customization/theming.md#light--dark--auto)
và [Hợp đồng theme](../customization/theming.md#hợp-đồng-theme-và-công-thức-nền-giấy-0410).

**Thêm:**

- `data-td-theme="light"` (light tường minh + `color-scheme: light`) và `data-td-theme="auto"` (theo hệ điều hành bằng
  CSS thuần, không JS, không chớp). Không đặt attribute: như cũ, không bao giờ tự lật, không `color-scheme`.
- Token hợp đồng mới (mặc định = đúng màu cũ ở cả hai theme): `--td-color-surface-raised` (= surface), `--td-color-text-label`,
  `--td-color-fill`, `--td-color-fill-strong`, `--td-color-on-fill`. Token component mới: `--td-btn-ghost-hover-fg-fallback`,
  `--td-table-check-border`.

**Đổi hành vi của override (light, chỉ khi site đã đổi token gốc):** các token component dưới đây trước là màu cứng,
nay trỏ vào token ngữ nghĩa — giá trị mặc định không đổi, nhưng nếu site **ghi đè token gốc** thì chúng đi theo:

| Site ghi đè | Giờ cũng đổi theo |
|---|---|
| `--td-color-surface` | `--td-color-surface-raised` → `--td-control-bg` (mọi ô nhập, trigger dropdown / datetime, OTP, chip-input…), `--td-glass-solid` (modal, thẻ loading, scroll-top, nền fallback khi tắt blur) |
| `--td-color-text` | `--td-control-fg`, `--td-btn-secondary-fg` |
| `--td-color-text-muted` | `--td-field-placeholder` |
| `--td-color-border-strong` | `--td-control-border` (viền nút phân trang, nút tỉ lệ cropper) |
| `--td-color-success` / `-warning` / `-error` | mực badge outline / stamp, icon nút thao tác warning / danger, icon alert warning |
| `--td-pastel-{v}-fg` | tiêu đề alert cùng loại |
| `--td-gray-100` / `--td-gray-700` | (vẫn như cũ, qua `--td-color-fill` / `--td-color-text-label`) |

Site muốn giữ ô nhập / modal **trắng** trong khi đổi `--td-color-surface`: đặt `--td-color-surface-raised: #fff`. Site
đã tự đặt `--td-control-bg` / `--td-glass-solid` vẫn thắng như cũ.

**Đổi giao diện — chỉ dark (`data-td-theme="dark"` và nhánh tối của `auto`):** dark hết nhãn thử nghiệm; giá trị đổi
(cột "Trước" là 0.40):

| Token | Trước | 0.41.0 | Vì sao |
|---|---|---|---|
| `--td-control-border-soft` | `#3a3a3c` (1.50:1) | `#76767c` | Viền ô nhập / trigger / checkbox chưa chọn / switch ≥ 3:1 với mọi nền kề (quyết định owner). Theo sau: `--td-field-border`, `--td-checkbox-border`, `--td-switch-edge`, `--td-dropdown-search-border`, `--td-dtr-preset-border` |
| `--td-control-border-hover` | `#636366` | `#8e8e93` | Bậc trên viền mềm (≥ 4.7:1). Theo sau: `--td-field-border-hover`, viền option active (dropdown, tree), `--td-dtp-band-border` |
| `--td-color-text-muted` | `#a1a1aa` | `#acacb4` | ≥ 4.7:1 cả trên nền hover (trước 4.42). Theo sau: mọi chữ phụ (placeholder, ghi chú field, đầu bảng, nhãn tab…) |
| `--td-accent` | `#3b82f6` | `#4b8df8` | Accent làm chữ (nút ghost) ≥ 4.7:1 trên surface (trước 4.63). Theo sau: `--td-accent-fill` (≈ `#3c71c6`, chữ trắng 4.8), checkbox / slider / pagination / viền focus ô nhập / vòng chọn media |
| `--td-color-border` | `#2c2c30` | `#333338` | Đường phân cách thấy được (1.35:1, trước 1.22). Theo sau: viền bảng, đường kẻ dropdown / repeater / scan, rãnh progress / password meter |
| `--td-tooltip-bg` / `-border` | `#18181b` / 12 % trắng | `#3a3a3e` / 16 % trắng | Chip đen chìm vào trang đen (1.06:1) → chip xám nổi |
| `--td-shadow-1` / `-2` / `-3` | (giá trị light, gần như vô hình) | 30 % / 40 % / 50 % đen | Bóng thật trên nền tối (bảng, tab, slider, thẻ media) |
| `--td-glass-border` | 10 % trắng | 14 % trắng | Popup / modal / scroll-top tách khỏi nền |
| `--td-glass-shadow` / `-lg` | 12+24 % / 16+36 % | 24+40 % / 32+56 % | như trên |
| `--td-btn-ghost-hover-fg-fallback` (mới) | `#1d4ed8` cứng (2.5:1) | `#93c5fd` | Chỉ trình duyệt không có `color-mix()` |
| `--td-table-check-border` (mới) | `#2c2c30` (luật `.td-table *`) | `#76767c` (= `--td-checkbox-border`) | Ô chọn dòng của `td-table` ≥ 3:1 |

Danh sách máy đọc được (80 token, gồm token dẫn xuất): `test/tokens/golden.json` → `darkDeltas`.

**Đổi giao diện — vòng focus bàn phím (light + dark, owner duyệt):** `--td-focus-ring` từ `0 0 0 3px rgb(37 99 235 / 35%)`
(dark `rgb(96 165 250 / 45%)`) — vòng mờ chỉ ≈ 1.7:1 trên trắng — thành `0 0 0 1px var(--td-color-surface), 0 0 0 3px
var(--td-focus)`: vòng **đặc** 2px sau một khe 1px cùng màu bề mặt, cùng bề dày 3px. Đo thật (gate toàn trang, Tab rồi
Shift+Tab): light ≥ 4.6:1 với nền ngoài / khe (nút, checkbox, switch, tab, phân trang, ô chọn dòng), dark ≥ 5.6:1, cả khi
control có nền đen / accent (khe tách vòng khỏi nền control). Ô nhập / trigger dropdown giữ cách cũ (viền
`--td-field-focus` ≥ 3:1 + quầng nhạt). Chỉ hiện khi focus bằng bàn phím (`:focus-visible`). Muốn vòng cũ:
`:root { --td-focus-ring: 0 0 0 3px rgb(37 99 235 / 35%); }` (và giá trị dark cũ trong `:root[data-td-theme="dark"]`) —
không đạt WCAG 2.4.11 / 1.4.11.

**Site phải làm gì:**

- Không gì bắt buộc. Site đã ghi đè các giá trị dark ở trên (`:root[data-td-theme="dark"] { … }`) thì đối chiếu lại: giá
  trị của site vẫn thắng.
- Site có script `matchMedia('(prefers-color-scheme: dark)')` tự đặt / gỡ `data-td-theme="dark"`: thay bằng
  `<html data-td-theme="auto">` (render từ server) — không JS, không chớp trắng. Rule dark riêng của site cũng cần nhánh
  `@media (prefers-color-scheme: dark) { :root[data-td-theme="auto"] { … } }` (bẫy số 1 trong theming.md).
- Site nền màu (vd. 135 giấy be): dùng [công thức nền giấy](../customization/theming.md#công-thức-135-trang-giấy-be-bảng--menu--ô-nhập-trắng)
  (`--td-color-bg` + `--td-color-surface` + `--td-color-surface-raised` + mực muted ấm) thay cho việc đè từng token
  `--td-glass-solid` / `--td-control-bg`.
- **Sửa lỗi (light + dark):** ô chọn dòng của `td-table` (0.37.0) bị luật `.td-table * { border-color }` vẽ đè viền
  thành `--td-color-border` (`#e4e4e7`, 1.27:1 trên trắng — gần như vô hình). Từ 0.41.0 viền theo token mới
  `--td-table-check-border` = `var(--td-checkbox-border)`, giống mọi ô tick khác của kit (light `#d1d1d6`, viền mềm
  ~1.5:1 theo lựa chọn v0.14.1; dark `#76767c` ≥ 3:1). Site cần WCAG 1.4.11 nghiêm ngặt ở light: map viền mềm sang
  `--td-control-border-strong` ([theming](../customization/theming.md#viền-control-mềm-và-override-chuẩn-wcag-nghiêm-ngặt)).
  Muốn giữ nét cũ: `:root { --td-table-check-border: var(--td-color-border); }`.

## 0.39.0

**Thêm** (opt-in): `<td-table>` event `request-change`, `controlled`, `setState()`, `setFilters()` (bộ lọc ngoài + đồng bộ
URL — [table.md mục 11](../components/table.md#11-bộ-lọc-ngoài--url-request-change-controlled--từ-0390)); ẩn / hiện cột
(`hideable` / `hidden` trong `columns`, `hiddenColumns`, `columns-change`, `column-menu`, `min-visible` — mục 12);
`<td-filter-chips>` (`./filter-chips`) + PHP `td_filter_chips()`; TdMenu `ctx.setDisabled(id, disabled, hint?)` cho mục
checkbox; icon `columns`. Bảng không dùng tính năng mới có markup **giữ nguyên**.

- **Đổi hành vi — `hidden` trong `ColumnDef`.** Trước 0.39 khoá `hidden` của cột không có tác dụng; giờ `hidden: true` ẩn
  cột lúc đầu (thuộc tính `hidden` trên `th` / `td`). Site lỡ để `hidden` trong định nghĩa cột: bỏ khoá đó.
- **Đổi hành vi — thời điểm `onPageChange`** (server mode): trước được gọi ngay trong lúc `page-change` còn nổi bọt; giờ
  gọi khi lượt bấm đổi trang **kết thúc** (sau mọi listener `page-change`, sau `request-change`) — vẫn đồng bộ với cú
  bấm. Đổi trang bằng `setPage()` của chính `td-pagination` bên trong → `onPageChange` chạy ở microtask kế tiếp.
- `getState()` thêm `filters`, `totalItems`, `requestId` (test so sánh **toàn bộ** object `getState()` phải cập nhật).
- Import map tự liệt kê: thêm `filter-chips`. Token mới `--td-filter-chip-*`.

---

## 0.37.0

**Thêm chọn dòng cho `<td-table>`** (opt-in: `selectable` + `row-key` / `rowKey`; xem
[table.md mục 10](../components/table.md#10-chọn-dòng-selectable--rowkey--từ-0370)). Bảng không bật `selectable` có
markup **giữ nguyên**. Thay đổi đáng chú ý:

- **`td-table` là form-associated** (để gửi khoá đã chọn khi có `name`). Không `name` thì không gửi gì, nhưng phần tử
  giờ nằm trong `form.elements` của form chứa nó và nhận `<fieldset disabled>`.
- **`<td-table disabled>`**: trước đây attribute này không có tác dụng; giờ trình duyệt coi bảng là control form bị khoá
  → **mọi cú bấm chuột bên trong bị chặn** (sort, phân trang, nút thao tác; đo ở Chromium / Firefox / WebKit), ô tick bị
  khoá. Site lỡ đặt `disabled` trên bảng: bỏ attribute. Chỉ muốn khoá việc chọn: `rowSelectable = () => false`.
- Nhãn mới trong `TdTable.labels` (`selectRow`, `rowFallback`, `selectAll`, `selectColumn`, `selectedCount`,
  `selectedRow`, `deselected`, `selectLimit`), token mới `--td-table-select-w`, `--td-table-row-selected`,
  `--td-table-card-selected-border`. Event mới `select-change` / `select-limit`.

---

## 0.36.2

**Chuẩn cảm ứng toàn kit** ([ADR 0019](../internal/decisions/0019-touch-standard.md), hướng dẫn
[Cảm ứng](../guides/touch.md)). Không đổi DOM, không đổi API công khai ngoài phần "Thêm" dưới đây.

- **Đổi giao diện — hover chỉ còn trên con trỏ mịn.** Mọi hiệu ứng hover của kit nằm trong
  `@media (hover: hover) and (pointer: fine)`. Thiết bị có con trỏ chính là cảm ứng (điện thoại, iPad — kể cả iPad có
  trackpad) không còn kiểu hover nào; hết "hover dính" sau khi chạm. Site muốn hover trên máy lai: tự thêm luật ở layer
  của site.
- **Đổi giao diện — hình nhấn mới** (`:active` + `[data-td-pressed]`) trên mọi control tương tác: chỉ đổi màu, không chuyển
  động. Site có `:active` riêng: luật không layer của site vẫn thắng (kit ở `@layer td.component`). Đổi màu bằng token
  `--td-color-pressed`, `--td-option-pressed-bg`, `--td-btn-{primary,secondary,success,danger,info,warning}-pressed`,
  `--td-btn-ghost-pressed`, `--td-action-btn-{standard,warning,danger}-pressed-bg`, `--td-action-btn-warning-pressed-fg`,
  `--td-dropzone-bg-pressed` (vùng thả), `--td-toast-{success,error,warning,info}-pressed-bg` (thân toast, chạm = đóng).
  Site đã đổi `--td-btn-{v}-bg` nên đặt cả `-pressed`. Trong DOM có thể thấy thuộc tính `data-td-pressed` trong lúc ngón
  tay đang chạm (đừng dùng nó làm API).
- **Đổi hành vi — tooltip không bật khi chạm** (cả trường hợp focus sinh ra từ cú chạm trên Android / Chromium), khác dwp
  v0.14. Bàn phím, chuột, bút và trình đọc màn hình không đổi. Site đang dựa vào tooltip để hiện nhãn trên điện thoại (nút
  chỉ icon, `td-action-button`): dùng nút có chữ hoặc menu trên điện thoại.
- **Đổi hành vi — ngưỡng kéo theo loại con trỏ** ở `<td-sortable>`, `<td-repeater sortable>`, `<td-media-grid>` sắp xếp:
  chạm 10 px (trước 4), bút 8 px, chuột 4 px như cũ. Chạm nhẹ vẫn là "chạm để nhấc".
- **Đổi hành vi — lớp phủ co theo bàn phím ảo**: khi bàn phím mở, gốc `.td-modal` / `.td-drawer-root` nhận
  `top` / `height` theo vùng nhìn thấy (biến nội bộ `--td-vv-top` / `--td-vv-height` — không phải API) và thân dialog cuộn
  tới ô đang nhập. Con của modal dùng `100%` thay `100dvh`. **Site override `height: 100dvh` / `max-height: …dvh` trên
  `.td-modal__dialog` / panel drawer: đổi thành `100%`** để không bị bàn phím che.
- **Đổi hành vi — lightbox vuốt theo ngón**: ảnh đi theo ngón; chuyển khi kéo qua 1/4 bề rộng hoặc vuốt nhanh (trước:
  50 px khi nhả tay), không thì bật về; một ảnh = dây chun. Reduced motion: không theo ngón, đổi ngay.
- **Thêm**: thuộc tính `enterkeyhint` cho `<td-number-input>` (`enter|done|go|next|previous|search|send`, giá trị khác bị
  bỏ). PHP `td_number_input()` truyền qua `attrs` như trước.

Nguồn: [CHANGELOG.md](../../CHANGELOG.md) 0.36.2.

---

## 0.36.1

**Đổi giao diện dạng card của `<td-table>`** (mật độ) — không đổi DOM ngoài giá trị `data-card` và class
`td-table__action--icon`; dạng bảng không đổi.

- **Cột đầu thành `lead`**: cột đầu **không khai báo `card`** giờ thành `lead` (ID nhỏ, màu nhạt, trước tiêu đề trên dòng
  đầu) khi một cột khác khai báo `card: 'primary'` — trước đây thành cặp "ID: 1" một dòng. Giữ cũ: `card: 'secondary'`
  trên cột đầu. Bảng không khai báo `card` nào không đổi. CSS / test nhắm `td[data-col="0"][data-card="secondary"]` cần
  sửa.
- **Cặp `secondary` xếp theo nội dung** (cặp ngắn chung dòng, dài chiếm cả dòng), bỏ mốc 480px. Giữ một cặp mỗi dòng:
  `td-table { --td-table-card-pair-min: 100%; }`.
- **Chân card**: thao tác nằm cuối dòng meta; action có `icon` hợp lệ (và nút "Thao tác") **chỉ hiện icon** ở card (tên
  đọc không đổi). Icon không rõ nghĩa → bỏ `icon` để giữ chữ.
- **Thanh sắp xếp một hàng**, cuộn ngang khi nhiều chip.
- **Khoảng cách gọn hơn**: `--td-table-card-gap` `sm` → `xs`, `--td-table-card-px` `md` → `sm`, `--td-table-card-py`
  `sm` → `xs`, ô card 2px (`--td-table-card-cell-py`), tiêu đề primary `line-height` 1.25. Giữ cũ: đặt lại các token đó.

Nguồn: [CHANGELOG.md](../../CHANGELOG.md) 0.36.1.

---

## 0.36.0

### Màu ngữ nghĩa đặc, badge viền, alert vạch mép, tab, nút thao tác

**Đổi giao diện** — không phải sửa code. Nút / badge ngữ nghĩa từ pastel sang **màu đặc** (`--td-solid-*`, như dcms2);
**warning chữ tối** trên nền vàng hổ phách (vàng + chữ trắng không bao giờ đạt tương phản); badge có nền thêm **viền 1px
+ bóng nhẹ**; badge `--outline` / `--stamp` dùng mực `--td-badge-{v}-ink`; alert giữ nền nhạt nhưng có **vạch 4px màu
đặc ở mép đầu dòng**, icon màu đặc, viền đậm lên một bậc. Tab: nhãn giữ chỗ bề rộng chữ đậm (đổi tab không xê dịch chữ);
phân trang: trang hiện tại không còn rộng hơn khi in đậm. Thêm `<td-action-button>` (`./action-button`) + PHP
`td_action_button()` (import map tự liệt kê; gõ tay thì thêm `"@dazzxq/td-components/action-button"`).

- Token pastel `--td-pastel-*` **vẫn khai báo** (deprecated) nhưng không còn là nền mặc định của component nào. Site đã
  đổi `--td-pastel-*` để chỉnh màu nút / badge: chuyển sang `--td-solid-*` (hoặc `--td-btn-{v}-*` / `--td-badge-{v}-*`).
- Site muốn **giữ giao diện pastel** của 0.21–0.35 (nút + badge; toast xem mục toast của bản này), dán vào CSS không
  layer của site:

```css
:root {
  --td-btn-success-bg: var(--td-pastel-success-bg); --td-btn-success-fg: var(--td-pastel-success-fg); --td-btn-success-border: var(--td-pastel-success-border); --td-btn-success-hover: var(--td-pastel-success-border);
  --td-btn-danger-bg: var(--td-pastel-danger-bg); --td-btn-danger-fg: var(--td-pastel-danger-fg); --td-btn-danger-border: var(--td-pastel-danger-border); --td-btn-danger-hover: var(--td-pastel-danger-border);
  --td-btn-warning-bg: var(--td-pastel-warning-bg); --td-btn-warning-fg: var(--td-pastel-warning-fg); --td-btn-warning-border: var(--td-pastel-warning-border); --td-btn-warning-hover: var(--td-pastel-warning-border);
  --td-btn-info-bg: var(--td-pastel-info-bg); --td-btn-info-fg: var(--td-pastel-info-fg); --td-btn-info-border: var(--td-pastel-info-border); --td-btn-info-hover: var(--td-pastel-info-border);
  --td-badge-success-bg: var(--td-pastel-success-bg); --td-badge-success-fg: var(--td-pastel-success-fg); --td-badge-success-ink: var(--td-pastel-success-fg);
  --td-badge-danger-bg: var(--td-pastel-danger-bg); --td-badge-danger-fg: var(--td-pastel-danger-fg); --td-badge-danger-ink: var(--td-pastel-danger-fg);
  --td-badge-warning-bg: var(--td-pastel-warning-bg); --td-badge-warning-fg: var(--td-pastel-warning-fg); --td-badge-warning-ink: var(--td-pastel-warning-fg);
  --td-badge-info-bg: var(--td-pastel-info-bg); --td-badge-info-fg: var(--td-pastel-info-fg); --td-badge-info-ink: var(--td-pastel-info-fg);
  --td-badge-shadow: none; /* badge không viền: thêm --td-badge-{neutral,accent,success,danger,warning,info}-border: transparent */
  --td-alert-accent-width: 1px; /* alert không vạch: kèm --td-alert-{v}-accent bằng --td-alert-{v}-border */
}
```

- Theme tối (opt-in): nút ngữ nghĩa giờ dùng **cùng màu đặc** như theme sáng (trước: pastel tối trộn sẵn).
- Visual baseline / ảnh chụp so sánh của site có nút / badge / alert ngữ nghĩa sẽ đổi — có chủ đích.

### Toast: 6 vị trí, DOM root > lane > chồng

**Phá vỡ (DOM)** + **đổi giao diện** ([ADR 0016](../internal/decisions/0016-toast-placement.md),
[Toast](../components/toast.md)). API cũ chạy y nguyên (`show(msg, type, 3000)`); thêm `TdToast.configure({ placement })`
và tham số thứ ba `{ duration?, placement? }`.

- `#td-toast-container` giữ id nhưng giờ là **portal root** `div.td-toast-root` (không còn class `.td-toasts`). Toast nằm
  trong root > `div.td-toast-lane[data-edge]` > `div.td-toasts[data-placement]` > `div.td-toast` — **không còn là con trực
  tiếp** của `#td-toast-container`. CSS / script site viết `#td-toast-container > .td-toast` hoặc
  `#td-toast-container.td-toasts` phải đổi sang `.td-toasts > .td-toast` / `#td-toast-container .td-toast`. CSS nhắm
  `.td-toasts` vẫn trúng (nay là từng chồng).
- **Mới nhất sát mép**: chồng `top-*` chèn toast mới **lên đầu**, `bottom-*` xuống cuối. Site mặc định (trên-phải) thấy
  toast mới nằm **trên cùng** (trước: dưới cùng).
- Site đã đổi 6 token neo cũ (`--td-toast-top/-bottom/-inline-start/-inline-end/-shift/-align`): toast không có
  `placement` vào **chồng legacy** (`div.td-toasts` không `data-placement`, con trực tiếp của root) — vị trí và thứ tự
  `append` y như 0.35, không phải sửa gì. Muốn chuyển: `TdToast.configure({ placement: 'bottom-center' })` rồi bỏ token.
- Màn thấp (≤ 500px): chỉ 2 toast mới nhất **toàn cục** hiện (đánh dấu `[data-td-toast-older]`), thay luật
  `:nth-last-child` cũ. `MAX_VISIBLE`, FIFO, `clear()`, pause vẫn toàn cục.

### OTP: ô giữ hình, `--td-otp-cell-h` hết tác dụng ở chế độ element

**Đổi giao diện** (sửa lỗi ô bị ép thành viên thuốc trên điện thoại). Ở chế độ element / JS, mỗi ô giữ tỉ lệ
`aspect-ratio: var(--td-otp-cell-aspect)` (mặc định `44 / 52` = tỉ lệ cũ) và co theo bề rộng — **`--td-otp-cell-h` không
còn tác dụng** ở chế độ này (chỉ còn cho ô native PHP không JS). Site đã đổi `--td-otp-cell-h` để ô cao / thấp hơn: đặt
`--td-otp-cell-aspect` (ví dụ `--td-otp-cell-aspect: 44 / 60`). Thêm `length` (1–10) / `charset` / `case` (mặc định giữ
6 số); SSR `otp-input@1` mở rộng thêm, markup 6 số giữ từng byte — PHP và JS phải **cùng phiên bản** khi dùng `length`
≠ 6. [OTP input](../components/otp-input.md).

### Ô tick chung (`.td-check`)

**Đổi giao diện** + **đổi DOM bên trong** ([ADR 0017](../internal/decisions/0017-shared-check-mark.md), [bảng
class](class-map.md#ô-tick-chung-và-media-picker-0360)). Mọi "tick để chọn" giờ là đúng hình `td-checkbox` (hộp tròn, ✓ trên
`--td-checkbox-color`): tick của media grid / media picker, ô check của `td-tree` chọn nhiều, mục của `td-chip-input`
`selection-only`, mục checkbox của `TdMenu`. Đổi màu / bo / viền bằng `--td-checkbox-color` / `--td-checkbox-border` /
`--td-checkbox-radius`.

- `--td-media-grid-tick-{bg,border,ring,on-bg,on-fg}` **chỉ còn style tick do site in** (`[data-td-media-tick]`); tick do
  kit tạo không đọc chúng. `--td-media-grid-selected-ring` mặc định `var(--td-checkbox-color)`.
- `--td-media-picker-card-checked` **không còn tô tick** (vẫn là màu viền card đã chọn).
- `--td-tree-check-radius` **deprecated, không tác dụng** (alias `--td-checkbox-radius`) — ô check của tree **tròn** theo
  mặc định (trước: vuông 4px). Muốn vuông: `--td-checkbox-radius: 4px` (đổi cả checkbox và mọi ô tick).
- Mục checkbox của menu và mục của multiselect **luôn hiện hộp** (rỗng khi chưa chọn); trước chỉ hiện ✓ khi chọn. Radio
  (menu `menuitemradio`, dropdown chọn một) giữ ✓.
- CSS site nhắm `.td-tree__check-on` / `.td-tree__check-mixed` / `svg` trực tiếp trong `.td-media-grid__tick` không còn
  trúng.
- `td-checkbox` thêm `indeterminate` (additive). Không ảnh hưởng FormData / SSR `checkbox@1`.

### Media picker dưới 1024px, modal gọn dưới 720px, phím tắt lưới

**Đổi giao diện** + **đổi hành vi** (nhỏ):

- **Picker < 1024px**: facet rời toolbar vào **sheet "Bộ lọc"** (nút + badge số bộ lọc đang áp); "Tải lên" chỉ icon.
  **< 720px**: toolbar một hàng (nút "Bộ lọc" chỉ icon), phân trang **dưới lưới**, footer một hàng (chữ "Đã chọn …" chỉ
  cho trình đọc màn hình, "Bỏ chọn tất cả" thành nút icon ×), dialog tải lên là bottom sheet cao theo nội dung và **bỏ
  footer "Đóng"** (× ở header). Test / CSS site nhắm vị trí `.td-media-picker__pager` trong toolbar ở màn hẹp, hoặc nút
  `.td-media-picker-upload__footer` dưới 720px, phải cập nhật. Nhãn mới `filters*` trong `TdMediaPicker.labels`.
- **Picker ≥ 720px tự xem trước** asset đầu sau mỗi lần tải danh sách (không chọn — "Chèn" vẫn khoá). Test dựa vào panel
  chi tiết rỗng lúc mở phải cập nhật.
- **Modal < 720px**: header ≤ 56px (padding nhỏ, bỏ đường kẻ dưới), footer ≤ 64px; modal thường xếp nút footer một hàng
  chia đều bề rộng. Áp cho mọi modal, kể cả `fullViewport` và hộp thoại lồng của picker. Từ 720px không đổi.
- **`td-media-grid` mặc định**: Ctrl+click (Cmd trên macOS) trên phần tử mở là `<button>` giờ **bắt đầu chọn** (trước:
  `activate`); phần tử mở `<a href>` giữ "mở tab mới".
- **`td-cropper`**: lăn trackpad được giảm chấn (một bước ≤ 10 % mỗi frame); nấc chuột không đổi.

---

### Hàng option trong popup kiểu dcms2 (đổi hình)

Dropdown, multi-select, popup tree-select và menu: hàng tràn mép (popup không còn lề ngang, hàng không bo, không viền
khung khi active); mục đã chọn của danh sách chọn một in đậm (600) + ✓ ở cuối; hàng active bằng bàn phím có vạch nhấn đầu
dòng (`--td-option-active-bar`) thay vòng viền trong (`--td-dropdown-option-active-line` hết tác dụng; menu: vạch thay vòng
focus 2px). Token chung mới `--td-option-*` (xem theming). Muốn bo góc lại: `.td-dropdown__option { border-radius: 6px; }`
(CSS site, không layer).

### Lightbox trên điện thoại, drawer, datetime sheet

**Đổi giao diện** + **đổi hành vi** (nhỏ), xem [Lightbox](../components/lightbox.md):

- **Lightbox < 480px**: toolbar chỉ giữ tải xuống, **một** nút riêng có `pinned: true`, nút **"Thêm"** (fullscreen + các
  nút riêng còn lại) và đóng. Nút trước / sau **và** bộ đếm chuyển xuống **thanh đáy** "‹ 3 / 12 ›" (không bao giờ vào
  "Thêm"). Màn cảm ứng từ 480px và màn ngang thấp: trước / sau là đĩa 48px hai bên ảnh (trước: nằm trên toolbar). Nút
  riêng tự mở popup neo vào `button` nên đặt `pinned: true`. CSS / test site nhắm `.td-lightbox__toolbar > [data-action="prev"]`
  trên màn hẹp hoặc cảm ứng phải cập nhật.
- **Lightbox — cử chỉ**: RTL đảo chiều vuốt ngang; vuốt bắt đầu trong 24px sát mép trái / phải để trình duyệt xử lý (vuốt
  quay lại); sheet panel chỉ kéo được từ thanh nắm.
- **Lightbox — menu**: khi menu tải về / "Thêm" đang mở, **bấm chuột** ra ngoài chỉ đóng menu (không zoom / kéo / đóng
  lightbox), focus về nút mở; bấm nút mở popup khác vẫn mở ngay. Cảm ứng và menu của các component khác không đổi.
- **Lightbox — mở lại** không còn loé ảnh của lần xem trước.
- **Drawer < 480px** không còn phủ kín màn: chừa một dải trang bên cạnh.
- **Datetime < 720px**: sheet gọn, bánh xe 3 dòng, bỏ nhãn trùng.
