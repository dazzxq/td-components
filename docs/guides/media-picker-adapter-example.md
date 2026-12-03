[Tài liệu](../README.md) › [Hướng dẫn](README.md) › Media picker: ví dụ adapter `fetch`

<a id="media-picker-adapter-example"></a>
# Media picker: ví dụ adapter `fetch`

Adapter mẫu dùng `fetch` để nối picker với backend của site. Hợp đồng đầy đủ: [Media picker › Hợp đồng adapter](../components/media-picker.md#hợp-đồng-adapter).

<a id="media-picker-vi-du-adapter-fetch"></a>
## Ví dụ adapter `fetch` (code của app, không phải API kit)

Đây là **một ví dụ** cho backend trả envelope `{ data, meta }` và lỗi `{ message, code, errors }` (kiểu Laravel). Site
khác envelope thì sửa hàm map — kit không bao giờ đoán envelope. Giữ adapter trong code của site.

```js
// /assets/app/media-adapter.js — CODE CỦA SITE
const CSRF = document.querySelector('meta[name="csrf-token"]')?.content ?? '';
const CODES = { 401: 'unauthorized', 403: 'forbidden', 404: 'not-found', 409: 'conflict', 422: 'validation', 429: 'rate-limited' };

async function call(path, { method = 'GET', body, signal } = {}) {
  let res;
  try {
    res = await fetch(path, {
      method, signal, credentials: 'same-origin',
      headers: { Accept: 'application/json', 'X-CSRF-TOKEN': CSRF, ...(body && !(body instanceof FormData) ? { 'Content-Type': 'application/json' } : {}) },
      body: body instanceof FormData ? body : body && JSON.stringify(body),
    });
  } catch (e) {
    if (e.name === 'AbortError') throw e;                   // abort → để kit im lặng
    throw Object.assign(new Error(String(e)), { code: 'network', userMessage: 'Mất kết nối, thử lại sau.' });
  }
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw Object.assign(new Error(`HTTP ${res.status}`), {
      code: CODES[res.status] ?? 'server',
      userMessage: res.status < 500 && typeof json.message === 'string' ? json.message : undefined, // server đã viết chữ an toàn
      fieldErrors: res.status === 422 ? json.errors : undefined,  // { license: ['…'], url: ['…'] }
    });
  }
  return json;
}

const toAsset = (d) => ({
  id: String(d.id), version: d.updated_at, kind: d.kind, status: d.status,
  name: d.original_name, mimeType: d.mime, byteSize: d.size, width: d.width, height: d.height,
  createdAt: d.created_at, uploadedByLabel: d.uploader?.name,
  urls: { thumbnail: d.thumb_url, preview: d.preview_url },
  defaultAltText: d.alt ?? '', metadata: d.meta ?? {},
  capabilities: { editMetadata: d.can_edit, delete: d.can_delete },
});
const toUpload = ({ data, dedup }) => ({
  asset: toAsset(data),
  deduplication: dedup?.reused ? { outcome: 'exact-reused', matchedAssetId: String(data.id) } : { outcome: 'created' },
});

export const mediaAdapter = {
  async list({ query, filters, cursor, limit, kinds, signal }) {
    const qs = new URLSearchParams({ q: query, limit: String(limit) });
    if (cursor) qs.set('cursor', cursor);
    for (const k of kinds ?? []) qs.append('kind[]', k);
    for (const [key, v] of Object.entries(filters)) for (const x of [].concat(v)) qs.append(`f[${key}][]`, String(x));
    const { data, meta } = await call(`/admin/api/media?${qs}`, { signal });
    return { items: data.map(toAsset), nextCursor: meta.next_cursor ?? null, total: meta.total };
  },
  async get(id, { signal }) {
    return toAsset((await call(`/admin/api/media/${encodeURIComponent(id)}`, { signal })).data);
  },
  async facets({ signal }) {
    return (await call('/admin/api/media/facets', { signal })).data;   // server trả sẵn FacetDescriptor[]
  },
  async upload(file, { fields, signal, onProgress }) {
    const body = new FormData();
    body.append('file', file);
    for (const [k, v] of Object.entries(fields)) body.append(k, v == null ? '' : String(v));
    onProgress({ percent: 0 });                 // fetch không có tiến độ upload; cần % thật thì dùng XMLHttpRequest
    const json = await call('/admin/api/media', { method: 'POST', body, signal });
    onProgress({ percent: 100 });
    return toUpload(json);
  },
  // Server PHẢI chặn SSRF (xem checklist "Trách nhiệm của server khi tải từ URL").
  async uploadFromUrl(url, { fields, signal }) {
    return toUpload(await call('/admin/api/media/import-url', { method: 'POST', body: { url, ...fields }, signal }));
  },
  async update(id, { fields, version }, { signal }) {
    const { data } = await call(`/admin/api/media/${encodeURIComponent(id)}`,
      { method: 'PATCH', body: { ...fields, version }, signal });
    return toAsset(data);
  },
  // Server kiểm quyền + usage; đang dùng → 200 { status: 'blocked', usage_count, usages: [{ id, label, kind, url }] }.
  async delete(id, { signal }) {
    const r = await call(`/admin/api/media/${encodeURIComponent(id)}`, { method: 'DELETE', signal });
    if (r.status === 'blocked') {
      return { status: 'blocked', reason: 'in-use', usageCount: r.usage_count,
        usages: r.usages.map((u) => ({ id: String(u.id), label: u.label, kind: u.kind, href: u.url })), truncated: r.truncated };
    }
    return { status: 'deleted', id };
  },
  // Server trả URL ký ngắn hạn kèm Content-Disposition: attachment.
  async download(id, { signal }) {
    const { data } = await call(`/admin/api/media/${encodeURIComponent(id)}/download`, { signal });
    return { url: data.url, filename: data.filename, expiresAt: data.expires_at };
  },
};
```

Ghi nhớ khi viết adapter:

- Luôn truyền `signal` vào `fetch` (và rethrow `AbortError` nguyên dạng).
- `userMessage` phải là chữ **đã duyệt** cho người dùng; đừng gán `error.message` của server 500 hay của host từ xa vào đó.
- Server vẫn kiểm quyền cho từng request — adapter chạy trong trình duyệt, ai cũng sửa được.
- `capabilities` per-asset chỉ để ẩn nút; `PATCH` / `DELETE` vẫn phải trả 403 nếu không có quyền.
