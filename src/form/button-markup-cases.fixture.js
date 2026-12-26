// v0.164.0 (garagesale): tdButton() (src/form/button-markup.js) = native PHP td_button() for the overlapping options.
// [label, tdButton opts, the exact td_button() markup] — test/php/td-v164-button-markup.test.js asserts PHP prints it
// (opts mapped iconPosition → icon_position, ariaLabel → aria_label, element => false); src/form/td-v164-button-markup.test.js
// (node) and src/form/td-v164-button-markup.engines.browser-test.js assert tdButton() builds the same tree.

// Extra class tokens use the fd- prefix (no-tailwind.test.js allows only td- / sb- / fd- class strings in src/).

/** The hidden shared spinner + the closing tag every case ends with. */
const END = '<span class="td-btn__spinner td-spinner td-spinner--sm" aria-hidden="true" hidden><svg class="td-spinner__svg" viewBox="0 0 50 50" aria-hidden="true" focusable="false"><circle class="td-spinner__track" cx="25" cy="25" r="20"></circle><circle class="td-spinner__arc" cx="25" cy="25" r="20"></circle></svg></span></button>';

export const BUTTON_MARKUP_CASES = [
  ["Lưu", {},
    '<button class="td-btn td-btn--secondary td-btn--md" type="button"><span class="td-btn__label">Lưu</span>' + END],
  ["Lưu", {variant: "primary", size: "lg", type: "submit"},
    '<button class="td-btn td-btn--primary td-btn--lg" type="submit"><span class="td-btn__label">Lưu</span>' + END],
  ["Xoá", {variant: "danger", size: "xs", icon: "trash", id: "del-1", class: "fd-extra bad!tok"},
    '<button class="td-btn td-btn--danger td-btn--sm fd-extra" type="button" id="del-1"><span class="td-btn__icon" aria-hidden="true"><svg class="td-icon td-icon--s" data-icon="trash" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M10 11v6"/><path d="M14 11v6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M3 6h18"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg></span><span class="td-btn__label">Xoá</span>' + END],
  ["Tiếp", {variant: "ghost", size: "sm", icon: "check", iconPosition: "right"},
    '<button class="td-btn td-btn--ghost td-btn--sm" type="button"><span class="td-btn__label">Tiếp</span><span class="td-btn__icon" aria-hidden="true"><svg class="td-icon td-icon--s" data-icon="check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M20 6 9 17l-5-5"/></svg></span>' + END],
  ["", {variant: "plain", icon: "close", ariaLabel: "Đóng"},
    '<button class="td-btn td-btn--plain td-btn--md" type="button" aria-label="Đóng"><span class="td-btn__icon" aria-hidden="true"><svg class="td-icon td-icon--s" data-icon="close" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg></span>' + END],
  ["<b>&\"q'", {variant: "bogus", size: "huge", type: "reset", disabled: true},
    '<button class="td-btn td-btn--secondary td-btn--md" type="reset" disabled><span class="td-btn__label">&lt;b&gt;&amp;&quot;q&#039;</span>' + END],
  ["A", {icon: "no-such-icon"},
    '<button class="td-btn td-btn--secondary td-btn--md" type="button"><span class="td-btn__label">A</span>' + END],
  ["A", {class: ["fd-a", "1bad", "fd-b"], icon: "x"},
    '<button class="td-btn td-btn--secondary td-btn--md fd-a fd-b" type="button"><span class="td-btn__icon" aria-hidden="true"><svg class="td-icon td-icon--s" data-icon="close" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg></span><span class="td-btn__label">A</span>' + END],
  ["Gửi", {variant: "success", type: "nope", id: "send", ariaLabel: "Gửi biểu mẫu", disabled: true, icon: "check"},
    '<button class="td-btn td-btn--success td-btn--md" type="button" id="send" disabled aria-label="Gửi biểu mẫu"><span class="td-btn__icon" aria-hidden="true"><svg class="td-icon td-icon--s" data-icon="check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M20 6 9 17l-5-5"/></svg></span><span class="td-btn__label">Gửi</span>' + END],
];

/** tdButton opts → td_button options (native mode). */
export function phpButtonOpts(o) {
  const p = { element: false };
  for (const [k, v] of Object.entries(o)) p[k === 'iconPosition' ? 'icon_position' : k === 'ariaLabel' ? 'aria_label' : k] = v;
  return p;
}
