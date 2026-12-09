import { escapeHtml } from '../utils/escape.js';
import './td-chip-input.js';
import { TdModal } from '../feedback/td-modal.js';
import '../styles/story-layout.css';

const TAGS = [
  { value: 'php', label: 'PHP' },
  { value: 'laravel', label: 'Laravel', description: 'Framework PHP' },
  { value: 'js', label: 'JavaScript' },
  { value: 'ts', label: 'TypeScript' },
  { value: 'vue', label: 'Vue' },
  { value: 'css', label: 'CSS' },
  { value: 'wp', label: 'WordPress' },
  { value: 'vn', label: 'Tiếng Việt' },
];

const AUTHORS = [
  { value: 'a1', label: 'Nguyễn Văn An', description: 'Biên tập viên' },
  { value: 'a2', label: 'Trần Thị Bình', description: 'Phóng viên' },
  { value: 'a3', label: 'Lê Hoàng Cường', description: 'Cộng tác viên' },
  { value: 'a4', label: 'Phạm Thu Dung', description: 'Phóng viên ảnh' },
  { value: 'a5', label: 'Đỗ Minh Đức', description: 'Biên tập viên' },
];

const attr = (name, v) => (v === undefined || v === null || v === '' ? '' : ` ${name}="${escapeHtml(String(v))}"`);
const flag = (name, v) => (v ? ` ${name}` : '');
const fold = (s) => String(s).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/đ/g, 'd');

let seq = 0;
/** Properties (options, search, create…) are JS: set them once the story markup is in the DOM. */
function withProps(id, fn) {
  setTimeout(() => {
    const el = document.getElementById(id);
    if (el) fn(el);
  }, 0);
}

/**
 * Fake async provider: ~600 ms latency, honours the AbortSignal (like fetch), and fails on the query "lỗi" so the
 * error state can be tried.
 */
function fakeAuthorSearch(query, { signal }) {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => {
      if (fold(query).includes('loi')) {
        reject(new Error('Máy chủ lỗi (giả lập)'));
        return;
      }
      const q = fold(query);
      resolve(AUTHORS.filter((a) => fold(a.label).includes(q)));
    }, 600);
    signal.addEventListener('abort', () => {
      clearTimeout(t);
      reject(new DOMException('Đã huỷ', 'AbortError'));
    });
  });
}

export default {
  title: 'Form/Chip Input',
  tags: ['autodocs'],
  argTypes: {
    label: { control: 'text' },
    placeholder: { control: 'text' },
    'allow-create': { control: 'boolean' },
    'show-on-focus': { control: 'boolean' },
    'max-items': { control: 'number' },
    'min-chars': { control: 'number' },
    required: { control: 'boolean' },
    disabled: { control: 'boolean' },
    'error-text': { control: 'text' },
    'backspace-arm': { control: 'boolean' },
  },
};

export const Tags = {
  render: (args) => {
    const id = `ci-${++seq}`;
    withProps(id, (el) => { el.options = TAGS; });
    return `<div class="sb-stack"><td-chip-input id="${id}" name="tags[]"${attr('label', args.label)}`
      + `${attr('placeholder', args.placeholder)}${flag('allow-create', args['allow-create'])}`
      + `${flag('show-on-focus', args['show-on-focus'])}${attr('max-items', args['max-items'])}${attr('min-chars', args['min-chars'])}`
      + `${flag('required', args.required)}${flag('disabled', args.disabled)}${attr('error-text', args['error-text'])}`
      + `${flag('backspace-arm', args['backspace-arm'])}`
      + ' value=\'["php","laravel"]\'></td-chip-input>'
      + '<p class="sb-note">Gõ để lọc (không dấu cũng được), ↓/↑ chọn, Enter thêm, Esc đóng / xoá chữ. '
      + 'Backspace hoặc ← ở đầu ô → vào các thẻ; ←/→/Home/End di chuyển, Delete xoá. '
      + 'Bật backspace-arm: ô rỗng, Backspace lần đầu đánh dấu thẻ cuối (nút x đỏ), lần hai mới xoá.</p></div>';
  },
  args: {
    label: 'Từ khóa', placeholder: 'Nhập từ khóa…', 'allow-create': true, 'show-on-focus': false, 'max-items': '',
    'min-chars': 1, required: false, disabled: false, 'error-text': '', 'backspace-arm': false,
  },
};

export const AsyncAuthors = {
  render: () => {
    const id = `ci-${++seq}`;
    withProps(id, (el) => {
      el.search = fakeAuthorSearch;
      // Server-side create (giả lập): returns the stored item, or null to decline.
      el.create = (text) => new Promise((resolve) => {
        setTimeout(() => resolve(text.length < 3 ? null : { value: `new-${Date.now()}`, label: text, description: 'Tác giả mới' }), 400);
      });
      el.renderOption = (item) => {
        const wrap = document.createElement('span');
        const name = document.createElement('span');
        name.textContent = item.label;
        const role = document.createElement('small');
        role.className = 'td-chip-input__option-desc';
        role.textContent = item.description || '';
        wrap.append(name, document.createTextNode(' · '), role);
        return wrap;
      };
      el.addEventListener('search-error', (e) => {
        const note = document.getElementById(`${id}-log`);
        if (note) note.textContent = `search-error: ${e.detail.error.message}`;
      });
    });
    return `<div class="sb-stack"><td-chip-input id="${id}" name="authors[]" label="Tác giả" placeholder="Tìm tác giả…"`
      + ' allow-create show-on-focus search-delay="300"></td-chip-input>'
      + `<p class="sb-note" id="${id}-log">Tìm kiếm giả lập trễ 600 ms (gõ "lỗi" để thử trạng thái lỗi). `
      + 'Phản hồi cũ bị bỏ qua (AbortController + số thứ tự).</p></div>';
  },
};

