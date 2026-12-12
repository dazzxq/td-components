[Tài liệu](../README.md) › [Components](README.md) › Tabs

# Thẻ (tabs) — `<td-tabs>`

Thanh chuyển thẻ dạng segmented control, đúng mẫu WAI-ARIA APG "Tabs": `role="tablist"` / `role="tab"`,
`aria-selected`, roving tabindex, mặc định **kích hoạt thủ công** (mũi tên chỉ di chuyển focus, Enter/Space mới chọn).
Tuỳ chọn quản lý luôn panel nội dung (`role="tabpanel"`, `hidden`…). Dùng để chuyển giữa các vùng nội dung ngang hàng
trên cùng một trang; từ **0.83.0** cũng dùng được làm **thanh điều hướng phụ giữa các trang / mục** khi mỗi thẻ có
`href` (`<nav>` + link thật — xem [Điều hướng giữa trang](#điều-hướng-giữa-trang-0830)); không dùng cho lựa
chọn giá trị trong form (dùng [dropdown](dropdown.md) hoặc radio; thanh viên thuốc chọn **một giá trị** như Tự động / Sáng /
Tối → [choice group `variant="segmented"`](choice-group.md#7-thanh-chọn-segmented-0520), 0.52.0).

| | |
|---|---|
| Import | `import '@dazzxq/td-components/tabs'` (class: `import { TdTabs } from '@dazzxq/td-components'`) |
| Loại | Custom element |
| Form-associated | không |
| Từ phiên bản | 0.1.0 (token-native từ 0.8.0: cần `td.css`) |

## Ví dụ nhanh

```html
<td-tabs id="account-tabs" aria-label="Cài đặt tài khoản"></td-tabs>

<section id="panel-profile">Hồ sơ…</section>
<section id="panel-billing">Thanh toán…</section>

<script type="module">
  import '@dazzxq/td-components/tabs';

  const tabs = document.getElementById('account-tabs');
  tabs.tabs = [
    { id: 'profile', label: 'Hồ sơ', panel: 'panel-profile' },
    { id: 'billing', label: 'Thanh toán', icon: 'link', panel: 'panel-billing' },
  ];
  tabs.addEventListener('tab-change', (e) => console.log('Đang ở thẻ', e.detail.tabId));
</script>
```

Với `panel`, td-tabs tự ẩn/hiện `#panel-profile` / `#panel-billing` và gắn ARIA; bạn không cần viết JS chuyển nội dung.

## Cách dùng

### 1. Tự quản lý nội dung (không dùng `panel`)

```js
const tabs = document.querySelector('td-tabs');
tabs.tabs = [
  { id: 'all', label: 'Tất cả' },
  { id: 'draft', label: 'Nháp' },
  { id: 'published', label: 'Đã đăng' },
];
tabs.onChange = (tabId) => loadPosts({ status: tabId });
```

Không có `panel` thì td-tabs chỉ là thanh chọn; bạn tự đổi nội dung trong `onChange` hoặc listener `tab-change`.

### 2. Chọn thẻ ban đầu

```html
<td-tabs active-tab="billing"></td-tabs>
```

Thẻ đang chọn được xác định theo thứ tự: thẻ hiện tại (nếu còn tồn tại) → attribute `active-tab` (nếu khớp một `id`)
→ thẻ đầu tiên **chưa khoá** (xem thẻ dự phòng ở mục thẻ khoá).

### 3. Đổi thẻ bằng code

```js
tabs.setActiveTab('billing');           // phát tab-change + gọi onChange (nếu thẻ thực sự đổi)
tabs.setAttribute('active-tab', 'profile'); // đổi IM LẶNG: không event, không onChange
tabs.getActiveTab();                    // 'profile'
```

Dùng `setActiveTab` khi muốn đoạn code nghe `tab-change` chạy theo (ví dụ đồng bộ URL); dùng attribute `active-tab`
khi chỉ muốn đồng bộ giao diện (ví dụ khôi phục từ `location.hash`) mà không kích hoạt lại logic.

### 4. Kích hoạt tự động khi di chuyển bằng mũi tên

```html
<td-tabs activation="auto"></td-tabs>
```

`activation="auto"`: mũi tên / Home / End vừa di focus vừa chọn luôn (mỗi lần di chuyển phát một `tab-change`). Chỉ nên
dùng khi đổi thẻ rẻ (nội dung đã có sẵn); nếu mỗi lần đổi thẻ phải tải dữ liệu, giữ mặc định `manual`.

### 5. Kích thước nhỏ

```html
<td-tabs size="sm"></td-tabs>
```

### 6. Thẻ rộng theo chữ: `layout="fit"` (0.92.0)

Mặc định (`equal`) các thẻ chia đều cả hàng: 2 thẻ trong khung 1093px thì mỗi thẻ ~541px. Với `layout="fit"` mỗi thẻ
chỉ rộng bằng chữ + đệm, rãnh xám **ôm sát** các thẻ và nằm ở đầu dòng (kiểu segmented control iOS); phần còn lại của
hàng không có nền.

```html
<td-tabs layout="fit" aria-label="Phiếu"></td-tabs>
```

- Giá trị khác `equal` / `fit` (hoặc không có) = `equal`. Đổi attribute lúc chạy có hiệu lực tại chỗ: không render lại,
  nút thẻ giữ nguyên element, focus không mất.
- Dùng được cho cả chế độ tablist lẫn [chế độ link](#điều-hướng-giữa-trang-0830).
- Không đủ chỗ → cùng hàng thẻ cuộn ngang như `equal` (xem [Responsive](#responsive-v0340)).
- Muốn chữ thoáng hơn: đặt [`--td-tabs-tab-px`](#tuỳ-biến-giao-diện), có thể chỉ cho fit:
  `td-tabs[layout="fit"] { --td-tabs-tab-px: 16px; }`.
- Căn giữa / căn phải rãnh là CSS của site (rãnh là khối `fit-content` nên `margin-inline: auto` đẩy được):
  `td-tabs[layout="fit"] > .td-tabs { margin-inline: auto; }` (giữa) hoặc `margin-inline-start: auto` (phải).
- **Không có xê dịch bố cục mới trước khi JS chạy**: rãnh `.td-tabs` chỉ được tạo khi element upgrade; trước đó hàng
  `<a>` server in sẵn (`td-tabs:not(:defined)`) vốn đã rộng theo chữ. Nếu site tự in sẵn khối `.td-tabs` (xem
  [Cấu trúc DOM](#cấu-trúc-dom--class)) thì thêm class `td-tabs--fit` vào khối đó cho khớp.

### 7. Icon trong thẻ

```js
tabs.tabs = [
  { id: 'upload', label: 'Tải lên', icon: 'upload' },
  { id: 'link', label: 'Liên kết', icon: 'link' },
];
```

`icon` là **tên icon trong registry** (core hoặc do site `registerIcons()`), vẽ cỡ `s`, trang trí (`aria-hidden`). Xem
[Icons](icons.md). Giá trị không phải tên registry bị coi là danh sách class cũ (ví dụ `'fas fa-link'`) và render thành
`<i class="…" aria-hidden="true">`; cách này **đã deprecated**, chỉ giữ cho site cũ. Class không hợp lệ bị lọc bỏ.

## Điều hướng giữa trang (0.83.0)

Khi **ít nhất một** thẻ có `href` hợp lệ, td-tabs chuyển sang **chế độ link**: cùng giao diện (rãnh + viên thuốc trượt,
icon, số đếm, cuộn ngang khi hẹp, dark mode) nhưng là `<nav>` gồm các `<a class="td-tabs__tab" href>` thật, thẻ của trang
hiện tại mang `aria-current="page"`. Hành vi là của link gốc: Tab qua từng link, Enter mở, chuột giữa / Ctrl / ⌘-click mở
tab mới. Không có `href` ở thẻ nào → tablist như trước (không đổi gì).

```js
const nav = document.querySelector('td-tabs');
nav.setAttribute('aria-label', 'Cài đặt hệ thống'); // luôn đặt tên riêng: trang thường có nhiều <nav>
nav.tabs = [
  { id: 'telegram', label: 'Telegram', href: '/system/settings/telegram' },
  { id: 'sepay',    label: 'SePay',    href: '/system/settings/sepay', count: 2, tone: 'warning' },
  { id: 'ghtk',     label: 'GHTK',     href: '/system/settings/ghtk' },
];
```

- **`href`** qua cổng URL của kit (`https:`, `http:` chỉ khi trang là `http:`, đường dẫn tương đối / `/a/b` / `?q` /
  `#x`): được nhận thì in **nguyên chuỗi đã viết** (escape); `javascript:` / `data:` / `mailto:`… bị từ chối. Trong chế
  độ link, thẻ không có `href` hợp lệ **bị bỏ** (một `console.warn` mỗi lần gán).
- **`panel` bị bỏ qua** (không `aria-controls`, không quản lý panel; panel đã quản lý ở chế độ tablist được trả lại).
- **Không có biến thể gạch chân / pill riêng**: td-tabs chỉ có một kiểu, chế độ link dùng đúng kiểu đó.

### `<a>` con do server in sẵn (Blade / PHP)

> **Bảo mật:** server phải tự lọc `href` trước khi in (xem [Bảo mật](#bảo-mật)) — trước khi upgrade, các `<a>` này là link thật.

```html
<td-tabs aria-label="Cài đặt hệ thống">
  <a href="/system/settings/telegram" data-tab-id="telegram">Telegram</a>
  <a href="/system/settings/sepay" data-tab-id="sepay" aria-current="page" data-count="2" data-tone="warning">SePay</a>
  <a href="/system/settings/ghtk" data-tab-id="ghtk" data-icon="link">GHTK</a>
</td-tabs>
```

Ở lần render đầu, nếu `tabs` **chưa từng được gán** (kể cả gán trước khi phần tử được định nghĩa), td-tabs đọc các
`<a href>` con trực tiếp thành thẻ: `id` = `data-tab-id` (thiếu → thứ tự `"0"`, `"1"`…), `label` = chữ của link,
`href` = attribute nguyên văn, `data-icon`, `data-count`, `data-count-label`, `data-count-style`, `data-tone`; một `<a aria-current="page">` thành `active-tab` ban
đầu (nếu host chưa có `active-tab`). Rồi render thay thế. Không có JS: các link vẫn bấm được (td.css có một quy tắc nhỏ
cho `td-tabs:not(:defined) > a`). Gán `tabs` sau đó thì `tabs` thắng.

### Thẻ hiện tại

Một quy tắc duy nhất, theo thứ tự:

1. **Tường minh**: attribute `active-tab` hoặc `setActiveTab(id)` (nếu `id` còn tồn tại). `setActiveTab` giữ tới lần chọn
   tường minh kế tiếp (đổi URL không kéo nó đi); xoá `active-tab`, `setActiveTab(null)` hoặc `syncFromLocation()` → về
   khớp URL. Gán lại `tabs` giữ lựa chọn tường minh nếu `id` còn trong danh sách mới.
2. **Khớp URL**: `href` (resolve theo `document.baseURI`) cùng origin + **pathname chính xác** với `location` (bỏ qua một
   `/` cuối và query `?…`). **Không khớp tiền tố**: trang con (`/system/settings/sepay/webhooks`) không tự sáng thẻ
   `/system/settings/sepay` — site đặt `active-tab`. Nhiều thẻ cùng khớp → thẻ đầu.
3. **Không khớp gì → không có thẻ hiện tại**: không `aria-current`, viên thuốc ẩn, `getActiveTab()` = `null` (khác tablist:
   không rơi về thẻ đầu — báo sai trang hiện tại là lỗi trợ năng).

Đổi do URL / attribute / `tabs` là **im lặng** (không `tab-change`); `setActiveTab(id)` vẫn phát `tab-change` + `onChange`
khi thẻ thật sự đổi. Back / Forward (`popstate`) tự khớp lại (khi không có lựa chọn tường minh).

### Link `#section` trong trang: `match-hash`

```html
<td-tabs aria-label="Các mục của biểu mẫu" match-hash></td-tabs>
<script type="module">
  document.querySelector('[match-hash]').tabs = [
    { id: 'info', label: 'Thông tin chung', href: '#info' },
    { id: 'seo',  label: 'SEO',             href: '#seo' },
  ];
</script>
```

Mặc định (không `match-hash`) một `href` có hash (`#x`, `/a#x`) **không bao giờ** tự thành thẻ hiện tại. Có `match-hash`:
nó khớp khi path khớp **và** hash đúng bằng `location.hash`, thắng thẻ chỉ khớp path; hash lệch / không có hash → rơi về thẻ
không hash khớp path. td-tabs nghe `hashchange` (chỉ khi có `match-hash`), nên bấm link `#x` tự đổi thẻ hiện tại. Thêm /
xoá `match-hash` lúc chạy có hiệu lực ngay.

### SPA / PJAX

`history.pushState` không phát sự kiện nào. Huỷ `tab-click` để tự điều hướng, **bỏ qua** click có phím bổ trợ hoặc không
phải chuột trái (để "mở tab mới" vẫn chạy), rồi đồng bộ lại:

```js
nav.addEventListener('tab-click', (e) => {
  const click = e.detail.event;
  if (click.button !== 0 || click.ctrlKey || click.metaKey || click.shiftKey || click.altKey) return;
  e.preventDefault();            // huỷ tab-click → td-tabs gọi preventDefault() trên click gốc
  router.navigate(e.detail.href); // pushState của site
  nav.syncFromLocation();        // khớp lại từ URL mới (hoặc nav.setActiveTab(e.detail.tabId))
});
```

Click **không** đổi `aria-current` (trang mới / `hashchange` / site làm việc đó). td-tabs không vá `history.pushState`.

## Attribute

| Attribute | Kiểu | Mặc định | Mô tả |
|---|---|---|---|
| `size` | `'sm'` \| `'md'` | `md` | Kích thước; giá trị khác → `md`. Đổi tại chỗ. |
| `layout` | `'equal'` \| `'fit'` | `equal` | **0.92.0**. `equal`: thẻ chia đều cả hàng. `fit`: thẻ rộng theo chữ, rãnh ôm sát ở đầu dòng (class `td-tabs--fit` trên `.td-tabs`). Giá trị khác → `equal`. Đổi tại chỗ (không render lại, giữ focus). Chỉ có attribute, không có property. Xem [`layout="fit"`](#6-thẻ-rộng-theo-chữ-layoutfit-0920). |
| `active-tab` | string | — | `id` thẻ đang chọn. Đổi sau khi render → chọn im lặng (không event). Chế độ link: thẻ hiện tại tường minh (thắng khớp URL); xoá → về khớp URL. |
| `activation` | `'manual'` \| `'auto'` | `manual` | Chỉ đúng chuỗi `auto` mới bật tự động. Đọc mỗi lần nhấn phím nên đổi lúc nào cũng có hiệu lực. |
| `aria-label` | string | `Các thẻ` (chế độ link: `Điều hướng phụ`) | Tên của tablist / `<nav>`. Chế độ link: nên luôn đặt tên riêng. |
| `aria-labelledby` | id | — | Tên tablist theo phần tử khác; **ưu tiên hơn** `aria-label`. Được chuyển xuống tablist / `<nav>`. |
| `match-hash` | boolean | tắt | **0.83.0**, chế độ link: thẻ có `href` chứa `#hash` được khớp theo `location.hash` (xem [`match-hash`](#link-section-trong-trang-match-hash)). Property `matchHash`. Đổi có hiệu lực ngay. |

## Property & method

| Thành viên | Kiểu / chữ ký | Mô tả |
|---|---|---|
| `tabs` | `Array<{ id, label, href?, icon?, panel?, count?, tone?, countLabel?, countStyle? }>` | Danh sách thẻ. Mục thiếu `id` (hoặc `id` rỗng) bị bỏ qua; `id` được ép sang chuỗi; `label` null → `''`. Gán lại → dựng lại thanh, nếu focus đang trong td-tabs thì focus về thẻ đang chọn. |
| `onChange` | `(tabId: string) => void` | Callback khi thẻ đổi do người dùng hoặc `setActiveTab`. Không phải function → `null`. |
| `setActiveTab(tabId)` | `(string \| null) => void` | Chọn thẻ; nếu thật sự đổi thì gọi `onChange` rồi phát `tab-change`. `id` không tồn tại hoặc đang chọn → không làm gì. Chế độ link (0.83.0): thẻ thành thẻ hiện tại **tường minh** (bền qua `popstate` / `hashchange`); `setActiveTab(null)` = `syncFromLocation()`. |
| `syncFromLocation()` | `() => void` | **0.83.0**, chế độ link: bỏ lựa chọn tường minh và khớp lại thẻ hiện tại từ URL — gọi sau khi SPA tự `pushState`. Im lặng. Chế độ tablist: không làm gì. |
| `getActiveTab()` | `() => string \| null` | `id` thẻ đang chọn, `null` nếu không có thẻ (chế độ link: `null` khi không thẻ nào là trang hiện tại). |
| `setTabCount(tabId, count, tone?, countLabel?, countStyle?)` | `(string, number \| string \| null, string?, string?, string?) => boolean` | **0.70.0**: đặt, đổi hoặc xoá viên số đếm của MỘT thẻ **tại chỗ** (không dựng lại thanh) — xem [Số đếm](#số-đếm-count-tone-0700). Trả `false` (không làm gì, không ném lỗi) nếu không có thẻ đó. |

Khoá của một mục `tabs`:

| Khoá | Kiểu | Mô tả |
|---|---|---|
| `id` | string | Bắt buộc, định danh thẻ (trả về trong `tab-change`). |
| `href` | string | **0.83.0**: có ở ít nhất một thẻ → [chế độ link](#điều-hướng-giữa-trang-0830). Qua cổng URL, in nguyên chuỗi đã viết (escape); bị từ chối → coi như không có. |
| `label` | string | Chữ hiển thị (escape). **Không bao giờ bị cắt** (v0.34.0): không đủ chỗ thì hàng thẻ cuộn ngang — xem [Responsive](#responsive-v0340). |
| `icon` | string | Tên icon registry (hoặc class cũ, deprecated). |
| `panel` | string | `id` của phần tử panel **nằm ngoài** td-tabs (cùng document / shadow root với td-tabs). Bị bỏ qua ở chế độ link. |
| `count` | number \| string | **0.70.0**: số đếm vẽ thành viên thuốc sau nhãn. Số hữu hạn → chữ số; chuỗi hiển thị **nguyên văn** (không cắt). `null` / `undefined` / `''` / chuỗi trắng / `NaN` / `±Infinity` / kiểu khác → **không vẽ gì**; `0` → "0". |
| `tone` | `'neutral'` \| `'info'` \| `'success'` \| `'warning'` \| `'danger'` | **0.70.0**: màu viên số đếm, cùng bộ tone của [badge](badge.md). Thiếu hoặc lạ → `neutral`. Không có `count` thì bị bỏ qua. |
| `countStyle` | `'dot'` | **K-DSU-9**: `'dot'` vẽ số đếm thành chấm (không hiện số, tên truy cập vẫn đọc số / `countLabel`); mọi giá trị khác = viên thuốc. Không có `count` thì bị bỏ. Xem [Số đếm](#số-đếm-count-tone-0700). |
| `disabled` | boolean | **0.99.0**: `true` (đúng `=== true`) khoá thẻ; mọi giá trị khác (`'true'`, `1`, `'false'`) là thẻ bình thường. Xem [Thẻ bị khoá](#thẻ-bị-khoá-disabled-0990). |
| `disabledReason` | string | **0.99.0**: lý do khoá, **chữ thuần** (không HTML): cắt khoảng trắng đầu/cuối, tối đa 200 ký tự (phần dư bị cắt), đặt làm `title` (tooltip native) của thẻ. Chỉ dùng khi `disabled` là `true`. |

## Thẻ bị khoá (`disabled`) (0.99.0)

Dùng khi mọi thẻ cần hiện nhưng một số chưa dùng được (ví dụ trang tạo sản phẩm: "Giá và biến thể", SEO cần sản phẩm đã lưu).

```js
tabs.tabs = [
  { id: 'info',  label: 'Thông tin' },
  { id: 'price', label: 'Giá và biến thể', icon: 'lock', disabled: true, disabledReason: 'Lưu sản phẩm trước' },
];
```

- **Trợ năng**: thẻ có `aria-disabled="true"`, **không bao giờ** thuộc tính `disabled` native, nên vẫn nhận focus và
  ← → / Home / End đi tới được (đúng mẫu WAI-ARIA tabs); không bao giờ `aria-selected="true"`. Chế độ link: thẻ khoá là `<a>`
  **không có `href`** (không điều hướng, không có "mở tab mới"), kèm `role="link"`, `tabindex="0"`, `aria-disabled="true"`.
- **Click / Enter / Space** trên thẻ khoá không làm gì: không chọn, không hiện panel, không `tab-change`, không `onChange`
  (link: click bị `preventDefault()`, không `tab-click`). Thay vào đó phát [`tab-blocked`](#event). Mũi tên tới thẻ khoá chỉ di focus;
  với `activation="auto"` cũng **không** chọn và **không** phát `tab-blocked` (sự kiện này chỉ cho thao tác kích hoạt chủ động).
- `setActiveTab(id)` / `active-tab` với id đang bị khoá bị **bỏ qua** (thẻ hiện tại giữ nguyên, im lặng).
- **Thẻ dự phòng** (lần dựng đầu, hoặc thẻ đang chọn bị xoá / bị khoá lúc chạy) là thẻ **đầu tiên chưa khoá**, im lặng (không
  `tab-change`). Tất cả đều khoá: không thẻ nào được chọn và không panel nào hiện (thẻ đầu vẫn là điểm dừng Tab).
- **Đổi lúc chạy**: gán lại `tabs` với `disabled` khác thì dựng lại; mở khoá một thẻ không đổi gì khác.
- **Chế độ link**: URL khớp một thẻ khoá thì thẻ đó **không bao giờ** là thẻ hiện tại. Khớp lại (`popstate`, `hashchange`,
  `syncFromLocation()`) vào thẻ khoá thì thẻ hiện tại cũ (còn mở) giữ nguyên; lần xác định **đầu tiên** rơi vào thẻ khoá thì chưa có
  thẻ hiện tại (không đánh `aria-current="page"` cho trang người dùng không ở). Markup server: `<a href="…" aria-disabled="true">` hoặc
  `<a href="…" data-disabled>`, lý do ở `data-disabled-reason="…"`.
- **Giao diện**: chữ + icon dùng token `--td-tabs-fg-disabled` (mặc định pha `--td-btn-disabled-fg` với màu chữ phụ để đủ 2.2:1 trên nền máng tab; site đổi được), `cursor: not-allowed`, không có hover / nhấn; viên số đếm của thẻ
  khoá luôn trung tính với chữ màu khoá (bỏ qua `tone`). Forced colors: `GrayText`. Cổng tương phản đo thẻ khoá ở ngưỡng 2.2:1 của control bị vô hiệu.
- **Kit chỉ thêm tooltip `title` native, không có toast hay tooltip riêng**. Muốn báo cho người dùng thì tự nghe `tab-blocked`:

```js
tabs.addEventListener('tab-blocked', (e) => {
  // e.detail = { tabId, reason } ; reason là '' khi thẻ không có disabledReason
  TdToast.info(e.detail.reason || 'Thẻ này chưa dùng được.');
});
```

## Số đếm (`count`, `tone`) (0.70.0)

Dùng cho dải lọc có số lượng theo từng mục (ví dụ trạng thái đơn hàng): mỗi thẻ có thể kèm một viên thuốc nhỏ chứa số, màu theo `tone`.

```js
tabs.tabs = [
  { id: 'todo', label: 'Cần xử lý', count: 4, tone: 'danger' },
  { id: 'done', label: 'Hoàn tất',  count: 12, tone: 'success' },
  { id: 'all',  label: 'Tất cả' },                      // không có count: không vẽ viên thuốc
];

// số đếm đến muộn / đổi sau khi tải dữ liệu: cập nhật TẠI CHỖ, không dựng lại thanh
tabs.setTabCount('done', 13);              // đổi số, giữ tone 'success'
tabs.setTabCount('done', 13, 'neutral');   // đổi cả tone
tabs.setTabCount('done', null);            // chưa biết: xoá viên thuốc (và quên tone)
```

- **`setTabCount` sửa tại chỗ**: thanh danh sách và các nút giữ nguyên là cùng một phần tử, nên **focus, thẻ đang chọn và roving
  tabindex không đổi**, không phát `tab-change`, và không có live region (cập nhật bất đồng bộ không được làm trình đọc màn hình đọc lại cả
  thanh). `tone` bỏ trống thì **giữ tone hiện có** của thẻ (mới có số lần đầu: `neutral`); muốn về trung tính thì truyền `'neutral'`.
- Gán lại `tabs` vẫn dựng lại cả thanh như trước (không so sánh); `count` / `tone` trong mảng mới thắng mọi giá trị đã đặt bằng `setTabCount`.
  Getter `tabs` trả đúng mảng đã gán (không bị `setTabCount` ghi đè): số hiện hành nằm trong component. Dùng `setTabCount` cho cập nhật số, gán `tabs`
  khi danh sách thẻ đổi.
- **Tên truy cập là "Hoàn tất, 12"**: dấu phẩy nằm trong chính nội dung nút (một `span.td-tabs__count-sep` ẩn bằng cách cắt, không `display: none`
  nên vẫn nằm trong tên), không dùng `aria-label`. Màu không là tín hiệu duy nhất: luôn có chữ của thẻ và số.
- **Màu** dùng lại cặp màu (tinted từ 0.76.0) của [badge](badge.md) (`--td-badge-{tone}-bg` / `-fg` / `-border`, đã theo vùng theme sáng / tối và đã được cổng tương phản
  đo): không có token mới. Site đổi màu bằng chính token của badge. Viên thuốc có màu riêng nên không đổi theo thẻ đang chọn / hover. Forced colors:
  viền `ButtonText`.
- **Bố cục**: viên thuốc nằm cùng hàng với nhãn, không bao giờ xuống dòng hay co lại, chữ số dùng `tabular-nums`, và **không làm thẻ cao hơn**
  (nếu không dải lọc sẽ giật xuống khi số đếm đến muộn). Số dài làm thẻ rộng ra và có thể chuyển hàng thẻ sang chế độ cuộn ngang, như một nhãn dài
  ([Responsive](#responsive-v0340)); site định dạng ("1.234", "99+") và chịu trách nhiệm độ dài chuỗi.
- **Chữ cho trình đọc màn hình (`countLabel`, 0.145.0)**: mặc định trình đọc chỉ đọc số trơn ("Cắt ảnh, 2"). Thẻ có `countLabel` (chuỗi, ví dụ `"2 lỗi"`,
  `"2 thay đổi chưa lưu"`) thì viên thuốc **vẫn chỉ hiển thị số**, còn tên truy cập thành **"Cắt ảnh, 2 lỗi"**. `tone` không đổi.

  ```js
  tabs.tabs = [{ id: 'crop', label: 'Cắt ảnh', count: 2, tone: 'danger', countLabel: '2 lỗi' }];
  tabs.setTabCount('crop', 3, 'danger', '3 lỗi');  // đổi cả số và chữ đọc
  ```
  ```html
  <a href="/crop" data-tab-id="crop" data-count="2" data-tone="danger" data-count-label="2 lỗi">Cắt ảnh</a>  <!-- link mode -->
  ```

  - Cách làm: số được `aria-hidden="true"`, còn `span.td-tabs__count-sr` chứa `countLabel` và ẩn bằng cách cắt (như dấu phẩy, không `display: none`), nên
    nằm trong tên từ nội dung của nút. Không dùng `aria-describedby` (mô tả bị đọc không đồng nhất giữa VoiceOver / NVDA) hay `aria-label`
    (thay cả tên, lệch chữ hiển thị). Chuỗi được gán bằng `textContent` / escape, không phải HTML.
  - `countLabel` rỗng / chỉ khoảng trắng / không phải chuỗi / thẻ không có `count` → không có gì: DOM và cách đọc y như cũ.
  - `setTabCount`: tham số thứ 4 độc lập với `tone`. Bỏ trống thì **giữ** chữ cũ khi số không đổi và **bỏ** khi số đổi (chữ đọc không bao giờ mô tả
    một con số cũ); truyền `''` để xoá; xoá `count` thì xoá luôn chữ đọc.
  - Site chịu trách nhiệm ngôn ngữ / số nhiều của chữ này (td-tabs không ghép chuỗi).
- **Chấm thay cho viên thuốc (`countStyle: 'dot'`)**: có việc cần báo ("có đơn mới") nhưng con số không quan trọng bằng việc nó **có**. Thẻ có `countStyle: 'dot'`
  thì số đếm vẽ thành **một chấm đặc 8px**, **không hiện chữ số**; tên truy cập vẫn đọc số ("Chờ xử lý, 4") hoặc `countLabel` nếu có ("Chờ xử lý, 4 đơn mới").
  Mặc định không đổi: không có `countStyle` (hoặc giá trị khác đúng chuỗi `'dot'`) vẫn là viên thuốc như cũ, markup y nguyên.

  ```js
  tabs.tabs = [{ id: 'new', label: 'Chờ xử lý', count: 4, tone: 'warning', countStyle: 'dot', countLabel: '4 đơn mới' }];
  tabs.setTabCount('new', 5, undefined, undefined, 'dot'); // tham số thứ 5: 'dot' đặt chấm; bỏ trống giữ kiểu hiện có; 'pill' / '' về viên thuốc
  ```
  ```html
  <a href="/orders?s=new" data-tab-id="new" data-count="4" data-tone="warning" data-count-style="dot">Chờ xử lý</a>  <!-- link mode -->
  ```

  - **Màu theo `tone`** từ token có sẵn, **không có token mới**: `--td-badge-{info,success,warning,danger}-ink` (màu nhấn đặc của badge), `neutral` dùng `--td-badge-neutral-fg`;
    thẻ khoá dùng `--td-tabs-fg-disabled`. Site đổi màu chấm bằng chính token của badge (`:root { --td-badge-warning-ink: … }`), không cần CSS đè lên `.td-tabs__count`.
  - Chấm không làm thẻ cao hơn hay đổi cách đo bề rộng; `countStyle` không có `count` thì bị bỏ (như `tone`). Forced colors: chấm là `ButtonText` (thẻ khoá `GrayText`).
  - Cách làm: `span.td-tabs__count[data-count-style="dot"]` chỉ chứa dấu phẩy cắt và `span.td-tabs__count-sr` (cắt, như `countLabel`) giữ `countLabel` hoặc số; chuỗi gán bằng `textContent` / escape.
  - `setTabCount`: kiểu chấm **giữ** khi đổi số (khác `countLabel`); xoá `count` thì quên luôn kiểu.
- Đổi số làm bề rộng thẻ đổi: td-tabs đo lại **một lần** (gộp theo khung hình, kể cả khi nhiều `setTabCount` liên tiếp) để chế độ cuộn và viên chỉ báo
  đúng. Gọi khi phần tử đang bị gỡ khỏi DOM vẫn được: việc đo được bù khi gắn lại.
- Không có panel: dải lọc kiểu "lọc một bảng tại chỗ" dùng `td-tabs` không `panel` và tự đồng bộ URL / dữ liệu ở `tab-change`.

## Event

| Event | detail | Khi nào | bubbles? |
|---|---|---|---|
| `tab-change` | `{ tabId }` | Người dùng chọn thẻ **khác** thẻ hiện tại (click, Enter/Space, hoặc mũi tên khi `activation="auto"`), hoặc gọi `setActiveTab()`. Đúng một lần mỗi lần chọn. Click lại thẻ đang chọn và đổi attribute `active-tab` **không** phát. Chế độ link: chỉ `setActiveTab()`. | có (composed) |
| `tab-click` | `{ tabId, href, event }` | **0.83.0**, chế độ link: click một link thẻ, **trước** điều hướng gốc. **cancelable**: huỷ (`preventDefault()`) → td-tabs gọi `preventDefault()` trên click gốc (`event`); không huỷ → không đụng click. Chuột giữa (`auxclick`) không qua đây. | có (composed) |
| `tab-blocked` | `{ tabId, reason }` | **0.99.0**: click, Enter hoặc Space trên thẻ **bị khoá** (`reason` là `''` khi không có). **Không cancelable.** Không phát khi chỉ di mũi tên tới thẻ, đổi `active-tab` hay gọi `setActiveTab()`. | có (composed) |

`onChange(tabId)` được gọi **trước** khi event phát. `onChange` ném lỗi → lỗi được ghi `console.error`, thẻ vẫn đổi và
`tab-change` vẫn phát (từ 0.16.0).

## Panel được quản lý (`panel`)

Khi một thẻ có `panel: 'some-id'` và phần tử `#some-id` tồn tại (ngoài td-tabs), td-tabs:

- đặt `aria-controls="some-id"` trên nút thẻ;
- đặt trên panel: `role="tabpanel"`, `aria-labelledby="{id-của-thẻ}"`, `hidden` khi thẻ không được chọn;
- đặt `tabindex="0"` trên panel **chỉ khi** panel không chứa phần tử focus được (để người dùng bàn phím Tab vào đọc
  được); nếu có phần tử focus được thì trả `tabindex` về giá trị gốc.

Giá trị gốc của cả 4 attribute (`role`, `aria-labelledby`, `hidden`, `tabindex`) được **ghi nhớ** và **trả lại** khi
panel không còn được quản lý (gán lại `tabs` không có panel đó) hoặc khi td-tabs bị gỡ khỏi DOM. Gắn lại td-tabs thì nó
quản lý lại.

```html
<td-tabs id="t"></td-tabs>
<div id="p-a">Nội dung A</div>
<div id="p-b" hidden>Nội dung B</div>
```

Panel phải tồn tại lúc td-tabs render hoặc lúc đổi thẻ; nếu bạn chèn panel muộn hơn, gán lại `tabs` để td-tabs nhận
panel đó. Nên để sẵn `hidden` trên panel không mặc định chọn trong HTML server để tránh nháy nội dung trước khi JS chạy.

## Tuỳ biến giao diện

| Token | Mặc định | Tác dụng |
|---|---|---|
| `--td-tabs-bg` | `var(--td-color-hover)` | Nền "rãnh" chứa các thẻ |
| `--td-tabs-pill` | `var(--td-color-surface)` (dark: `rgb(255 255 255 / 14%)`) | Nền viên thuốc của thẻ đang chọn |
| `--td-tabs-pill-shadow` | `var(--td-shadow-1)` (dark: `0 1px 2px rgb(0 0 0 / 40%)`) | Bóng viên thuốc |
| `--td-tabs-fg` | `var(--td-color-text-muted)` | Chữ thẻ chưa chọn |
| `--td-tabs-fg-hover` | `var(--td-color-text)` | Chữ khi hover |
| `--td-tabs-fg-disabled` | `color-mix(in srgb, var(--td-btn-disabled-fg) 60%, var(--td-color-text-muted))` | Chữ, icon, số đếm của thẻ khoá (0.99.0) |
| `--td-tabs-fg-active` | `var(--td-color-text)` | Chữ thẻ đang chọn |
| `--td-tabs-radius` | `12px` | Bo góc rãnh (bo góc viên thuốc tự tính đồng tâm) |
| `--td-tabs-pad` | `4px` | Khoảng đệm rãnh và khoảng cách giữa thẻ |
| `--td-tabs-tab-px` | `12px` | **0.92.0**. Đệm ngang của mỗi thẻ (cả `md` và `sm`, cả `equal` và `fit`; đệm dọc giữ 8px / 6px) |

`--td-tabs-ind-x` / `--td-tabs-ind-w` do JS ghi (CSSOM) để đặt vị trí viên thuốc; không tự đặt.

```css
:root { --td-tabs-radius: 999px; }              /* rãnh dạng capsule */
.toolbar td-tabs { --td-tabs-bg: transparent; }  /* chỉ trong toolbar */
```

Các thẻ chia đều chiều rộng (`flex: 1 1 0`) khi đủ chỗ; `layout="fit"` thì rộng theo chữ (xem
[Responsive](#responsive-v0340)). td-tabs không có glass
(lớp nội dung).

## Responsive (v0.34.0)

td-tabs chọn bố cục theo **bề rộng thật của chính nó** (đo bằng `ResizeObserver`, không theo viewport), nên đặt trong
cột hẹp của trang desktop cũng đúng như trên điện thoại.

- **Đủ chỗ → ô bằng nhau** (segmented control như cũ). "Đủ chỗ" nghĩa là thẻ **rộng nhất** (đo ở kiểu đang chọn — chữ
  đậm, nên đổi thẻ không bao giờ làm nhãn bị cắt) vừa một ô: `ô = (bề rộng rãnh − khoảng cách × (n − 1)) / n`.
- **Không đủ → hàng thẻ cuộn ngang**: mỗi thẻ rộng theo nhãn, rãnh cuộn ngang (bắt dính nhẹ, ẩn thanh cuộn), mép bị
  che mờ dần (`data-scroll-start` / `data-scroll-end`), thẻ đang chọn tự cuộn vào tầm nhìn (chỉ cuộn rãnh, không cuộn
  trang), viên thuốc cuộn cùng thẻ. Một nhãn rất dài giữa các nhãn ngắn cũng chuyển sang chế độ này (ô bằng nhau không
  chứa nổi nó) thay vì cắt nó.
- **Chữ không xê dịch khi đổi thẻ (0.36.0).** Nhãn thẻ đang chọn in đậm; mỗi `.td-tabs__label` mang `data-label` và
  `::after { content: attr(data-label) }` (cao 0, `visibility: hidden`, đậm) giữ chỗ bề rộng **chữ đậm** ở mọi trạng
  thái — đổi thẻ không đổi bề rộng nhãn, không đẩy thẻ bên cạnh (cả ô bằng nhau lẫn hàng cuộn). Phần giữ chỗ không vào
  cây truy cập, không bị tìm / copy. Site markup tay (SSR) nên in `data-label` = nhãn (escape thuộc tính); thiếu thì chỉ
  mất phần giữ chỗ.
- **Nhãn không bao giờ bị cắt `…`** ở cả hai chế độ.
- **`layout="fit"` (0.92.0)**: thẻ luôn rộng theo nhãn, rãnh `fit-content` (không rộng hơn host). Quy tắc riêng:
  `cần = tổng bề rộng tự nhiên của các thẻ (đo ở kiểu đang chọn) + khoảng cách × (n − 1)`, `có = bề rộng nội dung của
  host td-tabs − đệm + viền của rãnh` (đo trên **host**, không trên rãnh: rãnh co về đúng `cần` nên không cho biết còn
  bao nhiêu chỗ). Vào chế độ cuộn khi `cần > có + 1px`, ra khi `cần ≤ có − 4px`. Khi cuộn, rãnh rộng bằng host.
- Có **vùng trễ 4px** (vào chế độ cuộn khi thẻ rộng nhất > ô, ra khi ≤ ô − 4px) nên kéo cửa sổ qua lại quanh ngưỡng
  không làm bố cục nhảy. JS chỉ đo lại khi `tabs` / nhãn / icon / `size` đổi, khi web font tải xong
  (`document.fonts` `loadingdone`) hoặc khi cỡ chữ đổi — không đo lại mỗi lần resize.
- Trạng thái nằm trên `.td-tabs`: `[data-overflow]` (chế độ cuộn), `[data-scroll-start]` / `[data-scroll-end]` (còn
  nội dung bị che ở đầu / cuối). Chỉ để đọc / style; đừng tự đặt.
- **Cần bề rộng từ cha**: host là `display: block; min-inline-size: 0` — trong grid / flex nó không đẩy cột rộng ra
  mà cuộn. Đặt trong khung co theo nội dung (`inline-block`, `float`, flex item `flex: 0 1 auto` không có `width`) thì
  rãnh rộng theo tổng nhãn và không bao giờ cuộn — cho nó một bề rộng.
- Thiết bị cảm ứng (`pointer: coarse`): mỗi thẻ ≥ 44 × 44px (cả thẻ một chữ).
- Không phụ thuộc container query → chạy giống nhau trên mọi trình duyệt trong hợp đồng hỗ trợ.

## Cấu trúc DOM & class

```html
<td-tabs id="t">
  <div class="td-tabs td-tabs--md [td-tabs--fit]" role="tablist" aria-label="Các thẻ" data-state="ready"
       [data-overflow] [data-scroll-start] [data-scroll-end]>
    <span class="td-tabs__indicator" aria-hidden="true"></span>
    <button type="button" role="tab" class="td-tabs__tab" id="t-tab-0" data-tab-id="profile"
            aria-selected="true" tabindex="0" aria-controls="panel-profile">
      <span class="td-tabs__icon" data-td-icon="upload" data-td-icon-size="s" aria-hidden="true"><svg class="td-icon td-icon--s" data-icon="upload" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 3v12"/><path d="m17 8-5-5-5 5"/><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/></svg></span>
      <span class="td-tabs__label" data-label="Hồ sơ">Hồ sơ</span>
      <!-- 0.70.0, chỉ khi thẻ có count: -->
      <span class="td-tabs__count" data-tone="success"><span class="td-tabs__count-sep">, </span>12</span>
      <!-- 0.145.0, khi có countLabel: số aria-hidden + chữ đọc bị cắt -->
      <span class="td-tabs__count" data-tone="success"><span class="td-tabs__count-sep">, </span><span aria-hidden="true">12</span><span class="td-tabs__count-sr">12 mục</span></span>
      <!-- K-DSU-9, countStyle 'dot': không có số, chữ đọc (countLabel, thiếu thì số) bị cắt -->
      <span class="td-tabs__count" data-tone="warning" data-count-style="dot"><span class="td-tabs__count-sep">, </span><span class="td-tabs__count-sr">4 đơn mới</span></span>
    </button>
    …
  </div>
</td-tabs>
```

- Không có thẻ nào: `<div class="td-tabs td-tabs--md" data-state="empty"></div>` (không có `role`).
- **Chế độ link (0.83.0)**:

  ```html
  <nav class="td-tabs td-tabs--md" aria-label="Điều hướng phụ" data-state="ready" [data-overflow] …>
    <span class="td-tabs__indicator" aria-hidden="true"></span>
    <a class="td-tabs__tab" href="/system/settings/sepay" data-tab-id="sepay" aria-current="page">
      <span class="td-tabs__label" data-label="SePay">SePay</span>
    </a>
    …
  </nav>
  ```

  Không `role`, không `aria-selected`, không `tabindex`, không `id` trên link. Thẻ hiện tại: `[aria-current="page"]` (cùng
  kiểu với `[aria-selected="true"]`). Không có thẻ hiện tại → không có `data-state` (viên thuốc ẩn).
- `data-state="ready"` được đặt sau khi đo xong vị trí viên thuốc; trước đó viên thuốc ẩn (không trượt từ x = 0).
- Id của nút thẻ: `{id host}-tab-{i}`; host không có id thì được gán `td-tabs-{n}`.
- Trạng thái chọn: `[aria-selected="true"]` trên `.td-tabs__tab`.
- Render phía server: dùng [`td_tabs()`](#php-td_tabs) của [adapter PHP](../guides/php-adapter.md) (in sẵn host + khối `.td-tabs` ở trên:
  td.css style được, viên thuốc ẩn tới khi JS đặt `data-state="ready"`; icon là slot `data-td-icon` kèm svg — xem
  [Icons](icons.md#icon-trong-markup-render-sẵn)); khi JS chạy, td-tabs render lại từ `tabs`. Fixture `test/contracts/tabs.html`
  trong repo kit chỉ dùng cho test (không nằm trong gói npm).

<a id="php-td_tabs"></a>
## PHP: `td_tabs()` (K-DSU-24, 0.153.0)

Server in sẵn **hàng thẻ** để trang đúng cao, đúng chỗ trước khi JS tới (không xô trang, không chớp), thay cho việc tự viết `.td-tabs*` trong Blade / PHP.

```php
<?= td_tabs([
    ['id' => 'new',  'label' => 'Chờ xử lý', 'count' => 4, 'tone' => 'warning', 'count_style' => 'dot', 'count_label' => '4 đơn mới'],
    ['id' => 'paid', 'label' => 'Đã trả',    'count' => '99+', 'tone' => 'success'],
    ['id' => 'all',  'label' => 'Tất cả'],
], ['id' => 'order-tabs', 'active' => 'new', 'size' => 'sm', 'layout' => 'fit', 'label' => 'Lọc theo trạng thái']) ?>
```

```js
// td-tabs KHÔNG đọc hàng này: site vẫn gán `tabs` (cùng dữ liệu) rồi td-tabs dựng lại đúng hàng đó
const el = document.getElementById('order-tabs');
el.tabs = [/* cùng danh sách, chữ số đếm có thể đến muộn: el.setTabCount(...) */];
```

- In ra **đúng markup** tablist td-tabs dựng ([Cấu trúc DOM](#cấu-trúc-dom--class)) bọc trong `<td-tabs>`: host có `active-tab`, `aria-label`, (`size="sm"`, `layout="fit"`,
  `activation="auto"` khi chọn); `id` thẻ `{id host}-tab-{i}` chỉ khi có `id`. Không có thẻ → hàng rỗng `data-state="empty"`.
- **Chỉ chế độ tablist**: `href` / `panel` là việc của JS (bỏ qua ở đây). Chế độ link in sẵn `<a>` con theo [mục trên](#a-con-do-server-in-sẵn-blade--php).
- **Thẻ** (`$tabs`): `id` (bắt buộc, chuỗi hoặc số nguyên), `label`, `count` (số hữu hạn hoặc chuỗi không trắng, như `count` của JS; `NAN` / `INF` / bool / mảng → không có), `tone`
  (`neutral` mặc định | `info` | `success` | `warning` | `danger`), `count_label`, `count_style` (`'dot'`), `icon` (tên registry; lạ → bỏ), `disabled` (đúng `=== true`),
  `disabled_reason` (thành `title`). Chuỗi bị cắt (id 100, label 120, count 40, count_label 120, lý do 200 ký tự) và bỏ ký tự điều khiển; tối đa 50 thẻ.
  Thẻ thiếu `id` / trùng `id` bị bỏ + **một** `E_USER_WARNING` mỗi loại.
- **Thẻ được chọn** (giống td-tabs): `active` nếu tồn tại và không bị khoá, nếu không thì thẻ đầu chưa khoá; tất cả bị khoá → không thẻ nào chọn, thẻ đầu vẫn là điểm dừng Tab.
- **Escape**: mọi giá trị qua `Td::e()`; `tone` / `size` / `layout` / `count_style` đi qua allowlist; `icon` chỉ nhận tên có trong registry; không bao giờ in HTML thô từ dữ liệu.

| Option | Ý nghĩa |
|---|---|
| `active` | `id` thẻ chọn ban đầu (attribute `active-tab`) |
| `size`, `layout` | `sm` / `fit` (mặc định `md` / `equal`, không in); giá trị khác = mặc định. Hàng in `td-tabs--sm` / `td-tabs--fit` cho khớp |
| `label` | tên truy cập (mặc định "Các thẻ"), in trên host và tablist |
| `activation` | `auto` |
| `id`, `class` | trên host |
| `attrs` | trên **host** (allowlist + `aria-*` / `data-*`). Giữ chỗ — bị bỏ: `id` `class` `size` `layout` `active-tab` `activation` `aria-label` + mọi `data-td-*`. `aria-labelledby` (không trắng) đặt tên tablist thay cho `aria-label`, như td-tabs |

Bảng chữ ký và dòng "in ra gì": [Helper PHP](../reference/php-helpers.md).

## Bàn phím & trợ năng

| Phím | Tác dụng |
|---|---|
| Tab | Vào thẻ đang chọn (chỉ một điểm dừng Tab cho cả thanh — roving tabindex), Tab tiếp ra khỏi thanh / vào panel |
| ← / → | Di focus sang thẻ trước / sau, vòng quanh. Tự đảo chiều khi `direction: rtl`. |
| Home / End | Focus thẻ đầu / cuối |
| Enter / Space | Chọn thẻ đang focus (nút native). Thẻ bị khoá: chỉ phát `tab-blocked` (0.99.0) |

- **Chế độ link (0.83.0)**: mỗi link là một điểm dừng Tab, Enter mở link (gốc); ← → / Home / End **không làm gì**. `<nav>`
  có tên (`aria-label` của host, mặc định "Điều hướng phụ" — nên đặt tên riêng), trang hiện tại là `aria-current="page"`.
- Ở chế độ `manual`, roving tabindex **đi theo focus**: thẻ vừa được focus bằng mũi tên là thẻ Tab sẽ quay về, dù chưa
  được chọn.
- Phím kèm Alt / Ctrl / Meta bị bỏ qua (không chặn phím tắt trình duyệt).
- Vùng bấm ≥ 24 px, ≥ `--td-touch-min` trên thiết bị cảm ứng. Thẻ có số đếm đọc là "{nhãn}, {số}" (xem [Số đếm](#số-đếm-count-tone-0700)). Chữ thẻ chưa chọn và đã chọn đạt ≥ 4.5:1 (sáng + tối).
- `prefers-reduced-motion`: viên thuốc không trượt. Forced colors: thẻ chọn có viền `Highlight` 2px.

## Bảo mật

`href` (0.83.0) qua cổng URL của kit (chỉ `http(s)` / tương đối; `javascript:` / `data:`… bị bỏ) rồi mới escape vào
thuộc tính. `label`, `id`, `icon`, `panel` và (0.70.0) `count` đều được escape khi vào markup hoặc gán bằng `textContent`; `tone` chỉ nhận 5 giá trị trong danh sách
(lạ → `neutral`, không bao giờ vào thuộc tính nguyên văn); class icon cũ qua whitelist ký tự. Không có cửa sau HTML.

**`<a>` con do server in sẵn: server chịu trách nhiệm lọc `href`.** Trước khi JS nâng cấp (hoặc khi JS không tải được)
các `<a>` đó là link thật của trình duyệt — cổng URL của kit chưa chạy, nên một `href="javascript:…"` in từ dữ liệu
không tin cậy (CMS / DB) vẫn bấm được. Escape HTML **không** chặn `javascript:`, và chỉ kiểm scheme bằng `parse_url`
cũng **không đủ** (trình duyệt bỏ tab / xuống dòng và ký tự điều khiển ở hai đầu: `java\tscript:` vẫn chạy). Dùng
helper đã test của kit: PHP `Td::safeUrl($href)` (`php/td.php`; chuẩn hoá như trình duyệt rồi allowlist; `''` = bỏ thẻ)
— Blade: `@php($u = \TdComponents\Td::safeUrl($href))` rồi chỉ in `<a>` khi `$u !== ''`. `Td::safeUrl` còn nhận
`mailto:` / `tel:`; cổng JS của td-tabs thì không (thẻ đó bị bỏ sau upgrade) — tab điều hướng chỉ nên là đường dẫn
tương đối, `#…`, `?…` hoặc `https:`. Cổng của kit chỉ là lớp thứ hai (sau upgrade nó bỏ thẻ có `href` xấu).

## Cảm ứng

- Tab có hình nhấn; hover chỉ trên con trỏ mịn. Vuốt ngang dải tab (khi tràn) cuộn dải, không đổi tab.

Chuẩn chung: [Cảm ứng](../guides/touch.md).

## Lưu ý & lỗi thường gặp

- **Panel nằm trong td-tabs** sẽ không được quản lý (td-tabs render đè nội dung của chính nó). Đặt panel ở ngoài.
- **Đổi `active-tab` không phát event** — cố ý. Muốn event thì dùng `setActiveTab()`.
- **Thẻ nằm trong phần tử đang ẩn** (`display: none`, tab ẩn, modal chưa mở): viên thuốc và bề rộng thẻ chưa đo được;
  `ResizeObserver` đo lại khi phần tử hiện ra.
- **Đổi chữ nhãn trực tiếp trong DOM** (không qua `tabs`) không được đo lại — luôn gán lại `tabs`.
- Nếu gán `tabs` không chứa thẻ đang chọn, td-tabs chọn lại theo `active-tab` (thẻ chưa khoá) hoặc thẻ đầu tiên chưa khoá **mà không phát event**; tất cả đều khoá thì không thẻ nào được chọn.
- Host có id trùng giữa hai td-tabs sẽ làm id thẻ trùng; để td-tabs tự sinh id hoặc đặt id khác nhau.

## Xem thêm

- [Icons](icons.md) · [Theming](../customization/theming.md) · [Hooks](../customization/hooks.md)
- [Trợ năng](../guides/accessibility.md) · [Cách component hoạt động](../concepts/how-it-works.md)
