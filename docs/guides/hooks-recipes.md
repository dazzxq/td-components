[Tài liệu](../README.md) › [Hướng dẫn](README.md) › Công thức dùng hook

# Công thức dùng hook: lightbox, hovercard, menu, toast, form, chip-input, table, nhãn

Tám công thức dùng hook thực tế (proxy ảnh, sanitize hovercard, plugin thêm mục menu, toast, lỗi server 422, chip-input gợi ý từ API, table server mode, nhãn tiếng Anh). Chữ ký, giá trị trả về và hành vi khi hook ném lỗi: [Danh mục hook, callback và option](../customization/hooks.md).

<a id="hooks-recipes"></a>

## 1. Lightbox: tải ảnh qua proxy cùng origin

Vấn đề: ảnh nằm trên CDN khác origin. Trình duyệt **bỏ qua** attribute `download` với link khác origin (nó mở ảnh thay
vì tải), nên mặc định kit chỉ hiện nút Tải cho ảnh cùng origin. Giải pháp: trả về URL proxy cùng origin.

```js
import { TdLightbox } from '@dazzxq/td-components/lightbox';

const unbind = TdLightbox.bind(document, {
  download: (item, ctx) => {
    if (item.type !== 'image') return '';                    // video: không có nút tải
    const name = ctx.itemEl?.dataset.filename || 'anh.jpg';
    return `/media/download/${encodeURIComponent(name)}?src=${encodeURIComponent(item.src)}`;
  },
});
```

- URL tương đối cùng origin tự qua bộ lọc mặc định (trang https → URL https).
- Tên file của nút lấy từ phần cuối đường dẫn (`anh.jpg` ở trên); server nên gửi thêm
  `Content-Disposition: attachment; filename="…"`.
- **Bảo mật**: proxy ở server phải kiểm tra `src` thuộc danh sách host được phép (chống SSRF), không tải bất kỳ URL nào.

## 2. Hovercard: lọc HTML bằng sanitize + xoá cache khi đăng xuất

Fragment hovercard có thể chứa nội dung người dùng (bio, tên hiển thị). Cắm một sanitizer (thư viện của site, ví dụ
DOMPurify) một lần cho cả trang:

```js
import { TdHovercard } from '@dazzxq/td-components/hovercard';
import DOMPurify from 'dompurify';   // dependency của site, không phải của kit

TdHovercard.sanitize = (html) => DOMPurify.sanitize(html, { RETURN_TRUSTED_TYPE: true });
TdHovercard.bindAll();              // kích hoạt <a data-td-hovercard="/api/users/7/card">

// Đăng xuất / đổi tài khoản: fragment trong cache có thể thuộc người dùng trước
document.querySelector('#logout').addEventListener('click', () => TdHovercard.clearCache());
```

Nếu sanitizer ném lỗi, thẻ hiện trạng thái lỗi (không bao giờ chèn HTML chưa lọc). Server cũng nên gửi
`Cache-Control: no-store` cho dữ liệu riêng từng người: kit tôn trọng header đó.

## 3. Menu: plugin thêm mục vào menu của lõi

Lõi định nghĩa menu "post-actions"; plugin SEO thêm mục mà không sửa code lõi.

```html
<button type="button" class="td-menu-btn" aria-label="Tuỳ chọn bài viết"
        data-td-menu="post-actions" data-td-menu-post-id="7" data-td-menu-status="published">
  <span class="td-menu-btn__icon" data-td-icon="more" aria-hidden="true"></span>
</button>
```

```js
import { TdMenu } from '@dazzxq/td-components/menu';
import { fillIconSlots } from '@dazzxq/td-components/icons';

// Lõi (module core): order mặc định = chỉ số × 10 → 0, 10, 20, 30
TdMenu.define('post-actions', (ctx) => [
  { label: 'Xem bài', icon: 'external', href: `/p/${encodeURIComponent(ctx.postId)}`, newTab: true },
  { label: 'Sửa', onSelect: (c) => openEditor(c.postId) },
  { separator: true },
  { label: 'Xoá', danger: true, onSelect: (c) => deletePost(c.postId) },
]);

// Plugin SEO (module khác, nạp trước hay sau đều được)
const unregister = TdMenu.register('post-actions', [
  {
    label: 'Kiểm tra SEO',
    icon: 'search',
    when: (c) => c.status === 'published',          // chỉ hiện với bài đã xuất bản
    onSelect: (c) => runSeoCheck(c.postId),
  },
], { order: 15, group: 'seo' });                   // 15: nằm giữa "Sửa" và separator; group khác → tự thêm separator

fillIconSlots(document);                           // vẽ icon cho slot data-td-icon trong HTML tĩnh
TdMenu.bindAll();                                  // một lần cho cả trang
```

`ctx.postId` là **chuỗi** `'7'` (lấy từ `data-td-menu-post-id`). Khi plugin bị tắt, gọi `unregister()`.

## 4. Toast: thời lượng riêng, toast dính, vị trí

