import { escapeHtml } from '../utils/escape.js';
import { tdIcon } from '../icons/td-icon.js';
import '../form/td-action-button.js';
import './td-toolbar.js';
import '../styles/story-layout.css';

export default {
  title: 'Display/Toolbar',
  tags: ['autodocs'],
  argTypes: {
    label: { control: 'text' },
  },
};

const esc = (v) => escapeHtml(String(v ?? ''));

/** an action button; the icon comes from the registry (a letter when the registry has none) */
const tool = (id, text, icon, pressed) => `<button type="button" class="td-btn td-btn--action td-btn--action-sm"
  data-tool="${id}" aria-label="${esc(text)}" data-tooltip="${esc(text)}"${pressed == null ? '' : ` aria-pressed="${pressed}"`}
  data-icon="${icon}"><span class="td-btn__icon">${esc(text.charAt(0))}</span></button>`;

const MARKUP = (label) => `
  <td-toolbar label="${esc(label)}">
    <div class="td-toolbar__group" role="group" aria-label="Kiểu chữ">
      ${tool('bold', 'Đậm', 'bold', 'true')}${tool('italic', 'Nghiêng', 'italic', 'false')}${tool('underline', 'Gạch chân', 'underline', 'false')}
    </div>
    <span class="td-toolbar__sep"></span>
    <div class="td-toolbar__group" role="group" aria-label="Căn lề">
      ${tool('left', 'Căn trái', 'align-left', 'true')}${tool('center', 'Căn giữa', 'align-center', 'false')}${tool('right', 'Căn phải', 'align-right', 'false')}
    </div>
    <span class="td-toolbar__sep"></span>
    <td-action-button icon="link" label="Liên kết" size="sm"></td-action-button>
    ${tool('undo', 'Hoàn tác', 'undo-2')}
  </td-toolbar>`;

/** swaps the letter for a registry icon (CSP-safe DOM, never an SVG string) */
function icons(wrap) {
  for (const b of wrap.querySelectorAll('[data-icon]')) {
    const svg = tdIcon(b.dataset.icon);
    if (svg) b.querySelector('.td-btn__icon').replaceChildren(svg);
  }
}

/** demo state: bold / italic / underline toggle; the alignment group is single-choice (the site owns aria-pressed) */
function wire(wrap) {
  wrap.addEventListener('click', (e) => {
    const b = e.target.closest('[data-tool][aria-pressed]');
    if (!b) return;
    const group = b.closest('[aria-label="Căn lề"]');
    if (group) {
      for (const o of group.querySelectorAll('[aria-pressed]')) o.setAttribute('aria-pressed', o === b ? 'true' : 'false');
    } else {
      b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') === 'true' ? 'false' : 'true');
    }
  });
}

/** A rich-text style toolbar: ONE Tab stop, ←/→ / Home / End between the tools; the site flips aria-pressed. */
export const Default = {
  args: { label: 'Định dạng' },
  render: (args) => {
    const wrap = document.createElement('div');
    wrap.innerHTML = MARKUP(args.label);
    icons(wrap);
    wire(wrap);
    return wrap;
  },
};

/** Narrow: the row wraps onto more lines (no overflow menu); each group wraps as one unit while it fits. */
export const Narrow = {
  args: { label: 'Định dạng' },
  render: (args) => {
    const wrap = document.createElement('div');
    wrap.innerHTML = MARKUP(args.label);
    wrap.style.maxInlineSize = '180px';
    icons(wrap);
    wire(wrap);
    return wrap;
  },
};
