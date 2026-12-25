[Tài liệu nội bộ](../README.md) › Anti-pattern giao diện (AI slop)

# Anti-pattern giao diện kiểu "AI slop" — luật nội bộ

> Dấu hiệu khiến một giao diện trông như "AI sinh ra" (gọi chung là **AI slop**) và cách xử lý từng cái. Dùng làm
> checklist khi thiết kế UI mới, viết nhãn mặc định, viết story / demo trong docs. Đi cùng
> [minimal surfaces](liquid-glass.md) (ADR 0011) và [chuẩn cảm ứng](touch.md) (ADR 0019).
>
> Nguồn: hai clip "How to unslop your UI" của @gkurttech trên X
> ([phần 1](https://x.com/gkurttech/status/2136014514784989589), [phần 2](https://x.com/gkurttech/status/2136422260567314558)).
> Clip không có lời thoại: tên anti-pattern lấy theo tiêu đề trên màn hình, cách xử lý đọc từ ảnh trước / sau, phần
> giải thích và luật áp cho kit là của mình. Owner 26/12/2026: **modal lồng được chấp nhận** trong kit (xem AP-03).

## Phạm vi

Kit chỉ chịu trách nhiệm phần **mặc định nó ship**: CSS, nhãn / chuỗi mặc định, icon và chỉ báo dựng sẵn, nội dung
story và ví dụ trong docs. Nội dung site tự đưa vào (dữ liệu, nhãn ghi đè) là việc của site; trang hướng dẫn cho site
chỉ nên link về đây.

## Bảng tóm tắt

| # | Anti-pattern (tên chuẩn) | Tiêu đề trong clip | Nhóm |
|---|---|---|---|
| AP-01 | Accent stripe (viền màu một cạnh) | No colored left borders | Bề mặt |
| AP-02 | Decorative gradient & glow | No glows or gradients | Bề mặt |
| AP-03 | Nested modals (modal stacking) | Never nest modals | Luồng — *kit chấp nhận* |
| AP-04 | Marketing copy trong UI (microcopy không rõ nghĩa) | Write plain copy | Nội dung |
| AP-05 | Verbose UI text (chữ thừa) | Delete extra text | Nội dung |
| AP-06 | Không tự soát rồi cắt bớt (thiếu subtraction pass) | Critique it, then delete more | Quy trình |
| AP-07 | Badge overuse / alert fatigue | Badges are for exceptions | Trạng thái |
| AP-08 | Layout shift (CLS) | No layout shift | Hiệu năng cảm nhận |
| AP-09 | Small hit target (thiếu full-row click target) | Make the full row clickable | Tương tác |
| AP-10 | Không theo quy ước của app thật (ignoring platform conventions) | Study real apps | Quy trình |
| AP-11 | Skeleton không khớp bố cục / nhiều kiểu loading | Use one skeleton | Trạng thái tải |
| AP-12 | Emoji as iconography | Emoji are not icons | Biểu tượng |
| AP-13 | Fake liveness indicator (chấm "live" giả) | No fake live dots | Trạng thái |
| AP-14 | Eyebrow / kicker label thừa | No eyebrow labels | Nội dung |
| AP-15 | Scrollbar styling sai (mảnh, ẩn, cắt dòng cuối) | Fix your scrollbar | Tương tác |
| AP-16 | Generic CTA label (nút không nói hành động) | Buttons name the action | Nội dung |
| AP-17 | Type scale sprawl (quá nhiều cỡ chữ) | Use fewer font sizes | Typography |
| AP-18 | Typographic anomalies (ký tự lạ) | Avoid unusual characters | Typography |
| AP-19 | Fabricated data (số liệu bịa) | Don't invent numbers | Nội dung |
| AP-20 | Component drift (không tái dùng component) | Reuse components | Hệ thống |

## Chi tiết

### AP-01 Accent stripe

- **Dấu hiệu**: dòng, card, alert, callout có viền màu dày ở một cạnh (thường cạnh trái), mỗi dòng một màu.
- **Vì sao là slop**: màu đó trang trí, không mang nghĩa; nhiều màu cạnh nhau làm mắt không biết chỗ nào quan trọng.
- **Xử lý**: bỏ viền một cạnh. Cần báo trạng thái → icon + chữ, hoặc nền tint nhẹ cả khối, hoặc viền đều 1px.
- **Kit**: không dùng `border-inline-start` màu theo variant / trạng thái. Đường cấu trúc (trục timeline, đường cây
  của bảng) không tính.

### AP-02 Decorative gradient & glow

- **Dấu hiệu**: card / nút nền gradient tím → hồng, nút phát sáng, bóng màu, nền radial loang.
- **Vì sao**: dấu hiệu nhận diện rõ nhất của UI do AI sinh; làm giảm tương phản và trông rẻ.
- **Xử lý**: bề mặt phẳng, một màu nhấn, bóng trung tính. Gradient chỉ khi có chức năng (mask mờ mép cuộn, scrim chú
  thích ảnh, ô chọn màu, shimmer skeleton).
- **Kit**: đã là luật của [minimal surfaces](liquid-glass.md) (ADR 0011): không sheen, rim, glow, status wash.

### AP-03 Nested modals — kit chấp nhận có điều kiện

- **Dấu hiệu trong clip**: "Sự kiện mới" → mở "Thêm khách" → mở "Tạo nhóm" → hỏi "Bỏ nhóm này?": bốn lớp hộp thoại.
- **Xử lý clip đề xuất**: gộp về một modal; chọn khách bằng ô token / combobox có gợi ý ngay trong form.
- **Kit (owner 26/12/2026)**: giữ modal lồng khi bước con là một **công cụ toàn khung** mà vùng chứa hiện tại quá
  hẹp (Sửa ảnh / Cắt ảnh trên media picker, ADR 0060) hoặc là **xác nhận** chặn (bỏ thay đổi). Điều kiện: tối đa
  **hai** lớp, lớp trên đóng thì quay đúng chỗ cũ (focus trả về), Escape chỉ đóng lớp trên cùng. Chọn nhiều mục, chọn
  người, lọc… thì dùng control trong dòng (chip-input, dropdown, multiselect) thay vì mở modal mới.

### AP-04 Marketing copy trong UI

- **Dấu hiệu**: tiêu đề kiểu quảng cáo ("Tệp của bạn, cuối cùng cũng tự do", "Ngủ ngon đêm nay"), nút "Bắt đầu thôi!".
- **Xử lý**: nhãn đúng tên thứ đó ("Tệp", "Dung lượng", "Bản sao lưu"); nút nói việc sẽ xảy ra ("Tải tệp lên").
  Không chấm than, không giọng thân mật thừa ("nhé", "chờ một chút nhé").

### AP-05 Verbose UI text

- **Dấu hiệu**: tiêu đề + mô tả nói cùng một ý ("Không có dữ liệu" / "Chưa có dữ liệu để hiển thị."), hint lặp lại điều
  nút bên cạnh đã nói, đoạn giới thiệu trên form.
- **Xử lý**: mỗi ý nói một lần. Hint chỉ khi thêm thông tin thật (giới hạn, định dạng, lý do không làm được).

### AP-06 Thiếu subtraction pass

- **Dấu hiệu**: màn hình có lời chào, thẻ thống kê, dòng meta ("Đặt 3 ngày trước trên website"), pill lọc… mà người
  dùng không cần cho việc đang làm.
- **Xử lý**: sau khi dựng xong, soát từng phần tử: bỏ đi có mất gì không? Không → xoá. Clip giữ lại chỉ tên, phòng,
  ngày.

### AP-07 Badge overuse

- **Dấu hiệu**: mọi dòng đều có badge ("Đúng hạn", "Đã giao", "Trễ").
- **Xử lý**: trạng thái bình thường không cần badge; chỉ ngoại lệ (Trễ, Lỗi, Hết hàng) mới có, để nó nổi lên.
- **Kit**: không tự hiện badge cho trạng thái thường; bộ đếm 0 ẩn trừ khi site chủ ý truyền.

### AP-08 Layout shift (CLS)

- **Dấu hiệu**: ảnh / dữ liệu tải xong đẩy nội dung xuống; khung rỗng đổi kích thước.
- **Xử lý**: giữ chỗ trước (`aspect-ratio`, `width` / `height` trên `<img>`, khung cùng kích thước khi hydrate).
- **Kit**: hợp đồng SSR (`data-td-ssr`) + SVG sizer + "nhận tại chỗ" là cách kit thực hiện luật này.

### AP-09 Small hit target

- **Dấu hiệu**: danh sách chỉ bấm được vào tên hoặc một nút nhỏ, dù cả dòng trông như bấm được.
- **Xử lý**: cả dòng là vùng bấm (một link chính kéo giãn `::after { inset: 0 }`), hover / focus tô cả dòng, chevron
  cuối dòng báo có thể mở. Vẫn giữ **một** phần tử tương tác chính cho bàn phím / trình đọc màn hình.

### AP-10 Không theo quy ước của app thật

- **Dấu hiệu**: bố cục checkout / form tự chế, thứ tự và căn lề khác mọi app quen thuộc.
- **Xử lý**: tham chiếu app thật cùng loại trước khi thiết kế (Mobbin, app đã dùng); theo thứ tự và vị trí người dùng
  đã quen (tổng tiền cuối, nút chính góc phải dưới…).

### AP-11 Skeleton không khớp / nhiều kiểu loading

- **Dấu hiệu**: placeholder là mấy khối xám to không giống nội dung thật; mỗi màn một kiểu shimmer / spinner.
- **Xử lý**: skeleton có hình gần với nội dung sẽ hiện (avatar tròn + hai dòng chữ…); **một** hệ skeleton dùng chung
  (một keyframe, một bộ token).
- **Kit**: skeleton chuẩn là `.td-skeleton` + token `--td-skeleton-*`; component không định nghĩa shimmer riêng.

### AP-12 Emoji as iconography

- **Dấu hiệu**: 📦 🚀 ✨ thay icon trong menu, danh sách, tiêu đề.
- **Xử lý**: dùng bộ icon nét thống nhất (`td-icon` / `td_icon`). Emoji chỉ khi là nội dung người dùng viết.

### AP-13 Fake liveness indicator

- **Dấu hiệu**: chấm xanh nhấp nháy cạnh "Live" và cạnh mọi dòng, kể cả cuộc họp chưa diễn ra.
- **Xử lý**: chỉ báo "đang diễn ra" chỉ khi dữ liệu thật sự live; không animation vô hạn để trang trí.
- **Kit**: animation `infinite` chỉ cho trạng thái đang tải / đang xử lý (spinner, skeleton, progress không xác định),
  có `prefers-reduced-motion`.

### AP-14 Eyebrow / kicker label

- **Dấu hiệu**: chữ nhỏ in hoa phía trên tiêu đề ("TÍNH NĂNG MỚI") lặp lại điều tiêu đề đã nói.
- **Xử lý**: bỏ; tiêu đề tự đứng được. Chỉ giữ khi là breadcrumb / ngữ cảnh điều hướng thật.

### AP-15 Scrollbar styling sai

- **Dấu hiệu**: thanh cuộn mảnh khó kéo, thanh cuộn ẩn mà không có dấu hiệu cuộn được, dòng cuối bị cắt.
- **Xử lý**: để thanh cuộn hệ thống ở vùng cuộn chính; vùng cuộn ngang ẩn thanh cuộn phải có dấu hiệu khác (mờ mép,
  nút cuộn, phần tử lộ một nửa); chừa đệm cuối để dòng cuối không bị che.

### AP-16 Generic CTA label

- **Dấu hiệu**: "Gửi", "OK", "Xác nhận", "Submit" ở mọi form.
- **Xử lý**: động từ + đối tượng: "Gửi lời mời", "Tạo kỳ học", "Lưu trữ lớp". Hộp thông báo một nút: "Đóng".
- **Kit**: nhãn mặc định nói hành động khi kit biết hành động (Chèn, Tải lên, Bỏ thay đổi); khi không biết
  (`TdModal.confirm`) thì docs yêu cầu site truyền `confirmText` là động từ.

### AP-17 Type scale sprawl

- **Dấu hiệu**: một màn có 6–7 cỡ chữ lệch nhau (66, 47, 41, 34, 26, 22…).
- **Xử lý**: 3–4 cỡ cho một màn, lấy từ thang token; phân cấp bằng độ đậm / màu trước khi đổi cỡ.
- **Kit**: chỉ dùng `--td-text-*`; giá trị `font-size` thô trong CSS component là lỗi (trừ `max(1rem, 1em)` chống iOS
  zoom và đơn vị `em` theo cha có lý do).

### AP-18 Typographic anomalies

- **Dấu hiệu**: gạch dài "—", "→", "•", ngoặc cong, dấu "…" một ký tự xuất hiện dày trong chữ giao diện — dấu vết văn
  máy.
- **Xử lý**: chữ giao diện dùng dấu câu thường (dấu phẩy, dấu chấm, dấu hai chấm, "..."); ký hiệu thì dùng icon.

### AP-19 Fabricated data

- **Dấu hiệu**: "Còn 6 sản phẩm", "98% hài lòng", "4.8★" bịa ra cho có.
- **Xử lý**: chỉ hiện con số có nguồn dữ liệu thật; demo / story dùng dữ liệu trông thật nhưng không giả làm số liệu
  kinh doanh, không dựng thẻ thống kê trang trí.

### AP-20 Component drift

- **Dấu hiệu**: cùng một loại control (toggle, nút, ô nhập) mỗi chỗ một kiểu, font lệch.
- **Xử lý**: một component cho một việc, dùng lại ở mọi nơi; biến thể qua token / prop, không chép CSS.
- **Kit**: lý do kit tồn tại ([product-scope](../product-scope.md)); site không override CSS kit, kit mở hook opt-in.

## Checklist nhanh (trước khi merge UI mới)

- [ ] Không viền màu một cạnh, không gradient / glow trang trí (AP-01, AP-02)
- [ ] Modal lồng tối đa hai lớp và có lý do (AP-03)
- [ ] Nhãn là tên thật / động từ + đối tượng; không chấm than, không lặp ý (AP-04, AP-05, AP-16)
- [ ] Đã soát và xoá phần tử thừa (AP-06, AP-14)
- [ ] Badge chỉ cho ngoại lệ; không chấm live giả (AP-07, AP-13)
- [ ] Giữ chỗ khi tải; một hệ skeleton (AP-08, AP-11)
- [ ] Dòng bấm được thì cả dòng là vùng bấm (AP-09)
- [ ] Icon từ bộ icon, không emoji (AP-12)
- [ ] Thanh cuộn hệ thống hoặc có dấu hiệu cuộn (AP-15)
- [ ] Cỡ chữ từ token, ít cỡ; dấu câu thường (AP-17, AP-18)
- [ ] Story / demo không bịa số liệu (AP-19)
- [ ] Dùng lại component sẵn có (AP-20)
