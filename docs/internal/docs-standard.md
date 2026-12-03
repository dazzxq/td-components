[Tài liệu nội bộ](README.md) › Chuẩn tài liệu

# Chuẩn tài liệu (dùng lại được cho mọi project)

Tài liệu này mô tả **cách tổ chức docs** để người và AI agent tìm mỗi sự thật ở **đúng một chỗ**. Nó độc lập với
project: chép sang repo mới, đọc một lượt là dựng được docs đúng chuẩn. Chỉ mục cuối
([Áp dụng ở td-components](#td-components)) nói riêng về repo này.

Bốn trụ cột:

1. **Diátaxis** cho docs người dùng: mỗi trang có đúng một vai trò (học / làm / tra / hiểu) — <https://diataxis.fr>.
2. **ADR** cho lý do: mọi "vì sao" của quyết định đáng kể nằm trong một Architecture Decision Record bất biến.
3. **Test chạy được + CI** làm bằng chứng: hành vi đã kiểm nằm trong test, không nằm trong văn xuôi.
4. **Một lớp đảm bảo chất lượng gọn** (lấy ý từ ISO/IEC/IEEE 29119-3 và 29148) thay cho bộ SRS / SDD / test plan /
   test case / test report kiểu cũ ([mục QA](#qa-layer)).

<a id="tree"></a>
## 1. Cây thư mục chuẩn

```text
AGENTS.md                  cửa vào cho agent (≤150 dòng): routing, luật cứng, lệnh kiểm, định nghĩa xong
CLAUDE.md                  "@AGENTS.md" + ghi chú riêng Claude (nếu có)
README.md                  giới thiệu ngắn + link docs/README.md
CHANGELOG.md               sổ lịch sử: mỗi bản phát hành thay đổi gì
docs/
  README.md                hub: chỉ đường, không chép nội dung
  getting-started/         tutorial: học từ số 0 tới trang chạy được
  guides/                  how-to: công thức giải một việc cụ thể
  customization/           how-to: tuỳ biến (theme, style, hook, mở rộng)
  components/ | reference/ reference: API tra cứu, mỗi đơn vị một trang (+ README.md = catalog)
  concepts/                explanation: mô hình, lý lẽ, cách hệ thống vận hành
  upgrading/               how-to theo phiên bản: nâng cấp, thay đổi phá vỡ
  internal/                cho người phát triển (không phải người dùng)
    README.md              hub nội bộ
    docs-standard.md       chuẩn này
    product-scope.md       đối tượng, phạm vi, non-goals
    quality-requirements.md  yêu cầu chất lượng QR-xx → luật sở hữu → cổng test
    test-strategy.md       các tầng test, mỗi cổng chứng minh gì
    release-process.md     quy trình phát hành
    architecture.md        cấu trúc hiện thực
    conventions.md         quy ước code / đặt tên / test
    roadmap.md             Now / Next / Later
    decisions/             ADR đánh số (NNNN-ten-ngan.md) + README.md = mục lục
    design/                bộ luật thiết kế bắt buộc (nếu có)
    work/active/           plan ĐANG làm (chỉ active; xong thì xoá)
```

Vai trò Diátaxis (<https://diataxis.fr>):

| Vai trò | Người đọc cần | Thư mục | Không được chứa |
|---|---|---|---|
| Tutorial | học, có người dẫn từng bước | `getting-started/` | danh sách tham số đầy đủ, lý lẽ dài |
| How-to | làm xong một việc cụ thể | `guides/`, `customization/`, `upgrading/` | bảng API đầy đủ (link sang reference) |
| Reference | tra cứu chính xác, đầy đủ | `components/` hoặc `reference/` | công thức dài, câu chuyện "vì sao" |
| Explanation | hiểu mô hình, đánh đổi | `concepts/` | bước làm, bảng tham số |

Một trang lẫn hai vai trò → tách (giữ trang cũ làm trang chuẩn của vai trò chính, phần kia sang thư mục đúng, để link lại).

<a id="ownership"></a>
## 2. Loại thông tin → chỗ duy nhất

Mỗi loại thông tin có **một chủ**. Chỗ khác chỉ một câu tóm tắt + link.

| Loại thông tin | Chỗ duy nhất |
|---|---|
| Cách làm một việc (task how-to) | `docs/getting-started/`, `docs/guides/`, `docs/customization/` |
| API của một component / module (attribute, property, method, event, hook, token, DOM) | `docs/components/<x>.md` (hoặc `docs/reference/<x>.md`) |
| Bảo đảm xuyên suốt (CSP, a11y, hiệu năng, tương thích…) | `docs/internal/quality-requirements.md` (dòng QR-xx) |
| Đối tượng, phạm vi, non-goals của sản phẩm | `docs/internal/product-scope.md` |
| Cấu trúc hiện thực (module, base class, luồng dữ liệu) | `docs/internal/architecture.md` |
| Vì sao chọn cách này (quyết định đáng kể) | ADR trong `docs/internal/decisions/` |
| Việc sắp làm | `docs/internal/work/active/<plan>.md` + `roadmap.md` (Now / Next / Later) |
| Đã phát hành gì, bản nào | `CHANGELOG.md` |
| Hành vi đã kiểm chứng | test chạy được (file test + cổng CI) |
| Các tầng test và cổng | `docs/internal/test-strategy.md` (lệnh cụ thể ở `package.json` hoặc tương đương) |
| Quy trình phát hành | `docs/internal/release-process.md` |
| Lệnh cho agent, luật cứng, định nghĩa xong | `AGENTS.md` |

Không có hàng cho "lịch sử milestone", "plan đã xong", "nghiên cứu cũ": git là kho lưu trữ (xem [vòng đời plan](#plans)).

<a id="page-rules"></a>
## 3. Luật trang

- **Độ dài**: ≤ 600 dòng (cổng máy kiểm). Dài hơn → tách theo vai trò Diátaxis, hoặc ghi **ngoại lệ có lý do** vào bảng
  ngoại lệ của project (đường dẫn trang + lý do + hướng xử lý, không ghi số dòng; ở repo này: [mục ngoại lệ](#td-exceptions)).
  Cổng fail khi trang vượt ngưỡng mà không có trong bảng, hoặc trang trong bảng đã ≤ ngưỡng.
- **Link, không chép**: một sự thật viết đầy đủ đúng một lần. Hub và catalog là mục lục (một dòng + link).
  Thấy cùng một bảng / danh sách ở hai trang → giữ ở chủ, chỗ kia thay bằng link.
- **Breadcrumb** dòng đầu (`[Tài liệu](../README.md) › …`) để người và agent biết mình ở đâu.
- **Tên file** ASCII, chữ thường, gạch ngang. Ngôn ngữ văn xuôi theo project; tên file / anchor luôn ASCII.
- **Ví dụ** phải chạy được (copy là chạy); ví dụ sai là bug docs.
- **Ngày / phiên bản** chỉ ghi khi đó là sự thật cần thiết ("có từ 1.4.0"); không ghi "phiên bản hiện tại" ở hub
  (sẽ lệch) — link `CHANGELOG.md`.

<a id="reference-skeleton"></a>
### 3.1 Khung mục chuẩn của trang reference

Theo thứ tự; mục không áp dụng thì bỏ (không để trống):

1. Tổng quan (một đoạn: là gì, khi nào dùng, import)
2. Ví dụ tối thiểu
3. Attribute
4. Property
5. Method
6. Event
7. Hook / callback
8. CSS: token, class ổn định
9. Hợp đồng DOM (cấu trúc, SSR nếu có)
10. Trợ năng (bàn phím, ARIA)
11. Bảo mật (dữ liệu nào là text, dữ liệu nào là HTML tin cậy)
12. Hướng dẫn liên quan (link how-to / concepts / ADR)

Công thức dài ("làm X với Y") thuộc `guides/`; giải thích mô hình thuộc `concepts/`.

<a id="anchors"></a>
### 3.2 Anchor

- Mục chính có **anchor ASCII tường minh** đặt ngay trên heading: `<a id="x-events"></a>`. Anchor sinh từ heading
  (nhất là heading có dấu / ký tự đặc biệt) đổi theo chữ, anchor tường minh thì không.
- **Không bao giờ đổi tên anchor đã công bố** (đã có link trỏ tới, nhất là link từ project khác).
- Dời / đổi tên mục → để lại **anchor tương thích** ở trang gốc (`<a id="anchor-cu"></a>` + một dòng link sang chỗ
  mới). Danh sách anchor phải giữ được lưu thành file máy đọc (vd. `scripts/docs-anchors.json`) và cổng kiểm nó.

<a id="agents-md"></a>
## 4. AGENTS.md và CLAUDE.md

`AGENTS.md` ở gốc repo là cửa vào chung cho mọi agent. **≤ 150 dòng.** Được chứa:

- Project là gì (2–4 câu), ràng buộc không thương lượng.
- **Routing**: muốn biết X → đọc file Y (link [bảng chỗ duy nhất](#ownership) + hub docs).
- Lệnh kiểm chính (tên script thật) và khi nào chạy cái nào.
- Luật workflow (roadmap, CHANGELOG, ADR, plan), **định nghĩa xong**.

Không được chứa: API, kiến trúc, danh sách component, lịch sử. Những thứ đó có chủ ở chỗ khác — chỉ link.

`CLAUDE.md` = dòng `@AGENTS.md` (import, không symlink) + tối đa vài ghi chú chỉ dành cho Claude. Tool khác đọc
`AGENTS.md` trực tiếp, nên mọi luật chung phải ở `AGENTS.md`.

<a id="adr"></a>
## 5. ADR

- Một quyết định một file `docs/internal/decisions/NNNN-ten-ngan.md`, số tăng dần, không dùng lại số.
- **Bất biến sau Accepted**: chỉ được sửa lỗi chính tả / link gãy. Đổi quyết định → **ADR mới** ghi
  `Amends: NNNN` (sửa một phần) hoặc `Supersedes: NNNN`; ADR cũ chỉ thêm một dòng trạng thái
  `Superseded by MMMM` / `Amended by MMMM`.
- `decisions/README.md` là mục lục: một dòng / ADR (số, tóm tắt một câu, trạng thái). Không chép nội dung ADR vào đó.
- Viết ADR khi: chọn giữa nhiều hướng có đánh đổi dài hạn, đổi hợp đồng công khai, thêm ngoại lệ cho một luật chung.

Mẫu:

```markdown
# ADR NNNN — <quyết định, một dòng>

Trạng thái: Proposed | Accepted YYYY-MM-DD | Superseded by MMMM
Amends / Supersedes: <NNNN nếu có>
Liên quan: <link trang reference, ADR khác>

## Bối cảnh
Vấn đề, ràng buộc, ai cần gì.

## Quyết định
Đánh số từng điểm, đủ chính xác để test được.

## Hướng đã loại
Mỗi hướng một dòng + lý do.

## Hệ quả
Được gì, mất gì, cổng test nào giữ quyết định này.
```

<a id="plans"></a>
## 6. Vòng đời plan

Plan là **tài liệu làm việc tạm**, không phải tài liệu tra cứu.

- Chỉ sống ở `docs/internal/work/active/`. Thư mục này chỉ có plan **đang làm**.
- **Hợp đồng metadata (máy đọc)** — dòng không trống đầu tiên của file là tiêu đề H1; dòng không trống kế tiếp đúng
  `Status: active`, dòng ngay sau nó khớp `Owner-decision: <YYYY-MM-DD> <tóm tắt>` (có tóm tắt); `Status:` và
  `Owner-decision:` không được lặp ở chỗ khác trong file:

  ```markdown
  # Plan: <tên>

  Status: active
  Owner-decision: <YYYY-MM-DD> <tóm tắt quyết định của owner>
  ```

  Một dòng trống giữa H1 và `Status:` được phép; không dòng nào chen giữa `Status:` và `Owner-decision:`. Giá trị
  `Status` duy nhất hợp lệ là `active`. Cổng tự động từ chối file thiếu / sai định dạng / Status khác.
- **Xong** (phát hành, huỷ, hoặc bị thay):
  1. **Rút sự thật**: API → trang reference; lý do / đánh đổi đáng kể → ADR (mới hoặc Amends); hành vi → test;
     thay đổi đã phát hành → `CHANGELOG.md`; ràng buộc chất lượng → `quality-requirements.md`.
  2. **Xoá file** khỏi cây (`git rm`). Git history là kho lưu trữ; **không có thư mục archive** trong cây.
- Link tới plan chỉ được tồn tại khi plan còn active; ADR / trang docs không link plan (link commit nếu cần dấu vết).
- Research / spike: cùng luật — rút kết luận vào ADR hoặc trang đúng chỗ rồi xoá; chỉ giữ khi ADR còn link tới nó
  như bằng chứng.

<a id="roadmap-changelog"></a>
## 7. Roadmap và CHANGELOG

- `roadmap.md` chỉ có **Now / Next / Later** (việc chưa phát hành). Mục xong rời roadmap.
- `CHANGELOG.md` là **sổ lịch sử** duy nhất: mỗi bản một mục `## x.y.z` (Added / Changed / Fixed / Breaking),
  thêm `## Unreleased` trong lúc làm. Theo <https://keepachangelog.com> + SemVer.
- Không viết lịch sử ở chỗ khác (hub, trang component, AGENTS.md). Trang reference chỉ ghi "có từ x.y.z" khi người
  dùng cần biết để chọn phiên bản.

<a id="qa-layer"></a>
## 8. Lớp đảm bảo chất lượng (QA)

Bộ tài liệu SQA cổ điển (SRS, SDD, test plan, test case, test report, RTM) viết tay sẽ lệch code nhanh. Chuẩn này giữ
**vai trò** của từng loại nhưng đặt vào chỗ rẻ để giữ đúng — phần lớn là test chạy được.

Nguồn tham chiếu:

- ISO/IEC/IEEE 29119-3:2021 — tài liệu test (thay IEEE 829, đã superseded):
  <https://www.iso.org/standard/79429.html>, <https://standards.ieee.org/ieee/829/1218/>.
- ISO/IEC/IEEE 29148 — kỹ thuật yêu cầu (requirements engineering): <https://www.iso.org/standard/72089.html>.

| Tài liệu cổ điển | Tương đương gọn | Ghi chú |
|---|---|---|
| SRS (đặc tả yêu cầu) | `product-scope.md` + `quality-requirements.md` + trang reference | yêu cầu chức năng = API trên trang reference; yêu cầu phi chức năng = dòng QR-xx |
| SDD (thiết kế) | `architecture.md` + bộ luật `design/` + ADR | cấu trúc hiện tại ở architecture; lý do ở ADR |
| Test plan | `test-strategy.md` | tầng test, phạm vi, engine, ranh giới test tay; không liệt kê case |
| Test case | file test | test là đặc tả chạy được |
| Test report | lần chạy CI (log + artifact) | không viết report tay; link run khi cần bằng chứng |
| RTM (truy vết yêu cầu) | bảng QR → cổng trong `quality-requirements.md` | mỗi QR trỏ tới luật sở hữu + cổng test |

<a id="quality-requirements"></a>
### 8.1 `quality-requirements.md`

8–15 dòng, mỗi dòng một bảo đảm xuyên suốt, dạng bảng:

| Cột | Nội dung |
|---|---|
| ID | `QR-01`…, không dùng lại số |
| Phát biểu | một câu kiểm được ("không có `style=` trong markup sinh ra") |
| Chủ | ADR / file luật sở hữu lý do và chi tiết |
| Cổng | lệnh / file test chứng minh (`npm run test:csp`, `test/csp/`) |

QR không có cổng là lỗ hổng: ghi rõ "kiểm tay" + bước kiểm trong `release-process.md`.

<a id="test-strategy"></a>
### 8.2 `test-strategy.md`

Các tầng test (unit / browser / end-to-end / visual …), mỗi cổng chứng minh điều gì, chạy trên engine / môi trường nào,
đâu là ranh giới test tay, bằng chứng CI nằm ở đâu. Lệnh chính xác ở `package.json` (hoặc tương đương) — trang này
link tên script, không chép chuỗi lệnh.

<a id="llms-txt"></a>
### 8.3 llms.txt

Chỉ thêm `llms.txt` (<https://llmstxt.org/>) khi project có **website docs** công khai. Repo không có site docs thì
`AGENTS.md` + hub là đủ.

<a id="gates"></a>
## 9. Cổng tự động

Docs giữ đúng nhờ cổng, không nhờ trí nhớ. Một script kiểm (chỉ dùng runtime sẵn có, không dependency mới), chạy
trong CI:

| Cổng | Kiểm gì |
|---|---|
| Link + anchor | mọi link nội bộ trỏ tới file tồn tại; mọi `#anchor` tồn tại (slug từ heading hoặc `id` tường minh) |
| Anchor tương thích | mọi anchor trong danh sách đã công bố vẫn còn ở trang gốc |
| Tag / export → trang | mỗi export công khai có trong bảng ánh xạ → trang reference (trang gộp được phép, ghi rõ); trang đích tồn tại |
| Hub coverage | mỗi trang reference được catalog / hub link |
| Metadata plan | mọi file trong `work/active/` đúng [hợp đồng](#plans) |
| Semantic drift (review) | định kỳ / trước phát hành: agent đối chiếu docs với code (attribute, event, token, lệnh…), một agent tìm + một agent phản biện |

<a id="bootstrap"></a>
## 10. Checklist dựng docs cho project mới

- [ ] Tạo cây ở [mục 1](#tree) (thư mục trống thì chưa tạo; tạo khi có trang đầu tiên).
- [ ] `AGENTS.md` (≤150 dòng) theo [mục 4](#agents-md); `CLAUDE.md` = `@AGENTS.md`.
- [ ] `docs/README.md`: bảng "bạn muốn… → đọc" + vai trò từng thư mục + link [bảng chỗ duy nhất](#ownership).
- [ ] `docs/internal/product-scope.md`: đối tượng, phạm vi, non-goals.
- [ ] `quality-requirements.md` với vài QR đầu tiên + cổng (kể cả "chưa có cổng").
- [ ] `test-strategy.md`, `release-process.md` (ngắn cũng được).
- [ ] `decisions/README.md` + ADR 0001 (chọn stack / kiến trúc nền).
- [ ] `roadmap.md` (Now / Next / Later), `CHANGELOG.md` (`## Unreleased`).
- [ ] Script kiểm docs ([mục 9](#gates)) chạy trong CI từ ngày đầu.
- [ ] Chép file này vào `docs/internal/docs-standard.md`, thay mục cuối bằng "Áp dụng ở <project>".

<a id="per-change"></a>
## 11. Checklist mỗi thay đổi

| Thay đổi | Phải sửa |
|---|---|
| Đổi API / hành vi công khai | trang reference + `CHANGELOG.md` (+ hướng dẫn nâng cấp nếu phá vỡ) |
| Quyết định lớn / có đánh đổi | ADR mới (hoặc Amends / Supersedes) |
| Thêm / đổi bảo đảm xuyên suốt | dòng QR + cổng test |
| Thêm tầng / cổng test | `test-strategy.md` + script + CI |
| Bắt đầu việc nhiều bước | plan trong `work/active/` (đúng metadata) + roadmap Now |
| Việc xong | rút sự thật ([mục 6](#plans)) → xoá plan → roadmap bỏ mục → CHANGELOG |
| Dời / đổi tên mục docs | anchor tương thích ở trang gốc + danh sách anchor |
| Thêm component / module | trang reference theo [khung](#reference-skeleton) + catalog + bảng ánh xạ export → trang |
| Đổi quy trình phát hành | `release-process.md` |
| Đổi lệnh / luật cho agent | `AGENTS.md` |

<a id="td-components"></a>
## Áp dụng ở td-components

- Ngôn ngữ docs: tiếng Việt; tên file và anchor ASCII tiếng Anh.
- Trang reference: `docs/components/<tên>.md` (đường dẫn này consumer link tới — **không đổi**); catalog:
  [docs/components/README.md](../components/README.md). Hub người dùng: [docs/README.md](../README.md).
- `docs/reference/` = Diátaxis reference cho tra cứu xuyên component (token `--td-*`, helper PHP); mục lục: [docs/reference/README.md](../reference/README.md). Mỗi thư mục user có `README.md` làm mục lục một dòng/trang.
- Hub nội bộ: [README.md](README.md). Bộ luật thiết kế bắt buộc: [design/liquid-glass.md](design/liquid-glass.md)
  (minimal surfaces), [design/touch.md](design/touch.md) (cảm ứng).
- Lớp QA: [product-scope.md](product-scope.md), [quality-requirements.md](quality-requirements.md),
  [test-strategy.md](test-strategy.md), [release-process.md](release-process.md).
- Plan đang làm: [work/active/](work/active/). Workflow agent (`lanes`, `docs-drift`): [agent-workflows.md](agent-workflows.md).
- Không làm: site docs, llms.txt, dịch sang tiếng Anh.

<a id="td-exceptions"></a>
### Ngoại lệ độ dài trang

Trang `.md` dưới `docs/` (trừ `docs/internal/work/`) vượt 600 dòng phải có một hàng ở đây: cột đầu **đúng đường dẫn trang**,
rồi lý do và hướng xử lý (không ghi số dòng — số dòng sẽ lệch). `npm run check:docs` báo lỗi khi trang > 600 dòng mà thiếu hàng,
và khi trang trong bảng đã ≤ 600 dòng (ngoại lệ lỗi thời: xoá hàng).

| Trang | Lý do | Hướng xử lý |
|---|---|---|
| docs/components/media-picker.md | reference thuần: hợp đồng adapter, bảng option / event, nhiều chế độ | chưa tách — ứng viên tách: Nhãn, Cấu trúc DOM & class → docs/reference/ |
| docs/components/lightbox.md | reference thuần một component (bảng attribute / property / event / DOM) kèm hook và hướng dẫn chuyển từ dwp | chưa tách — ứng viên tách: Chuyển từ dwp lightbox → guides/, Cấu trúc DOM & class → reference |
| docs/components/modal.md | reference thuần một component (bảng attribute / property / event / DOM) | chưa tách — ứng viên tách: Cấu trúc DOM & class, Hook & tuỳ chọn → reference |
| docs/components/menu.md | reference thuần một component (bảng attribute / property / event / DOM) | chưa tách — ứng viên tách: Cấu trúc DOM & class, Hook & tuỳ chọn → reference |
| docs/components/button.md | reference thuần một component (bảng attribute / property / event / DOM) | chưa tách — ứng viên tách: Responsive, Cấu trúc DOM & class → reference |
| docs/components/dropdown.md | reference: định dạng options, select gốc có style, bảng, DOM | chưa tách — ứng viên tách: Cấu trúc DOM & class, Select gốc có style |
| docs/components/input-field.md | reference thuần một component (bảng attribute / property / event / DOM) | chưa tách — ứng viên tách: Cấu trúc DOM & class → reference |
| docs/components/media-field.md | reference thuần một component (bảng attribute / property / event / DOM) kèm hướng dẫn chuyển từ dcms2 | chưa tách — ứng viên tách: Chuyển từ dcms2, Nhãn → guides/ và reference |
| docs/components/datetime-picker.md | reference thuần một component (bảng attribute / property / event / DOM) | chưa tách — ứng viên tách: Hook & tuỳ chọn, Cấu trúc DOM & class → reference |
| docs/components/chip-input.md | reference thuần một component (bảng attribute / property / event / DOM) | chưa tách — ứng viên tách: Hook & tuỳ chọn, Cấu trúc DOM & class → reference |
| docs/components/cropper.md | reference thuần một component (bảng attribute / property / event / DOM) (hai chế độ, hộp thoại, nhãn) | chưa tách — ứng viên tách: Nhãn, Cấu trúc DOM & class → reference |
| docs/customization/hooks.md | reference-only: bảng hook theo từng component, một trang tra cứu | chưa tách — ứng viên tách: một trang hook theo nhóm component (overlay, form, media) |
| docs/customization/theming.md | công thức how-to liên tục, mục lục nội bộ | Giữ nguyên; ứng viên tách: palette `td-theme`, theme theo vùng |
| docs/guides/wordpress-php.md | how-to dài cho hai nền tảng (WordPress, PHP thuần) cùng hợp đồng markup | chưa tách — ứng viên tách: WordPress (dwp) / PHP thuần (135) / hợp đồng markup render |
| docs/internal/security-model.md | mô hình bảo mật nội bộ, mục 6x theo từng tính năng | chưa tách — ứng viên tách: các mục 6, 6b… theo component → một trang con |
| docs/upgrading/breaking-changes.md | reference-only: một mục mỗi phiên bản có thay đổi phá vỡ, tăng theo thời gian | Giữ nguyên (nhật ký tra cứu theo phiên bản); cân nhắc tách theo khoảng phiên bản khi đủ lớn |