```js
import { TdToast } from '@dazzxq/td-components/toast';

TdToast.success('Đã lưu bản nháp', 2000);                  // 2 giây
TdToast.error('Mất kết nối. Đang thử lại…', 0);           // dính: đóng bằng click, hoặc Tab tới nút Đóng + Enter
TdToast.MAX_VISIBLE = 3;                                   // tối đa 3 toast cùng lúc
```

Đưa stack xuống giữa đáy màn hình (0.36.0):

```js
TdToast.configure({ placement: 'bottom-center' });   // hoặc { placement } cho từng lần gọi
```

6 token neo cũ (`--td-toast-top` …) vẫn chạy cho site cũ: xem [toast.md › Token vị trí cũ vẫn chạy](../components/toast.md#token-vị-trí-cũ-vẫn-chạy).

Bộ đếm giờ tự tạm dừng khi chuột ở trên stack, focus ở trong, hoặc tab bị ẩn (WCAG 2.2.1), nên đừng đặt thời lượng
quá ngắn cho thông điệp dài.

## 5. Form: lỗi từ server (Laravel 422)

```html
<form id="post-form" action="/api/posts" method="post">
  <td-input-field name="title" label="Tiêu đề" required></td-input-field>
  <td-input-field name="slug" label="Đường dẫn" required></td-input-field>
  <td-input-field id="seo-title" name="seo_title" label="Tiêu đề SEO"></td-input-field>
  <td-button type="submit" variant="primary">Lưu</td-button>
</form>
```

```js
import '@dazzxq/td-components/input-field';
import '@dazzxq/td-components/button';
import { TdFormValidation } from '@dazzxq/td-components/form-validation';
import { TdToast } from '@dazzxq/td-components/toast';

const form = document.querySelector('#post-form');

TdFormValidation.attach(form, {
  rules: {
    slug: (v) => (/^[a-z0-9-]+$/.test(v) ? '' : 'Chỉ dùng chữ thường, số và dấu gạch ngang'),
  },
  onValid: async (event, f) => {
    try {
      const res = await fetch(f.action, { method: 'POST', body: new FormData(f), headers: { Accept: 'application/json' } });
      if (res.status === 422) {
        const { errors } = await res.json();       // { "title": ["…"], "meta.title": ["…"] }
        const r = TdFormValidation.apply(f, errors, { fieldMap: { 'meta.title': 'seo-title' } });
        if (r.unmapped.length) console.warn('Lỗi không gắn được vào field:', r.unmapped);
        return;
      }
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      TdToast.success('Đã lưu');
    } catch (err) {
      TdToast.error('Không lưu được. Vui lòng thử lại.');
    }
  },
});
```

- `apply()` không đổi validity: lỗi server biến mất ngay khi người dùng sửa field đó.
- Khoá có dấu chấm (`meta.title`) cũng tự được thử dưới dạng tên ngoặc (`meta[title]`); `fieldMap` chỉ cần khi tên
  field khác hẳn. Lỗi không map được hiện trong summary.
- `onValid` không được kit bọc lỗi → luôn `try/catch` như trên.

## 6. Chip-input: gợi ý từ API + tạo mục mới

```html
<td-chip-input id="tags" name="tags[]" label="Thẻ" allow-create min-chars="2" max-items="10"></td-chip-input>
```

```js
import '@dazzxq/td-components/chip-input';

const tags = document.querySelector('#tags');

tags.search = async (query, { signal }) => {
  const res = await fetch(`/api/tags?q=${encodeURIComponent(query)}`, { signal });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();                                  // [{ value: 12, label: 'Công nghệ', description: '248 bài' }]
};

tags.create = async (text) => {
  const res = await fetch('/api/tags', { method: 'POST', body: JSON.stringify({ name: text }),
    headers: { 'Content-Type': 'application/json' } });
  if (res.status === 422) { tags.setError('Tên thẻ không hợp lệ'); return null; }   // từ chối
  const tag = await res.json();
  return { value: tag.id, label: tag.name };
};

tags.addEventListener('search-error', (e) => console.warn('Tìm thẻ lỗi', e.detail.query, e.detail.error));
```

Luôn truyền `signal` vào `fetch`: kit huỷ request cũ khi người dùng gõ tiếp, và tự bỏ phản hồi lỗi thời kể cả khi bạn
quên.

## 7. Table: server mode (sắp xếp và phân trang ở server)

Hai hook `onSort({ key, direction })` và `onPageChange(page)` chỉ được gọi khi bảng ở `server-mode`; bạn tải một trang rồi gán
`total-items` (bắt buộc) trước `data`. Công thức đầy đủ (HTML, `load()`, `setLoading`, khác biệt so với chế độ client):
[Table › Chế độ server](../components/table.md#2-chế-độ-server-mỗi-lần-chỉ-đưa-một-trang).

## 8. Nhãn tiếng Anh cho một site

Nhãn mặc định là tiếng Việt. Công thức module `i18n-en.js` (nạp **một lần**, trước khi component đầu tiên render, bằng `Object.assign`)
nằm ở [extending.md › Dịch nhãn](../customization/extending.md#dịch-nhãn-sang-ngôn-ngữ-khác), kèm danh sách các object nhãn thường gặp (và những chữ
**không** dịch được).
