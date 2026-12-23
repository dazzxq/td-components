[Tài liệu](../README.md) › [Tra cứu](README.md) › Media picker: nhãn, cấu trúc DOM và class

# Media picker: nhãn, cấu trúc DOM và class

Bảng nhãn `TdMediaPicker.labels` và cấu trúc DOM / class ổn định của [`TdMediaPicker`](../components/media-picker.md). Tổng quan và API: [trang `media-picker`](../components/media-picker.md).

<a id="media-picker-labels"></a>
## Nhãn — `TdMediaPicker.labels`

Đổi toàn trang bằng `Object.assign(TdMediaPicker.labels, {...})`; đổi **theo lần mở** bằng `options.messages` (chuỗi hoặc
hàm `(params) => string`; hàm ném lỗi / trả không phải chuỗi → dùng nhãn mặc định). Placeholder `{n}`, `{max}`,
`{total}`, `{from}`, `{to}`, `{name}`, `{ok}`, `{k}`, `{accept}`, `{label}` (0.66) được điền sẵn. Kết quả **luôn** gán bằng `textContent`.

<a id="nhãn-theo-loại-media"></a>
**Nhãn theo loại media (0.161.1).** Các key trong bảng ngay dưới đây **nêu tên loại media** nên mặc định đổi theo `selection.kinds` của lần mở: đúng **một** loại → danh từ của loại đó ("ảnh" / "video" / "tệp"); nhiều loại hoặc không giới hạn (`kinds` vắng) → "media". Cột "Mặc định" của bảng chính (phía sau bảng này) ghi **bản "ảnh"** — giá trị của `TdMediaPicker.labels[key]`, giữ nguyên từng byte như trước 0.161.1; bản theo loại là mặc định nội bộ, không phải key mới. Ghi đè **vẫn thắng ở mọi loại**: `options.messages[key]` (chuỗi hoặc hàm) hoặc `TdMediaPicker.labels[key]` đổi khác bản "ảnh" → dùng đúng chữ đó cho cả video / tệp / media. Muốn chữ riêng từng loại thì đặt qua `messages` của lần mở tương ứng.

| Key | ảnh (`kinds: ['image']`) | video | tệp | media (nhiều loại / không giới hạn) |
|---|---|---|---|---|
| `emptyFiltered` | "Không tìm thấy ảnh phù hợp" | "Không tìm thấy video phù hợp" | "Không tìm thấy tệp phù hợp" | "Không tìm thấy media phù hợp" |
| `emptyLibrary` | "Chưa có ảnh nào" | "Chưa có video nào" | "Chưa có tệp nào" | "Chưa có media nào" |
| `emptyLibraryHint` | "Tải ảnh lên để bắt đầu" | "Tải video lên để bắt đầu" | "Tải tệp lên để bắt đầu" | "Tải media lên để bắt đầu" |
| `emptyLibraryHintNoUpload` | "Ảnh tải lên sẽ hiện ở đây" | "Video tải lên sẽ hiện ở đây" | "Tệp tải lên sẽ hiện ở đây" | "Media tải lên sẽ hiện ở đây" |
| `uploadAction` | "Tải ảnh lên" | "Tải video lên" | "Tải tệp lên" | "Tải media lên" |
| `detailEmpty` | "Chọn một ảnh để xem chi tiết" | "Chọn một video để xem chi tiết" | "Chọn một tệp để xem chi tiết" | "Chọn một media để xem chi tiết" |
| `detailEmptyHint` | "Bấm vào ảnh trong danh sách bên trái" | "Bấm vào video trong danh sách bên trái" | "Bấm vào tệp trong danh sách bên trái" | "Bấm vào media trong danh sách bên trái" |
| `collectionCount` | "{n} ảnh" | "{n} video" | "{n} tệp" | "{n} media" |
| `collectionName` | "{label}, {n} ảnh" | "{label}, {n} video" | "{label}, {n} tệp" | "{label}, {n} media" |
| `itemsHeading` | "Ảnh" | "Video" (= `kind.video`) | "File" (= `kind.file`) | "Media" |
| `reused` | "{name} đã có trong thư viện — dùng lại ảnh cũ" | "… dùng lại video cũ" | "… dùng lại tệp cũ" | "… dùng lại bản cũ" |
| `urlDescription` · `urlDescriptionAny` | "Nhập URL ảnh để tải trực tiếp. Hỗ trợ: {accept}" · "Nhập URL ảnh để tải trực tiếp." | "Nhập URL video …" | "Nhập URL tệp …" | "Nhập URL media …" |
| `urlLabel` | "URL ảnh" | "URL video" | "URL tệp" | "URL media" |
| `urlPlaceholder` | "https://example.com/image.jpg" | "https://example.com/video.mp4" | "https://example.com/file.pdf" | "https://example.com/file" |