export const MaxItems = {
  render: () => {
    const id = `ci-${++seq}`;
    withProps(id, (el) => { el.options = TAGS; });
    return `<div class="sb-stack"><td-chip-input id="${id}" label="Tối đa 3 thẻ" max-items="3"`
      + ' value=\'["php","js"]\'></td-chip-input>'
      + '<p class="sb-note">Đạt giới hạn: ô vẫn focus được, không mở gợi ý, trình đọc màn hình được thông báo.</p></div>';
  },
};

export const WithError = {
  render: () => {
    const id = `ci-${++seq}`;
    withProps(id, (el) => { el.options = TAGS; });
    return `<div class="sb-stack"><td-chip-input id="${id}" label="Từ khóa" required`
      + ' error-text="Vui lòng thêm ít nhất một từ khóa"></td-chip-input></div>';
  },
};

export const Disabled = {
  render: () => {
    const id = `ci-${++seq}`;
    withProps(id, (el) => { el.options = TAGS; });
    return `<div class="sb-stack"><td-chip-input id="${id}" label="Từ khóa" disabled value='["php","vue"]'></td-chip-input></div>`;
  },
};

export const InAForm = {
  render: () => {
    const id = `ci-${++seq}`;
    withProps(id, (el) => {
      el.options = TAGS;
      const form = el.closest('form');
      const out = document.getElementById(`${id}-out`);
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        if (!form.reportValidity()) return;
        out.textContent = `tags[] = ${JSON.stringify(new FormData(form).getAll('tags[]'))}`;
      });
    });
    return `<form class="sb-stack"><td-chip-input id="${id}" name="tags[]" label="Từ khóa" required allow-create`
      + ' value=\'["css"]\'></td-chip-input>'
      + '<div class="sb-row"><button type="submit">Gửi</button><button type="reset">Đặt lại</button></div>'
      + `<p class="sb-note" id="${id}-out">Mỗi mục là một giá trị FormData dưới cùng tên (PHP: tags[]).</p></form>`;
  },
};

export const InAModal = {
  render: () => {
    const id = `ci-open-${++seq}`;
    withProps(id, (btn) => {
      btn.addEventListener('click', () => {
        const el = document.createElement('td-chip-input');
        el.setAttribute('label', 'Từ khóa');
        el.setAttribute('allow-create', '');
        el.options = TAGS;
        TdModal.show({ title: 'Gắn thẻ bài viết', body: el, actions: [{ label: 'Xong', variant: 'primary' }] });
      });
    });
    return `<div class="sb-stack"><button type="button" id="${id}">Mở hộp thoại</button>`
      + '<p class="sb-note">Gợi ý nổi trên hộp thoại (LAYERS.popover; popup giữ bề mặt của nó, dialog nền đặc); '
      + 'Esc chỉ đóng gợi ý trước.</p></div>';
  },
};

const ROLES = [
  { value: 'admin', label: 'Quản trị', description: 'Toàn quyền' },
  { value: 'editor', label: 'Biên tập viên' },
  { value: 'author', label: 'Tác giả' },
  { value: 'viewer', label: 'Người xem' },
  { value: 'owner', label: 'Chủ sở hữu', disabled: true },
];
const CITIES = [
  { label: 'Miền Bắc', options: [{ value: 'hn', label: 'Hà Nội' }, { value: 'hp', label: 'Hải Phòng' }] },
  { label: 'Miền Trung', options: [{ value: 'dn', label: 'Đà Nẵng' }, { value: 'hue', label: 'Huế' }] },
  { label: 'Miền Nam (chưa mở)', disabled: true, options: [{ value: 'hcm', label: 'TP Hồ Chí Minh' }] },
];

/** v0.28.0: selection-only multi-select — rows toggle (Enter / click), ✓ on selected rows, select-all, max-items. */
export const MultiSelect = {
  render: () => {
    const a = `ci-ms-${++seq}`;
    const b = `ci-ms-${++seq}`;
    withProps(a, (el) => { el.options = ROLES; });
    withProps(b, (el) => { el.options = CITIES; });
    return '<div class="sb-stack">'
      + `<td-chip-input id="${a}" name="roles[]" label="Vai trò" placeholder="Lọc vai trò…" selection-only select-all`
      + ' show-on-focus min-chars="0" value=\'["editor"]\'></td-chip-input>'
      + `<td-chip-input id="${b}" name="cities[]" label="Thành phố (tối đa 2)" selection-only select-all max-items="2"`
      + ' show-on-focus min-chars="0"></td-chip-input>'
      + '<p class="sb-note">Chữ gõ chỉ để lọc; Enter / click lật chọn mục đang trỏ, popup giữ mở; Space là dấu cách. '
      + 'Khi đầy, mục chưa chọn bị khoá; mục đã chọn luôn bỏ chọn được.</p></div>';
  },
};

