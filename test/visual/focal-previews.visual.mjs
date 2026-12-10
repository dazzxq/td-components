#!/usr/bin/env node
/**
 * Visual gate — the focal crop dialog's ratio previews (v0.144.0): TdCropper.openDialog({ mode: 'focal', focalPreviews })
 * with three frames (16:9 / 4:5 / 3:2) at a fixed focal point, light and dark, 1280 x 900. Same reference platform /
 * compare rules as media-picker.visual.mjs (Chromium on the pinned Playwright image only; elsewhere a skip).
 * Baselines: the "update visual baselines" workflow (never commit PNGs from another platform).
 */
import { ORIGIN, FREEZE_CSS, startGate, newPage, settle, check, failures, finish } from './lib.mjs';

const { browser, version } = await startGate('test/visual/focal-previews.visual.mjs');

const PAGE = (theme) => `<!doctype html><html lang="vi"${theme ? ` data-td-theme="${theme}"` : ''}><head><meta charset="utf-8">
<link rel="stylesheet" href="${ORIGIN}/td.css">
<style>${FREEZE_CSS} body { background: var(--td-color-bg); }</style>
<script type="module">
  const { TdCropper } = await import('${ORIGIN}/src/form/td-cropper.js');
  window.TdCropper = TdCropper;
  window.__ready = true;
</script>
</head><body><main></main></body></html>`;

const SHOTS = [
  { name: 'focal-previews-light', theme: null, ctx: { colorScheme: 'light' } },
  { name: 'focal-previews-dark', theme: 'dark', ctx: { colorScheme: 'dark' } },
];

try {
  for (const { name, theme, ctx } of SHOTS) {
    const { page, context } = await newPage(browser, { width: 1280, height: 900 }, PAGE(theme), ctx);
    try {
      await page.evaluate((origin) => {
        window.TdCropper.openDialog({
          src: origin + '/test/fixtures/crop-16x9.svg', naturalWidth: 1600, naturalHeight: 900, alt: 'Ảnh mẫu 16:9',
          mode: 'focal', focalPoint: { x: 0.3, y: 0.4 }, title: 'Chọn điểm trọng tâm',
          focalPreviews: [{ label: '16:9', ratio: 16 / 9 }, { label: '4:5', ratio: 0.8 }, { label: '3:2', ratio: 1.5 }],
        });
      }, ORIGIN);
      await page.locator('.td-crop-dialog[data-state="open"] td-cropper[data-state="ready"]').waitFor({ state: 'visible' });
      await page.locator('.td-crop-dialog__preview-canvas').first().waitFor({ state: 'visible' });
      await settle(page);
      await check(name, await page.screenshot({ animations: 'disabled', caret: 'hide' }));
    } catch (e) {
      failures.push(`${name}: could not render — ${e.message.split('\n')[0]}`);
    } finally {
      await context.close();
    }
  }
} finally {
  await browser.close();
}

finish(version);
