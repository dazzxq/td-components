[Tài liệu](../README.md) › [Khái niệm](README.md) › Media picker: bố cục và hành vi giao diện

<a id="media-picker-layout"></a>
# Media picker: bố cục và hành vi giao diện

Mô tả bố cục dialog, toolbar, panel chi tiết, footer và chuyển động. Hợp đồng DOM, token và class của thẻ nằm ở [Media picker](../components/media-picker.md#card).

<a id="media-picker-bo-cuc"></a>
## Bố cục

```
┌──────────────────────────────────────────────────────────────────────────────┐
│ Chọn ảnh                                                                   × │  header (viền dưới)
├──────────────────────────────────────────────────────────────────────────────┤
│ [Tải lên] [Tìm kiếm media…           ] [Tất cả ▾] [◯ Của tôi]  Hiển thị 1-30 / 60 media ‹ › │  toolbar (1 hàng)
├───────────────────────────────────────────────────────┬──────────────────────┤
│ ┌──────┐ ┌──────┐ ┌──────┐ ┌──────┐                    │ ┌──────────────────┐ │
│ │ 3:2  │ │      │ │      │ │      │   ← chỉ vùng này   │ │   xem trước 1:1  │ │
│ ├──────┤ ├──────┤ ├──────┤ ├──────┤     cuộn           │ └──────────────────┘ │
│ │tên   │ │      │ │      │ │      │                    │ TÊN FILE             │
│ │cỡ•ngày│ │      │ │      │ │      │                    │ form metadata        │
│ └──────┘ └──────┘ └──────┘ └──────┘                    │ ──────────────────── │
│                                                       │ Kích thước: …        │
│                                                       │ ──────────────────── │
│                                                       │ [Tải về][Copy][Xoá][Lưu] │
├───────────────────────────────────────────────────────┴──────────────────────┤
│ [2/5 đã chọn ×]                                                  [Đóng] [Chèn (2)] │  footer (viền trên)
└──────────────────────────────────────────────────────────────────────────────┘
```

- **Full viewport ở mọi kích thước**: root `.td-modal.td-modal--viewport.td-media-picker` (`100% × 100dvh`, không bo
  góc, chỉ fade). Không còn bottom sheet. Header / footer **cộng thêm** `env(safe-area-inset-*)` vào padding gốc (tai thỏ,
  thanh home của iOS); body chỉ nhận inset hai bên.
- **Content** hai cột `[danh sách | chi tiết 25rem]`, cách nhau `1rem`. Chỉ danh sách cuộn; panel chi tiết cuộn riêng khi
  dài. Breakpoint **720px** (0.34.0, [ADR 0014](../internal/decisions/0014-breakpoints-container-queries.md); dcms2 / 0.33.0: 768px). Dialog luôn phủ kín màn hình ở mọi kích thước.
- **Dưới 1024px** (0.36.0): facet rời toolbar vào **sheet "Bộ lọc"**; **dưới 720px** phân trang nằm **dưới lưới**, footer
  một hàng — [Toolbar dưới 1024px](#toolbar-dưới-1024px--sheet-bộ-lọc-0360).
- **Tiêu đề mặc định theo `selection.kinds`**: `['image']` "Chọn ảnh", `['video']` "Chọn video", `['file']` "Chọn tài liệu",
  còn lại "Chọn media". Option `title` của `open()` thắng.

<a id="media-picker-thanh-cong-cu-facet-gon"></a>
### Thanh công cụ + facet gọn

Mọi control là component kit, theo thứ tự. Từ **1024px** toolbar **luôn một hàng** như dcms2, không xuống dòng: ô tìm giữ
tối thiểu 200px, nhóm facet không đủ chỗ thì **cuộn ngang ngay trong hàng** (focus bằng bàn phím tự cuộn tới facet, vòng
focus không bị cắt; menu dropdown / chip nổi trên lớp popover nên không bị cắt). Dưới 1024px facet chuyển vào sheet "Bộ lọc"
(mục kế tiếp).

| # | Control | Ghi chú |
|---|---|---|
| 1 | `<td-button variant="primary" icon="upload">` "Tải lên" | Mở [dialog tải lên](../guides/media-picker-upload.md#dialog-tải-lên). Chỉ hiện khi có `upload` hoặc `uploadFromUrl` (và capability bật) |
| 2 | `<td-input-field type="search">` | Placeholder "Tìm kiếm media…", `aria-label` "Tìm media". Debounce 250ms, Enter = tìm ngay, Escape khi có chữ = xoá chữ |
| 3 | Facet (theo thứ tự descriptor) | **Không nhãn hiển thị** — nhãn descriptor thành `aria-label` / placeholder (bảng dưới) |
| 4 | Phân trang | Đẩy sang phải; ẩn khi chỉ có một trang ([Phân trang](../components/media-picker.md#phân-trang--hai-chế-độ)) |

| `type` facet | Control | Giá trị trong `filters[key]` |
|---|---|---|
| `single` | [`td-dropdown`](../components/dropdown.md) `searchable="false" allow-clear="false"`, `min-width` 150px; option đầu "Tất cả" (giá trị rỗng = bỏ lọc) | `Scalar` (giữ kiểu); "Tất cả" → không có key |
| `toggle` | [`td-toggle`](../components/toggle.md) `size="sm"` inline, nhãn = `label` của descriptor | bật = `options[0].value` (không có → `true`); tắt → không có key |
| `multiple` | [`td-chip-input`](../components/chip-input.md) `selection-only`, `min-width` 200px | `Scalar[]`; rỗng → không có key |

Sắp xếp "Mới nhất / Cũ nhất" = một facet `single` key `sort` do adapter hiểu (kit không có UI sắp xếp riêng).

<a id="media-picker-toolbar-duoi-1024px-sheet-bo-loc"></a>
### Toolbar dưới 1024px + sheet "Bộ lọc" (0.36.0)

Từ 720–1023px facet bị cắt khi cuộn ngang, dưới 720px toolbar cũ chiếm 4 hàng (≈ 250px). Giờ toolbar **một hàng** ở mọi
độ rộng:

| Độ rộng | Toolbar | Phân trang |
|---|---|---|
| ≥ 1024px | Như trên (facet trong hàng, cuộn ngang) | Cuối toolbar |
| 720–1023px | [Tải lên — chỉ icon] [ô tìm] [**Bộ lọc** + badge] | Cuối toolbar |
| < 720px | [Tải lên — chỉ icon, 44px] [ô tìm] [**Bộ lọc** — chỉ icon, 44px + badge] | **Dưới lưới** (cuối vùng cuộn kết quả) |

- Nút "Bộ lọc" (`icon="filter"`, `aria-haspopup="dialog"`) chỉ có khi adapter khai báo facet. Badge số = số bộ lọc **đang
  áp** (ẩn khi 0); tên truy cập "Bộ lọc, {n} đang áp dụng" (`labels.filtersActive`).
- **Sheet bộ lọc** = hộp thoại lồng (cỡ `sm`; dưới 720px là bottom sheet của [modal](../components/modal.md)), chứa **mọi** facet
  adapter khai báo, xếp dọc rộng hết, footer "Xoá lọc" · "Áp dụng". Không thêm facet hay sắp xếp mới.
- Sheet làm trên **bản nháp**: đổi control trong sheet không gọi `list`, không đổi badge. **"Áp dụng"** = một lần commit
  (về trang 1, đúng **một** request `list`; nháp trùng bộ lọc đang áp → không request) rồi đóng, focus về nút. **"Xoá
  lọc"** chỉ xoá nháp (sheet vẫn mở). **× / Escape / đóng picker** = bỏ nháp, bộ lọc đang áp giữ nguyên. Descriptor facet
  tải về trong lúc sheet mở được áp **sau khi** sheet đóng.
- Quay lại ≥ 1024px: facet trong toolbar mang đúng giá trị đã áp từ sheet.

<a id="media-picker-panel-chi-tiet"></a>
### Panel chi tiết (luôn mở)

Từ trên xuống: **xem trước vuông 1:1** (`contain`; video = poster, không nhúng player; file = icon + tên) → "TÊN FILE" →
**form `assetFields` luôn mở inline** (khi `editMetadata` được phép; không thì field hiện dạng chữ) → các dòng info
("Kích thước", "Độ phân giải", "Loại", "Tải lên", "Bởi"; 0.132.0: site đổi được bằng [`detailFacts`](../guides/media-picker-card-options.md#badge-và-dòng-thông-tin-do-site-quyết--badges--detailfacts-01320)) → **hàng nút**: ba nút **chỉ icon** ở đầu hàng, "Lưu" (có chữ) ở cuối hàng (0.110.0), mỗi nút chỉ hiện khi được phép:

| # | Nút | Hiện khi |
|---|---|---|
| 1 | "Tải về": `<td-action-button action="download" size="sm">` (0.110.0, chỉ icon; nhãn = tên truy cập + tooltip; đang tải → `loading`) | `canDo('downloadOriginal')` + có `adapter.download` — [Tải về](../components/media-picker.md#tải-về-bản-gốc) |
| 2 | "Copy link" (`<td-copy size="sm">`, chỉ icon) | `capabilities.copyLink` — [Copy link](../components/media-picker.md#copy-link) |
| 3 | "Xoá": `<td-action-button action="delete" size="sm">` (0.110.0, chỉ icon, tone `danger`; nhãn theo `labels.delete`, site đổi thành "Lưu trữ" thì tooltip đổi theo) | `canDo('delete')` + có `adapter.delete` — [Xoá](../components/media-picker.md#xoá) |
| 4 | "Lưu" (success sm, icon `check`) | Có form sửa; **chỉ bật khi form bẩn** |

- **Luôn có xem trước** (0.36.0, từ 720px; thứ tự: mục đang xem nếu còn trong kết quả → mục **đã chọn** đầu tiên có trong
  kết quả → mục đầu tiên; kết quả rỗng → panel về trạng thái trống; không bao giờ đổi lựa chọn): mở picker và sau **mỗi** lần tải danh sách (tìm, lọc, đổi trang, tải lại), nếu
  không có mục nào đang xem (hoặc mục đang xem không còn trong kết quả) thì panel **xem trước asset đầu tiên** (card có
  `data-viewing`) — **không chọn**: "Chèn" vẫn khoá tới khi người dùng chọn. Mục đang xem còn trong kết quả → giữ; form
  đang sửa dở không bị thay. Dưới 720px không tự mở (lưới hiện trước). [ADR 0013 › Bổ sung v0.36](../internal/decisions/0013-media-picker-boundary.md#bổ-sung-v036).
- Chưa xem gì (danh sách rỗng, hoặc < 720px): `td-empty-state` chỉ có tiêu đề "Chọn một ảnh để xem chi tiết" (0.163.0: không còn dòng gợi ý mặc định;
  đặt `messages.detailEmptyHint` nếu site muốn). Đang tải bản mới (`get`): skeleton theo bố cục panel.
- **Lưới rỗng** (0.89.0): empty state căn giữa ngang + dọc trong pane lưới, cùng kiểu với pane chi tiết (không viền đứt,
  không nền khối; icon 40px trong vòng tròn nền nhạt, tiêu đề, một dòng gợi ý, nút khi có). Ba trường hợp:
  - Có tìm / lọc mà không ra kết quả: "Không tìm thấy ảnh phù hợp", gợi ý nêu các bộ lọc đang bật (`Đang lọc: Từ khoá
    "abc" · Album: Tin tức · Chỉ của tôi`; nhãn lấy từ descriptor facet hiện tại, tối đa 3 mục rồi "và N bộ lọc khác",
    từ khoá quá 40 ký tự thì cắt + "…"), nút **"Xoá bộ lọc"**: xoá ô tìm, đưa mọi facet về mặc định, tải lại trang 1
    bằng **một** request list (+ facet, + dải album nếu có), focus về ô tìm.
  - Thư viện trống: "Chưa có ảnh nào" (0.163.0: không còn dòng gợi ý mặc định; `messages.emptyLibraryHint` thêm lại được) + nút **"Tải ảnh lên"** (mở đúng dialog của nút Tải lên
    trên toolbar). Picker không tải lên được (không có `upload` / `uploadFromUrl`) → gợi ý "Ảnh tải lên sẽ hiện ở đây",
    không có nút.
  - Đang tải: skeleton như cũ, không hiện empty state.
- **Lưu tường minh**, không bao giờ autosave: nút "Lưu", **Enter trong ô một dòng** (chỉ trong phạm vi ô), Ctrl/⌘+Enter
  trong textarea. Lưu xong → toast "Đã lưu thay đổi" + live region.
- Đổi sang mục khác khi form đang bẩn → hỏi "Bỏ thay đổi?" trước (dcms2 mất dữ liệu im lặng).

<a id="media-picker-footer"></a>
### Footer

Căn phải: "Đóng" (secondary) và "Chèn" / "Chèn ({n})" (primary, disabled khi chưa chọn gì). Bên trái, **chỉ ở chế độ
nhiều**, một **chip "{n} đã chọn ×"** (0.36.0; "{n}/{max} đã chọn" khi có `maxItems`): vừa là số đếm (cho thấy lựa chọn trải
qua nhiều trang — dcms2 không có), vừa là nút "Bỏ chọn tất cả" (tên đọc "Bỏ chọn tất cả ({n} đã chọn)", cập nhật mỗi lần
chọn / bỏ). Không chọn gì → không có chip. Chế độ **một ảnh**: footer không có chip. Asset đang chọn không có thẻ trong lưới đang hiện (tìm / lọc / sang trang đã đẩy nó ra, hoặc `initialIds` không nằm trong kết quả) được nêu bằng **dải "Đang chọn: {tên} ×" phía trên lưới** (0.160.1; 0.138.0 là chip footer); bấm × = bỏ chọn, "Chèn" tắt, focus về ô tìm ([chi tiết](../guides/media-picker-selection-actions.md#media-picker-single-chip)). Footer luôn **một hàng**. Nhãn: `selectedChip`, `selectedChipMax`,
`clearSelectionChip`, và `selectedSingle` / `clearSelectedSingle` cho dải một ảnh (`selected` / `selectedMax` là nhãn cũ trước 0.36.0, footer không dùng nữa).

<a id="media-picker-chuyen-dong-mo-dong"></a>
### Chuyển động mở / đóng (0.62.0)

Picker dùng **cùng chuyển động với [modal](../components/modal.md)**: ≥ 720px vào bằng `scale(0.95) → 1` (lò xo 300ms) + fade 200ms, ra
`scale(0.95)` 200ms + fade 150ms; < 720px (picker toàn màn hình) trượt từ dưới lên như bottom-sheet của modal (không
overshoot, tránh hở mép). Màn chắn (scrim) và `prefers-reduced-motion` (chỉ fade, không scale/trượt) lấy từ `modal.css`,
focus vào ô tìm kiếm vẫn đúng thời điểm cũ. Trước 0.62.0 picker chỉ fade. Site muốn lại kiểu chỉ fade:

```css
:root {
  --td-media-picker-enter-from: none;  /* ≥ 720px */
  --td-media-picker-sheet-from: none;  /* < 720px */
}
```
