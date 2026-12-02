import { escapeHtml } from '../utils/escape.js';
import './td-color-panel.js';
import '../styles/story-layout.css';

export default {
  title: 'Form/Color panel',
  tags: ['autodocs'],
  argTypes: {
    label: { control: 'text' },
    value: { control: 'text' },
    allowClear: { control: 'boolean' },
  },
};

const esc = (v) => escapeHtml(String(v ?? ''));

/** The panel alone: 16 default swatches + "Xoá màu"; each pick is logged ({ value, id, label }). */
export const Default = {
  render: (args) => `<div class="sb-stack">
    <td-color-panel label="${esc(args.label)}" value="${esc(args.value)}"${args.allowClear ? '' : ' allow-clear="false"'}></td-color-panel>
    <p class="sb-note" data-out>pick: —</p></div>`,
  args: { label: 'Màu chữ', value: '#ef4444', allowClear: true },
  play: ({ canvasElement }) => {
    const out = canvasElement.querySelector('[data-out]');
    canvasElement.querySelector('td-color-panel').addEventListener('pick', (e) => {
      out.textContent = `pick: ${JSON.stringify(e.detail)}`;
    });
  },
};

/**
 * Inside a popover the SITE owns (dcms2 rich-text toolbar): site tokens as presets ({ value, label, id }); open →
 * value = the current colour + focus(); pick → apply + close; Escape bubbles from the panel to the popover, which closes.
 */
export const InSitePopover = {
  render: () => `<div class="sb-stack">
    <div><button type="button" class="td-btn td-btn--secondary td-btn--sm" data-open aria-expanded="false" aria-haspopup="dialog">Màu chữ</button>
      <span data-sample>Văn bản mẫu</span></div>
    <div class="td-glass-surface td-glass-surface--strong sb-popover" role="dialog" aria-label="Màu chữ" data-pop hidden>
      <td-color-panel label="Màu chữ"></td-color-panel></div>
    <p class="sb-note" data-out>—</p></div>`,
  play: ({ canvasElement }) => {
    const btn = canvasElement.querySelector('[data-open]');
    const pop = canvasElement.querySelector('[data-pop]');
    const panel = pop.querySelector('td-color-panel');
    const sample = canvasElement.querySelector('[data-sample]');
    const out = canvasElement.querySelector('[data-out]');
    let current = '';
    panel.presets = [
      { value: '#b3261e', label: 'Đỏ thương hiệu', id: 'brand.red' },
      { value: '#1f2937', label: 'Chữ chính', id: 'text.primary' },
      { value: '#6b7280', label: 'Chữ phụ', id: 'text.muted' },
      { value: '#1d4ed8', label: 'Liên kết', id: 'link' },
    ];
    const close = () => { pop.hidden = true; btn.setAttribute('aria-expanded', 'false'); btn.focus(); };
    btn.addEventListener('click', () => {
      if (!pop.hidden) { close(); return; }
      pop.hidden = false;
      btn.setAttribute('aria-expanded', 'true');
      panel.value = current;
      panel.focus();
    });
    pop.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); close(); } });
    panel.addEventListener('pick', (e) => {
      current = e.detail.value;
      sample.style.color = current; // CSSOM (a validated #rrggbb or '')
      out.textContent = `pick: ${JSON.stringify(e.detail)}`;
      close();
    });
  },
};