/** v0.28.0: progressive enhancement of a native <select multiple> (also what PHP td_multiselect element mode prints). */
export const FromSelectMultiple = {
  render: () => {
    const id = `ci-sel-${++seq}`;
    withProps(`${id}-form`, (form) => {
      const out = form.querySelector('.sb-note');
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        out.textContent = `cities[] = ${JSON.stringify(new FormData(form).getAll('cities[]'))}`;
      });
    });
    return `<form class="sb-stack" id="${id}-form"><label for="${id}">Thành phố</label>`
      + `<td-chip-input select-all><select multiple id="${id}" name="cities[]" required>`
      + '<optgroup label="Miền Bắc"><option value="hn" selected>Hà Nội</option><option value="hp">Hải Phòng</option></optgroup>'
      + '<optgroup label="Miền Trung"><option value="dn">Đà Nẵng</option><option value="hue" data-description="Cố đô">Huế</option></optgroup>'
      + '<optgroup label="Miền Nam" disabled><option value="hcm">TP Hồ Chí Minh</option></optgroup>'
      + '</select></td-chip-input>'
      + '<div class="sb-row"><button type="submit">Gửi</button><button type="reset">Đặt lại</button></div>'
      + '<p class="sb-note">Không JS: select multiple gốc. Có JS: chip + lọc + nhóm; Đặt lại về các option selected gốc.</p></form>';
  },
};

const COLORS = [
  { value: 'den', label: 'Titan đen', swatch: '#3b3b3d' },
  { value: 'trang', label: 'Titan trắng', swatch: '#f4f4f2' },
  { value: 'sa', label: 'Titan sa mạc', swatch: 'rgb(191, 160, 126)' },
  { value: 'xanh', label: 'Xanh dương', swatch: '#1d4ed8' },
  { value: 'khac', label: 'Màu khác (không chấm)' },
];

export const MauSanPham = {
  name: 'Màu sản phẩm',
  render: () => {
    const a = `ci-color-${++seq}`;
    const b = `ci-color-${++seq}`;
    withProps(a, (el) => { el.options = COLORS; el.value = [COLORS[0], COLORS[2]]; });
    withProps(b, (el) => { el.options = COLORS; });
    return '<div class="sb-stack">'
      + `<td-chip-input id="${a}" label="Màu sắc (chip)" placeholder="Thêm màu…" show-on-focus min-chars="0"></td-chip-input>`
      + `<td-chip-input id="${b}" name="colors[]" label="Màu sắc (multi-select)" selection-only select-all show-on-focus min-chars="0"></td-chip-input>`
      + '<p class="sb-note">Option có <code>swatch</code> (màu CSS) hiện chấm tròn ở dòng gợi ý và ở chip. '
      + 'Nhãn phải nói tên màu; có <code>renderOption</code> / <code>renderChip</code> thì chấm built-in không hiện.</p></div>';
  },
};

/** v0.87.0: selection-only + create-label — a pinned "add new" row (`create` { query }); the site creates the record. */
export const MultiSelectCreate = {
  name: 'Chọn nhiều + dòng tạo mới',
  render: () => {
    const a = `ci-ms-${++seq}`;
    withProps(a, (el) => {
      el.options = ROLES;
      el.addEventListener('create', (e) => {
        const label = e.detail.query || `Vai trò ${el.options.length + 1}`;
        const value = `new-${el.options.length + 1}`;
        el.options = [...el.options, { value, label }];
        el.value = [...el.getValue(), { value, label }];
      });
    });
    return `<td-chip-input id="${a}" name="roles[]" label="Vai trò" selection-only create-label="Tạo vai trò mới"`
      + ' show-on-focus min-chars="0"></td-chip-input>';
  },
};

/** v0.117.0: allow-create + create-label — free typing stays a chip; a pinned row emits `create` for a server record. */
export const CreateRowWithFreeTyping = {
  name: 'Gõ tự do + dòng tạo bản ghi',
  render: () => {
    const a = `ci-cr-${++seq}`;
    withProps(a, (el) => {
      el.options = TAGS;
      el.addEventListener('create', (e) => {
        const note = document.getElementById(`${a}-log`);
        if (note) note.textContent = `create: ${JSON.stringify(e.detail)}`;
        // The site creates the record, then adds the chip.
        el.addItem({ value: `new-${Date.now()}`, label: e.detail.query });
      });
    });
    return `<div class="sb-stack"><td-chip-input id="${a}" name="tags[]" label="Bút danh" allow-create`
      + ' create-label="Tạo bút danh “{text}”"></td-chip-input>'
      + `<p class="sb-note" id="${a}-log">Enter = chip thường; ↓ tới dòng "Tạo bút danh" rồi Enter = event create.</p></div>`;
  },
};