`itemsHeading` ở phiên video / tệp vẫn lấy `kind.video` / `kind.file` (đổi được như trước); một `itemsHeading` do site đặt thắng cả hai. Các nhãn chỉ dành cho ảnh (`crop*`, `edit*`, `created`, `sizeTooSmall*`, `sizeUnknown`, `ratio*`, `focalTitle`) giữ chữ "ảnh" ở mọi phiên.

| Key | Mặc định |
|---|---|
| `title` · `titleImage` · `titleVideo` · `titleFile` | "Chọn media" · "Chọn ảnh" · "Chọn video" · "Chọn tài liệu" (option `title` thắng) |
| `close` · `cancel` · `confirm` · `confirmCount` | "Đóng" · "Đóng" · "Chèn" · "Chèn ({n})" |
| `cropTitle` · `cropBack` · `cropConfirm` · `cropUnavailable` (0.35) | "Cắt ảnh" · "Quay lại" · "Chèn" · "Không mở được ảnh để cắt." (nhãn bên trong vùng cắt: [`TdCropper.labels`](../components/cropper.md#nhãn--tdcropperlabels)) |
| `focalTitle` (0.113) | "Chọn điểm trọng tâm" — tiêu đề bước với `crop.mode: 'focal'` |
| `cropDerivativeBusy` · `cropDerivativeError` (0.119) | "Đang tạo ảnh đã cắt…" · "Không tạo được ảnh đã cắt. Thử lại." — bước cắt với `crop.output: 'new-asset'` |
| `editImage` · `editSave` · `editCancel` · `editTools` (0.161) | "Sửa ảnh" · "Lưu thành ảnh mới" · "Huỷ" · "Công cụ sửa ảnh" — trình sửa ảnh ([Sửa ảnh](../guides/media-picker-image-edit.md)) |
| `editCrop` · `editOrient` · `editAdjust` (0.161) | "Cắt" · "Xoay/Lật" · "Điều chỉnh" — ba công cụ |
| `rotateLeft` · `rotateRight` · `flipH` · `flipV` (0.161) | "Xoay trái 90°" · "Xoay phải 90°" · "Lật ngang" · "Lật dọc" |
| `brightness` · `contrast` · `saturation` · `reset` · `resetAll` (0.161) | "Độ sáng" · "Tương phản" · "Độ bão hoà" · "Đặt lại" · "Đặt lại tất cả" |
| `compare` · `busy` · `created` · `editError` (0.161) | "Ảnh gốc" · "Đang tạo ảnh mới…" · "Đã tạo ảnh mới" · "Không tạo được ảnh mới. Thử lại." |
| `ratioMismatch` · `ratioUnknown` · `cropToRatio` (0.161) | "Ảnh chưa đúng tỉ lệ {ratio}" · "Chưa kiểm được tỉ lệ" · "Cắt thành {ratio}" — `selection.aspectRatio` |
| `search` · `searchPlaceholder` | "Tìm media" (nhãn ẩn) · "Tìm kiếm media…" |
| `upload` · `results` · `grid` | "Tải lên" · "Kết quả" · "Media" |
| `filters` · `filtersActive` · `filtersTitle` (0.36) | "Bộ lọc" · "Bộ lọc, {n} đang áp dụng" · "Bộ lọc" |
| `filtersApply` · `filtersClear` · `filtersClose` (0.36) | "Áp dụng" · "Xoá lọc" · "Đóng bộ lọc" |
| `pagination` · `pageItem` · `pageInfo` · `page` | "Phân trang media" · "media" · "Hiển thị {from}-{to} / {total} media" · "Trang {n}" |
| `prevPage` · `nextPage` · `resultsCount` | "Trang trước" · "Trang sau" · "{n} kết quả" |
| `loadMore` · `loadMoreError` · `loadedMore` (0.110) | "Tải thêm" · "Không tải được" · "Đã tải thêm {n}" |
| `loadedOf` · `loadedOfLabel` · `loaded` (0.110) | "{n}/{total}" · "Đã tải {n} trên {total} media" · "{n} media" |
| `collections` · `allItems` · `location` (0.66) | "Album" · "Tất cả" · "Vị trí" |
| `collectionCount` · `collectionName` (0.66) | "{n} ảnh" · "{label}, {n} ảnh" (theo loại media từ 0.161.1) |
| `collectionsTruncated` · `collectionEntered` · `collectionLeft` (0.66) | "Gõ thêm để thu hẹp" · "{label}: {n} kết quả" · "Tất cả: {n} kết quả" |
| `collectionsMore` · `itemsHeading` (0.74) | "{n}+" · "Ảnh" |
| `autoSelected` (0.67) | "Đã chọn sẵn: {name}" |
| `emptyFiltered` · `emptyFilteredHint` · `clearFilters` (0.89) | "Không tìm thấy ảnh phù hợp" · "Đang lọc: {filters}" · "Xoá bộ lọc" |
| `emptyFilterKeyword` · `emptyFilterMore` (0.89) | `Từ khoá "{q}"` · "và {n} bộ lọc khác" (các mục của `{filters}`) |
| `emptyLibrary` · `emptyLibraryHint` · `emptyLibraryHintNoUpload` · `uploadAction` (0.89) | "Chưa có ảnh nào" · "Tải ảnh lên để bắt đầu" · "Ảnh tải lên sẽ hiện ở đây" · "Tải ảnh lên" |
| `empty` · `emptyHint` (cũ, trước 0.89) | "Không có media nào" · "Thử từ khoá khác" — xem ghi chú dưới bảng |
| `retry` · `back` | "Thử lại" · "Quay lại" |
| `detail` · `detailEmpty` · `detailEmptyHint` · `fileName` | "Chi tiết" · "Chọn một ảnh để xem chi tiết" · "Bấm vào ảnh trong danh sách bên trái" · "Tên file" |
| `save` · `saved` | "Lưu" · "Đã lưu thay đổi" |
| `discardTitle` · `discardMessage` · `discard` · `keepEditing` | "Bỏ thay đổi?" · "Các thay đổi chưa lưu hoặc file đang tải lên sẽ bị huỷ." · "Bỏ thay đổi" · "Tiếp tục sửa" |
| `limit` · `loadingInitial` | "Tối đa {max} mục" · "Đang tải lựa chọn…" |
| `selected` · `selectedMax` · `clearSelection` | "Đã chọn {n}" · "Đã chọn {n}/{max}" · "Bỏ chọn tất cả" (nhãn cũ, footer không dùng từ 0.36.0) |
| `selectedChip` · `selectedChipMax` · `clearSelectionChip` (0.36) | "{n} đã chọn" · "{n}/{max} đã chọn" · "Bỏ chọn tất cả ({label})" (chip footer chế độ nhiều: nhãn hiển thị + tên truy cập) |
| `selectedSingle` · `clearSelectedSingle` (0.138) | "Đang chọn: {name}" · "Bỏ chọn {name}" (dải "Đang chọn" phía trên lưới ở chế độ một ảnh từ 0.160.1, trước đó chip footer; chỉ khi asset đang chọn không có trong lưới; chữ hiển thị + tên truy cập của nút ×; tên cắt 40 ký tự + "…") |
| `selectFirst` · `notReady` | "Hãy chọn ít nhất một mục." · "Mục này chưa sẵn sàng để chọn." |
| `sizeTooSmall` · `sizeTooSmallWidth` · `sizeTooSmallHeight` · `sizeUnknown` | 0.117.0 ([`selection.minSize`](../guides/media-picker-crop-and-gates.md#kích-thước-tối-thiểu--selectionminsize-01170)): "Ảnh phải có kích thước tối thiểu {w} × {h} px" · "Ảnh phải có chiều rộng tối thiểu {w} px" · "Ảnh phải có chiều cao tối thiểu {h} px" · "Không xác định được kích thước ảnh để kiểm tra kích thước tối thiểu" |
| `applyRejected` · `applyFailed` | 0.117.0 ([`beforeApply`](../guides/media-picker-crop-and-gates.md#cổng-trước-khi-chèn--beforeapply-01170)): "Không thể chèn mục đã chọn" · "Không kiểm tra được, thử lại sau" |
| `relativeTime` · `relativeUnits.s` / `.m` / `.h` / `.d` / `.w` / `.mo` / `.y` (0.118) | `cardMeta: 'relative'`: "{n} {unit} trước" · "giây" "phút" "giờ" "ngày" "tuần" "tháng" "năm" (ghi đè từng đơn vị bằng khoá phẳng `'relativeUnits.m': 'phút'` trong `messages`, hoặc đổi cả `TdMediaPicker.labels.relativeUnits`) |
| `conflict` · `reload` · `video` | "Media đã bị thay đổi ở nơi khác." · "Tải lại" · "Video" |
| `download` · `downloadExpired` · `copyLink` | "Tải về" · "Liên kết tải đã hết hạn" · "Copy link" |
| `delete` · `deleteTitle` · `deleteMessage` | "Xoá" · "Xác nhận xoá" · `Bạn có chắc muốn xoá "{name}"? Hành động này không thể hoàn tác.` |
| `deleteConfirm` · `deleteCancel` · `deleted` | "Xoá" · "Huỷ" · "Đã xoá {name}" |
| `blockedHeading` · `blockedText` · `blockedMore` | "Không xoá được" · "Media đang được dùng ở {n} nơi." · "… và {k} nơi khác" |
| `uploadTitle` · `uploadClose` · `uploadSources` | "Tải lên media" · "Đóng" · "Nguồn tải lên" |
| `uploadTabFile` · `uploadTabUrl` | "Tải file" · "Tải từ URL" |
| `uploadDropTitle` · `uploadDropText` | "Kéo thả file vào đây" · "hoặc bấm để chọn file" |
| `uploadNeedsFields` · `uploadDone` | "Điền các trường bắt buộc trước khi tải lên." · "Đã tải lên {ok}/{total} tệp" (lô không có tệp trùng) |
| `uploadDoneReused` · `uploadAllReused` (0.106.0) | "Đã tải lên {created} tệp mới. {reused} tệp trùng với tệp đã có nên dùng lại." · "{reused} tệp đã có trong thư viện, đã dùng lại." |
| `uploadReusedInBatch` · `uploadReusedNames` · `uploadReusedMore` (0.106.0) | "({n} tệp trùng nhau trong lần tải này.)" · "Trùng: {names}" (≤ 5 tên) · " và {n} tệp khác" |
| `uploaded` · `reused` · `uploadError` | "Đã tải lên {name}" · "{name} đã có trong thư viện — dùng lại ảnh cũ" · "Tải lên thất bại" |
| `dropHint` · `dropStarted` · `dropRejected` · `dropFolder` (0.93.0) | "Thả tệp để tải lên" · "Đang tải lên {n} tệp" · "{n} tệp không được nhận" · "Không tải được thư mục" |
| `dropCancel` · `dropRemove` · `dropRetry` · `dropRetryLabel` (0.93.0) | "Huỷ tải {name}" · "Gỡ {name}" · "Thử lại" · "Thử lại {name}" |
| `dropFailed` · `uploadedHidden` · `uploadProgressLabel` (0.93.0) | "Tải lên {name} thất bại" · "Đã tải lên {name} — không hiện vì bộ lọc hoặc thứ tự hiện tại" · "Đang tải {name}" |
| `uploadFailedStrip` · `retryAll` · `removeAllFailed` (0.95.0) | "{n} tệp tải lên lỗi" · "Thử lại tất cả" · "Gỡ tất cả lỗi" |
| `retryAllStarted` · `removedFailed` · `reusedBadge` (0.95.0) | "Đang thử lại {n} tệp" · "Đã gỡ {n} tệp lỗi" · "Đã có trong thư viện" |
| `uploadsResumed` · `uploadFailedClosed` (0.95.0) | "{n} tệp đang tải, {k} tệp lỗi" · "{n} tệp tải lên lỗi — mở thư viện để thử lại" (toast khi picker đã đóng: dùng `messages` của lần mở gần nhất) |
| `uploadHeld` · `uploadHeldSubmit` · `uploadHeldRemove` (0.93.0, dialog tải lên) | "Tệp đã thả ({n})" · "Tải lên {n} tệp" · "Bỏ {name}" |
| `uploadCancelTitle` · `uploadCancelMessage` | "Huỷ các tệp đang tải?" · "Các tệp đang tải lên sẽ bị huỷ." |
| `uploadCancelConfirm` · `uploadCancelKeep` | "Huỷ tải lên" · "Tiếp tục tải" |
| `urlDescription` · `urlDescriptionAny` | "Nhập URL ảnh để tải trực tiếp. Hỗ trợ: {accept}" · "Nhập URL ảnh để tải trực tiếp." |
| `urlLabel` · `urlPlaceholder` | "URL ảnh" · "https://example.com/image.jpg" |
| `urlSubmit` · `urlAbort` · `urlProgress` · `urlDone` | "Tải lên" · "Huỷ" · "Đang tải từ URL" · "Đã tải lên từ URL" |
| `urlError.{too-long\|invalid\|scheme\|credentials}` | "URL quá dài" · "URL không hợp lệ" · "Chỉ nhận http hoặc https" · "URL không được chứa thông tin đăng nhập" |
| `kind.{image\|video\|file}` | "Ảnh" · "Video" · "File" |
| `status.{pending\|processing\|failed\|archived}` | "Đang chờ" · "Đang xử lý" · "Lỗi" · "Đã lưu trữ" |
| `meta.{size\|dimensions\|type\|date\|uploadedBy\|status}` | "Kích thước" · "Độ phân giải" · "Loại" · "Tải lên" · "Bởi" · "Trạng thái" (`meta.dimensionsValue` "{w} × {h}px") |
| `error.network` | "Không kết nối được. Kiểm tra mạng rồi thử lại." |
| `error.unauthorized` | "Phiên đăng nhập đã hết. Hãy đăng nhập lại." |
| `error.forbidden` | "Bạn không có quyền thực hiện thao tác này." |
| `error.not-found` · `error.conflict` | "Không tìm thấy media." · "Media đã bị thay đổi ở nơi khác." |
| `error.rate-limited` | "Thao tác quá nhanh. Thử lại sau giây lát." |
| `error.validation` · `error.server` | "Dữ liệu chưa hợp lệ." · "Có lỗi xảy ra. Thử lại sau." |
| `thumbGate` | "Bạn thao tác quá nhanh, chờ một chút nhé" (0.111.0: toast khi CDN đang chặn thumbnail) |

`error.*` chỉ dùng khi adapter không có `userMessage`. Key lồng nhau (`error`, `kind`, `status`, `meta`, `urlError`) đè
bằng `messages: { 'error.network': '…' }` theo lần mở, hoặc thay cả object con trên `TdMediaPicker.labels`. Đổi nhãn so với
0.32 ("Chọn (n)" → "Chèn (n)", "Huỷ" → "Đóng", …): [Nâng cấp](../upgrading/README.md).

**Nhãn rỗng cũ (0.89.0).** `empty` / `emptyHint` không còn là chữ mặc định, nhưng site đã đè chúng vẫn thấy chữ của
mình: `empty` → tiêu đề "thư viện trống", `emptyHint` → gợi ý "đang lọc" (dùng nguyên văn nếu không có `{filters}`).
Thứ tự ưu tiên: `messages` của lần mở (khoá mới rồi khoá cũ) → `TdMediaPicker.labels` (khoá mới nếu khác mặc định, rồi
khoá cũ nếu khác mặc định) → mặc định của khoá mới. Tiêu đề "đang lọc" và gợi ý "thư viện trống" chỉ đọc khoá mới.

```js
Object.assign(TdMediaPicker.labels, { title: 'Media library', confirmCount: 'Insert ({n})' });
TdMediaPicker.labels.error = { ...TdMediaPicker.labels.error, network: 'Connection lost.' };
TdMediaPicker.open({ selection: { mode: 'single' }, messages: { limit: ({ max }) => `Chỉ chọn ${max} ảnh` } });
```

<a id="media-picker-dom"></a>
## Cấu trúc DOM & class

```html
<div class="td-modal td-modal--viewport td-media-picker" data-state="open" data-view="grid|detail" data-mode="single|multiple">
  <div class="td-modal__backdrop" aria-hidden="true"></div>
  <div class="td-modal__dialog td-media-picker__dialog" role="dialog" aria-modal="true" aria-labelledby="…-title" tabindex="-1">
    <div class="td-modal__header"><h2 class="td-modal__title">Chọn ảnh</h2><button class="td-modal__close">×</button></div>
    <div class="td-modal__body td-media-picker__body">
      <div class="td-media-picker__toolbar">
        <td-button class="td-media-picker__upload-btn"> <td-input-field class="td-media-picker__search">
        <span class="td-media-picker__filter" [hidden]>              <!-- 0.36.0: hiện < 1024px khi có facet -->
          <td-button class="td-media-picker__filter-btn" aria-haspopup="dialog"> <span class="td-badge td-media-picker__filter-count">
        </span>
        <div class="td-media-picker__filters">
          <div class="td-media-picker__facets"><div class="td-media-picker__facet" data-key data-type>…</div></div>
          <div class="td-media-picker__pager[ td-media-picker__pager--below]">   <!-- < 720px: JS dời node xuống cuối __results -->
            <div class="td-media-picker__cursor"><p class="td-media-picker__page-info"> .td-media-picker__prev .td-media-picker__next</div>
            | <td-pagination>
            <!-- 0.110.0, chỉ loadMore (cursor + td-pagination ẩn): -->
            <p class="td-media-picker__count"><span aria-hidden="true">20/60</span><span class="td-sr-only">Đã tải 20 trên 60 media</span></p>
          </div>
        </div>
      </div>
      <div class="td-media-picker__content">
        <section class="td-media-picker__results" aria-busy><h3 class="td-media-picker__results-heading td-sr-only">
          <!-- 0.160.1, CHỈ picker một ảnh khi lựa chọn không có thẻ trong lưới (tạo lúc cần, nằm ngay sau heading, trước lưới): -->
          <div class="td-media-picker__current" role="group" aria-labelledby="…-cur" data-selected data-id="…">
            span.td-media-picker__current-thumb[aria-hidden] (img alt="" | icon) · span.td-media-picker__current-text#…-cur "Đang chọn: {tên}" ·
            td-button.td-media-picker__current-clear (icon close, aria-label "Bỏ chọn {tên}")
          </div>
          <!-- 0.66.0, CHỈ phiên có bộ sưu tập (adapter.collections hoặc initialCollection): hai khối sau nằm trước lưới -->
          <nav class="td-media-picker__crumbs" aria-label="Vị trí" hidden>     <!-- chỉ hiện khi đang trong bộ sưu tập -->
            td-button.td-media-picker__crumb-all ("Tất cả") · span.td-media-picker__crumb-sep[aria-hidden] "/" ·
            span.td-media-picker__crumb-current[aria-current=page] · td-button.td-media-picker__coll-back ("Quay lại")
          </nav>
          <div class="td-media-picker__colls" hidden>
            <h4 class="td-media-picker__colls-heading">Album <span class="td-media-picker__section-count">4</span></h4>
            <div class="td-media-picker__collections" role="list" aria-labelledby="…-ch">
              <div class="td-media-picker__coll-item" role="listitem">
                <button class="td-media-picker__coll" data-id aria-label="REDMI Turbo 4, 12 ảnh" [title=description]>
                  <span class="td-media-picker__coll-cover" aria-hidden>   <!-- 0.74: viền + ::before (lớp lệch) -->
                    <img> | <span class="td-media-picker__coll-icon"></span></span>
                  <span class="td-media-picker__coll-name" aria-hidden> · <span class="td-media-picker__coll-count" aria-hidden>
                </button>
              </div> …
            </div>
            <p class="td-media-picker__colls-hint" hidden>Gõ thêm để thu hẹp</p>
          </div>
          <h4 class="td-media-picker__items-heading" hidden>Ảnh <span class="td-media-picker__section-count">50</span></h4>  <!-- 0.74, chỉ khi dải hiện -->
          <div class="td-media-picker__upload-failed td-alert td-alert--danger" hidden>  <!-- 0.95.0: ≥ 2 thẻ thả lỗi -->
            span.td-alert__icon.td-media-picker__upload-failed-icon · span.td-media-picker__upload-failed-text ·
            span.td-media-picker__upload-failed-actions > .td-media-picker__upload-retry-all · .td-media-picker__upload-remove-all
          </div>
          <td-media-grid class="td-media-picker__grid" select-mode="tick">.td-media-picker__card[data-reused] …</td-media-grid>
          <!-- 0.110.0, chỉ loadMore (gốc picker có [data-load-more="auto|button"]): -->
          <div class="td-media-picker__more" hidden>
            div.td-media-picker__sentinel[aria-hidden] · p.td-media-picker__more-error[hidden] · td-button.td-media-picker__more-btn
          </div>
          <!-- 0.95.0: [data-reused] → span.td-badge.td-media-picker__reused "Đã có trong thư viện" trong __info -->
          .td-media-picker__skeleton | td-empty-state.td-media-picker__empty | .td-media-picker__error[role=alert] + .td-media-picker__retry
        </section>
        <aside class="td-media-picker__detail" data-state="empty|ready" aria-label="Chi tiết">
          .td-media-picker__back · .td-media-picker__preview · .td-media-picker__label + .td-media-picker__detail-name ·
          [div.td-media-picker__ratio-note[data-state=mismatch|unknown] > p.td-media-picker__ratio-text +
           td-button.td-media-picker__crop-to-ratio]   <!-- 0.161.0: chỉ với selection.aspectRatio, ảnh lệch / thiếu kích thước -->
          .td-media-picker__form · .td-media-picker__facts · .td-media-picker__detail-actions
          (.td-media-picker__download · td-copy.td-media-picker__copy · .td-media-picker__edit-image (0.161) · .td-media-picker__delete ·
           .td-media-picker__save) ·
          td-alert.td-media-picker__blocked > ul.td-media-picker__usages
        </aside>
      </div>
    </div>
    <div class="td-modal__footer td-media-picker__footer">
      <div class="td-media-picker__selbar">chip "{n} đã chọn ×" (nút bỏ chọn tất cả, chỉ ở chế độ nhiều)</div>
      <div class="td-media-picker__actions">.td-media-picker__cancel · .td-media-picker__confirm</div>
    </div>
  </div>
</div>

<!-- sheet bộ lọc (0.36.0), lồng trên picker -->
<div class="td-modal td-modal--sm td-media-picker-filters">
  … .td-media-picker-filters__body > .td-media-picker-filters__facet (control facet, rộng hết)
  · .td-media-picker-filters__footer > .td-media-picker-filters__clear · .td-media-picker-filters__apply
</div>

<!-- dialog tải lên, lồng trên picker -->
<div class="td-modal td-modal--md td-media-picker-upload">
  … .td-media-picker-upload__fields · td-tabs.td-media-picker-upload__tabs
  · .td-media-picker-upload__panels (một ô grid chung cho hai panel → dialog giữ nguyên chiều cao khi đổi tab, như dcms2)
    > .td-media-picker-upload__panel (td-dropzone.td-media-picker-upload__dropzone
      | .td-media-picker-upload__url-row > .td-media-picker-upload__url, rồi .td-media-picker-upload__url-actions
        > __submit · __abort (nút nằm DƯỚI ô URL, như dcms2), rồi __progress)
  · __footer
</div>

<!-- 0.161.0: trình sửa ảnh ("Sửa ảnh" / "Cắt thành {ratio}"), lồng trên picker; vỏ của hộp cắt -->
<div class="td-modal td-modal--lg td-crop-dialog td-crop-dialog--nested td-image-edit" data-tool="crop|orient|adjust" [data-compare]>
  … .td-crop-dialog__body.td-image-edit__body
    > .td-image-edit__bar > .td-image-edit__tools[role=group] > button.td-image-edit__tool[data-tool][aria-pressed] ×3
                          · button.td-btn.td-image-edit__compare[aria-pressed] ("Ảnh gốc": tắt xem trước điều chỉnh)
    · td-cropper.td-crop-dialog__cropper.td-image-edit__cropper   (sân khấu của cả ba công cụ; chỉ "Cắt" sửa khung)
    · .td-image-edit__panel[data-panel=orient] > .td-image-edit__rotate-left · __rotate-right · __flip-h · __flip-v[aria-pressed]
    · .td-image-edit__panel[data-panel=adjust] > .td-image-edit__adjust[data-key] (label · td-slider.td-image-edit__slider ·
      .td-image-edit__reset) ×3 · .td-image-edit__reset-all
  · .td-crop-dialog__footer > .td-crop-dialog__message · .td-crop-dialog__cancel · .td-crop-dialog__confirm.td-image-edit__save
</div>
```

Vỏ dùng lại class / CSS của [modal](../components/modal.md) (`.td-modal--viewport`, chuyển động, reduced motion). Lưới dùng
`--td-media-grid-*` của [media grid](../components/media-grid.md) cộng các token `--td-media-picker-*` ở trên. Trạng thái qua `data-*` /
`aria-*` — đè CSS theo [Styling](../customization/styling.md).
