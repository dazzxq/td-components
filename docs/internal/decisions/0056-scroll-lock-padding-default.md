# ADR 0056 — Khoá cuộn mặc định bằng cách đệm; thang z-index lớp nổi +10000

Trạng thái: **chấp nhận** — 2026-12-12 (v0.150.0). Owner uỷ quyền quyết 12/12 (hỗ trợ yêu cầu dcms2); plan
v0.150.0-dcms2-frontsite-gaps được Codex duyệt.
Liên quan: [ADR 0055](0055-css-per-component.md), [Modal › khoá cuộn](../../components/modal.md#tuỳ-biến-giao-diện),
[Token › Z-index](../../reference/tokens.md#z-index), guide [Trang public](../../guides/public-site.md).

## Bối cảnh

dcms2 (trang public, thanh cuộn cổ điển ~15px trên Windows / macOS "luôn hiện") báo bốn điểm của khoá cuộn bản 0.149:
(a) mặc định giữ rãnh (`scrollbar-gutter: stable` inline) để lại một vệt cạnh phải dưới lớp phủ; (b) `.td-modal` lùi
mép phải theo `--td-scroll-lock-gap` nên trên cách đệm lớp phủ không phủ kín; (c) màu rãnh bị tô cả khi không có rãnh;
(d) toast nhích khi thanh cuộn biến mất. Ngoài ra lớp nổi (300 … 510) nằm dưới header cố định thường gặp (999 / 9999),
dcms2 phải tự cộng +10000 trong `bridge.css`.

## Quyết định

**Q1. Mặc định = cách đệm.** Lease đầu tiên đo bề rộng thanh cuộn; host không có `scrollbar-gutter: stable` thì đặt
`overflow: hidden` + `padding-inline-end` cộng bề rộng + `--td-scroll-lock-gap` trên `<html>`. Lớp phủ full-bleed
(`.td-modal` `inset: 0`), không tô màu rãnh. `.td-toast-root` và `.td-scroll-top` cộng gap nên không nhích.

**Q2. Host tự giữ rãnh thì tôn trọng.** `scrollbar-gutter: stable` (CSS của site) → chỉ `overflow: hidden`, không đệm, chỉ
tô màu rãnh ở đường này (và opt-in). Rãnh không giữ được (Chromium + `::-webkit-scrollbar` tuỳ biến) → cách đệm.

**Q3. Cách cũ là opt-in.** `--td-scroll-lock-strategy: gutter` (token CSS site đặt, đọc một lần ở lease đầu; CSP-safe) →
đúng code 0.149. Token không khai báo trong `td.css`.

**Q4. z-index lớp nổi +10000, giữ thứ tự** (overlay 10300 … tooltip 10510); `LAYERS` trong `src/utils/layers.js` phản
chiếu. `--td-z-dropdown` (dự trữ) và `--td-z-sticky` (trong trang) không đổi.

## Hệ quả

- Site dựa vào rãnh giữ lại (ví dụ phần tử fixed neo `right: 0` mong không bị phủ) đặt opt-in ở Q3.
- Phần tử fixed neo mép phải của site muốn đứng yên khi khoá cộng `var(--td-scroll-lock-gap, 0px)`.
- Đánh đổi đã chấp nhận: trên cách đệm, dialog của modal đang đóng dịch tối đa nửa bề rộng thanh cuộn trong 150 ms
  fade (lease nhả lúc bắt đầu thoát).
- Site đã tự cộng bộ z-index nên bỏ ghi đè. Golden token + baseline CSP ghi lại có chủ đích (chỉ `z-index`).
