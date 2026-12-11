[Tài liệu](../README.md) › [Hướng dẫn](README.md) › Tên class của kit

# Kiểm tra va chạm tên class với CSS của site

Kit không dùng Shadow DOM, nên mọi class mà `td.css` định nghĩa (`td-btn`, `td-field`, `td-icon`, `td-card`, `td-pagination`…) cùng không gian tên với CSS của site. Nếu CSS của site cũng có một selector trùng tên, hai bên sẽ đè lên nhau.

Từ bản kế tiếp kit phát hành **danh sách đầy đủ tên class** mà `td.css` định nghĩa dưới dạng file JSON sinh tự động, để site tự kiểm tra:

- file: `td-classes.json` (cạnh `td.css`), import qua `@dazzxq/td-components/classes.json`;
- dạng: `{ "$comment": "…", "classes": ["td-alert", "td-btn", …] }`, mảng đã sắp xếp, không trùng, **không** có dấu chấm đầu;
- lấy từ selector trong `td.css` (kể cả bên trong `:is()` / `:where()` / `:not()` / `:has()`); bỏ qua comment, chuỗi, `url()`, và số như `.5`;
- sinh bởi `npm run build:classes`, cổng `npm run check:classes` báo lỗi khi file lệch `td.css`.

## Ví dụ: tìm class của kit trong CSS của site

```js
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const { classes } = createRequire(import.meta.url)('@dazzxq/td-components/classes.json');
const css = readFileSync('site.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const hits = classes.filter((c) => new RegExp(`\\.${c}(?![\\w-])`).test(css));
console.log(hits.length ? `Trùng với kit: ${hits.join(', ')}` : 'Không trùng.');
process.exitCode = hits.length ? 1 : 0;
```

Ví dụ này khớp theo regex nên đủ cho một cổng CI đơn giản; nếu site cần chính xác hơn (bỏ qua chuỗi, `url()`) hãy dùng một bộ phân tích CSS.

Cách xử lý khi trùng: đổi tên class phía site (khuyến nghị), hoặc bọc rule của site trong một `@layer` đặt trước `td.component` để rule của kit thắng. Xem [Tuỳ biến style](../customization/styling.md).
