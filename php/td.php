<?php
/**
 * td-components — official PHP SSR adapter (CHANGELOG v0.17.0 E5). PHP >= 8.0 (CI job `php80`), no framework, no composer
 * dependency.
 * Docs: docs/guides/php-adapter.md.
 *
 *   require_once '/path/to/vendor/td-components/0.163.0/php/td.php';
 *   TdComponents\Td::configure('/assets/vendor/td-components/0.163.0', __DIR__ . '/public/assets/vendor/td-components/0.163.0');
 *   echo td_stylesheet_tag($nonce), td_import_map_tag(['app' => '/assets/app.js'], $nonce);
 *   echo td_field('email', $email, ['label' => 'Email', 'type' => 'email', 'autocomplete' => 'email', 'required' => true]);
 *   echo td_button('Lưu', ['type' => 'submit', 'variant' => 'primary']);
 *
 * Markup contract (the only promise of this file):
 *   - td_button / td_link / td_field / td_checkbox / td_toggle print STANDALONE NATIVE controls carrying the DOM
 *     contract (BEM classes) of the matching component: td.css styles them, submit + validation are native, no JS,
 *     no upgrade. Use the <td-*> custom elements when you need JS behaviour (loading/run, counter, live errors…).
 *   - v0.25.0 ELEMENT mode (opt-in: option `element => true`, or Td::configure(..., ['ssr_elements' => true])):
 *     td_button / td_link (not bare) print `<td-button data-td-ssr="button@1" …>` + the exact control the component
 *     renders — native without JS, hydrated IN PLACE by `@dazzxq/td-components/button` (no flash, ADR 0012).
 *     v0.26.0: td_field / td_toggle / td_checkbox the same way (`<td-input-field data-td-ssr="input-field@1">`,
 *     `<td-toggle data-td-ssr="toggle@1">`, `<td-checkbox data-td-ssr="checkbox@1">`): the native control keeps
 *     name / value / checked / constraints / autocomplete / id (submit + validation + password managers without JS);
 *     the component adopts it in place and takes over form participation.
 *   - td_dropdown prints a <td-dropdown> host wrapping a native <select>: works without JS, upgrades when
 *     `@dazzxq/td-components/dropdown` is imported (with td_multiselect element mode, the only helpers that UPGRADE a select). v0.26.0 element mode: the same
 *     markup + `data-td-ssr="dropdown@1"` + `select.td-dropdown__native` styled to the trigger box (no layout shift).
 *   - v0.28.0 td_multiselect prints a native `<select multiple>` (div.td-multiselect; every selected value submitted
 *     under the name, verbatim — `roles[]`); element mode: `<td-chip-input data-td-ssr="chip-input@1" selection-only>`
 *     + the same select (`select.td-chip-input__native`), upgraded by `@dazzxq/td-components/chip-input`.
 *   - v0.29.0 td_tree_select prints `<td-tree-select>` + a native preorder `<select>` (NBSP indent, data-level, locks via
 *     data-locked + hidden inputs), upgraded by `@dazzxq/td-components/tree-select`; element mode adds
 *     `data-td-ssr="tree-select@1"` (the select styled to the trigger box — no layout shift, single and multiple).
 *   - v0.26.0 td_empty prints `<td-empty-state data-td-ssr="empty-state@1">` + the full styled tree (always element),
 *     hydrated in place by `@dazzxq/td-components/empty-state`.
 *   - v0.32.0 td_media_field prints `<td-media-field data-td-ssr="media-field@2">` + the full tree (always element) +
 *     the no-JS hidden inputs (assetId / crop) and the alt input name, adopted in place by `@dazzxq/td-components/media-field`.
 *   - v0.47.0 td_check_matrix prints `<td-check-matrix data-td-ssr="check-matrix@1" data="{JSON}">` + the full no-JS form
 *     (column markers `name[col]=""`, one checkbox `name[col][]=row` per applicable cell, a hidden twin after each
 *     locked-ticked one, the `name[_v]=1` sentinel last) — byte-identical FormData to the JS component, which adopts it
 *     in place after a node-by-node check against `data`. Invalid data / name → the fail-closed state (no input at all).
 *   - td_icon prints `svg.td-icon` with the full geometry of src/icons/icons.json (+ Td::registerIcons()).
 *   - td_badge prints a CSS-only `span.td-badge…` (no JS, no custom element).
 *   - td_avatar (v0.105.0) prints a CSS-only `img.td-avatar` or `span.td-avatar--empty` (initial).
 *   - td_card prints a CSS-only `a.td-card` (the whole card is one link) or, without a safe href, a static `div.td-card`.
 *   - td_alert prints a `<td-alert>` host that ALREADY contains the full styled markup `div.td-alert` (icon, heading,
 *     message): td.css styles it without JS; `@dazzxq/td-components/alert` upgrades it IN PLACE (text kept) and adds
 *     the close button when `dismissible` (no close button without JS — no dead control).
 * Names and options are compatible with the 135 reference adapter (src/Ui/markup.php), plus a real `ghost` variant
 * and `href` → <a> buttons.
 *
 * Safety: every value goes through htmlspecialchars(ENT_QUOTES|ENT_SUBSTITUTE, UTF-8) inside double quotes;
 * attribute NAMES are allowlisted (no on*, style, href/src/action/formaction/srcdoc…); URLs go through an allowlist
 * (http(s), relative, #, mailto:, tel:); class options accept valid class tokens only; JSON uses the HEX flags.
 * Global names: only the `td_*` functions below and the class TdComponents\Td.
 */

declare(strict_types=1);

namespace TdComponents {

    use InvalidArgumentException;
    use LogicException;
    use RuntimeException;

    /**
     * v0.50.0 (Codex review S1): markup the CALLER vouches for — the explicit opt-in of a raw-HTML hatch (td_carousel
     * slides). Build it with Td::html() from the site's own templates only; NEVER wrap user input. PHP 8.0: no readonly.
     */
    final class TdTrustedHtml
    {
        private string $html;

        public function __construct(string $html)
        {
            $this->html = $html;
        }

        public function html(): string
        {
            return $this->html;
        }
    }

    final class Td
    {
        public const PACKAGE = '@dazzxq/td-components';

        /** JSON flags for anything printed inside HTML (script blocks or attributes). */
        public const JSON_FLAGS = JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT | JSON_UNESCAPED_SLASHES
            | JSON_THROW_ON_ERROR;

        public const VARIANTS = ['primary', 'secondary', 'success', 'danger', 'info', 'warning', 'ghost', 'plain'];
        public const SIZES = ['sm', 'md', 'lg'];
        public const TARGETS = ['_blank', '_self', '_parent', '_top'];

        /**
         * Old sprite names (135 kit) → registry names; applied only when the name itself is unknown. The shared source
         * is the `aliases` object of src/icons/icons.json (v0.18.0 F6, read by td-icon.js too); this constant is the
         * FALLBACK for a vendored icons.json that predates it.
         */
        private const ALIASES = [
            'x' => 'close', 'chevron-left' => 'prev', 'chevron-right' => 'next', 'chevron-up' => 'up',
            'chevron-down' => 'down', 'ellipsis' => 'more', 'external-link' => 'external', 'expand' => 'fullscreen',
            'pen' => 'pencil',
        ];

        /**
         * POSITIVE allowlist for caller `attrs` / `input_attrs` (security review v0.17.0): `aria-*`, `data-*` and these
         * native attributes. Anything else — event handlers, style, URL-bearing names, and form-owner / submitter
         * overrides (`form`, `formmethod`, `formenctype`, `formtarget`, `formnovalidate`, `formaction`, `dirname`,
         * `popovertarget`, `commandfor`…) — is dropped.
         */
        private const ALLOWED_ATTRS = [
            'id', 'title', 'lang', 'dir', 'role', 'tabindex', 'hidden', 'translate', 'accesskey', 'autofocus',
            'autocomplete', 'inputmode', 'enterkeyhint', 'autocapitalize', 'spellcheck', 'placeholder', 'readonly',
            'required', 'disabled', 'maxlength', 'minlength', 'min', 'max', 'step', 'pattern', 'size', 'rows', 'cols',
        ];

        /** Icon geometry allowlist (same rules as src/icons/td-icon.js). */
        private const ICON_TAGS = ['path', 'circle', 'rect', 'line', 'polyline', 'polygon', 'ellipse'];
        private const ICON_NUMBER = '/^-?(\d+\.?\d*|\.\d+)$/';
        private const ICON_ATTRS = [
            'd' => '/^[0-9MmLlHhVvCcSsQqTtAaZzEe.,+\-\s]*$/',
            'points' => '/^[0-9.,+\-eE\s]*$/',
            'cx' => self::ICON_NUMBER, 'cy' => self::ICON_NUMBER, 'r' => self::ICON_NUMBER, 'rx' => self::ICON_NUMBER,
            'ry' => self::ICON_NUMBER, 'x' => self::ICON_NUMBER, 'y' => self::ICON_NUMBER, 'x1' => self::ICON_NUMBER,
            'y1' => self::ICON_NUMBER, 'x2' => self::ICON_NUMBER, 'y2' => self::ICON_NUMBER,
            'width' => self::ICON_NUMBER, 'height' => self::ICON_NUMBER,
            'fill-rule' => '/^(nonzero|evenodd)$/', 'clip-rule' => '/^(nonzero|evenodd)$/',
            'opacity' => '/^(0(\.\d+)?|1(\.0+)?)$/', 'fill-opacity' => '/^(0(\.\d+)?|1(\.0+)?)$/',
            'stroke-opacity' => '/^(0(\.\d+)?|1(\.0+)?)$/',
        ];
        private const ICON_VIEWBOX = '/^-?\d+(\.\d+)?( -?\d+(\.\d+)?){3}$/';
        private const ICON_NAME = '/^[a-z][a-z0-9-]{0,63}$/';

        private static ?string $baseUrl = null;
        private static ?string $kitDir = null;
        private static ?array $pkg = null;
        private static ?array $kitIcons = null;
        /** @var array<string,string>|null `aliases` of icons.json (null = the file has none → ALIASES) */
        private static ?array $kitAliases = null;
        /** @var array<string,array> */
        private static array $siteIcons = [];
        /** @var array<string,array{0:string,1:string,2:string}> v0.56.0 site action presets (registerActionPresets) */
        private static array $sitePresets = [];
        /** @var array<string,array>|null v0.94.0: kit search metadata (src/icons/icons-search.json `icons`), read lazily */
        private static ?array $kitSearch = null;
        /** @var array<string,array> v0.94.0: site search metadata (registerIconSearchData) */
        private static array $siteSearch = [];
        /**
         * v0.94.0: true → the icon search text rules run as if ext-intl were missing (NFC check + folding through the
         * fallbacks below). Private, never set by the kit: the tests flip it through Reflection to cover both paths.
         */
        private static bool $noIntl = false;
        /** @var array<string,string>|null v0.94.0: Vietnamese letter → ASCII base (built from VI_FOLD on first use) */
        private static ?array $viFold = null;
        private static bool $allowHttp = false;

        /**
         * Allow absolute `http:` URLs in td_button/td_link (default: off — an HTTPS site never links down to HTTP).
         * Only for sites that must link to legacy HTTP-only hosts.
         */
        public static function allowHttpLinks(bool $allow = true): void
        {
            self::$allowHttp = $allow;
        }
        private static int $uid = 0;
        /**
         * v0.25.0: element mode by default for helpers with an SSR contract (td_button / td_link, not bare; v0.26.0 +
         * td_field / td_toggle / td_checkbox).
         */
        private static bool $ssrElements = false;
        /** v0.64.0 (ADR 0034): which build the kit URLs point at: 'source' (the package root) or 'dist' (`{base}/dist`). */
        private static string $assets = 'dist';
        /** v0.64.0: parsed module-graph.json of the configured kit: null = not read yet, false = no file, else path => deps. */
        private static array|false|null $graph = null;
        /** v0.149.0 (ADR 0055): parsed {kitDir}/dist/css/manifest.json (cssFiles), reset by configure(). */
        private static ?array $cssManifest = null;

        /** SSR contract markers (ADR 0012): `data-td-ssr` value printed by element-mode helpers. */
        public const SSR_BUTTON = 'button@1';
        /** v0.26.0: td_field / td_toggle / td_checkbox element mode. */
        public const SSR_FIELD = 'input-field@1';
        public const SSR_TOGGLE = 'toggle@1';
        public const SSR_CHECKBOX = 'checkbox@1';
        /** v0.26.0 part 2: td_dropdown element mode (the native select shell) and td_empty (always). */
        public const SSR_DROPDOWN = 'dropdown@1';
        public const SSR_EMPTY = 'empty-state@1';
        /** v0.27.0: td_otp_input element mode and td_copy (always). */
        public const SSR_OTP = 'otp-input@1';
        public const SSR_COPY = 'copy@1';
        /** v0.28.0: td_multiselect element mode (<td-chip-input> + the native <select multiple>, upgraded via M3). */
        public const SSR_CHIP_INPUT = 'chip-input@1';
        /** v0.29.0: td_tree_select element mode (<td-tree-select> + the native <select>, styled to the trigger box). */
        public const SSR_TREE_SELECT = 'tree-select@1';
        /** v0.30.0: td_number_input element mode (<td-number-input> + the native type=number control). */
        public const SSR_NUMBER = 'number-input@1';
        /**
         * v0.55.0 (ADR 0028): td_number_input `locale` → [group, decimal] — the SAME table
         * as NUMBER_LOCALES in src/utils/number-locale.js (lower-case BCP 47 tag, whole tag; test/ssr/number-locale.cases.json
         * checks both). Never Intl / ext-intl: the server markup does not depend on any ICU.
         */
        public const NUMBER_LOCALES = [
            'vi' => ['.', ','], 'vi-vn' => ['.', ','],
            'en' => [',', '.'], 'en-us' => [',', '.'], 'en-gb' => [',', '.'],
            'de' => ['.', ','], 'de-de' => ['.', ','], 'de-at' => [' ', ','],
            'fr' => [' ', ','], 'fr-fr' => [' ', ','],
            'id' => ['.', ','], 'id-id' => ['.', ','],
            'ja' => [',', '.'], 'ja-jp' => [',', '.'],
            'ko' => [',', '.'], 'ko-kr' => [',', '.'],
            'zh' => [',', '.'], 'zh-cn' => [',', '.'], 'zh-tw' => [',', '.'],
            'th' => [',', '.'], 'th-th' => [',', '.'],
            'pt' => ['.', ','], 'pt-br' => ['.', ','],
            'es' => ['.', ','], 'es-es' => ['.', ','],
            'it' => ['.', ','], 'it-it' => ['.', ','],
            'nl' => ['.', ','], 'nl-nl' => ['.', ','],
            'ru' => [' ', ','], 'ru-ru' => [' ', ','],
            'pl' => [' ', ','], 'pl-pl' => [' ', ','],
        ];
        /** v0.31.0: td_masked_value (always — the masked string only, never the real value). */
        public const SSR_MASKED_VALUE = 'masked-value@1';
        /** v0.32.0: td_media_field (always the element <td-media-field> + the no-JS hidden inputs). */
        public const SSR_MEDIA_FIELD = 'media-field@2';
        /** v0.36.0: td_action_button element mode (<td-action-button> + the icon-only control). */
        public const SSR_ACTION_BUTTON = 'action-button@1';
        /** v0.38.0: td_scan_input (single: element mode opt-in; multiple: always the element + textarea + hidden inputs). */
        public const SSR_SCAN_INPUT = 'scan-input@1';
        /** v0.40.0: td_datetime_range (always the element <td-datetime-range> + two native date / datetime-local inputs). */
        public const SSR_DATETIME_RANGE = 'datetime-range@1';
        /** v0.40.0: texts of td_datetime_range = TdDatetimeRange.labels (a site overriding the JS labels gets a safe re-render). */
        public const RANGE_LABELS = ['start' => 'Từ', 'end' => 'Đến', 'fromPrefix' => 'Từ', 'toPrefix' => 'Đến',
            'placeholder' => 'dd/mm/yyyy – dd/mm/yyyy', 'placeholderDatetime' => 'dd/mm/yyyy hh:mm – dd/mm/yyyy hh:mm',
            'openEnd' => 'Không hạn'];
        /** v0.56.0: td_datetime_picker / td_date (always the element <td-datetime-picker> + one native date / datetime-local input). */
        public const SSR_DATETIME_PICKER = 'datetime-picker@2';
        /** v0.56.0: trigger placeholders of td_datetime_picker = TdDatetimePicker.labels (parity: test/php/td-v056-php.test.js). */
        public const DTP_LABELS = ['placeholder' => 'dd/mm/yyyy - hh:mm', 'placeholderDate' => 'dd/mm/yyyy', 'clear' => 'Xoá ngày'];
        /** v0.38.0: texts of td_scan_input = TdScanInput.labels (a site overriding the JS labels gets a safe re-render). */
        public const SCAN_LABELS = ['input' => 'Mã quét', 'list' => 'Mã đã quét', 'fallback' => 'Nhập tay, mỗi dòng một mã'];
        /** v0.39.0: td_filter_chips (always the element <td-filter-chips> + the chips; × links work without JS). */
        public const SSR_FILTER_CHIPS = 'filter-chips@1';
        /** v0.39.0: default texts of td_filter_chips = TdFilterChips.labels (`remove`: {label} / {value}). */
        public const FILTER_CHIPS_LABELS = [
            'group' => 'Bộ lọc đang áp dụng',
            'clearAll' => 'Xoá tất cả',
            'remove' => 'Bỏ lọc {label}: {value}',
        ];
        /** v0.45.0: td_steps / td_timeline (always the element + the full tree, hydrated in place). */
        public const SSR_STEPS = 'steps@1';
        /** K-DSU-24: default tablist name of td_tabs (= DEFAULT_NAME of src/display/td-tabs.js). */
        public const TABS_NAME = 'Các thẻ';
        public const SSR_TIMELINE = 'timeline@1';
        /** v0.45.0: texts of td_steps = TdSteps.labels (src/utils/steps-model.js STEPS_LABELS). */
        public const STEPS_LABELS = [
            'group' => 'Tiến trình',
            'done' => ', đã xong',
            'error' => ', có lỗi',
            'upcoming' => ', chưa tới',
            'summary' => 'Bước {n}/{total}: {label}',
            'summaryComplete' => 'Đã hoàn tất {total}/{total} bước',
            'summaryNone' => '{total} bước',
        ];
        /** v0.45.0: texts of td_timeline = TdTimeline.labels (src/utils/timeline-model.js TIMELINE_LABELS). */
        public const TIMELINE_LABELS = [
            'empty' => 'Chưa có hoạt động nào',
            'today' => 'Hôm nay',
            'yesterday' => 'Hôm qua',
            'day' => '{weekday}, {dd}/{mm}/{yyyy}',
            'weekdays' => ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'],
            'unknownDay' => 'Không rõ thời gian',
            'details' => 'Chi tiết',
            'detailsLoading' => 'Đang tải…',
            'detailsError' => 'Không tải được chi tiết.',
            'retry' => 'Thử lại',
            'more' => 'Xem thêm',
            'moreError' => 'Không tải được, thử lại',
            'loaded' => 'Đã tải thêm {n} mục',
        ];
        /** v0.47.0: td_check_matrix (always the element <td-check-matrix> + the full no-JS form: markers, checkboxes, sentinel). */
        public const SSR_CHECK_MATRIX = 'check-matrix@1';
        /** v0.95.0 (ADR 0040): td_check_matrix 'mode' => 'override' (one <select> per cell, `_v=2`; never adopted in place). */
        public const SSR_CHECK_MATRIX_OVERRIDE = 'check-matrix@2';
        /** v0.47.0: default texts of td_check_matrix = TdCheckMatrix.labels (src/utils/check-matrix-render.js MATRIX_LABELS). */
        public const CHECK_MATRIX_LABELS = [
            'grid' => 'Ma trận chọn',
            'rows' => 'Mục',
            'all' => 'Chọn tất cả',
            'row' => 'Chọn cả hàng {row}',
            'column' => 'Chọn cả cột {col}',
            'group' => 'Chọn cả nhóm {group}',
            'groupColumn' => 'Chọn cả nhóm {group}, cột {col}',
            'columnPick' => 'Đang sửa cột',
            'na' => 'Không áp dụng',
            'broken' => 'Không đọc được dữ liệu ma trận',
            'changed' => 'Đã đổi {n} ô',
            // v0.95.0 'mode' => 'override'
            'inherit' => 'Kế thừa',
            'inheritOn' => 'Kế thừa (có quyền)',
            'inheritOff' => 'Kế thừa (không có quyền)',
            'grant' => 'Cấp quyền',
            'deny' => 'Từ chối',
            'mixed' => 'Lẫn lộn',
            'cycleAll' => 'Đổi tất cả',
            'cycleRow' => 'Đổi cả hàng {row}',
            'cycleColumn' => 'Đổi cả cột {col}',
            'cycleGroup' => 'Đổi cả nhóm {group}',
            'cycleGroupColumn' => 'Đổi cả nhóm {group}, cột {col}',
            'resetAll' => 'Đặt lại về kế thừa',
            'resetColumn' => 'Đặt lại cột {col}',
            'keys' => 'Space: đổi trạng thái. +: cấp, −: từ chối, Delete: về kế thừa',
        ];
        /** v0.48.0: td_color_picker (native by default; element mode <td-color-picker data-td-ssr="color-picker@1">). */
        public const SSR_COLOR = 'color-picker@1';
        /** v0.48.0: texts of td_color_picker = TdColorPicker.labels (input / placeholder) + the no-JS hint. */
        public const COLOR_LABELS = ['input' => 'Mã màu', 'placeholder' => '#000000', 'hint' => 'Dạng #RRGGBB, ví dụ #1d4ed8'];
        /** v0.48.0: the no-JS pattern — ONLY #RRGGBB without JS (the server normalises with td_color_value()). */
        public const COLOR_PATTERN = '#[0-9a-fA-F]{6}';
        /** v0.48.0 SEC-01 (= src/utils/color-picker-model.js): longest value / preset looked at, presets inspected, preset string bytes. */
        public const COLOR_MAX_INPUT = 64;
        public const COLOR_PRESET_CANDIDATES = 192;
        public const COLOR_PRESET_STRING = 192 * 64;
        /** v0.100.0: td_dropzone (native by default; element mode <td-dropzone data-td-ssr="dropzone@1">). */
        public const SSR_DROPZONE = 'dropzone@1';
        /** v0.100.0: texts of td_dropzone = the defaults of TdDropzone.labels the server-rendered part uses. */
        public const DROPZONE_LABELS = [
            'prompt' => 'Kéo thả file vào đây hoặc', 'browse' => 'Chọn file', 'list' => 'File đã chọn',
            'hintAccept' => 'Định dạng: {accept}', 'hintSize' => 'Tối đa {size} mỗi file', 'hintCount' => 'Tối đa {n} file',
            'badgeAccept' => '{accept}', 'badgeSize' => 'Tối đa {size}', 'badgeCount' => 'Tối đa {n} file',
        ];
        /** v0.94.0: td_icon_picker (always the element <td-icon-picker data-td-ssr="icon-picker@1">). */
        public const SSR_ICON_PICKER = 'icon-picker@1';
        /** v0.94.0: texts of td_icon_picker = TdIconPicker.labels (placeholder / clear / none — the server-rendered part). */
        public const ICON_PICKER_LABELS = ['placeholder' => 'Chọn icon', 'clear' => 'Xoá icon', 'none' => 'Không icon'];
        /** v0.94.0 (= src/form/td-icon-picker.js): suggestions kept, bytes of a name-list string looked at, list entries inspected. */
        public const ICON_PICKER_SUGGESTIONS = 24;
        public const ICON_PICKER_LIST_STRING = 2048;
        public const ICON_PICKER_LIST_CANDIDATES = 2000;
        /** v0.94.0 (= src/icons/icon-search-schema.js ICON_SEARCH_LIMITS): label / keyword characters, keywords per language, entries per call. */
        public const ICON_SEARCH_TEXT_MAX = 48;
        public const ICON_SEARCH_KEYWORDS_MAX = 12;
        public const ICON_SEARCH_ENTRIES_MAX = 2000;
        /** v0.94.0: the `$schema` of src/icons/icons-search.json (= SEARCH_SCHEMA of scripts/build-icons.mjs). */
        public const ICON_SEARCH_SCHEMA = 'td-icons-search/1';
        /**
         * v0.94.0: folding WITHOUT ext-intl — every precomposed Vietnamese letter (a ă â e ê i o ô ơ u ư y × 5 tones,
         * lower + upper case, đ Đ) → its ASCII base, so foldSearchText() matches the JS foldSearchText() for Vietnamese +
         * ASCII text. Limitation: other scripts' accented / upper-case letters are NOT folded without intl (JS folds them).
         */
        private const VI_FOLD = [
            'a' => 'àáảãạăằắẳẵặâầấẩẫậÀÁẢÃẠĂẰẮẲẴẶÂẦẤẨẪẬ',
            'e' => 'èéẻẽẹêềếểễệÈÉẺẼẸÊỀẾỂỄỆ',
            'i' => 'ìíỉĩịÌÍỈĨỊ',
            'o' => 'òóỏõọôồốổỗộơờớởỡợÒÓỎÕỌÔỒỐỔỖỘƠỜỚỞỠỢ',
            'u' => 'ùúủũụưừứửữựÙÚỦŨỤƯỪỨỬỮỰ',
            'y' => 'ỳýỷỹỵỲÝỶỸỴ',
            'd' => 'đĐ',
        ];
        /** v0.50.0: td_rating (always the element <td-rating> + stars / text — read-only, no JS needed). */
        public const SSR_RATING = 'rating@1';
        /** v0.50.0: texts of td_rating = TdRating.labels defaults (R13: one static set per site; a site overriding the JS
         * labels gets a re-render with them). */
        public const RATING_LABELS = ['value' => '{value} trên {max} sao', 'count' => '({count} đánh giá)', 'none' => 'Chưa có đánh giá'];
        /** v0.50.0: td_carousel (always the element <td-carousel> + the frame around the slides; native scroll-snap without JS). */
        public const SSR_CAROUSEL = 'carousel@1';
        /** v0.50.0: frame texts of td_carousel = TdCarousel.labels defaults (R13: one static set per site). */
        public const CAROUSEL_LABELS = ['carousel' => 'Băng chuyền', 'roleCarousel' => 'băng chuyền', 'roleSlide' => 'mục',
            'slide' => '{n} / {total}', 'prev' => 'Mục trước', 'next' => 'Mục tiếp theo', 'dots' => 'Chọn trang'];
        /** v0.36.0: tones / sizes of td_action_button (= TdActionButton). */
        public const ACTION_TONES = ['standard', 'warning', 'danger'];
        public const ACTION_SIZES = ['sm', 'md', 'lg'];
        /**
         * v0.36.0: the 23 dcms2 action presets — name => [icon, label, tone]. MUST equal TdActionButton.presets
         * (src/form/td-action-button.js; parity: test/php/td-action-button.test.js). CHANGELOG v0.36.0
         * v0.56.0: + the kit presets archive / restore / discontinue (JS KIT_PRESETS), after the dcms2 ones.
         * A site adds / replaces presets with Td::registerActionPresets() (and the same in JS: TdActionButton.registerPreset).
         */
        public const ACTION_PRESETS = [
            'edit' => ['pencil', 'Chỉnh sửa', 'standard'],
            'view' => ['eye', 'Xem chi tiết', 'standard'],
            'review' => ['send', 'Gửi bài', 'standard'],
            'remove' => ['arrow-down-to-line', 'Gỡ bài viết', 'warning'],
            'unpublish' => ['arrow-down-to-line', 'Gỡ xuống', 'danger'],
            'withdraw' => ['rewind', 'Rút bài', 'warning'],
            'return' => ['undo-2', 'Trả lại', 'warning'],
            'log' => ['history', 'Xem log', 'standard'],
            'versions' => ['layers', 'Lịch sử phiên bản', 'standard'],
            'password' => ['rotate-cw', 'Reset mật khẩu', 'warning'],
            'reset' => ['key-round', 'Reset mật khẩu', 'warning'],
            'open' => ['external', 'Mở trong tab mới', 'standard'],
            'copy' => ['copy', 'Sao chép', 'standard'],
            'delete' => ['trash', 'Xoá', 'danger'],
            'download' => ['download', 'Tải về', 'standard'],
            'moveup' => ['arrow-up', 'Di chuyển lên', 'standard'],
            'movedown' => ['arrow-down', 'Di chuyển xuống', 'standard'],
            'publish' => ['success', 'Xuất bản', 'standard'],
            'send-to-publish' => ['send', 'Gửi chờ xuất bản', 'standard'],
            'submit' => ['send', 'Gửi bài', 'standard'],
            'claim' => ['hand', 'Nhận bài', 'standard'],
            'release' => ['reply', 'Nhả bài', 'warning'],
            'force-release' => ['user-x', 'Nhả bài cho người khác', 'danger'],
            'archive' => ['archive', 'Lưu trữ', 'warning'],
            'restore' => ['restore', 'Khôi phục', 'standard'],
            'discontinue' => ['ban', 'Ngừng kinh doanh', 'warning'],
        ];
        /** @internal JS `\s` (String.prototype.trim / RegExp \s) as a PCRE /u class body — parity with media-field-model.js. */
        public const JS_WS = '\t\n\x{0B}\f\r \x{A0}\x{1680}\x{2000}-\x{200A}\x{2028}\x{2029}\x{202F}\x{205F}\x{3000}\x{FEFF}';
        /** v0.32.0: default texts of td_media_field = TdMediaField.labels (Vietnamese; a site overriding the JS labels gets a safe re-render). */
        public const MEDIA_FIELD_LABELS = [
            'prompt' => ['image' => 'Chọn ảnh', 'video' => 'Chọn video', 'file' => 'Chọn file'],
            'replace' => ['image' => 'Đổi ảnh', 'video' => 'Đổi video', 'file' => 'Đổi file'],
            'remove' => 'Gỡ',
            'alt' => 'Mô tả ảnh (alt)',
            'empty' => 'Chưa chọn',
            'selected' => 'Đã chọn: {name}',
            'noPreview' => 'Đã chọn (không có ảnh xem trước)',
            'video' => 'Video',
            /** v0.35 */
            'crop' => 'Cắt ảnh',
            /** v0.113.0: the crop button with crop_mode 'focal' */
            'focalEdit' => 'Điểm trọng tâm',
        ];
        /** v0.43.0: td_media_gallery (always the element <td-media-gallery> + the no-JS inputs, ADR 0021). */
        public const SSR_MEDIA_GALLERY = 'media-gallery@2';
        /** v0.43.0 (decision 6, owner O2): hard ceiling of a gallery = the default max (TdMediaGallery.MAX_ITEMS). */
        public const MEDIA_GALLERY_MAX_ITEMS = 100;
        /** v0.51.0: the alt / caption hard ceilings (code points) = GALLERY_ALT_MAX / GALLERY_CAPTION_MAX. */
        public const MEDIA_GALLERY_ALT_MAX = 500;
        public const MEDIA_GALLERY_CAPTION_MAX = 1000;
        /** v0.43.0: default texts of td_media_gallery = TdMediaGallery.labels (a site overriding the JS labels gets a safe re-render). */
        public const MEDIA_GALLERY_LABELS = [
            'prompt' => ['image' => 'Chọn ảnh', 'video' => 'Chọn video', 'file' => 'Chọn file'],
            'add' => ['image' => 'Thêm ảnh', 'video' => 'Thêm video', 'file' => 'Thêm file'],
            'kinds' => ['image' => 'ảnh', 'video' => 'video', 'file' => 'file'],
            'countMax' => '{count}/{max} {kind}',
            'full' => 'Đã đủ {max} {kind}',
            'over' => 'Vượt giới hạn: {count}/{max} {kind}',
            'item' => 'Ảnh {n} trên {count}: {name}',
            'coverSuffix' => ', ảnh bìa',
            'cover' => 'Ảnh bìa',
            'handle' => 'Sắp xếp {name}',
            'remove' => 'Gỡ {name}',
            'crop' => 'Cắt {name}',
            /** v0.113.0: the crop button with crop_mode 'focal' */
            'focalEdit' => 'Điểm trọng tâm {name}',
            /** v0.81.0: collapsed usage fields + set-cover */
            'edit' => 'Mô tả {name}',
            'makeCover' => 'Đặt {name} làm ảnh bìa',
            'alt' => 'Mô tả ảnh {n} (alt)',
            'altPlaceholder' => 'Mô tả (alt)',
            'noPreview' => 'Không có ảnh xem trước',
            'video' => 'Video',
            'broken' => 'Không đọc được danh sách ảnh',
            'sortHelp' => 'Nhấn Space hoặc Enter để nhấc, phím mũi tên để di chuyển, Space hoặc Enter để thả, Escape để huỷ.',
            /** v0.51.0: caption + the soft length limits (counter / inline error) */
            'caption' => 'Chú thích ảnh {n}',
            'captionPlaceholder' => 'Chú thích',
            'counter' => '{count}/{max}',
            'altTooLong' => 'Mô tả (alt) tối đa {max} ký tự.',
            'captionTooLong' => 'Chú thích tối đa {max} ký tự.',
        ];
        /** v0.46.0: td_diff / td_diff_snapshots (always the element <td-diff data-td-ssr="diff@1"> + the full markup). */
        public const SSR_DIFF = 'diff@1';
        /** v0.46.0: default texts of td_diff = TdDiff.labels (src/utils/diff-model.js DEFAULT_LABELS; `{n}` = a number). */
        public const DIFF_LABELS = [
            'table' => 'So sánh thay đổi',
            'field' => 'Trường',
            'before' => 'Trước',
            'after' => 'Sau',
            'added' => 'Thêm',
            'removed' => 'Xoá',
            'changed' => 'Đổi',
            'masked' => '[ĐÃ ẨN]',
            'maskedBadge' => 'Đã che',
            'empty' => 'trống',
            'yes' => 'Có',
            'no' => 'Không',
            'showFull' => 'Xem đầy đủ ({n} ký tự)',
            'unchanged' => '{n} trường không đổi',
            'json' => 'Xem JSON',
            'jsonBefore' => 'JSON trước',
            'jsonAfter' => 'JSON sau',
            'more' => 'Còn {n} trường không hiện.',
            'tooLarge' => 'Dữ liệu quá lớn, chỉ hiện một phần.',
            'textBudget' => 'Dữ liệu dài: các giá trị sau chỉ hiện bản xem trước.',
            'truncated' => '… đã cắt',
            'none' => 'Không có thay đổi.',
            'unsupported' => '[không hỗ trợ]',
            'unreadable' => '[không đọc được]',
            'cycle' => '[vòng lặp]',
            'unsafeNumber' => '[số quá lớn]',
            'uncertain' => 'không so sánh được',
            'unsafeNote' => 'Có số vượt độ chính xác, server nên gửi dạng chuỗi.',
            'invalidJson' => 'JSON không hợp lệ.',
            'listAdded' => 'thêm',
            'listRemoved' => 'bỏ',
            'listMore' => '+{n} phần tử',
            'arraySummary' => 'Mảng {n} phần tử',
            'objectSummary' => 'Object {n} khoá',
            'root' => 'Giá trị',
        ];
        /** @internal v0.46.0: json_encode flags of the td-diff model (= JSON.stringify of the same strings). */
        public const DIFF_JSON = JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_LINE_TERMINATORS | JSON_THROW_ON_ERROR;

        /** v0.49.0: td_choice_group (always the element <td-choice-group> + native radios — works without JS). */
        public const SSR_CHOICE = 'choice-group@1';
        /** v0.96.0: td_page_actions (the <td-page-actions> host; the JS reads it only to know the order is already right). */
        public const SSR_PAGE_ACTIONS = 'page-actions@1';
        /** v0.49.0: default texts of td_choice_group = TdChoiceGroup.messages (state: the component re-applies its own). */
        public const CHOICE_LABELS = ['unavailable' => 'Hết hàng'];
        /**
         * v0.52.0: default texts of td_toggle element mode = TdToggle.messages (state: the component re-applies its own) —
         * status while ON per tone, and the localised prefix of the lock description ("{locked}: {locked_reason}").
         */
        public const TOGGLE_LABELS = ['statusSuccess' => 'Đã xác nhận', 'statusWarning' => 'Đang chờ', 'locked' => 'Không thể thay đổi'];
        /** v0.52.0: code-point cap of td_toggle `status_text` / `locked_reason` (= TOGGLE_TEXT_MAX in td-toggle.js; longer is cut). */
        public const TOGGLE_TEXT_MAX = 200;
        /**
         * v0.49.0 review S1: bounded work of td_choice_group = src/utils/choice-options.js CHOICE_LIMITS (entries read, options
         * accepted, code points per field: text cut, value / swatch / image refused when longer).
         */
        public const CHOICE_LIMITS = ['candidates' => 400, 'options' => 100, 'value' => 200, 'label' => 200, 'hint' => 200,
            'note' => 100, 'swatch' => 128, 'image' => 8192, 'icon' => 64, // v0.52.0: icon (registry name, segmented)
            // review r4 — group level: over → td_choice_group prints nothing (the JS SSR preflight accepts exactly up to these)
            'id' => 100, 'name' => 200, 'class' => 256, 'groupLabel' => 200, 'helper' => 1000, 'error' => 1000];

        /**
         * @param string $baseUrl URL of the VERSIONED vendor directory (e.g. '/assets/vendor/td-components/0.96.0') —
         *                        the version lives in the path, never in `?v=` (module identity).
         * @param string $kitDir  Filesystem path of the same directory (reads package.json + src/icons/icons.json).
         * @param array{ssr_elements?: bool, assets?: string} $options v0.25.0. `ssr_elements` (default false): td_button / td_link
         *                        print the `<td-button>` host + its full SSR markup (hydrated in place by the JS
         *                        module) instead of a native control; a per-call `element` option overrides it.
         *                        v0.26.0: also td_field / td_toggle / td_checkbox (`<td-input-field>` / `<td-toggle>`
         *                        / `<td-checkbox>`).
         *                        Unknown keys throw (typos never pass silently).
         *                        v0.64.0 (ADR 0034): `assets` ('source' | 'dist', default 'dist' since v0.65.0): the kit import map, stylesheet and
         *                        module preloads point at the package root or at its minified mirror `{base}/dist`.
         */
        public static function configure(string $baseUrl, string $kitDir, array $options = []): void
        {
            foreach ($options as $k => $v) {
                if ($k !== 'ssr_elements' && $k !== 'assets') {
                    throw new InvalidArgumentException("Td::configure: unknown option \"$k\"");
                }
                if ($k === 'ssr_elements' && !is_bool($v)) {
                    throw new InvalidArgumentException('Td::configure: ssr_elements must be a bool');
                }
                if ($k === 'assets' && $v !== 'source' && $v !== 'dist') {
                    throw new InvalidArgumentException('Td::configure: assets must be "source" or "dist"');
                }
            }
            // asset base: http(s) or relative — independent of the LINK policy (allowHttpLinks only gates td_button/td_link)
            $url = self::safeUrl($baseUrl, true);
            if ($url === '' || $url[0] === '#' || preg_match('/^(mailto|tel):/i', $url)) {
                throw new InvalidArgumentException('Td::configure: baseUrl must be an http(s) or relative URL');
            }
            if (!is_dir($kitDir)) {
                throw new InvalidArgumentException('Td::configure: kitDir is not a directory');
            }
            $assets = $options['assets'] ?? 'dist';
            // v0.65.0: 'dist' is the default — a vendor copy without dist/ fails here, loudly, instead of a page whose td.css
            // and modules all 404
            if ($assets === 'dist' && !is_file(rtrim($kitDir, '/\\') . '/dist/td.css')) {
                throw new RuntimeException('Td::configure: assets "dist" (the default since 0.65.0) needs the dist/ directory of the '
                    . 'package in kitDir — copy it, or pass [\'assets\' => \'source\']');
            }
            self::$baseUrl = rtrim($url, '/');
            self::$kitDir = rtrim($kitDir, '/\\');
            self::$pkg = null;
            self::$kitIcons = null;
            self::$kitAliases = null;
            self::$kitSearch = null;
            self::$ssrElements = $options['ssr_elements'] ?? false;
            self::$assets = $assets;
            self::$graph = null;
            self::$cssManifest = null;
        }

        /** v0.64.0 (ADR 0034): 'source' or 'dist' (Td::configure(..., ['assets' => …])). */
        public static function assets(): string
        {
            return self::$assets;
        }

        /** v0.64.0 (ADR 0034): URL base of the kit files: baseUrl() for 'source', baseUrl()/dist for 'dist'. */
        private static function assetBase(): string
        {
            return self::$assets === 'dist' ? self::baseUrl() . '/dist' : self::baseUrl();
        }

        /** v0.25.0: whether element mode is the default (Td::configure(..., ['ssr_elements' => true])). */
        public static function ssrElements(): bool
        {
            return self::$ssrElements;
        }

        public static function baseUrl(): string
        {
            if (self::$baseUrl === null) {
                throw new LogicException('Td::configure($baseUrl, $kitDir) has not been called');
            }
            return self::$baseUrl;
        }

        /** Kit directory: the configured one, else the package this file ships in (php/..). */
        public static function kitDir(): string
        {
            return self::$kitDir ?? dirname(__DIR__);
        }

        /** @return array<string,mixed> the vendored package.json */
        private static function package(): array
        {
            if (self::$pkg === null) {
                $file = self::kitDir() . '/package.json';
                $raw = is_file($file) ? file_get_contents($file) : false;
                if ($raw === false) {
                    throw new RuntimeException('td-components: package.json not found in the kit directory');
                }
                self::$pkg = json_decode($raw, true, 64, JSON_THROW_ON_ERROR);
            }
            return self::$pkg;
        }

        // --- Import map + stylesheet -------------------------------------------------------------------------------

        /**
         * Import map entries: every `.js` entry of the vendored package.json `exports` (kit first) + $extra (the
         * site's own entries — a page has ONE import map). An $extra key equal to a kit specifier throws.
         * @param array<string,string> $extra specifier => URL
         * @return array<string,string>
         */
        public static function importMap(array $extra = []): array
        {
            $pkg = self::package();
            $name = is_string($pkg['name'] ?? null) ? $pkg['name'] : self::PACKAGE;
            $base = self::assetBase();
            $map = [];
            foreach (($pkg['exports'] ?? []) as $sub => $target) {
                if (!is_string($target) || !str_ends_with($target, '.js') || !str_starts_with($target, './')
                    || str_starts_with($target, './dist/')) {
                    // ./td.css, ./icons.json, ./package.json, conditional exports; v0.116.0: ./embed (a generated
                    // standalone bundle for userscripts, never an import-map module)
                    continue;
                }
                $sub = (string) $sub;
                $spec = $sub === '.' ? $name : $name . '/' . substr($sub, 2);
                $map[$spec] = $base . '/' . substr($target, 2);
            }
            foreach ($extra as $spec => $url) {
                if (!is_string($spec) || $spec === '' || !is_string($url) || $url === '') {
                    throw new InvalidArgumentException('Td::importMap: $extra must map non-empty specifiers to URL strings');
                }
                if (array_key_exists($spec, $map)) {
                    throw new InvalidArgumentException("Td::importMap: \"$spec\" is a kit specifier and cannot be overridden");
                }
                $map[$spec] = $url;
            }
            return $map;
        }

        /** `<script type="importmap">` with {"imports": importMap($extra)} (HEX-escaped JSON) + optional nonce. */
        public static function importMapTag(array $extra = [], ?string $nonce = null): string
        {
            $json = json_encode(['imports' => self::importMap($extra)], self::JSON_FLAGS);
            return '<script type="importmap"' . self::nonceAttr($nonce) . '>' . $json . '</script>';
        }

        /**
         * v0.25.0: `<link rel="modulepreload" href="…">` for the kit modules used on the page — an OPTIMISATION (the
         * modules start downloading with the HTML), never a replacement for SSR markup. Names: the export short name
         * (`'button'`) or the full specifier (`'@dazzxq/td-components/button'`); resolved through importMap() (same
         * configured version), de-duplicated in order. A name that is not a kit JS export throws
         * InvalidArgumentException. Print after the import map, before the entry module:
         * stylesheetTag() → importMapTag() → modulePreloads([...]) → `<script type="module" src="app.js">`.
         * v0.64.0 (ADR 0034): when `module-graph.json` sits in the kit directory, the whole static dependency closure is
         * printed (the roots in call order, then every other module sorted by path, no duplicates) so the browser fetches
         * it in parallel; without the file only the named modules are printed. A malformed graph throws RuntimeException.
         * @param array<int,string> $names
         */
        public static function modulePreloads(array $names, ?string $nonce = null): string
        {
            $map = self::importMap();
            $pkg = self::package();
            $prefix = (is_string($pkg['name'] ?? null) ? $pkg['name'] : self::PACKAGE);
            $base = self::assetBase() . '/';
            $roots = [];
            foreach ($names as $name) {
                if (!is_string($name) || $name === '') {
                    throw new InvalidArgumentException('Td::modulePreloads: names must be non-empty strings');
                }
                $spec = isset($map[$name]) ? $name : $prefix . '/' . $name;
                if (!isset($map[$spec])) {
                    throw new InvalidArgumentException("Td::modulePreloads: \"$name\" is not a JS module of the kit");
                }
                $roots[substr($map[$spec], strlen($base))] = true; // the package path (the URL is {assetBase}/{path})
            }
            $paths = array_map('strval', array_keys($roots));
            $graph = self::moduleGraph();
            if ($graph !== false) {
                foreach ($paths as $root) { // Codex impl r2: a graph without a named module is incomplete, not "no deps"
                    if (!array_key_exists($root, $graph)) {
                        throw new RuntimeException('td-components: module-graph.json does not list ' . $root);
                    }
                }
                $seen = array_fill_keys($paths, true);
                $queue = $paths;
                $deps = [];
                for ($i = 0; $i < count($queue); $i++) {
                    foreach ($graph[$queue[$i]] ?? [] as $dep) {
                        if (!isset($seen[$dep])) {
                            $seen[$dep] = true;
                            $deps[] = $dep;
                            $queue[] = $dep;
                        }
                    }
                }
                sort($deps, SORT_STRING);
                $paths = array_merge($paths, $deps);
            }
            $out = '';
            foreach ($paths as $path) {
                $out .= '<link rel="modulepreload" href="' . self::e($base . $path) . '"' . self::nonceAttr($nonce) . '>';
            }
            return $out;
        }

        /**
         * v0.64.0 (ADR 0034): `{kitDir}/module-graph.json` ({"schema":1,"modules":{path:[direct static imports]}}), read once
         * per configure(). false = no file. Every failure is a RuntimeException.
         * @return array<string,array<int,string>>|false
         */
        private static function moduleGraph(): array|false
        {
            if (self::$graph !== null) {
                return self::$graph;
            }
            $file = self::kitDir() . '/module-graph.json';
            if (!is_file($file)) {
                return self::$graph = false;
            }
            $raw = @file_get_contents($file);
            if ($raw === false) {
                throw new RuntimeException('td-components: module-graph.json is not readable');
            }
            try {
                $data = json_decode($raw, false, 64, JSON_THROW_ON_ERROR);
            } catch (\JsonException $e) {
                throw new RuntimeException('td-components: module-graph.json is not valid JSON', 0, $e);
            }
            if (!($data instanceof \stdClass) || ($data->schema ?? null) !== 1 || !(($data->modules ?? null) instanceof \stdClass)) {
                throw new RuntimeException('td-components: module-graph.json must be {"schema":1,"modules":{…}}');
            }
            $graph = [];
            foreach ($data->modules as $path => $deps) {
                $path = (string) $path;
                if (!is_array($deps) || !self::graphPathOk($path)) {
                    throw new RuntimeException('td-components: module-graph.json has an invalid module entry');
                }
                foreach ($deps as $dep) {
                    if (!is_string($dep) || !self::graphPathOk($dep)) {
                        throw new RuntimeException('td-components: module-graph.json has an invalid dependency path');
                    }
                }
                $graph[$path] = $deps;
            }
            foreach ($graph as $deps) { // every dependency is itself a module of the graph (Codex security r1)
                foreach ($deps as $dep) {
                    if (!isset($graph[$dep])) {
                        throw new RuntimeException('td-components: module-graph.json has a dependency that is not a module');
                    }
                }
            }
            return self::$graph = $graph;
        }

        /**
         * v0.64.0: a canonical package module path — `index.js` or `src/…/name.js`, each segment starting with a letter, digit
         * or `_` then only letters, digits, `_`, `.`, `-` (Codex security r1: an allowlist, so no `..` / `.` / empty segment,
         * no percent-encoding such as `%2e%2e`, no `?` `#` `:` `\` or control characters can reach a preload URL).
         */
        private static function graphPathOk(string $path): bool
        {
            return preg_match('~\A(?:index\.js|src/(?:[A-Za-z0-9_][A-Za-z0-9_.-]*/)*[A-Za-z0-9_][A-Za-z0-9_.-]*\.js)\z~', $path) === 1;
        }

        /** `<link rel="stylesheet" href="{base}/td.css">` + optional nonce (v0.64.0: `{base}/dist/td.css` with assets 'dist'). */
        public static function stylesheetTag(?string $nonce = null): string
        {
            return '<link rel="stylesheet" href="' . self::e(self::assetBase() . '/td.css') . '"' . self::nonceAttr($nonce) . '>';
        }

        /**
         * v0.149.0 (K2, ADR 0055): the per-component stylesheets of `{kitDir}/dist/css/` needed by `$keys` (keys of
         * dist/css/manifest.json "components": an export short name such as 'button', 'input-field', 'lightbox', or an
         * internal key such as 'field' / 'glass'), as dist/css/-relative paths: their closures merged, de-duplicated and
         * sorted by the manifest "order" — 'base.css' first. One call per page: two separate lists on one page would load
         * shared files twice and break the order. An unknown / empty / non-string key or an empty list throws
         * InvalidArgumentException; a missing or malformed manifest throws RuntimeException.
         * @param array<int,string> $keys
         * @return array<int,string>
         */
        public static function cssFiles(array $keys): array
        {
            if ($keys === []) {
                throw new InvalidArgumentException('Td::cssFiles: give at least one key');
            }
            $m = self::cssManifest();
            $set = [];
            foreach ($keys as $key) {
                if (!is_string($key) || $key === '') {
                    throw new InvalidArgumentException('Td::cssFiles: keys must be non-empty strings');
                }
                if (!array_key_exists($key, $m['components'])) {
                    throw new InvalidArgumentException('Td::cssFiles: "' . $key . '" is not a key of dist/css/manifest.json');
                }
                foreach ($m['components'][$key] as $path) {
                    $set[$path] = true;
                }
            }
            $out = [];
            foreach ($m['order'] as $path) {
                if (isset($set[$path])) {
                    $out[] = $path;
                }
            }
            return $out;
        }

        /**
         * v0.149.0 (K2, ADR 0055): one `<link rel="stylesheet">` per file of cssFiles($keys) (`{base}/dist/css/…`), base.css
         * first, + optional nonce on each — print it INSTEAD of stylesheetTag(), before the site's own CSS. With
         * assets 'source' (no minified mirror) it prints stylesheetTag() (td.css, a superset). For one fixed set prefer a
         * kit profile (`{base}/dist/css/profiles/frontsite.css`, a single file); never mix a profile with these links.
         * @param array<int,string> $keys
         */
        public static function stylesheetTags(array $keys, ?string $nonce = null): string
        {
            if ($keys === []) {
                throw new InvalidArgumentException('Td::stylesheetTags: at least one key is required');
            }
            if (self::$assets !== 'dist') {
                foreach ($keys as $key) {
                    if (!is_string($key) || $key === '') {
                        throw new InvalidArgumentException('Td::stylesheetTags: keys must be non-empty strings');
                    }
                }
                return self::stylesheetTag($nonce);
            }
            $out = '';
            foreach (self::cssFiles($keys) as $path) {
                $out .= '<link rel="stylesheet" href="' . self::e(self::assetBase() . '/css/' . $path) . '"' . self::nonceAttr($nonce) . '>';
            }
            return $out;
        }

        /**
         * v0.149.0: `{kitDir}/dist/css/manifest.json` ({"schema":1,"order":[…],"components":{key:[…]},…}), read once per
         * configure(). Every path must be canonical (cssPathOk) and every closure path must be in "order".
         * @return array{order: array<int,string>, components: array<string,array<int,string>>}
         */
        private static function cssManifest(): array
        {
            if (self::$cssManifest !== null) {
                return self::$cssManifest;
            }
            $file = self::kitDir() . '/dist/css/manifest.json';
            if (!is_file($file)) {
                throw new RuntimeException('td-components: dist/css/manifest.json not found in the kit directory (kit < 0.149.0, '
                    . 'or dist/ not copied)');
            }
            $raw = @file_get_contents($file);
            if ($raw === false) {
                throw new RuntimeException('td-components: dist/css/manifest.json is not readable');
            }
            try {
                $data = json_decode($raw, true, 64, JSON_THROW_ON_ERROR);
            } catch (\JsonException $e) {
                throw new RuntimeException('td-components: dist/css/manifest.json is not valid JSON', 0, $e);
            }
            if (!is_array($data) || ($data['schema'] ?? null) !== 1 || !is_array($data['order'] ?? null)
                || !self::isList($data['order']) || !is_array($data['components'] ?? null) || self::isList($data['components'])) {
                throw new RuntimeException('td-components: dist/css/manifest.json must be {"schema":1,"order":[…],"components":{…}}');
            }
            $order = [];
            foreach ($data['order'] as $path) {
                if (!is_string($path) || !self::cssPathOk($path) || isset($order[$path])) {
                    throw new RuntimeException('td-components: dist/css/manifest.json has an invalid "order" entry');
                }
                $order[$path] = true;
            }
            $components = [];
            foreach ($data['components'] as $key => $list) {
                if (!is_string($key) || $key === '' || !is_array($list) || !self::isList($list) || $list === []) {
                    throw new RuntimeException('td-components: dist/css/manifest.json has an invalid component entry');
                }
                foreach ($list as $path) {
                    if (!is_string($path) || !isset($order[$path])) {
                        throw new RuntimeException('td-components: dist/css/manifest.json has a component path that is not in "order"');
                    }
                }
                $components[$key] = $list;
            }
            return self::$cssManifest = ['order' => array_keys($order), 'components' => $components];
        }

        /** v0.149.0: `base.css` or `components/<name>.css` (lower-case letters, digits, '-'; an allowlist like graphPathOk). */
        private static function cssPathOk(string $path): bool
        {
            return preg_match('~\A(?:base\.css|components/[a-z0-9][a-z0-9-]*\.css)\z~', $path) === 1;
        }

        private static function nonceAttr(?string $nonce): string
        {
            return $nonce === null || $nonce === '' ? '' : ' nonce="' . self::e($nonce) . '"';
        }

        // --- Escaping / attributes / URLs --------------------------------------------------------------------------

        /**
         * v0.50.0: mark markup produced by the site's OWN templates as trusted (td_carousel slides). Printed as is — never
         * wrap user input (descriptions, comments, names…): escape it inside your template first.
         */
        public static function html(string $html): TdTrustedHtml
        {
            return new TdTrustedHtml($html);
        }

        /** HTML escape for text nodes and double-quoted attribute values. */
        public static function e(string|int|float|null $value): string
        {
            return htmlspecialchars((string) $value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
        }

        /** Attribute names allowed from `attrs` options: `aria-*`, `data-*` or ALLOWED_ATTRS (positive allowlist). */
        public static function safeAttrName(string $name): bool
        {
            $l = strtolower($name);
            if (preg_match('/^(aria|data)-[a-z0-9][a-z0-9._-]*$/', $l)) {
                return true;
            }
            return in_array($l, self::ALLOWED_ATTRS, true);
        }

        /**
         * Render attributes: null/false are skipped, true = bare boolean attribute, the rest is escaped.
         * Names are checked with safeAttrName(); names in $taken (lowercase => true) are skipped and added to it —
         * so `attrs` can never duplicate an attribute the helper already printed.
         * @param array<string,string|int|float|bool|null> $attrs
         * @param array<string,bool> $taken
         */
        public static function attrs(array $attrs, array &$taken = []): string
        {
            return self::renderAttrs($attrs, $taken, false);
        }

        /**
         * @internal The helpers' OWN attributes (values already validated, e.g. href through safeUrl()): same as
         * attrs() without the name blocklist. Never pass caller-supplied attribute names here.
         */
        public static function ownAttrs(array $attrs, array &$taken = []): string
        {
            return self::renderAttrs($attrs, $taken, true);
        }

        private static function renderAttrs(array $attrs, array &$taken, bool $own): string
        {
            $out = '';
            foreach ($attrs as $k => $v) {
                $k = (string) $k;
                $l = strtolower($k);
                if ($v === null || $v === false || isset($taken[$l])) {
                    continue;
                }
                if ($own ? !preg_match('/^[a-z][a-z0-9:._-]*$/', $l) : !self::safeAttrName($k)) {
                    continue;
                }
                if (!is_scalar($v)) {
                    continue;
                }
                $taken[$l] = true;
                $out .= $v === true ? ' ' . $l : ' ' . $l . '="' . self::e((string) $v) . '"';
            }
            return $out;
        }

        /**
         * URL allowlist (same policy as <td-button href>): http:, https:, mailto:, tel:, relative paths and `#…`.
         * Tab/CR/LF and edge whitespace are stripped first (`java\tscript:`). Anything else → ''.
         */
        public static function safeUrl(string $url, bool $allowHttp = false): string
        {
            // Like the browser URL parser: tab/CR/LF removed anywhere, C0 controls + space trimmed at both ends.
            $url = trim((string) preg_replace('/[\t\r\n]+/', '', $url), "\x00..\x20\x7f");
            if ($url === '') {
                return '';
            }
            if (preg_match('/^([A-Za-z][A-Za-z0-9+.\-]*):/', $url, $m)) {
                $scheme = strtolower($m[1]);
                // http: only when the site opts in (Td::allowHttpLinks) — no HTTPS→HTTP downgrade by default
                $ok = in_array($scheme, ['https', 'mailto', 'tel'], true) || ($scheme === 'http' && ($allowHttp || self::$allowHttp));
                return $ok ? $url : '';
            }
            // No scheme: relative, root-relative, protocol-relative, query or fragment. A ':' before any '/', '?'
            // or '#' would be read as a scheme by the browser — refuse it.
            $firstSep = strcspn($url, '/?#');
            return strpos(substr($url, 0, $firstSep), ':') !== false ? '' : $url;
        }

        /**
         * v0.49.0 — port of src/utils/css-safe.js safeColor() (shared cases test/ssr/safe-color.cases.json): a string,
         * trimmed of JS whitespace, at most 64 characters, that is `#rgb[a]` / `#rrggbb[aa]`, an rgb() / rgba() / hsl() /
         * hsla() with numeric arguments only, or a letter-only name (≤ 24). Anything else (url(, var(, calc(, `;`, `"`,
         * non-strings…) → ''. For SVG presentation attributes (`fill`), never an inline style.
         */
        public static function safeColor(mixed $v): string
        {
            if (!is_string($v)) {
                return '';
            }
            $s = (string) preg_replace('/^[' . self::JS_WS . ']+|[' . self::JS_WS . ']+$/u', '', $v);
            if ($s === '' || (int) preg_match_all('/./su', $s) > 64) {
                return '';
            }
            if (preg_match('/^#([0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/iD', $s)
                || preg_match('/^(rgb|rgba|hsl|hsla)\([0-9.,%\/deg' . self::JS_WS . ']+\)$/iuD', $s)
                || (preg_match('/^[a-z]+$/iD', $s) && strlen($s) <= 24)) {
                return $s;
            }
            return '';
        }

        /** Class option → ' tok1 tok2' (valid class tokens only, like the JS CLASS_TOKEN). */
        public static function classTokens(string|array|null $class): string
        {
            $list = is_array($class) ? $class : preg_split('/\s+/', trim((string) $class));
            $ok = [];
            foreach ($list ?: [] as $c) {
                if (is_string($c) && preg_match('/^[A-Za-z_][A-Za-z0-9_-]*$/', $c)) {
                    $ok[] = $c;
                }
            }
            return $ok ? ' ' . implode(' ', array_unique($ok)) : '';
        }

        /** Unique id per request: {prefix}-{n} (prefix reduced to [A-Za-z0-9_-]). */
        public static function uid(string $prefix): string
        {
            $prefix = (string) preg_replace('/[^A-Za-z0-9_-]/', '', $prefix);
            return ($prefix !== '' ? $prefix : 'td') . '-' . (++self::$uid);
        }

        /** Download file name: path separators, reserved and control characters removed, max 200 chars. */
        public static function safeFilename(string $name): string
        {
            $name = (string) preg_replace('/[\/\\\\:*?"<>|\x00-\x1f\x7f]+/u', '', $name);
            $name = trim($name, " .");
            return preg_match('/^.{0,200}/us', $name, $m) ? $m[0] : '';
        }

        // --- Icons -------------------------------------------------------------------------------------------------

        /** @return array<string,array> core definitions from src/icons/icons.json */
        private static function kitIcons(): array
        {
            if (self::$kitIcons === null) {
                $file = self::kitDir() . '/src/icons/icons.json';
                $raw = is_file($file) ? file_get_contents($file) : false;
                if ($raw === false) {
                    throw new RuntimeException('td-components: src/icons/icons.json not found in the kit directory');
                }
                $json = json_decode($raw, true, 64, JSON_THROW_ON_ERROR);
                self::$kitIcons = is_array($json['icons'] ?? null) ? $json['icons'] : [];
                self::$kitAliases = null;
                if (is_array($json['aliases'] ?? null)) {
                    self::$kitAliases = [];
                    foreach ($json['aliases'] as $from => $to) {
                        if (is_string($to) && preg_match(self::ICON_NAME, (string) $from) && preg_match(self::ICON_NAME, $to)) {
                            self::$kitAliases[(string) $from] = $to;
                        }
                    }
                }
            }
            return self::$kitIcons;
        }

        /** @return array<string,string> alias => registry name (icons.json `aliases`, else the ALIASES fallback) */
        public static function iconAliases(): array
        {
            self::kitIcons();
            return self::$kitAliases ?? self::ALIASES;
        }

        /**
         * Register site icons (data only, validated like registerIcons() in JS). A name that already exists (core or
         * site) throws — prefix site icons (`site-camera`). Print them for the browser with
         * `json_encode(Td::siteIcons(), Td::JSON_FLAGS)` and call registerIcons() in a module when JS needs them too.
         * @param array<string,array{viewBox?:string,paint?:string,nodes:array}> $defs
         */
        public static function registerIcons(array $defs): void
        {
            $clean = [];
            foreach ($defs as $name => $def) {
                $name = (string) $name;
                if (!preg_match(self::ICON_NAME, $name)) {
                    throw new InvalidArgumentException("Td::registerIcons: invalid icon name \"$name\"");
                }
                if (isset(self::kitIcons()[$name]) || isset(self::$siteIcons[$name]) || isset($clean[$name])) {
                    throw new InvalidArgumentException("Td::registerIcons: icon \"$name\" already exists");
                }
                $clean[$name] = self::validateIcon($name, $def);
            }
            self::$siteIcons += $clean;
        }

        /** @return array<string,array> the icons registered with registerIcons() */
        public static function siteIcons(): array
        {
            return self::$siteIcons;
        }

        public static function hasIcon(string $name): bool
        {
            return self::iconDef($name) !== null;
        }

        /**
         * v0.94.0: the registered (canonical) name of `$name` — itself when registered
         * (core / site), else the target of a kit alias, else null. Same rule as resolveIconName() in JS.
         */
        public static function iconName(string $name): ?string
        {
            $def = self::iconDef($name);
            return $def === null ? null : (string) $def['_name'];
        }

        /**
         * v0.94.0: the icon search metadata — `[name => ['label' => …, 'keywords' => ['en' => […], 'vi' => […]]]` —
         * of the kit (src/icons/icons-search.json, read lazily on the FIRST call, then cached) merged with the site's
         * (registerIconSearchData). A missing / broken file → the site entries only + one E_USER_WARNING. An explicit API for
         * the server's own use (a server-side list / search); td_icon_picker() and Td::icon() never read it.
         * @return array<string,array{label:string,keywords:array{en:array<int,string>,vi:array<int,string>}}>
         */
        public static function iconSearchData(): array
        {
            if (self::$kitSearch === null) {
                // the WHOLE file is validated like scripts/build-icons.mjs does ($schema, keys = the kit icon set, every
                // entry by the registerIconSearchData rules); the cache is set only when all of it passes
                $file = self::kitDir() . '/src/icons/icons-search.json';
                $raw = is_file($file) ? file_get_contents($file) : false;
                try {
                    if ($raw === false) {
                        throw new RuntimeException('not found');
                    }
                    $json = json_decode($raw, true, 64, JSON_THROW_ON_ERROR);
                    if (!is_array($json) || ($json['$schema'] ?? null) !== self::ICON_SEARCH_SCHEMA) {
                        throw new RuntimeException('"$schema" must be "' . self::ICON_SEARCH_SCHEMA . '"');
                    }
                    $icons = $json['icons'] ?? null;
                    if (!is_array($icons) || ($icons !== [] && self::isList($icons))) {
                        throw new RuntimeException('no "icons" object');
                    }
                    $kit = self::kitIcons();
                    if (count($icons) !== count($kit)) { // cheap first: no walk of an oversized / partial set
                        throw new RuntimeException('"icons" must hold exactly the ' . count($kit) . ' kit icons, got ' . count($icons));
                    }
                    $clean = [];
                    foreach ($icons as $name => $entry) {
                        $name = (string) $name;
                        if (!isset($kit[$name])) {
                            throw new RuntimeException('"' . substr($name, 0, 80) . '" is not a kit icon');
                        }
                        $clean[$name] = self::validateSearchEntry($name, $entry);
                    }
                    self::$kitSearch = $clean;
                } catch (\Throwable $e) {
                    self::$kitSearch = [];
                    trigger_error('Td::iconSearchData: src/icons/icons-search.json could not be read (' . $e->getMessage() . '); kit search metadata empty', E_USER_WARNING);
                }
            }
            return self::$kitSearch + self::$siteSearch;
        }

        /**
         * v0.94.0 (of registerIconSearchData() in JS): search metadata for SITE icons. Rules of
         * src/icons/icon-search-schema.js: name = icon name rule, not a core icon, not already given metadata; entry exactly
         * `label` + `keywords` (`en` + `vi`); every text a string, NFC (without intl: no combining mark at all), trimmed, 1–48 characters, no control
         * character; 1–12 keywords per language, no two equal after folding; at most 2000 entries per call. Anything invalid
         * → InvalidArgumentException and NOTHING of the batch is registered. Register the same data in JS for the picker.
         * @param array<string,array{label:string,keywords:array{en:array<int,string>,vi:array<int,string>}}> $defs
         */
        public static function registerIconSearchData(array $defs): void
        {
            if (count($defs) > self::ICON_SEARCH_ENTRIES_MAX) {
                throw new InvalidArgumentException('Td::registerIconSearchData: at most ' . self::ICON_SEARCH_ENTRIES_MAX . ' entries per call');
            }
            $clean = [];
            foreach ($defs as $name => $entry) {
                $name = (string) $name;
                if (!preg_match(self::ICON_NAME, $name)) {
                    throw new InvalidArgumentException('Td::registerIconSearchData: invalid icon name "' . substr($name, 0, 80) . '"');
                }
                if (isset(self::kitIcons()[$name])) {
                    throw new InvalidArgumentException("Td::registerIconSearchData: \"$name\" is a core icon (its metadata is the kit's)");
                }
                if (isset(self::$siteSearch[$name])) {
                    throw new InvalidArgumentException("Td::registerIconSearchData: \"$name\" already has search metadata");
                }
                $clean[$name] = self::validateSearchEntry($name, $entry);
            }
            self::$siteSearch += $clean; // all or nothing
        }

        /** @internal search key of a text (= foldSearchText() in JS): no diacritics, lower case, đ → d, - _ → space, collapsed. */
        public static function foldSearchText(string $s): string
        {
            if (self::hasIntl()) {
                $s = (string) \Normalizer::normalize($s, \Normalizer::FORM_D);
            } else {
                // without intl: precomposed Vietnamese letters → ASCII base (VI_FOLD; other scripts are not folded)
                $s = strtr($s, self::viFold());
            }
            $s = (string) preg_replace('/\p{M}/u', '', $s);
            // no mbstring (plain PHP ≥ 8.0): ASCII always; other upper-case letters through IntlChar when intl is there
            $s = strtolower($s);
            if (self::hasIntl() && class_exists('IntlChar')) {
                $s = (string) preg_replace_callback('/\p{Lu}/u', static fn (array $m): string => (string) \IntlChar::tolower($m[0]), $s);
            }
            $s = str_replace(['đ', 'Đ', '-', '_'], ['d', 'd', ' ', ' '], $s);
            return trim((string) preg_replace('/[\s' . self::JS_WS . ']+/u', ' ', $s), ' ');
        }

        /**
         * @internal v0.105.0 td_avatar(): the upper-case first grapheme of $name, '?' when empty / not valid UTF-8.
         * Leading Unicode white space skipped; grapheme = PCRE `\X` (core: NFD "E\u{303}" and joined emoji stay whole).
         * Upper case WITHOUT any extension requirement (plain PHP ≥ 8, no mbstring call anywhere in this file):
         * IntlChar::toupper per code point when intl is there → else ASCII a–z + the Vietnamese lower → upper table (by code point, whatever the name's language; other letters
         * are left as they are).
         */
        public static function avatarInitial(mixed $name): string
        {
            if (!is_string($name) || preg_match('//u', $name) !== 1) {
                return '?';
            }
            $s = (string) preg_replace('/^[\s' . self::JS_WS . ']+/u', '', $name);
            if ($s === '' || preg_match('/^\X/u', $s, $m) !== 1 || $m[0] === '') {
                return '?';
            }
            $g = $m[0];
            if (!self::$noIntl && class_exists('IntlChar')) {
                return (string) preg_replace_callback('/./su', static fn (array $c): string => (string) \IntlChar::toupper($c[0]), $g);
            }
            static $vi = null;
            if ($vi === null) {
                $lo = preg_split('//u', 'àáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵđ', -1, PREG_SPLIT_NO_EMPTY) ?: [];
                $up = preg_split('//u', 'ÀÁẢÃẠĂẰẮẲẴẶÂẦẤẨẪẬÈÉẺẼẸÊỀẾỂỄỆÌÍỈĨỊÒÓỎÕỌÔỒỐỔỖỘƠỜỚỞỠỢÙÚỦŨỤƯỪỨỬỮỰỲÝỶỸỴĐ', -1, PREG_SPLIT_NO_EMPTY) ?: [];
                $vi = array_combine($lo, $up);
            }
            return strtr(strtr($g, 'abcdefghijklmnopqrstuvwxyz', 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'), $vi);
        }

        /** @internal ext-intl usable for the icon search text rules (false when missing or forced off by the tests). */
        private static function hasIntl(): bool
        {
            return !self::$noIntl && class_exists('Normalizer');
        }

        /** @return array<string,string> Vietnamese letter → ASCII base (strtr map of VI_FOLD) */
        private static function viFold(): array
        {
            if (self::$viFold === null) {
                self::$viFold = [];
                foreach (self::VI_FOLD as $to => $from) {
                    foreach (preg_split('//u', $from, -1, PREG_SPLIT_NO_EMPTY) ?: [] as $ch) {
                        self::$viFold[$ch] = $to;
                    }
                }
            }
            return self::$viFold;
        }

        /** @internal PHP 8.0 array_is_list(). */
        private static function isList(array $a): bool
        {
            $i = 0;
            foreach ($a as $k => $_) {
                if ($k !== $i++) {
                    return false;
                }
            }
            return true;
        }

        /**
         * @internal The ONE string rule of the icon search data (label / keyword / group label / value label): a UTF-8 string
         * of 1–48 code points, trimmed (ECMAScript trim), no control character, NFC. Anything else throws.
         */
        private static function searchText(mixed $v, string $at): string
        {
            if (!is_string($v)) {
                throw new InvalidArgumentException("$at must be a UTF-8 string");
            }
            // cheap byte guard before any regex work: 48 code points are at most 4 × 48 bytes
            if (strlen($v) > self::ICON_SEARCH_TEXT_MAX * 4) {
                throw new InvalidArgumentException("$at must be 1–" . self::ICON_SEARCH_TEXT_MAX . ' characters');
            }
            if (!preg_match('//u', $v)) {
                throw new InvalidArgumentException("$at must be a UTF-8 string");
            }
            $n = (int) preg_match_all('/./us', $v);
            if ($n < 1 || $n > self::ICON_SEARCH_TEXT_MAX) {
                throw new InvalidArgumentException("$at must be 1–" . self::ICON_SEARCH_TEXT_MAX . ' characters');
            }
            if ((string) preg_replace('/^[' . self::JS_WS . ']+|[' . self::JS_WS . ']+$/u', '', $v) !== $v) {
                throw new InvalidArgumentException("$at must be trimmed");
            }
            if (preg_match('/\p{Cc}/u', $v)) {
                throw new InvalidArgumentException("$at contains a control character");
            }
            // without intl: any combining mark is refused (stricter than NFC, safe: every Vietnamese letter exists
            // precomposed; a text of another script that needs a mark in NFC is refused there)
            if (self::hasIntl() ? !\Normalizer::isNormalized($v, \Normalizer::FORM_C) : preg_match('/\p{M}/u', $v)) {
                throw new InvalidArgumentException("$at must be NFC");
            }
            return $v;
        }

        /**
         * @internal v0.96.1: `$v` when it is a valid text of the search data (see searchText), else null — for the
         * `value_label` option of td_icon_picker().
         */
        public static function iconText(mixed $v): ?string
        {
            try {
                return self::searchText($v, 'text');
            } catch (InvalidArgumentException) {
                return null;
            }
        }

        /** @return array{label:string,keywords:array{en:array<int,string>,vi:array<int,string>}} */
        private static function validateSearchEntry(string $name, mixed $entry): array
        {
            $where = "Td::registerIconSearchData(\"$name\")";
            $keys = static function (mixed $obj, array $allowed, string $at): void {
                if (!is_array($obj)) {
                    throw new InvalidArgumentException("$at must be an object");
                }
                // one pass, early exit on the first non-string / unknown key (no array_keys / isList over a huge array)
                foreach ($obj as $k => $_) {
                    if (!is_string($k)) {
                        throw new InvalidArgumentException("$at must be an object");
                    }
                    if (!in_array($k, $allowed, true)) {
                        throw new InvalidArgumentException("$at: unknown key \"$k\"");
                    }
                }
                foreach ($allowed as $k) {
                    if (!array_key_exists($k, $obj)) {
                        throw new InvalidArgumentException("$at: missing \"$k\"");
                    }
                }
            };
            $text = static fn (mixed $v, string $at): string => self::searchText($v, $at);
            $keys($entry, ['label', 'keywords'], $where);
            $label = $text($entry['label'], "$where: label");
            $keys($entry['keywords'], ['en', 'vi'], "$where: keywords");
            $out = [];
            foreach (['en', 'vi'] as $lang) {
                $list = $entry['keywords'][$lang];
                if (!is_array($list) || !self::isList($list) || count($list) < 1 || count($list) > self::ICON_SEARCH_KEYWORDS_MAX) {
                    throw new InvalidArgumentException("$where: keywords.$lang must be a list of 1–" . self::ICON_SEARCH_KEYWORDS_MAX . ' strings');
                }
                $seen = [];
                $out[$lang] = [];
                foreach ($list as $i => $kw) {
                    $s = $text($kw, "$where: keywords.$lang" . "[$i]");
                    $key = self::foldSearchText($s);
                    if ($key === '') {
                        throw new InvalidArgumentException("$where: keywords.$lang" . "[$i] has no searchable character");
                    }
                    if (isset($seen[$key])) {
                        throw new InvalidArgumentException("$where: keywords.$lang" . "[$i] duplicates another keyword");
                    }
                    $seen[$key] = true;
                    $out[$lang][] = $s;
                }
            }
            return ['label' => $label, 'keywords' => $out];
        }

        /**
         * v0.56.0: register (or replace) action presets of td_action_button — the PHP twin of
         * `TdActionButton.registerPreset()` (same rules: kebab-case name, non-empty label (trimmed), tone standard |
         * warning | danger (default standard), an icon Td::hasIcon() knows). Anything invalid → InvalidArgumentException
         * and NOTHING of the batch is registered. A site preset wins over the kit preset of the same name. Register the
         * same presets in JS too: an element-mode host whose label differs from the JS one re-renders (safe) with JS's.
         * @param array<string,array{icon:string,label:string,tone?:string}> $defs
         */
        public static function registerActionPresets(array $defs): void
        {
            $clean = [];
            foreach ($defs as $name => $def) {
                $name = (string) $name;
                if (!preg_match('/^[a-z0-9]+(?:-[a-z0-9]+)*$/', $name)) {
                    throw new InvalidArgumentException('Td::registerActionPresets: invalid name (kebab-case [a-z0-9-])');
                }
                if (!is_array($def)) {
                    throw new InvalidArgumentException("Td::registerActionPresets(\"$name\"): definition must be an array");
                }
                $label = isset($def['label']) && is_string($def['label'])
                    ? (string) preg_replace('/^[' . self::JS_WS . ']+|[' . self::JS_WS . ']+$/u', '', $def['label']) : '';
                if ($label === '') {
                    throw new InvalidArgumentException("Td::registerActionPresets(\"$name\"): label must be a non-empty string");
                }
                $tone = array_key_exists('tone', $def) ? $def['tone'] : 'standard'; // Codex impl r1 #1: an explicit null is invalid (as JS)
                if (!in_array($tone, self::ACTION_TONES, true)) {
                    throw new InvalidArgumentException("Td::registerActionPresets(\"$name\"): tone must be standard | warning | danger");
                }
                $icon = $def['icon'] ?? null;
                if (!is_string($icon) || !self::hasIcon($icon)) {
                    throw new InvalidArgumentException("Td::registerActionPresets(\"$name\"): unknown icon");
                }
                $clean[$name] = [$icon, $label, $tone];
            }
            self::$sitePresets = $clean + self::$sitePresets; // all or nothing
        }

        /**
         * v0.56.0: the preset of a canonical key — a site preset (registerActionPresets) first, then Td::ACTION_PRESETS.
         * @return array{0:string,1:string,2:string}|null
         */
        public static function actionPreset(string $key): ?array
        {
            return self::$sitePresets[$key] ?? self::ACTION_PRESETS[$key] ?? null;
        }

        private static function validateIcon(string $name, mixed $def): array
        {
            if (!is_array($def)) {
                throw new InvalidArgumentException("icon \"$name\": definition must be an array");
            }
            $viewBox = (string) ($def['viewBox'] ?? '0 0 24 24');
            if (!preg_match(self::ICON_VIEWBOX, $viewBox)) {
                throw new InvalidArgumentException("icon \"$name\": invalid viewBox");
            }
            $paint = $def['paint'] ?? 'stroke';
            if ($paint !== 'stroke' && $paint !== 'fill') {
                throw new InvalidArgumentException("icon \"$name\": paint must be \"stroke\" or \"fill\"");
            }
            $nodes = $def['nodes'] ?? null;
            if (!is_array($nodes) || $nodes === [] || count($nodes) > 64) {
                throw new InvalidArgumentException("icon \"$name\": nodes must be a non-empty array (max 64)");
            }
            $out = [];
            foreach (array_values($nodes) as $i => $node) {
                if (!is_array($node) || count($node) !== 2 || !isset($node[0], $node[1]) || !is_array($node[1])) {
                    throw new InvalidArgumentException("icon \"$name\": node $i must be [tag, attrs]");
                }
                [$tag, $attrs] = $node;
                if (!in_array($tag, self::ICON_TAGS, true)) {
                    throw new InvalidArgumentException("icon \"$name\": tag not allowed");
                }
                $ca = [];
                foreach ($attrs as $k => $v) {
                    $rule = self::ICON_ATTRS[(string) $k] ?? null;
                    $v = is_scalar($v) ? (string) $v : '';
                    if ($rule === null || strlen($v) > 8000 || !preg_match($rule, $v)) {
                        throw new InvalidArgumentException("icon \"$name\": attribute \"$k\" not allowed or invalid");
                    }
                    $ca[(string) $k] = $v;
                }
                $out[] = [$tag, $ca];
            }
            return ['viewBox' => $viewBox, 'paint' => $paint, 'nodes' => $out];
        }

        private static function iconDef(string $name): ?array
        {
            $all = self::kitIcons();
            $aliases = self::iconAliases();
            if (!isset($all[$name]) && !isset(self::$siteIcons[$name]) && isset($aliases[$name])) {
                $name = $aliases[$name];
            }
            $def = $all[$name] ?? self::$siteIcons[$name] ?? null;
            return is_array($def) ? $def + ['_name' => $name] : null;
        }

        /**
         * `svg.td-icon.td-icon--{s|m|l}[data-icon]` — same markup as tdIcon() in JS. Decorative (aria-hidden) unless
         * $label is given (role="img" + aria-label + <title>). Unknown name → ''.
         * v0.26.0: $size may also be an integer 8–128 (px) → `svg.td-icon` + width / height, like tdIcon(name, { size: n })
         * (td_empty's icon slot); any other integer → 'm'.
         * v0.104.0: $variant 'filled' → the `<name>-filled` icon when it exists, else the outline (any other value = outline),
         * like tdIcon(name, { variant: 'filled' }).
         */
        public static function icon(string $name, string|int $size = 'm', string $label = '', string $class = '', string $variant = ''): string
        {
            $def = self::iconDef($name);
            if ($def === null) {
                return '';
            }
            if ($variant === 'filled') {
                $filled = self::iconDef($def['_name'] . '-filled');
                if ($filled !== null) {
                    $def = $filled;
                }
            }
            $px = is_int($size) && $size >= 8 && $size <= 128 ? $size : null;
            $size = in_array($size, ['s', 'm', 'l'], true) ? $size : 'm';
            $label = trim($label);
            $out = '<svg class="td-icon' . ($px === null ? ' td-icon--' . $size : '') . self::e(self::classTokens($class)) . '" data-icon="'
                . self::e($def['_name']) . '" viewBox="' . self::e((string) ($def['viewBox'] ?? '0 0 24 24')) . '"'
                . ($px === null ? '' : ' width="' . $px . '" height="' . $px . '"');
            $out .= ($def['paint'] ?? 'stroke') === 'fill'
                ? ' fill="currentColor"'
                : ' fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';
            $out .= $label !== '' ? ' role="img" aria-label="' . self::e($label) . '"' : ' aria-hidden="true"';
            $out .= ' focusable="false">';
            if ($label !== '') {
                $out .= '<title>' . self::e($label) . '</title>';
            }
            foreach (($def['nodes'] ?? []) as $node) {
                if (!is_array($node) || !in_array($node[0] ?? null, self::ICON_TAGS, true) || !is_array($node[1] ?? null)) {
                    continue;
                }
                $out .= '<' . $node[0];
                foreach ($node[1] as $k => $v) {
                    if (isset(self::ICON_ATTRS[(string) $k]) && is_scalar($v)) {
                        $out .= ' ' . $k . '="' . self::e((string) $v) . '"';
                    }
                }
                $out .= '/>';
            }
            return $out . '</svg>';
        }

        // --- Shared option helpers ---------------------------------------------------------------------------------

        /** @internal Normalised E1 native attributes (whitelisted values) from options; invalid values dropped. */
        public static function inputHints(array $o): array
        {
            $out = [];
            if (isset($o['autocomplete']) && is_scalar($o['autocomplete'])) {
                $v = strtolower(trim(preg_replace('/\s+/', ' ', (string) $o['autocomplete'])));
                if ($v !== '' && preg_match('/^[a-z0-9 -]+$/', $v)) {
                    $out['autocomplete'] = $v;
                }
            }
            $enums = [
                'inputmode' => ['none', 'text', 'decimal', 'numeric', 'tel', 'search', 'email', 'url'],
                'enterkeyhint' => ['enter', 'done', 'go', 'next', 'previous', 'search', 'send'],
                'autocapitalize' => ['off', 'none', 'on', 'sentences', 'words', 'characters'],
            ];
            foreach ($enums as $k => $allowed) {
                if (isset($o[$k]) && is_scalar($o[$k]) && in_array(strtolower((string) $o[$k]), $allowed, true)) {
                    $out[$k] = strtolower((string) $o[$k]);
                }
            }
            if (array_key_exists('spellcheck', $o) && $o['spellcheck'] !== null) {
                $s = $o['spellcheck'];
                if ($s === true || $s === 'true') {
                    $out['spellcheck'] = 'true';
                } elseif ($s === false || $s === 'false') {
                    $out['spellcheck'] = 'false';
                }
            }
            if (!empty($o['autofocus'])) {
                $out['autofocus'] = true;
            }
            return $out;
        }

        /** @internal Integer option as a string ('' / invalid → null). */
        public static function intOpt(mixed $v, int $min = 0): ?string
        {
            if ($v === null || $v === '' || !is_numeric($v)) {
                return null;
            }
            $n = (int) $v;
            return $n >= $min ? (string) $n : null;
        }

        /**
         * v0.46.0: the td-diff model (= normalize() of src/utils/diff-model.js) — for tests / apps that need the counts.
         * $input: ['items' => [...]] or ['before' => json|stdClass|array|null, 'after' => …, 'fields' => [...]] (snapshot
         * JSON strings are decoded like td_diff_snapshots()). $o: labels, json (bool).
         * @return array{rows: array, counts: array, notes: array, json: ?array}
         */
        public static function diffModel(array $input, array $o = []): array
        {
            $L = td__diff_labels($o['labels'] ?? null);
            if (!array_key_exists('items', $input)) {
                $input['decode'] = true;
            }
            return td__diff_model($input, $L, !empty($o['json']), 'Td::diffModel');
        }
    }
}

namespace {

    use TdComponents\Td;

    /** @return array<string,string> kit import map entries (+ $extra). See Td::importMap(). */
    function td_import_map(array $extra = []): array
    {
        return Td::importMap($extra);
    }

    function td_import_map_tag(array $extra = [], ?string $nonce = null): string
    {
        return Td::importMapTag($extra, $nonce);
    }

    function td_stylesheet_tag(?string $nonce = null): string
    {
        return Td::stylesheetTag($nonce);
    }

    /** v0.149.0 (ADR 0055): Td::stylesheetTags() — the per-component stylesheets of $keys (base.css first). */
    function td_stylesheet_tags(array $keys, ?string $nonce = null): string
    {
        return Td::stylesheetTags($keys, $nonce);
    }

    function td_icon(string $name, string $size = 'm', string $label = '', string $variant = ''): string
    {
        return Td::icon($name, $size, $label, '', $variant);
    }

    /**
     * @internal v0.160.0 (ADR 0059): the `density` option of td_button / td_action_button (element mode) — exactly
     * `'compact'` or `'field'`, anything else (case variants, true, 1, null, arrays) = no attribute (the default).
     */
    function td__button_density(array $o): ?string
    {
        $d = $o['density'] ?? null;
        return $d === 'compact' || $d === 'field' ? $d : null;
    }

    /**
     * Standalone native button (`button.td-btn…`), or `a.td-btn…` when `href` is given (E3 link contract).
     * Options: variant primary|secondary|success|danger|info|warning|ghost|plain (default secondary — 135 compatible; `plain` v0.69.0:
     * a text action inside a line of text, no horizontal padding),
     * size sm|md|lg (xs → sm), icon, icon_position left|right, type button|submit|reset, name, value, disabled,
     * loading, full_width, aria_label, tooltip, id, class, attrs; link only: href, target, download.
     * v0.25.0 `element` (bool, default Td::configure ssr_elements = false): print the `<td-button
     * data-td-ssr="button@1">` host + the exact control <td-button> renders (works without JS; hydrated in place by
     * `@dazzxq/td-components/button` — no flash). id / class then go on the host; see the projection table in
     * docs/guides/php-adapter.md.
     * v0.160.0 (ADR 0059): `density` => 'compact' | 'field' (element mode only: it is the host attribute; any other value,
     * and native mode, print nothing).
     */
    function td_button(string $label, array $o = []): string
    {
        return td__button($label, $o, false);
    }

    /**
     * @internal td_button / td_link. $bare (td_link `bare => true` only, v0.18.0 F7): a plain `<a>` — no `td-btn…`
     * classes and no button children (icon / label span / spinner), only the site's `class`; same URL allowlist,
     * target, rel, download, disabled (→ no href) as the button link. variant/size/full_width/icon/loading are ignored.
     * v0.96.0 $kitMarkers (internal, td_page_actions only — never from a site): `data-td-tone` (primary|danger),
     * `data-td-in-menu` (bool), `data-td-menu` (string), `hidden` (bool) on the DIRECT child of <td-page-actions>: the
     * <td-button> host in element mode (the control keeps the exact button@1 structure, so hydrate still adopts it),
     * the <button> / <a> itself otherwise. They win over any `attrs` key of the same name.
     */
    function td__button(string $label, array $o, bool $bare, array $kitMarkers = []): string
    {
        $markers = td__kit_markers($kitMarkers);
        $variant = in_array($o['variant'] ?? null, Td::VARIANTS, true) ? $o['variant'] : 'secondary';
        $size = ($o['size'] ?? 'md') === 'xs' ? 'sm' : (in_array($o['size'] ?? null, Td::SIZES, true) ? $o['size'] : 'md');
        $isLink = array_key_exists('href', $o) && $o['href'] !== null;
        $bare = $bare && $isLink;
        $loading = !$bare && !empty($o['loading']);
        $disabled = !empty($o['disabled']);
        $class = $bare
            ? (ltrim(Td::classTokens($o['class'] ?? null)) ?: null)
            : 'td-btn td-btn--' . $variant . ' td-btn--' . $size . (!empty($o['full_width']) ? ' td-btn--full' : '')
                . Td::classTokens($o['class'] ?? null);
        $tooltip = isset($o['tooltip']) && is_scalar($o['tooltip']) && (string) $o['tooltip'] !== '' ? (string) $o['tooltip'] : null;
        $aria = isset($o['aria_label']) && is_scalar($o['aria_label']) && (string) $o['aria_label'] !== '' ? (string) $o['aria_label'] : null;

        if ($isLink) {
            $href = Td::safeUrl((string) $o['href']);
            $target = in_array($o['target'] ?? null, Td::TARGETS, true) ? $o['target'] : null;
            $download = null;
            if (($o['download'] ?? null) === true) {
                $download = true;
            } elseif (isset($o['download']) && is_string($o['download'])) {
                $download = Td::safeFilename($o['download']);
                $download = $download === '' ? true : $download;
            }
            // E3: disabled/loading links have no href; a REJECTED href makes the link disabled too (like <td-button href>)
            $rejected = $href === '';
            $inert = $disabled || $loading || $rejected;
            $attrs = [
                'class' => $class,
                'href' => !$inert && $href !== '' ? $href : null,
                'target' => $target,
                'rel' => $target === '_blank' ? 'noopener noreferrer' : null,
                'download' => $download,
                'id' => $o['id'] ?? null,
                'role' => $inert ? 'link' : null, // an <a> without href has no link role of its own
                'aria-disabled' => $inert ? 'true' : null,
                'aria-busy' => $loading ? 'true' : null,
                'tabindex' => ($disabled || $rejected) ? '-1' : ($loading ? '0' : null),
                'aria-label' => $aria,
                'data-tooltip' => $tooltip,
            ];
            $tag = 'a';
        } else {
            $type = in_array($o['type'] ?? null, ['button', 'submit', 'reset'], true) ? $o['type'] : 'button';
            $attrs = [
                'class' => $class,
                'type' => $type,
                'id' => $o['id'] ?? null,
                'name' => isset($o['name']) && is_scalar($o['name']) && (string) $o['name'] !== '' ? (string) $o['name'] : null,
                'value' => isset($o['value']) && is_scalar($o['value']) ? (string) $o['value'] : null,
                // Loading keeps the component contract (aria-busy + aria-disabled) AND is natively disabled: without
                // JS nothing else would stop a second submit.
                'disabled' => $disabled || $loading,
                'aria-busy' => $loading ? 'true' : null,
                'aria-disabled' => $loading ? 'true' : null,
                'aria-label' => $aria,
                'data-tooltip' => $tooltip,
            ];
            $tag = 'button';
        }
        // v0.25.0 element mode (ADR 0012): per call `element` (true/false) overrides Td::configure ssr_elements.
        // Never for a bare link (no component contract).
        $element = !$bare && (array_key_exists('element', $o) && $o['element'] !== null ? (bool) $o['element'] : Td::ssrElements());
        $extra = is_array($o['attrs'] ?? null) ? $o['attrs'] : [];
        $taken = [];
        $lift = [];
        if ($element) {
            // The control carries only kit classes; id / site class belong to the host (component API).
            $attrs['id'] = null;
            $attrs['class'] = 'td-btn td-btn--' . $variant . ' td-btn--' . $size . (!empty($o['full_width']) ? ' td-btn--full' : '');
            // aria-label / ARIA state from `attrs` is lifted to the host (the component forwards it to the control);
            // forwarded ARIA goes through the component's own whitelist so the control is the same before / after.
            $lift = td__button_lift($extra);
            $attrs['aria-label'] = $aria ?? ($lift['aria-label'] ?? null);
            foreach ($extra as $k => $v) {
                $l = strtolower((string) $k);
                if (in_array($l, ['aria-label', 'aria-pressed', 'aria-expanded', 'aria-haspopup', 'aria-controls'], true)) {
                    unset($extra[$k]);
                }
            }
            foreach (['aria-pressed', 'aria-expanded', 'aria-haspopup', 'aria-controls'] as $a) {
                if (isset($lift[$a])) {
                    $extra[$a] = $lift[$a];
                }
            }
            // Review round 1 (IMPL-1): EVERY name the component owns is reserved, even when its value is false / null —
            // an `attrs` entry can never put state (disabled, aria-busy…) on the control that hydrate would then undo.
            // Exception: tabindex / role on a link that is not inert stay genuine pass-through (restored by the
            // component when its state clears).
        }
        $html = '<' . $tag . Td::ownAttrs($attrs, $taken);
        if ($element) {
            // Review round 2: `data-td-*` is the kit's internal namespace (icon slots…) — never passed to the control.
            // Names are case-insensitive in HTML and Td::attrs() keys $taken in lower case → normalise first
            // (review round 3: `DATA-TD-ICON` must not slip through).
            foreach (array_keys($extra) as $k) {
                $l = strtolower((string) $k);
                if (strncmp($l, 'data-td-', 8) === 0) {
                    $taken[$l] = true;
                }
            }
            $taken['density'] = true; // ADR 0059: the host owns it (the `density` option), `attrs` cannot put it on the control
            foreach (array_keys($attrs) as $k) {
                $l = strtolower((string) $k);
                if ($isLink && in_array($l, ['tabindex', 'role'], true) && $attrs[$k] === null) {
                    continue;
                }
                $taken[$l] = true;
            }
        }
        if (!$element) {
            $html .= Td::ownAttrs($markers, $taken);
        }
        $html .= Td::attrs($extra, $taken) . '>';
        if ($bare) {
            return $html . Td::e($label) . '</a>';
        }
        $icon = '';
        $iconName = null;
        if (!empty($o['icon']) && is_string($o['icon'])) {
            $svg = Td::icon($o['icon'], 's');
            if ($svg !== '') {
                $iconName = $o['icon'];
                // element mode: the exact slot <td-button> renders (data-td-icon + size), already filled
                $icon = $element
                    ? '<span class="td-btn__icon" data-td-icon="' . Td::e($iconName) . '" data-td-icon-size="s" aria-hidden="true">' . $svg . '</span>'
                    : '<span class="td-btn__icon" aria-hidden="true">' . $svg . '</span>';
            }
        }
        $right = ($o['icon_position'] ?? 'left') === 'right';
        $text = $label !== '' ? '<span class="td-btn__label">' . Td::e($label) . '</span>' : '';
        $html .= $right ? $text . $icon : $icon . $text;
        $html .= '<span class="td-btn__spinner td-spinner td-spinner--sm" aria-hidden="true"' . ($loading ? '' : ' hidden') . '>'
            . '<svg class="td-spinner__svg" viewBox="0 0 50 50" aria-hidden="true" focusable="false">'
            . '<circle class="td-spinner__track" cx="25" cy="25" r="20"></circle>'
            . '<circle class="td-spinner__arc" cx="25" cy="25" r="20"></circle></svg></span>';
        $html .= '</' . $tag . '>';
        if (!$element) {
            return $html;
        }
        // Host attributes (projection table, docs/guides/php-adapter.md): explicit values (PHP default variant
        // `secondary` ≠ JS default `primary`), state the JS component reads on hydrate.
        $hostAttrs = [
            'id' => $o['id'] ?? null,
            'class' => ltrim(Td::classTokens($o['class'] ?? null)) ?: null,
            'data-td-ssr' => Td::SSR_BUTTON,
            'variant' => $variant,
            'size' => $size,
            'density' => td__button_density($o), // v0.160.0 (ADR 0059): host attribute only (CSS hook), never on the control
            'full-width' => !empty($o['full_width']),
            'icon' => $iconName,
            'icon-position' => $iconName !== null && $right ? 'right' : null,
            'label' => $label !== '' ? $label : null,
        ];
        if ($isLink) {
            // a rejected URL keeps link mode with an empty href (the component renders it inert, like the control)
            $hostAttrs += ['href' => $href, 'target' => $target, 'download' => $download];
        } else {
            $hostAttrs += ['type' => $attrs['type'], 'name' => $attrs['name'], 'value' => $attrs['value']];
        }
        $hostAttrs += [
            'disabled' => $disabled,
            'loading' => $loading,
            'aria-label' => $attrs['aria-label'],
            'aria-pressed' => $lift['aria-pressed'] ?? null,
            'aria-expanded' => $lift['aria-expanded'] ?? null,
            'aria-haspopup' => $lift['aria-haspopup'] ?? null,
            'aria-controls' => $lift['aria-controls'] ?? null,
        ];
        $hostTaken = [];
        return '<td-button' . Td::ownAttrs($markers + $hostAttrs, $hostTaken) . '>' . $html . '</td-button>';
    }

    /**
     * @internal v0.96.0: the kit markers td__button accepts (fixed keys, fixed values; anything else dropped).
     * @return array<string,string|bool>
     */
    function td__kit_markers(array $m): array
    {
        $out = [];
        $tone = $m['data-td-tone'] ?? null;
        if ($tone === 'primary' || $tone === 'danger') {
            $out['data-td-tone'] = $tone;
        }
        if (($m['data-td-in-menu'] ?? false) === true) {
            $out['data-td-in-menu'] = true;
        }
        $menu = $m['data-td-menu'] ?? null;
        if (is_string($menu) && trim($menu) !== '') {
            $out['data-td-menu'] = trim($menu);
        }
        if (($m['hidden'] ?? false) === true) {
            $out['hidden'] = true;
        }
        return $out;
    }

    /**
     * @internal Element mode: aria-label / forwarded ARIA from `attrs` (first spelling wins, case-insensitive), with the
     * whitelist of <td-button> (FORWARDED_ARIA in src/form/td-button.js): enumerated values trimmed + lower-cased, an
     * IDREF list kept verbatim unless blank; anything else dropped.
     * @return array<string,string>
     */
    function td__button_lift(array $extra): array
    {
        $enums = [
            'aria-pressed' => ['true', 'false', 'mixed'],
            'aria-expanded' => ['true', 'false'],
            'aria-haspopup' => ['true', 'false', 'menu', 'listbox', 'tree', 'grid', 'dialog'],
        ];
        $out = [];
        foreach ($extra as $k => $v) {
            $l = strtolower((string) $k);
            if (isset($out[$l]) || !is_scalar($v) || is_bool($v)) {
                continue;
            }
            $v = (string) $v;
            if ($l === 'aria-label' && $v !== '') {
                $out[$l] = $v;
            } elseif ($l === 'aria-controls' && trim($v) !== '') {
                $out[$l] = $v;
            } elseif (isset($enums[$l]) && in_array(strtolower(trim($v)), $enums[$l], true)) {
                $out[$l] = strtolower(trim($v));
            }
        }
        return $out;
    }

    /**
     * Link styled as a button: td_button() with `href` (variant default ghost). Options as td_button + target,
     * download. 135 compatible signature. `bare => true` (v0.18.0 F7): a plain `<a>` with only the site's `class`
     * (no `td-btn…` classes, no button children) — same URL allowlist / target / rel / download / disabled.
     */
    function td_link(string $label, string $href, array $o = []): string
    {
        $o['href'] = $href;
        $o['variant'] = in_array($o['variant'] ?? null, Td::VARIANTS, true) ? $o['variant'] : 'ghost';
        return td__button($label, $o, !empty($o['bare']));
    }

    /**
     * v0.96.0 — the page's action buttons next to its title: `<td-page-actions data-td-ssr="page-actions@1">` + one
     * td_button() / td_link() per action (CHANGELOG v0.96.0). Works without JS (every button shown, the row
     * wraps); `@dazzxq/td-components/page-actions` folds them (2 secondaries + the primary last; the rest in "…").
     * $actions: list of arrays (a `null` entry is skipped — handy for permission checks) with `label` (required; empty →
     * action dropped + E_USER_WARNING), `href` (through Td::safeUrl; rejected → printed as a button + E_USER_WARNING),
     * `target` (`_blank` adds rel="noopener noreferrer"), `primary` (bool; more than one → E_USER_WARNING, only the
     * first stays primary), `tone` (danger|primary), `icon`, `aria_label`, `in_menu`, `disabled`, `hidden` (bool),
     * `menu` (TdMenu name → data-td-menu), `type` (button|submit), `attrs` (Td::attrs allowlist; `data-td-*` dropped —
     * the kit namespace). $o: `label` (group name), `mirror` (id of the sticky-header container), `attrs` (host;
     * `data-td-*` dropped). The primary is printed last. Element mode follows td_button (`element` / ssr_elements).
     */
    function td_page_actions(array $actions, array $o = []): string
    {
        $noKit = static function ($attrs): array {
            $out = [];
            foreach (is_array($attrs) ? $attrs : [] as $k => $v) {
                if (strncmp(strtolower((string) $k), 'data-td-', 8) !== 0) {
                    $out[$k] = $v;
                }
            }
            return $out;
        };
        $rows = [];
        $primary = null;
        $warnedPrimary = false;
        foreach (array_values($actions) as $i => $a) {
            if ($a === null) {
                continue;
            }
            if (!is_array($a)) {
                trigger_error('td_page_actions: action #' . $i . ' is not an array — skipped', E_USER_WARNING);
                continue;
            }
            $label = isset($a['label']) && is_scalar($a['label']) ? trim((string) $a['label']) : '';
            if ($label === '') {
                trigger_error('td_page_actions: action #' . $i . ' has no label — skipped', E_USER_WARNING);
                continue;
            }
            $tone = in_array($a['tone'] ?? null, ['primary', 'danger'], true) ? $a['tone'] : null;
            $isPrimary = !empty($a['primary']) || $tone === 'primary';
            if ($isPrimary && $primary !== null) {
                if (!$warnedPrimary) {
                    $warnedPrimary = true;
                    trigger_error('td_page_actions: more than one primary action — only the first is kept as primary', E_USER_WARNING);
                }
                $isPrimary = false;
                $tone = null;
            }
            $b = [
                'variant' => $isPrimary ? 'primary' : ($tone === 'danger' ? 'danger' : 'secondary'),
                'disabled' => !empty($a['disabled']),
                'type' => ($a['type'] ?? null) === 'submit' ? 'submit' : 'button',
                'attrs' => $noKit($a['attrs'] ?? null),
            ];
            foreach (['icon', 'aria_label', 'element'] as $k) {
                if (array_key_exists($k, $a)) {
                    $b[$k] = $a[$k];
                }
            }
            if (!array_key_exists('element', $b) && array_key_exists('element', $o)) {
                $b['element'] = $o['element'];
            }
            if (isset($a['href']) && is_scalar($a['href'])) {
                if (Td::safeUrl((string) $a['href']) === '') {
                    trigger_error('td_page_actions: action #' . $i . ' has an unsafe or invalid href — printed as a button', E_USER_WARNING);
                } else {
                    $b['href'] = (string) $a['href'];
                    if (in_array($a['target'] ?? null, Td::TARGETS, true)) {
                        $b['target'] = $a['target'];
                    }
                }
            }
            $markers = [
                'data-td-tone' => $isPrimary ? 'primary' : $tone,
                'data-td-in-menu' => !empty($a['in_menu']),
                'data-td-menu' => isset($a['menu']) && is_string($a['menu']) ? $a['menu'] : null,
                'hidden' => !empty($a['hidden']),
            ];
            $html = td__button($label, $b, false, $markers);
            if ($isPrimary) {
                $primary = $html;
            } else {
                $rows[] = $html;
            }
        }
        if ($primary !== null) {
            $rows[] = $primary; // last: no reorder (no jump) when the component upgrades
        }
        $mirror = isset($o['mirror']) && is_scalar($o['mirror']) && trim((string) $o['mirror']) !== '' ? trim((string) $o['mirror']) : null;
        $groupLabel = isset($o['label']) && is_scalar($o['label']) && trim((string) $o['label']) !== '' ? trim((string) $o['label']) : null;
        $taken = [];
        $host = Td::ownAttrs([
            'data-td-ssr' => Td::SSR_PAGE_ACTIONS, 'label' => $groupLabel, 'mirror' => $mirror,
            'role' => 'group', 'aria-label' => $groupLabel, // = what the component sets (named without JS too)
        ], $taken)
            . Td::attrs($noKit($o['attrs'] ?? null), $taken);
        return '<td-page-actions' . $host . '>' . implode('', $rows) . '</td-page-actions>';
    }

    /**
     * v0.36.0 — icon-only action button with a preset (dcms2 `ActionButtons`): `button.td-btn.td-btn--action…` with
     * `aria-label` + `data-tooltip` = the name, or `a.td-btn…` with `href`. $action = preset key (Td::ACTION_PRESETS;
     * dcms camelCase accepted: `sendToPublish`). Options: label (overrides the preset label), icon (registry name),
     * tone standard|warning|danger, size sm|md|lg, disabled, href, target, aria_label (name: aria_label > label >
     * preset), id, class, attrs (Td::ALLOWED_ATTRS + aria-* / data-*; owned names and data-td-* dropped), element
     * (default Td::configure ssr_elements): the `<td-action-button data-td-ssr="action-button@1">` host + the exact
     * control <td-action-button> renders (hydrated in place). An action that is neither a preset nor given icon + label
     * → '' + one E_USER_WARNING. A site preset registered only in JS must pass icon + label here (or be registered
     * with Td::registerActionPresets() too — v0.56.0). v0.59.0: an `icon` the registry does not know → one
     * E_USER_WARNING naming it (sanitised like the action) — the preset icon is used, or '' without one.
     * v0.160.0 (ADR 0059): `density` => 'compact' | 'field' (element mode: the host attribute; anything else / native mode: nothing).
     */
    function td_action_button(string $action, array $o = []): string
    {
        $trim = static fn (string $s): string => (string) preg_replace('/^[' . Td::JS_WS . ']+|[' . Td::JS_WS . ']+$/u', '', $s);
        $action = $trim($action);
        $key = strtolower((string) preg_replace('/([a-z0-9])([A-Z])/', '$1-$2', $action));
        $preset = preg_match('/^[a-z0-9]+(?:-[a-z0-9]+)*$/', $key) ? Td::actionPreset($key) : null; // v0.56.0: site presets first
        $ownIcon = isset($o['icon']) && is_string($o['icon']) ? $trim($o['icon']) : '';
        $presetIcon = $preset !== null && Td::hasIcon($preset[0]) ? $preset[0] : '';
        if ($ownIcon !== '' && !Td::hasIcon($ownIcon)) {
            // v0.59.0 (QĐ D2): name the unknown icon — sanitised like the action below (SEC-02)
            $shownIcon = addcslashes(substr((string) preg_replace('/[^\x20-\x7E]/', '', $ownIcon), 0, 64), '\\"');
            trigger_error('td_action_button: unknown icon "' . $shownIcon . '" (' . strlen($ownIcon) . ' bytes) — '
                . ($presetIcon !== '' ? 'preset icon used' : 'nothing rendered'), E_USER_WARNING);
            if ($presetIcon === '') {
                return '';
            }
            $ownIcon = '';
        }
        $icon = $ownIcon !== '' ? $ownIcon : $presetIcon;
        $ownLabel = isset($o['label']) && is_scalar($o['label']) && !is_bool($o['label']) ? $trim((string) $o['label']) : '';
        $label = $ownLabel !== '' ? $ownLabel : ($preset[1] ?? '');
        if ($icon === '' || $label === '') {
            // SEC-02 / ISSUE-9 (v0.36.0 review): never log the raw value — a printable-ASCII allowlist (0x20–0x7E; every
            // other byte, incl. U+2028 / U+2029 and all non-ASCII, dropped), `\` and `"` escaped, at most 64 characters,
            // plus the original byte length → always one line, nothing the log can mistake for structure
            $shown = substr((string) preg_replace('/[^\x20-\x7E]/', '', $action), 0, 64);
            $shown = addcslashes($shown, '\\"');
            trigger_error('td_action_button: unknown action "' . $shown . '" (' . strlen($action) . ' bytes; no preset; give icon + label)', E_USER_WARNING);
            return '';
        }
        $ownTone = in_array($o['tone'] ?? null, Td::ACTION_TONES, true) ? $o['tone'] : null;
        $tone = $ownTone ?? (in_array($preset[2] ?? null, Td::ACTION_TONES, true) ? $preset[2] : 'standard');
        $ownSize = in_array($o['size'] ?? null, Td::ACTION_SIZES, true) ? $o['size'] : null;
        $size = $ownSize ?? 'md';
        $element = td__element($o);
        $extra = is_array($o['attrs'] ?? null) ? $o['attrs'] : [];
        $lift = td__button_lift($extra);
        $aria = isset($o['aria_label']) && is_scalar($o['aria_label']) && !is_bool($o['aria_label']) ? $trim((string) $o['aria_label']) : '';
        $aria = $aria !== '' ? $aria : $trim($lift['aria-label'] ?? '');
        $name = $aria !== '' ? $aria : $label;
        $disabled = !empty($o['disabled']);
        $isLink = array_key_exists('href', $o) && $o['href'] !== null;
        $class = 'td-btn td-btn--action td-btn--action-' . $tone . ' td-btn--action-' . $size;
        $site = $element ? ['id' => null, 'class' => ''] : ['id' => td__str($o['id'] ?? null), 'class' => Td::classTokens($o['class'] ?? null)];
        if ($isLink) {
            $href = Td::safeUrl((string) $o['href']);
            $target = in_array($o['target'] ?? null, Td::TARGETS, true) ? $o['target'] : null;
            $inert = $disabled || $href === '';
            $attrs = [
                'class' => $class . $site['class'],
                'href' => $inert ? null : $href,
                'target' => $target,
                'rel' => $target === '_blank' ? 'noopener noreferrer' : null,
                'id' => $site['id'],
                'role' => $inert ? 'link' : null,
                'aria-disabled' => $inert ? 'true' : null,
                'tabindex' => $inert ? '-1' : null,
            ];
            $tag = 'a';
        } else {
            $attrs = ['class' => $class . $site['class'], 'type' => 'button', 'id' => $site['id'], 'disabled' => $disabled];
            $tag = 'button';
        }
        $attrs += ['aria-label' => $name, 'data-tooltip' => $name];
        $forwarded = ['aria-pressed', 'aria-expanded', 'aria-haspopup', 'aria-controls'];
        $owned = ['class', 'type', 'id', 'name', 'value', 'disabled', 'aria-busy', 'aria-disabled', 'aria-label', 'data-tooltip',
            'href', 'target', 'rel', 'download', 'role', 'tabindex'];
        if ($element) {
            $owned[] = 'density';
        }
        if ($element) {
            // forwarded ARIA goes through the component whitelist (host + control identical before / after hydrate)
            foreach ($extra as $k => $v) {
                if (in_array(strtolower((string) $k), $forwarded, true)) {
                    unset($extra[$k]);
                }
            }
            foreach ($forwarded as $a) {
                if (isset($lift[$a])) {
                    $attrs[$a] = $lift[$a];
                }
            }
        }
        $taken = [];
        $html = '<' . $tag . Td::ownAttrs($attrs, $taken);
        $taken = td__reserve($owned, $extra, $taken);
        $html .= Td::attrs($extra, $taken) . '>';
        $svg = Td::icon($icon, 's');
        $html .= $element
            ? '<span class="td-btn__icon" data-td-icon="' . Td::e($icon) . '" data-td-icon-size="s" aria-hidden="true">' . $svg . '</span>'
            : '<span class="td-btn__icon" aria-hidden="true">' . $svg . '</span>';
        $html .= '<span class="td-btn__spinner td-spinner td-spinner--sm" aria-hidden="true" hidden>'
            . '<svg class="td-spinner__svg" viewBox="0 0 50 50" aria-hidden="true" focusable="false">'
            . '<circle class="td-spinner__track" cx="25" cy="25" r="20"></circle>'
            . '<circle class="td-spinner__arc" cx="25" cy="25" r="20"></circle></svg></span>';
        $html .= '</' . $tag . '>';
        if (!$element) {
            return $html;
        }
        $hostAttrs = [
            'id' => td__str($o['id'] ?? null),
            'class' => ltrim(Td::classTokens($o['class'] ?? null)) ?: null,
            'data-td-ssr' => Td::SSR_ACTION_BUTTON,
            'action' => $action !== '' ? $action : null,
            'label' => $ownLabel !== '' ? $ownLabel : null,
            'icon' => $ownIcon !== '' ? $ownIcon : null,
            'tone' => $ownTone,
            'size' => $ownSize,
            'density' => td__button_density($o), // v0.160.0 (ADR 0059): host attribute only (CSS hook)
        ];
        if ($isLink) {
            $hostAttrs += ['href' => $href, 'target' => $target];
        }
        $hostAttrs += ['disabled' => $disabled, 'aria-label' => $aria !== '' ? $aria : null];
        foreach ($forwarded as $a) {
            $hostAttrs[$a] = $lift[$a] ?? null;
        }
        $hostTaken = [];
        return '<td-action-button' . Td::ownAttrs($hostAttrs, $hostTaken) . '>' . $html . '</td-action-button>';
    }

    /**
     * Standalone native field `.td-field` + `input|textarea.td-field__control` (native validation, no JS).
     * Options: label, type (text|password|email|number|date|month|datetime-local|time|search|url|tel|textarea),
     * size sm|md|lg, placeholder, hint (helper text), error, required, disabled, readonly, max_length, minlength,
     * pattern, min, max, step, rows, autocomplete, inputmode, enterkeyhint, autocapitalize, spellcheck, autofocus,
     * id (wrapper id; control = {id}-control), class (wrapper), attrs (control).
     * Element mode: `counter => 'off'` (exact string) keeps max_length but prints no counter (host attribute `counter="off"`, no
     * counter id in aria-describedby, the footer stays hidden when empty); any other value = today.
     * v0.145.0: wrap_attrs (array, dcms2 K6) → the WRAPPER (native: `div.td-field`; element mode: the `<td-input-field>` host): the same
     * positive name allowlist + escaping as `attrs`; `id` / `class` (use the options), `data-td-*` and — element mode — every name
     * the component reads from the host are dropped. Without it the markup is byte-identical.
     * v0.55.0: prefix, suffix (text), prefix_icon, suffix_icon (registry icon name), unit_label (the unit as read aloud;
     * default suffix, else prefix) for types text|search|email|url|tel|password|number — the control goes in
     * `div.td-field__box` with decorative `span.td-field__affix--{prefix|suffix}` (aria-hidden) + a hidden
     * `span#{id}-unit` first in aria-describedby (the same tree <td-input-field> renders). Other types: dropped + one
     * E_USER_WARNING (option names only). Page Elements in the affix are JS / hand-written markup only ([slot]).
     * v0.58.0: label_mode ('top' default | 'floating'; needs a label) — the floating label: root `td-field--floating`
     * [+ `td-field--always-float` (date family / affix)] [+ `td-field--ph-label`], the control (or box) BEFORE the label, the
     * control placeholder = the real one, else the label text (hidden by td.css); element mode: host `label-mode="floating"`.
     * v0.26.0 `element` (bool, default Td::configure ssr_elements = false): print the `<td-input-field
     * data-td-ssr="input-field@1">` host + the exact markup <td-input-field> renders, with the native control keeping
     * name / value / constraints / autocomplete (works without JS; hydrated in place — no flash). `id` is then the
     * CONTROL id (`field-id`; host = {id}-host), class goes on the host; see docs/guides/php-adapter.md.
     * v0.115.0: revealable (bool; element mode + type password only) — host `revealable` + the show / hide password
     * button `button.td-field__reveal` in the box (hidden state, exactly what <td-input-field revealable> renders).
     * Native mode ignores it (the button needs JS); other types too.
     */
    function td_field(string $name, string $value = '', array $o = []): string
    {
        if (td__element($o)) {
            return td__field_element($name, $value, $o);
        }
        $types = ['text', 'password', 'email', 'number', 'date', 'month', 'datetime-local', 'time', 'search', 'url', 'tel', 'textarea'];
        $type = in_array($o['type'] ?? null, $types, true) ? $o['type'] : 'text';
        $size = in_array($o['size'] ?? null, Td::SIZES, true) ? $o['size'] : 'md';
        $id = isset($o['id']) && is_scalar($o['id']) && (string) $o['id'] !== '' ? (string) $o['id'] : Td::uid('f-' . $name);
        $hint = td__helper_opt($o, true) ?? ''; // v0.54.0: helper_text (canonical) > hint (alias)
        $error = (string) ($o['error'] ?? '');
        $required = !empty($o['required']);
        $extra = is_array($o['attrs'] ?? null) ? $o['attrs'] : [];
        // E1 native hints passed through `attrs` (135 style) are whitelisted like the options; options win.
        $hintKeys = ['autocomplete', 'inputmode', 'enterkeyhint', 'autocapitalize', 'spellcheck', 'autofocus'];
        $hintSrc = $o;
        foreach ($extra as $k => $v) {
            $l = strtolower((string) $k);
            if (in_array($l, $hintKeys, true)) {
                if (!array_key_exists($l, $hintSrc)) {
                    $hintSrc[$l] = $l === 'autofocus' ? ($v !== false && $v !== null) : $v;
                }
                unset($extra[$k]);
            }
        }
        $hints = Td::inputHints($hintSrc);
        $aff = td__field_affix($o, $type); // v0.55.0
        $phOpt = isset($o['placeholder']) && (string) $o['placeholder'] !== '' ? (string) $o['placeholder'] : null;
        $float = td__field_float($o, $type, $aff, isset($o['label']) ? (string) $o['label'] : null, $phOpt); // v0.58.0
        // v0.54.0 (QĐ 3): while an error shows the note is hidden and out of the description
        $desc = trim(($aff !== null && $aff['unit'] !== null ? "$id-unit " : '') . ($hint !== '' && $error === '' ? "$id-note " : '')
            . ($error !== '' ? "$id-error" : ''));
        $ctl = [
            'class' => 'td-field__control',
            'id' => "$id-control",
            'name' => $name !== '' ? $name : null,
            'placeholder' => $float !== null ? $float['placeholder'] : $phOpt,
            'required' => $required,
            'aria-required' => $required ? 'true' : null,
            'disabled' => !empty($o['disabled']),
            'readonly' => !empty($o['readonly']),
            'maxlength' => Td::intOpt($o['max_length'] ?? $o['maxlength'] ?? null, 1),
            'minlength' => Td::intOpt($o['minlength'] ?? null, 1),
            'pattern' => isset($o['pattern']) && (string) $o['pattern'] !== '' ? (string) $o['pattern'] : null,
            'min' => isset($o['min']) && (string) $o['min'] !== '' ? (string) $o['min'] : null,
            'max' => isset($o['max']) && (string) $o['max'] !== '' ? (string) $o['max'] : null,
            'step' => isset($o['step']) && (string) $o['step'] !== '' ? (string) $o['step'] : null,
        ] + $hints + [
            'aria-describedby' => td__desc_ids($o, $desc, false),
            'aria-invalid' => $error !== '' ? 'true' : null,
            'aria-errormessage' => $error !== '' ? "$id-error" : null,
        ];
        $taken = [];
        if ($type === 'textarea') {
            $ctl['rows'] = Td::intOpt($o['rows'] ?? null, 1) ?? '3';
            $control = '<textarea' . Td::ownAttrs($ctl, $taken) . Td::attrs($extra, $taken) . '>'
                . "\n" . Td::e($value) . '</textarea>'; // the parser drops ONE leading newline: keep the value's own
        } else {
            $control = '<input' . Td::ownAttrs(['type' => $type] + $ctl + ['value' => $value], $taken) . Td::attrs($extra, $taken) . '>';
        }
        $control = td__affix_box($aff, $control, $id);
        $label = isset($o['label']) && (string) $o['label'] !== ''
            ? '<label class="td-field__label" id="' . Td::e($id) . '-label" for="' . Td::e($id) . '-control">' . Td::e((string) $o['label'])
                . ($required ? '<span class="td-field__required" aria-hidden="true"> *</span>' : '') . '</label>'
            : '';
        $footer = '';
        if ($error !== '') {
            $footer .= '<span class="td-field-error" id="' . Td::e($id) . '-error" data-for="' . Td::e($id) . '">' . Td::e($error) . '</span>';
        }
        // The note is always present (hidden when empty) — same footer tree as <td-input-field>.
        $footer .= '<div class="td-field__note" id="' . Td::e($id) . '-note"' . ($hint === '' || $error !== '' ? ' hidden' : '') . '>' . Td::e($hint) . '</div>';
        $wrapTaken = [];
        $wrap = td__part_attrs($o['wrap_attrs'] ?? null, ['id', 'class'], $wrapTaken); // v0.145.0 (K6)
        return '<div class="td-field td-field--' . $size . ($type === 'textarea' ? ' td-field--textarea' : '') . ($aff !== null ? ' td-field--affix' : '')
            . (!empty($o['full_width']) ? ' td-field--full' : '') . ($float['class'] ?? '') . Td::e(Td::classTokens($o['class'] ?? null)) . '" id="' . Td::e($id) . '"' . $wrap . '>'
            . ($float !== null ? $control . $label : $label . $control) // v0.58.0: floating → the control (box) before the label
            . '<div class="td-field__footer"' . ($hint === '' && $error === '' ? ' hidden' : '') . '>' . $footer . '</div></div>';
    }

    /**
     * `<td-dropdown>` host wrapping a native `<select>` (works without JS; upgraded by the dropdown module — E2).
     * $options: value => label, or a list of ['value' => …, 'label' => …, 'disabled' => bool, 'swatch'? (v0.82.0: a CSS colour, Td::safeColor
     * gate → `data-swatch` on the `<option>`; the component draws a dot; invalid → not printed)].
     * v0.84.0 rich rows (each printed as a `data-*` on the `<option>` only when valid, all escaped): `icon` (icon name →
     * `data-icon`), `icon_tone` / `iconTone` (neutral|accent|success|warning|danger|info → `data-icon-tone`; needs an icon),
     * `description` (`data-description`), `status` (['text' => …, 'tone'? => tone] → `data-status` + `data-status-tone`),
     * `meta` (`data-meta`), `keywords` (string, or a list of scalars joined with a space → `data-keywords`). v0.95.0 `image`
     * (a thumbnail URL, td__media_url() gate like td_choice_group: https: / scheme-less; http: only with
     * Td::allowHttpLinks(true); refused → not printed) → `data-image`: the component draws it before the label (it wins
     * over the dot and the icon) and on the trigger when selected; the native select ignores it. Groups (v0.84.0,
     * one level, like td_multiselect): ['label' => …, 'disabled' => bool, 'options' => [leaves]] → `<optgroup>`; the placeholder
     * option stays first, outside any group; the search threshold counts the leaves.
     * Options: label, placeholder (⇒ an empty first option + the component's clear option), searchable
     * (absent / null = auto when > 8 options; false, 0 and the strings 'false' / '0' / 'off' / 'no' / '' — trimmed,
     * any case — turn it off; anything else keeps PHP truthiness: true, 1, '1', 'true', 'yes', 'on'… → on), required, disabled, aria_label, id (host; select = {id}-select), class,
     * create_label (v0.22.0 → `create-label`: the "add new" action row, only with JS), attrs (host),
     * v0.152.0 label_position ('inline' → host `label-position="inline"`: the label on the trigger's row, CSS only; any other
     * value prints nothing = the stacked default).
     * v0.145.0 (dcms2 K9): `error` (non-empty scalar text) → host `error-text`; the `<select>` gets `aria-invalid="true"` +
     * `aria-errormessage="{id}-error"` and `aria-describedby` = the site's tokens + the helper note id (only without an error) + the error id;
     * after the select: the helper note (`hidden` while an error shows) then `span.td-field-error#{id}-error[data-for={id}]` (the
     * same tree the component renders). `select_attrs` (array) → the native `<select>`: positive name allowlist + escaping as `attrs`;
     * `class id name required disabled size multiple aria-label aria-labelledby aria-invalid aria-errormessage` and `data-td-*` dropped
     * (`aria-label` stays the `aria_label` option); its own `aria-describedby` tokens are kept first. No option → byte-identical.
     * v0.26.0 `element` (bool, default Td::configure ssr_elements = false): the same markup + `data-td-ssr="dropdown@1"`
     * on the host + `class="td-dropdown__native"` on the select — td.css styles the select to the exact trigger box (native
     * arrow kept), so the upgrade to the trigger moves nothing (no layout shift); a select focused when the module loads
     * is upgraded on its blur. `attrs` then never sets a name the component reads from the host (required, disabled,
     * name, value, label, placeholder…; use the options) nor `data-td-*`; an `attrs` aria-label names the select.
     */
    function td_dropdown(string $name, array $options, string|int|null $value = '', array $o = []): string
    {
        // v0.84.0: entries = leaves and groups (one level); $list stays the flat leaf list (search threshold counts leaves).
        $entries = [];
        $list = [];
        foreach ($options as $k => $v) {
            if (is_array($v) && !isset($v['value']) && isset($v['options']) && is_array($v['options'])) {
                $leaves = [];
                foreach ($v['options'] as $ik => $iv) {
                    $leaf = td__dd_leaf($ik, $iv);
                    if ($leaf !== null) {
                        $leaves[] = $leaf;
                        $list[] = $leaf;
                    }
                }
                $entries[] = ['group' => true, 'label' => td__str($v['label'] ?? null) ?? '', 'disabled' => !empty($v['disabled']), 'leaves' => $leaves];
            } else {
                $leaf = td__dd_leaf($k, $v);
                if ($leaf !== null) {
                    $entries[] = $leaf;
                    $list[] = $leaf;
                }
            }
        }
        $id = isset($o['id']) && is_scalar($o['id']) && (string) $o['id'] !== '' ? (string) $o['id'] : Td::uid('dd-' . $name);
        $placeholder = isset($o['placeholder']) && (string) $o['placeholder'] !== '' ? (string) $o['placeholder'] : null;
        $searchable = td__searchable($o['searchable'] ?? null, count($list));
        $label = isset($o['label']) && (string) $o['label'] !== '' ? (string) $o['label'] : null;
        $required = !empty($o['required']);
        $help = td__helper_opt($o); // v0.54.0: the helper note after the select (the component mounts its own after upgrade)
        $error = td__str($o['error'] ?? null); // v0.145.0 (K9): non-empty scalar text only
        $host = [
            'id' => $id,
            'class' => ltrim(Td::classTokens($o['class'] ?? null)) ?: null,
            'name' => $name !== '' ? $name : null, // v0.92.0: also on the host (a detached / cloned form finds it before upgrade)
            'label' => $label,
            'placeholder' => $placeholder,
            'searchable' => $searchable ? null : 'false',
            // A placeholder means "may be left empty" → the component's clear option.
            'allow-clear' => $placeholder !== null ? null : 'false',
            // v0.22.0: fixed "add new" action row at the bottom of the menu (fires `create` { query }).
            'create-label' => isset($o['create_label']) && is_scalar($o['create_label']) && (string) $o['create_label'] !== ''
                ? (string) $o['create_label'] : null,
            // v0.152.0 (K-OVR-5): the label on the trigger's row; only 'inline' is printed (anything else = the stacked default)
            'label-position' => ($o['label_position'] ?? null) === 'inline' ? 'inline' : null,
            'full-width' => !empty($o['full_width']), // K-DSU-13: the host fills its flex row / grid cell (CSS only)
            'helper-text' => $help,
            'error-text' => $error, // v0.145.0 (K9): like helper-text, the component renders its own error on upgrade
        ];
        $extra = is_array($o['attrs'] ?? null) ? $o['attrs'] : [];
        $aria = isset($o['aria_label']) && (string) $o['aria_label'] !== '' ? (string) $o['aria_label'] : null;
        // v0.26.0 element mode (contract dropdown@1): the SAME markup + the marker on the host + the shell class on the
        // select (styled to the trigger box — no layout shift on upgrade). Names the component reads from the host are
        // reserved in `attrs` (any case) with the kit's data-td-* namespace; an `attrs` aria-label names the select.
        $element = td__element($o);
        $taken = [];
        if ($element) {
            $host = ['data-td-ssr' => Td::SSR_DROPDOWN] + $host;
        }
        $html = '<td-dropdown' . Td::ownAttrs($host, $taken);
        if ($element) {
            foreach ($extra as $k => $v) {
                if (strtolower((string) $k) === 'aria-label') {
                    $aria ??= td__str($v);
                }
            }
            $taken = td__reserve(['id', 'class', 'label', 'placeholder', 'searchable', 'allow-clear', 'create-label', 'name',
                'value', 'required', 'disabled', 'aria-label', 'aria-labelledby', 'value-key', 'label-key', 'max-height',
                'error-text', 'helper-text', 'label-position', 'full-width'], $extra, $taken);
        }
        $html .= Td::attrs($extra, $taken) . '>';
        // Visible label for the no-JS select; the upgrade re-renders the host (its own label from `label`).
        if ($label !== null) {
            $html .= '<label class="td-field__label" for="' . Td::e($id) . '-select">' . Td::e($label)
                . ($required ? '<span class="td-field__required" aria-hidden="true"> *</span>' : '') . '</label>';
        }
        // v0.145.0 (K9): `select_attrs` → the native select; its own aria-describedby tokens come first, then the helper note
        // (only while there is no error) and the error id.
        $selExtra = is_array($o['select_attrs'] ?? null) ? $o['select_attrs'] : [];
        $selTaken = [];
        $html .= '<select' . Td::ownAttrs([
            'class' => $element ? 'td-dropdown__native' : null,
            'id' => "$id-select",
            'name' => $name !== '' ? $name : null,
            'required' => $required,
            'disabled' => !empty($o['disabled']),
            'aria-label' => $aria,
            'aria-describedby' => td__desc_ids(['attrs' => $selExtra], trim(($help !== null && $error === null ? "$id-note " : '')
                . ($error !== null ? "$id-error" : '')), true),
            'aria-invalid' => $error !== null ? 'true' : null,
            'aria-errormessage' => $error !== null ? "$id-error" : null,
        ], $selTaken)
            . td__part_attrs($selExtra, ['class', 'id', 'name', 'required', 'disabled', 'size', 'multiple', 'aria-label', 'aria-labelledby',
                'aria-describedby', 'aria-invalid', 'aria-errormessage'], $selTaken) . '>';
        $current = $value === null ? '' : (string) $value;
        if ($placeholder !== null) {
            $html .= '<option value="">' . Td::e($placeholder) . '</option>';
        }
        foreach ($entries as $ent) {
            if (!empty($ent['group'])) {
                $html .= '<optgroup' . Td::ownAttrs(['label' => $ent['label'], 'disabled' => $ent['disabled']]) . '>';
                foreach ($ent['leaves'] as $opt) {
                    $html .= td__dd_option($opt, $current);
                }
                $html .= '</optgroup>';
            } else {
                $html .= td__dd_option($ent, $current);
            }
        }
        return $html . '</select>' . td__helper_note($help, $id, $error !== null) . ($error !== null
            ? '<span class="td-field-error" id="' . Td::e("$id-error") . '" data-for="' . Td::e($id) . '">' . Td::e($error) . '</span>'
            : '') . '</td-dropdown>';
    }

    /**
     * @internal v0.84.0 td_dropdown leaf → normalised option (null = dropped). Rich fields are gated: icon (icon-name
     * pattern), tones (neutral|accent|success|warning|danger|info), status ({text, tone?}), keywords (string | list of
     * scalars joined with a space), description / meta (non-empty scalar).
     * @return array<string,mixed>|null
     */
    function td__dd_leaf(int|string $k, mixed $v): ?array
    {
        $blank = ['image' => '', 'font' => '', 'description' => '', 'icon' => '', 'icon_tone' => '', 'status' => '', 'status_tone' => '', 'meta' => '', 'keywords' => ''];
        if (is_array($v)) {
            if (!isset($v['value']) || !is_scalar($v['value'])) {
                return null;
            }
            $tone = static fn(mixed $t): string => is_string($t) && in_array($t, ['neutral', 'accent', 'success', 'warning', 'danger', 'info'], true) ? $t : '';
            $text = static fn(mixed $t): string => is_scalar($t) && !is_bool($t) && trim((string) $t) !== '' ? (string) $t : '';
            $icon = isset($v['icon']) && is_string($v['icon']) && preg_match('/^[a-z][a-z0-9-]{0,63}$/', $v['icon']) === 1 ? $v['icon'] : '';
            $st = is_array($v['status'] ?? null) ? $v['status'] : [];
            $status = $text($st['text'] ?? null);
            $kw = $v['keywords'] ?? null;
            if (is_array($kw)) {
                $parts = [];
                foreach ($kw as $w) {
                    if (is_scalar($w) && !is_bool($w) && trim((string) $w) !== '') {
                        $parts[] = (string) $w;
                    }
                }
                $kw = implode(' ', $parts);
            }
            return ['value' => (string) $v['value'], 'label' => (string) ($v['label'] ?? $v['value']), 'disabled' => !empty($v['disabled']),
                'swatch' => Td::safeColor($v['swatch'] ?? null), // v0.82.0: colour dot (same gate as td_choice_group)
                'image' => td__media_url($v['image'] ?? null) ?? '', // v0.95.0: same gate as td_choice_group
                'font' => td__dd_font($v['font'] ?? null), // v0.97.0: a CSS font-family list → data-font
                'description' => $text($v['description'] ?? null),
                'icon' => $icon,
                'icon_tone' => $icon !== '' ? $tone($v['icon_tone'] ?? $v['iconTone'] ?? null) : '',
                'status' => $status,
                'status_tone' => $status !== '' ? $tone($st['tone'] ?? null) : '',
                'meta' => $text($v['meta'] ?? null),
                'keywords' => $text($kw)];
        }
        if (is_scalar($v)) {
            return ['value' => (string) $k, 'label' => (string) $v, 'disabled' => false, 'swatch' => ''] + $blank;
        }
        return null;
    }

    /**
     * @internal v0.97.0 td_dropdown option `font` (a CSS font-family list, e.g. '"Roboto", sans-serif') → the value for
     * `data-font`, or '' (dropped): string, trimmed, 1–200 chars, no control characters, none of ; { } < > (a
     * backslash is kept: CSS escapes are valid in a family name), not a CSS-wide keyword. The component re-checks it
     * with the browser's own parser and only ever writes it through CSSOM.
     */
    function td__dd_font(mixed $v): string
    {
        if (!is_string($v)) {
            return '';
        }
        $f = trim($v);
        if ($f === '' || strlen($f) > 200 || preg_match('/[\x00-\x1f\x7f;{}<>]/', $f) === 1
            || in_array(strtolower($f), ['inherit', 'initial', 'unset', 'revert', 'revert-layer'], true)) {
            return '';
        }
        return $f;
    }

    /**
     * @internal v0.84.0 one td_dropdown `<option>` (attribute order: value, selected, disabled, data-swatch, data-image
     * (v0.95.0), data-font (v0.97.0), then the rich data-*: data-icon, data-icon-tone, data-description, data-status, data-status-tone,
     * data-meta, data-keywords).
     */
    function td__dd_option(array $opt, string $current): string
    {
        return '<option value="' . Td::e($opt['value']) . '"'
            . ($current !== '' && $opt['value'] === $current ? ' selected' : '')
            . ($opt['disabled'] ? ' disabled' : '')
            . ($opt['swatch'] !== '' ? ' data-swatch="' . Td::e($opt['swatch']) . '"' : '')
            . ($opt['image'] !== '' ? ' data-image="' . Td::e($opt['image']) . '"' : '')
            . ($opt['font'] !== '' ? ' data-font="' . Td::e($opt['font']) . '"' : '')
            . ($opt['icon'] !== '' ? ' data-icon="' . Td::e($opt['icon']) . '"' : '')
            . ($opt['icon_tone'] !== '' ? ' data-icon-tone="' . Td::e($opt['icon_tone']) . '"' : '')
            . ($opt['description'] !== '' ? ' data-description="' . Td::e($opt['description']) . '"' : '')
            . ($opt['status'] !== '' ? ' data-status="' . Td::e($opt['status']) . '"' : '')
            . ($opt['status_tone'] !== '' ? ' data-status-tone="' . Td::e($opt['status_tone']) . '"' : '')
            . ($opt['meta'] !== '' ? ' data-meta="' . Td::e($opt['meta']) . '"' : '')
            . ($opt['keywords'] !== '' ? ' data-keywords="' . Td::e($opt['keywords']) . '"' : '')
            . '>' . Td::e($opt['label']) . '</option>';
    }

    /**
     * v0.28.0 multi-select. Default: a NATIVE `<select multiple>` that works without JS — `div.td-multiselect` >
     * [`label.td-field__label`] + `select.td-multiselect__native` (name verbatim: use `roles[]` for a PHP array; every
     * selected, enabled option is submitted). `element` (bool, default Td::configure ssr_elements = false):
     * `<td-chip-input data-td-ssr="chip-input@1" selection-only …>` + [label] + the same select with
     * `class="td-chip-input__native"` (styled to at least the chip box height), upgraded by <td-chip-input> (options,
     * groups, live selection, name / required / disabled / aria-label taken from the select; focused → upgraded on blur).
     * $options: value => label, or a list of ['value' => …, 'label' => …, 'disabled' => bool, 'description' => …, 'swatch'? (v0.82.0, Td::safeColor → `data-swatch`)];
     * a group is ['label' => …, 'disabled' => bool, 'options' => [same leaf shapes]] → `<optgroup>` (one level).
     * $selected: the selected values (compared as strings). Options: label, id (host / wrapper; select = {id}-select),
     * class, required, disabled, aria_label (names the select), size (rows of the native list, default 4); element mode
     * only: placeholder, select_all (bool), max_items (int), close_on_select (bool), density ('compact' → host
     * `density="compact"`: desktop metrics on a coarse pointer, v0.141.0 ADR 0051; any other value ignored). attrs → the host / wrapper
     * (allowlisted; element mode: names the component reads and data-td-* are reserved).
     */
    function td_multiselect(string $name, array $options, array $selected = [], array $o = []): string
    {
        $sel = [];
        foreach ($selected as $v) {
            if (is_scalar($v) && !is_bool($v)) {
                $sel[(string) $v] = true;
            }
        }
        $element = td__element($o);
        $id = td__str($o['id'] ?? null) ?? td__host_uid($name);
        $label = td__str($o['label'] ?? null);
        $required = !empty($o['required']);
        $aria = td__str($o['aria_label'] ?? null);
        $help = td__helper_opt($o); // v0.54.0
        $taken = [];
        $extra = is_array($o['attrs'] ?? null) ? $o['attrs'] : [];
        if ($element) {
            $html = '<td-chip-input' . Td::ownAttrs([
                'data-td-ssr' => Td::SSR_CHIP_INPUT,
                'id' => $id,
                'class' => ltrim(Td::classTokens($o['class'] ?? null)) ?: null,
                'name' => $name !== '' ? $name : null, // v0.92.0: host name (see td_dropdown)
                'label' => $label,
                'placeholder' => td__str($o['placeholder'] ?? null),
                'selection-only' => true,
                'select-all' => !empty($o['select_all']),
                'max-items' => Td::intOpt($o['max_items'] ?? null, 1),
                'close-on-select' => !empty($o['close_on_select']),
                'density' => ($o['density'] ?? null) === 'compact' ? 'compact' : null, // v0.141.0 (ADR 0051)
                'full-width' => !empty($o['full_width']), // K-DSU-13: the host fills its flex row / grid cell (CSS only)
                'helper-text' => $help,
            ], $taken);
            $taken = td__reserve(['id', 'class', 'label', 'placeholder', 'selection-only', 'select-all', 'max-items',
                'close-on-select', 'name', 'value', 'required', 'disabled', 'aria-label', 'aria-labelledby', 'value-key',
                'label-key', 'min-chars', 'search-delay', 'allow-create', 'show-on-focus', 'max-length', 'error-text', 'helper-text',
                'density', 'full-width'],
                $extra, $taken);
        } else {
            $html = '<div' . Td::ownAttrs(['class' => 'td-multiselect' . Td::classTokens($o['class'] ?? null), 'id' => $id], $taken);
        }
        $html .= Td::attrs($extra, $taken) . '>';
        if ($label !== null) {
            $html .= '<label class="td-field__label" for="' . Td::e($id) . '-select">' . Td::e($label)
                . ($required ? '<span class="td-field__required" aria-hidden="true"> *</span>' : '') . '</label>';
        }
        $html .= '<select' . Td::ownAttrs([
            'class' => $element ? 'td-chip-input__native' : 'td-multiselect__native',
            'id' => "$id-select",
            'name' => $name !== '' ? $name : null,
            'multiple' => true,
            'size' => Td::intOpt($o['size'] ?? null, 1) ?? '4',
            'required' => $required,
            'disabled' => !empty($o['disabled']),
            'aria-label' => $aria,
            'aria-describedby' => $help !== null ? "$id-note" : null,
        ]) . '>';
        foreach ($options as $k => $v) {
            if (is_array($v) && !isset($v['value']) && isset($v['options']) && is_array($v['options'])) {
                $inner = '';
                foreach ($v['options'] as $ik => $iv) {
                    $inner .= td__ms_option($ik, $iv, $sel);
                }
                $html .= '<optgroup' . Td::ownAttrs([
                    'label' => td__str($v['label'] ?? null) ?? '',
                    'disabled' => !empty($v['disabled']),
                ]) . '>' . $inner . '</optgroup>';
            } else {
                $html .= td__ms_option($k, $v, $sel);
            }
        }
        return $html . '</select>' . td__helper_note($help, $id, false) . ($element ? '</td-chip-input>' : '</div>');
    }

    /**
     * @internal One td_multiselect leaf → `<option>` ('' for anything that is not a leaf: a nested group, no value).
     * @param array<string,bool> $sel selected values
     */
    function td__ms_option(int|string $k, mixed $v, array $sel): string
    {
        if (is_array($v)) {
            if (!isset($v['value']) || !is_scalar($v['value']) || is_bool($v['value'])) {
                return '';
            }
            $value = (string) $v['value'];
            $label = isset($v['label']) && is_scalar($v['label']) ? (string) $v['label'] : $value;
            $disabled = !empty($v['disabled']);
            $desc = td__str($v['description'] ?? null);
            $swatch = Td::safeColor($v['swatch'] ?? null); // v0.82.0
        } elseif (is_scalar($v) && !is_bool($v)) {
            $value = (string) $k;
            $label = (string) $v;
            $disabled = false;
            $desc = null;
            $swatch = '';
        } else {
            return '';
        }
        return '<option' . Td::ownAttrs([
            'value' => $value,
            'selected' => isset($sel[$value]),
            'disabled' => $disabled,
            'data-description' => $desc,
            'data-swatch' => $swatch !== '' ? $swatch : null,
        ]) . '>' . Td::e($label) . '</option>';
    }

    /**
     * v0.29.0 tree select (CHANGELOG v0.29.0). A native `<select>` that works without JS, inside `<td-tree-select>`
     * (upgraded by `@dazzxq/td-components/tree-select`): options in PREORDER, the indent is NBSP at the start of the
     * text (2 per level — never a dash in the label) + `data-level` + `data-label` (clean label) + `data-description`.
     * $tree: nodes ['value' => string|int|float, 'label' => …, 'children' => [...], 'disabled' => bool, 'description' => …];
     * walked iteratively, depth ≤ 16; a value that is '' / null / an array / a bool (or a node that is not an array)
     * drops the node WITH its branch; a duplicate value drops the later node (one E_USER_WARNING per call for all of
     * it). $selected: a value or a list of values (same rules; single keeps the first; cascade keeps leaves).
     * Options: multiple, cascade (multiple only: parent options are `disabled data-native-only` — without JS only leaves
     * are chosen), placeholder (single: a first value="" option + `allow-clear`, not with a locked selection; multiple:
     * the empty trigger text only), label, required, disabled, disable_subtree (values → the node and its whole branch
     * locked: the "choose a parent" anti-cycle rule), display ('path'), size (native multiple rows, default 8), id (host;
     * select = {id}-select), class, aria_label (names the select), attrs (host; the names the component reads and
     * data-td-* are reserved; an `attrs` aria-label names the select), element.
     * Locks (M3: a locked selected value is still submitted, exactly once): every locked option carries `data-locked`;
     * single with a locked selection → that option `selected` and ENABLED, every other option `disabled
     * data-native-only`, no empty option; multiple → locked selected options are `disabled selected` + ONE
     * `<input type="hidden" class="td-tree-select__locked">` per value, and the select loses `required` (the host keeps
     * it); a `disabled` control disables those inputs too. The server must still enforce its own permissions.
     * `element` (bool, default Td::configure ssr_elements = false): `data-td-ssr="tree-select@1"` on the host, no `size`
     * (td.css gives the select the exact trigger box, single AND multiple — no layout shift on upgrade) and
     * `value-label` / `value-labels` (labels of the selected values, shown until a lazy branch resolves them).
     */
    function td_tree_select(string $name, array $tree, string|int|array|null $selected = null, array $o = []): string
    {
        $multiple = !empty($o['multiple']);
        $cascade = $multiple && !empty($o['cascade']);
        $subtree = [];
        foreach (is_array($o['disable_subtree'] ?? null) ? $o['disable_subtree'] : [] as $v) {
            $sv = td__tree_value($v);
            if ($sv !== null) {
                $subtree[$sv] = true;
            }
        }
        // Flatten (preorder, iterative): [value, label, level, locked, description]
        $rows = [];
        $seen = [];
        $bad = 0;
        // review round 1 (S-01): each frame holds its items as a LIST (array_values once, on push) + an index — no
        // per-node array_keys() (that made a wide level quadratic)
        $stack = [[array_values($tree), 0, 0, false]];
        while ($stack) {
            $top = count($stack) - 1;
            $i = $stack[$top][1];
            if ($i >= count($stack[$top][0])) {
                array_pop($stack);
                continue;
            }
            $stack[$top][1] = $i + 1;
            $item = $stack[$top][0][$i];
            $level = $stack[$top][2];
            $plocked = $stack[$top][3];
            $value = is_array($item) ? td__tree_value($item['value'] ?? null) : null;
            if ($value === null || $level >= 16 || isset($seen[$value])) {
                $bad++;
                continue;
            }
            $seen[$value] = true;
            $label = isset($item['label']) && is_scalar($item['label']) && !is_bool($item['label']) && (string) $item['label'] !== ''
                ? (string) $item['label'] : $value;
            $locked = $plocked || !empty($item['disabled']) || isset($subtree[$value]);
            $rows[] = ['value' => $value, 'label' => $label, 'level' => $level, 'locked' => $locked,
                'desc' => td__str($item['description'] ?? null)];
            if (isset($item['children']) && is_array($item['children']) && $item['children']) {
                $stack[] = [array_values($item['children']), 0, $level + 1, $locked];
            }
        }
        if ($bad) {
            trigger_error("td_tree_select: $bad node(s) dropped (value must be a non-empty string or a number, unique; depth ≤ 16)", E_USER_WARNING);
        }
        $n = count($rows);
        $index = [];
        foreach ($rows as $k => $r) {
            $rows[$k]['leaf'] = $k + 1 >= $n || $rows[$k + 1]['level'] <= $r['level'];
            $index[$r['value']] = $k;
        }
        // Selection: same value rules, only values of the tree; single = the first; cascade = leaves only.
        $sel = [];
        foreach (is_array($selected) ? $selected : [$selected] as $v) {
            $sv = td__tree_value($v);
            if ($sv === null || !isset($index[$sv]) || ($cascade && !$rows[$index[$sv]]['leaf'])) {
                continue;
            }
            $sel[$sv] = true;
            if (!$multiple) {
                break;
            }
        }
        $lockedSel = [];
        foreach ($rows as $r) {
            if ($r['locked'] && isset($sel[$r['value']])) {
                $lockedSel[] = $r['value'];
            }
        }
        $singleLocked = !$multiple && $lockedSel;
        $element = td__element($o);
        $id = td__str($o['id'] ?? null) ?? td__host_uid($name);
        $label = td__str($o['label'] ?? null);
        $placeholder = td__str($o['placeholder'] ?? null);
        $required = !empty($o['required']);
        $disabled = !empty($o['disabled']);
        $extra = is_array($o['attrs'] ?? null) ? $o['attrs'] : [];
        $aria = td__str($o['aria_label'] ?? null);
        $help = td__helper_opt($o); // v0.54.0
        foreach ($extra as $k => $v) {
            if (strtolower((string) $k) === 'aria-label') {
                $aria ??= td__str($v);
            }
        }
        $valueLabel = null;
        $valueLabels = null;
        if ($element && $sel) {
            if ($multiple) {
                $map = [];
                foreach ($rows as $r) {
                    if (isset($sel[$r['value']])) {
                        $map[$r['value']] = $r['label'];
                    }
                }
                $valueLabels = (string) json_encode($map, JSON_FORCE_OBJECT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE
                    | JSON_INVALID_UTF8_SUBSTITUTE);
            } else {
                $valueLabel = $rows[$index[array_key_first($sel)]]['label'];
            }
        }
        $taken = [];
        $html = '<td-tree-select' . Td::ownAttrs([
            'data-td-ssr' => $element ? Td::SSR_TREE_SELECT : null,
            'id' => $id,
            'class' => ltrim(Td::classTokens($o['class'] ?? null)) ?: null,
            'name' => $name !== '' ? $name : null, // v0.92.0: host name (see td_dropdown)
            'label' => $label,
            'placeholder' => $placeholder,
            'multiple' => $multiple,
            'cascade' => $cascade,
            'allow-clear' => !$multiple && $placeholder !== null && !$singleLocked,
            'display' => ($o['display'] ?? null) === 'path' ? 'path' : null,
            'value-label' => $valueLabel,
            'value-labels' => $valueLabels,
            'required' => $required,
            'helper-text' => $help,
            'full-width' => !empty($o['full_width']), // K-DSU-13: the host fills its flex row / grid cell (CSS only)
        ], $taken);
        $taken = td__reserve(['id', 'class', 'label', 'placeholder', 'multiple', 'cascade', 'searchable', 'allow-clear',
            'display', 'name', 'value', 'value-label', 'value-labels', 'required', 'disabled', 'aria-label',
            'aria-labelledby', 'error-text', 'helper-text', 'full-width'], $extra, $taken);
        $html .= Td::attrs($extra, $taken) . '>';
        if ($label !== null) {
            $html .= '<label class="td-field__label" for="' . Td::e($id) . '-select">' . Td::e($label)
                . ($required ? '<span class="td-field__required" aria-hidden="true"> *</span>' : '') . '</label>';
        }
        $html .= '<select' . Td::ownAttrs([
            'class' => 'td-tree-select__native',
            'id' => "$id-select",
            'name' => $name !== '' ? $name : null,
            'multiple' => $multiple,
            'size' => $multiple && !$element ? (Td::intOpt($o['size'] ?? null, 1) ?? '8') : null,
            // a locked selected value (hidden input) already makes a multiple field non-empty: no false valueMissing
            'required' => $required && !($multiple && $lockedSel),
            'disabled' => $disabled,
            'aria-label' => $aria,
            'aria-describedby' => $help !== null ? "$id-note" : null,
        ]) . '>';
        if (!$multiple && $placeholder !== null && !$singleLocked) {
            $html .= '<option value="">' . Td::e($placeholder) . '</option>';
        }
        foreach ($rows as $r) {
            $isSel = isset($sel[$r['value']]);
            if ($singleLocked) {
                $off = !$isSel;               // the locked selection is the only enabled option
                $nativeOnly = $off && !$r['locked'];
            } else {
                $parent = $cascade && !$r['leaf'];
                $off = $r['locked'] || $parent;
                $nativeOnly = $parent && !$r['locked'];
            }
            $html .= '<option' . Td::ownAttrs([
                'value' => $r['value'],
                'data-level' => (string) $r['level'],
                'data-label' => $r['label'],
                'data-description' => $r['desc'],
                'data-locked' => $r['locked'],
                'selected' => $isSel,
                'disabled' => $off,
                'data-native-only' => $nativeOnly,
            ]) . '>' . str_repeat("\u{00A0}", 2 * $r['level']) . Td::e($r['label']) . '</option>';
        }
        $html .= '</select>';
        if ($multiple && $name !== '') {
            foreach ($lockedSel as $v) {
                $html .= '<input type="hidden" class="td-tree-select__locked"' . Td::ownAttrs([
                    'name' => $name,
                    'value' => $v,
                    'disabled' => $disabled,
                ]) . '>';
            }
        }
        return $html . td__helper_note($help, $id, false) . '</td-tree-select>';
    }

    /** @internal td_tree_select value rule (= the JS tree model): non-empty string, int or finite float → string; else null. */
    function td__tree_value(mixed $v): ?string
    {
        if (is_string($v)) {
            return $v !== '' ? $v : null;
        }
        if (is_int($v) || (is_float($v) && is_finite($v))) {
            return (string) $v;
        }
        return null;
    }

    /**
     * Standalone native switch `label.td-switch` + `input[role=switch].td-switch__input`.
     * Options: size sm|md|lg, value (default: none → native "on"), required, disabled, id (input), aria_label,
     * class (label), attrs (label), input_attrs (input).
     * v0.26.0 `element` (bool, default Td::configure ssr_elements): `<td-toggle data-td-ssr="toggle@1">` host + the
     * markup <td-toggle> renders (the input keeps name / value / checked / required / id); class + attrs → host.
     * v0.52.0: `tone` ('success' | 'warning'), `status_text`, `locked` (bool), `locked_reason` — the presence of any of
     * these keys (array_key_exists, whatever the value) FORCES element mode (a bare native switch cannot carry them). `locked` is a UI state only: the native checkbox can
     * still be flipped before the module upgrades / without JS — the server must ignore changes of a locked field.
     * v0.59.1: `label_position` ('start' | 'end', default 'end') — 'start' puts the label BEFORE the switch (CSS only, same
     * markup order): the modifier class `td-switch--label-start` on the label here, the host attribute
     * `label-position="start"` in element mode. Any other value = 'end' (nothing printed, no warning); it does not force
     * element mode.
     */
    function td_toggle(string $name, bool $checked = false, string $label = '', array $o = []): string
    {
        // RL6 (Codex r1 #2): the PRESENCE of any of the four keys forces element mode, whatever its value
        $extras = false;
        foreach (['tone', 'status_text', 'locked', 'locked_reason', 'on_text', 'off_text', 'helper_text'] as $k) {
            $extras = $extras || array_key_exists($k, $o);
        }
        if ($extras || td__element($o)) {
            return td__check_element(true, $name, $checked, $label, $o);
        }
        $size = in_array($o['size'] ?? null, Td::SIZES, true) ? $o['size'] : 'md';
        $input = td__check_input('td-switch__input', $name, $checked, $o, true);
        $taken = [];
        $start = ($o['label_position'] ?? null) === 'start' ? ' td-switch--label-start' : '';
        return '<label' . Td::ownAttrs(['class' => 'td-switch td-switch--' . $size . $start . Td::classTokens($o['class'] ?? null)], $taken)
            . Td::attrs(is_array($o['attrs'] ?? null) ? $o['attrs'] : [], $taken) . '>' . $input
            . '<span class="td-switch__track" aria-hidden="true"><span class="td-switch__thumb">'
            . '<span class="td-switch__icon td-switch__icon--off">' . Td::icon('close') . '</span>'
            . '<span class="td-switch__icon td-switch__icon--on">' . Td::icon('check') . '</span>'
            . '</span></span>' . ($label !== '' ? '<span class="td-switch__label">' . Td::e($label) . '</span>' : '') . '</label>';
    }

    /**
     * Standalone native checkbox `label.td-checkbox` + `input.td-checkbox__input`.
     * Options: size sm|md|lg, value (default: none → native "on"), required, disabled, id (input), aria_label,
     * class (label), attrs (label), input_attrs (input).
     * v0.26.0 `element` (bool, default Td::configure ssr_elements): `<td-checkbox data-td-ssr="checkbox@1">` host + the
     * markup <td-checkbox> renders (the input keeps name / value / checked / required / id); class + attrs → host.
     * v0.59.1: `label_position` ('start' | 'end', default 'end') — 'start' puts the label BEFORE the box (CSS only, same
     * markup order): the modifier class `td-checkbox--label-start` on the label here, the host attribute
     * `label-position="start"` in element mode. Any other value = 'end' (nothing printed, no warning).
     * v0.156.0: `fit` (bool, default false) — a LABEL-LESS box that fills and centres in the site's own frame (CSS only, see
     * docs/components/checkbox.md): the host attribute `fit` in element mode, the modifier class `td-checkbox--fit` on the
     * label here. Falsy / absent = nothing printed (byte-identical to v0.155.0). Not enforced for a labelled checkbox
     * (documented as unsupported, like the CSS); `attrs` cannot add a second `fit` while the option is on.
     */
    function td_checkbox(string $name, bool $checked = false, string $label = '', array $o = []): string
    {
        // v0.54.0: helper_text needs the host (a bare native checkbox has no place for its description) → element mode
        if (array_key_exists('helper_text', $o) || td__element($o)) {
            return td__check_element(false, $name, $checked, $label, $o);
        }
        $size = in_array($o['size'] ?? null, Td::SIZES, true) ? $o['size'] : 'md';
        $input = td__check_input('td-checkbox__input', $name, $checked, $o, false);
        $taken = [];
        $start = ($o['label_position'] ?? null) === 'start' ? ' td-checkbox--label-start' : '';
        $start .= !empty($o['fit']) ? ' td-checkbox--fit' : ''; // v0.156.0: the CSS hook of `fit` (label-less box that fills the site's frame)
        return '<label' . Td::ownAttrs(['class' => 'td-checkbox td-checkbox--' . $size . $start . Td::classTokens($o['class'] ?? null)], $taken)
            . Td::attrs(is_array($o['attrs'] ?? null) ? $o['attrs'] : [], $taken) . '>' . $input
            . '<span class="td-checkbox__mark" aria-hidden="true"><span class="td-checkbox__icon">'
            . Td::icon('check', 'm', '', 'td-checkbox__svg') . '</span></span>'
            . ($label !== '' ? '<span class="td-checkbox__label">' . Td::e($label) . '</span>' : '') . '</label>';
    }

    /**
     * v0.54.0: `<td-hint for="{for}" id="{id}">…</td-hint>` — a helper line
     * for a control that is NOT a kit form control (a site's own input, select, group). $content: a string is TEXT
     * (escaped); markup only through the explicit trusted wrapper `Td::html($markup)` (TdTrustedHtml — the site's own
     * template, never user input; security-model §2). The id defaults to `{for}-hint`; PHP cannot edit the control's
     * markup, so the site writes `aria-describedby="{for}-hint"` on it (no-JS); <td-hint> links itself after the upgrade
     * without duplicating it. Options: id, class, attrs (allowlisted; `for` / `id` / `class` / data-td-* reserved).
     * An empty / non-scalar $for → '' + a fixed warning.
     */
    function td_hint(string $for, string|TdComponents\TdTrustedHtml $content, array $o = []): string
    {
        if ($for === '' || preg_match('/\s/', $for) === 1) {
            trigger_error('td_hint: $for must be the id of the described control (non-empty, no whitespace); nothing printed', E_USER_WARNING);
            return '';
        }
        $id = td__str($o['id'] ?? null) ?? $for . '-hint';
        $taken = [];
        $html = '<td-hint' . Td::ownAttrs([
            'for' => $for,
            'id' => $id,
            'class' => ltrim(Td::classTokens($o['class'] ?? null)) ?: null,
        ], $taken);
        $extra = is_array($o['attrs'] ?? null) ? $o['attrs'] : [];
        $taken = td__reserve(['for', 'id', 'class'], $extra, $taken);
        $body = $content instanceof TdComponents\TdTrustedHtml ? $content->html() : Td::e($content);
        return $html . Td::attrs($extra, $taken) . '>' . $body . '</td-hint>';
    }

    /**
     * v0.145.0 (ADR 0053): a settings-page row — `div.td-setting-row` (CSS only, no custom element, no JS for the layout):
     * `div.td-setting-row__text` (`label|span.td-setting-row__label` + optional `span.td-setting-row__hint`) then
     * `div.td-setting-row__control` holding the control. $label is TEXT (escaped). $control: markup ONLY through the
     * explicit trusted wrapper `Td::html(td_toggle(...))` (the site's own template, never user input; security-model §2);
     * a plain string is TEXT (escaped), like td_hint. Print the control WITHOUT its own visible label (empty label /
     * `aria_label`): the row's label is the visible one.
     * Options: hint (string TEXT | TdTrustedHtml), hint_id (default `{id}-hint` when the row has an id), for (id of a
     * NATIVE control → the label is `<label for>`, tapping it focuses / toggles the control), id, class, attrs
     * (allowlisted; `class` / `id` / `aria-disabled` / data-td-* are reserved and dropped), child (bool: indented
     * dependent row; an int >= 2 = that nesting level, clamped to 6 → `data-td-level`; true / 1 = level 1, no attribute), layout ('stack' | 'inline': force the narrow-screen placement; anything else = auto by control type),
     * depends (id of the parent toggle → `data-td-depends`; the JS binder `bindSettingRows` keeps the row in sync),
     * depends_on (bool, default true = the parent is ON; false → the row prints locked WITHOUT JS: `aria-disabled="true"`
     * + the fieldset disabled). With a valid `depends` the control cell is ALWAYS `<fieldset class="td-setting-row__control"
     * data-td-row-lock>` whose first child is the kit's empty hidden `<legend class="td-setting-row__lock-legend" hidden>`
     * (the fieldset is what the binder toggles; a browser exempts the first legend child of a disabled fieldset, so the kit
     * legend goes first and a caller's own legend is locked; SSR markup = markup after bind); `disabled` only when
     * depends_on is false. Without `depends` the cell stays a plain `div.td-setting-row__control`.
     * `depends_on` has no effect without a valid `depends`.
     */
    function td_setting_row(string $label, string|TdComponents\TdTrustedHtml $control, array $o = []): string
    {
        $idOk = static function (mixed $v): ?string {
            $s = td__str($v);
            return $s !== null && preg_match('/\s/', $s) !== 1 ? $s : null;
        };
        $id = $idOk($o['id'] ?? null);
        $for = $idOk($o['for'] ?? null);
        $depends = $idOk($o['depends'] ?? null);
        $locked = $depends !== null && array_key_exists('depends_on', $o) && !$o['depends_on'];
        $layout = in_array($o['layout'] ?? null, ['stack', 'inline'], true) ? $o['layout'] : null;
        // `child`: true = one level; an int >= 2 = that nesting level (clamped to 6) -> data-td-level
        $level = is_int($o['child'] ?? null) && $o['child'] >= 2 ? min($o['child'], 6) : null;
        $class = 'td-setting-row' . (!empty($o['child']) ? ' td-setting-row--child' : '')
            . ($layout !== null ? ' td-setting-row--' . $layout : '') . Td::classTokens($o['class'] ?? null);

        $text = $for !== null
            ? '<label class="td-setting-row__label" for="' . Td::e($for) . '">' . Td::e($label) . '</label>'
            : '<span class="td-setting-row__label">' . Td::e($label) . '</span>';
        $hint = $o['hint'] ?? null;
        $hintHtml = $hint instanceof TdComponents\TdTrustedHtml ? $hint->html() : td__str($hint);
        if ($hintHtml !== null && $hintHtml !== '') {
            $hintId = $idOk($o['hint_id'] ?? null) ?? ($id !== null ? $id . '-hint' : null);
            $text .= '<span class="td-setting-row__hint"' . ($hintId !== null ? ' id="' . Td::e($hintId) . '"' : '') . '>'
                . ($hint instanceof TdComponents\TdTrustedHtml ? $hintHtml : Td::e($hintHtml)) . '</span>';
        }

        $body = $control instanceof TdComponents\TdTrustedHtml ? $control->html() : Td::e($control);
        $cell = $depends !== null
            ? '<fieldset class="td-setting-row__control" data-td-row-lock' . ($locked ? ' disabled' : '') . '>'
                . '<legend class="td-setting-row__lock-legend" hidden></legend>' . $body . '</fieldset>'
            : '<div class="td-setting-row__control">' . $body . '</div>';

        $taken = [];
        $html = '<div' . Td::ownAttrs([
            'class' => $class,
            'id' => $id,
            'data-td-depends' => $depends,
            'data-td-level' => $level !== null ? (string) $level : null,
            'aria-disabled' => $locked ? 'true' : null,
        ], $taken);
        $extra = is_array($o['attrs'] ?? null) ? $o['attrs'] : [];
        $taken = td__reserve(['class', 'id', 'aria-disabled'], $extra, $taken);
        return $html . Td::attrs($extra, $taken) . '><div class="td-setting-row__text">' . $text . '</div>' . $cell . '</div>';
    }

    /**
     * ADR 0058 (K-DSU-25): the LABEL of a `.td-field` on its own, for a control the kit does not print (a composite control, a
     * group of inputs, a site widget). The same markup `td_field()` prints for its label — no wrapper, no CSS of its own.
     * Options: `for` (id of the labelled control; no whitespace → `label.td-field__label[for]`; without it the label is a
     * `span.td-field__label` for a group — name the group with `aria-labelledby` = the label `id`), `id` (label id; a
     * `span` always gets one: this id, else a generated `f-label-{n}`), `required` (bool → `span.td-field__required` " *",
     * aria-hidden, as `td_field`), `class` (extra class tokens). The text is escaped.
     * v0.164.0 (garagesale): `id => false` prints no id at all (span or label — markup inside a `<template>` / td-repeater row
     * cloned many times; name the group another way), `aria_hidden => true` adds `aria-hidden="true"` (a decorative visual
     * label when the control is named another way). Without them the output is unchanged.
     * @example <?= td_field_label('Địa chỉ giao hàng', ['id' => 'addr-label']) ?> <div role="group" aria-labelledby="addr-label">…</div>
     */
    function td_field_label(string $label, array $o = []): string
    {
        $ok = static function (mixed $v): ?string {
            $s = td__str($v);
            return $s !== null && preg_match('/\s/', $s) !== 1 ? $s : null;
        };
        $for = $ok($o['for'] ?? null);
        $noId = ($o['id'] ?? null) === false; // v0.164.0: id => false → no id (template / repeater rows)
        $id = $noId ? null : $ok($o['id'] ?? null);
        $class = 'td-field__label' . Td::classTokens($o['class'] ?? null);
        $star = !empty($o['required']) ? '<span class="td-field__required" aria-hidden="true"> *</span>' : '';
        $hidden = ($o['aria_hidden'] ?? null) === true ? ' aria-hidden="true"' : ''; // v0.164.0: decorative visual label
        if ($for !== null) {
            return '<label class="' . Td::e($class) . '"' . ($id !== null ? ' id="' . Td::e($id) . '"' : '') . ' for="' . Td::e($for) . '"'
                . $hidden . '>' . Td::e($label) . $star . '</label>';
        }
        $spanId = $noId ? '' : ' id="' . Td::e($id ?? Td::uid('f-label')) . '"';
        return '<span class="' . Td::e($class) . '"' . $spanId . $hidden . '>' . Td::e($label) . $star . '</span>';
    }

    /**
     * @internal td_dropdown `searchable` (v0.18.0 F8). Absent / null → auto (> 8 options). false, 0 and the strings
     * 'false' / '0' / 'off' / 'no' / '' (trimmed, case-insensitive) → off. Anything else keeps PHP truthiness.
     */
    function td__searchable(mixed $v, int $count): bool
    {
        if ($v === null) {
            return $count > 8;
        }
        if (is_string($v) && in_array(strtolower(trim($v)), ['false', '0', 'off', 'no', ''], true)) {
            return false;
        }
        return (bool) $v;
    }

    /**
     * CSS-only badge `span.td-badge.td-badge--{variant}` (v0.18.0 F5; no JS, no custom element).
     * Options: variant neutral|accent|success|warning|danger|info (default neutral), outline (bool), stamp (bool — the
     * uppercase double-border rubber stamp), glass (v0.76.0, bool: opt-in `td-badge--glass` — translucent tint + blur for
     * badges on a photo / coloured surface; no effect together with outline / stamp, those win in CSS), icon (v0.25.0: registry name → `span.td-badge__icon` + `span.td-badge__label`;
     * unknown → no icon), id, class, attrs (span).
     */
    function td_badge(string $text, array $o = []): string
    {
        $variants = ['neutral', 'accent', 'success', 'warning', 'danger', 'info'];
        $variant = in_array($o['variant'] ?? null, $variants, true) ? $o['variant'] : 'neutral';
        $class = 'td-badge td-badge--' . $variant . (!empty($o['outline']) ? ' td-badge--outline' : '')
            . (!empty($o['stamp']) ? ' td-badge--stamp' : '') . (!empty($o['glass']) ? ' td-badge--glass' : '')
            . Td::classTokens($o['class'] ?? null);
        // v0.25.0 `icon`: decorative registry icon (core, alias or registerIcons() site-*) before the label; an unknown
        // name prints no icon (no empty span) — the badge is then exactly the icon-less markup.
        $svg = isset($o['icon']) && is_string($o['icon']) && $o['icon'] !== '' ? Td::icon($o['icon'], 's') : '';
        $body = $svg !== ''
            ? '<span class="td-badge__icon" aria-hidden="true">' . $svg . '</span><span class="td-badge__label">' . Td::e($text) . '</span>'
            : Td::e($text);
        $taken = [];
        return '<span' . Td::ownAttrs([
            'class' => $class,
            'id' => isset($o['id']) && is_scalar($o['id']) && (string) $o['id'] !== '' ? (string) $o['id'] : null,
        ], $taken) . Td::attrs(is_array($o['attrs'] ?? null) ? $o['attrs'] : [], $taken) . '>' . $body . '</span>';
    }

    /**
     * CSS-only round avatar (v0.105.0; src/styles/components/avatar.css). $src through
     * td__media_url (https / http / scheme-less; javascript: / data: / mailto: refused) → `img.td-avatar` (alt="",
     * width / height = the size in px, lazy, async decode); no usable $src → `span.td-avatar.td-avatar--empty`
     * (aria-hidden) with Td::avatarInitial($name) ('?' when empty). $size xs | sm | m | lg (unknown → m). No options:
     * anything else (extra class, an icon in the empty circle) is hand-written markup with the same classes.
     */
    function td_avatar(?string $src, string $name = '', string $size = 'm'): string
    {
        $px = ['xs' => 22, 'sm' => 32, 'm' => 40, 'lg' => 96];
        $size = isset($px[$size]) ? $size : 'm';
        $class = 'td-avatar' . ($size !== 'm' ? ' td-avatar--' . $size : '');
        $url = td__media_url($src);
        if ($url !== null) {
            return '<img class="' . $class . '" src="' . Td::e($url) . '" alt="" width="' . $px[$size] . '" height="'
                . $px[$size] . '" loading="lazy" decoding="async">';
        }
        return '<span class="' . $class . ' td-avatar--empty" aria-hidden="true">' . Td::e(Td::avatarInitial($name)) . '</span>';
    }

    /**
     * CSS-only card with a cover image (CHANGELOG v0.95.0): `a.td-card` (the whole card is ONE link) or, without a
     * usable link, the same tree on a `div.td-card` (static card — no dead link, no warning). No JS, no custom element.
     * Tree: `span.td-card__media` (img or placeholder icon) · `span.td-card__body` (title, `span.td-card__badges`, meta).
     * $title is TEXT (escaped). Options: href (Td::safeUrl; mailto: / tel: refused), target (Td::TARGETS; _blank →
     * rel="noopener noreferrer"), image (src string, or ['src', 'srcset', 'sizes', 'alt', 'width', 'height'] — src and
     * every srcset URL through td__media_url, ONE bad srcset candidate drops the whole srcset; no usable src → the
     * placeholder), eager (bool: no loading="lazy"), placeholder_icon (registry name, default `image`), meta (string or
     * list of string | ['text', 'datetime'] → `time`), badges (list of string | [text, td_badge options]), heading
     * (2–6 → hN title), ratio (1x1|4x3|3x2|16x9|3x4), surface (bool), id, class, attrs (allowlisted; role, tabindex,
     * aria-label, aria-labelledby and data-td-* are reserved and dropped).
     */
    function td_card(string $title, array $o = []): string
    {
        $href = '';
        if (isset($o['href']) && is_string($o['href'])) {
            $h = Td::safeUrl($o['href']);
            $href = $h !== '' && preg_match('/^(mailto|tel):/i', $h) !== 1 ? $h : '';
        }
        $isLink = $href !== '';
        $target = $isLink && in_array($o['target'] ?? null, Td::TARGETS, true) ? $o['target'] : null;
        $ratios = ['1x1', '4x3', '3x2', '16x9', '3x4'];
        $ratio = is_string($o['ratio'] ?? null) && in_array($o['ratio'], $ratios, true) ? $o['ratio'] : null;
        $class = 'td-card' . (!empty($o['surface']) ? ' td-card--surface' : '') . ($ratio !== null ? ' td-card--ratio-' . $ratio : '')
            . Td::classTokens($o['class'] ?? null);

        // image
        $img = $o['image'] ?? null;
        $img = is_string($img) ? ['src' => $img] : (is_array($img) ? $img : []);
        $src = td__media_url($img['src'] ?? null);
        $media = '';
        if ($src !== null) {
            $srcset = null;
            if (isset($img['srcset']) && is_string($img['srcset']) && trim($img['srcset']) !== '' && strlen($img['srcset']) <= 8192) {
                $parts = [];
                foreach (explode(',', $img['srcset']) as $cand) {
                    $bits = preg_split('/\s+/', trim($cand), -1, PREG_SPLIT_NO_EMPTY);
                    $u = is_array($bits) && count($bits) === 2 ? td__media_url($bits[0]) : null;
                    if ($u === null || preg_match('/^\d+(\.\d+)?[wx]$/D', $bits[1]) !== 1 || count($parts) >= 32) {
                        $parts = [];
                        break;
                    }
                    $parts[] = $u . ' ' . $bits[1];
                }
                $srcset = $parts !== [] ? implode(', ', $parts) : null;
            }
            $sizes = isset($img['sizes']) && is_string($img['sizes']) && trim($img['sizes']) !== '' && strlen($img['sizes']) <= 512
                && preg_match('//u', $img['sizes']) === 1 ? trim($img['sizes']) : null;
            $dim = static function (mixed $v): ?string {
                return (is_int($v) || (is_string($v) && preg_match('/^\d{1,5}$/D', $v) === 1)) && (int) $v >= 1 && (int) $v <= 10000
                    ? (string) (int) $v : null;
            };
            $media = '<img' . Td::ownAttrs([
                'src' => $src,
                'srcset' => $srcset,
                'sizes' => $srcset !== null ? $sizes : null,
                'alt' => is_string($img['alt'] ?? null) ? $img['alt'] : '',
                'loading' => !empty($o['eager']) ? null : 'lazy',
                'decoding' => 'async',
                'width' => $dim($img['width'] ?? null),
                'height' => $dim($img['height'] ?? null),
            ]) . '>';
        } else {
            $icon = isset($o['placeholder_icon']) && is_string($o['placeholder_icon']) && Td::hasIcon($o['placeholder_icon'])
                ? $o['placeholder_icon'] : 'image';
            $media = '<span class="td-card__placeholder" aria-hidden="true">' . Td::icon($icon, 'l') . '</span>';
        }
        $html = '<span class="td-card__media">' . $media . '</span> ';

        // title
        $level = isset($o['heading']) && is_scalar($o['heading']) && preg_match('/^[2-6]$/D', trim((string) $o['heading'])) === 1
            ? (int) trim((string) $o['heading']) : null;
        $tag = $level !== null ? 'h' . $level : 'span';
        $body = '<' . $tag . ' class="td-card__title">' . Td::e($title) . '</' . $tag . '>';

        // badges (after the title in the DOM: the link name reads "title badge meta")
        $badges = [];
        foreach (is_array($o['badges'] ?? null) ? $o['badges'] : [] as $b) {
            $text = is_array($b) ? ($b[0] ?? null) : $b;
            if (!is_string($text) || trim($text) === '') {
                continue;
            }
            $badges[] = td_badge($text, is_array($b) && is_array($b[1] ?? null) ? $b[1] : []);
        }
        if ($badges !== []) {
            $body .= ' <span class="td-card__badges">' . implode(' ', $badges) . '</span>';
        }

        // meta
        $metaIn = $o['meta'] ?? null;
        $metaIn = is_string($metaIn) ? [$metaIn] : (is_array($metaIn) ? $metaIn : []);
        $items = [];
        foreach ($metaIn as $m) {
            $text = is_array($m) ? ($m['text'] ?? ($m[0] ?? null)) : $m;
            if (!is_string($text) || trim($text) === '') {
                continue;
            }
            $dt = is_array($m) ? ($m['datetime'] ?? null) : null;
            $items[] = is_string($dt) && preg_match('/^\d{4}-\d{2}-\d{2}([T ]\d{2}:\d{2}(:\d{2}(\.\d{1,6})?)?(Z|[+-]\d{2}:\d{2})?)?$/D', $dt) === 1
                ? '<time datetime="' . Td::e($dt) . '">' . Td::e($text) . '</time>'
                : '<span>' . Td::e($text) . '</span>';
        }
        if ($items !== []) {
            $body .= ' <span class="td-card__meta">' . implode(' <span class="td-card__sep" aria-hidden="true">·</span> ', $items) . '</span>';
        }
        $html .= '<span class="td-card__body">' . $body . '</span>';

        // root: kit-owned names are reserved against `attrs`
        $extra = [];
        foreach (is_array($o['attrs'] ?? null) ? $o['attrs'] : [] as $k => $v) {
            $l = strtolower((string) $k);
            if (in_array($l, ['role', 'tabindex', 'aria-label', 'aria-labelledby'], true) || str_starts_with($l, 'data-td-')) {
                continue;
            }
            $extra[$k] = $v;
        }
        $taken = [];
        $root = $isLink ? 'a' : 'div';
        return '<' . $root . Td::ownAttrs([
            'class' => $class,
            'id' => isset($o['id']) && is_scalar($o['id']) && (string) $o['id'] !== '' ? (string) $o['id'] : null,
            'href' => $isLink ? $href : null,
            'target' => $target,
            'rel' => $target === '_blank' ? 'noopener noreferrer' : null,
        ], $taken) . Td::attrs($extra, $taken) . '>' . $html . '</' . $root . '>';
    }

    /**
     * Static alert (v0.18.0 F5) — the ONE SSR contract: a `<td-alert variant … [dismissible] [heading]>` host that
     * already contains the full styled markup `div.td-alert.td-alert--{variant}[role]` (icon, heading, message), so
     * td.css shows it without JS (flash messages). With `@dazzxq/td-components/alert` loaded, <td-alert> upgrades IN
     * PLACE (text kept) and adds the close button when `dismissible`; without JS there is no close button.
     * $message is TEXT (escaped). Options: variant info|success|warning|danger (default info; danger → role="alert",
     * else role="status"), heading, dismissible (bool), id, class, attrs (host).
     */
    function td_alert(string $message, array $o = []): string
    {
        $icons = ['info' => 'info', 'success' => 'success', 'warning' => 'warning', 'danger' => 'error'];
        $variant = is_string($o['variant'] ?? null) && isset($icons[$o['variant']]) ? $o['variant'] : 'info';
        $heading = isset($o['heading']) && is_scalar($o['heading']) && trim((string) $o['heading']) !== '' ? (string) $o['heading'] : null;
        $taken = [];
        $html = '<td-alert' . Td::ownAttrs([
            'id' => isset($o['id']) && is_scalar($o['id']) && (string) $o['id'] !== '' ? (string) $o['id'] : null,
            'class' => ltrim(Td::classTokens($o['class'] ?? null)) ?: null,
            'variant' => $variant,
            'dismissible' => !empty($o['dismissible']),
            'heading' => $heading,
        ], $taken) . Td::attrs(is_array($o['attrs'] ?? null) ? $o['attrs'] : [], $taken) . '>';
        $html .= '<div class="td-alert td-alert--' . $variant . '" role="' . ($variant === 'danger' ? 'alert' : 'status') . '">'
            . '<span class="td-alert__icon" aria-hidden="true">' . Td::icon($icons[$variant]) . '</span>'
            . '<div class="td-alert__body">'
            . ($heading !== null ? '<p class="td-alert__heading">' . Td::e($heading) . '</p>' : '')
            . '<div class="td-alert__message">' . Td::e($message) . '</div></div></div>';
        return $html . '</td-alert>';
    }

    /**
     * v0.162.0 (dsuite) form error summary for server-rendered errors — plain markup styled by td.css, NO JS needed and
     * no custom element: `div.td-form-summary[role=alert][tabindex=-1]` > [`p.__title`] + `ul.__list` > `li.__item`
     * (> `a.__link` when the error points at a field). Same classes as the TdFormValidation summary
     * (src/utils/form-validation.js) but links are `<a href>` (no JS) and the box is focusable (tabindex -1: the site
     * may focus it after a failed submit). It is NOT part of TdFormValidation's state (no data-td-fv).
     * $errors: list of text (string / number) or ['text' => …, 'field_id'? => …, 'href'? => …]. text: control characters
     * removed, first 500 code points; empty / wrong type → the entry is dropped (+ ONE E_USER_WARNING per call).
     * field_id (no whitespace / control characters, ≤ 200) → `href="#" . rawurlencode(field_id)`; else href through
     * td__filter_href (Td::safeUrl, then relative / fragment only); field_id wins; refused → plain text item. At most 100
     * items printed, 400 entries inspected (+ ONE E_USER_WARNING). No valid item → ''.
     * Options: title (text; default "Vui lòng kiểm tra lại các trường sau:"; '' → no title), id, class, attrs (allowlisted
     * + aria-* / data-*; reserved: id class role tabindex + every data-td-*).
     */
    function td_form_summary(array $errors, array $o = []): string
    {
        $items = '';
        $count = 0;
        $seen = 0;
        $dropped = 0;
        $capped = false;
        foreach ($errors as $raw) {
            if ($count >= 100 || $seen >= 400) {
                $capped = true;
                break;
            }
            $seen++;
            $text = td__filter_text(is_array($raw) ? ($raw['text'] ?? null) : $raw, 500);
            if ($text === null || trim($text) === '') {
                $dropped++;
                continue;
            }
            $href = null;
            if (is_array($raw)) {
                $fid = $raw['field_id'] ?? null;
                if ((is_string($fid) || is_int($fid)) && (string) $fid !== '' && strlen((string) $fid) <= 800
                    && preg_match('/^[^\s\x{0}-\x{1F}\x{7F}-\x{9F}]{1,200}$/uD', (string) $fid)) {
                    $href = '#' . rawurlencode((string) $fid);
                } elseif (isset($raw['href'])) {
                    $href = td__filter_href($raw['href']);
                }
            }
            $count++;
            $items .= '<li class="td-form-summary__item">' . ($href !== null
                ? '<a class="td-form-summary__link" href="' . Td::e($href) . '">' . Td::e($text) . '</a>'
                : Td::e($text)) . '</li>';
        }
        if ($dropped) {
            trigger_error("td_form_summary: $dropped error(s) dropped — text must be a non-empty string or number", E_USER_WARNING);
        }
        if ($capped) {
            trigger_error('td_form_summary: too many errors — at most 100 are printed (400 entries inspected)', E_USER_WARNING);
        }
        if ($count === 0) {
            return '';
        }
        $title = array_key_exists('title', $o)
            ? (is_scalar($o['title']) && !is_bool($o['title']) ? (string) $o['title'] : '')
            : 'Vui lòng kiểm tra lại các trường sau:';
        $taken = [];
        $html = '<div' . Td::ownAttrs([
            'class' => 'td-form-summary' . Td::classTokens($o['class'] ?? null),
            'role' => 'alert',
            'tabindex' => '-1',
            'id' => td__str($o['id'] ?? null),
        ], $taken);
        $extra = is_array($o['attrs'] ?? null) ? $o['attrs'] : [];
        $taken = td__reserve(['id', 'class', 'role', 'tabindex'], $extra, $taken);
        return $html . Td::attrs($extra, $taken) . '>'
            . (trim($title) !== '' ? '<p class="td-form-summary__title">' . Td::e($title) . '</p>' : '')
            . '<ul class="td-form-summary__list">' . $items . '</ul></div>';
    }

    /**
     * v0.26.0 empty state (contract empty-state@1, ADR 0012) — ALWAYS the element: `<td-empty-state
     * data-td-ssr="empty-state@1" …>` + the exact tree <td-empty-state> renders (icon slot filled from the PHP registry,
     * heading, message, actions), styled by td.css without JS and hydrated IN PLACE by `@dazzxq/td-components/empty-state`
     * (no flash, no layout shift). $title / $message are TEXT (escaped); '' → the component's default texts.
     * Options: icon (registry name / alias / registerIcons() site-*; absent or unknown → `inbox`, no `icon` attribute),
     * size sm|md|lg (default md), compact (bool), heading (2–6 → `heading-level`; else the component's h3), actions (list
     * of ['label' =>, 'href' =>, 'variant' => primary|secondary|danger (default secondary)] → td_link element mode, size
     * sm; an action without a safe href is skipped — no dead control; label '' → 'Thực hiện'), id, class, attrs (host:
     * allowlisted; owned names and data-td-* reserved). The server actions stay until the site sets the JS `actions`.
     */
    function td_empty(string $title, string $message = '', array $o = []): string
    {
        $sizes = ['sm' => 28, 'md' => 40, 'lg' => 56];
        $size = is_string($o['size'] ?? null) && isset($sizes[$o['size']]) ? $o['size'] : 'md';
        $px = $sizes[$size];
        $compact = !empty($o['compact']);
        $level = isset($o['heading']) && is_scalar($o['heading']) && preg_match('/^[2-6]$/', trim((string) $o['heading']))
            ? (int) trim((string) $o['heading']) : null;
        $iconName = isset($o['icon']) && is_string($o['icon']) && $o['icon'] !== '' && Td::hasIcon($o['icon']) ? $o['icon'] : null;
        $svg = Td::icon($iconName ?? 'inbox', $px);
        $actions = '';
        foreach (is_array($o['actions'] ?? null) ? $o['actions'] : [] as $a) {
            if (!is_array($a) || !isset($a['href']) || !is_string($a['href']) || Td::safeUrl($a['href']) === '') {
                continue;
            }
            $label = isset($a['label']) && is_scalar($a['label']) && (string) $a['label'] !== '' ? (string) $a['label'] : 'Thực hiện';
            $variant = in_array($a['variant'] ?? null, ['primary', 'secondary', 'danger'], true) ? $a['variant'] : 'secondary';
            $actions .= td_link($label, $a['href'], ['variant' => $variant, 'size' => 'sm', 'element' => true]);
        }
        $taken = [];
        $html = '<td-empty-state' . Td::ownAttrs([
            'data-td-ssr' => Td::SSR_EMPTY,
            'id' => td__str($o['id'] ?? null),
            'class' => ltrim(Td::classTokens($o['class'] ?? null)) ?: null,
            'title' => $title !== '' ? $title : null,
            'message' => $message !== '' ? $message : null,
            'size' => $size,
            'compact' => $compact,
            'heading-level' => $level !== null ? (string) $level : null,
            'icon' => $iconName,
        ], $taken);
        $extra = is_array($o['attrs'] ?? null) ? $o['attrs'] : [];
        $taken = td__reserve(['id', 'class', 'title', 'message', 'size', 'compact', 'heading-level', 'icon'], $extra, $taken);
        $h = 'h' . ($level ?? 3);
        return $html . Td::attrs($extra, $taken) . '>'
            . '<div class="td-empty-state td-empty-state--' . $size . ($compact ? ' td-empty-state--compact' : '') . '">'
            . '<div class="td-empty-state__icon" aria-hidden="true"><span data-td-icon="' . Td::e($iconName ?? 'inbox')
            . '" data-td-icon-size="' . $px . '">' . $svg . '</span></div>'
            . '<' . $h . ' class="td-empty-state__title">' . Td::e($title !== '' ? $title : 'Không có dữ liệu') . '</' . $h . '>'
            . '<p class="td-empty-state__message">' . Td::e($message !== '' ? $message : 'Chưa có mục nào được tạo.') . '</p>'
            . '<div class="td-empty-state__actions"' . ($actions === '' ? ' hidden' : '') . '>' . $actions . '</div>'
            . '</div></td-empty-state>';
    }

    /**
     * v0.27.0 one-time code field (contract otp-input@1; v0.36.0 additive: length / charset / case). Default: a NATIVE
     * field that works without JS — `div.td-otp[data-length=N when N ≠ 6]` > [label] + `div.td-otp__box` >
     * `input.td-otp__input` (type text, inputmode numeric|text, autocomplete one-time-code, letter charsets: autocapitalize
     * / autocorrect / spellcheck, maxlength N, pattern [0-9]{N} | [A-Za-z0-9]{N} | [A-Za-z]{N}, name / value / required…)
     * [+ the error note]. `element` (bool, default Td::configure ssr_elements = false): `<td-otp-input
     * data-td-ssr="otp-input@1">` host (+ `length` / `charset` / `case` when not the default) + the same field + the N
     * decorative cells, adopted IN PLACE by `@dazzxq/td-components/otp-input` (no flash). $name: form field name.
     * Options: length (int 1–10, default 6; anything else → 6 + one E_USER_WARNING), charset (numeric | alphanumeric |
     * alpha; invalid → numeric + warning), case (upper | lower | preserve, letters only; invalid → upper + warning), label,
     * value (normalised like the component: td__otp_value()), required, disabled, readonly, autofocus, error (text),
     * aria_label (when there is no label; default "Mã xác thực"), id (the INPUT id — `<label for>`; element mode: host =
     * {id}-host), class (wrapper / host), attrs (the input: allowlisted; owned names and data-td-* reserved). The native
     * `pattern` accepts lower case too: the server normalises the case. Never submits the form by itself.
     */
    function td_otp_input(string $name, array $o = []): string
    {
        $element = td__element($o);
        $callerId = td__str($o['id'] ?? null);
        $hostId = $element ? ($callerId !== null ? $callerId . '-host' : td__host_uid($name)) : null;
        $cid = $callerId ?? ($element ? $hostId . '-input' : td__host_uid($name) . '-input');
        $label = isset($o['label']) && is_scalar($o['label']) && (string) $o['label'] !== '' ? (string) $o['label'] : null;
        $aria = isset($o['aria_label']) && is_scalar($o['aria_label']) && (string) $o['aria_label'] !== '' ? (string) $o['aria_label'] : null;
        $error = td__str($o['error'] ?? null);
        [$len, $charset, $case] = td__otp_config($o);
        $text = $charset !== 'numeric';
        $value = isset($o['value']) && is_scalar($o['value']) ? td__otp_value((string) $o['value'], $len, $charset, $case) : '';
        $pattern = ['numeric' => '[0-9]', 'alphanumeric' => '[A-Za-z0-9]', 'alpha' => '[A-Za-z]'][$charset] . '{' . $len . '}';
        $required = !empty($o['required']);
        $disabled = !empty($o['disabled']);
        $readonly = !empty($o['readonly']);
        $errId = ($element ? $hostId : $cid) . '-error';
        $help = td__helper_opt($o); // v0.54.0: the helper note (hidden + out of the description while an error shows)
        $ownDesc = trim(($help !== null && $error === null ? ($element ? $hostId : $cid) . '-note ' : '') . ($error !== null ? $errId : ''));
        $taken = [];
        $input = '<input' . Td::ownAttrs([
            'type' => 'text',
            'class' => 'td-otp__input',
            'id' => $cid,
            'inputmode' => $text ? 'text' : 'numeric',
            'autocomplete' => 'one-time-code',
            'autocapitalize' => $text ? ($case === 'upper' ? 'characters' : 'none') : null,
            'autocorrect' => $text ? 'off' : null,
            'spellcheck' => $text ? 'false' : null,
            'name' => $name !== '' ? $name : null,
            'maxlength' => (string) $len,
            'pattern' => $pattern,
            'value' => $value !== '' ? $value : null,
            'required' => $required,
            'disabled' => $disabled,
            'readonly' => $readonly,
            'autofocus' => !empty($o['autofocus']),
            'aria-label' => $label === null ? ($aria ?? 'Mã xác thực') : null,
            'aria-invalid' => $error !== null ? 'true' : null,
            'aria-errormessage' => $error !== null ? $errId : null,
            'aria-describedby' => td__desc_ids($o, $ownDesc, true),
        ], $taken);
        $extra = is_array($o['attrs'] ?? null) ? $o['attrs'] : [];
        $taken = td__reserve(['type', 'class', 'id', 'inputmode', 'autocomplete', 'autocapitalize', 'autocorrect', 'spellcheck',
            'name', 'maxlength', 'minlength', 'pattern', 'value', 'required', 'disabled', 'readonly', 'autofocus', 'aria-label',
            'aria-labelledby', 'aria-invalid', 'aria-errormessage', 'aria-describedby'], $extra, $taken);
        $input .= Td::attrs($extra, $taken) . '>';
        $labelHtml = $label !== null ? '<label class="td-otp__label" for="' . Td::e($cid) . '">' . Td::e($label) . '</label>' : '';
        $note = td__helper_note($help, $element ? $hostId : $cid, $error !== null) . ($error !== null
            ? '<span class="td-field-error" id="' . Td::e($errId) . '" data-for="' . Td::e($element ? $hostId : $cid) . '">' . Td::e($error) . '</span>'
            : '');
        $dataLength = $len !== 6 ? ' data-length="' . $len . '"' : '';
        if (!$element) {
            return '<div class="td-otp' . Td::e(Td::classTokens($o['class'] ?? null)) . '"' . $dataLength . '>' . $labelHtml
                . '<div class="td-otp__box">' . $input . '</div>' . $note . '</div>';
        }
        $cells = '<span class="td-otp__cells" aria-hidden="true">' . str_repeat('<span class="td-otp__cell"></span>', $len) . '</span>';
        $hostTaken = [];
        return '<td-otp-input' . Td::ownAttrs([
            'data-td-ssr' => Td::SSR_OTP,
            'id' => $hostId,
            'class' => ltrim(Td::classTokens($o['class'] ?? null)) ?: null,
            'name' => $name !== '' ? $name : null,
            'value' => $value !== '' ? $value : null,
            'length' => $len !== 6 ? (string) $len : null,
            'charset' => $text ? $charset : null,
            'case' => $text && $case !== 'upper' ? $case : null,
            'label' => $label,
            'required' => $required,
            'disabled' => $disabled,
            'readonly' => $readonly,
            'helper-text' => $help,
            'error-text' => $error,
            'aria-label' => $aria,
            'full-width' => !empty($o['full_width']), // K-DSU-13: the host fills its flex row / grid cell (CSS only)
        ], $hostTaken) . '><div class="td-otp"' . $dataLength . '>' . $labelHtml . '<div class="td-otp__box">' . $input . $cells . '</div></div>'
            . $note . '</td-otp-input>';
    }

    /**
     * @internal v0.27.0 numeric OTP value, at most 6 digits — kept as a wrapper of td__otp_value().
     */
    function td__otp_digits(string $v): string
    {
        return td__otp_value($v, 6, 'numeric', 'upper');
    }

    /**
     * @internal v0.36.0 `length` / `charset` / `case` options of td_otp_input(), with one E_USER_WARNING per invalid
     * option (→ the default). Same rules as src/utils/otp.js otpLength / otpCharset / otpCase.
     * @return array{0: int, 1: string, 2: string}
     */
    function td__otp_config(array $o): array
    {
        $len = 6;
        if (array_key_exists('length', $o) && $o['length'] !== null) {
            $l = $o['length'];
            $ok = is_int($l) ? $l : (is_string($l) && preg_match('/^\s*[0-9]+\s*$/', $l) ? (int) trim($l) : null);
            if ($ok !== null && $ok >= 1 && $ok <= 10) {
                $len = $ok;
            } else {
                trigger_error('td_otp_input: invalid length (expected an integer 1–10); using 6', E_USER_WARNING);
            }
        }
        $charset = 'numeric';
        if (array_key_exists('charset', $o) && $o['charset'] !== null) {
            if (in_array($o['charset'], ['numeric', 'alphanumeric', 'alpha'], true)) {
                $charset = $o['charset'];
            } else {
                trigger_error('td_otp_input: invalid charset (expected numeric | alphanumeric | alpha); using numeric', E_USER_WARNING);
            }
        }
        $case = 'upper';
        if (array_key_exists('case', $o) && $o['case'] !== null) {
            if (in_array($o['case'], ['upper', 'lower', 'preserve'], true)) {
                $case = $o['case'];
            } else {
                trigger_error('td_otp_input: invalid case (expected upper | lower | preserve); using upper', E_USER_WARNING);
            }
        }
        return [$len, $charset, $case];
    }

    /**
     * @internal v0.36.0 OTP value as <td-otp-input> keeps it (src/utils/otp.js otpNormalize, parity OTP_CASES): digits
     * (ASCII, full-width U+FF10…, Arabic-Indic U+0660…, extended Arabic-Indic U+06F0…) → ASCII when the charset takes
     * digits; a letter: NFKC of that one character (intl Normalizer; without intl only full-width letters fold) must be
     * one [A-Za-z], then the case; everything else dropped; at most $len characters.
     */
    function td__otp_value(string $v, int $len = 6, string $charset = 'numeric', string $case = 'upper'): string
    {
        static $digits = null;
        static $wide = null;
        if ($digits === null) {
            $digits = [];
            foreach ([0xFF10, 0x0660, 0x06F0] as $base) {
                for ($i = 0; $i < 10; $i++) {
                    $digits[(string) json_decode(sprintf('"\\u%04X"', $base + $i))] = (string) $i;
                }
            }
            $wide = [];
            for ($i = 0; $i < 26; $i++) {
                $wide[(string) json_decode(sprintf('"\\u%04X"', 0xFF21 + $i))] = chr(65 + $i);
                $wide[(string) json_decode(sprintf('"\\u%04X"', 0xFF41 + $i))] = chr(97 + $i);
            }
        }
        // SEC-01 (v0.36.0 review): an OTP is ≤ 10 characters — input over TD_OTP_MAX_BYTES bytes is rejected outright (same
        // policy as otpNormalize() in src/utils/otp.js), then code points are read one by one (no whole-string split) and
        // the loop stops after $len accepted characters.
        if (strlen($v) > 256 || ($v !== '' && !preg_match('//u', $v))) {
            return '';
        }
        $out = '';
        $n = 0;
        $bytes = strlen($v);
        for ($i = 0; $i < $bytes && $n < $len;) {
            $b = ord($v[$i]);
            $w = $b < 0x80 ? 1 : ($b >= 0xF0 ? 4 : ($b >= 0xE0 ? 3 : 2));
            $ch = substr($v, $i, $w);
            $i += $w;
            $d = preg_match('/^[0-9]$/', $ch) ? $ch : ($digits[$ch] ?? null);
            if ($d !== null) {
                if ($charset !== 'alpha') {
                    $out .= $d;
                    $n++;
                }
                continue;
            }
            if ($charset === 'numeric') {
                continue;
            }
            $k = class_exists('Normalizer') ? (string) \Normalizer::normalize($ch, \Normalizer::FORM_KC) : ($wide[$ch] ?? $ch);
            if (!preg_match('/^[A-Za-z]$/', $k)) {
                continue;
            }
            $out .= $case === 'lower' ? strtolower($k) : ($case === 'preserve' ? $k : strtoupper($k));
            $n++;
        }
        return $out;
    }

    /**
     * v0.30.0 number / money field (contract number-input@1, CHANGELOG v0.30.0). Default: a NATIVE field that works
     * without JS — `div.td-field.td-number` > [label] + `div.td-number__box` > [prefix] `input.td-number__control`
     * (type number: the browser checks range / step / characters and submits the clean number; no thousands grouping
     * without JS) [suffix] [hidden unit text] + footer (error / hint) + status region. `element` (bool, default
     * Td::configure ssr_elements = false): `<td-number-input data-td-ssr="number-input@1">` host + the same tree with the
     * CANONICAL value (never pre-formatted: a no-JS submit of "12.990.000" would be read as 12), adopted IN PLACE by
     * `@dazzxq/td-components/number-input`.
     * $value / min / max / step go through td__number_canonical() (same gate as the component: canonical form, ≤ 30
     * digits, no more fraction digits than `decimals` — never rounded / cut; invalid → dropped + one E_USER_WARNING);
     * `step` must be > 0. Only string and int values are accepted (float / INF / NAN / bool / array → rejected, never
     * coerced: `12.5` would otherwise become 12); warnings name the option + PHP type + length, never the raw value. Native: `min` = min ?? 0 (no negatives unless min < 0), `step` = step ?? 10^-decimals.
     * Options: label, hint, error, placeholder, required, disabled, readonly, min, max, step, decimals (0–10),
     * group_separator ('.' | ',' | ' ' | ''), decimal_separator (',' | '.'), prefix, suffix, unit_label, clamp, size
     * (sm|md|lg), aria_label (when there is no label), id (the CONTROL id — `<label for>`; element mode: host =
     * {id}-host), class (wrapper / host), attrs (the control: allowlisted; owned names and data-td-* reserved), element.
     * v0.49.0 `stepper` (element mode only — native mode keeps the browser's own spin buttons): the box also holds the − / +
     * buttons of <td-number-input stepper> (`type=button`, `tabindex=-1`, icon slots; hidden by td.css until the module
     * defines the element — the place is kept, no dead control; their names are set by the component).
     * v0.55.0: prefix_icon / suffix_icon (registry icon inside the affix span, on its outer edge); `locale` (BCP 47, looked
     * up in Td::NUMBER_LOCALES — whole tag, case-insensitive, no ext-intl) resolves the separators pairwise with
     * group_separator / decimal_separator and element mode prints them as `group-separator` / `decimal-separator` (never
     * `locale`: the hydrated markup never depends on the browser's ICU); a tag outside the table → default + one
     * E_USER_WARNING. The value stays canonical (never pre-formatted).
     * v0.59.0 `signed` (bool, element mode only): host `signed` — the element SHOWS a `+` before a positive value; native
     * mode ignores it (a type=number input cannot show a `+`). The value stays canonical.
     */
    function td_number_input(string $name, mixed $value = null, array $o = []): string
    {
        $element = td__element($o);
        $decimals = isset($o['decimals']) && is_numeric($o['decimals']) && (int) $o['decimals'] == $o['decimals']
            && (int) $o['decimals'] >= 0 && (int) $o['decimals'] <= 10 ? (int) $o['decimals'] : 0;
        $group = isset($o['group_separator']) && is_string($o['group_separator']) && in_array($o['group_separator'], ['.', ',', ' ', ''], true)
            ? $o['group_separator'] : null;
        $groupEff = $group ?? '.';
        $decFallback = $groupEff === ',' ? '.' : ',';
        $decimal = isset($o['decimal_separator']) && in_array($o['decimal_separator'], [',', '.'], true) && $o['decimal_separator'] !== $groupEff
            ? $o['decimal_separator'] : null;
        // v0.55.0 (QĐ 11): a known locale → both separators resolved pairwise with the explicit ones, printed on the host
        $loc = $o['locale'] ?? null;
        if ($loc !== null && $loc !== '') {
            $pair = td__number_locale($loc);
            if ($pair === null) {
                $len = is_string($loc) ? ', ' . min(strlen($loc), 9999) . ' chars' : '';
                trigger_error('td_number_input: locale (' . get_debug_type($loc) . "$len) is not in Td::NUMBER_LOCALES — the default separators are used", E_USER_WARNING);
            } else {
                [$group, $decimal] = td__number_separators($pair, $o['group_separator'] ?? null, $o['decimal_separator'] ?? null);
            }
        }
        // Security review: ONLY string / int are accepted (a float 12.5 / INF / NAN, bool, array… is rejected, never
        // coerced); the warning names the option, the PHP type and a bounded length — never the raw value (logs).
        $canon = static function (string $what, mixed $v) use ($decimals): ?string {
            if ($v === null || $v === '') {
                return null;
            }
            $c = is_int($v) || is_string($v) ? td__number_canonical((string) $v, $decimals) : null;
            if ($c === null) {
                $type = get_debug_type($v);
                $len = is_string($v) ? ', ' . min(strlen($v), 9999) . (strlen($v) > 9999 ? '+' : '') . ' chars' : '';
                trigger_error("td_number_input: $what ($type$len) is not a canonical number (string or int, at most $decimals decimals / 30 digits) — ignored", E_USER_WARNING);
            }
            return $c;
        };
        $val = $canon('value', $value) ?? '';
        $min = $canon('min', $o['min'] ?? null);
        $max = $canon('max', $o['max'] ?? null);
        $step = $canon('step', $o['step'] ?? null);
        if ($step !== null && ($step[0] === '-' || !preg_match('/[1-9]/', $step))) { // must be > 0
            trigger_error('td_number_input: step must be > 0 — ignored', E_USER_WARNING);
            $step = null;
        }
        $minEff = $min ?? '0';
        $negative = $minEff[0] === '-';
        $stepEff = $step ?? ($decimals > 0 ? '0.' . str_repeat('0', $decimals - 1) . '1' : '1');
        $inputmode = $negative ? 'text' : ($decimals > 0 ? 'decimal' : 'numeric');
        $size = in_array($o['size'] ?? null, Td::SIZES, true) ? $o['size'] : 'md';
        $callerId = td__str($o['id'] ?? null);
        $base = $element ? ($callerId !== null ? $callerId . '-host' : td__host_uid($name)) : ($callerId ?? td__host_uid($name));
        $cid = $callerId ?? $base . '-control';
        $str = static fn (string $k): ?string => isset($o[$k]) && is_scalar($o[$k]) && !is_bool($o[$k]) && (string) $o[$k] !== '' ? (string) $o[$k] : null;
        $label = $str('label');
        $hint = td__helper_opt($o, true); // v0.54.0: helper_text (canonical, presence-aware) > hint (alias)
        $error = $str('error');
        $placeholder = $str('placeholder');
        $prefix = $str('prefix');
        $suffix = $str('suffix');
        $prefixIcon = td__icon_opt($o, 'prefix_icon'); // v0.55.0
        $suffixIcon = td__icon_opt($o, 'suffix_icon');
        $unitLabel = $str('unit_label');
        $aria = $str('aria_label');
        $unit = $unitLabel ?? $suffix ?? $prefix;
        $required = !empty($o['required']);
        $disabled = !empty($o['disabled']);
        $readonly = !empty($o['readonly']);
        $desc = trim(($unit !== null ? "$base-unit " : '') . ($hint !== null && $error === null ? "$base-note " : '') . ($error !== null ? "$base-error" : ''));
        $taken = [];
        $control = '<input' . Td::ownAttrs([
            'type' => 'number',
            'class' => 'td-number__control',
            'id' => $cid,
            'inputmode' => $inputmode,
            'autocomplete' => 'off',
            'spellcheck' => 'false',
            'name' => $name !== '' ? $name : null,
            'value' => $val !== '' ? $val : null,
            'min' => $minEff,
            'max' => $max,
            'step' => $stepEff,
            'placeholder' => $placeholder,
            'required' => $required,
            'aria-required' => $required ? 'true' : null,
            'disabled' => $disabled,
            'readonly' => $readonly,
            'aria-label' => $label === null ? $aria : null,
            'aria-describedby' => td__desc_ids($o, $desc, true),
            'aria-invalid' => $error !== null ? 'true' : null,
            'aria-errormessage' => $error !== null ? "$base-error" : null,
        ], $taken);
        $extra = is_array($o['attrs'] ?? null) ? $o['attrs'] : [];
        $taken = td__reserve(['type', 'class', 'id', 'inputmode', 'autocomplete', 'spellcheck', 'name', 'value', 'min', 'max',
            'step', 'placeholder', 'required', 'aria-required', 'disabled', 'readonly', 'aria-label', 'aria-labelledby',
            'aria-describedby', 'aria-invalid', 'aria-errormessage', 'pattern', 'maxlength', 'minlength', 'list'], $extra, $taken);
        $control .= Td::attrs($extra, $taken) . '>';
        $b = Td::e($base);
        $labelHtml = $label !== null
            ? '<label class="td-field__label" id="' . $b . '-label" for="' . Td::e($cid) . '">' . Td::e($label)
                . ($required ? '<span class="td-field__required" aria-hidden="true"> *</span>' : '') . '</label>'
            : '';
        $stepper = $element && !empty($o['stepper']);
        $stepBtn = static fn (string $dir, string $icon): string => '<button type="button" class="td-number__step td-number__step--' . $dir
            . '" tabindex="-1" aria-controls="' . Td::e($cid) . '"><span class="td-number__step-icon" data-td-icon="' . $icon
            . '" data-td-icon-class="td-number__step-svg">' . Td::icon($icon, 'm', '', 'td-number__step-svg') . '</span></button>';
        $box = '<div class="td-number__box">'
            . ($stepper ? $stepBtn('down', 'minus') : '')
            . td__affix_span('prefix', $prefix, $prefixIcon, 'td-number')
            . $control
            . td__affix_span('suffix', $suffix, $suffixIcon, 'td-number')
            . ($unit !== null ? '<span id="' . $b . '-unit" hidden>' . Td::e($unit) . '</span>' : '')
            . ($stepper ? $stepBtn('up', 'plus') : '')
            . '</div>';
        $footer = $error !== null ? '<span class="td-field-error" id="' . $b . '-error" data-for="' . $b . '">' . Td::e($error) . '</span>' : '';
        $footer .= '<div class="td-field__note" id="' . $b . '-note"' . ($hint === null || $error !== null ? ' hidden' : '') . '>' . Td::e($hint ?? '') . '</div>';
        $inner = '<div class="td-field td-field--' . $size . ' td-number' . ($stepper ? ' td-number--stepper' : '') . (!$element && !empty($o['full_width']) ? ' td-field--full' : '') . ($element ? '' : Td::e(Td::classTokens($o['class'] ?? null))) . '">'
            . $labelHtml . $box
            . '<div class="td-field__footer"' . ($hint === null && $error === null ? ' hidden' : '') . '>' . $footer . '</div>'
            . '<span class="td-sr-only" id="' . $b . '-status" role="status"></span></div>';
        if (!$element) {
            return $inner;
        }
        $hostTaken = [];
        return '<td-number-input' . Td::ownAttrs([
            'data-td-ssr' => Td::SSR_NUMBER,
            'id' => $base,
            'class' => ltrim(Td::classTokens($o['class'] ?? null)) ?: null,
            'name' => $name !== '' ? $name : null,
            'value' => $val !== '' ? $val : null,
            'label' => $label,
            'placeholder' => $placeholder,
            'helper-text' => $hint,
            'error-text' => $error,
            'size' => $size !== 'md' ? $size : null,
            'required' => $required,
            'disabled' => $disabled,
            'readonly' => $readonly,
            'min' => $min,
            'max' => $max,
            'step' => $step,
            'decimals' => $decimals > 0 ? (string) $decimals : null,
            'group-separator' => $group,
            'decimal-separator' => $decimal,
            'prefix' => $prefix,
            'suffix' => $suffix,
            'prefix-icon' => $prefixIcon,
            'suffix-icon' => $suffixIcon,
            'unit-label' => $unitLabel,
            'clamp' => !empty($o['clamp']),
            'aria-label' => $aria,
            'stepper' => $stepper,
            'signed' => !empty($o['signed']),
            'full-width' => !empty($o['full_width']), // K-DSU-13: the host fills its flex row / grid cell (CSS only)
        ], $hostTaken) . '>' . $inner . '</td-number-input>';
    }

    /**
     * @internal v0.30.0 — the number gate shared with the component (src/utils/number-format.js parseCanonical):
     * `-?(0|[1-9][0-9]*)(\.[0-9]+)?`, at most 30 digits, at most $decimals fraction digits (never rounded / cut); `-0`
     * → `0`. Anything else → null.
     */
    function td__number_canonical(string $v, int $decimals): ?string
    {
        if (!preg_match('/^-?(0|[1-9][0-9]*)(?:\.([0-9]+))?$/D', $v, $m)) {
            return null;
        }
        $frac = isset($m[2]) ? strlen($m[2]) : 0;
        if ($frac > max(0, min($decimals, 10)) || strlen($m[1]) + $frac > 30) {
            return null;
        }
        return preg_match('/^-0(\.0+)?$/D', $v) ? substr($v, 1) : $v;
    }

    /**
     * @internal v0.55.0 — the table pair of a `locale` option (whole tag, case-insensitive;
     * a regional tag is listed or it is not in the table), else null. Same rules as tableSeparators() in
     * src/utils/number-locale.js.
     * @return array{0:string,1:string}|null
     */
    function td__number_locale(mixed $locale): ?array
    {
        if (!is_string($locale)) {
            return null;
        }
        $tag = strtolower(trim($locale));
        return $tag !== '' && isset(Td::NUMBER_LOCALES[$tag]) ? Td::NUMBER_LOCALES[$tag] : null;
    }

    /**
     * @internal v0.55.0 — resolveSeparators() of src/utils/number-locale.js: [group, decimal] from the
     * locale pair (null = no locale: the v0.54 rules) and the explicit separators (anything not allowed = absent). An explicit
     * side wins; the inferred other side moves off it when they would be equal; both explicit and equal → the group wins.
     * @return array{0:string,1:string}
     */
    function td__number_separators(?array $pair, mixed $group, mixed $decimal): array
    {
        $gx = is_string($group) && in_array($group, ['.', ',', ' ', ''], true) ? $group : null;
        $dx = $decimal === ',' || $decimal === '.' ? $decimal : null;
        $for = static fn (string $g): string => $g === ',' ? '.' : ',';
        if ($pair === null) {
            $g = $gx ?? '.';
            return [$g, $dx !== null && $dx !== $g ? $dx : $for($g)];
        }
        [$pg, $pd] = $pair;
        if ($gx !== null && $dx !== null) {
            return [$gx, $dx !== $gx ? $dx : $for($gx)];
        }
        if ($gx !== null) {
            return [$gx, $pd !== $gx ? $pd : $for($gx)];
        }
        if ($dx !== null) {
            return [$pg !== $dx ? $pg : ($dx === '.' ? ',' : '.'), $dx];
        }
        return [$pg, $pd];
    }

    /** @internal v0.55.0: a trimmed icon-name option (`prefix_icon` / `suffix_icon`), null when absent / empty / not text. */
    function td__icon_opt(array $o, string $key): ?string
    {
        $v = td__str($o[$key] ?? null);
        return $v !== null && trim($v) !== '' ? trim($v) : null;
    }

    /**
     * @internal v0.55.0 (QĐ 3): one side's decorative affix span — exactly affixMarkup() of src/form/field-affix.js
     * (`[icon][text]` in a prefix, `[text][icon]` in a suffix; the icon slot carries the inline SVG, re-drawn on bind).
     * '' when the side has neither text nor icon.
     */
    function td__affix_span(string $side, ?string $text, ?string $icon, string $block): string
    {
        if ($text === null && $icon === null) {
            return '';
        }
        $svg = $icon !== null
            ? '<span class="' . $block . '__affix-icon" data-td-icon="' . Td::e($icon) . '" data-td-icon-class="' . $block . '__affix-svg">'
                . Td::icon($icon, 'm', '', $block . '__affix-svg') . '</span>'
            : '';
        $t = Td::e($text ?? '');
        return '<span class="' . $block . '__affix ' . $block . '__affix--' . $side . '" aria-hidden="true">'
            . ($side === 'prefix' ? $svg . $t : $t . $svg) . '</span>';
    }

    /**
     * @internal v0.55.0 (QĐ 1, 8): the td_field affix options, or null (none, or a type without affix → dropped + one
     * warning naming the options). `unit` = unit_label ?? suffix ?? prefix (the text read through `{id}-unit`).
     * @return array{prefix:array{0:?string,1:?string},suffix:array{0:?string,1:?string},unit:?string,attrs:array<string,?string>}|null
     */
    /**
     * @internal v0.58.0 (CHANGELOG v0.58.0 F1): `label_mode => 'floating'` with a non-empty label
     * (anything else: null = the top label, byte-identical). Root classes ` td-field--floating` [+ ` td-field--always-float`
     * for the date family / an affix] [+ ` td-field--ph-label` without a real placeholder] and the control placeholder (the
     * real one, else the label text — hidden by td.css, it equals the accessible name). Same rule as <td-input-field>.
     * @return array{class: string, placeholder: string}|null
     */
    function td__field_float(array $o, string $type, ?array $aff, ?string $label, ?string $placeholder): ?array
    {
        if (($o['label_mode'] ?? null) !== 'floating' || $label === null || $label === '') {
            return null;
        }
        $always = in_array($type, ['date', 'month', 'datetime-local', 'time'], true) || $aff !== null;
        return [
            'class' => ' td-field--floating' . ($always ? ' td-field--always-float' : '') . ($placeholder === null ? ' td-field--ph-label' : ''),
            'placeholder' => $placeholder ?? $label,
        ];
    }

    function td__field_affix(array $o, string $type): ?array
    {
        $prefix = td__str($o['prefix'] ?? null);
        $suffix = td__str($o['suffix'] ?? null);
        $pi = td__icon_opt($o, 'prefix_icon');
        $si = td__icon_opt($o, 'suffix_icon');
        if ($prefix === null && $suffix === null && $pi === null && $si === null) {
            return null;
        }
        if (!in_array($type, ['text', 'search', 'email', 'url', 'tel', 'password', 'number'], true)) {
            trigger_error("td_field: prefix / suffix / prefix_icon / suffix_icon / unit_label are not supported for type=$type — ignored", E_USER_WARNING);
            return null;
        }
        $unitLabel = td__str($o['unit_label'] ?? null);
        return [
            'prefix' => [$prefix, $pi],
            'suffix' => [$suffix, $si],
            'unit' => $unitLabel ?? $suffix ?? $prefix,
            'attrs' => ['prefix' => $prefix, 'suffix' => $suffix, 'prefix-icon' => $pi, 'suffix-icon' => $si, 'unit-label' => $unitLabel],
        ];
    }

    /** @internal v0.55.0: the control inside `div.td-field__box` with the affix spans + the hidden unit (no affix: as is). */
    function td__affix_box(?array $aff, string $control, string $unitBase, string $reveal = ''): string
    {
        if ($aff === null) {
            return $control;
        }
        return '<div class="td-field__box">' . td__affix_span('prefix', $aff['prefix'][0], $aff['prefix'][1], 'td-field') . $control
            . td__affix_span('suffix', $aff['suffix'][0], $aff['suffix'][1], 'td-field') . $reveal // v0.115.0: after the suffix
            . ($aff['unit'] !== null ? '<span id="' . Td::e("$unitBase-unit") . '" hidden>' . Td::e($aff['unit']) . '</span>' : '') . '</div>';
    }

    /**
     * @internal v0.115.0: the show / hide password button of `td_field(…, ['revealable' => true])` in element mode, hidden
     * state — the markup <td-input-field revealable> renders (TdInputField.messages.reveal = 'Hiện mật khẩu'; the component
     * re-applies the name from its messages on adoption), the eye icon inline. Hidden by td.css until the element is defined.
     */
    function td__reveal_button(string $controlId, bool $disabled): string
    {
        return '<button type="button" class="td-field__reveal" aria-controls="' . Td::e($controlId) . '" aria-pressed="false"'
            . ' aria-label="Hiện mật khẩu"' . ($disabled ? ' disabled' : '') . '>'
            . '<span class="td-field__reveal-icon" data-td-icon="eye" data-td-icon-class="td-field__reveal-svg">'
            . Td::icon('eye', 'm', '', 'td-field__reveal-svg') . '</span></button>';
    }

    /**
     * v0.27.0 copy button (contract copy@1) — ALWAYS the element: `<td-copy data-td-ssr="copy@1" …>` + the
     * server-authored source `<code class="td-copy__source">{value}</code>` (shown while the element is undefined: no-JS
     * users select it by hand; hidden once defined) + the icon button `button.td-copy` (hidden while undefined, no dead
     * control) + the status live region, exactly as <td-copy> renders them — hydrated IN PLACE by
     * `@dazzxq/td-components/copy`. $value is TEXT (escaped). Options: label (button name + tooltip; default "Copy"),
     * size sm|md (default md), sensitive (bool: copy events carry no value), duration (ms of the "copied" feedback),
     * id, class, attrs (host: allowlisted; owned names and data-td-* reserved).
     */
    function td_copy(string $value, array $o = []): string
    {
        $size = in_array($o['size'] ?? null, ['sm', 'md'], true) ? $o['size'] : 'md';
        $label = isset($o['label']) && is_scalar($o['label']) && (string) $o['label'] !== '' ? (string) $o['label'] : null;
        $name = $label ?? 'Copy';
        $taken = [];
        $html = '<td-copy' . Td::ownAttrs([
            'data-td-ssr' => Td::SSR_COPY,
            'id' => td__str($o['id'] ?? null),
            'class' => ltrim(Td::classTokens($o['class'] ?? null)) ?: null,
            'label' => $label,
            'size' => $size,
            'sensitive' => !empty($o['sensitive']),
            'duration' => Td::intOpt($o['duration'] ?? null, 0),
        ], $taken);
        $extra = is_array($o['attrs'] ?? null) ? $o['attrs'] : [];
        $taken = td__reserve(['id', 'class', 'label', 'size', 'sensitive', 'duration', 'value', 'for'], $extra, $taken);
        return $html . Td::attrs($extra, $taken) . '>'
            . '<code class="td-copy__source">' . Td::e($value) . '</code>'
            . '<button type="button" class="td-copy td-copy--' . $size . '" aria-label="' . Td::e($name) . '" data-tooltip="' . Td::e($name) . '">'
            . '<span class="td-copy__icon" data-td-icon="copy" aria-hidden="true">' . Td::icon('copy') . '</span></button>'
            . '<span class="td-copy__status" role="status"></span></td-copy>';
    }

    /**
     * v0.32.0 media field (contract media-field@2 since v0.79.0, CHANGELOG v0.32.0) — ALWAYS the element:
     * `<td-media-field data-td-ssr="media-field@2" …>` + the exact tree <td-media-field> renders (label, frame with the
     * SVG ratio sizer + the open button showing the empty prompt / preview image / file name + the corner tools (crop
     * icon, X) inside the frame, the ratio text below it, the alt
     * input in `usage` mode, helper + error notes) + the NO-JS form parts: a hidden `input.td-media-field__value`
     * (`name` = assetId, or `name[id]` with `usage`), the alt input's `name[alt]` and a hidden `input.td-media-field__crop`
     * (`name[crop]` = the JSON v1 crop or `null`) — exactly the FormData of the component (decision 24). The open / Đổi /
     * Gỡ buttons are hidden by td.css until the module `@dazzxq/td-components/media-field` defines the element (no dead
     * control); it adopts the markup IN PLACE. $assetId is the opaque id (identity + form value); the preview URL is
     * display only. `required` cannot be checked by the browser without JS (hidden input): validate on the server.
     * Options: label, helper_text, error_text, required, disabled, aspect_ratio (`W/H`, `W:H` or one number; invalid →
     * dropped + one E_USER_WARNING), preview_fit (cover|contain; only with preview_shape ratio), preview_shape (v0.77.0:
     * `ratio` → prints `preview-shape="ratio"` = the pre-0.77 frame by aspect_ratio / image ratio; trimmed + case-insensitive;
     * anything else prints nothing = the default square 1:1 preview with the image contained), preview_src (Td::safeUrl, then only https: / allowed
     * http: / relative — mailto: / tel: / data: refused → no image), preview_alt (file name / description shown), kind
     * (image|video|file of $assetId), accept_kind (string list or array; default image), usage (bool), alt (max 500),
     * crop (array x / y / width / height in 0..1, or the JSON v1 string → printed / submitted as JSON v1; invalid → null +
     * one E_USER_WARNING), prompt, id (host id; inner ids derive from it), class, attrs (host: allowlisted; owned names
     * and data-td-* reserved). `usage` + a name ending in `[]` → nothing is named (not submitted) + one E_USER_WARNING.
     * v0.35 (CHANGELOG v0.35.0; `usage` only — without it: dropped + ONE E_USER_WARNING): croppable
     * (bool: prints the "Cắt ảnh" button, hidden by td.css until the element is defined like Đổi / Gỡ, and `hidden`
     * unless the field holds an image with a preview_src; then preview_src MUST be the whole, un-cropped image — any
     * size), crop_ratio (`W/H`, `W:H`, one number or `free`; invalid → dropped + one E_USER_WARNING), crop_mode / crop_shape
     * (v0.75.0, `usage` only: `pan` / `circle` — JS-trimmed, any case — print `crop-mode="pan"` / `crop-shape="circle"`;
     * v0.113.0 `focal` prints `crop-mode="focal"`, implies focal_point and submits `name[crop]` = null;
     * anything else prints nothing, silently), focal_point (bool:
     * prints the hidden `input.td-media-field__focal` `name[focal]` after `name[crop]`), focal (array x / y in 0..1 or
     * the JSON v1 string `{"v":1,"x","y"}` → printed / submitted as JSON v1; invalid → null + one E_USER_WARNING). The
     * crop printing is unchanged (byte-identical to v0.34 without these options). v0.79.0: hide_label / hide_hints (bool)
     * print the host attributes `hide-label` / `hide-hints` (CSS only: label visually hidden / prompt + ratio hidden).
     * v0.79.2: hide_alt (bool) prints `hide-alt` (CSS only: the usage alt editor hidden; its input still submits name[alt]).
     * v0.161.0: required_ratio (`W/H`, `W:H` or one number, ratio in [0.01, 100]; invalid → dropped + one E_USER_WARNING)
     * prints `required-ratio` — the ratio the server requires, passed to the picker as the `selection.aspectRatio` hint
     * (independent of aspect_ratio, the frame).
     * Never prints adapter endpoints, permissions or serialized assets.
     */
    function td_media_field(string $name, mixed $assetId = null, array $o = []): string
    {
        $L = Td::MEDIA_FIELD_LABELS;
        // impl review #5 (the v0.30 rule): ONLY string / int; anything else is rejected (never coerced) with a warning that
        // names the PHP type only — never the value
        if ($assetId === null || is_string($assetId) || is_int($assetId)) {
            $id = $assetId === null ? '' : (string) $assetId;
        } else {
            trigger_error('td_media_field: $assetId (' . get_debug_type($assetId) . ') must be a string or an int — ignored', E_USER_WARNING);
            $id = '';
        }
        $hostId = td__str($o['id'] ?? null) ?? td__host_uid($name);
        $label = isset($o['label']) && is_scalar($o['label']) && !is_bool($o['label']) ? (string) $o['label'] : '';
        $help = td__str($o['helper_text'] ?? null);
        $error = td__str($o['error_text'] ?? null);
        $prompt = td__str($o['prompt'] ?? null);
        $required = !empty($o['required']);
        $disabled = !empty($o['disabled']);
        $usage = !empty($o['usage']);
        $hideLabel = !empty($o['hide_label']);
        $hideHints = !empty($o['hide_hints']);
        $hideAlt = !empty($o['hide_alt']);
        $kinds = td__media_kinds($o['accept_kind'] ?? null);
        $ratioRaw = isset($o['aspect_ratio']) && is_scalar($o['aspect_ratio']) && !is_bool($o['aspect_ratio']) ? (string) $o['aspect_ratio'] : null;
        $ratio = $ratioRaw !== null && $ratioRaw !== '' ? td__media_ratio($ratioRaw) : null;
        if ($ratio === null && $ratioRaw !== null && $ratioRaw !== '') {
            trigger_error('td_media_field: aspect_ratio is not W/H, W:H or a positive number (≤ 10000, ≤ 4 decimals) — ignored', E_USER_WARNING);
        }
        // v0.161.0 (ADR 0060): required_ratio → `required-ratio` (the picker's selection.aspectRatio hint; never the frame)
        $rrRaw = isset($o['required_ratio']) && is_scalar($o['required_ratio']) && !is_bool($o['required_ratio']) ? (string) $o['required_ratio'] : null;
        $requiredRatio = null;
        if ($rrRaw !== null && $rrRaw !== '') {
            $rr = td__media_ratio($rrRaw);
            $rq = $rr !== null ? (float) $rr['w'] / (float) $rr['h'] : 0.0;
            if ($rr !== null && $rq >= 0.01 && $rq <= 100) {
                $requiredRatio = $rrRaw;
            } else {
                trigger_error('td_media_field: required_ratio must be W/H, W:H or a number with a ratio in [0.01, 100] — ignored', E_USER_WARNING);
            }
        }
        $fit = in_array($o['preview_fit'] ?? null, ['cover', 'contain'], true) ? $o['preview_fit'] : null;
        $previewShape = td__media_crop_word($o['preview_shape'] ?? null, 'ratio');
        $kindOpt = in_array($o['kind'] ?? null, ['image', 'video', 'file'], true) ? $o['kind'] : null;
        $src = td__media_url($o['preview_src'] ?? null);
        $pAlt = isset($o['preview_alt']) && is_scalar($o['preview_alt']) && !is_bool($o['preview_alt']) ? (string) $o['preview_alt'] : '';
        $alt = isset($o['alt']) && is_scalar($o['alt']) && !is_bool($o['alt']) ? td__utf8_prefix((string) $o['alt'], 500) : '';
        $crop = td__media_crop($o['crop'] ?? null);
        // v0.35: croppable / crop_ratio / focal_point / focal — usage mode only (fail closed: the reference shape has no crop)
        $croppable = false;
        $focalOn = false;
        $cropRatio = null;
        $focal = null;
        $given = static fn (string $key): bool => ($o[$key] ?? null) !== null && $o[$key] !== '' && $o[$key] !== 'null';
        $cropMode = td__media_crop_mode($o['crop_mode'] ?? null);
        $cropShape = td__media_crop_word($o['crop_shape'] ?? null, 'circle');
        $v35 = !empty($o['croppable']) || !empty($o['focal_point']) || $given('crop_ratio') || $given('focal')
            || $cropMode !== null || $cropShape !== null;
        if ($v35 && !$usage) {
            trigger_error('td_media_field: croppable / crop_ratio / crop_mode / crop_shape / focal_point / focal need usage — ignored', E_USER_WARNING);
            $cropMode = $cropShape = null;
        } elseif ($v35) {
            $croppable = !empty($o['croppable']);
            // v0.113.0 (QĐ4): crop_mode 'focal' implies focal_point
            $focalOn = !empty($o['focal_point']) || $cropMode === 'focal';
            $crRaw = isset($o['crop_ratio']) && is_scalar($o['crop_ratio']) && !is_bool($o['crop_ratio']) ? (string) $o['crop_ratio'] : null;
            if ($crRaw !== null && $crRaw !== '' && td__media_crop_ratio($crRaw)) {
                $cropRatio = $crRaw;
            } elseif ($given('crop_ratio')) {
                trigger_error('td_media_field: crop_ratio must be free or W/H, W:H, a number with a ratio in [0.01, 100] — ignored', E_USER_WARNING);
            }
            $focal = td__media_focal($o['focal'] ?? null);
        }
        $filled = $id !== '';
        $k = $filled ? ($kindOpt ?? 'image') : $kinds[0];
        $hid = Td::e($hostId);
        $dis = $disabled ? ' disabled' : '';

        // FormData of the component (decision 24): reference `name`, usage `name[id]` / `name[alt]` / `name[crop]`
        $named = $name !== '';
        if ($named && $usage && str_ends_with($name, '[]')) {
            trigger_error('td_media_field: usage + a name ending in [] would mis-group name[id] / name[alt] / name[crop] — not submitted', E_USER_WARNING);
            $named = false;
        }
        $hidden = static fn (string $class, string $n, string $v): string => '<input type="hidden" class="' . $class . '" name="'
            . Td::e($n) . '" value="' . Td::e($v) . '"' . $dis . '>';
        $valueInput = $named ? $hidden('td-media-field__value', $usage ? $name . '[id]' : $name, $id) : '';
        // v0.113.0 (QĐ4b): crop_mode 'focal' → name[crop] is always null (the `crop` attribute is kept, unused)
        $cropInput = $named && $usage ? $hidden('td-media-field__crop', $name . '[crop]', $cropMode === 'focal' ? 'null' : ($crop ?? 'null')) : '';
        $cropLabel = $L[$cropMode === 'focal' ? 'focalEdit' : 'crop'];
        $cropIcon = $cropMode === 'focal' ? 'crosshair' : 'crop'; // v0.144.0 (dcms2 KG-2)
        $focalInput = $named && $focalOn ? $hidden('td-media-field__focal', $name . '[focal]', $focal ?? 'null') : '';

        if (!$filled) {
            $inner = '<span class="td-media-field__empty"><span class="td-media-field__badge-icon"><span class="td-media-field__icon" data-td-icon="' . $k . '" aria-hidden="true">'
                . Td::icon($k) . '</span></span><span class="td-media-field__prompt">' . Td::e($prompt ?? $L['prompt'][$k]) . '</span></span>';
        } elseif ($src !== null && $k !== 'file') {
            $inner = '<img class="td-media-field__img" src="' . Td::e($src) . '" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer">'
                . ($k === 'video' ? '<span class="td-media-field__badge">' . Td::e($L['video']) . '</span>' : '');
        } else {
            $inner = '<span class="td-media-field__file"><span class="td-media-field__icon" data-td-icon="' . $k . '" aria-hidden="true">'
                . Td::icon($k) . '</span><span class="td-media-field__name">' . Td::e($pAlt !== '' ? $pAlt : $L['noPreview']) . '</span></span>';
        }
        $shown = $pAlt !== '' ? $pAlt : ($src !== null ? $id : '');
        $state = !$filled ? $L['empty'] : ($shown !== '' ? str_replace('{name}', $shown, $L['selected']) : $L['noPreview']);
        $described = implode(' ', array_filter([$help !== null && $error === null ? $hostId . '-help' : '', $error !== null ? $hostId . '-error' : '']));

        $taken = [];
        $html = '<td-media-field' . Td::ownAttrs([
            'data-td-ssr' => Td::SSR_MEDIA_FIELD,
            'id' => $hostId,
            'class' => 'td-media-field' . Td::classTokens($o['class'] ?? null),
            'name' => $name !== '' ? $name : null,
            'label' => $label !== '' ? $label : null,
            'aspect-ratio' => $ratio !== null ? $ratioRaw : null,
            'preview-fit' => $fit,
            'preview-shape' => $previewShape,
            'accept-kind' => array_key_exists('accept_kind', $o) && $o['accept_kind'] !== null ? implode(' ', $kinds) : null,
            'usage' => $usage,
            'required' => $required,
            'disabled' => $disabled,
            'value' => $filled ? $id : null,
            'preview-src' => $src,
            'preview-alt' => $pAlt !== '' ? $pAlt : null,
            'kind' => $kindOpt,
            'alt' => $alt !== '' ? $alt : null,
            'crop' => $crop,
            'croppable' => $croppable,
            'crop-ratio' => $cropRatio,
            'crop-mode' => $cropMode,
            'crop-shape' => $cropShape,
            'focal-point' => $focalOn && ($cropMode !== 'focal' || !empty($o['focal_point'])), // v0.113.0: implied by crop_mode focal, printed only when given
            'focal' => $focal,
            'hide-label' => $hideLabel,
            'hide-hints' => $hideHints,
            'hide-alt' => $hideAlt,
            'required-ratio' => $requiredRatio,
            'prompt' => $prompt,
            'helper-text' => $help,
            'error-text' => $error,
        ], $taken);
        $extra = is_array($o['attrs'] ?? null) ? $o['attrs'] : [];
        $taken = td__reserve(['id', 'class', 'name', 'label', 'aspect-ratio', 'preview-fit', 'preview-shape', 'accept-kind', 'usage', 'required',
            'disabled', 'value', 'preview-src', 'preview-alt', 'kind', 'alt', 'crop', 'prompt', 'helper-text', 'error-text',
            'croppable', 'crop-ratio', 'crop-mode', 'crop-shape', 'focal-point', 'focal', 'hide-label', 'hide-hints', 'hide-alt',
            'required-ratio'], $extra, $taken);
        return $html . Td::attrs($extra, $taken) . '>'
            . '<span class="td-media-field__label" id="' . $hid . '-label">' . Td::e($label)
            . ($required ? '<span class="td-field__required" aria-hidden="true"> *</span>' : '') . '</span>'
            . '<div class="td-media-field__frame" data-state="' . ($filled ? 'filled' : 'empty') . '" data-kind="' . $k . '">'
            . ($ratio !== null ? '<svg class="td-media-field__sizer" viewBox="0 0 ' . $ratio['w'] . ' ' . $ratio['h'] . '" aria-hidden="true" focusable="false"></svg>' : '')
            . '<button type="button" class="td-media-field__open" aria-haspopup="dialog" aria-labelledby="' . $hid . '-label ' . $hid . '-state"'
            . ($described !== '' ? ' aria-describedby="' . Td::e($described) . '"' : '')
            . ($error !== null ? ' aria-invalid="true" aria-errormessage="' . $hid . '-error"' : '') . $dis . '>'
            . $inner . '<span class="td-sr-only" id="' . $hid . '-state">' . Td::e($state) . '</span></button>'
            . '<div class="td-media-field__tools"' . ($filled ? '' : ' hidden') . '>'
            . ($croppable
                ? '<button type="button" class="td-media-field__tool td-media-field__crop-btn" aria-haspopup="dialog" aria-labelledby="'
                    . $hid . '-crop-t ' . $hid . '-label" title="' . Td::e($cropLabel) . '"' . ($filled && $k === 'image' && $src !== null ? '' : ' hidden') . $dis . '>'
                    . '<span class="td-media-field__icon" data-td-icon="' . $cropIcon . '" aria-hidden="true">' . Td::icon($cropIcon) . '</span>'
                    . '<span class="td-sr-only" id="' . $hid . '-crop-t">' . Td::e($cropLabel) . '</span></button>'
                : '')
            . '<button type="button" class="td-media-field__tool td-media-field__remove" aria-labelledby="' . $hid . '-remove-t ' . $hid . '-label" title="'
            . Td::e($L['remove']) . '"' . $dis . '><span class="td-media-field__icon" data-td-icon="close" aria-hidden="true">' . Td::icon('close') . '</span>'
            . '<span class="td-sr-only" id="' . $hid . '-remove-t">' . Td::e($L['remove']) . '</span></button></div></div>'
            . ($ratio !== null ? '<span class="td-media-field__ratio">' . Td::e($ratio['text']) . '</span>' : '')
            . ($croppable ? '<span class="td-media-field__status" role="status"></span>' : '')
            . $valueInput
            . ($usage
                ? '<div class="td-field td-media-field__usage"><label class="td-field__label" for="' . $hid . '-alt">' . Td::e($L['alt']) . '</label>'
                    . '<input type="text" class="td-field__control td-media-field__alt" id="' . $hid . '-alt" maxlength="500"'
                    . ($named ? ' name="' . Td::e($name . '[alt]') . '"' : '') . ($alt !== '' ? ' value="' . Td::e($alt) . '"' : '') . $dis . '></div>'
                : '')
            . $cropInput
            . $focalInput
            . ($help !== null ? '<span class="td-media-field__help" id="' . $hid . '-help"' . ($error !== null ? ' hidden' : '') . '>' . Td::e($help) . '</span>' : '')
            . ($error !== null ? '<span class="td-field-error" id="' . $hid . '-error" data-for="' . $hid . '">' . Td::e($error) . '</span>' : '')
            . '</td-media-field>';
    }

    /**
     * @internal `aspect-ratio` → ['w', 'h', 'text'] (numbers as JS prints them: 4.50 → 4.5) or null; same rules as
     * parseAspectRatio() of src/utils/media-field-model.js (ASPECT_CASES parity): W/H, W:H or one number, each > 0 and
     * ≤ 10000, at most 5 integer + 4 decimal digits, no sign / exponent.
     * @return array{w: string, h: string, text: string}|null
     */
    function td__media_ratio(string $v): ?array
    {
        $ws = Td::JS_WS;
        $s = preg_replace('/^[' . $ws . ']+|[' . $ws . ']+$/uD', '', $v);
        if (!is_string($s)) {
            return null;
        }
        $num = '(\d{1,5}(?:\.\d{1,4})?)';
        if (preg_match('/^' . $num . '[' . $ws . ']*[\/:][' . $ws . ']*' . $num . '$/uD', $s, $m)) {
            [$w, $h] = [$m[1], $m[2]];
        } elseif (preg_match('/^' . $num . '$/uD', $s, $m)) {
            [$w, $h] = [$m[1], '1'];
        } else {
            return null;
        }
        $wf = (float) $w;
        $hf = (float) $h;
        if (!($wf > 0 && $hf > 0 && $wf <= 10000 && $hf <= 10000)) {
            return null;
        }
        $norm = static function (string $n): string {
            $parts = explode('.', $n, 2);
            $i = ltrim($parts[0], '0');
            $f = rtrim($parts[1] ?? '', '0');
            return ($i === '' ? '0' : $i) . ($f === '' ? '' : '.' . $f);
        };
        $w = $norm($w);
        $h = $norm($h);
        return ['w' => $w, 'h' => $h, 'text' => $w . ':' . $h];
    }

    /**
     * @internal `accept_kind` (string list split on whitespace / commas, or an array) → valid unique kinds in order;
     * none → ['image'] (parseKinds() parity).
     * @return list<string>
     */
    function td__media_kinds(mixed $v): array
    {
        $ws = Td::JS_WS;
        $list = is_array($v) ? $v : (is_string($v) ? (preg_split('/[' . $ws . ',]+/u', $v) ?: []) : []);
        $out = [];
        foreach ($list as $k) {
            $l = is_string($k) ? strtolower((string) preg_replace('/^[' . $ws . ']+|[' . $ws . ']+$/uD', '', $k)) : '';
            if (in_array($l, ['image', 'video', 'file'], true) && !in_array($l, $out, true)) {
                $out[] = $l;
            }
        }
        return $out ?: ['image'];
    }

    /**
     * @internal Preview URL (display only): Td::safeUrl() (tab / CR / LF stripped, http: only when allowed), then only
     * https: / http: or a scheme-less URL — mailto: / tel: refused; ≤ 8192 characters. null when refused.
     */
    function td__media_url(mixed $v): ?string
    {
        // v0.43.0 review round 1 SEC-1: bounded before any scan, and valid UTF-8 only (else a JSON encode of it throws)
        if (!is_string($v) || strlen($v) > 8192 || preg_match('//u', $v) !== 1) {
            return null;
        }
        $u = Td::safeUrl($v);
        if ($u === '' || strlen($u) > 8192) {
            return null;
        }
        if (preg_match('/^([A-Za-z][A-Za-z0-9+.\-]*):/', $u, $m) && !in_array(strtolower($m[1]), ['https', 'http'], true)) {
            return null;
        }
        return $u;
    }

    /**
     * @internal The `crop` option → the JSON v1 string printed + submitted as is (parseCrop() parity, CROP_CASES), or
     * null. An array x / y / width / height (numbers) is encoded first; null / '' / 'null' → null silently; anything
     * invalid → null + ONE E_USER_WARNING.
     */
    function td__media_crop(mixed $v, bool $warn = true): ?string
    {
        if ($v === null || $v === '' || $v === 'null') {
            return null;
        }
        $json = null;
        if (is_string($v)) {
            $json = $v;
        } elseif (is_array($v)) {
            $keys = array_keys($v);
            sort($keys);
            $nums = true;
            foreach (['x', 'y', 'width', 'height'] as $key) {
                $n = $v[$key] ?? null;
                $nums = $nums && (is_int($n) || is_float($n)) && is_finite((float) $n);
            }
            if ($keys === ['height', 'width', 'x', 'y'] && $nums) {
                $json = '{"v":1';
                foreach (['x', 'y', 'width', 'height'] as $key) {
                    $json .= ',"' . $key . '":' . json_encode($v[$key], JSON_THROW_ON_ERROR);
                }
                $json .= '}';
            }
        }
        $ok = $json !== null ? td__media_crop_parse($json) : null;
        if ($ok === null && $warn) {
            trigger_error('td_media_field: crop must be x / y / width / height in 0..1 (x + width ≤ 1, y + height ≤ 1) — submitted as null', E_USER_WARNING);
        }
        return $ok;
    }

    /**
     * @internal v0.75.0 parseCropMode() / parseCropShape() of src/utils/media-field-model.js (CROP_MODE_CASES /
     * CROP_SHAPE_CASES parity): the canonical word (`pan` / `circle`) when $v is a string that equals it after a JS trim
     * and a lower-case, else null (absent, `box` / `rect`, unknown, not a string ⇒ nothing is printed — the default).
     * Only the constant is ever printed, never the caller's string. v0.113.0: crop_mode allows `pan` | `focal`
     * (td__media_crop_mode()).
     */
    function td__media_crop_word(mixed $v, string $word): ?string
    {
        if (!is_string($v)) {
            return null;
        }
        $ws = Td::JS_WS;
        $t = preg_replace('/^[' . $ws . ']+|[' . $ws . ']+$/uD', '', $v);
        return is_string($t) && strtolower($t) === $word ? $word : null;
    }

    /** @internal v0.113.0 parseCropMode() parity: `pan` | `focal` (the constant), else null (`box` / unknown → nothing printed). */
    function td__media_crop_mode(mixed $v): ?string
    {
        return td__media_crop_word($v, 'pan') ?? td__media_crop_word($v, 'focal');
    }

    /** @internal v0.35 parseCropRatio() of src/utils/media-field-model.js: `free` (any case, JS-trimmed) or a valid ratio. */
    function td__media_crop_ratio(string $v): bool
    {
        $ws = Td::JS_WS;
        $t = preg_replace('/^[' . $ws . ']+|[' . $ws . ']+$/uD', '', $v);
        if (is_string($t) && strtolower($t) === 'free') {
            return true;
        }
        $r = td__media_ratio($v);
        if ($r === null) {
            return false;
        }
        // v0.35 review R1 #5: public crop ratio range [0.01, 100] (CROP_RATIO_CASES parity)
        $q = (float) $r['w'] / (float) $r['h'];
        return $q >= 0.01 && $q <= 100;
    }

    /**
     * @internal v0.35 The `focal` option → the JSON v1 string printed + submitted as is (parseFocal() parity,
     * FOCAL_CASES), or null. An array x / y (numbers) is encoded first; null / '' / 'null' → null silently; anything
     * invalid → null + ONE E_USER_WARNING.
     */
    function td__media_focal(mixed $v, bool $warn = true): ?string
    {
        if ($v === null || $v === '' || $v === 'null') {
            return null;
        }
        $json = null;
        if (is_string($v)) {
            $json = $v;
        } elseif (is_array($v)) {
            $keys = array_keys($v);
            sort($keys);
            $nums = true;
            foreach (['x', 'y'] as $key) {
                $n = $v[$key] ?? null;
                $nums = $nums && (is_int($n) || is_float($n)) && is_finite((float) $n);
            }
            if ($keys === ['x', 'y'] && $nums) {
                $json = '{"v":1,"x":' . json_encode($v['x'], JSON_THROW_ON_ERROR) . ',"y":' . json_encode($v['y'], JSON_THROW_ON_ERROR) . '}';
            }
        }
        $ok = $json !== null ? td__media_focal_parse($json) : null;
        if ($ok === null && $warn) {
            trigger_error('td_media_field: focal must be x / y in 0..1 (JSON v1 {"v":1,"x","y"}) — submitted as null', E_USER_WARNING);
        }
        return $ok;
    }

    /** @internal v0.35 parseFocal() of src/utils/media-field-model.js: exactly {"v":1,"x","y"}, finite, in 0..1, ≤ 128 characters. */
    function td__media_focal_parse(string $s): ?string
    {
        if ($s === '' || strlen($s) > 128) {
            return null;
        }
        try {
            $o = json_decode($s, false, 8, JSON_THROW_ON_ERROR);
        } catch (\JsonException) {
            return null;
        }
        if (!$o instanceof \stdClass) {
            return null;
        }
        $a = get_object_vars($o);
        $keys = array_map('strval', array_keys($a));
        sort($keys, SORT_STRING);
        if ($keys !== ['v', 'x', 'y']) {
            return null;
        }
        $isNum = static fn (mixed $n): bool => (is_int($n) || is_float($n)) && is_finite((float) $n);
        if (!$isNum($a['v']) || (float) $a['v'] !== 1.0) {
            return null;
        }
        foreach (['x', 'y'] as $key) {
            if (!$isNum($a[$key]) || (float) $a[$key] < 0 || (float) $a[$key] > 1) {
                return null;
            }
        }
        return $s;
    }

    /** @internal parseCrop() of src/utils/media-field-model.js: exactly {"v":1,"x","y","width","height"}, finite, in 0..1 (± 1e-6). */
    function td__media_crop_parse(string $s): ?string
    {
        if ($s === '' || strlen($s) > 512) {
            return null;
        }
        try {
            $o = json_decode($s, false, 8, JSON_THROW_ON_ERROR);
        } catch (\JsonException) {
            return null;
        }
        if (!$o instanceof \stdClass) {
            return null;
        }
        $a = get_object_vars($o);
        $keys = array_map('strval', array_keys($a));
        sort($keys, SORT_STRING);
        if ($keys !== ['height', 'v', 'width', 'x', 'y']) {
            return null;
        }
        $isNum = static fn (mixed $n): bool => (is_int($n) || is_float($n)) && is_finite((float) $n);
        if (!$isNum($a['v']) || (float) $a['v'] !== 1.0) {
            return null;
        }
        foreach (['x', 'y', 'width', 'height'] as $key) {
            if (!$isNum($a[$key])) {
                return null;
            }
        }
        [$x, $y, $w, $h] = [(float) $a['x'], (float) $a['y'], (float) $a['width'], (float) $a['height']];
        if ($x < 0 || $y < 0 || $w <= 0 || $h <= 0 || $x + $w > 1 + 1e-6 || $y + $h > 1 + 1e-6) {
            return null;
        }
        return $s;
    }

    /**
     * v0.43.0 media gallery (contract media-gallery@1, CHANGELOG v0.43.0; ADR 0021) —
     * ALWAYS the element `<td-media-gallery data-td-ssr="media-gallery@1" …>` + the exact tree <td-media-gallery>
     * renders (head with label + count, `ul.td-media-gallery__list` with one `li` per item — sizer, preview, handle,
     * Cắt / Gỡ buttons, the alt input in `usage` mode —, the Add button, the live regions, the sort help, helper + error
     * notes) + the NO-JS form parts, i.e. exactly the FormData of the component (decision 14): reference → a hidden
     * `input.td-media-gallery__value` `name[]` per item; usage → hidden `name[i][id]`, the alt input `name[i][alt]`,
     * hidden `name[i][crop]` (+ `name[i][focal]` with focal_point); empty → ONE hidden `name=` after the list. The
     * handle / Cắt / Gỡ / Add buttons are hidden by td.css until `@dazzxq/td-components/media-gallery` defines the
     * element (no dead control); it adopts the markup IN PLACE. Without JS the order is the printed one and the alt is
     * editable (a real named input).
     * $items: a LIST of ['id' => string|int, 'src', 'name' (display name), 'kind' (image|video|file), 'alt' (≤ 500),
     * 'crop' (array x / y / width / height in 0..1 or the JSON v1 string), 'focal' (array x / y or JSON v1)]. An int id
     * is turned into its decimal string FIRST (0 → "0"); then td__media_gallery_items() = validateItems() of
     * src/utils/media-field-model.js (GALLERY_CASES parity). src through td__media_url (refused → no image, item kept);
     * an invalid crop / focal → null; unknown keys ignored.
     * Options: label, helper_text, error_text, required, disabled, min, max (integer 1..100, default and ceiling 100),
     * usage, croppable / crop_ratio / crop_mode / crop_shape (v0.75.0: `pan` / `circle`, v0.113.0 crop_mode `focal` — implies
     * focal_point, every `name[i][crop]` null —, else nothing printed) / focal_point (usage only — else dropped + ONE E_USER_WARNING), cover, aspect_ratio
     * (`W/H`, `W:H` or one number; the tile ratio, default 1:1), preview_fit (cover|contain), empty_layout (`tile`
     * only — an empty list shows one square tile; anything else is dropped), accept_kind, prompt, id,
     * class, attrs (host: allowlisted; owned names and data-td-* reserved).
     * Fail closed (decision 15) — items not a list / > 100 / an item without a valid unique id / an id of another type /
     * the `items` JSON over 256 KiB, or a `name` ending in `[]`: the broken tree, NO input at all + ONE E_USER_WARNING
     * naming the reason and the count only (never a value); the `items` attribute is `[null]` so the element fails closed
     * too. Overflow (decision 8) — more items than `max`: every item printed, NO control carries a `name` (nothing is
     * submitted: the server keeps its data) + ONE E_USER_WARNING with the counts.
     * Never prints adapter endpoints, permissions or serialized assets. The server must still validate (ADR 0021).
     */
    function td_media_gallery(string $name, array $items = [], array $o = []): string
    {
        $L = Td::MEDIA_GALLERY_LABELS;
        $f = static function (string $t, array $p): string {
            $map = [];
            foreach ($p as $k => $v) {
                $map['{' . $k . '}'] = (string) $v;
            }
            return strtr($t, $map); // one pass, like the JS template fill: a value is never re-expanded
        };
        $hostId = td__str($o['id'] ?? null) ?? td__host_uid($name);
        $hid = Td::e($hostId);
        $label = isset($o['label']) && is_scalar($o['label']) && !is_bool($o['label']) ? (string) $o['label'] : '';
        $help = td__str($o['helper_text'] ?? null);
        $error = td__str($o['error_text'] ?? null);
        $prompt = td__str($o['prompt'] ?? null);
        $required = !empty($o['required']);
        $disabled = !empty($o['disabled']);
        $usage = !empty($o['usage']);
        $cover = !empty($o['cover']);
        $kinds = td__media_kinds($o['accept_kind'] ?? null);
        $maxOpt = Td::intOpt($o['max'] ?? null, 1);
        $max = $maxOpt !== null ? min((int) $maxOpt, Td::MEDIA_GALLERY_MAX_ITEMS) : null;
        $limit = $max ?? Td::MEDIA_GALLERY_MAX_ITEMS;
        $minOpt = Td::intOpt($o['min'] ?? null, 0);
        $min = $minOpt !== null ? min((int) $minOpt, $limit) : null;
        $ratioRaw = isset($o['aspect_ratio']) && is_scalar($o['aspect_ratio']) && !is_bool($o['aspect_ratio']) ? (string) $o['aspect_ratio'] : null;
        $ratio = $ratioRaw !== null && $ratioRaw !== '' ? td__media_ratio($ratioRaw) : null;
        if ($ratio === null && $ratioRaw !== null && $ratioRaw !== '') {
            trigger_error('td_media_gallery: aspect_ratio is not W/H, W:H or a positive number (≤ 10000, ≤ 4 decimals) — ignored', E_USER_WARNING);
        }
        $fit = in_array($o['preview_fit'] ?? null, ['cover', 'contain'], true) ? $o['preview_fit'] : null;
        $emptyLayout = ($o['empty_layout'] ?? null) === 'tile' ? 'tile' : null; // K-DSU-12: CSS-only host attribute
        // croppable / crop_ratio / focal_point: usage mode only (fail closed: the reference shape has no crop entry)
        $croppable = false;
        $focalOn = false;
        $cropRatio = null;
        $crRaw = isset($o['crop_ratio']) && is_scalar($o['crop_ratio']) && !is_bool($o['crop_ratio']) ? (string) $o['crop_ratio'] : null;
        $cropMode = td__media_crop_mode($o['crop_mode'] ?? null);
        $cropShape = td__media_crop_word($o['crop_shape'] ?? null, 'circle');
        $v35 = !empty($o['croppable']) || !empty($o['focal_point']) || ($crRaw !== null && $crRaw !== '')
            || $cropMode !== null || $cropShape !== null;
        if ($v35 && !$usage) {
            trigger_error('td_media_gallery: croppable / crop_ratio / crop_mode / crop_shape / focal_point need usage — ignored', E_USER_WARNING);
            $cropMode = $cropShape = null;
        } elseif ($v35) {
            $croppable = !empty($o['croppable']);
            // v0.113.0 (QĐ4): crop_mode 'focal' implies focal_point
            $focalOn = !empty($o['focal_point']) || $cropMode === 'focal';
            if ($crRaw !== null && $crRaw !== '' && td__media_crop_ratio($crRaw)) {
                $cropRatio = $crRaw;
            } elseif ($crRaw !== null && $crRaw !== '') {
                trigger_error('td_media_gallery: crop_ratio must be free or W/H, W:H, a number with a ratio in [0.01, 100] — ignored', E_USER_WARNING);
            }
        }

        // v0.51.0: the caption (usage only; true | 'line' | 'multiline',
        // anything else → line + a warning) and the soft length limits (strict integers; invalid → off + ONE warning each,
        // never the value)
        $captionMode = null;
        if (array_key_exists('caption', $o) && $o['caption'] !== null && $o['caption'] !== false) {
            if (!$usage) {
                trigger_error('td_media_gallery: caption needs usage — ignored', E_USER_WARNING);
            } elseif ($o['caption'] === true || $o['caption'] === 'line' || $o['caption'] === 'multiline') {
                $captionMode = $o['caption'] === 'multiline' ? 'multiline' : 'line';
            } else {
                trigger_error("td_media_gallery: caption must be true, 'line' or 'multiline' — line is used", E_USER_WARNING);
                $captionMode = 'line';
            }
        }
        $limitOpt = static function (string $key, int $ceiling, bool $ready, string $needs) use ($o): ?int {
            if (!array_key_exists($key, $o) || $o[$key] === null) {
                return null;
            }
            [$n, $bad] = td__media_limit_opt($o[$key], $ceiling);
            if ($bad) {
                trigger_error('td_media_gallery: ' . $key . ' must be an integer 1..' . $ceiling . ' — ignored', E_USER_WARNING);
                return null;
            }
            if (!$ready) {
                trigger_error('td_media_gallery: ' . $key . ' needs ' . $needs . ' — ignored', E_USER_WARNING);
                return null;
            }
            return $n;
        };
        $altMax = $limitOpt('alt_maxlength', Td::MEDIA_GALLERY_ALT_MAX, $usage, 'usage');
        $capMax = $limitOpt('caption_maxlength', Td::MEDIA_GALLERY_CAPTION_MAX, $captionMode !== null, 'caption');

        // decision 15b / 19: one validation path (ints → strings first), then the items attribute (≤ 256 KiB)
        $v = td__media_gallery_items($items, $limit, $captionMode !== null);
        $broken = $v['items'] === null;
        $reason = (string) $v['reason'];
        $list = $broken ? [] : $v['items'];
        $json = null;
        if (!$broken && $list) {
            $rows = [];
            foreach ($list as $it) {
                $row = ['id' => $it['id']];
                foreach (['src' => '', 'name' => '', 'kind' => 'image', 'alt' => '', 'crop' => null, 'focal' => null] as $k => $none) {
                    if ($it[$k] !== $none) {
                        $row[$k] = $it[$k];
                    }
                }
                if ($captionMode !== null && $it['caption'] !== '') {
                    $row['caption'] = $it['caption']; // v0.51.0: the RAW caption (a line gallery keeps its newlines)
                }
                $rows[] = $row;
            }
            // every string is bounded + valid UTF-8 by now (id ≤ 2048 B, src ≤ 8192 B, name 512 / alt 500 code points, crop 512,
            // focal 128 → ≤ ~1.5 MB for 100 items); an encoding failure still fails closed, never a 500
            try {
                $json = json_encode($rows, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);
            } catch (\JsonException) {
                $json = '';
                $broken = true;
                $reason = 'json';
            }
            if (!$broken && td__utf16_length($json) > 262144) {
                $broken = true;
                $reason = 'size';
            }
        }
        if ($broken) {
            trigger_error('td_media_gallery: items rejected (' . $reason . ', ' . count($items) . ' item(s)) — the gallery fails closed, nothing is submitted', E_USER_WARNING);
            $list = [];
            $json = '[null]';
        } elseif ($name !== '' && str_ends_with($name, '[]')) {
            trigger_error('td_media_gallery: a name ending in [] (the gallery appends [] / [i] itself) — the gallery fails closed, nothing is submitted', E_USER_WARNING);
            $broken = true;
            $list = [];
        }
        $count = count($list);
        $overflow = !$broken && $count > $limit;
        if ($overflow) {
            trigger_error('td_media_gallery: ' . $count . ' items exceed max ' . $limit . ' — printed without names (nothing is submitted)', E_USER_WARNING);
        }
        $named = $name !== '' && !$broken && !$overflow;
        $dis = $disabled ? ' disabled' : '';
        $kindWord = $L['kinds'][$kinds[0]];
        $ico = static fn (string $n): string => '<span class="td-media-gallery__icon" data-td-icon="' . $n . '" aria-hidden="true">' . Td::icon($n) . '</span>';
        $hidden = static fn (string $class, string $n, string $val): string => '<input type="hidden" class="' . $class . '" name="'
            . Td::e($n) . '" value="' . Td::e($val) . '"' . $dis . '>';

        $taken = [];
        $html = '<td-media-gallery' . Td::ownAttrs([
            'data-td-ssr' => Td::SSR_MEDIA_GALLERY,
            'id' => $hostId,
            'class' => 'td-media-gallery' . Td::classTokens($o['class'] ?? null),
            'name' => $name !== '' ? $name : null,
            'label' => $label !== '' ? $label : null,
            'items' => $json,
            'usage' => $usage,
            'caption' => $captionMode,
            'croppable' => $croppable,
            'crop-ratio' => $cropRatio,
            'crop-mode' => $cropMode,
            'crop-shape' => $cropShape,
            'focal-point' => $focalOn && ($cropMode !== 'focal' || !empty($o['focal_point'])), // v0.113.0: implied by crop_mode focal, printed only when given
            'cover' => $cover,
            'aspect-ratio' => $ratio !== null ? $ratioRaw : null,
            'preview-fit' => $fit,
            'empty-layout' => $emptyLayout,
            'accept-kind' => array_key_exists('accept_kind', $o) && $o['accept_kind'] !== null ? implode(' ', $kinds) : null,
            'min' => $min !== null ? (string) $min : null,
            'max' => $max !== null ? (string) $max : null,
            'alt-maxlength' => $altMax !== null ? (string) $altMax : null,
            'caption-maxlength' => $capMax !== null ? (string) $capMax : null,
            'required' => $required,
            'disabled' => $disabled,
            'prompt' => $prompt,
            'helper-text' => $help,
            'error-text' => $error,
        ], $taken);
        $extra = is_array($o['attrs'] ?? null) ? $o['attrs'] : [];
        $taken = td__reserve(['id', 'class', 'name', 'label', 'items', 'usage', 'croppable', 'crop-ratio', 'crop-mode', 'crop-shape', 'focal-point', 'cover',
            'aspect-ratio', 'preview-fit', 'empty-layout', 'accept-kind', 'min', 'max', 'required', 'disabled', 'prompt', 'helper-text',
            'error-text', 'value', 'caption', 'alt-maxlength', 'caption-maxlength'], $extra, $taken);
        $html .= Td::attrs($extra, $taken) . '>'
            . '<div class="td-media-gallery__head"><span class="td-media-gallery__label" id="' . $hid . '-label">' . Td::e($label)
            . ($required ? '<span class="td-field__required" aria-hidden="true"> *</span>' : '') . '</span>';
        $described = implode(' ', array_filter([$help !== null && $error === null ? $hostId . '-help' : '', $error !== null ? $hostId . '-error' : '']));
        $notes = ($help !== null ? '<span class="td-media-gallery__help" id="' . $hid . '-help"' . ($error !== null ? ' hidden' : '') . '>' . Td::e($help) . '</span>' : '')
            . ($error !== null ? '<span class="td-field-error" id="' . $hid . '-error" data-for="' . $hid . '">' . Td::e($error) . '</span>' : '');
        if ($broken) {
            return $html . '</div><span class="td-media-gallery__broken">' . Td::e($L['broken']) . '</span>' . $notes . '</td-media-gallery>';
        }
        // ISSUE-7: the effective max (100 without the option), like the element
        $countText = $f($overflow ? $L['over'] : ($count === $limit ? $L['full'] : $L['countMax']), ['count' => $count, 'max' => $limit, 'kind' => $kindWord]);
        $html .= '<span class="td-media-gallery__count" id="' . $hid . '-count"' . ($overflow ? ' data-state="over"' : '') . '>' . Td::e($countText) . '</span></div>'
            . '<ul class="td-media-gallery__list" role="list" aria-labelledby="' . $hid . '-label" aria-describedby="' . $hid . '-count">';
        $vb = $ratio !== null ? $ratio['w'] . ' ' . $ratio['h'] : '1 1';
        // v0.51.0 QĐ 10: a limited field → [aria on its control, counter + error spans] (= the element's render())
        $limitParts = static function (string $field, int $i, string $value, ?int $max) use ($L, $f, $hid): array {
            if ($max === null) {
                return ['', ''];
            }
            $n = td__media_text_count($value);
            $shown = $n * 5 >= $max * 4;
            $over = $n > $max;
            $state = $over ? 'over' : ($n === $max ? 'limit' : null);
            $cid = $hid . '-' . $i . '-' . $field . '-count';
            $eid = $hid . '-' . $i . '-' . $field . '-error';
            return [
                ($shown ? ' aria-describedby="' . $cid . ($over ? ' ' . $eid : '') . '"' : '') . ($over ? ' aria-invalid="true"' : ''),
                '<span class="td-media-gallery__counter" id="' . $cid . '"' . ($state !== null ? ' data-state="' . $state . '"' : '') . ($shown ? '' : ' hidden') . '>'
                    . Td::e($f($L['counter'], ['count' => $n, 'max' => $max])) . '</span>'
                    . '<span class="td-media-gallery__error" id="' . $eid . '"' . ($over ? '' : ' hidden') . '>'
                    . Td::e($f($L[$field === 'alt' ? 'altTooLong' : 'captionTooLong'], ['max' => $max])) . '</span>',
            ];
        };
        foreach ($list as $i => $it) {
            [$altAria, $altSpans] = $usage ? $limitParts('alt', $i, $it['alt'], $altMax) : ['', ''];
            $cap = $captionMode !== null ? td__media_caption_value($it['caption'], $captionMode) : '';
            [$capAria, $capSpans] = $captionMode !== null ? $limitParts('caption', $i, $cap, $capMax) : ['', ''];
            $capName = $named ? ' name="' . Td::e($name . '[' . $i . '][caption]') . '"' : '';
            $capHead = 'class="td-field__control td-media-gallery__caption"';
            $base = $it['name'] !== '' ? $it['name'] : ($it['alt'] !== '' ? $it['alt'] : $it['id']);
            $full = $f($L['item'], ['n' => $i + 1, 'count' => $count, 'name' => $base]) . ($cover && $i === 0 ? $L['coverSuffix'] : '');
            $k = $it['kind'];
            $img = $it['src'] !== '' && $k !== 'file';
            // v0.81.0 (E): a tile with an over-long field is printed open (= the element's render())
            $bad = str_contains($altAria . $capAria, 'aria-invalid');
            $html .= '<li class="td-media-gallery__item" data-kind="' . $k . '"' . ($bad ? ' data-td-open="error"' : '') . '><div class="td-media-gallery__media">'
                . '<svg class="td-media-gallery__sizer" viewBox="0 0 ' . $vb . '" aria-hidden="true" focusable="false"></svg>'
                . ($img
                    ? '<img class="td-media-gallery__img" src="' . Td::e($it['src']) . '" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer">'
                    : '<span class="td-media-gallery__file">' . $ico($k) . '<span class="td-media-gallery__name">'
                        . Td::e($it['name'] !== '' ? $it['name'] : $L['noPreview']) . '</span></span>')
                . ($img && $k === 'video' ? '<span class="td-media-gallery__badge">' . Td::e($L['video']) . '</span>' : '')
                . ($cover && $i === 0 ? '<span class="td-media-gallery__cover">' . Td::e($L['cover']) . '</span>' : '')
                . '<button type="button" class="td-sortable__handle td-media-gallery__handle" aria-label="' . Td::e($f($L['handle'], ['name' => $full]))
                . '" aria-describedby="' . $hid . '-sort-help"' . $dis . '>' . $ico('grip') . '</button>'
                // v0.81.0 (@2): the red round X at the top-end corner, the other tools in one row at the bottom-end corner
                . '<button type="button" class="td-media-gallery__remove" aria-label="' . Td::e($f($L['remove'], ['name' => $full])) . '"'
                . $dis . '>' . $ico('close') . '</button>'
                . ($cover || $croppable || $usage ? '<div class="td-media-gallery__actions">' : '')
                . ($cover
                    ? '<button type="button" class="td-media-gallery__btn td-media-gallery__cover-btn" aria-label="' . Td::e($f($L['makeCover'], ['name' => $full])) . '"'
                        . ($i === 0 ? ' hidden' : '') . $dis . '>' . $ico('star') . '</button>'
                    : '')
                . ($croppable
                    ? '<button type="button" class="td-media-gallery__btn td-media-gallery__crop-btn" aria-haspopup="dialog" aria-label="'
                        . Td::e($f($L[$cropMode === 'focal' ? 'focalEdit' : 'crop'], ['name' => $full])) . '"' . ($k === 'image' && $it['src'] !== '' ? '' : ' hidden') . $dis . '>' . $ico('crop') . '</button>'
                    : '')
                . ($usage
                    ? '<button type="button" class="td-media-gallery__btn td-media-gallery__edit" aria-expanded="false" aria-label="' . Td::e($f($L['edit'], ['name' => $full])) . '">'
                        . $ico('pencil') . '</button>'
                    : '')
                . ($cover || $croppable || $usage ? '</div>' : '')
                . '</div>'
                . ($named ? $hidden('td-media-gallery__value', $usage ? $name . '[' . $i . '][id]' : $name . '[]', $it['id']) : '')
                . ($usage
                    ? '<label class="td-media-gallery__alt-field"><span class="td-sr-only">' . Td::e($f($L['alt'], ['n' => $i + 1])) . '</span>'
                        . '<input type="text" class="td-field__control td-media-gallery__alt" maxlength="500" placeholder="' . Td::e($L['altPlaceholder']) . '"' . $altAria
                        . ($named ? ' name="' . Td::e($name . '[' . $i . '][alt]') . '"' : '') . ($it['alt'] !== '' ? ' value="' . Td::e($it['alt']) . '"' : '') . $dis . '></label>'
                        . $altSpans
                    : '')
                . ($captionMode !== null
                    ? '<label class="td-media-gallery__caption-field"><span class="td-sr-only">' . Td::e($f($L['caption'], ['n' => $i + 1])) . '</span>'
                        . ($captionMode === 'multiline'
                            // the HTML parser drops ONE leading LF after <textarea>: print one so a caption starting with a newline keeps it
                            ? '<textarea ' . $capHead . ' rows="2" maxlength="1000" placeholder="' . Td::e($L['captionPlaceholder']) . '"' . $capAria . $capName . $dis . '>'
                                . ($cap !== '' ? "\n" . Td::e($cap) : '') . '</textarea>'
                            : '<input type="text" ' . $capHead . ' maxlength="1000" placeholder="' . Td::e($L['captionPlaceholder']) . '"' . $capAria . $capName
                                . ($cap !== '' ? ' value="' . Td::e($cap) . '"' : '') . $dis . '>')
                        . '</label>' . $capSpans
                    : '')
                // v0.113.0 (QĐ4b): crop_mode 'focal' → name[i][crop] is always null (items[].crop kept, unused)
                . ($named && $usage ? $hidden('td-media-gallery__crop', $name . '[' . $i . '][crop]', $cropMode === 'focal' ? 'null' : ($it['crop'] ?? 'null')) : '')
                . ($named && $usage && $focalOn ? $hidden('td-media-gallery__focal', $name . '[' . $i . '][focal]', $it['focal'] ?? 'null') : '')
                . '</li>';
        }
        $empty = $count === 0;
        // v0.81.0 (@2): Add is the LAST cell of the grid (an item of the list)
        $html .= '<li class="td-media-gallery__add-cell"' . ($count >= $limit ? ' hidden' : '') . '>'
            . '<button type="button" class="td-media-gallery__add" data-state="' . ($empty ? 'empty' : 'filled') . '" aria-haspopup="dialog"'
            . ($described !== '' ? ' aria-describedby="' . Td::e($described) . '"' : '')
            . ($error !== null ? ' aria-invalid="true" aria-errormessage="' . $hid . '-error"' : '')
            . ($count >= $limit ? ' hidden' : '') . $dis . '>'
            . ($empty
                ? $ico($kinds[0]) . '<span class="td-media-gallery__prompt">' . Td::e($prompt ?? $L['prompt'][$kinds[0]]) . '</span>'
                    . ($ratio !== null ? '<span class="td-media-gallery__ratio">' . Td::e($ratio['text']) . '</span>' : '')
                : '<svg class="td-media-gallery__sizer" viewBox="0 0 ' . $vb . '" aria-hidden="true" focusable="false"></svg>'
                    . $ico('plus') . '<span class="td-media-gallery__prompt">' . Td::e($L['add'][$kinds[0]]) . '</span>')
            . '</button></li></ul>' . ($named && $count === 0 ? $hidden('td-media-gallery__value', $name, '') : '')
            . '<span class="td-sr-only td-media-gallery__status" role="status"></span>'
            . '<span class="td-sr-only td-media-gallery__sort-status" role="status"></span>'
            . '<span class="td-media-gallery__sort-help" id="' . $hid . '-sort-help" hidden>' . Td::e($L['sortHelp']) . '</span>';
        return $html . $notes . '</td-media-gallery>';
    }

    /**
     * @internal v0.43.0 decision 15b: validateItems() of src/utils/media-field-model.js (GALLERY_CASES parity), after the
     * PHP-only step of decision 19 (an int id → its decimal string; every other non-string id → `id`). Returns
     * ['ok' => bool, 'reason' => null|'type'|'ceiling'|'item'|'id'|'duplicate'|'max', 'items' => list|null] with items
     * ['id', 'src' (''), 'name' (''), 'kind', 'alt' (≤ 500 code points), 'crop' (?JSON v1), 'focal' (?JSON v1)].
     * Structural errors → items null; more than $max → reason `max` WITH the items.
     */
    function td__media_gallery_items(mixed $items, int $max = 100, bool $caption = true): array
    {
        $fail = static fn (string $r): array => ['ok' => false, 'reason' => $r, 'items' => null];
        $isList = static fn (array $a): bool => $a === [] || array_keys($a) === range(0, count($a) - 1);
        if (!is_array($items) || !$isList($items)) {
            return $fail('type');
        }
        if (count($items) > Td::MEDIA_GALLERY_MAX_ITEMS) {
            return $fail('ceiling');
        }
        foreach ($items as $x) {
            // a JSON object is a PHP array with string keys; a JSON list (or a scalar / null) is not an item
            if (!is_array($x) || ($x !== [] && $isList($x))) {
                return $fail('item');
            }
        }
        $seen = [];
        $ids = [];
        foreach ($items as $x) {
            $id = $x['id'] ?? null;
            if (is_int($id)) {
                $id = (string) $id; // decision 19: 0 → "0", -1 → "-1"
            }
            // review round 1 SEC-1: bytes bounded BEFORE any scan (512 UTF-16 units ≤ 2048 UTF-8 bytes), valid UTF-8 only
            if (!is_string($id) || $id === '' || strlen($id) > 2048 || preg_match('//u', $id) !== 1 || td__utf16_length($id) > 512) {
                return $fail('id');
            }
            if (isset($seen[$id])) {
                return $fail('duplicate');
            }
            $seen[$id] = true;
            $ids[] = $id;
        }
        $out = [];
        foreach ($items as $i => $x) {
            $out[] = [
                'id' => $ids[$i],
                'src' => td__media_url($x['src'] ?? null) ?? '',
                // review round 1 ISSUE-3 / SEC-1: valid UTF-8, capped like the JS normaliser (512 code points; invalid → '')
                'name' => isset($x['name']) && is_string($x['name']) ? td__utf8_prefix($x['name'], 512) : '',
                'kind' => in_array($x['kind'] ?? null, ['image', 'video', 'file'], true) ? $x['kind'] : 'image',
                'alt' => isset($x['alt']) && is_string($x['alt']) ? td__utf8_prefix($x['alt'], 500) : '',
                // v0.51.0 QĐ 3: always normalised (the mode is only a projection)
                // Codex review r1 SEC-01: a disabled caption is neither printed nor sent → never read
                'caption' => $caption ? td__media_caption($x['caption'] ?? null) : '',
                'crop' => td__media_crop($x['crop'] ?? null, false),
                'focal' => td__media_focal($x['focal'] ?? null, false),
            ];
        }
        return count($out) > max(0, min($max, Td::MEDIA_GALLERY_MAX_ITEMS))
            ? ['ok' => false, 'reason' => 'max', 'items' => $out]
            : ['ok' => true, 'reason' => null, 'items' => $out];
    }

    /** @internal v0.43.0: length of a UTF-8 string in UTF-16 code units (JS `String#length`); invalid UTF-8 → PHP_INT_MAX. */
    /**
     * @internal v0.51.0 = normCaption() of src/utils/media-field-model.js
     * (test/ssr/media-text.cases.json): not a string / invalid UTF-8 within the first 4000 code points → ''; only those 4000 code points read; CRLF / CR → LF; C0 except TAB / LF, DEL and C1
     * dropped; cut at 1000 code points (Td::MEDIA_GALLERY_CAPTION_MAX). Never trimmed.
     */
    function td__media_caption(mixed $s): string
    {
        if (!is_string($s) || $s === '') {
            return '';
        }
        // Codex review r1 SEC-01 + r2 #1: the raw read budget = normCaption() — only the first 4000 code points are ever
        // inspected. At most 4000 × 4 bytes are cut first; a byte-level (non-/u) walk then takes up to 4000 WELL-FORMED UTF-8
        // sequences (possessive: no backtracking) and stops there — bytes after the prefix are never looked at. Stopped
        // early on an ill-formed sequence (not at the end of the string) → invalid inside the budget → ''.
        $budget = 4 * Td::MEDIA_GALLERY_CAPTION_MAX;
        $buf = strlen($s) > 4 * $budget ? substr($s, 0, 4 * $budget) : $s;
        $seq = '(?:[\x00-\x7F]|[\xC2-\xDF][\x80-\xBF]|\xE0[\xA0-\xBF][\x80-\xBF]|[\xE1-\xEC\xEE\xEF][\x80-\xBF]{2}'
            . '|\xED[\x80-\x9F][\x80-\xBF]|\xF0[\x90-\xBF][\x80-\xBF]{2}|[\xF1-\xF3][\x80-\xBF]{3}|\xF4[\x80-\x8F][\x80-\xBF]{2})';
        // in chunks of ≤ 100 sequences (one `{0,4000}` would exceed the PCRE compile limit); a chunk is a possessive
        // run from the current offset, its code points = bytes − continuation bytes
        $pos = 0;
        $n = 0;
        $len = strlen($buf);
        while ($n < $budget && $pos < $len) {
            $want = min(100, $budget - $n);
            if (preg_match('/\G' . $seq . '{1,' . $want . '}+/', $buf, $m, 0, $pos) !== 1) {
                return ''; // an ill-formed sequence inside the first 4000 code points
            }
            $pos += strlen($m[0]);
            $n += strlen($m[0]) - (int) preg_match_all('/[\x80-\xBF]/', $m[0]);
        }
        $s = substr($buf, 0, $pos);
        $t = (string) preg_replace('/[\x{0}-\x{8}\x{B}-\x{1F}\x{7F}-\x{9F}]/u', '', (string) preg_replace('/\r\n?/', "\n", $s));
        return td__utf8_prefix($t, Td::MEDIA_GALLERY_CAPTION_MAX);
    }

    /** @internal v0.51.0 QĐ 3 = captionValue(): `line` → every run of LF becomes ONE space; else unchanged. */
    function td__media_caption_value(string $c, ?string $mode): string
    {
        return $mode === 'line' ? (string) preg_replace('/\n+/', ' ', $c) : $c;
    }

    /**
     * @internal v0.51.0 QĐ 9 = limitCount(): code points after the ECMAScript trim (Td::JS_WS). Invalid UTF-8 → 0 (never
     * reached: every caller passes normalised / validated text).
     */
    function td__media_text_count(string $s): int
    {
        $t = preg_replace('/^[' . Td::JS_WS . ']+|[' . Td::JS_WS . ']+$/u', '', $s);
        return is_string($t) ? (int) preg_match_all('/./su', $t) : 0;
    }

    /**
     * @internal v0.51.0 = parseLimit() (test/ssr/media-limit.cases.json): an int (not a
     * bool) or a string matching exactly `^[1-9][0-9]{0,6}$`, within 1..$ceiling → [n, false]; null → [null, false]
     * (absent: off, silent); anything else → [null, true] (off + the caller's warning).
     * @return array{0: ?int, 1: bool}
     */
    function td__media_limit_opt(mixed $v, int $ceiling): array
    {
        if ($v === null) {
            return [null, false];
        }
        if (is_string($v) && preg_match('/^[1-9][0-9]{0,6}$/D', $v) === 1) {
            $v = (int) $v;
        }
        return is_int($v) && $v >= 1 && $v <= $ceiling ? [$v, false] : [null, true];
    }

    function td__utf16_length(string $s): int
    {
        $points = preg_match_all('/./su', $s);
        if ($points === false) {
            return PHP_INT_MAX;
        }
        return $points + (int) preg_match_all('/[\x{10000}-\x{10FFFF}]/u', $s);
    }

    /**
     * v0.31.0 masked value (contract masked-value@1, CHANGELOG v0.31.0): ALWAYS the element
     * `<td-masked-value data-td-ssr="masked-value@1" class="td-masked">` + `span.td-masked__text` (the masked string) + the
     * toggle (hidden while the element is undefined — no dead button) + the live region, exactly as <td-masked-value>
     * renders them; hydrated IN PLACE by `@dazzxq/td-components/masked-value`.
     * The signature has NO parameter for the real value, on purpose: the real value must come from the app's endpoint
     * (permission + 2FA + audit) through the element's `reveal()` hook — printing it in the page (even `hidden` /
     * `data-*`) leaks it through the page source, caches, bfcache, extensions and logs. Masking is app logic (no masking
     * helper here): pass the string the server already masked. $masked: text.
     * Options: label (what the value is — the toggle reads "Hiện {label}"; default "giá trị"), duration (seconds, cast to
     * int and clamped to [2, 600] like the component; invalid → absent = 30), copyable, disabled, id, class (host, after
     * `td-masked`), attrs (host: allowlisted + aria-* / data-* — e.g. `data-id` for the hook; owned names and data-td-*
     * reserved).
     */
    function td_masked_value(string $masked, array $o = []): string
    {
        $label = isset($o['label']) && is_scalar($o['label']) && !is_bool($o['label']) && (string) $o['label'] !== '' ? (string) $o['label'] : null;
        $name = 'Hiện ' . ($label ?? 'giá trị');
        $d = Td::intOpt($o['duration'] ?? null, PHP_INT_MIN);
        $duration = $d === null || is_bool($o['duration'] ?? null) ? null : (string) max(2, min(600, (int) $d));
        $disabled = !empty($o['disabled']);
        $taken = [];
        $html = '<td-masked-value' . Td::ownAttrs([
            'data-td-ssr' => Td::SSR_MASKED_VALUE,
            'id' => td__str($o['id'] ?? null),
            'class' => 'td-masked' . Td::classTokens($o['class'] ?? null),
            'masked' => $masked,
            'label' => $label,
            'duration' => $duration,
            'copyable' => !empty($o['copyable']),
            'disabled' => $disabled,
        ], $taken);
        $extra = is_array($o['attrs'] ?? null) ? $o['attrs'] : [];
        $taken = td__reserve(['id', 'class', 'masked', 'label', 'duration', 'copyable', 'disabled', 'aria-busy'], $extra, $taken);
        return $html . Td::attrs($extra, $taken) . '>'
            . '<span class="td-masked__text" translate="no">' . Td::e($masked) . '</span>'
            . '<button type="button" class="td-masked__toggle" aria-pressed="false" aria-label="' . Td::e($name)
            . '" data-tooltip="' . Td::e($name) . '"' . ($disabled ? ' aria-disabled="true"' : '') . '>'
            . '<span class="td-masked__icon" data-td-icon="eye" aria-hidden="true">' . Td::icon('eye') . '</span></button>'
            . '<span class="td-sr-only" role="status"></span></td-masked-value>';
    }

    /**
     * v0.38.0 scan input for keyboard-wedge barcode scanners (contract scan-input@1, CHANGELOG v0.38.0).
     * SINGLE (default): a NATIVE text field that works without JS (Enter submits the form — accepted without JS) —
     * `div.td-scan` > [label] + `div.td-scan__box` > `input.td-scan__input` (autocomplete / autocapitalize / autocorrect off,
     * spellcheck false, enterkeyhint done, name / value / required…) [+ the error note]; `element` (bool, default
     * Td::configure ssr_elements): the same field inside `<td-scan-input data-td-ssr="scan-input@1">`, adopted IN PLACE by
     * `@dazzxq/td-components/scan-input`. MULTIPLE (`multiple => true`, always the element): host > `div.td-scan
     * [data-mode=multiple]` > [label] + box > input (no name) + `textarea.td-scan__fallback[name]` (typed by hand without
     * JS, one code per line — the SERVER must split that entry on line breaks) + `ul.td-scan__list` > one
     * `li.td-scan__item[data-value] > span.td-scan__value` per value; then one `input[type=hidden].td-scan__hidden[name]
     * [value]` per value (same order), the error note last. Values print as the server's VALID state (never re-validated
     * by the kit) and are the form-reset default. Options: label, value (single), values (multiple: list of strings),
     * multiple, placeholder, required, disabled, min_length (1–64), max (multiple, ≥ 1), inputmode (none | text | numeric |
     * decimal | tel | search | email | url), beep, error (text), aria_label (when there is no label; default "Mã quét"),
     * id (the INPUT id; element mode: host = {id}-host), class (wrapper / host), attrs (the input: allowlisted; owned
     * names and data-td-* reserved). Values are normalised like the component (td__scan_value(): C0 / C1 controls
     * stripped, trimmed, ≤ 128 code points); at most 1000 values, empty / duplicate dropped.
     */
    function td_scan_input(string $name, array $o = []): string
    {
        $multiple = !empty($o['multiple']);
        $element = $multiple || td__element($o);
        $callerId = td__str($o['id'] ?? null);
        $hostId = $element ? ($callerId !== null ? $callerId . '-host' : td__host_uid($name)) : null;
        $cid = $callerId ?? ($element ? $hostId . '-input' : td__host_uid($name) . '-input');
        $label = isset($o['label']) && is_scalar($o['label']) && (string) $o['label'] !== '' ? (string) $o['label'] : null;
        $aria = isset($o['aria_label']) && is_scalar($o['aria_label']) && (string) $o['aria_label'] !== '' ? (string) $o['aria_label'] : null;
        $placeholder = td__str($o['placeholder'] ?? null);
        $modes = ['none', 'text', 'numeric', 'decimal', 'tel', 'search', 'email', 'url'];
        $inputmode = isset($o['inputmode']) && in_array($o['inputmode'], $modes, true) ? $o['inputmode'] : null;
        $int = static function (mixed $v, int $min, int $max): ?int {
            $n = is_int($v) ? $v : (is_string($v) && preg_match('/^\s*[0-9]{1,9}\s*$/', $v) ? (int) trim($v) : null);
            return $n !== null && $n >= $min && $n <= $max ? $n : null;
        };
        $minLength = $int($o['min_length'] ?? null, 1, 64);
        $max = $multiple ? $int($o['max'] ?? null, 1, 100000) : null;
        $error = td__str($o['error'] ?? null);
        $required = !empty($o['required']);
        $disabled = !empty($o['disabled']);
        $nameAttr = $name !== '' ? $name : null;
        $value = !$multiple && isset($o['value']) && is_scalar($o['value']) ? td__scan_value((string) $o['value']) : '';
        $values = $multiple ? td__scan_values($o['values'] ?? []) : [];
        $errId = ($element ? $hostId : $cid) . '-error';
        $help = td__helper_opt($o); // v0.54.0
        $ownDesc = trim(($help !== null && $error === null ? ($element ? $hostId : $cid) . '-note ' : '')
            . ($error !== null && !$multiple ? $errId : ''));
        $taken = [];
        $input = '<input' . Td::ownAttrs([
            'type' => 'text',
            'class' => 'td-scan__input',
            'id' => $cid,
            'autocomplete' => 'off',
            'autocapitalize' => 'none',
            'autocorrect' => 'off',
            'spellcheck' => 'false',
            'enterkeyhint' => 'done',
            'inputmode' => $inputmode,
            'placeholder' => $placeholder,
            'name' => $multiple ? null : $nameAttr,
            'value' => $value !== '' ? $value : null,
            'required' => !$multiple && $required,
            'disabled' => $disabled,
            'autofocus' => !empty($o['autofocus']),
            'aria-label' => $label === null ? ($aria ?? Td::SCAN_LABELS['input']) : null,
            'aria-invalid' => $error !== null && !$multiple ? 'true' : null,
            'aria-errormessage' => $error !== null && !$multiple ? $errId : null,
            'aria-describedby' => td__desc_ids($o, $ownDesc, true),
        ], $taken);
        $extra = is_array($o['attrs'] ?? null) ? $o['attrs'] : [];
        $taken = td__reserve(['type', 'class', 'id', 'autocomplete', 'autocapitalize', 'autocorrect', 'spellcheck', 'enterkeyhint',
            'inputmode', 'placeholder', 'name', 'value', 'required', 'disabled', 'readonly', 'autofocus', 'maxlength', 'minlength',
            'pattern', 'aria-label', 'aria-labelledby', 'aria-invalid', 'aria-errormessage', 'aria-describedby'], $extra, $taken);
        $input .= Td::attrs($extra, $taken) . '>';
        $labelHtml = $label !== null ? '<label class="td-scan__label" for="' . Td::e($cid) . '">' . Td::e($label) . '</label>' : '';
        $note = td__helper_note($help, $element ? $hostId : $cid, $error !== null) . ($error !== null
            ? '<span class="td-field-error" id="' . Td::e($errId) . '" data-for="' . Td::e($element ? $hostId : $cid) . '">' . Td::e($error) . '</span>'
            : '');
        $box = '<div class="td-scan__box">' . $input . '</div>';
        if (!$element) {
            return '<div class="td-scan' . Td::e(Td::classTokens($o['class'] ?? null)) . '">' . $labelHtml . $box . $note . '</div>';
        }
        $hostTaken = [];
        $host = '<td-scan-input' . Td::ownAttrs([
            'data-td-ssr' => Td::SSR_SCAN_INPUT,
            'id' => $hostId,
            'class' => ltrim(Td::classTokens($o['class'] ?? null)) ?: null,
            'name' => $nameAttr,
            'value' => $value !== '' ? $value : null,
            'label' => $label,
            'placeholder' => $placeholder,
            'inputmode' => $inputmode,
            'min-length' => $minLength !== null ? (string) $minLength : null,
            'max' => $max !== null ? (string) $max : null,
            'multiple' => $multiple,
            'beep' => !empty($o['beep']),
            'required' => $required,
            'disabled' => $disabled,
            'helper-text' => $help,
            'error-text' => $error,
            'aria-label' => $aria,
            'full-width' => !empty($o['full_width']), // K-DSU-13: the host fills its flex row / grid cell (CSS only)
        ], $hostTaken) . '>';
        if (!$multiple) {
            return $host . '<div class="td-scan">' . $labelHtml . $box . '</div>' . $note . '</td-scan-input>';
        }
        $items = '';
        $hidden = '';
        foreach ($values as $v) {
            $items .= '<li class="td-scan__item" data-value="' . Td::e($v) . '"><span class="td-scan__value">' . Td::e($v) . '</span></li>';
            $hidden .= '<input type="hidden" class="td-scan__hidden"' . ($nameAttr !== null ? ' name="' . Td::e($nameAttr) . '"' : '')
                . ' value="' . Td::e($v) . '"' . ($disabled ? ' disabled' : '') . '>';
        }
        $textarea = '<textarea class="td-scan__fallback"' . ($nameAttr !== null ? ' name="' . Td::e($nameAttr) . '"' : '')
            . ' rows="3" aria-label="' . Td::e(Td::SCAN_LABELS['fallback']) . '"' . ($disabled ? ' disabled' : '') . '></textarea>';
        return $host . '<div class="td-scan" data-mode="multiple">' . $labelHtml . $box . $textarea
            . '<ul class="td-scan__list" aria-label="' . Td::e(Td::SCAN_LABELS['list']) . '">' . $items . '</ul></div>'
            . $hidden . $note . '</td-scan-input>';
    }

    /**
     * v0.40.0 (CHANGELOG v0.40.0): a date (or date-time) RANGE — always the element
     * `<td-datetime-range data-td-ssr="datetime-range@1">`. Without JS it is two native `<input type="date|datetime-local">`
     * named `{name}[start]` / `{name}[end]` (or `start_name` / `end_name`) with min / max and the per-side `required`
     * (true / 'both' → both, 'start' / 'end' → that input only); with JS the element adopts the markup in place (its own
     * gate), takes the LIVE native values and removes the native block (FormData keeps one pair — the host's).
     * Values: `dd/mm/yyyy[ - hh:mm]`, `yyyy-mm-dd`, `yyyy-mm-ddThh:mm[:ss]` or the DB `yyyy-mm-dd hh:mm[:ss]`; an invalid
     * value / bound is dropped. Options: label, mode (date | datetime), min, max, required, disabled, max_days,
     * minute_step, form_value_format (iso | display | db), start_name, end_name, placeholder, error, attrs (host),
     * class, id. v0.59.0 `allow_open_end` (bool): host `allow-open-end`; the end is never required (required / both →
     * the start native only; 'end' → none); start without end → trigger "{start} – Không hạn".
     * v0.63.0 `editable` (bool): host `editable` only (typed dates on desktop, CHANGELOG v0.63.0) — the SSR markup is
     * unchanged; the element does not adopt it (another markup) and takes the safe-render path with the live native values.
     */
    function td_datetime_range(string $name, ?string $start = null, ?string $end = null, array $o = []): string
    {
        $L = Td::RANGE_LABELS;
        $mode = ($o['mode'] ?? null) === 'datetime' ? 'datetime' : 'date';
        $id = td__str($o['id'] ?? null) ?? td__host_uid($name);
        $hid = Td::e($id);
        $label = isset($o['label']) && is_scalar($o['label']) && !is_bool($o['label']) ? (string) $o['label'] : '';
        $placeholder = td__str($o['placeholder'] ?? null);
        $error = td__str($o['error'] ?? null);
        $help = td__helper_opt($o); // v0.54.0
        $disabled = !empty($o['disabled']);
        $req = td__dtr_required($o['required'] ?? null);
        $openEnd = !empty($o['allow_open_end']); // v0.59.0
        $editable = !empty($o['editable']); // v0.63.0
        $reqParts = $openEnd ? array_values(array_diff($req['parts'], ['end'])) : $req['parts'];
        $s = $start !== null ? td__dtr_parts($start, $mode, 'start') : null;
        $e = $end !== null ? td__dtr_parts($end, $mode, 'end') : null;
        $min = isset($o['min']) && is_string($o['min']) ? td__dtr_parts($o['min'], $mode, 'start') : null;
        $max = isset($o['max']) && is_string($o['max']) ? td__dtr_parts($o['max'], $mode, 'end') : null;
        $int = static function (mixed $v, int $lo, int $hi): ?int {
            $n = is_int($v) ? $v : (is_string($v) && preg_match('/^\s*[0-9]{1,9}\s*$/', $v) ? (int) trim($v) : null);
            return $n !== null && $n >= $lo && $n <= $hi ? $n : null;
        };
        $maxDays = $int($o['max_days'] ?? null, 1, 100000);
        $step = $int($o['minute_step'] ?? null, 1, 30);
        if ($step !== null && 60 % $step !== 0) {
            $step = null;
        }
        $fmt = in_array($o['form_value_format'] ?? null, ['iso', 'display', 'db'], true) ? $o['form_value_format'] : null;
        $startName = td__str($o['start_name'] ?? null);
        $endName = td__str($o['end_name'] ?? null);
        $names = [
            'start' => $startName ?? ($name !== '' ? $name . '[start]' : null),
            'end' => $endName ?? ($name !== '' ? $name . '[end]' : null),
        ];
        $display = static fn (?array $p): ?string => $p === null ? null
            : sprintf('%02d/%02d/%04d', $p[2], $p[1], $p[0]) . ($mode === 'datetime' ? sprintf(' - %02d:%02d', $p[3], $p[4]) : '');
        $native = static fn (?array $p): ?string => $p === null ? null
            : sprintf('%04d-%02d-%02d', $p[0], $p[1], $p[2]) . ($mode === 'datetime' ? sprintf('T%02d:%02d', $p[3], $p[4]) : '');
        $a = $display($s);
        $b = $display($e);
        if ($a === null && $b === null) {
            $text = $placeholder ?? ($mode === 'datetime' ? $L['placeholderDatetime'] : $L['placeholder']);
        } elseif ($a !== null && $b !== null) {
            $text = $a . ' – ' . $b;
        } elseif ($a !== null && $openEnd) {
            $text = $a . ' – ' . $L['openEnd'];
        } else {
            $text = $a !== null ? $L['fromPrefix'] . ' ' . $a : $L['toPrefix'] . ' ' . $b;
        }
        $required = $reqParts !== [];

        $taken = [];
        $html = '<td-datetime-range' . Td::ownAttrs([
            'data-td-ssr' => Td::SSR_DATETIME_RANGE,
            'id' => $id,
            'class' => ltrim(Td::classTokens($o['class'] ?? null)) ?: null,
            'name' => $name !== '' ? $name : null,
            'mode' => $mode,
            'start' => $a,
            'end' => $b,
            'start-name' => $startName,
            'end-name' => $endName,
            'label' => $label !== '' ? $label : null,
            'placeholder' => $placeholder,
            'min' => $native($min),
            'max' => $native($max),
            'max-days' => $maxDays !== null ? (string) $maxDays : null,
            'minute-step' => $step !== null ? (string) $step : null,
            'form-value-format' => $fmt,
            'required' => $req['attr'],
            'disabled' => $disabled,
            'helper-text' => $help,
            'error-text' => $error,
            'allow-open-end' => $openEnd,
            'editable' => $editable,
            'full-width' => !empty($o['full_width']), // K-DSU-13: the host fills its flex row / grid cell (CSS only)
        ], $taken);
        $extra = is_array($o['attrs'] ?? null) ? $o['attrs'] : [];
        $taken = td__reserve(['id', 'class', 'name', 'mode', 'start', 'end', 'start-name', 'end-name', 'label', 'placeholder', 'min',
            'max', 'max-days', 'minute-step', 'form-value-format', 'open-at', 'required', 'disabled', 'helper-text', 'error-text', 'value',
            'allow-open-end', 'editable', 'full-width'], $extra, $taken);
        $html .= Td::attrs($extra, $taken) . '>';

        $natives = '';
        foreach (['start' => $s, 'end' => $e] as $k => $p) {
            $natives .= '<label class="td-dtr__native-label" for="' . $hid . '-' . $k . '">' . Td::e($L[$k]) . '</label>'
                . '<input class="td-dtr__native" type="' . ($mode === 'datetime' ? 'datetime-local' : 'date') . '" id="' . $hid . '-' . $k
                . '" data-part="' . $k . '"'
                . ($names[$k] !== null ? ' name="' . Td::e($names[$k]) . '"' : '')
                . ($p !== null ? ' value="' . Td::e($native($p)) . '"' : '')
                . ($min !== null ? ' min="' . Td::e($native($min)) . '"' : '')
                . ($max !== null ? ' max="' . Td::e($native($max)) . '"' : '')
                . (in_array($k, $reqParts, true) ? ' required' : '')
                . ($disabled ? ' disabled' : '')
                . ($error !== null ? ' aria-invalid="true" aria-describedby="' . $hid . '-error"' : '')
                . ($help !== null && $error === null ? ' aria-describedby="' . $hid . '-note"' : '') . '>';
        }
        return $html . '<div class="td-dtr" data-state="closed">'
            . ($label !== '' ? '<span class="td-field__label td-dtr__label" id="' . $hid . '-label">' . Td::e($label)
                . ($required ? '<span class="td-field__required" aria-hidden="true"> *</span>' : '') . '</span>' : '')
            . '<div class="td-dtr__natives" role="group"' . ($label !== '' ? ' aria-labelledby="' . $hid . '-label"' : '') . '>' . $natives . '</div>'
            . '<button type="button" class="td-dtr__trigger" id="' . $hid . '-trigger" role="combobox" aria-haspopup="dialog" aria-expanded="false"'
            . ($label !== '' ? ' aria-labelledby="' . $hid . '-label"' : '') . ($required ? ' aria-required="true"' : '') . ($disabled ? ' disabled' : '') . '>'
            . '<span class="td-dtr__value"' . ($a === null && $b === null ? ' data-placeholder' : '') . '>' . Td::e($text) . '</span>'
            . '<span class="td-dtr__icon" data-td-icon="calendar" aria-hidden="true"></span></button></div>'
            . td__helper_note($help, $hid, $error !== null)
            . ($error !== null ? '<span class="td-field-error" id="' . $hid . '-error" data-for="' . $hid . '">' . Td::e($error) . '</span>' : '')
            . '</td-datetime-range>';
    }

    /**
     * v0.56.0 (CHANGELOG v0.56.0 D1–D9) — ONE date (or date-time) field: always the element
     * `<td-datetime-picker data-td-ssr="datetime-picker@2">` (like td_datetime_range). Without JS it is a native
     * `<input type="date|datetime-local">` named `$name` (min / max / step / required / disabled checked by the browser,
     * styled like the trigger); with JS the element adopts the markup in place (its own gate), takes the LIVE native value
     * and removes the native input (FormData keeps one entry — the host's). Default mode `datetime` = the element's;
     * `td_date()` forces `date`. Values / bounds: `dd/mm/yyyy[ - hh:mm]`, `yyyy-mm-dd`, `yyyy-mm-ddThh:mm[:ss]`, DB
     * `yyyy-mm-dd hh:mm[:ss]` (td__dtr_parts); an invalid value / bound is dropped.
     * v0.60.0 (contract `datetime-picker@2`, CHANGELOG v0.60.0 B3 / B5): the implicit 2000–2099 year window of
     * v0.56–v0.59 is GONE — every representable date (years 1–9999, td__dtr_parts) is printed, nothing is dropped for its
     * year and no warning is raised. The native input gets no implicit `min`; its `max` is the site's, else `9999-12-31`
     * (`T23:59` in datetime mode): the limit of what the kit represents — a native date input without `max` accepts a
     * 6-digit year, which the element could not read. That implicit max is never printed on the host. Options: label, mode (date | datetime; month /
     * year → date + warning), min, max, required, disabled, placeholder, minute_step, form_value_format (iso | display |
     * db), open_at, helper_text (alias hint), error, aria_label, id, class, attrs (host; owned names reserved).
     * No JS the browser submits its own format: date `yyyy-mm-dd` (= iso), datetime `yyyy-mm-ddThh:mm`.
     * v0.59.0 `clearable` (bool): host `clearable` + `div.td-dtp--clearable` + the clear button after the trigger
     * (`hidden` without a value / when required / disabled; invisible until the element is defined — no dead control).
     * v0.63.0 `editable` (bool): host `editable` only (typed dates on desktop, CHANGELOG v0.63.0) — the SSR markup is
     * unchanged; the element does not adopt it (another markup) and takes the safe-render path with the live native value.
     */
    function td_datetime_picker(string $name, ?string $value = null, array $o = []): string
    {
        $rawMode = $o['mode'] ?? null;
        if ($rawMode === 'month' || $rawMode === 'year') {
            trigger_error('td_datetime_picker: mode month / year has no native input in every browser - date is used', E_USER_WARNING);
            $mode = 'date';
        } else {
            $mode = $rawMode === 'date' ? 'date' : 'datetime';
        }
        $id = td__str($o['id'] ?? null) ?? td__host_uid($name);
        $hid = Td::e($id);
        $label = isset($o['label']) && is_scalar($o['label']) && !is_bool($o['label']) ? (string) $o['label'] : '';
        $placeholder = td__str($o['placeholder'] ?? null);
        $error = td__str($o['error'] ?? null);
        $help = td__helper_opt($o, true); // v0.54.0 contract (ADR 0027); `hint` alias
        $aria = td__str($o['aria_label'] ?? null);
        $disabled = !empty($o['disabled']);
        $required = !empty($o['required']);
        $clearable = !empty($o['clearable']); // v0.59.0
        $editable = !empty($o['editable']); // v0.63.0
        $min = isset($o['min']) && is_string($o['min']) ? td__dtr_parts($o['min'], $mode, 'start') : null;
        $max = isset($o['max']) && is_string($o['max']) ? td__dtr_parts($o['max'], $mode, 'end') : null;
        $v = $value !== null ? td__dtr_parts($value, $mode, 'start') : null;
        $step = null;
        $rawStep = $o['minute_step'] ?? null;
        if (is_int($rawStep) || (is_string($rawStep) && preg_match('/^\s*[0-9]{1,2}\s*$/', $rawStep))) {
            $n = (int) trim((string) $rawStep);
            $step = $n >= 1 && $n <= 30 && 60 % $n === 0 ? $n : null;
        }
        $fmt = in_array($o['form_value_format'] ?? null, ['iso', 'display', 'db'], true) ? $o['form_value_format'] : null;
        $openAt = null;
        if (isset($o['open_at']) && is_string($o['open_at'])) {
            $at = trim($o['open_at']);
            if (in_array($at, ['today', 'min', 'max'], true)) {
                $openAt = $at;
            } else {
                $p = td__dtr_parts($at, 'date', 'start');
                $openAt = $p !== null ? sprintf('%04d-%02d-%02d', $p[0], $p[1], $p[2]) : null;
            }
        }
        $display = static fn (?array $p): ?string => $p === null ? null
            : sprintf('%02d/%02d/%04d', $p[2], $p[1], $p[0]) . ($mode === 'datetime' ? sprintf(' - %02d:%02d', $p[3], $p[4]) : '');
        $native = static fn (?array $p): ?string => $p === null ? null
            : sprintf('%04d-%02d-%02d', $p[0], $p[1], $p[2]) . ($mode === 'datetime' ? sprintf('T%02d:%02d', $p[3], $p[4]) : '');
        // v0.60.0 (datetime-picker@2): the native input's domain = the site bounds; without a max, the last date the kit can
        // represent (never printed on the host) — no implicit min, no 2000–2099 window
        $nmin = $native($min);
        $nmax = $native($max) ?? ($mode === 'datetime' ? '9999-12-31T23:59' : '9999-12-31');

        $taken = [];
        $html = '<td-datetime-picker' . Td::ownAttrs([
            'data-td-ssr' => Td::SSR_DATETIME_PICKER,
            'id' => $id,
            'class' => ltrim(Td::classTokens($o['class'] ?? null)) ?: null,
            'name' => $name !== '' ? $name : null,
            'mode' => $mode,
            'value' => $display($v),
            'label' => $label !== '' ? $label : null,
            'placeholder' => $placeholder,
            'min' => $native($min),
            'max' => $native($max),
            'minute-step' => $step !== null ? (string) $step : null,
            'form-value-format' => $fmt,
            'open-at' => $openAt,
            'required' => $required,
            'disabled' => $disabled,
            'helper-text' => $help,
            'error-text' => $error,
            'aria-label' => $aria,
            'clearable' => $clearable,
            'editable' => $editable,
            'full-width' => !empty($o['full_width']), // K-DSU-13: the host fills its flex row / grid cell (CSS only)
        ], $taken);
        $extra = is_array($o['attrs'] ?? null) ? $o['attrs'] : [];
        $taken = td__reserve(['id', 'class', 'name', 'mode', 'value', 'label', 'placeholder', 'min', 'max', 'minute-step',
            'form-value-format', 'open-at', 'required', 'disabled', 'helper-text', 'error-text', 'aria-label', 'clearable', 'editable', 'full-width'], $extra, $taken);
        $html .= Td::attrs($extra, $taken) . '>';

        $text = $display($v) ?? ($placeholder ?? ($mode === 'datetime' ? Td::DTP_LABELS['placeholder'] : Td::DTP_LABELS['placeholderDate']));
        return $html . '<div class="td-dtp' . ($clearable ? ' td-dtp--clearable' : '') . '" data-state="closed">'
            . ($label !== '' ? '<label class="td-field__label" id="' . $hid . '-label" for="' . $hid . '-native">' . Td::e($label)
                . ($required ? '<span class="td-field__required" aria-hidden="true"> *</span>' : '') . '</label>' : '')
            . '<input class="td-dtp__native" type="' . ($mode === 'datetime' ? 'datetime-local' : 'date') . '" id="' . $hid . '-native"'
            . ($name !== '' ? ' name="' . Td::e($name) . '"' : '')
            . ($v !== null ? ' value="' . Td::e($native($v)) . '"' : '')
            . ($nmin !== null ? ' min="' . Td::e($nmin) . '"' : '')
            . ($nmax !== null ? ' max="' . Td::e($nmax) . '"' : '')
            . ($mode === 'datetime' && $step !== null ? ' step="' . ($step * 60) . '"' : '')
            . ($required ? ' required' : '')
            . ($disabled ? ' disabled' : '')
            . ($label === '' && $aria !== null ? ' aria-label="' . Td::e($aria) . '"' : '')
            . ($error !== null ? ' aria-invalid="true" aria-describedby="' . $hid . '-error"' : '')
            . ($help !== null && $error === null ? ' aria-describedby="' . $hid . '-note"' : '') . '>'
            . '<button type="button" class="td-dtp__trigger" id="' . $hid . '-trigger" role="combobox" aria-haspopup="dialog" aria-expanded="false"'
            . ($required ? ' aria-required="true"' : '') . ($disabled ? ' disabled' : '') . '>'
            . '<span class="td-dtp__value"' . ($v === null ? ' data-placeholder' : '') . '>' . Td::e($text) . '</span>'
            . '<span class="td-dtp__icon" data-td-icon="calendar" aria-hidden="true"></span></button>'
            . ($clearable ? '<button type="button" class="td-dtp__clear" aria-label="' . Td::e(Td::DTP_LABELS['clear']) . '"'
                . ($v === null || $required || $disabled ? ' hidden' : '') . '><span class="td-dtp__clear-icon" data-td-icon="close"'
                . ' data-td-icon-size="s" aria-hidden="true"></span></button>' : '')
            . '</div>'
            . td__helper_note($help, $hid, $error !== null)
            . ($error !== null ? '<span class="td-field-error" id="' . $hid . '-error" data-for="' . $hid . '">' . Td::e($error) . '</span>' : '')
            . '</td-datetime-picker>';
    }

    /**
     * v0.56.0: one DATE field (no time) — td_datetime_picker() with `mode` forced to `date` (whatever the
     * options say). Submits `yyyy-mm-dd` with or without JS (form_value_format iso / db).
     */
    function td_date(string $name, ?string $value = null, array $o = []): string
    {
        $o['mode'] = 'date';
        return td_datetime_picker($name, $value, $o);
    }

    /**
     * @internal v0.40.0 the `required` table of <td-datetime-range> (src/utils/date-presets.js requiredParts, parity
     * REQUIRED_CASES): null / false → none; true → both (bare); a string trimmed + lower-cased: '' / required / true /
     * both → both; start / end → that side; anything else → both (the safer reading).
     * @return array{attr: string|bool|null, parts: array<int,string>}
     */
    function td__dtr_required(mixed $v): array
    {
        if ($v === null || $v === false) {
            return ['attr' => null, 'parts' => []];
        }
        $s = is_string($v) ? strtolower(trim($v)) : '';
        if ($s === 'start' || $s === 'end') {
            return ['attr' => $s, 'parts' => [$s]];
        }
        return ['attr' => true, 'parts' => ['start', 'end']];
    }

    /**
     * @internal v0.40.0 a range value / bound → [y, m, d, h, i] or null: `dd/mm/yyyy[ - hh:mm]`, `yyyy-mm-dd`,
     * `yyyy-mm-dd[T| ]hh:mm[:ss]`. A real calendar date (years 1–9999), hour 0–23, minute 0–59. Date mode drops the time;
     * datetime mode gives a date-only start (or min) 00:00 and a date-only end (or max) 23:59 (like parseBound).
     * @return array{0:int,1:int,2:int,3:int,4:int}|null
     */
    function td__dtr_parts(string $v, string $mode, string $side): ?array
    {
        $v = trim($v);
        if (preg_match('/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s*-\s*(\d{1,2}):(\d{1,2}))?$/', $v, $m)) {
            [$y, $mo, $d] = [(int) $m[3], (int) $m[2], (int) $m[1]];
            $t = isset($m[4]) && $m[4] !== '' ? [(int) $m[4], (int) $m[5]] : null;
        } elseif (preg_match('/^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::([0-5]\d))?)?$/', $v, $m)) {
            [$y, $mo, $d] = [(int) $m[1], (int) $m[2], (int) $m[3]];
            $t = isset($m[4]) && $m[4] !== '' ? [(int) $m[4], (int) $m[5]] : null;
        } else {
            return null;
        }
        if ($y < 1 || $y > 9999 || !checkdate($mo, $d, $y)) {
            return null;
        }
        if ($t !== null && ($t[0] > 23 || $t[1] > 59)) {
            return null;
        }
        if ($mode !== 'datetime') {
            return [$y, $mo, $d, 0, 0];
        }
        return [$y, $mo, $d, ...($t ?? ($side === 'end' ? [23, 59] : [0, 0]))];
    }

    /**
     * @internal v0.38.0 a scanned value as <td-scan-input> keeps it (src/utils/scan-burst.js normalizeScan, parity
     * SCAN_NORMALIZE_CASES): C0 / C1 controls stripped (the GS1 \x1D too), JS-whitespace trimmed, at most $max code
     * points (then trimmed at the end again). Invalid UTF-8 → ''.
     */
    function td__scan_value(string $v, int $max = 128): string
    {
        if (!preg_match('//u', $v)) {
            return '';
        }
        $ws = '[' . Td::JS_WS . ']';
        $s = (string) preg_replace('/[\x{0}-\x{1F}\x{7F}-\x{9F}]/u', '', $v);
        $s = (string) preg_replace('/^' . $ws . '+|' . $ws . '+$/u', '', $s);
        $cut = td__utf8_prefix($s, $max);
        return $cut === $s ? $s : (string) preg_replace('/' . $ws . '+$/u', '', $cut);
    }

    /**
     * @internal v0.38.0 `values` of td_scan_input (= normalizeValues): strings / integers normalised, empty and duplicate
     * values dropped (first kept), at most 1000. Anything else → [].
     * @return array<int,string>
     */
    function td__scan_values(mixed $list): array
    {
        if (!is_array($list)) {
            return [];
        }
        $out = [];
        $seen = [];
        foreach (array_slice(array_values($list), 0, 4000) as $raw) {
            if (!is_string($raw) && !is_int($raw)) {
                continue;
            }
            $v = td__scan_value((string) $raw);
            if ($v === '' || isset($seen[$v])) {
                continue;
            }
            $seen[$v] = true;
            $out[] = $v;
            if (count($out) >= 1000) {
                break;
            }
        }
        return $out;
    }

    /**
     * v0.39.0 active filter chips (contract filter-chips@1, CHANGELOG v0.39.0) — ALWAYS the element
     * `<td-filter-chips data-td-ssr="filter-chips@1">` + the exact tree <td-filter-chips> builds, hydrated IN PLACE by
     * `@dazzxq/td-components/filter-chips`: `div.td-filter-chips[role=group][aria-label]` > `ul.td-filter-chips__list`
     * > one `li.td-filter-chips__item[data-id][data-key][data-removable]` per item = `span.td-filter-chips__label` +
     * `span.td-filter-chips__sep` (": ", aria-hidden) + `span.td-filter-chips__value` + the × (`aria-label` "Bỏ lọc
     * {label}: {value}"): `a.td-filter-chips__remove[href]` when the item has a safe `href` (the URL WITHOUT that filter,
     * computed by the server — works without JS), else `button[data-td-js-only]` (hidden until the module loads, no dead
     * control); no × when `removable` is false. "Xoá tất cả" (≥ 2 removable chips): `a[href=clear_href]` or a JS-only
     * button. Then the live region. No items → the host is `hidden`.
     * $items: list of ['key' => …, 'value' => …, 'label'?, 'id'?, 'removable'?, 'href'?] — key / value / label / id are
     * strings or numbers (cast; anything else, e.g. an ARRAY value → the item is dropped + one E_USER_WARNING: one item per
     * value, same key, different id), control characters removed, cut to 200 / 500 / 200 / 200 code points (key / value /
     * label / id); label and id default to the key; a duplicate id gets `-2`, `-3`… (= src/utils/filter-chips-model.js).
     * `href` / `clear_href`: Td::safeUrl(), then http(s) or relative only (mailto: / tel: refused) — refused → no link.
     * Options: label (group name; default "Bộ lọc đang áp dụng"), clear_href, empty_focus (id of the element that gets
     * focus when the last chip is removed, e.g. the search box), id, class, attrs (host: allowlisted + aria-* / data-*;
     * owned names and data-td-* reserved).
     */
    function td_filter_chips(array $items, array $o = []): string
    {
        $L = Td::FILTER_CHIPS_LABELS;
        $list = td__filter_items($items);
        $label = td__str($o['label'] ?? null);
        $clear = td__filter_href($o['clear_href'] ?? null);
        $taken = [];
        $html = '<td-filter-chips' . Td::ownAttrs([
            'data-td-ssr' => Td::SSR_FILTER_CHIPS,
            'id' => td__str($o['id'] ?? null),
            'class' => ltrim(Td::classTokens($o['class'] ?? null)) ?: null,
            'label' => $label,
            'clear-href' => $clear,
            'empty-focus' => td__str($o['empty_focus'] ?? null),
            'hidden' => !$list,
        ], $taken);
        $extra = is_array($o['attrs'] ?? null) ? $o['attrs'] : [];
        $taken = td__reserve(['id', 'class', 'label', 'clear-href', 'empty-focus', 'hidden'], $extra, $taken);
        $html .= Td::attrs($extra, $taken) . '>'
            . '<div class="td-filter-chips" role="group" aria-label="' . Td::e($label ?? $L['group']) . '">'
            . '<ul class="td-filter-chips__list" role="list">';
        $icon = '<span class="td-filter-chips__icon" data-td-icon="close" data-td-icon-size="14" aria-hidden="true">'
            . Td::icon('close', 14) . '</span>';
        $removable = 0;
        foreach ($list as $it) {
            $html .= '<li class="td-filter-chips__item" data-id="' . Td::e($it['id']) . '" data-key="' . Td::e($it['key'])
                . '" data-removable="' . ($it['removable'] ? 'true' : 'false') . '">'
                . '<span class="td-filter-chips__label">' . Td::e($it['label']) . '</span>'
                . '<span class="td-filter-chips__sep" aria-hidden="true">: </span>'
                . '<span class="td-filter-chips__value">' . Td::e($it['value']) . '</span>';
            if ($it['removable']) {
                $removable++;
                $name = Td::e(strtr($L['remove'], ['{label}' => $it['label'], '{value}' => $it['value']]));
                $html .= $it['href'] !== null
                    ? '<a class="td-filter-chips__remove" href="' . Td::e($it['href']) . '" aria-label="' . $name . '">' . $icon . '</a>'
                    : '<button type="button" class="td-filter-chips__remove" data-td-js-only aria-label="' . $name . '">' . $icon . '</button>';
            }
            $html .= '</li>';
        }
        $html .= '</ul>';
        if ($removable >= 2) {
            $html .= $clear !== null
                ? '<a class="td-btn td-btn--ghost td-btn--sm td-filter-chips__clear" href="' . Td::e($clear) . '">' . Td::e($L['clearAll']) . '</a>'
                : '<button type="button" class="td-btn td-btn--ghost td-btn--sm td-filter-chips__clear" data-td-js-only>' . Td::e($L['clearAll']) . '</button>';
        }
        return $html . '</div><p class="td-sr-only" role="status"></p></td-filter-chips>';
    }

    /**
     * @internal td_filter_chips items → [['id','key','label','value','removable','href'(?string)]] (= normalizeItems() of
     * src/utils/filter-chips-model.js). Bounded (review SEC-1): at most 200 chips and 800 inspected entries (the rest
     * never looked at + ONE E_USER_WARNING), dropped items → ONE E_USER_WARNING per call, a per-base suffix counter for duplicate ids.
     */
    function td__filter_items(array $items): array
    {
        $out = [];
        $used = [];
        $next = [];
        $dropped = 0;
        $capped = false;
        $seen = 0;
        foreach ($items as $raw) {
            // review SEC-1 round 2: at most 800 entries are INSPECTED (valid or not), at most 200 chips kept
            if (count($out) >= 200 || $seen >= 800) {
                $capped = true;
                break;
            }
            $seen++;
            if (!is_array($raw)) {
                $dropped++;
                continue;
            }
            $key = td__filter_text($raw['key'] ?? null, 200);
            $value = td__filter_text($raw['value'] ?? null, 500);
            $label = ($raw['label'] ?? null) === null ? $key : td__filter_text($raw['label'], 200);
            $id0 = ($raw['id'] ?? null) === null ? $key : td__filter_text($raw['id'], 200);
            if ($key === null || $key === '' || $value === null || $label === null || $id0 === null) {
                $dropped++;
                continue;
            }
            $base = $id0 !== '' ? $id0 : $key;
            $id = $base;
            if (isset($used['k' . $id])) {
                $n = $next['k' . $base] ?? 2;
                while (isset($used['k' . $base . '-' . $n])) {
                    $n++;
                }
                $id = $base . '-' . $n;
                $next['k' . $base] = $n + 1;
            }
            $used['k' . $id] = true;
            $removable = ($raw['removable'] ?? true) !== false;
            $href = $removable && isset($raw['href']) ? td__filter_href($raw['href']) : null;
            $out[] = ['id' => $id, 'key' => $key, 'label' => $label !== '' ? $label : $key, 'value' => $value,
                'removable' => $removable, 'href' => $href];
        }
        if ($dropped) {
            trigger_error("td_filter_chips: $dropped item(s) dropped — key / value / label / id must be strings or numbers (one item per value)", E_USER_WARNING);
        }
        if ($capped) {
            trigger_error('td_filter_chips: too many items — at most 200 chips (800 entries inspected) are printed', E_USER_WARNING);
        }
        return $out;
    }

    /**
     * @internal A chip link (review SEC-2): Td::safeUrl(), then RELATIVE only — no scheme, no protocol-relative `//`, no
     * backslash (PHP cannot know the page origin; the JS side keeps same-origin URLs). ≤ 8192 bytes. Else null.
     */
    function td__filter_href(mixed $v): ?string
    {
        if (!is_string($v) || strlen($v) > 32768) {
            return null;
        }
        $u = Td::safeUrl($v);
        if ($u === '' || strlen($u) > 8192 || str_contains($u, '\\') || str_starts_with($u, '//')
            || preg_match('/^[A-Za-z][A-Za-z0-9+.\-]*:/', $u)) {
            return null;
        }
        return $u;
    }

    /**
     * @internal A chip field: string or finite number (cast like JavaScript String(n) — td__js_number) → bounded to 4 ×
     * $max bytes (a cut UTF-8 sequence trimmed), control characters removed, first $max code points; else null.
     */
    function td__filter_text(mixed $v, int $max): ?string
    {
        if (is_int($v)) {
            $v = (string) $v;
        } elseif (is_float($v) && is_finite($v)) {
            $v = td__js_number($v);
        } elseif (!is_string($v)) {
            return null;
        }
        if (strlen($v) > $max * 4) {
            $v = substr($v, 0, $max * 4);
            for ($i = 0; $i < 3 && preg_match('//u', $v) !== 1; $i++) {
                $v = substr($v, 0, -1); // a multi-byte character cut by the bound
            }
        }
        $clean = preg_replace('/[\x{0}-\x{1F}\x{7F}-\x{9F}]/u', '', $v);
        return $clean === null ? null : td__utf8_prefix($clean, $max);
    }

    /**
     * @internal ECMAScript Number::toString(x) for a finite float (review ISSUE-2): -0 → "0", shortest round-trip digits
     * (serialize_precision -1), plain notation for 1e-7 < |x| < 1e21, else "de+n" / "d.ddde-n".
     */
    function td__js_number(float $f): string
    {
        if ($f == 0.0) {
            return '0';
        }
        $old = ini_set('serialize_precision', '-1');
        $r = var_export(abs($f), true);
        if ($old !== false) {
            ini_set('serialize_precision', $old);
        }
        if (!preg_match('/^(\d+)(?:\.(\d+))?(?:E([+-]\d+))?$/i', $r, $m)) {
            return (string) $f;
        }
        $digits = $m[1] . ($m[2] ?? '');
        $n = strlen($m[1]) + (int) ($m[3] ?? 0);
        $trimmed = ltrim($digits, '0');
        $n -= strlen($digits) - strlen($trimmed);
        $digits = rtrim($trimmed, '0');
        $k = strlen($digits);
        if ($k <= $n && $n <= 21) {
            $s = $digits . str_repeat('0', $n - $k);
        } elseif (0 < $n && $n <= 21) {
            $s = substr($digits, 0, $n) . '.' . substr($digits, $n);
        } elseif (-6 < $n && $n <= 0) {
            $s = '0.' . str_repeat('0', -$n) . $digits;
        } else {
            $e = $n - 1;
            $s = $digits[0] . ($k > 1 ? '.' . substr($digits, 1) : '') . 'e' . ($e < 0 ? '-' : '+') . abs($e);
        }
        return ($f < 0 ? '-' : '') . $s;
    }

    /**
     * @internal First $max code points of a UTF-8 string with PCRE (no mbstring: plain PHP ≥ 8.0); invalid UTF-8 → ''.
     */
    function td__utf8_prefix(string $s, int $max): string
    {
        return preg_match('/^.{0,' . $max . '}/su', $s, $m) === 1 ? $m[0] : '';
    }

    // --- K-DSU-24 td_tabs: the server-printed row of <td-tabs> ---------------------------------------------

    /**
     * K-DSU-24 tabs row — the element `<td-tabs>` + the tablist it builds from `tabs` (class `td-tabs` > `span.td-tabs__indicator`
     * + one `button.td-tabs__tab[role=tab]` per tab: optional icon, `span.td-tabs__label[data-label]`, optional count
     * `span.td-tabs__count[data-tone]` with the hidden `, ` separator), so the row has its final height and place before the
     * module loads (no layout shift; the indicator stays hidden until JS sets `data-state="ready"`). It is the markup of
     * td-tabs' tablist mode only (no `href` / `panel`: those are JS). td-tabs does NOT read this row: the site still assigns
     * `el.tabs = [...]` (and listens to `tab-change`), and td-tabs then renders the same row from that data.
     * $tabs: list of ['id' => string|int, 'label' => text, 'count'? (finite number or non-blank string, as written),
     * 'tone'? (neutral | info | success | warning | danger), 'count_label'? (screen-reader text of the count), 'count_style'?
     * ('dot' = a dot, no number seen; anything else = the pill), 'icon'? (registry name; unknown → none), 'disabled'? (=== true),
     * 'disabled_reason'? (the title)]. Strings are cut (id 100, label 120, count 40, count_label 120, reason 200 code points)
     * and lose control characters; a tab without an id or a duplicate id is dropped + ONE E_USER_WARNING; at most 50 tabs.
     * Options: active (id of the selected tab; else the first enabled; none when all are disabled), size (sm | md), layout
     * (fit | equal), label (tablist name; default "Các thẻ"), activation (auto), id, class, attrs (host: allowlist + aria-* /
     * data-*; owned names and data-td-* reserved).
     */
    function td_tabs(array $tabs, array $o = []): string
    {
        $list = td__tabs_items($tabs);
        $size = ($o['size'] ?? null) === 'sm' ? 'sm' : 'md';
        $fit = ($o['layout'] ?? null) === 'fit';
        $label = td__str($o['label'] ?? null);
        $name = $label !== null && td__js_trim($label) !== '' ? td__js_trim($label) : Td::TABS_NAME;
        $hostId = td__str($o['id'] ?? null);
        $selected = null;
        $want = td__str($o['active'] ?? null);
        foreach ($list as $t) {
            if ($want !== null && !$t['disabled'] && $t['id'] === $want) {
                $selected = $t['id'];
                break;
            }
        }
        if ($selected === null) {
            foreach ($list as $t) {
                if (!$t['disabled']) {
                    $selected = $t['id'];
                    break;
                }
            }
        }
        $taken = [];
        $html = '<td-tabs' . Td::ownAttrs([
            'id' => $hostId,
            'class' => ltrim(Td::classTokens($o['class'] ?? null)) ?: null,
            'size' => $size === 'sm' ? 'sm' : null,
            'layout' => $fit ? 'fit' : null,
            'active-tab' => $selected,
            'activation' => ($o['activation'] ?? null) === 'auto' ? 'auto' : null,
            'aria-label' => $name,
        ], $taken);
        $extra = is_array($o['attrs'] ?? null) ? $o['attrs'] : [];
        $taken = td__reserve(['id', 'class', 'size', 'layout', 'active-tab', 'activation', 'aria-label'], $extra, $taken);
        $html .= Td::attrs($extra, $taken) . '>';
        // the tablist's name = _applyName(): a non-blank host `aria-labelledby` (from attrs) replaces the aria-label
        $by = '';
        foreach ($extra as $k => $v) {
            // the FIRST entry Td::attrs() prints on the host (null / false / non-scalar are skipped there; `true` is a bare attribute = blank)
            if (strtolower((string) $k) === 'aria-labelledby' && $v !== null && $v !== false && is_scalar($v)) {
                $by = $v === true ? '' : td__js_trim((string) $v);
                break;
            }
        }
        $nameAttr = $by !== '' ? 'aria-labelledby="' . Td::e($by) . '"' : 'aria-label="' . Td::e($name) . '"';
        $cls = 'td-tabs td-tabs--' . $size . ($fit ? ' td-tabs--fit' : '');
        if (!$list) {
            return $html . '<div class="' . $cls . '" data-state="empty"></div></td-tabs>';
        }
        $html .= '<div class="' . $cls . '" role="tablist" ' . $nameAttr . '>'
            . '<span class="td-tabs__indicator" aria-hidden="true"></span>';
        foreach ($list as $i => $t) {
            $isSel = $t['id'] === $selected;
            // no tab selected (all locked): the first tab stays the one Tab stop (= td-tabs)
            $stop = $isSel || ($selected === null && $i === 0);
            $html .= '<button type="button" role="tab" class="td-tabs__tab"'
                . ($hostId !== null ? ' id="' . Td::e($hostId . '-tab-' . $i) . '"' : '')
                . ' data-tab-id="' . Td::e($t['id']) . '" aria-selected="' . ($isSel ? 'true' : 'false') . '" tabindex="' . ($stop ? '0' : '-1') . '"'
                . ($t['disabled'] ? ' aria-disabled="true"' . ($t['reason'] !== '' ? ' title="' . Td::e($t['reason']) . '"' : '') : '')
                . '>'
                . ($t['icon'] !== '' ? '<span class="td-tabs__icon" data-td-icon="' . Td::e($t['icon']) . '" data-td-icon-size="s" aria-hidden="true">' . Td::icon($t['icon'], 's') . '</span>' : '')
                . '<span class="td-tabs__label" data-label="' . Td::e($t['label']) . '">' . Td::e($t['label']) . '</span>'
                . td__tabs_count($t) . '</button>';
        }
        return $html . '</div></td-tabs>';
    }

    /**
     * @internal td_tabs tabs → [['id','label','icon','count','tone','count_label','count_style','disabled','reason']] (= _assign() of
     * src/display/td-tabs.js, tablist mode): ≤ 50 tabs, ≤ 200 entries inspected, one E_USER_WARNING per kind.
     */
    function td__tabs_items(array $tabs): array
    {
        $out = [];
        $used = [];
        $dropped = 0;
        $dup = 0;
        $capped = false;
        $seen = 0;
        foreach ($tabs as $raw) {
            if (count($out) >= 50 || $seen >= 200) {
                $capped = true;
                break;
            }
            $seen++;
            // an id is a string or an int (a float / bool / array id is no id)
            $id = is_array($raw) && (is_string($raw['id'] ?? null) || is_int($raw['id'] ?? null)) ? td__filter_text($raw['id'], 100) : null;
            if ($id === null || $id === '') {
                $dropped++;
                continue;
            }
            if (isset($used['k' . $id])) {
                $dup++;
                continue;
            }
            $used['k' . $id] = true;
            $count = td__filter_text($raw['count'] ?? null, 40) ?? '';
            if (td__js_trim($count) === '') {
                $count = '';
            }
            $tone = $raw['tone'] ?? null;
            $cl = $count !== '' ? td__tabs_text($raw['count_label'] ?? null, 120) : '';
            $icon = is_string($raw['icon'] ?? null) ? td__js_trim($raw['icon']) : '';
            $disabled = ($raw['disabled'] ?? null) === true;
            $out[] = [
                'id' => $id,
                'label' => td__filter_text($raw['label'] ?? null, 120) ?? '',
                'icon' => $icon !== '' && strlen($icon) <= 64 && Td::icon($icon, 's') !== '' ? $icon : '',
                'count' => $count,
                // a tone and a style only mean something with a count (= td-tabs)
                'tone' => $count !== '' && in_array($tone, ['info', 'success', 'warning', 'danger'], true) ? $tone : 'neutral',
                'count_label' => $cl,
                'count_style' => $count !== '' && ($raw['count_style'] ?? null) === 'dot' ? 'dot' : '',
                'disabled' => $disabled,
                'reason' => $disabled ? td__tabs_text($raw['disabled_reason'] ?? null, 200) : '',
            ];
        }
        if ($dropped) {
            trigger_error("td_tabs: $dropped tab(s) dropped — every tab needs an id", E_USER_WARNING);
        }
        if ($dup) {
            trigger_error("td_tabs: $dup tab(s) dropped — duplicate id", E_USER_WARNING);
        }
        if ($capped) {
            trigger_error('td_tabs: too many tabs — at most 50 are printed', E_USER_WARNING);
        }
        return $out;
    }

    /** @internal td_tabs text option (count_label / disabled_reason): a STRING only, trimmed like JavaScript, then cut to $max code points. */
    function td__tabs_text(mixed $v, int $max): string
    {
        return is_string($v) ? td__utf8_prefix(td__js_trim(td__filter_text($v, $max * 2) ?? ''), $max) : '';
    }

    /** @internal td_tabs count of one tab (= _countMarkup() of src/display/td-tabs.js): '' without a count. */
    function td__tabs_count(array $t): string
    {
        if ($t['count'] === '') {
            return '';
        }
        $dot = $t['count_style'] === 'dot';
        $html = '<span class="td-tabs__count" data-tone="' . $t['tone'] . '"' . ($dot ? ' data-count-style="dot"' : '')
            . '><span class="td-tabs__count-sep">, </span>';
        if ($dot) { // no number is drawn: the clipped text is the accessible name's part
            return $html . '<span class="td-tabs__count-sr">' . Td::e($t['count_label'] !== '' ? $t['count_label'] : $t['count']) . '</span></span>';
        }
        if ($t['count_label'] === '') {
            return $html . Td::e($t['count']) . '</span>';
        }
        return $html . '<span aria-hidden="true">' . Td::e($t['count']) . '</span>'
            . '<span class="td-tabs__count-sr">' . Td::e($t['count_label']) . '</span></span>';
    }

    // --- v0.45.0 td_steps / td_timeline (CHANGELOG v0.45.0) ------------------------------------------------

    /**
     * v0.45.0 multi-step progress (contract steps@1, CHANGELOG v0.45.0) — ALWAYS the element
     * `<td-steps data-td-ssr="steps@1">` + the exact tree <td-steps> builds, hydrated IN PLACE by
     * `@dazzxq/td-components/steps`: `div.td-steps[role=group][aria-label]` (navigation none) | `nav.td-steps[aria-label]`
     * > `ol.td-steps__list[role=list]` > `li.td-steps__item[data-key][data-state][data-disabled?]` > the step
     * (`span` | `a[href]` | `span[data-td-js-step]` = a clickable step without href, made a button by the hydrate — no dead
     * control without JS; `aria-current="step"` on the current step) > marker (number or ✓ / ! icon), label, state text
     * for screen readers, description; then `p.td-steps__summary[aria-hidden]` (compact line). No steps → host `hidden`.
     * $steps: list of ['label' => …, 'key'?, 'description'?, 'state'? (done|current|error|upcoming), 'href'?, 'disabled'?]
     * — same normalisation as src/utils/steps-model.js (label ≤ 120 / description ≤ 300 / key ≤ 100 code points, control
     * characters removed, key default = position from 1, duplicate key → -2, at most 20 steps; a step without a label is
     * dropped + one E_USER_WARNING). States: ONE precedence rule (QĐ S2, = deriveStates()); conflicts → one
     * E_USER_WARNING listing the codes (current-unmatched, extra-current, anchor-state, complete-current).
     * Options: current (key), complete (bool), orientation (vertical), narrow (vertical), navigation (back | all), label,
     * id, class, attrs (host: allowlisted + aria-* / data-*; owned names and data-td-* reserved).
     */
    function td_steps(array $steps, array $o = []): string
    {
        $L = Td::STEPS_LABELS;
        $list = td__steps_items($steps);
        $current = td__str($o['current'] ?? null);
        $complete = !empty($o['complete']);
        $nav = in_array($o['navigation'] ?? null, ['back', 'all'], true) ? (string) $o['navigation'] : 'none';
        $label = td__str($o['label'] ?? null);
        $d = td__steps_states($list, $current, $complete);
        if ($d['warnings']) {
            trigger_error('td_steps: ' . implode(', ', $d['warnings']) . ' — see docs/components/steps.md (state precedence)', E_USER_WARNING);
        }
        $taken = [];
        $html = '<td-steps' . Td::ownAttrs([
            'data-td-ssr' => Td::SSR_STEPS,
            'id' => td__str($o['id'] ?? null),
            'class' => ltrim(Td::classTokens($o['class'] ?? null)) ?: null,
            'current' => $current,
            'complete' => $complete,
            'orientation' => ($o['orientation'] ?? null) === 'vertical' ? 'vertical' : null,
            'narrow' => ($o['narrow'] ?? null) === 'vertical' ? 'vertical' : null,
            'navigation' => $nav !== 'none' ? $nav : null,
            'label' => $label,
            'hidden' => !$list,
        ], $taken);
        $extra = is_array($o['attrs'] ?? null) ? $o['attrs'] : [];
        $taken = td__reserve(['id', 'class', 'current', 'complete', 'orientation', 'narrow', 'navigation', 'label', 'hidden'], $extra, $taken);
        $aria = td__js_trim($label ?? '');
        $aria = $aria !== '' ? $aria : $L['group'];
        $html .= Td::attrs($extra, $taken) . '>'
            . ($nav === 'none' ? '<div class="td-steps" role="group" aria-label="' . Td::e($aria) . '">' : '<nav class="td-steps" aria-label="' . Td::e($aria) . '">')
            . '<ol class="td-steps__list" role="list">';
        foreach ($list as $i => $s) {
            $state = $d['states'][$i];
            $click = td__steps_clickable($state, $i, $d['anchor'], $complete, $nav, $s['disabled']);
            $cur = $i === $d['anchor'] ? ' aria-current="step"' : '';
            if ($click && $s['href'] !== null) {
                $open = '<a class="td-steps__step" href="' . Td::e($s['href']) . '"' . $cur . '>';
                $close = '</a>';
            } else {
                $open = '<span class="td-steps__step"' . ($click ? ' data-td-js-step' : '') . $cur . '>';
                $close = '</span>';
            }
            $marker = $state === 'done' || $state === 'error'
                ? '<span class="td-steps__icon" data-td-icon="' . ($state === 'done' ? 'check' : 'error') . '">' . Td::icon($state === 'done' ? 'check' : 'error') . '</span>'
                : (string) ($i + 1);
            $html .= '<li class="td-steps__item" data-key="' . Td::e($s['key']) . '" data-state="' . $state . '"' . ($s['disabled'] ? ' data-disabled' : '') . '>'
                . $open . '<span class="td-steps__marker" aria-hidden="true">' . $marker . '</span>'
                . '<span class="td-steps__label">' . Td::e($s['label']) . '</span>'
                . '<span class="td-sr-only">' . ($state === 'current' ? '' : Td::e($L[$state])) . '</span>'
                . ($s['description'] !== '' ? '<span class="td-steps__desc">' . Td::e($s['description']) . '</span>' : '')
                . $close . '</li>';
        }
        $html .= '</ol>';
        if ($list) {
            $html .= '<p class="td-steps__summary" aria-hidden="true">'
                . Td::e(td__steps_summary($d['anchor'], count($list), $complete, $L, $d['anchor'] >= 0 ? $list[$d['anchor']]['label'] : '')) . '</p>';
        }
        return $html . ($nav === 'none' ? '</div>' : '</nav>') . '</td-steps>';
    }

    /**
     * @internal td_steps steps → [['key','label','description','state'(?string),'href'(?string),'disabled']] (=
     * normalizeSteps() of src/utils/steps-model.js): ≤ 20 steps, ≤ 80 entries inspected, one E_USER_WARNING per kind.
     */
    function td__steps_items(array $steps): array
    {
        $out = [];
        $used = [];
        $next = [];
        $dropped = 0;
        $renamed = 0;
        $capped = false;
        $seen = 0;
        foreach ($steps as $raw) {
            if (count($out) >= 20 || $seen >= 80) {
                $capped = true;
                break;
            }
            $seen++;
            if (!is_array($raw)) {
                $dropped++;
                continue;
            }
            $label = td__filter_text($raw['label'] ?? null, 120);
            if ($label === null || td__js_trim($label) === '') {
                $dropped++;
                continue;
            }
            $desc = ($raw['description'] ?? null) === null ? '' : (td__filter_text($raw['description'], 300) ?? '');
            $k = ($raw['key'] ?? null) === null ? null : td__filter_text($raw['key'], 100);
            $base = $k !== null && $k !== '' ? $k : (string) (count($out) + 1);
            $key = $base;
            if (isset($used['k' . $key])) {
                $n = $next['k' . $base] ?? 2;
                while (isset($used['k' . $base . '-' . $n])) {
                    $n++;
                }
                $key = $base . '-' . $n;
                $next['k' . $base] = $n + 1;
                $renamed++;
            }
            $used['k' . $key] = true;
            $state = $raw['state'] ?? null;
            $out[] = ['key' => $key, 'label' => $label, 'description' => $desc,
                'state' => in_array($state, ['done', 'current', 'error', 'upcoming'], true) ? $state : null,
                'href' => isset($raw['href']) ? td__filter_href($raw['href']) : null,
                'disabled' => ($raw['disabled'] ?? null) === true];
        }
        if ($dropped) {
            trigger_error("td_steps: $dropped step(s) dropped — every step needs a non-empty text label", E_USER_WARNING);
        }
        if ($capped) {
            trigger_error('td_steps: too many steps — at most 20 are printed', E_USER_WARNING);
        }
        if ($renamed) {
            trigger_error('td_steps: duplicate step key — renamed with a -2, -3 … suffix', E_USER_WARNING);
        }
        return $out;
    }

    /**
     * @internal QĐ S2 — the single precedence rule (= deriveStates() of src/utils/steps-model.js; parity STATE_CASES):
     * ['anchor' => int (-1 none), 'states' => string[], 'warnings' => string[]].
     */
    function td__steps_states(array $list, ?string $current, bool $complete): array
    {
        if (!$list) {
            return ['anchor' => -1, 'states' => [], 'warnings' => []];
        }
        $warn = [];
        $explicit = [];
        foreach ($list as $i => $s) {
            if ($s['state'] === 'current') {
                $explicit[] = $i;
            }
        }
        $anchor = -1;
        $has = $current !== null && $current !== '';
        if ($complete) {
            if ($has || $explicit) {
                $warn['complete-current'] = true;
            }
        } else {
            if ($has) {
                foreach ($list as $i => $s) {
                    if ($s['key'] === $current) {
                        $anchor = $i;
                        break;
                    }
                }
                if ($anchor < 0) {
                    $warn['current-unmatched'] = true;
                }
            }
            if ($anchor < 0 && $explicit) {
                $anchor = $explicit[0];
            }
            foreach ($explicit as $i) {
                if ($i !== $anchor) {
                    $warn['extra-current'] = true;
                }
            }
            if ($anchor >= 0 && in_array($list[$anchor]['state'], ['done', 'upcoming'], true)) {
                $warn['anchor-state'] = true;
            }
        }
        $states = [];
        foreach ($list as $i => $s) {
            if ($i === $anchor) {
                $states[] = $s['state'] === 'error' ? 'error' : 'current';
            } elseif (in_array($s['state'], ['done', 'error', 'upcoming'], true)) {
                $states[] = $s['state'];
            } elseif ($anchor >= 0) {
                $states[] = $i < $anchor ? 'done' : 'upcoming';
            } else {
                $states[] = $complete ? 'done' : 'upcoming';
            }
        }
        $codes = array_values(array_filter(['current-unmatched', 'extra-current', 'anchor-state', 'complete-current'], fn ($c) => isset($warn[$c])));
        return ['anchor' => $anchor, 'states' => $states, 'warnings' => $codes];
    }

    /** @internal QĐ S4 (= isClickable() of src/utils/steps-model.js). */
    function td__steps_clickable(string $state, int $i, int $anchor, bool $complete, string $nav, bool $disabled): bool
    {
        if ($disabled || $nav === 'none') {
            return false;
        }
        if ($nav === 'all') {
            return $i !== $anchor;
        }
        if ($state !== 'done' && $state !== 'error') {
            return false;
        }
        return $anchor >= 0 ? $i < $anchor : $complete;
    }

    /** @internal QĐ S3 / review R2-5 (= summaryText() of src/utils/steps-model.js; parity SUMMARY_CASES). */
    function td__steps_summary(int $anchor, int $total, bool $complete, array $L, string $label): string
    {
        if ($total === 0) {
            return '';
        }
        if ($anchor >= 0) {
            return strtr($L['summary'], ['{n}' => (string) ($anchor + 1), '{total}' => (string) $total, '{label}' => $label]);
        }
        return strtr($complete ? $L['summaryComplete'] : $L['summaryNone'], ['{total}' => (string) $total]);
    }

    /** @internal JavaScript String.prototype.trim(): Unicode white space + line terminators at both ends. */
    function td__js_trim(string $s): string
    {
        return (string) preg_replace('/^[\s\p{Zs}\x{FEFF}\x{2028}\x{2029}]+|[\s\p{Zs}\x{FEFF}\x{2028}\x{2029}]+$/u', '', $s);
    }

    /**
     * v0.45.0 event timeline (contract timeline@1, CHANGELOG v0.45.0) — ALWAYS the element
     * `<td-timeline data-td-ssr="timeline@1" time-zone="…">` + the exact tree <td-timeline> builds, hydrated IN PLACE by
     * `@dazzxq/td-components/timeline`: `div.td-timeline` > day groups `div.td-timeline__day[data-day]` (heading
     * `h{n}.td-timeline__day-title` > `time.td-timeline__day-label[datetime]`; group "none": one `data-day="all"` group
     * without heading) + at most one LAST group `data-day="unknown"` ("Không rõ thời gian", `span` label, items without
     * `<time>`) > `ol.td-timeline__list` > `li.td-timeline__item[data-id][data-tone]` (marker + icon, title, actor, time,
     * meta, `<details>` with the text details — opens without JS); then "Xem thêm" (`a[href=more_href]`, only with
     * has_more) and the live region.
     * $items: list of ['time' => DateTimeInterface | int / float epoch (< 1e12 = seconds) | ISO 8601 string WITH `Z` /
     * offset (1–9 fraction digits, truncated to ms), 'title' => …, 'href'?, 'actor'? (string | ['name', 'href'?]), 'meta'?,
     * 'icon'? (registry name; a site icon unknown here → an empty slot JS fills), 'tone'? (neutral | success | warning |
     * danger | info), 'details'? (text, line breaks kept), 'expanded'?, 'current'? (true → `aria-current="true"` on the li; only
     * the first one is kept + one E_USER_WARNING), 'id'?] — same normalisation as
     * src/utils/timeline-model.js. A time that is not an instant (zone-less `2026-10-05 14:00`) is never guessed: the item
     * goes to "Không rõ thời gian" + one E_USER_WARNING. `details: true` (lazy) is JS only — ignored here.
     * Options: time_zone (IANA name of DateTimeZone::listIdentifiers() or UTC; invalid → one E_USER_WARNING; default and
     * fallback date_default_timezone_get() — always printed, so server and browser group the same days), now (test),
     * order (asc), group (none), heading_level (2–6, default 3), has_more, more_href (relative URL), empty_text, id, class,
     * attrs.
     */
    function td_timeline(array $items, array $o = []): string
    {
        $L = Td::TIMELINE_LABELS;
        $tz = td__timeline_tz($o);
        $now = array_key_exists('now', $o) ? td__timeline_instant($o['now']) : null;
        $now ??= (int) floor(microtime(true) * 1000);
        $order = ($o['order'] ?? null) === 'asc' ? 'asc' : 'desc';
        $group = ($o['group'] ?? null) === 'none' ? 'none' : 'day';
        $level = Td::intOpt($o['heading_level'] ?? null, 2);
        $level = $level !== null && (int) $level <= 6 ? (int) $level : 3;
        $list = td__timeline_sort(td__timeline_items($items), $order);
        $more = td__filter_href($o['more_href'] ?? null);
        $hasMore = !empty($o['has_more']);
        $empty = td__str($o['empty_text'] ?? null);
        $taken = [];
        $html = '<td-timeline' . Td::ownAttrs([
            'data-td-ssr' => Td::SSR_TIMELINE,
            'id' => td__str($o['id'] ?? null),
            'class' => ltrim(Td::classTokens($o['class'] ?? null)) ?: null,
            'time-zone' => $tz,
            'order' => $order === 'asc' ? 'asc' : null,
            'group' => $group === 'none' ? 'none' : null,
            'heading-level' => $level !== 3 ? (string) $level : null,
            'has-more' => $hasMore,
            'more-href' => $more,
            'empty-text' => $empty,
        ], $taken);
        $extra = is_array($o['attrs'] ?? null) ? $o['attrs'] : [];
        $taken = td__reserve(['id', 'class', 'time-zone', 'order', 'group', 'heading-level', 'has-more', 'more-href', 'empty-text',
            'loading', 'aria-busy'], $extra, $taken);
        $html .= Td::attrs($extra, $taken) . '><div class="td-timeline">';
        if (!$list) {
            $e = td__js_trim($empty ?? '');
            $html .= '<p class="td-timeline__empty">' . Td::e($e !== '' ? $e : $L['empty']) . '</p>';
        }
        $zone = new DateTimeZone($tz);
        foreach (td__timeline_groups($list, $group, $zone) as [$key, $its]) {
            $html .= '<div class="td-timeline__day" data-day="' . $key . '">';
            if ($key === 'unknown') {
                $html .= "<h$level class=\"td-timeline__day-title\"><span class=\"td-timeline__day-label\">" . Td::e($L['unknownDay']) . "</span></h$level>";
            } elseif ($key !== 'all') {
                $html .= "<h$level class=\"td-timeline__day-title\"><time class=\"td-timeline__day-label\" datetime=\"$key\">"
                    . Td::e(td__timeline_day_label($key, $zone, $now, $L)) . "</time></h$level>";
            }
            $html .= '<ol class="td-timeline__list" role="list">';
            foreach ($its as $it) {
                $html .= td__timeline_item($it, $group, $zone, $L);
            }
            $html .= '</ol></div>';
        }
        $html .= '</div>';
        if ($hasMore && $more !== null) {
            $html .= '<div class="td-timeline__footer"><a class="td-btn td-btn--secondary td-timeline__more" href="' . Td::e($more) . '">'
                . '<span class="td-btn__label">' . Td::e($L['more']) . '</span>'
                . '<span class="td-btn__spinner td-spinner td-spinner--sm" aria-hidden="true" hidden><svg class="td-spinner__svg" viewBox="0 0 50 50" aria-hidden="true" focusable="false">'
                . '<circle class="td-spinner__track" cx="25" cy="25" r="20"></circle><circle class="td-spinner__arc" cx="25" cy="25" r="20"></circle></svg></span></a></div>';
        }
        return $html . '<p class="td-sr-only" role="status"></p></td-timeline>';
    }

    /** @internal One timeline `li` (= TdTimeline#_itemEl). */
    function td__timeline_item(array $it, string $group, DateTimeZone $zone, array $L): string
    {
        $marker = '';
        if ($it['icon'] !== null) {
            $marker = '<span class="td-timeline__icon" data-td-icon="' . Td::e($it['icon']) . '">' . Td::icon($it['icon'], 's') . '</span>';
        }
        $head = $it['href'] !== null
            ? '<a class="td-timeline__title" href="' . Td::e($it['href']) . '">' . Td::e($it['title']) . '</a>'
            : '<span class="td-timeline__title">' . Td::e($it['title']) . '</span>';
        if ($it['actor'] !== null) {
            $a = $it['actor'];
            $head .= $a['href'] !== null
                ? '<a class="td-timeline__actor" href="' . Td::e($a['href']) . '">' . Td::e($a['name']) . '</a>'
                : '<span class="td-timeline__actor">' . Td::e($a['name']) . '</span>';
        }
        if ($it['time'] !== null) {
            $head .= '<time class="td-timeline__time" datetime="' . td__timeline_iso($it['time']) . '">'
                . td__timeline_time_text($it['time'], $zone, $group) . '</time>';
        }
        $html = '<li class="td-timeline__item" data-id="' . Td::e($it['id']) . '" data-tone="' . $it['tone'] . '"' . ($it['current'] ? ' aria-current="true"' : '') . '>'
            . '<span class="td-timeline__marker" aria-hidden="true">' . $marker . '</span>'
            . '<div class="td-timeline__body"><p class="td-timeline__head">' . $head . '</p>';
        if ($it['meta'] !== null) {
            $html .= '<p class="td-timeline__meta">' . Td::e($it['meta']) . '</p>';
        }
        if ($it['details'] !== null) {
            $html .= '<details class="td-timeline__details"' . ($it['expanded'] ? ' open' : '') . '><summary class="td-timeline__summary">'
                . '<span class="td-timeline__summary-inner"><span class="td-timeline__summary-text">' . Td::e($L['details']) . '</span>'
                . '<span class="td-timeline__chevron" data-td-icon="down" aria-hidden="true">' . Td::icon('down', 's') . '</span></span></summary>'
                . '<div class="td-timeline__detail">' . Td::e($it['details']) . '</div></details>';
        }
        return $html . '</div></li>';
    }

    /**
     * @internal QĐ T4 — the effective zone: option `time_zone` when it is an IANA name of
     * DateTimeZone::listIdentifiers() (or UTC); absent → date_default_timezone_get(); anything else (offset, abbreviation,
     * '', non-string) → one E_USER_WARNING + date_default_timezone_get().
     */
    function td__timeline_tz(array $o): string
    {
        $fallback = date_default_timezone_get();
        if (!array_key_exists('time_zone', $o) || $o['time_zone'] === null) {
            return $fallback;
        }
        $v = $o['time_zone'];
        if (is_string($v) && ($v === 'UTC' || in_array($v, DateTimeZone::listIdentifiers(), true))) {
            return $v;
        }
        trigger_error('td_timeline: time_zone must be an IANA zone name (Asia/Ho_Chi_Minh) — ' . $fallback . ' is used', E_USER_WARNING);
        return $fallback;
    }

    /**
     * @internal QĐ T3 (= parseInstant() of src/utils/timeline-model.js; parity INSTANT_CASES): epoch ms or null.
     * DateTimeInterface; int / finite float (< 1e12 = seconds, truncated); ISO 8601 WITH `Z` / ±hh[[:]mm] (1–9 fraction
     * digits truncated to ms). Range: 1000-01-02 … 9999-12-30 UTC.
     */
    function td__timeline_instant(mixed $v): ?int
    {
        $min = -30610137600000; // Date.UTC(1000, 0, 2)
        $max = 253402214399999; // Date.UTC(9999, 11, 30, 23, 59, 59, 999)
        $ms = null;
        if ($v instanceof DateTimeInterface) {
            $ms = $v->getTimestamp() * 1000 + (int) $v->format('v');
        } elseif (is_int($v) || (is_float($v) && is_finite($v))) {
            $x = $v < 1e12 ? $v * 1000 : $v;
            $x = $x < 0 ? ceil($x) : floor($x);
            if ($x < $min || $x > $max) {
                return null;
            }
            $ms = (int) $x;
        } elseif (is_string($v) && strlen($v) <= 40
            && preg_match('/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,9}))?)?(Z|[+-]\d{2}(?::?\d{2})?)$/D', $v, $m)) {
            [$y, $mo, $d, $h, $mi] = [(int) $m[1], (int) $m[2], (int) $m[3], (int) $m[4], (int) $m[5]];
            $s = isset($m[6]) && $m[6] !== '' ? (int) $m[6] : 0;
            $frac = isset($m[7]) && $m[7] !== '' ? (int) substr($m[7] . '00', 0, 3) : 0;
            $dim = $mo === 2 ? (($y % 4 === 0 && $y % 100 !== 0) || $y % 400 === 0 ? 29 : 28) : (in_array($mo, [4, 6, 9, 11], true) ? 30 : 31);
            if ($mo < 1 || $mo > 12 || $d < 1 || $d > $dim || $h > 23 || $mi > 59 || $s > 59) {
                return null;
            }
            $off = 0;
            if ($m[8] !== 'Z') {
                preg_match('/^([+-])(\d{2}):?(\d{2})?$/', $m[8], $om);
                $oh = (int) $om[2];
                $omin = isset($om[3]) && $om[3] !== '' ? (int) $om[3] : 0;
                if ($oh > 23 || $omin > 59) {
                    return null;
                }
                $off = ($om[1] === '-' ? -1 : 1) * ($oh * 60 + $omin);
            }
            $t = new DateTimeImmutable(sprintf('%04d-%02d-%02dT%02d:%02d:%02d', $y, $mo, $d, $h, $mi, $s), new DateTimeZone('UTC'));
            $ms = $t->getTimestamp() * 1000 + $frac - $off * 60000;
        }
        return $ms !== null && $ms >= $min && $ms <= $max ? $ms : null;
    }

    /** @internal Canonical ISO of an instant (UTC, ms) = new Date(ms).toISOString(). */
    function td__timeline_iso(int $ms): string
    {
        $s = intdiv($ms, 1000);
        $f = $ms % 1000;
        if ($f < 0) {
            $s--;
            $f += 1000;
        }
        return (new DateTimeImmutable('@' . $s))->format('Y-m-d\TH:i:s') . sprintf('.%03dZ', $f);
    }

    /** @internal Wall clock of an instant in a zone. */
    function td__timeline_local(int $ms, DateTimeZone $zone): DateTimeImmutable
    {
        $s = intdiv($ms, 1000);
        if ($ms % 1000 < 0) {
            $s--;
        }
        return (new DateTimeImmutable('@' . $s))->setTimezone($zone);
    }

    /** @internal QĐ T5: `HH:mm` (day groups) / `dd/mm/yyyy HH:mm` (group none) (= timeText()). */
    function td__timeline_time_text(int $ms, DateTimeZone $zone, string $group): string
    {
        return td__timeline_local($ms, $zone)->format($group === 'none' ? 'd/m/Y H:i' : 'H:i');
    }

    /** @internal QĐ T5: "Hôm nay" / "Hôm qua" / "{Thứ}, dd/mm/yyyy" (= dayLabel(); parity DAY_CASES). */
    function td__timeline_day_label(string $key, DateTimeZone $zone, int $now, array $L): string
    {
        $today = td__timeline_local($now, $zone)->format('Y-m-d');
        if ($key === $today) {
            return $L['today'];
        }
        $utc = new DateTimeZone('UTC');
        if ($key === (new DateTimeImmutable($today, $utc))->modify('-1 day')->format('Y-m-d')) {
            return $L['yesterday'];
        }
        [$y, $m, $d] = explode('-', $key);
        $wd = (int) (new DateTimeImmutable($key, $utc))->format('w');
        return strtr($L['day'], ['{weekday}' => $L['weekdays'][$wd], '{dd}' => $d, '{mm}' => $m, '{yyyy}' => $y]);
    }

    /** @internal Stable sort (= sortItems()): timed by time (asc / desc, ties in given order), then unknown-time items. */
    function td__timeline_sort(array $list, string $order): array
    {
        $timed = [];
        $untimed = [];
        foreach ($list as $i => $it) {
            if ($it['time'] === null) {
                $untimed[] = $it;
            } else {
                $timed[] = [$it, $i];
            }
        }
        $dir = $order === 'asc' ? 1 : -1;
        usort($timed, fn ($a, $b) => (($a[0]['time'] <=> $b[0]['time']) * $dir) ?: ($a[1] <=> $b[1]));
        return array_merge(array_map(fn ($x) => $x[0], $timed), $untimed);
    }

    /** @internal Groups of a sorted list (= groupItems()): [[key, items]] — day keys / 'all', then 'unknown' last. */
    function td__timeline_groups(array $sorted, string $group, DateTimeZone $zone): array
    {
        $out = [];
        $unknown = [];
        foreach ($sorted as $it) {
            if ($it['time'] === null) {
                $unknown[] = $it;
                continue;
            }
            $key = $group === 'none' ? 'all' : td__timeline_local($it['time'], $zone)->format('Y-m-d');
            $n = count($out);
            if ($n && $out[$n - 1][0] === $key) {
                $out[$n - 1][1][] = $it;
            } else {
                $out[] = [$key, [$it]];
            }
        }
        if ($unknown) {
            $out[] = ['unknown', $unknown];
        }
        return $out;
    }

    /**
     * @internal td_timeline items (= normalizeItems() of src/utils/timeline-model.js): ≤ 1000 items, ≤ 4000 entries
     * inspected; title ≤ 300, actor ≤ 120, meta ≤ 200, details ≤ 5000 (line breaks kept), id ≤ 200 code points;
     * one E_USER_WARNING per kind (dropped, capped, renamed, unknown time).
     */
    function td__timeline_items(array $items): array
    {
        $out = [];
        $used = [];
        $next = [];
        $dropped = 0;
        $renamed = 0;
        $untimed = 0;
        $capped = false;
        $seen = 0;
        $currentSeen = false;
        $currentDup = 0;
        foreach ($items as $raw) {
            if (count($out) >= 1000 || $seen >= 4000) {
                $capped = true;
                break;
            }
            $seen++;
            if (!is_array($raw)) {
                $dropped++;
                continue;
            }
            $title = td__filter_text($raw['title'] ?? null, 300);
            if ($title === null || td__js_trim($title) === '') {
                $dropped++;
                continue;
            }
            $id0 = ($raw['id'] ?? null) === null ? null : td__filter_text($raw['id'], 200);
            $base = $id0 !== null && $id0 !== '' ? $id0 : (string) (count($out) + 1);
            $id = $base;
            if (isset($used['k' . $id])) {
                $n = $next['k' . $base] ?? 2;
                while (isset($used['k' . $base . '-' . $n])) {
                    $n++;
                }
                $id = $base . '-' . $n;
                $next['k' . $base] = $n + 1;
                $renamed++;
            }
            $used['k' . $id] = true;
            $time = td__timeline_instant($raw['time'] ?? null);
            if ($time === null) {
                $untimed++;
            }
            $actor = null;
            $a = $raw['actor'] ?? null;
            if ($a !== null) {
                $name = td__filter_text(is_array($a) ? ($a['name'] ?? null) : $a, 120);
                if ($name !== null && td__js_trim($name) !== '') {
                    $actor = ['name' => $name, 'href' => is_array($a) && isset($a['href']) ? td__filter_href($a['href']) : null];
                }
            }
            $meta = ($raw['meta'] ?? null) === null ? null : td__filter_text($raw['meta'], 200);
            $details = ($raw['details'] ?? null) === null || ($raw['details'] ?? null) === true ? null : td__timeline_multiline($raw['details'], 5000);
            $icon = $raw['icon'] ?? null;
            $tone = $raw['tone'] ?? null;
            // only the FIRST current: true (input order) is honoured (= normalizeItems)
            $current = false;
            if (($raw['current'] ?? null) === true) {
                if ($currentSeen) {
                    $currentDup++;
                } else {
                    $currentSeen = true;
                    $current = true;
                }
            }
            $out[] = [
                'current' => $current,
                'id' => $id, 'time' => $time, 'title' => $title,
                'tone' => in_array($tone, ['neutral', 'success', 'warning', 'danger', 'info'], true) ? $tone : 'neutral',
                'expanded' => ($raw['expanded'] ?? null) === true,
                'href' => isset($raw['href']) ? td__filter_href($raw['href']) : null,
                'actor' => $actor,
                'meta' => $meta !== null && td__js_trim($meta) !== '' ? $meta : null,
                'icon' => is_string($icon) && preg_match('/^[a-z][a-z0-9-]{0,63}$/D', $icon) ? $icon : null,
                'details' => $details !== null && td__js_trim($details) !== '' ? $details : null,
            ];
        }
        if ($dropped) {
            trigger_error("td_timeline: $dropped item(s) dropped — every item needs a non-empty text title", E_USER_WARNING);
        }
        if ($capped) {
            trigger_error('td_timeline: too many items — at most 1000 are printed', E_USER_WARNING);
        }
        if ($currentDup) {
            trigger_error('td_timeline: several items have current: true — only the first one is kept', E_USER_WARNING);
        }
        if ($renamed) {
            trigger_error('td_timeline: duplicate item id — renamed with a -2, -3 … suffix', E_USER_WARNING);
        }
        if ($untimed) {
            trigger_error("td_timeline: $untimed item(s) without a valid instant — shown under \"Không rõ thời gian\" (an ISO time needs Z or an offset)", E_USER_WARNING);
        }
        return $out;
    }

    /** @internal Text keeping its line breaks (= cleanMultiline()): CR LF / CR → LF, controls but TAB / LF removed. */
    function td__timeline_multiline(mixed $v, int $max): ?string
    {
        if (is_int($v)) {
            $v = (string) $v;
        } elseif (is_float($v) && is_finite($v)) {
            $v = td__js_number($v);
        } elseif (!is_string($v)) {
            return null;
        }
        if (strlen($v) > $max * 4) {
            $v = substr($v, 0, $max * 4);
            for ($i = 0; $i < 3 && preg_match('//u', $v) !== 1; $i++) {
                $v = substr($v, 0, -1);
            }
        }
        $v = (string) preg_replace('/\r\n?/', "\n", $v);
        $clean = preg_replace('/[\x{0}-\x{8}\x{B}-\x{1F}\x{7F}-\x{9F}]/u', '', $v);
        return $clean === null ? null : td__utf8_prefix($clean, $max);
    }

    /**
     * v0.50.0 read-only star rating (contract rating@1, CHANGELOG v0.50.0 R1–R13) — ALWAYS the element
     * `<td-rating data-td-ssr="rating@1">` + the full tree <td-rating> builds (no JS needed: td.css paints it; the module
     * adopts it in place): [`span.td-rating__value[aria-hidden]` "4,5" when show_value] + `span.td-rating__stars[aria-hidden]`
     * > `max` × `span.td-rating__star[data-fill=0|10|…|100]` > two `svg.td-icon[data-icon=star]` (`td-rating__off`,
     * `td-rating__on`) + `span.td-sr-only` "4,5 trên 5 sao" + [`span.td-rating__count` "(1.234 đánh giá)"]. No rating
     * ($value null / not a number) → `data-empty` + `span.td-rating__none` "Chưa có đánh giá" (no stars, count ignored).
     * $value: int / float (negative → 0) or a plain decimal string (`/^\d+(\.\d+)?$/`, ≤ 16 characters); clamped to max.
     * Options: max (integer 1–10, default 5; invalid → 5 + E_USER_WARNING), precision ('half' default | 'exact'), count
     * (integer ≥ 0), show_value (bool), size ('s' | 'm' | 'l'), id, class, attrs (host: allowlisted + aria-* / data-*; owned
     * names and data-td-* reserved). No `labels` option (R13): the kit's default Vietnamese texts (Td::RATING_LABELS).
     * Structured data (AggregateRating) is the site's job — from real reviews only.
     */
    function td_rating(int|float|string|null $value, array $o = []): string
    {
        $L = Td::RATING_LABELS;
        $v = td__rating_value($value);
        $max = 5;
        $rawMax = $o['max'] ?? null;
        if ($rawMax !== null && $rawMax !== '') {
            $m = null;
            if (is_int($rawMax)) {
                $m = $rawMax;
            } elseif (is_float($rawMax) && is_finite($rawMax) && floor($rawMax) === $rawMax) {
                $m = (int) $rawMax;
            } elseif (is_string($rawMax) && preg_match('/^\d{1,2}$/', $rawMax)) {
                $m = (int) $rawMax;
            }
            if ($m !== null && $m >= 1 && $m <= 10) {
                $max = $m;
            } else {
                trigger_error('td_rating: max must be an integer 1–10 — 5 used', E_USER_WARNING);
            }
        }
        $exact = ($o['precision'] ?? null) === 'exact';
        $count = td__rating_count($o['count'] ?? null);
        $size = in_array($o['size'] ?? null, ['s', 'l'], true) ? $o['size'] : null;
        $show = !empty($o['show_value']);
        $taken = [];
        $html = '<td-rating' . Td::ownAttrs([
            'data-td-ssr' => Td::SSR_RATING,
            'id' => td__str($o['id'] ?? null),
            'class' => ltrim(Td::classTokens($o['class'] ?? null)) ?: null,
            'value' => $v === null ? null : $v[1],
            'max' => (string) $max,
            'precision' => $exact ? 'exact' : null,
            'count' => $count,
            'show-value' => $show,
            'size' => $size,
            'data-empty' => $v === null,
        ], $taken);
        $extra = is_array($o['attrs'] ?? null) ? $o['attrs'] : [];
        // Codex review I2: microdata `itemprop` on the host (the site's own AggregateRating) — a property-name list only
        $itemprop = $extra['itemprop'] ?? null;
        unset($extra['itemprop']);
        if (is_string($itemprop) && preg_match('/^[A-Za-z][A-Za-z0-9_.:\/-]{0,127}( [A-Za-z][A-Za-z0-9_.:\/-]{0,127}){0,7}$/', $itemprop)) {
            $html .= Td::ownAttrs(['itemprop' => $itemprop], $taken);
        }
        $taken = td__reserve(['id', 'class', 'value', 'max', 'precision', 'count', 'show-value', 'size', 'data-empty'], $extra, $taken);
        $html .= Td::attrs($extra, $taken) . '>';
        if ($v === null) {
            return $html . '<span class="td-rating__none">' . Td::e($L['none']) . '</span></td-rating>';
        }
        $val = min($v[0], (float) $max);
        $n = (int) td__js_round($val * 10);
        $text = intdiv($n, 10) . ($n % 10 ? ',' . ($n % 10) : '');
        if ($show) {
            $html .= '<span class="td-rating__value" aria-hidden="true">' . Td::e($text) . '</span>';
        }
        $shown = $exact ? $val : td__js_round($val * 2) / 2;
        $off = Td::icon('star', 'm', '', 'td-rating__off');
        $on = Td::icon('star', 'm', '', 'td-rating__on');
        $html .= '<span class="td-rating__stars" aria-hidden="true">';
        for ($i = 0; $i < $max; $i++) {
            $f = min(1.0, max(0.0, $shown - $i));
            $html .= '<span class="td-rating__star" data-fill="' . ((int) td__js_round($f * 10) * 10) . '">' . $off . $on . '</span>';
        }
        $html .= '</span><span class="td-sr-only">' . Td::e(strtr($L['value'], ['{value}' => $text, '{max}' => (string) $max])) . '</span>';
        if ($count !== null) {
            $html .= '<span class="td-rating__count">'
                . Td::e(strtr($L['count'], ['{count}' => (string) preg_replace('/\B(?=(\d{3})+$)/', '.', $count)])) . '</span>';
        }
        return $html . '</td-rating>';
    }

    /**
     * v0.50.0 horizontal carousel (contract carousel@1, CHANGELOG v0.50.0 C1–C21, ADR 0024) — ALWAYS the
     * element `<td-carousel data-td-ssr="carousel@1" role="region" aria-roledescription="băng chuyền" aria-label>` + the
     * frame <td-carousel> builds: `div.td-carousel__viewport` > `div.td-carousel__track` > one `div.td-carousel__slide
     * [role=group][aria-roledescription=mục][aria-label="n / total"]` per slide; `div.td-carousel__controls[data-td-js-only]`
     * (prev button, counter, next button, dots group — invisible until the module loads, their box reserved) + the live
     * region. Without JS the viewport is a native scroll-snap strip: every slide is in the page (crawlable, Tab-reachable).
     * Pages are PREDICTED as max(1, ceil(n / per_view)) → `data-td-pages`, `data-td-rows-narrow`, `data-td-rows-wide`
     * (controlsLayout(), = src/utils/carousel-model.js); one page → the controls are `hidden`. The module re-measures.
     * $slides (Codex review S1): each entry is Td::html($markup) — markup of the site's OWN templates (product cards…),
     * printed as is (the explicit opt-in raw-HTML hatch, docs/internal/security-model.md §2; never wrap user input) — or a
     * plain string, printed as escaped TEXT. Anything else is dropped + one E_USER_WARNING. Options (text escaped): label (region name — recommended; missing → "Băng chuyền" + one
     * E_USER_WARNING), per_view (integer 1–6), dots ('auto' | 'on' | 'off'), step ('page' | 'slide'), id, class, attrs
     * (host: allowlisted + aria-* / data-*; owned names and data-td-* reserved). No `labels` option (R13).
     */
    function td_carousel(array $slides, array $o = []): string
    {
        $L = Td::CAROUSEL_LABELS;
        $list = [];
        $dropped = 0;
        foreach ($slides as $s) {
            if ($s instanceof TdComponents\TdTrustedHtml) {
                $list[] = $s->html();          // explicit opt-in: the site's own markup (Td::html)
            } elseif (is_string($s)) {
                $list[] = Td::e($s);           // a plain string is TEXT (Codex review S1)
            } else {
                $dropped++;
            }
        }
        if ($dropped) {
            trigger_error("td_carousel: $dropped slide(s) dropped — each slide is a string (text) or Td::html(markup)", E_USER_WARNING);
        }
        $label = isset($o['label']) && is_string($o['label']) && trim($o['label']) !== '' ? trim($o['label']) : null;
        if ($label === null) {
            trigger_error('td_carousel: give the carousel a `label` (name of the region) — the default name is used', E_USER_WARNING);
        }
        $pv = $o['per_view'] ?? null;
        $perView = is_int($pv) && $pv >= 1 && $pv <= 6 ? $pv
            : (is_string($pv) && preg_match('/^[1-6]$/', $pv) ? (int) $pv : null);
        $dots = in_array($o['dots'] ?? null, ['on', 'off'], true) ? $o['dots'] : null;
        $step = ($o['step'] ?? null) === 'slide' ? 'slide' : null;
        $n = count($list);
        $pages = max(1, (int) ceil($n / ($perView ?? 1)));
        [$hidden, $narrow, $wide] = td__carousel_layout($pages, $dots ?? 'auto');
        $taken = [];
        $html = '<td-carousel' . Td::ownAttrs([
            'data-td-ssr' => Td::SSR_CAROUSEL,
            'id' => td__str($o['id'] ?? null),
            'class' => ltrim(Td::classTokens($o['class'] ?? null)) ?: null,
            'label' => $label,
            'per-view' => $perView === null ? null : (string) $perView,
            'dots' => $dots,
            'step' => $step,
            'data-td-pages' => (string) $pages,
            'data-td-rows-narrow' => (string) $narrow,
            'data-td-rows-wide' => (string) $wide,
            'role' => 'region',
            'aria-roledescription' => $L['roleCarousel'],
            'aria-label' => $label ?? $L['carousel'],
        ], $taken);
        $extra = is_array($o['attrs'] ?? null) ? $o['attrs'] : [];
        $taken = td__reserve(['id', 'class', 'label', 'per-view', 'dots', 'step', 'role', 'aria-roledescription', 'aria-label'], $extra, $taken);
        $html .= Td::attrs($extra, $taken) . '><div class="td-carousel__viewport"><div class="td-carousel__track">';
        foreach ($list as $i => $s) {
            $html .= '<div class="td-carousel__slide" role="group" aria-roledescription="' . Td::e($L['roleSlide']) . '" aria-label="'
                . Td::e(strtr($L['slide'], ['{n}' => (string) ($i + 1), '{total}' => (string) $n])) . '">' . $s . '</div>';
        }
        return $html . '</div></div>'
            . '<div class="td-carousel__controls" data-td-js-only' . ($hidden ? ' hidden' : '') . '>'
            . '<button type="button" class="td-carousel__btn" data-td-carousel="prev" aria-label="' . Td::e($L['prev']) . '">' . Td::icon('prev') . '</button>'
            . '<span class="td-carousel__counter" aria-hidden="true"></span>'
            . '<button type="button" class="td-carousel__btn" data-td-carousel="next" aria-label="' . Td::e($L['next']) . '">' . Td::icon('next') . '</button>'
            . '<div class="td-carousel__dots" role="group" aria-label="' . Td::e($L['dots']) . '"></div></div>'
            . '<p class="td-sr-only" role="status" aria-live="polite" aria-atomic="true"></p></td-carousel>';
    }

    /**
     * @internal C21 controlsLayout(P, dots) of src/utils/carousel-model.js → [hidden, rows narrow, rows wide ('inline' | n)].
     * @return array{0: bool, 1: int, 2: int|string}
     */
    function td__carousel_layout(int $p, string $dots): array
    {
        if ($p <= 1 || $dots === 'off') {
            return [$p <= 1, 0, 0];
        }
        $narrow = (int) ceil($p / 6);
        $wide = $p <= 8 ? 'inline' : (int) ceil($p / 8);
        if ($dots !== 'on') {
            $narrow = $narrow > 2 ? 0 : $narrow;
            $wide = $wide !== 'inline' && $wide > 2 ? 0 : $wide;
        }
        return [false, $narrow, $wide];
    }

    /**
     * @internal td_rating value (= parseValue + formatValueAttr of src/utils/rating-model.js) → [float, attribute string]
     * or null: a number (finite, negative → 0; attribute rounded to 4 decimals, no trailing zeros) or a plain decimal
     * string ≤ 16 characters (printed as given).
     */
    function td__rating_value(mixed $v): ?array
    {
        if (is_int($v) || is_float($v)) {
            if (!is_finite((float) $v)) {
                return null;
            }
            if ((float) $v >= 1e11) { // = MAX_NUMBER of rating-model.js: ×10000 stays an exact integer (Codex review I4)
                return null;
            }
            $k = td__js_round(max(0.0, (float) $v) * 10000);
            $frac = rtrim(str_pad((string) (int) fmod($k, 10000), 4, '0', STR_PAD_LEFT), '0');
            $s = (string) (int) floor($k / 10000) . ($frac !== '' ? '.' . $frac : '');
            return [(float) $s, $s];
        }
        if (!is_string($v) || strlen($v) > 16 || !preg_match('/^\d+(\.\d+)?$/', $v)) {
            return null;
        }
        return [(float) $v, $v];
    }

    /**
     * @internal JavaScript Math.round() for x ≥ 0 (ties up; PHP < 8.4 round() pre-rounds to 15 significant digits and
     * would disagree on values like 2.4999999999999996).
     */
    function td__js_round(float $x): float
    {
        $r = floor($x);
        return $x - $r >= 0.5 ? $r + 1 : $r;
    }

    /** @internal td_rating count (= parseCount): int ≥ 0 or a digit string ≤ 15 characters → canonical digits; else null. */
    function td__rating_count(mixed $v): ?string
    {
        if (is_int($v)) {
            return $v >= 0 ? (string) $v : null;
        }
        if (!is_string($v) || !preg_match('/^\d{1,15}$/', $v)) {
            return null;
        }
        return (string) preg_replace('/^0+(?=\d)/', '', $v);
    }

    /** @internal v0.26.0: element mode of a form helper — per call `element` (true/false) overrides Td::configure. */
    function td__element(array $o): bool
    {
        return array_key_exists('element', $o) && $o['element'] !== null ? (bool) $o['element'] : Td::ssrElements();
    }

    /**
     * @internal Element mode host id without a caller id: `td-{name reduced to [A-Za-z0-9_-]}-{n}` (`td-{n}` for none).
     * v0.49.0 review r6: `$max` (0 = unbounded, the default every other helper keeps) bounds the id length — only the
     * sanitized NAME part is cut; the `td-` prefix and the unique `-{n}` suffix stay (ASCII: bytes = code points).
     */
    function td__host_uid(string $name, int $max = 0): string
    {
        $clean = (string) preg_replace('/[^A-Za-z0-9_-]/', '', $name);
        $id = Td::uid($clean !== '' ? 'td-' . $clean : 'td');
        if ($max <= 0 || strlen($id) <= $max) {
            return $id;
        }
        $suffix = substr($id, (int) strrpos($id, '-'));
        return substr($id, 0, max(3, $max - strlen($suffix))) . $suffix;
    }

    /** @internal Non-empty scalar option as a string, else null. */
    function td__str(mixed $v): ?string
    {
        return is_scalar($v) && !is_bool($v) && (string) $v !== '' ? (string) $v : null;
    }

    /**
     * @internal v0.54.0: the helper text option of a form helper — `helper_text` (canonical,
     * every td_* form helper), else `hint` where it was the historical name (td_field / td_number_input). Text only.
     */
    function td__helper_opt(array $o, bool $hintAlias = false): ?string
    {
        // Codex impl r1 #3: presence-aware — a `helper_text` key (even empty / null) is the caller's answer; `hint` only
        // when the key is absent
        if (array_key_exists('helper_text', $o)) {
            return td__str($o['helper_text']);
        }
        return $hintAlias ? td__str($o['hint'] ?? null) : null;
    }

    /**
     * @internal v0.54.0 (Codex impl r1 #2): the control's aria-describedby = the caller's own tokens (`attrs` key
     * `aria-describedby`, any case) FIRST, then the component-owned ids (helper note / unit / counter / error), deduped.
     * `$siteAlone`: the helper reserves `aria-describedby` in `attrs` (element mode / helpers that always did) → the caller
     * tokens are printed here even without own ids; otherwise (native td_field) null leaves them to `attrs` as before
     * (byte-identical).
     */
    function td__desc_ids(array $o, string $own, bool $siteAlone): ?string
    {
        $site = [];
        foreach ((is_array($o['attrs'] ?? null) ? $o['attrs'] : []) as $k => $v) {
            if (strtolower((string) $k) === 'aria-describedby' && is_scalar($v) && !is_bool($v)) {
                $site = preg_split('/\s+/', trim((string) $v), -1, PREG_SPLIT_NO_EMPTY) ?: [];
            }
        }
        $mine = preg_split('/\s+/', trim($own), -1, PREG_SPLIT_NO_EMPTY) ?: [];
        if (!$mine && !$siteAlone) {
            return null;
        }
        $all = array_values(array_unique([...$site, ...$mine]));
        return $all ? implode(' ', $all) : null;
    }

    /**
     * @internal v0.54.0: the helper note a form helper prints (`div.td-field__note#{id}-note`, text, `hidden` while an
     * error shows — the component's own note; td.php prints it right before the error note). '' without a helper text.
     */
    function td__helper_note(?string $help, string $hostId, bool $error): string
    {
        if ($help === null) {
            return '';
        }
        return '<div class="td-field__note" id="' . Td::e("$hostId-note") . '"' . ($error ? ' hidden' : '') . '>' . Td::e($help) . '</div>';
    }

    /**
     * @internal v0.145.0 (dcms2 K6 / K9): caller attributes for a helper part that has no `attrs` of its own (td_field
     * `wrap_attrs` → the wrapper, td_dropdown `select_attrs` → the native select). Non-array → ''. Same positive name
     * allowlist + value escaping as `attrs` (Td::attrs); `$owned` (lower-case) and every `data-td-*` are reserved, and
     * `$taken` (the part's own printed names) is respected and extended.
     * @param array<int,string> $owned
     * @param array<string,bool> $taken
     */
    function td__part_attrs(mixed $extra, array $owned, array &$taken): string
    {
        if (!is_array($extra) || !$extra) {
            return '';
        }
        $taken = td__reserve($owned, $extra, $taken);
        return Td::attrs($extra, $taken);
    }

    /**
     * @internal Element mode: mark the names a component owns (any case) + the kit's `data-td-*` namespace as taken, so
     * a caller `attrs` entry can never print them (review v0.25 IMPL-1 / round 2 / round 3 rules).
     * @param array<int,string> $owned lower-case names
     * @return array<string,bool>
     */
    function td__reserve(array $owned, array $extra, array $taken): array
    {
        foreach ($owned as $l) {
            $taken[$l] = true;
        }
        foreach (array_keys($extra) as $k) {
            $l = strtolower((string) $k);
            if (strncmp($l, 'data-td-', 8) === 0) {
                $taken[$l] = true;
            }
        }
        return $taken;
    }

    /**
     * @internal Length of $value as <td-input-field> counts it (UTF-16 code units of the control's value: a textarea
     * normalises CR LF / CR to LF, an <input> drops line breaks) — the counter text printed in element mode.
     */
    function td__js_length(string $value, bool $textarea): int
    {
        $v = (string) ($textarea ? preg_replace('/\r\n?/', "\n", $value) : preg_replace('/[\r\n]/', '', $value));
        $points = preg_match_all('/./su', $v);
        $astral = preg_match_all('/[\x{10000}-\x{10FFFF}]/u', $v);
        return (int) $points + (int) $astral;
    }

    /**
     * @internal td_field element mode (v0.26.0, contract input-field@1). Host `<td-input-field>` with the component
     * attributes + the exact tree render() produces (wrapper, label + required star, control, footer with error note /
     * helper note / counter). The control keeps the no-JS attributes (name, required, pattern, minlength, min / max /
     * step, native type email / url / number, autofocus) that hydrate removes or normalises. Ids: caller `id` = control
     * id (`field-id`), host = {id}-host; else host = td-{name}-{n}, control = {host}-control (render's default).
     */
    function td__field_element(string $name, string $value, array $o): string
    {
        $types = ['text', 'password', 'email', 'number', 'date', 'month', 'datetime-local', 'time', 'search', 'url', 'tel', 'textarea'];
        $type = in_array($o['type'] ?? null, $types, true) ? $o['type'] : 'text';
        $size = in_array($o['size'] ?? null, Td::SIZES, true) ? $o['size'] : 'md';
        $textarea = $type === 'textarea';
        $callerId = td__str($o['id'] ?? null);
        $hostId = $callerId !== null ? $callerId . '-host' : td__host_uid($name);
        $cid = $callerId ?? $hostId . '-control';
        $label = isset($o['label']) && is_scalar($o['label']) && (string) $o['label'] !== '' ? (string) $o['label'] : null;
        $hint = td__helper_opt($o, true); // v0.54.0: helper_text (canonical) > hint (alias)
        $error = td__str($o['error'] ?? null);
        $required = !empty($o['required']);
        $extra = is_array($o['attrs'] ?? null) ? $o['attrs'] : [];
        // E1 hints passed through `attrs` (135 style) are whitelisted like the options; options win (as native mode).
        $hintKeys = ['autocomplete', 'inputmode', 'enterkeyhint', 'autocapitalize', 'spellcheck', 'autofocus'];
        $hintSrc = $o;
        $ariaLabel = null;
        foreach ($extra as $k => $v) {
            $l = strtolower((string) $k);
            if (in_array($l, $hintKeys, true)) {
                if (!array_key_exists($l, $hintSrc)) {
                    $hintSrc[$l] = $l === 'autofocus' ? ($v !== false && $v !== null) : $v;
                }
                unset($extra[$k]);
            } elseif ($l === 'aria-label') {
                // lifted to the host: the component names the control from it (when there is no visible label)
                $ariaLabel ??= td__str($v);
                unset($extra[$k]);
            }
        }
        $hints = Td::inputHints($hintSrc);
        $max = Td::intOpt($o['max_length'] ?? $o['maxlength'] ?? null, 1);
        // `counter => 'off'` (exact string): the limit stays, no counter div / description id, the footer hides (like counter="off")
        $counter = $max !== null && ($o['counter'] ?? null) !== 'off';
        $minlength = Td::intOpt($o['minlength'] ?? null, 1);
        $placeholder = isset($o['placeholder']) && is_scalar($o['placeholder']) && (string) $o['placeholder'] !== '' ? (string) $o['placeholder'] : null;
        $range = [];
        foreach (['pattern', 'min', 'max', 'step'] as $k) {
            $range[$k] = isset($o[$k]) && is_scalar($o[$k]) && (string) $o[$k] !== '' ? (string) $o[$k] : null;
        }
        $rows = $textarea ? (Td::intOpt($o['rows'] ?? null, 1) ?? '3') : null;
        $aff = td__field_affix($o, $type); // v0.55.0
        // v0.115.0: a revealable password always has the box (the eye button sits in it)
        $reveal = !empty($o['revealable']) && $type === 'password';
        if ($reveal && $aff === null) {
            $aff = ['prefix' => [null, null], 'suffix' => [null, null], 'unit' => null, 'attrs' => []];
        }
        $float = td__field_float($o, $type, $aff, $label, $placeholder); // v0.58.0
        // component-owned description ids, in the component's order: [unit], helper note, counter, error
        $desc = trim(($aff !== null && $aff['unit'] !== null ? "$hostId-unit " : '') . ($hint !== null && $error === null ? "$hostId-note " : '')
            . ($counter ? "$hostId-counter " : '') . ($error !== null ? "$hostId-error" : ''));
        $ctl = [
            'type' => $textarea ? null : $type,
            'class' => 'td-field__control',
            'id' => $cid,
            'name' => $name !== '' ? $name : null,
            'placeholder' => $float !== null ? $float['placeholder'] : $placeholder,
            'required' => $required,
            'aria-required' => $required ? 'true' : null,
            'disabled' => !empty($o['disabled']),
            'readonly' => !empty($o['readonly']),
            'maxlength' => $max,
            'minlength' => $minlength,
        ] + $range + $hints + [
            'aria-describedby' => td__desc_ids($o, $desc, true),
            'aria-invalid' => $error !== null ? 'true' : null,
            'aria-errormessage' => $error !== null ? "$hostId-error" : null,
            'aria-label' => $label === null ? $ariaLabel : null,
            'rows' => $rows,
            'value' => $textarea ? null : $value,
        ];
        $taken = [];
        $own = Td::ownAttrs($ctl, $taken);
        $taken = td__reserve(['class', 'type', 'id', 'name', 'value', 'placeholder', 'required', 'aria-required', 'disabled',
            'readonly', 'maxlength', 'minlength', 'pattern', 'min', 'max', 'step', 'rows', 'aria-describedby', 'aria-invalid',
            'aria-errormessage', 'aria-label', 'aria-labelledby', 'autocomplete', 'inputmode', 'enterkeyhint', 'autocapitalize',
            'spellcheck', 'autofocus'], $extra, $taken);
        $control = $textarea
            ? '<textarea' . $own . Td::attrs($extra, $taken) . '>' . "\n" . Td::e($value) . '</textarea>'
            : '<input' . $own . Td::attrs($extra, $taken) . '>';
        $control = td__affix_box($aff, $control, $hostId, $reveal ? td__reveal_button($cid, !empty($o['disabled'])) : '');
        $hid = Td::e($hostId);
        $labelHtml = $label !== null
            ? '<label class="td-field__label" id="' . $hid . '-label" for="' . Td::e($cid) . '">' . Td::e($label)
                . ($required ? '<span class="td-field__required" aria-hidden="true"> *</span>' : '') . '</label>'
            : '';
        $footer = $error !== null ? '<span class="td-field-error" id="' . $hid . '-error" data-for="' . $hid . '">' . Td::e($error) . '</span>' : '';
        $footer .= '<div class="td-field__note" id="' . $hid . '-note"' . ($hint === null || $error !== null ? ' hidden' : '') . '>' . Td::e($hint ?? '') . '</div>';
        if ($counter) {
            $count = td__js_length($value, $textarea);
            // same text as the component's counter (TdInputField.messages.unitChar = 'ký tự'); data-state at the limit
            $footer .= '<div class="td-field__counter" id="' . $hid . '-counter"' . ($count >= (int) $max ? ' data-state="limit"' : '')
                . '>' . $count . '/' . $max . ' ký tự</div>';
        }
        $inner = '<div class="td-field td-field--' . $size . ($textarea ? ' td-field--textarea' : '') . ($aff !== null ? ' td-field--affix' : '')
            . ($float['class'] ?? '') . '">' . ($float !== null ? $control . $labelHtml : $labelHtml . $control) // v0.58.0
            . '<div class="td-field__footer"' . ($hint === null && $error === null && !$counter ? ' hidden' : '') . '>' . $footer . '</div></div>';
        $host = [
            'data-td-ssr' => Td::SSR_FIELD,
            'id' => $hostId,
            'class' => ltrim(Td::classTokens($o['class'] ?? null)) ?: null,
            'type' => $type,
            'size' => $size,
            'name' => $name !== '' ? $name : null,
            'value' => $value !== '' ? $value : null,
            'label' => $label,
            'label-mode' => $float !== null ? 'floating' : null, // v0.58.0
            'placeholder' => $placeholder,
            'helper-text' => $hint,
            'error-text' => $error,
            'required' => $required,
            'disabled' => !empty($o['disabled']),
            'readonly' => !empty($o['readonly']),
            'revealable' => !empty($o['revealable']), // v0.115.0
            'max-length' => $max,
            'counter' => $max !== null && !$counter ? 'off' : null,
            'minlength' => $minlength,
            'full-width' => !empty($o['full_width']), // K-DSU-13: the host fills its flex row / grid cell (CSS only)
        ] + $range + [
            'rows' => $rows,
            'field-id' => $callerId,
        ] + ($aff['attrs'] ?? []) + $hints + ['aria-label' => $ariaLabel];
        $hostTaken = [];
        $hostHtml = Td::ownAttrs($host, $hostTaken);
        // v0.145.0 (K6): `wrap_attrs` → the host; every name the component reads from it (and data-td-*) is reserved
        $hostHtml .= td__part_attrs($o['wrap_attrs'] ?? null, ['id', 'class', 'type', 'size', 'value', 'name', 'placeholder', 'required',
            'disabled', 'readonly', 'max-length', 'limit-type', 'counter', 'min', 'max', 'step', 'label', 'error-text', 'helper-text', 'field-id',
            'rows', 'validate-on', 'aria-label', 'aria-labelledby', 'autoresize', 'minlength', 'pattern', 'label-mode', 'revealable',
            'prefix', 'suffix', 'prefix-icon', 'suffix-icon', 'unit-label', 'autocomplete', 'inputmode', 'enterkeyhint',
            'autocapitalize', 'spellcheck', 'autofocus', 'full-width'], $hostTaken);
        return '<td-input-field' . $hostHtml . '>' . $inner . '</td-input-field>';
    }

    /**
     * @internal td_toggle / td_checkbox element mode (v0.26.0, contracts toggle@1 / checkbox@1). Host with the component
     * attributes (+ the site's `class` / allowlisted `attrs`) around the exact tree render() produces; the input keeps
     * name / value / checked / required / the caller `id` (no-JS submit + `<label for>`). `input_attrs` → the input.
     */
    function td__check_element(bool $toggle, string $name, bool $checked, string $label, array $o): string
    {
        $block = $toggle ? 'td-switch' : 'td-checkbox';
        $size = in_array($o['size'] ?? null, Td::SIZES, true) ? $o['size'] : 'md';
        $callerId = td__str($o['id'] ?? null);
        $hostId = $callerId !== null ? $callerId . '-host' : td__host_uid($name);
        $value = isset($o['value']) && is_scalar($o['value']) ? (string) $o['value'] : null;
        $aria = isset($o['aria_label']) && is_scalar($o['aria_label']) && (string) $o['aria_label'] !== '' ? (string) $o['aria_label'] : null;
        $required = !empty($o['required']);
        $disabled = !empty($o['disabled']);
        $inputExtra = is_array($o['input_attrs'] ?? null) ? $o['input_attrs'] : [];
        // v0.52.0 (td-toggle only): tone / status / lock — the same parts <td-toggle> renders
        $tone = null;
        $statusText = null;
        $locked = false;
        $lockReason = null;
        $onText = null;
        $offText = null;
        $help = td__helper_opt($o); // v0.54.0 (QĐ 8, 11): the helper note under the label
        if ($toggle) {
            $t = $o['tone'] ?? null;
            if ($t === 'success' || $t === 'warning') {
                $tone = $t;
            } elseif ($t !== null && $t !== '') {
                trigger_error('td_toggle: unknown tone ignored (expected success | warning)', E_USER_WARNING);
            }
            $cut = static fn (mixed $v): ?string => is_string($v) && $v !== '' ? td__choice_text($v, Td::TOGGLE_TEXT_MAX) : null;
            $statusText = $cut($o['status_text'] ?? null);
            $locked = !empty($o['locked']);
            $lockReason = $cut($o['locked_reason'] ?? null);
            // v0.54.0 (QĐ 10): visible state texts (CSS shows the current one; never wired into aria-describedby here —
            // without JS the description could not follow a flip:)
            $onText = $cut($o['on_text'] ?? null);
            $offText = $cut($o['off_text'] ?? null);
        }
        // v0.54.0: with on_text the tone's DEFAULT status text is dropped (an explicit status_text stays)
        $hasStatus = $statusText !== null || ($tone !== null && $onText === null);
        $hid = $hostId;
        $own = trim(($hasStatus && $checked ? "$hid-status " : '') . ($locked ? "$hid-lock " : '') . ($help !== null ? "$hid-note" : ''));
        $siteDesc = null;
        foreach ($inputExtra as $k => $v) {
            if (strtolower((string) $k) === 'aria-describedby' && is_scalar($v)) {
                $siteDesc = trim((string) $v);
            }
        }
        $desc = trim(($siteDesc ?? '') . ' ' . $own);
        $taken = [];
        $input = '<input' . Td::ownAttrs([
            'type' => 'checkbox',
            'role' => $toggle ? 'switch' : null,
            'class' => $block . '__input',
            'id' => $callerId,
            'name' => $name !== '' ? $name : null,
            'value' => $value,
            'checked' => $checked,
            'required' => $required,
            'disabled' => $disabled,
            // a visible label names the input (the component removes aria-label then); else the host aria-label
            'aria-label' => $label === '' ? $aria : null,
            'aria-readonly' => $locked ? 'true' : null,
            'aria-describedby' => $own !== '' && $desc !== '' ? $desc : null,
        ], $taken);
        $taken = td__reserve(['type', 'role', 'class', 'id', 'name', 'value', 'checked', 'required', 'disabled', 'aria-label',
            'aria-labelledby', 'aria-invalid', 'aria-errormessage', 'aria-busy', 'aria-readonly'], $inputExtra, $taken);
        $input .= Td::attrs($inputExtra, $taken) . '>';
        $onIcon = $tone === 'warning' ? 'clock' : 'check';
        $parts = $toggle
            ? '<span class="td-switch__track" aria-hidden="true"><span class="td-switch__thumb">'
                . '<span class="td-switch__icon td-switch__icon--off" data-td-icon="close">' . Td::icon('close') . '</span>'
                . '<span class="td-switch__icon td-switch__icon--on" data-td-icon="' . $onIcon . '">' . Td::icon($onIcon) . '</span>'
                . ($locked ? '<span class="td-switch__icon td-switch__icon--lock" data-td-icon="lock">' . Td::icon('lock') . '</span>' : '')
                . '</span></span>'
            : '<span class="td-checkbox__mark" aria-hidden="true">'
                . '<span class="td-checkbox__icon" data-td-icon="check" data-td-icon-class="td-checkbox__svg">'
                . Td::icon('check', 'm', '', 'td-checkbox__svg') . '</span></span>';
        $state = $onText !== null || $offText !== null
            ? '<span class="td-switch__state" aria-hidden="true">'
                . ($onText !== null ? '<span class="td-switch__state-on" id="' . Td::e("$hid-on") . '">' . Td::e($onText) . '</span>' : '')
                . ($offText !== null ? '<span class="td-switch__state-off" id="' . Td::e("$hid-off") . '">' . Td::e($offText) . '</span>' : '')
                . '</span>'
            : '';
        $inner = '<label class="' . $block . ' ' . $block . '--' . $size . '">' . $input . $parts
            . ($label !== '' ? '<span class="' . $block . '__label">' . Td::e($label) . '</span>' : '') . $state . '</label>';
        if ($hasStatus) { // the description spans sit OUTSIDE the label (never part of the name); their text is state
            $L = Td::TOGGLE_LABELS;
            $inner .= '<span class="td-switch__status td-sr-only" id="' . Td::e("$hid-status") . '">'
                . Td::e($statusText ?? ($tone === 'warning' ? $L['statusWarning'] : $L['statusSuccess'])) . '</span>';
        }
        if ($locked) {
            $inner .= '<span class="td-switch__lock-reason td-sr-only" id="' . Td::e("$hid-lock") . '">'
                . Td::e(Td::TOGGLE_LABELS['locked'] . ($lockReason !== null ? ': ' . $lockReason : '')) . '</span>';
        }
        $inner .= td__helper_note($help, $hid, false);
        $host = [
            'data-td-ssr' => $toggle ? Td::SSR_TOGGLE : Td::SSR_CHECKBOX,
            'id' => $hostId,
            'class' => ltrim(Td::classTokens($o['class'] ?? null)) ?: null,
            'name' => $name !== '' ? $name : null,
            'value' => $value,
            'checked' => $checked,
            'required' => $required,
            'disabled' => $disabled,
            'label' => $label !== '' ? $label : null,
            'size' => $size,
            // v0.59.1: the CSS hook of the label side (exactly 'start'; anything else = the default, nothing printed)
            'label-position' => ($o['label_position'] ?? null) === 'start' ? 'start' : null,
            // v0.156.0 (td_checkbox only): boolean `fit` — the CSS hook of the label-less box that fills the site's frame
            'fit' => !$toggle && !empty($o['fit']),
            'aria-label' => $aria,
            'tone' => $tone,
            'status-text' => $statusText,
            'locked' => $locked,
            'locked-reason' => $lockReason,
            'on-text' => $onText,
            'off-text' => $offText,
            'helper-text' => $help,
        ];
        $hostExtra = is_array($o['attrs'] ?? null) ? $o['attrs'] : [];
        $hostTaken = [];
        $html = '<' . ($toggle ? 'td-toggle' : 'td-checkbox') . Td::ownAttrs($host, $hostTaken);
        $hostTaken = td__reserve(['id', 'class', 'name', 'value', 'checked', 'required', 'disabled', 'label', 'size', 'aria-label',
            'color', 'controlled', 'error-text', 'tone', 'status-text', 'locked', 'locked-reason', 'on-text', 'off-text', 'helper-text',
            'label-position'],
            $hostExtra, $hostTaken);        return $html . Td::attrs($hostExtra, $hostTaken) . '>' . $inner . '</' . ($toggle ? 'td-toggle' : 'td-checkbox') . '>';
    }

    /** @internal Shared `<input type=checkbox>` of td_toggle / td_checkbox. */
    function td__check_input(string $class, string $name, bool $checked, array $o, bool $switch): string
    {
        $taken = [];
        return '<input' . Td::ownAttrs([
            'type' => 'checkbox',
            'role' => $switch ? 'switch' : null,
            'class' => $class,
            'id' => isset($o['id']) && (string) $o['id'] !== '' ? (string) $o['id'] : null,
            'name' => $name !== '' ? $name : null,
            'value' => isset($o['value']) && is_scalar($o['value']) ? (string) $o['value'] : null,
            'checked' => $checked,
            'required' => !empty($o['required']),
            'disabled' => !empty($o['disabled']),
            'aria-label' => isset($o['aria_label']) && (string) $o['aria_label'] !== '' ? (string) $o['aria_label'] : null,
        ], $taken) . Td::attrs(is_array($o['input_attrs'] ?? null) ? $o['input_attrs'] : [], $taken) . '>';
    }

    // --- v0.46.0 td-diff (CHANGELOG v0.46.0): the SAME model as src/utils/diff-model.js (parity
    // test/ssr/diff.fixtures.json, byte for byte) + the markup of src/display/td-diff.js diffMarkup() (contract diff@1). ---

    /**
     * v0.46.0: `<td-diff>` from flat rows (dsuite policies `fields` / `keys`) — the full markup (works without JS:
     * unchanged rows / JSON view / long values are native <details>), adopted in place by `@dazzxq/td-components/diff`.
     * Item: ['key' => string|int, 'label'?, 'before'?, 'after'?, 'kind'? (added|removed|changed|unchanged), 'masked'? (true:
     * a STRING before / after is shown as is — already masked by the server — anything else as "[ĐÃ ẨN]"), 'type'?,
     * 'options'?, 'decimals'?, 'unit'?]. Values: scalars, lists, stdClass = object, a PHP array = list when
     * array_is_list(), else object. Options: view (auto|table|inline), unchanged (collapse|show|hide), json (bool), label,
     * labels (overrides of Td::DIFF_LABELS), id, class, attrs (allowlisted; owned names + data-td-* reserved).
     * The kit masks NOTHING: remove / mask secrets on the server before calling.
     */
    function td_diff(array $items, array $o = []): string
    {
        $L = td__diff_labels($o['labels'] ?? null);
        $m = td__diff_model(['items' => $items], $L, !empty($o['json']), 'td_diff');
        return td__diff_host($m, $L, $o);
    }

    /**
     * v0.46.0: `<td-diff>` from two snapshots (dsuite policy `snapshot`), flattened by the kit. Each side: a JSON string
     * (recommended: objects stay objects, `{"0": …}` included; > 2 MB or invalid → a note, no rows), a stdClass, an array
     * (array_is_list() → list, else object — narrow rule) or null (empty). Options: as td_diff() + `fields`
     * ([['path' => ['lines', 0, 'qty'] | 'status', 'label'?, 'type'?, 'options'?, 'decimals'?, 'unit'?, 'masked'?]]).
     */
    function td_diff_snapshots(string|\stdClass|array|null $before, string|\stdClass|array|null $after, array $o = []): string
    {
        $L = td__diff_labels($o['labels'] ?? null);
        $m = td__diff_model(['before' => $before, 'after' => $after, 'fields' => $o['fields'] ?? null, 'decode' => true], $L,
            !empty($o['json']), 'td_diff_snapshots');
        return td__diff_host($m, $L, $o);
    }

    /** @internal Labels: Td::DIFF_LABELS + string overrides. */
    function td__diff_labels(mixed $over): array
    {
        $L = Td::DIFF_LABELS;
        if (is_array($over)) {
            foreach ($L as $k => $_) {
                if (isset($over[$k]) && is_string($over[$k])) {
                    $L[$k] = $over[$k];
                }
            }
        }
        return $L;
    }

    /** @internal The host + markup. */
    function td__diff_host(array $m, array $L, array $o): string
    {
        $view = in_array($o['view'] ?? null, ['auto', 'table', 'inline'], true) ? $o['view'] : null;
        $unchanged = in_array($o['unchanged'] ?? null, ['collapse', 'show', 'hide'], true) ? $o['unchanged'] : null;
        $label = td__str($o['label'] ?? null);
        $taken = [];
        $html = '<td-diff' . Td::ownAttrs([
            'data-td-ssr' => Td::SSR_DIFF,
            'id' => td__str($o['id'] ?? null),
            'class' => ltrim(Td::classTokens($o['class'] ?? null)) ?: null,
            'view' => $view,
            'unchanged' => $unchanged,
            'json' => !empty($o['json']),
            'label' => $label,
        ], $taken);
        $extra = is_array($o['attrs'] ?? null) ? $o['attrs'] : [];
        $taken = td__reserve(['id', 'class', 'view', 'unchanged', 'json', 'label'], $extra, $taken);
        return $html . Td::attrs($extra, $taken) . '>' . td__diff_markup($m, $L, $label, $unchanged ?? 'collapse', !empty($o['json']))
            . '</td-diff>';
    }

    // --- strings (bounded: every raw string is cut BEFORE any regex / validation / key building — Codex round 1 I4) ---

    /** @internal Code points of a valid UTF-8 string. */
    function td__diff_cplen(string $s): int
    {
        $n = preg_match_all('/./su', $s);
        return $n === false ? strlen($s) : $n;
    }

    /** @internal UTF-16 code units (the JS string length). */
    function td__diff_u16(string $s): int
    {
        if (!preg_match('/[\x80-\xFF]/', $s)) {
            return strlen($s);
        }
        return (int) preg_match_all('/./su', $s) + (int) preg_match_all('/[\x{10000}-\x{10FFFF}]/u', $s);
    }

    /** @internal First $max code points (PCRE quantifiers stop at 65535: chunked). */
    function td__diff_cpslice(string $s, int $max): string
    {
        if (strlen($s) <= $max) {
            return $s;
        }
        $out = '';
        $rest = $s;
        while ($max > 0 && $rest !== '') {
            $n = min($max, 60000);
            if (preg_match('/^.{0,' . $n . '}/su', $rest, $m) !== 1) {
                break;
            }
            $out .= $m[0];
            $rest = (string) substr($rest, strlen($m[0]));
            $max -= $n;
        }
        return $out;
    }

    /** @internal Valid UTF-8 (a broken sequence from a PHP array → U+FFFD bytes). Callers pass bounded strings only. */
    function td__diff_utf8(string $s): string
    {
        return preg_match('//u', $s) === 1 ? $s : (string) preg_replace('/[\x80-\xFF]/', "\xEF\xBF\xBD", $s);
    }

    /** @internal The first $bytes bytes of $s without a cut multi-byte sequence at the end. */
    function td__diff_bytes(string $s, int $bytes): string
    {
        if (strlen($s) <= $bytes) {
            return $s;
        }
        $h = substr($s, 0, $bytes);
        for ($i = 0; $i < 3 && preg_match('//u', $h) !== 1; $i++) {
            $h = substr($h, 0, -1);
        }
        return $h;
    }

    /** @internal = cpOver(): more than $max code points? Never looks at more than 4 × $max bytes. */
    function td__diff_cpover(string $s, int $max): bool
    {
        if (strlen($s) <= $max) {
            return false;
        }
        if (strlen($s) > $max * 4) {
            return true;
        }
        return td__diff_cplen(td__diff_utf8($s)) > $max;
    }

    /**
     * @internal = headOf(): [first 4 × $max code points (valid UTF-8, for DISPLAY), longer?, equality key]. The key is the
     * same head for valid UTF-8 (= JS); for invalid bytes (PHP native input — round 2 A) the bounded RAW bytes, so two
     * different invalid strings never compare equal after U+FFFD replacement.
     */
    function td__diff_head(string $raw, int $max): array
    {
        if (strlen($raw) <= $max * 4) {
            return preg_match('//u', $raw) === 1 ? [$raw, false, $raw] : [td__diff_utf8($raw), false, $raw];
        }
        $b = substr($raw, 0, $max * 16);
        $valid = preg_match('//u', td__diff_bytes($raw, $max * 16)) === 1;
        $h = td__diff_utf8(td__diff_bytes($raw, $max * 16));
        $long = strlen($raw) > $max * 16 || td__diff_cplen($h) > $max * 4;
        $head = td__diff_cpslice($h, $max * 4);
        return [$head, $long, $valid ? $head : $b];
    }

    /** @internal = cleanText(): ['s', 'cut', 'empty', 'head', 'long']. */
    function td__diff_clean(string $raw, int $max): array
    {
        [$head, $long, $key] = td__diff_head($raw, $max);
        $s = (string) preg_replace('/[\x{0}-\x{8}\x{B}-\x{1F}\x{7F}-\x{9F}]/u', '', $head);
        $t = td__diff_cpslice($s, $max);
        return ['s' => $t, 'cut' => $long || strlen($t) < strlen($s),
            'empty' => !$long && preg_match('/^[' . Td::JS_WS . ']*$/u', $s) === 1, 'head' => $key, 'long' => $long];
    }

    /** @internal = cleanLabel(). */
    function td__diff_label(string $raw, int $max = 200): string
    {
        $r = td__diff_clean($raw, $max);
        return $r['cut'] ? $r['s'] . '…' : $r['s'];
    }

    /** @internal = keyId(): the raw key up to 1000 code points; a longer one → a unique segment (never merged, too large). */
    function td__diff_keyid(string $k, array &$ctx, string $side): string
    {
        if (!td__diff_cpover($k, 1000)) {
            if (preg_match('//u', $k) === 1) {
                return $k;
            }
            // round 2 A: invalid UTF-8 (PHP native input) — never merged: the display prefix, padded past the 1000-code-point
            // cap with C0 controls (removed from labels), then a per-call counter encoded in C0 controls too
            $ctx['overKeys']++;
            $p = td__diff_cpslice(td__diff_utf8($k), 200);
            $n = strtr((string) $ctx['overKeys'], '0123456789', "\x01\x02\x03\x04\x05\x06\x07\x08\x0B\x0C");
            $id = $p . str_repeat("\x01", 1001 - td__diff_cplen($p)) . "\x0E" . ['a' => "\x0F", 'b' => "\x10", 'i' => "\x11"][$side] . $n;
            $ctx['disp'][$id] = $k; // round 3 #13: the identity matches rows only; labels / paths / JSON keys show the raw key
            return $id;
        }
        $ctx['tooLarge'] = true;
        $ctx['overKeys']++;
        return td__diff_cpslice(td__diff_utf8(td__diff_bytes($k, 4000)), 1000) . '#' . $side . $ctx['overKeys'];
    }

    /** @internal = keyText(): a key as printed in the JSON view (200 code points + `…`). */
    function td__diff_keytext(string $k): string
    {
        return td__diff_cpover($k, 200) ? td__diff_cpslice(td__diff_utf8(td__diff_bytes($k, 800)), 200) . '…' : td__diff_utf8($k);
    }

    /** @internal `{n}` placeholders (strtr: data stays literal). */
    function td__diff_fill(string $t, array $vars): string
    {
        $map = [];
        foreach ($vars as $k => $v) {
            $map['{' . $k . '}'] = (string) $v;
        }
        return strtr($t, $map);
    }

    // --- numbers (QĐ 7a) ---

    /** @internal = canonicalNumber(): ['t' => 'n', 's'] | ['t' => 'u'] (unsafe integer) | ['t' => 'x'] (non-finite). */
    function td__diff_number(int|float $x): array
    {
        $max = 9007199254740991;
        if (is_int($x)) {
            return $x > $max || $x < -$max ? ['t' => 'u'] : ['t' => 'n', 's' => (string) $x];
        }
        if (!is_finite($x)) {
            return ['t' => 'x'];
        }
        if (floor($x) === $x) {
            return abs($x) > $max ? ['t' => 'u'] : ['t' => 'n', 's' => (string) (int) $x];
        }
        return ['t' => 'n', 's' => td__js_number($x)];
    }

    /** @internal = roundDecimal(): half-up on the decimal string. */
    function td__diff_round(string $canon, int $d): string
    {
        $neg = str_starts_with($canon, '-');
        $body = $neg ? substr($canon, 1) : $canon;
        $dot = strpos($body, '.');
        if ($dot === false || strlen($body) - $dot - 1 <= $d) {
            return $canon;
        }
        $int = substr($body, 0, $dot);
        $frac = substr($body, $dot + 1);
        $digits = $int . substr($frac, 0, $d);
        if (ord($frac[$d]) >= 53) {
            $i = strlen($digits) - 1;
            while ($i >= 0) {
                if ($digits[$i] === '9') {
                    $digits[$i] = '0';
                    $i--;
                } else {
                    $digits[$i] = chr(ord($digits[$i]) + 1);
                    break;
                }
            }
            if ($i < 0) {
                $digits = '1' . $digits;
            }
        }
        $il = strlen($digits) - $d;
        $out = (string) preg_replace('/^0+(?=[0-9])/', '', substr($digits, 0, $il));
        $f = rtrim((string) substr($digits, $il), '0');
        if ($out === '') {
            $out = '0';
        }
        $r = $out . ($f !== '' ? '.' . $f : '');
        return $neg && $r !== '0' ? '-' . $r : $r;
    }

    /** @internal = formatNumber(). */
    function td__diff_format_number(string $canon, ?int $decimals, string $unit): string
    {
        $s = $canon;
        if (!preg_match('/[eE]/', $s)) {
            if ($decimals !== null) {
                $s = td__diff_round($s, $decimals);
            }
            $neg = str_starts_with($s, '-');
            $parts = explode('.', $neg ? substr($s, 1) : $s, 2);
            $int = $parts[0];
            $g = $int;
            if (strlen($int) > 3) {
                $head = strlen($int) % 3 ?: 3;
                $g = substr($int, 0, $head);
                for ($i = $head; $i < strlen($int); $i += 3) {
                    $g .= '.' . substr($int, $i, 3);
                }
            }
            $s = ($neg ? '-' : '') . $g . (isset($parts[1]) ? ',' . $parts[1] : '');
        }
        return $unit !== '' ? $s . ' ' . $unit : $s;
    }

    /** @internal = formatDate(). */
    function td__diff_date(string $s): ?string
    {
        if (!preg_match('/^([0-9]{4})-([0-9]{2})-([0-9]{2})$/', $s, $m)) {
            return null;
        }
        $y = (int) $m[1];
        $mo = (int) $m[2];
        $d = (int) $m[3];
        $leap = ($y % 4 === 0 && $y % 100 !== 0) || $y % 400 === 0;
        $dim = [31, $leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
        if ($mo < 1 || $mo > 12 || $d < 1 || $d > $dim[$mo - 1]) {
            return null;
        }
        return $m[3] . '/' . $m[2] . '/' . $m[1];
    }

    // --- key order (QĐ 3a) ---

    /** @internal An array-index key exactly as JS defines it (0 … 4294967294, canonical decimal). */
    function td__diff_is_index(string $k): bool
    {
        if (!preg_match('/^(0|[1-9][0-9]{0,9})$/', $k)) {
            return false;
        }
        return strlen($k) < 10 || strcmp($k, '4294967294') <= 0;
    }

    /**
     * @internal JS own-property order of [key, value] entries: index keys ascending (length, then strcmp), then the others in
     * insertion order.
     */
    function td__diff_order(array $entries): array
    {
        $idx = [];
        $rest = [];
        foreach ($entries as $e) {
            if (td__diff_is_index($e[0])) {
                $idx[] = $e;
            } else {
                $rest[] = $e;
            }
        }
        usort($idx, static fn ($a, $b) => strlen($a[0]) <=> strlen($b[0]) ?: strcmp($a[0], $b[0]));
        return array_merge($idx, $rest);
    }

    // --- values ---

    /** @internal PHP array as a list (array_is_list() of PHP 8.1, here for 8.0). */
    function td__diff_is_list(array $a): bool
    {
        $i = 0;
        foreach ($a as $k => $_) {
            if ($k !== $i++) {
                return false;
            }
        }
        return true;
    }

    /** @internal 'scalar' | 'array' (list) | 'object' (stdClass / associative array) | 'other'. */
    function td__diff_shape(mixed $v): string
    {
        if ($v === null || is_string($v) || is_int($v) || is_float($v) || is_bool($v)) {
            return 'scalar';
        }
        if (is_array($v)) {
            return td__diff_is_list($v) ? 'array' : 'object';
        }
        return $v instanceof \stdClass ? 'object' : 'other';
    }

    /** @internal [key (string), value] entries of an object in JS order (keys always strings). */
    function td__diff_entries(array|\stdClass $o): array
    {
        $out = [];
        foreach ($o as $k => $v) {
            $out[] = [(string) $k, $v];
        }
        return td__diff_order($out);
    }

    /** @internal Number of entries of an object / list. */
    function td__diff_count(array|\stdClass $v): int
    {
        if (is_array($v)) {
            return count($v);
        }
        $n = 0;
        foreach ($v as $_) {
            $n++;
        }
        return $n;
    }

    /** @internal Shared per-diff work budget (round 1 S2): false once spent. */
    function td__diff_canwork(array &$ctx, int $cost): bool
    {
        if ($ctx['work'] >= $cost) {
            return true;
        }
        $ctx['tooLarge'] = true;
        return false;
    }

    /** @internal = strEqual(): bounded string equality 1 / 0 / 2. */
    function td__diff_str_equal(string $a, string $b): int
    {
        [, $xl, $x] = td__diff_head($a, 10000);
        [, $yl, $y] = td__diff_head($b, 10000);
        if ($xl || $yl) {
            return $xl && $yl && $x === $y ? 2 : 0;
        }
        return $x === $y ? 1 : 0;
    }

    /** @internal = deepEqual(): 1 / 0 / 2 (cannot tell). */
    function td__diff_equal(mixed $a, mixed $b, array &$budget, int $depth = 0): int
    {
        if (--$budget['left'] < 0 || $depth > 64) {
            return 2;
        }
        $sa = td__diff_shape($a);
        $sb = td__diff_shape($b);
        if ($sa === 'scalar' && $sb === 'scalar') {
            if ($a === null || $b === null) {
                return $a === null && $b === null ? 1 : 0;
            }
            $na = is_int($a) || is_float($a);
            $nb = is_int($b) || is_float($b);
            if ($na || $nb) {
                if (!$na || !$nb) {
                    return 0;
                }
                $ca = td__diff_number($a);
                $cb = td__diff_number($b);
                if ($ca['t'] !== 'n' || $cb['t'] !== 'n') {
                    return 2;
                }
                return $ca['s'] === $cb['s'] ? 1 : 0;
            }
            if (is_string($a) && is_string($b)) {
                return td__diff_str_equal($a, $b);
            }
            return $a === $b ? 1 : 0;
        }
        if ($sa !== $sb) {
            if ($sa === 'scalar' || $sb === 'scalar') {
                return 0;
            }
            return $sa === 'other' || $sb === 'other' ? 2 : 0;
        }
        if ($sa === 'other') {
            return 2;
        }
        if ($sa === 'array') {
            if (count($a) > 1000 || count($b) > 1000) {
                return 2; // round 2 C: never walk an over-cap container
            }
            if (count($a) !== count($b)) {
                return 0;
            }
            $unsure = false;
            foreach ($a as $i => $x) {
                $r = td__diff_equal($x, $b[$i], $budget, $depth + 1);
                if ($r === 0) {
                    return 0;
                }
                if ($r === 2) {
                    $unsure = true;
                    if ($budget['left'] < 0) {
                        return 2;
                    }
                }
            }
            return $unsure ? 2 : 1;
        }
        if (td__diff_count($a) > 1000 || td__diff_count($b) > 1000) {
            return 2; // round 2 C
        }
        $ea = td__diff_entries($a);
        $eb = td__diff_entries($b);
        if (count($ea) !== count($eb)) {
            return 0;
        }
        $budget['left'] -= count($ea);
        if ($budget['left'] < 0) {
            return 2;
        }
        foreach ([$ea, $eb] as $list) {
            foreach ($list as $e) {
                if (td__diff_cpover($e[0], 1000)) {
                    return 2;
                }
            }
        }
        $mb = [];
        foreach ($eb as $e) {
            $mb['k' . $e[0]] = $e;
        }
        foreach ($ea as $e) {
            if (!isset($mb['k' . $e[0]])) {
                return 0;
            }
        }
        $unsure = false;
        foreach ($ea as $e) {
            $r = td__diff_equal($e[1], $mb['k' . $e[0]][1], $budget, $depth + 1);
            if ($r === 0) {
                return 0;
            }
            if ($r === 2) {
                $unsure = true;
                if ($budget['left'] < 0) {
                    return 2;
                }
            }
        }
        return $unsure ? 2 : 1;
    }

    // --- JSON writer (= JsonWriter of diff-model.js) ---

    /** @internal JSON string literal with the kit escapes (C0, DEL, C1 as \u00xx). */
    function td__diff_json_string(string $s): string
    {
        return '"' . preg_replace_callback('/["\\\\\x{0}-\x{1F}\x{7F}-\x{9F}]/u', static function (array $m): string {
            $c = $m[0];
            $map = ['"' => '\\"', '\\' => '\\\\', "\n" => '\\n', "\r" => '\\r', "\t" => '\\t', "\x08" => '\\b', "\x0C" => '\\f'];
            if (isset($map[$c])) {
                return $map[$c];
            }
            $cp = strlen($c) === 1 ? ord($c) : ((ord($c[0]) & 0x1F) << 6) | (ord($c[1]) & 0x3F);
            return sprintf('\\u%04x', $cp);
        }, $s) . '"';
    }

    /** @internal Budgeted writer state: ['pretty', 'left', 'lines', 'cur', 'cut', 'L', 'masks', 'unsafe']. */
    function td__diff_put(array &$w, string $t): bool
    {
        if ($w['cut']) {
            return false;
        }
        $n = td__diff_u16($t);
        if ($n > $w['left']) {
            $w['cut'] = true;
            return false;
        }
        $w['left'] -= $n;
        $w['cur'] .= $t;
        return true;
    }

    function td__diff_nl(array &$w, int $indent): bool
    {
        if (!$w['pretty'] || $w['cut']) {
            return !$w['cut'];
        }
        if (1 + $indent > $w['left']) {
            $w['cut'] = true;
            return false;
        }
        $w['left'] -= 1 + $indent;
        $w['lines'][] = $w['cur'];
        $w['cur'] = str_repeat(' ', $indent);
        return true;
    }

    function td__diff_wscalar(array &$w, mixed $v): string
    {
        if ($v === null) {
            return 'null';
        }
        if (is_string($v)) {
            $r = td__diff_clean($v, 10000);
            return td__diff_json_string($r['cut'] ? $r['s'] . '…' : $r['s']);
        }
        if (is_bool($v)) {
            return $v ? 'true' : 'false';
        }
        $c = td__diff_number($v);
        if ($c['t'] === 'n') {
            return $c['s'];
        }
        $w['unsafe'] = true;
        return td__diff_json_string($c['t'] === 'u' ? $w['L']['unsafeNumber'] : $w['L']['unsupported']);
    }

    function td__diff_wvalue(array &$w, mixed $v, array $path, int $indent, array $anc): void
    {
        if ($w['cut']) {
            return;
        }
        $shape = td__diff_shape($v);
        if ($shape === 'scalar') {
            td__diff_put($w, td__diff_wscalar($w, $v));
            return;
        }
        if ($shape === 'other') {
            td__diff_put($w, td__diff_json_string($w['L']['unsupported']));
            return;
        }
        if (is_object($v) && in_array($v, $anc, true)) {
            td__diff_put($w, td__diff_json_string($w['L']['cycle']));
            return;
        }
        if (count($anc) >= 32) {
            td__diff_put($w, td__diff_json_string('…'));
            return;
        }
        $arr = $shape === 'array';
        $entries = $arr ? null : td__diff_entries($v);
        $len = $arr ? count($v) : count($entries);
        if ($len === 0) {
            td__diff_put($w, $arr ? '[]' : '{}');
            return;
        }
        if ($arr && td__diff_maskbelow($w['masks'], $path) && td__diff_masked_list($v, $len, $path, $w['masks'])) {
            td__diff_put($w, td__diff_json_string($w['L']['masked']));
            return;
        }
        if (!td__diff_put($w, $arr ? '[' : '{')) {
            return;
        }
        $anc[] = $v;
        for ($i = 0; $i < $len && !$w['cut']; $i++) {
            if ($i > 0 && !td__diff_put($w, ',')) {
                break;
            }
            if ($w['pretty']) {
                if (!td__diff_nl($w, $indent + 2)) {
                    break;
                }
            } elseif ($i > 0 && !td__diff_put($w, ' ')) {
                break;
            }
            $seg = $arr ? $i : (td__diff_cpover($entries[$i][0], 1000) || preg_match('//u', $entries[$i][0]) !== 1 ? null : $entries[$i][0]);
            if (!$arr && !td__diff_put($w, td__diff_json_string(td__diff_keytext($entries[$i][0])) . ': ')) {
                break;
            }
            $p = array_merge($path, [$seg]);
            if ($seg !== null && td__diff_masked($w['masks'], $p)) {
                td__diff_put($w, td__diff_json_string($w['L']['masked']));
                continue;
            }
            td__diff_wvalue($w, $arr ? $v[$i] : $entries[$i][1], $p, $indent + 2, $anc);
        }
        if ($w['cut']) {
            return;
        }
        if ($w['pretty'] && !td__diff_nl($w, $indent)) {
            return;
        }
        td__diff_put($w, $arr ? ']' : '}');
    }

    function td__diff_writer(array $L, bool $pretty, int $budget, array $masks): array
    {
        return ['pretty' => $pretty, 'left' => $budget, 'lines' => [], 'cur' => '', 'cut' => false, 'L' => $L, 'masks' => $masks,
            'unsafe' => false];
    }

    function td__diff_wtext(array $w): string
    {
        return $w['pretty'] ? implode("\n", array_merge($w['lines'], [$w['cur']])) : $w['cur'];
    }

    // --- masks / FieldDefs ---

    function td__diff_prefix(array $pre, array $path): bool
    {
        if (count($pre) > count($path)) {
            return false;
        }
        foreach ($pre as $i => $s) {
            if ($s !== $path[$i]) {
                return false;
            }
        }
        return true;
    }

    function td__diff_masked(array $masks, array $path): bool
    {
        foreach ($masks as $m) {
            if (td__diff_prefix($m, $path)) {
                return true;
            }
        }
        return false;
    }

    /** @internal A masked FieldDef lies strictly below $path. */
    function td__diff_maskbelow(array $masks, array $path): bool
    {
        foreach ($masks as $m) {
            if (count($m) > count($path) && td__diff_prefix($path, $m)) {
                return true;
            }
        }
        return false;
    }

    /** @internal = maskedList(): the inspected, unmasked elements are all scalars. */
    function td__diff_masked_list(array $v, int $len, array $path, array $masks): bool
    {
        $n = min($len, 200);
        for ($i = 0; $i < $n; $i++) {
            if (td__diff_masked($masks, array_merge($path, [$i]))) {
                continue;
            }
            if (td__diff_shape($v[$i]) !== 'scalar') {
                return false;
            }
        }
        return true;
    }

    /** @internal A FieldDef / item property (array or stdClass); $has = whether it exists. */
    function td__diff_get(array|\stdClass $o, string $k, ?bool &$has = null): mixed
    {
        if (is_array($o)) {
            $has = array_key_exists($k, $o);
            return $has ? $o[$k] : null;
        }
        $has = property_exists($o, $k);
        return $has ? $o->{$k} : null;
    }

    /** @internal label / type / options / decimals / unit / masked (= readOpts()). */
    function td__diff_opts(array|\stdClass $o): array
    {
        $label = td__diff_get($o, 'label');
        $label = is_string($label) ? td__diff_label($label) : '';
        $type = td__diff_get($o, 'type');
        $options = td__diff_get($o, 'options');
        $dec = td__diff_get($o, 'decimals');
        $unit = td__diff_get($o, 'unit');
        return [
            'label' => $label !== '' ? $label : null,
            'type' => in_array($type, ['text', 'number', 'money', 'boolean', 'date', 'enum', 'list', 'json'], true) ? $type : null,
            'options' => is_array($options) || $options instanceof \stdClass ? $options : null,
            'decimals' => is_int($dec) || (is_float($dec) && is_finite($dec)) ? (int) min(6, max(0, $dec < 0 ? ceil($dec) : floor($dec))) : null,
            'unit' => is_string($unit) ? td__diff_label($unit, 20) : null,
            'masked' => td__diff_get($o, 'masked') === true,
        ];
    }

    /** @internal Valid FieldDefs (= readFields()); invalid ones → warning codes `field:i`. Segments stay RAW. */
    function td__diff_fields(mixed $fields, array &$warn): array
    {
        $out = [];
        if ($fields === null) {
            return $out;
        }
        if (!is_array($fields) || !td__diff_is_list($fields)) {
            $warn[] = 'fields';
            return $out;
        }
        if (count($fields) > 200) {
            $warn[] = 'fields';
        }
        foreach (array_slice($fields, 0, 200) as $i => $f) {
            $path = null;
            if (is_array($f) || $f instanceof \stdClass) {
                $p = td__diff_get($f, 'path');
                if (is_string($p)) {
                    $p = [$p];
                }
                if (is_array($p) && td__diff_is_list($p) && count($p) >= 1 && count($p) <= 7) {
                    $path = [];
                    foreach ($p as $s) {
                        if (is_string($s) && !td__diff_cpover($s, 200) && preg_match('//u', $s) === 1) {
                            $path[] = $s;
                        } elseif (is_int($s) && $s >= 0 && $s <= 9007199254740991) {
                            $path[] = $s;
                        } else {
                            $path = null;
                            break;
                        }
                    }
                }
            }
            if ($path === null) {
                $warn[] = 'field:' . $i;
                continue;
            }
            $out[] = ['path' => $path] + td__diff_opts($f);
        }
        return $out;
    }

    function td__diff_option(mixed $options, string $code): ?string
    {
        if ($options === null) {
            return null;
        }
        $v = td__diff_get($options, $code, $has);
        return $has && is_string($v) ? td__diff_label($v) : null;
    }

    // --- descriptors (= diff-model.js) ---

    function td__diff_scalar(mixed $v, array &$ctx, int $max = 10000): array
    {
        if ($v === null) {
            return ['t' => 'e'];
        }
        if (is_string($v)) {
            $r = td__diff_clean($v, $max);
            return $r['empty'] ? ['t' => 'e'] : ['t' => 's', 'key' => $r['head'], 'long' => $r['long'], 's' => $r['s'], 'cut' => $r['cut']];
        }
        if (is_bool($v)) {
            return ['t' => 'b', 'v' => $v];
        }
        $c = td__diff_number($v);
        if ($c['t'] !== 'n') {
            $ctx['unsafe'] = true;
        }
        return $c;
    }

    /** @internal = listOf(): ['k' => 'list', 'vals'] | ['k' => 'masked'] | ['k' => 'no'] | ['k' => 'skip']. */
    function td__diff_list_of(array $v, int $len, array $path, array &$ctx): array
    {
        $n = min($len, 200);
        $masked = td__diff_maskbelow($ctx['masks'], $path);
        // round 3 #14: a descendant mask is checked FIRST — without budget the array is conservatively one masked leaf
        if (!td__diff_canwork($ctx, $n)) {
            return $masked ? ['k' => 'masked'] : ['k' => 'skip'];
        }
        $ctx['work'] -= $n;
        $vals = [];
        for ($i = 0; $i < $n; $i++) {
            if (td__diff_masked($ctx['masks'], array_merge($path, [$i]))) {
                $masked = true;
                continue;
            }
            if (td__diff_shape($v[$i]) !== 'scalar') {
                return ['k' => 'no'];
            }
            $vals[] = $v[$i];
        }
        return $masked ? ['k' => 'masked'] : ['k' => 'list', 'vals' => $vals];
    }

    /** @internal = jsonDesc(): a value through the bounded one-line JSON writer. */
    function td__diff_json_desc(mixed $v, array $path, array &$ctx): array
    {
        $w = td__diff_writer($ctx['L'], false, 10000, $ctx['masks']);
        td__diff_wvalue($w, $v, $path, 0, []);
        if ($w['unsafe']) {
            $ctx['unsafe'] = true;
        }
        return ['t' => 'j', 's' => td__diff_wtext($w), 'cut' => $w['cut'], 'ref' => $v];
    }

    /** @internal = scalarLeaf(). */
    function td__diff_scalar_leaf(mixed $v, ?string $type, array $path, array &$ctx): array
    {
        $d = td__diff_scalar($v, $ctx);
        return $d['t'] === 'e' || $type !== 'json' ? $d : td__diff_json_desc($v, $path, $ctx);
    }

    function td__diff_list_desc(array $vals, int $len, array &$ctx): array
    {
        $items = [];
        foreach ($vals as $x) {
            $items[] = td__diff_scalar($x, $ctx, 200);
        }
        return ['t' => 'l', 'items' => $items, 'len' => $len];
    }

    /** @internal = containerLeaf(). */
    function td__diff_container_leaf(mixed $v, string $shape, array $path, array &$ctx, ?string $type): array
    {
        if ($shape === 'other') {
            return ['t' => 'note', 's' => $ctx['L']['unsupported']];
        }
        $arr = $shape === 'array';
        $len = td__diff_count($v);
        if ($len === 0) {
            return ['t' => 'e'];
        }
        if ($len > 1000) {
            $ctx['tooLarge'] = true;
            return ['t' => 'note', 's' => td__diff_fill($arr ? $ctx['L']['arraySummary'] : $ctx['L']['objectSummary'], ['n' => $len])];
        }
        if ($arr) {
            $l = td__diff_list_of($v, $len, $path, $ctx);
            if ($l['k'] === 'masked') {
                return ['t' => 'm'];
            }
            if ($l['k'] === 'skip') {
                return ['t' => 'note', 's' => td__diff_fill($ctx['L']['arraySummary'], ['n' => $len])];
            }
            if ($l['k'] === 'list') {
                return $type === 'json' ? td__diff_json_desc($v, $path, $ctx) : td__diff_list_desc($l['vals'], $len, $ctx);
            }
        }
        return td__diff_json_desc($v, $path, $ctx);
    }

    function td__diff_unique(array $d): bool
    {
        return $d['t'] === 'u' || $d['t'] === 'x' || ($d['t'] === 's' && $d['long']);
    }

    function td__diff_elem_key(array $d, int $i, string $side): string
    {
        if (td__diff_unique($d)) {
            return '!' . $side . $i;
        }
        switch ($d['t']) {
            case 's':
                return 's' . $d['key'];
            case 'n':
                return 'n' . $d['s'];
            case 'b':
                return $d['v'] ? 'b1' : 'b0';
        }
        return 'e';
    }

    /** @internal = setEqual() (round 2 B: an absence is certain only against a fully inspected opposite side). */
    function td__diff_set_equal(array $a, array $b, array &$ctx): int
    {
        $cost = count($a['items']) + count($b['items']);
        if (!td__diff_canwork($ctx, $cost)) {
            return 2;
        }
        $ctx['work'] -= $cost;
        $ka = [];
        $kb = [];
        $ua = 0;
        $ub = 0;
        foreach ($a['items'] as $i => $x) {
            if (td__diff_unique($x)) {
                $ua++;
            } else {
                $ka['k' . td__diff_elem_key($x, $i, 'a')] = true;
            }
        }
        foreach ($b['items'] as $i => $x) {
            if (td__diff_unique($x)) {
                $ub++;
            } else {
                $kb['k' . td__diff_elem_key($x, $i, 'b')] = true;
            }
        }
        $aOnly = false;
        $bOnly = false;
        foreach ($ka as $k => $_) {
            if (!isset($kb[$k])) {
                $aOnly = true;
                break;
            }
        }
        foreach ($kb as $k => $_) {
            if (!isset($ka[$k])) {
                $bOnly = true;
                break;
            }
        }
        $ca = $a['len'] === count($a['items']);
        $cb = $b['len'] === count($b['items']);
        if (($aOnly && $cb) || ($bOnly && $ca) || ($ua > 0 && $ub === 0 && $cb) || ($ub > 0 && $ua === 0 && $ca)) {
            return 0;
        }
        return $aOnly || $bOnly || $ua > 0 || $ub > 0 || !$ca || !$cb ? 2 : 1;
    }

    function td__diff_desc_equal(array $a, array $b, array &$ctx): int
    {
        if (in_array($a['t'], ['u', 'x'], true) || in_array($b['t'], ['u', 'x'], true)) {
            return 2;
        }
        if ($a['t'] === 'note' && !array_key_exists('ref', $a)) {
            return 2;
        }
        if ($b['t'] === 'note' && !array_key_exists('ref', $b)) {
            return 2;
        }
        $ra = $a['t'] === 'j' || $a['t'] === 'note';
        $rb = $b['t'] === 'j' || $b['t'] === 'note';
        if ($ra || $rb) {
            if (!($ra && $rb)) {
                return 0;
            }
            if (!td__diff_canwork($ctx, 10000)) {
                return 2;
            }
            $budget = ['left' => 10000];
            $start = $budget['left'];
            $r = td__diff_equal($a['ref'], $b['ref'], $budget);
            $ctx['work'] -= $start - max($budget['left'], 0);
            return $r;
        }
        if ($a['t'] !== $b['t']) {
            return 0;
        }
        switch ($a['t']) {
            case 's':
                if ($a['long'] || $b['long']) {
                    return $a['long'] && $b['long'] && $a['key'] === $b['key'] ? 2 : 0;
                }
                return $a['key'] === $b['key'] ? 1 : 0;
            case 'n':
                return $a['s'] === $b['s'] ? 1 : 0;
            case 'b':
                return $a['v'] === $b['v'] ? 1 : 0;
            case 'l':
                return td__diff_set_equal($a, $b, $ctx);
        }
        return 0;
    }

    function td__diff_kind(array $b, array $a, array &$ctx): array
    {
        $eb = $b['t'] === 'e';
        $ea = $a['t'] === 'e';
        if ($eb && $ea) {
            return ['unchanged', false];
        }
        if ($eb) {
            return ['added', false];
        }
        if ($ea) {
            return ['removed', false];
        }
        $r = td__diff_desc_equal($b, $a, $ctx);
        return $r === 1 ? ['unchanged', false] : ['changed', $r === 2];
    }

    /** @internal = scalarText(): ['s', 'note', 'cut']. */
    function td__diff_scalar_text(array $d, ?string $type, array $def, array $L, bool $inList): array
    {
        $unit = static fn (): string => $def['unit'] !== null ? $def['unit'] : ($type === 'money' ? '₫' : '');
        switch ($d['t']) {
            case 'e':
                return ['s' => '—', 'note' => true, 'cut' => false];
            case 'u':
                return ['s' => $L['unsafeNumber'], 'note' => true, 'cut' => false];
            case 'x':
                return ['s' => $L['unsupported'], 'note' => true, 'cut' => false];
            case 'b':
                $o = $type === 'enum' ? td__diff_option($def['options'], $d['v'] ? 'true' : 'false') : null;
                return ['s' => $o ?? ($d['v'] ? $L['yes'] : $L['no']), 'note' => false, 'cut' => false];
            case 'n':
                if ($type === 'enum') {
                    return ['s' => td__diff_option($def['options'], $d['s']) ?? $d['s'], 'note' => false, 'cut' => false];
                }
                if ($type === 'text') {
                    return ['s' => $d['s'], 'note' => false, 'cut' => false];
                }
                return ['s' => td__diff_format_number($d['s'], $def['decimals'], $unit()), 'note' => false, 'cut' => false];
        }
        if ($type === 'enum') {
            $o = $d['long'] ? null : td__diff_option($def['options'], $d['key']);
            if ($o !== null) {
                return ['s' => $o, 'note' => false, 'cut' => false];
            }
        } elseif ($type === 'date') {
            $f = td__diff_date($d['s']);
            if ($f !== null) {
                return ['s' => $f, 'note' => false, 'cut' => false];
            }
        } elseif (($type === 'number' || $type === 'money') && !$d['cut'] && preg_match('/^-?(0|[1-9][0-9]*)(\.[0-9]+)?$/', $d['s'])) {
            return ['s' => td__diff_format_number($d['s'] === '-0' ? '0' : $d['s'], $def['decimals'], $unit()), 'note' => false, 'cut' => false];
        }
        return $inList ? ['s' => $d['cut'] ? $d['s'] . '…' : $d['s'], 'note' => false, 'cut' => false] : ['s' => $d['s'], 'note' => false, 'cut' => $d['cut']];
    }

    /** @internal = cellOf(). */
    function td__diff_cell(array $d, string $type, array $def, array $L, array $other, string $marks): ?array
    {
        switch ($d['t']) {
            case 'e':
                return null;
            case 'm':
                return ['k' => 'masked'];
            case 'u':
                return ['k' => 'note', 's' => $L['unsafeNumber']];
            case 'x':
                return ['k' => 'note', 's' => $L['unsupported']];
            case 'note':
                return ['k' => 'note', 's' => $d['s']];
            case 'j':
                return ['k' => 'json', 's' => $d['s'], 'cut' => $d['cut']];
            case 'l':
                $set = null;
                if ($marks !== '' && $other['t'] === 'l' && $other['len'] === count($other['items'])) {
                    $set = [];
                    foreach ($other['items'] as $i => $x) {
                        $set['k' . td__diff_elem_key($x, $i, 'o')] = true;
                    }
                }
                $items = [];
                foreach ($d['items'] as $i => $x) {
                    $c = td__diff_scalar_text($x, $type === 'enum' ? 'enum' : null, $def, $L, true);
                    $items[] = ['s' => $c['s'], 'note' => $c['note'],
                        'm' => $set !== null ? (isset($set['k' . td__diff_elem_key($x, $i, 's')]) ? '' : $marks) : ''];
                }
                return ['k' => 'list', 'items' => $items, 'more' => $d['len'] - count($d['items'])];
        }
        $c = td__diff_scalar_text($d, $type, $def, $L, false);
        return $c['note'] ? ['k' => 'note', 's' => $c['s']] : ['k' => 'text', 's' => $c['s'], 'cut' => $c['cut']];
    }

    function td__diff_infer(array $a, array $b): string
    {
        $d = $a['t'] !== 'e' && $a['t'] !== 'm' ? $a : $b;
        switch ($d['t']) {
            case 'n':
            case 'u':
            case 'x':
                return 'number';
            case 'b':
                return 'boolean';
            case 'l':
                return 'list';
            case 'j':
                return 'json';
        }
        return 'text';
    }

    // --- flattening (= flatten()) ---

    function td__diff_type_at(array $fields, array $path): ?string
    {
        foreach ($fields as $f) {
            if (count($f['path']) === count($path) && td__diff_prefix($f['path'], $path)) {
                return $f['type'];
            }
        }
        return null;
    }

    function td__diff_flatten(mixed $root, array &$ctx, string $side): array
    {
        $map = [];
        $st = ['left' => 10000, 'stop' => false];
        $tick = static function (int $n) use (&$st, &$ctx): bool {
            if ($st['stop']) {
                return false;
            }
            if ($st['left'] < $n) {
                $st['stop'] = true;
                $st['left'] = 0;
                $ctx['tooLarge'] = true;
                return false;
            }
            $st['left'] -= $n;
            return true;
        };
        $emit = static function (array $path, array $desc) use (&$map): void {
            $id = json_encode($path, Td::DIFF_JSON);
            if (!isset($map['k' . $id])) {
                $map['k' . $id] = ['id' => $id, 'path' => $path, 'desc' => $desc];
            }
        };
        $walk = static function (mixed $v, array $path, array $anc) use (&$walk, &$ctx, &$st, $tick, $emit, $side): void {
            if (!$tick(1)) {
                return;
            }
            $shape = td__diff_shape($v);
            $M = ['t' => 'm'];
            $masks = $ctx['masks'];
            if ($shape === 'scalar') {
                if ($path && td__diff_maskbelow($masks, $path)) {
                    $emit($path, $M);
                } elseif ($path || $v !== null) {
                    $emit($path, td__diff_scalar_leaf($v, td__diff_type_at($ctx['fields'], $path), $path, $ctx));
                }
                return;
            }
            if (is_object($v) && in_array($v, $anc, true)) {
                $emit($path, ['t' => 'note', 's' => $ctx['L']['cycle']]);
                return;
            }
            $below = td__diff_maskbelow($masks, $path);
            if ($shape === 'other') {
                $emit($path, $below ? $M : td__diff_container_leaf($v, $shape, $path, $ctx, null));
                return;
            }
            $arr = $shape === 'array';
            $len = td__diff_count($v);
            if ($len === 0) {
                if ($path) {
                    $emit($path, $below ? $M : ['t' => 'e']);
                }
                return;
            }
            if ($len > 1000 || count($path) >= 6) {
                $emit($path, $below ? $M : td__diff_container_leaf($v, $shape, $path, $ctx, td__diff_type_at($ctx['fields'], $path)));
                return;
            }
            if ($arr) {
                $l = td__diff_list_of($v, $len, $path, $ctx);
                if ($l['k'] === 'masked') {
                    $emit($path, $M);
                    return;
                }
                if ($l['k'] === 'skip') {
                    $emit($path, ['t' => 'note', 's' => td__diff_fill($ctx['L']['arraySummary'], ['n' => $len])]);
                    return;
                }
                if ($l['k'] === 'list') {
                    $emit($path, td__diff_type_at($ctx['fields'], $path) === 'json' ? td__diff_json_desc($v, $path, $ctx)
                        : td__diff_list_desc($l['vals'], $len, $ctx));
                    return;
                }
                $anc[] = $v;
                foreach ($v as $i => $x) {
                    if ($st['stop']) {
                        break;
                    }
                    $p = array_merge($path, [$i]);
                    if (td__diff_masked($masks, $p)) {
                        if ($tick(1)) {
                            $emit($p, $M);
                        }
                        continue;
                    }
                    $walk($x, $p, $anc);
                }
                return;
            }
            $anc[] = $v;
            foreach (td__diff_entries($v) as $e) {
                if ($st['stop']) {
                    break;
                }
                $p = array_merge($path, [td__diff_keyid($e[0], $ctx, $side)]);
                if (td__diff_masked($masks, $p)) {
                    if ($tick(1)) {
                        $emit($p, $M);
                    }
                    continue;
                }
                $walk($e[1], $p, $anc);
            }
        };
        $walk($root, [], []);
        return $map;
    }

    function td__diff_seg_text(string|int $seg, array $disp = []): string
    {
        return is_int($seg) ? '#' . ($seg + 1) : td__diff_label($disp[$seg] ?? $seg);
    }

    /** @internal round 3 #13: a path as shown (an invalid-UTF-8 key → its U+FFFD text, never its internal identity). */
    function td__diff_disp_path(array $path, array $disp): array
    {
        foreach ($path as $i => $seg) {
            if (is_string($seg) && isset($disp[$seg])) {
                $path[$i] = td__diff_utf8($disp[$seg]);
            }
        }
        return $path;
    }

    function td__diff_row_label(array $path, array $fields, array $L, array $disp = []): string
    {
        if (!$path) {
            return $L['root'];
        }
        foreach ($fields as $f) {
            if ($f['label'] !== null && count($f['path']) === count($path) && td__diff_prefix($f['path'], $path)) {
                return $f['label'];
            }
        }
        $best = null;
        foreach ($fields as $f) {
            if ($f['label'] !== null && count($f['path']) < count($path) && td__diff_prefix($f['path'], $path)
                && ($best === null || count($f['path']) > count($best['path']))) {
                $best = $f;
            }
        }
        $parts = [];
        if ($best) {
            $parts[] = $best['label'];
        }
        for ($i = $best ? count($best['path']) : 0; $i < count($path); $i++) {
            $parts[] = td__diff_seg_text($path[$i], $disp);
        }
        $s = implode(' › ', $parts);
        return td__diff_cplen($s) > 200 ? td__diff_cpslice($s, 200) . '…' : $s;
    }

    /**
     * @internal Pretty JSON of one side (QĐ 13): [text, cut]. `$entries` (items mode) = ordered [key, view] where view =
     * ['masked' => true, 'text'] | ['masked' => false, 'value'].
     */
    function td__diff_pretty(mixed $v, array &$ctx, ?array $entries): array
    {
        $w = td__diff_writer($ctx['L'], true, 100000, $ctx['masks']);
        if ($entries !== null) {
            $list = td__diff_order($entries);
            if (!$list) {
                td__diff_put($w, '{}');
            } elseif (td__diff_put($w, '{')) {
                foreach ($list as $i => $e) {
                    if ($w['cut']) {
                        break;
                    }
                    if ($i > 0 && !td__diff_put($w, ',')) {
                        break;
                    }
                    if (!td__diff_nl($w, 2)) {
                        break;
                    }
                    if (!td__diff_put($w, td__diff_json_string(td__diff_keytext($ctx['disp'][$e[0]] ?? $e[0])) . ': ')) {
                        break;
                    }
                    if ($e[1]['masked']) {
                        td__diff_put($w, td__diff_wscalar($w, $e[1]['text']));
                    } else {
                        td__diff_wvalue($w, $e[1]['value'], [$e[0]], 2, []);
                    }
                }
                if (!$w['cut'] && td__diff_nl($w, 0)) {
                    td__diff_put($w, '}');
                }
            }
        } else {
            td__diff_wvalue($w, $v, [], 0, []);
        }
        if ($w['unsafe']) {
            $ctx['unsafe'] = true; // round 1 I6
        }
        return [$w['cut'] ? implode("\n", $w['lines']) : td__diff_wtext($w), $w['cut']];
    }

    /** @internal A snapshot side (QĐ 19): JSON string → decoded (objects stay stdClass); [value, note|null]. */
    function td__diff_side(mixed $v): array
    {
        if (!is_string($v)) {
            return [$v, null];
        }
        if (strlen($v) > 2 * 1024 * 1024) {
            return [null, 'tooLarge'];
        }
        try {
            return [json_decode($v, false, 64, JSON_THROW_ON_ERROR), null];
        } catch (\JsonException $e) {
            return [null, 'invalidJson'];
        }
    }

    /**
     * @internal = normalize() of src/utils/diff-model.js (without the JS-only cases). Input: ['items' => …] or
     * ['before', 'after', 'fields', 'decode' (JSON strings)]. Warnings → ONE E_USER_WARNING per call (codes only).
     */
    function td__diff_model(array $input, array $L, bool $json, string $fn): array
    {
        $warn = [];
        $ctx = ['L' => $L, 'tooLarge' => false, 'unsafe' => false, 'work' => 100000, 'overKeys' => 0, 'masks' => [], 'fields' => [], 'disp' => []];
        $rows = [];
        $sides = null;
        $notes0 = [];
        $mk = static fn (): array => ['label' => null, 'type' => null, 'options' => null, 'decimals' => null, 'unit' => null, 'masked' => false];
        if (array_key_exists('items', $input) && $input['items'] !== null) {
            $list = $input['items'];
            if (!is_array($list) || !td__diff_is_list($list)) {
                $warn[] = 'items';
                $list = [];
            }
            if (count($list) > 1000) {
                $ctx['tooLarge'] = true;
            }
            $eb = $json ? [] : null;
            $ea = $json ? [] : null;
            $end = min(count($list), 1000);
            for ($ii = 0; $ii < $end; $ii++) {
                if (!td__diff_canwork($ctx, 1)) {
                    break; // round 3 #15: no further item is read once the budget is spent
                }
                $ctx['work'] -= 1;
                $raw = $list[$ii];
                if (!(is_array($raw) && !td__diff_is_list($raw)) && !($raw instanceof \stdClass)) {
                    $warn[] = 'item';
                    continue;
                }
                $key = td__diff_get($raw, 'key');
                if (is_int($key) || is_float($key)) {
                    $c = td__diff_number($key);
                    $key = $c['t'] === 'n' ? $c['s'] : null;
                }
                if (!is_string($key) || $key === '') {
                    $warn[] = 'item';
                    continue;
                }
                $seg = td__diff_keyid($key, $ctx, 'i');
                $o = td__diff_opts($raw);
                $kindIn = td__diff_get($raw, 'kind', $hasKind);
                $kind = in_array($kindIn, ['added', 'removed', 'changed', 'unchanged'], true) ? $kindIn : null;
                if ($hasKind && $kind === null) {
                    $warn[] = 'kind';
                }
                $bView = null;
                $aView = null;
                if ($o['masked']) {
                    $sideOf = static function (string $k) use ($raw, $L, &$ctx): array {
                        $v = td__diff_get($raw, $k);
                        if (!is_string($v)) {
                            return [['t' => 'm'], ['masked' => true, 'text' => $L['masked']]];
                        }
                        return [td__diff_scalar($v, $ctx), ['masked' => true, 'text' => $v]];
                    };
                    [$b, $bView] = $sideOf('before');
                    [$a, $aView] = $sideOf('after');
                    if ($kind === null) {
                        $kind = $b['t'] !== 'm' && $a['t'] !== 'm' ? td__diff_kind($b, $a, $ctx)[0] : 'changed';
                    }
                } else {
                    $leaf = static function (string $k) use ($raw, $seg, $o, &$ctx): array {
                        $v = td__diff_get($raw, $k, $has);
                        $shape = td__diff_shape($v);
                        $d = $shape === 'scalar' ? td__diff_scalar_leaf($v, $o['type'], [$seg], $ctx)
                            : td__diff_container_leaf($v, $shape, [$seg], $ctx, $o['type']);
                        return [$d, $has ? ['masked' => false, 'value' => $v] : null];
                    };
                    [$b, $bView] = $leaf('before');
                    [$a, $aView] = $leaf('after');
                }
                $uncertain = false;
                if ($kind === null) {
                    [$kind, $uncertain] = td__diff_kind($b, $a, $ctx);
                }
                $rows[] = ['path' => [$seg], 'label' => $o['label'] ?? td__diff_label($key), 'kind' => $kind, 'uncertain' => $uncertain,
                    'masked' => $o['masked'], 'type' => $o['type'] ?? td__diff_infer($a, $b), 'b' => $b, 'a' => $a, 'def' => $o];
                if ($json) {
                    foreach ([[&$eb, $bView], [&$ea, $aView]] as [&$m, $view]) {
                        if ($view === null) {
                            continue;
                        }
                        $found = false;
                        foreach ($m as $j => $e) {
                            if ($e[0] === $seg) {
                                $m[$j][1] = $view;
                                $found = true;
                                break;
                            }
                        }
                        if (!$found) {
                            $m[] = [$seg, $view];
                        }
                    }
                    unset($m);
                }
            }
            if ($json) {
                $sides = [td__diff_pretty(null, $ctx, $eb), td__diff_pretty(null, $ctx, $ea)];
            }
        } else {
            $fields = td__diff_fields($input['fields'] ?? null, $warn);
            $ctx['fields'] = $fields;
            foreach ($fields as $f) {
                if ($f['masked']) {
                    $ctx['masks'][] = $f['path'];
                }
            }
            $before = $input['before'] ?? null;
            $after = $input['after'] ?? null;
            if (!empty($input['decode'])) {
                [$before, $nb] = td__diff_side($before);
                [$after, $na] = td__diff_side($after);
                foreach ([$nb, $na] as $n) {
                    if ($n !== null && !in_array($n, $notes0, true)) {
                        $notes0[] = $n;
                    }
                }
                if ($notes0) {
                    $before = null;
                    $after = null;
                    $json = false;
                }
            }
            $fa = td__diff_flatten($after, $ctx, 'a');
            $fb = td__diff_flatten($before, $ctx, 'b');
            $ids = array_keys($fa);
            foreach (array_keys($fb) as $k) {
                if (!isset($fa[$k])) {
                    $ids[] = $k;
                }
            }
            $tmp = [];
            foreach ($ids as $i => $k) {
                $e = $fa[$k] ?? $fb[$k];
                $r = PHP_INT_MAX;
                foreach ($fields as $fi => $f) {
                    if (td__diff_prefix($f['path'], $e['path'])) {
                        $r = $fi;
                        break;
                    }
                }
                $tmp[] = ['k' => $k, 'path' => $e['path'], 'i' => $i, 'r' => $r];
            }
            usort($tmp, static fn ($x, $y) => $x['r'] <=> $y['r'] ?: $x['i'] <=> $y['i']);
            foreach ($tmp as $t) {
                $b = isset($fb[$t['k']]) ? $fb[$t['k']]['desc'] : ['t' => 'e'];
                $a = isset($fa[$t['k']]) ? $fa[$t['k']]['desc'] : ['t' => 'e'];
                $def = null;
                foreach ($fields as $f) {
                    if (count($f['path']) === count($t['path']) && td__diff_prefix($f['path'], $t['path'])) {
                        $def = $f;
                        break;
                    }
                }
                $def ??= $mk();
                $masked = $b['t'] === 'm' || $a['t'] === 'm';
                $uncertain = false;
                if ($masked) {
                    $kind = 'changed';
                } else {
                    [$kind, $uncertain] = td__diff_kind($b, $a, $ctx);
                }
                $M = ['t' => 'm'];
                $rows[] = ['path' => $t['path'], 'label' => td__diff_row_label($t['path'], $fields, $L, $ctx['disp']), 'kind' => $kind,
                    'uncertain' => $uncertain, 'masked' => $masked, 'type' => $def['type'] ?? td__diff_infer($a, $b),
                    'b' => $masked ? $M : $b, 'a' => $masked ? $M : $a, 'def' => $def];
            }
            if ($json) {
                $sides = [td__diff_pretty($before, $ctx, null), td__diff_pretty($after, $ctx, null)];
            }
        }

        $counts = ['added' => 0, 'removed' => 0, 'changed' => 0, 'unchanged' => 0, 'hidden' => 0, 'truncated' => false];
        foreach ($rows as $r) {
            $counts[$r['kind']]++;
        }
        $keepChanged = min(count($rows) - $counts['unchanged'], 500);
        $keepUnchanged = min($counts['unchanged'], 500 - $keepChanged);
        $keptChanged = 0;
        $kept = [];
        foreach ($rows as $r) {
            if ($r['kind'] === 'unchanged') {
                if ($keepUnchanged > 0) {
                    $keepUnchanged--;
                    $kept[] = $r;
                }
            } elseif ($keptChanged < $keepChanged) {
                $keptChanged++;
                $kept[] = $r;
            }
        }
        $counts['hidden'] = count($rows) - count($kept);
        $used = 0;
        $over = false;
        $budget = static function (?array $c) use (&$used, &$over): ?array {
            if ($c === null) {
                return $c;
            }
            if ($c['k'] === 'list') {
                $keep = [];
                $cell = 0;
                foreach ($c['items'] as $it) {
                    $n = td__diff_cplen($it['s']);
                    if (!$over && $used + $n <= 300000) {
                        $used += $n;
                        $keep[] = $it;
                        continue;
                    }
                    $over = true;
                    if ($cell + $n > 300) {
                        break;
                    }
                    $cell += $n;
                    $keep[] = $it;
                }
                return count($keep) === count($c['items']) ? $c : ['k' => 'list', 'items' => $keep, 'more' => $c['more'] + count($c['items']) - count($keep)];
            }
            if ($c['k'] !== 'text' && $c['k'] !== 'json') {
                return $c;
            }
            $n = td__diff_cplen($c['s']);
            if (!$over && $used + $n <= 300000) {
                $used += $n;
                return $c;
            }
            $over = true;
            if ($n <= 300) {
                return $c;
            }
            return ['k' => $c['k'], 's' => td__diff_cpslice($c['s'], 300), 'cut' => true];
        };
        $out = [];
        foreach ($kept as $r) {
            $marks = $r['kind'] === 'changed' && $r['b']['t'] === 'l' && $r['a']['t'] === 'l';
            $before = $budget(td__diff_cell($r['b'], $r['type'], $r['def'], $L, $r['a'], $marks ? '-' : ''));
            $after = $budget(td__diff_cell($r['a'], $r['type'], $r['def'], $L, $r['b'], $marks ? '+' : ''));
            $out[] = ['id' => json_encode($r['path'], Td::DIFF_JSON), 'path' => td__diff_disp_path($r['path'], $ctx['disp']), 'label' => $r['label'], 'kind' => $r['kind'],
                'uncertain' => $r['uncertain'], 'masked' => $r['masked'], 'type' => $r['type'], 'before' => $before, 'after' => $after];
        }
        $counts['truncated'] = $ctx['tooLarge'] || $counts['hidden'] > 0 || $over || in_array('tooLarge', $notes0, true);
        $notes = [];
        if ($ctx['tooLarge'] || in_array('tooLarge', $notes0, true)) {
            $notes[] = 'tooLarge';
        }
        if ($over) {
            $notes[] = 'textBudget';
        }
        if ($ctx['unsafe']) {
            $notes[] = 'unsafe';
        }
        if (in_array('invalidJson', $notes0, true)) {
            $notes[] = 'invalidJson';
        }
        $warn = array_values(array_unique($warn));
        if ($warn) {
            trigger_error($fn . ': ' . implode(', ', $warn) . ' — see docs/components/diff.md (codes only, no values)', E_USER_WARNING);
        }
        return ['rows' => $out, 'counts' => $counts, 'notes' => $notes,
            'json' => $sides ? ['before' => $sides[0][0], 'beforeCut' => $sides[0][1], 'after' => $sides[1][0], 'afterCut' => $sides[1][1]] : null];
    }

    // --- markup (= diffMarkup() of src/display/td-diff.js) ---

    /**
     * @internal Escaped text with bidi controls / Default_Ignorable_Code_Point as `⟨U+XXXX⟩` spans (= splitInvisible();
     * round 1 S3 — not the variation selectors U+FE00–FE0F).
     */
    function td__diff_vis(string $s): string
    {
        $parts = preg_split('/([\x{AD}\x{34F}\x{61C}\x{115F}\x{1160}\x{17B4}\x{17B5}\x{180B}-\x{180F}\x{200B}-\x{200F}\x{202A}-\x{202E}'
            . '\x{2060}-\x{206F}\x{3164}\x{FEFF}\x{FFA0}\x{FFF0}-\x{FFF8}\x{1BCA0}-\x{1BCA3}\x{1D173}-\x{1D17A}\x{E0000}-\x{E0FFF}])/u',
            $s, -1, PREG_SPLIT_DELIM_CAPTURE);
        $out = '';
        foreach ($parts ?: [] as $i => $p) {
            if ($i % 2 === 0) {
                $out .= Td::e($p);
                continue;
            }
            $b = array_map('ord', str_split($p));
            $cp = match (count($b)) {
                2 => (($b[0] & 0x1F) << 6) | ($b[1] & 0x3F),
                3 => (($b[0] & 0x0F) << 12) | (($b[1] & 0x3F) << 6) | ($b[2] & 0x3F),
                default => (($b[0] & 0x07) << 18) | (($b[1] & 0x3F) << 12) | (($b[2] & 0x3F) << 6) | ($b[3] & 0x3F),
            };
            $out .= '<span class="td-diff__ctl">' . sprintf('⟨U+%04X⟩', $cp) . '</span>';
        }
        return $out;
    }

    function td__diff_value(?array $c, array $L): string
    {
        if ($c === null) {
            return '<span class="td-diff__value td-diff__value--empty"><span aria-hidden="true">—</span><span class="td-sr-only">'
                . Td::e($L['empty']) . '</span></span>';
        }
        if ($c['k'] === 'masked') {
            return '<span class="td-diff__value td-diff__value--masked">' . Td::e($L['masked']) . '</span>';
        }
        if ($c['k'] === 'note') {
            return '<span class="td-diff__value td-diff__value--note" dir="auto">' . td__diff_vis($c['s']) . '</span>';
        }
        if ($c['k'] === 'list') {
            $li = '';
            foreach ($c['items'] as $it) {
                $mark = $it['m'] === '+' ? 'add' : ($it['m'] === '-' ? 'del' : '');
                $li .= '<li class="td-diff__item"' . ($mark !== '' ? ' data-mark="' . $mark . '"' : '') . '>'
                    . ($mark !== '' ? '<span class="td-diff__mark" aria-hidden="true">' . ($mark === 'add' ? '+' : '−') . '</span><span class="td-sr-only">'
                        . Td::e($mark === 'add' ? $L['listAdded'] : $L['listRemoved']) . ' </span>' : '')
                    . '<span class="td-diff__item-value' . ($it['note'] ? ' td-diff__value--note' : '') . '" dir="auto">' . td__diff_vis($it['s']) . '</span></li>';
            }
            if ($c['more'] > 0) {
                $li .= '<li class="td-diff__item td-diff__item--more">' . Td::e(td__diff_fill($L['listMore'], ['n' => $c['more']])) . '</li>';
            }
            return '<ul class="td-diff__list" role="list">' . $li . '</ul>';
        }
        $isJson = $c['k'] === 'json';
        $cls = 'td-diff__value' . ($isJson ? ' td-diff__value--json' : '');
        $dir = $isJson ? 'ltr' : 'auto';
        $cut = $c['cut'] ? '<span class="td-diff__cut">' . Td::e($L['truncated']) . '</span>' : '';
        $n = td__diff_cplen($c['s']);
        if ($n <= 300) {
            return '<span class="' . $cls . '" dir="' . $dir . '">' . td__diff_vis($c['s']) . '</span>' . $cut;
        }
        return '<span class="' . $cls . '" dir="' . $dir . '">' . td__diff_vis(td__diff_cpslice($c['s'], 300)) . '…</span>'
            . '<details class="td-diff__more"><summary class="td-diff__summary">' . Td::e(td__diff_fill($L['showFull'], ['n' => $n])) . '</summary>'
            . '<span class="' . $cls . ' td-diff__value--full" dir="' . $dir . '">' . td__diff_vis($c['s']) . '</span>' . $cut . '</details>';
    }

    function td__diff_table(array $rows, string $label, array $L): string
    {
        $th = static fn (string $t): string => '<th class="td-diff__th" role="columnheader" scope="col">' . Td::e($t) . '</th>';
        $html = '<div class="td-diff__scroll"><table class="td-diff__table" role="table" aria-label="' . Td::e($label) . '">'
            . '<thead class="td-diff__head" role="rowgroup"><tr role="row">' . $th($L['field']) . $th($L['before']) . $th($L['after']) . '</tr></thead>'
            . '<tbody role="rowgroup">';
        foreach ($rows as $r) {
            $field = '<span class="td-diff__label">' . td__diff_vis($r['label']) . '</span>';
            if ($r['kind'] !== 'unchanged') {
                $field .= ' <span class="td-diff__kind" data-kind="' . $r['kind'] . '">' . Td::e($L[$r['kind']]) . '</span>';
            }
            if ($r['uncertain']) {
                $field .= ' <span class="td-diff__uncertain">' . Td::e($L['uncertain']) . '</span>';
            }
            if ($r['masked']) {
                $field .= ' <span class="td-diff__badge">' . Td::e($L['maskedBadge']) . '</span>';
            }
            $html .= '<tr class="td-diff__row" role="row" data-kind="' . $r['kind'] . '" data-type="' . $r['type'] . '"' . ($r['masked'] ? ' data-masked=""' : '') . '>'
                . '<th class="td-diff__field" role="rowheader" scope="row">' . $field . '</th>'
                . '<td class="td-diff__cell td-diff__cell--before" role="cell"><span class="td-diff__side" aria-hidden="true">' . Td::e($L['before']) . '</span>'
                . td__diff_value($r['before'], $L) . '</td>'
                . '<td class="td-diff__cell td-diff__cell--after" role="cell"><span class="td-diff__arrow" aria-hidden="true">→</span>'
                . '<span class="td-diff__side" aria-hidden="true">' . Td::e($L['after']) . '</span>' . td__diff_value($r['after'], $L) . '</td></tr>';
        }
        return $html . '</tbody></table></div>';
    }

    function td__diff_pre(string $text, bool $cut, string $aria, array $L): string
    {
        return '<pre class="td-diff__pre" tabindex="0" aria-label="' . Td::e($aria) . '">' . td__diff_vis($text)
            . ($cut ? "\n" . '<span class="td-diff__cut">' . Td::e($L['truncated']) . '</span>' : '') . '</pre>';
    }

    /** @internal = diffMarkup(). */
    function td__diff_markup(array $m, array $L, ?string $label, string $unchanged, bool $json): string
    {
        $main = [];
        $same = [];
        foreach ($m['rows'] as $r) {
            if ($unchanged === 'show' || $r['kind'] !== 'unchanged') {
                $main[] = $r;
            } elseif ($unchanged === 'collapse') {
                $same[] = $r;
            }
        }
        $html = $main ? td__diff_table($main, $label ?? $L['table'], $L) : '<p class="td-diff__empty">' . Td::e($L['none']) . '</p>';
        $note = static fn (string $t): string => '<p class="td-diff__note">' . Td::e($t) . '</p>';
        if ($m['counts']['hidden'] > 0) {
            $html .= $note(td__diff_fill($L['more'], ['n' => $m['counts']['hidden']]));
        }
        foreach ($m['notes'] as $n) {
            $html .= $note($n === 'unsafe' ? $L['unsafeNote'] : $L[$n]);
        }
        if ($same) {
            $t = td__diff_fill($L['unchanged'], ['n' => count($same)]);
            $html .= '<details class="td-diff__unchanged"><summary class="td-diff__summary">' . Td::e($t) . '</summary>' . td__diff_table($same, $t, $L) . '</details>';
        }
        if ($json && $m['json'] !== null) {
            $j = $m['json'];
            $html .= '<details class="td-diff__json"><summary class="td-diff__summary">' . Td::e($L['json']) . '</summary>'
                . '<figure class="td-diff__figure"><figcaption class="td-diff__caption">' . Td::e($L['before']) . '</figcaption>'
                . td__diff_pre($j['before'], $j['beforeCut'], $L['jsonBefore'], $L) . '</figure>'
                . '<figure class="td-diff__figure"><figcaption class="td-diff__caption">' . Td::e($L['after']) . '</figcaption>'
                . td__diff_pre($j['after'], $j['afterCut'], $L['jsonAfter'], $L) . '</figure></details>';
        }
        return $html;
    }

    // --- v0.47.0 td_check_matrix (CHANGELOG v0.47.0) -------------

    /**
     * @internal Text rule of src/utils/check-matrix-model.js normalizeMatrixText() (byte parity): tab / CR / LF / FF /
     * VT → space, other C0 / C1 controls + DEL removed, runs of U+0020 collapsed, trimmed, cut to $max code points,
     * trimmed again. Invalid UTF-8 → null (the caller fails closed).
     */
    function td__check_matrix_text(string $s, int $max): ?string
    {
        $t = preg_replace('/[\x{0000}-\x{001F}\x{007F}-\x{009F}]/u', '', (string) preg_replace('/[\t\n\x0B\f\r]/', ' ', $s));
        if ($t === null) {
            return null;
        }
        $t = trim((string) preg_replace('/ {2,}/', ' ', $t), ' ');
        if (preg_match('/^.{0,' . $max . '}/su', $t, $m) === 1 && strlen($m[0]) < strlen($t)) {
            $t = rtrim($m[0], ' ');
        }
        return $t;
    }

    /** @internal A key (QĐ 4) as given → its string form, or null (int ≥ 0 up to 2^53 − 1, or the key regex). */
    function td__check_matrix_key(mixed $k): ?string
    {
        if (is_int($k)) {
            return $k >= 0 && $k <= 9007199254740991 ? (string) $k : null;
        }
        return is_string($k) && preg_match('/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,127}$/D', $k) === 1 ? $k : null;
    }

    /** @internal PHP 8.0 array_is_list(). */
    function td__check_matrix_list(array $a): bool
    {
        $i = 0;
        foreach ($a as $k => $_) {
            if ($k !== $i++) {
                return false;
            }
        }
        return true;
    }

    /**
     * @internal The ONE validation path of td_check_matrix — same rules, same order and same `reason` as validateMatrix()
     * in src/utils/check-matrix-model.js (parity table MATRIX_CASES). A structural error fails CLOSED as a whole.
     * v0.95.0: $mode 'override' (parity table OVERRIDE_CASES) reads $value as ['col' => ['row' => 'inherit'|'grant'|
     * 'deny']] (model 'st': cell index => 1 grant / 2 deny) and the cell flag `inherited` (model 'inh': index => 1 / 2).
     * @return array{ok: bool, reason: ?string, model: ?array}
     */
    function td__check_matrix_data(mixed $columns, mixed $rows, mixed $cells = null, mixed $value = null, string $mode = 'check'): array
    {
        $override = $mode === 'override';
        $fail = static fn (string $r): array => ['ok' => false, 'reason' => $r, 'model' => null];
        // a row / column / group definition: a map (JSON object), never a non-empty list
        $isMap = static fn (mixed $d): bool => is_array($d) && ($d === [] || !td__check_matrix_list($d));
        $flag = static fn (mixed $v): ?bool => $v === null ? false : (is_bool($v) ? $v : null);
        $text = static fn (mixed $v, int $max): ?string => $v === null ? '' : (is_string($v) ? td__check_matrix_text($v, $max) : null);
        $header = static function (mixed $def, string $kind, array &$keys) use ($isMap, $flag, $text): array|string {
            if (!$isMap($def)) {
                return $kind === 'column' ? 'columns-shape' : 'rows-shape';
            }
            $key = td__check_matrix_key($def['key'] ?? null);
            if ($key === null) {
                return $kind . '-key';
            }
            if (isset($keys[$key])) {
                return 'duplicate-' . $kind;
            }
            $keys[$key] = true;
            $label = $text($def['label'] ?? null, 200);
            $desc = $kind === 'group' ? '' : $text($def['description'] ?? null, 300);
            if ($label === null || $desc === null) {
                return 'label';
            }
            $locked = $flag($def['locked'] ?? null);
            if ($locked === null) {
                return 'flag';
            }
            return ['key' => $key, 'label' => $label !== '' ? $label : $key, 'description' => $desc, 'locked' => $locked];
        };
        if (!is_array($columns) || $columns === [] || !td__check_matrix_list($columns)) {
            return $fail('columns-shape');
        }
        if (!is_array($rows) || $rows === [] || !td__check_matrix_list($rows)) {
            return $fail('rows-shape');
        }
        if (count($columns) > 32) {
            return $fail('too-many-columns');
        }
        $colKeys = [];
        $cols = [];
        foreach ($columns as $c) {
            $h = $header($c, 'column', $colKeys);
            if (is_string($h)) {
                return $fail($h);
            }
            $cols[] = $h;
        }
        $rowKeys = [];
        $groupKeys = [];
        $leaves = [];
        $groups = [];
        $segments = [];
        foreach ($rows as $def) {
            if ($isMap($def) && array_key_exists('rows', $def)) {
                if (!is_array($def['rows']) || !td__check_matrix_list($def['rows'])) {
                    return $fail('rows-shape');
                }
                $h = $header($def, 'group', $groupKeys);
                if (is_string($h)) {
                    return $fail($h);
                }
                $collapsed = $flag($def['collapsed'] ?? null);
                if ($collapsed === null) {
                    return $fail('flag');
                }
                $g = count($groups);
                if ($g >= 64) {
                    return $fail('too-many-groups');
                }
                $start = count($leaves);
                foreach ($def['rows'] as $child) {
                    if ($isMap($child) && array_key_exists('rows', $child)) {
                        return $fail('nested-group');
                    }
                    $r = $header($child, 'row', $rowKeys);
                    if (is_string($r)) {
                        return $fail($r);
                    }
                    $leaves[] = ['locked' => $r['locked'] || $h['locked'], 'group' => $g] + $r;
                    if (count($leaves) > 500) {
                        return $fail('too-many-rows');
                    }
                }
                $groups[] = ['key' => $h['key'], 'label' => $h['label'], 'collapsed' => $collapsed, 'locked' => $h['locked'],
                    'start' => $start, 'end' => count($leaves)];
                $segments[] = ['group' => $g, 'start' => $start, 'end' => count($leaves)];
            } else {
                $n = count($segments);
                if ($n > 0 && $segments[$n - 1]['group'] < 0) {
                    $segments[$n - 1]['end']++;
                } else {
                    $segments[] = ['group' => -1, 'start' => count($leaves), 'end' => count($leaves) + 1];
                }
                $r = $header($def, 'row', $rowKeys);
                if (is_string($r)) {
                    return $fail($r);
                }
                $leaves[] = ['group' => -1] + $r;
                if (count($leaves) > 500) {
                    return $fail('too-many-rows');
                }
            }
        }
        if ($leaves === []) {
            return $fail('rows-shape');
        }
        $R = count($leaves);
        $C = count($cols);
        if ($R * $C > 10000) {
            return $fail('too-many-cells');
        }
        $rowIndex = [];
        foreach ($leaves as $i => $r) {
            $rowIndex[$r['key']] = $i;
        }
        $colIndex = [];
        foreach ($cols as $j => $c) {
            $colIndex[$c['key']] = $j;
        }
        $lock = [];  // cell index => own lock
        $na = [];
        $notes = [];
        $inh = [];   // v0.95.0 (override only): cell index => 1 inherited yes / 2 no
        if ($cells !== null && $cells !== []) {
            if (!is_array($cells)) {
                return $fail('cells-shape');
            }
            foreach ($cells as $rk => $row) {
                $r = $rowIndex[(string) $rk] ?? null;
                if ($r === null) {
                    return $fail('cells-unknown-row');
                }
                if (!is_array($row)) {
                    return $fail('cells-shape');
                }
                foreach ($row as $ck => $cell) {
                    $c = $colIndex[(string) $ck] ?? null;
                    if ($c === null) {
                        return $fail('cells-unknown-column');
                    }
                    if (!is_array($cell)) {
                        return $fail('cells-shape');
                    }
                    $l = $flag($cell['locked'] ?? null);
                    $n = $flag($cell['na'] ?? null);
                    if ($l === null || $n === null) {
                        return $fail('cells-flag');
                    }
                    // v0.95.0: `inherited` only means something in the override mode (check mode: an unknown field)
                    $ih = $override && isset($cell['inherited']) ? $cell['inherited'] : null;
                    if ($ih !== null && !is_bool($ih)) {
                        return $fail('cells-flag');
                    }
                    $note = $text($cell['note'] ?? null, 300);
                    if ($note === null) {
                        return $fail('cells-note');
                    }
                    $i = $r * $C + $c;
                    unset($lock[$i], $na[$i], $notes[$i], $inh[$i]);
                    if ($ih !== null) {
                        $inh[$i] = $ih ? 1 : 2;
                    }
                    if ($l) {
                        $lock[$i] = true;
                    }
                    if ($n) {
                        $na[$i] = true;
                    }
                    if ($note !== '') {
                        $notes[$i] = $note;
                    }
                }
            }
        }
        if ($override) {
            // v0.95.0: ['col' => ['row' => state]]; exact strings only; an empty array = an empty map
            $st = [];
            if ($value !== null && $value !== []) {
                if (!is_array($value)) {
                    return $fail('value-shape');
                }
                foreach ($value as $ck => $map) {
                    $c = $colIndex[(string) $ck] ?? null;
                    if ($c === null) {
                        return $fail('value-unknown-column');
                    }
                    if ($map === []) {
                        continue;
                    }
                    if (!is_array($map)) {
                        return $fail('value-shape');
                    }
                    foreach ($map as $rk => $s) {
                        $r = $rowIndex[(string) $rk] ?? null;
                        if ($r === null) {
                            return $fail('value-unknown-row');
                        }
                        $code = is_string($s) ? array_search($s, ['inherit', 'grant', 'deny'], true) : false;
                        if ($code === false) {
                            return $fail('value-state');
                        }
                        $i = $r * $C + $c;
                        if ($code > 0 && isset($na[$i])) {
                            return $fail('value-na');
                        }
                        if ($code > 0) {
                            $st[$i] = $code;
                        } else {
                            unset($st[$i]);
                        }
                    }
                }
            }
            return ['ok' => true, 'reason' => null, 'model' => ['mode' => 'override', 'columns' => $cols, 'rows' => $leaves,
                'groups' => $groups, 'segments' => $segments, 'lock' => $lock, 'na' => $na, 'notes' => $notes, 'on' => [],
                'st' => $st, 'inh' => $inh]];
        }
        $on = [];
        if ($value !== null && $value !== []) {
            if (!is_array($value)) {
                return $fail('value-shape');
            }
            foreach ($value as $ck => $list) {
                $c = $colIndex[(string) $ck] ?? null;
                if ($c === null) {
                    return $fail('value-unknown-column');
                }
                if (!is_array($list) || !td__check_matrix_list($list)) {
                    return $fail('value-shape');
                }
                foreach ($list as $item) {
                    $rk = td__check_matrix_key($item);
                    if ($rk === null) {
                        return $fail('value-shape');
                    }
                    $r = $rowIndex[$rk] ?? null;
                    if ($r === null) {
                        return $fail('value-unknown-row');
                    }
                    if (isset($na[$r * $C + $c])) {
                        return $fail('value-na');
                    }
                    $on[$r * $C + $c] = true;
                }
            }
        }
        return ['ok' => true, 'reason' => null, 'model' => ['columns' => $cols, 'rows' => $leaves, 'groups' => $groups,
            'segments' => $segments, 'lock' => $lock, 'na' => $na, 'notes' => $notes, 'on' => $on]];
    }

    /** @internal Cell $i of a validated model: 'na' | 'locked' | 'free'. */
    function td__check_matrix_cell(array $m, int $r, int $c): string
    {
        $i = $r * count($m['columns']) + $c;
        if (isset($m['na'][$i])) {
            return 'na';
        }
        return isset($m['lock'][$i]) || $m['rows'][$r]['locked'] || $m['columns'][$c]['locked'] ? 'locked' : 'free';
    }

    /**
     * @internal Canonical data of a validated model (= canonicalMatrix() in JS): printed in the host `data` attribute,
     * the ONE source of the hydrate gate and of form reset. Every keyed map is a JSON object (`(object)`): a column key
     * `0` must never turn a map into a list.
     */
    function td__check_matrix_canonical(array $m): array
    {
        $C = count($m['columns']);
        $head = static function (array $h): array {
            $o = ['key' => $h['key'], 'label' => $h['label']];
            if (($h['description'] ?? '') !== '') {
                $o['description'] = $h['description'];
            }
            return $o;
        };
        $columns = array_map(static fn (array $c): array => $head($c) + ($c['locked'] ? ['locked' => true] : []), $m['columns']);
        $rowOut = static function (int $r) use ($m, $head): array {
            $row = $m['rows'][$r];
            $gLocked = $row['group'] >= 0 && $m['groups'][$row['group']]['locked'];
            return $head($row) + ($row['locked'] && !$gLocked ? ['locked' => true] : []);
        };
        $rows = [];
        foreach ($m['segments'] as $s) {
            if ($s['group'] < 0) {
                for ($r = $s['start']; $r < $s['end']; $r++) {
                    $rows[] = $rowOut($r);
                }
                continue;
            }
            $g = $m['groups'][$s['group']];
            $o = ['key' => $g['key'], 'label' => $g['label']];
            if ($g['collapsed']) {
                $o['collapsed'] = true;
            }
            if ($g['locked']) {
                $o['locked'] = true;
            }
            $o['rows'] = [];
            for ($r = $s['start']; $r < $s['end']; $r++) {
                $o['rows'][] = $rowOut($r);
            }
            $rows[] = $o;
        }
        $cells = [];
        foreach ($m['rows'] as $r => $row) {
            foreach ($m['columns'] as $c => $col) {
                $i = $r * $C + $c;
                $cell = [];
                if (isset($m['lock'][$i])) {
                    $cell['locked'] = true;
                }
                if (isset($m['na'][$i])) {
                    $cell['na'] = true;
                }
                if (isset($m['inh'][$i])) {
                    $cell['inherited'] = $m['inh'][$i] === 1; // v0.95.0 (override only)
                }
                if (isset($m['notes'][$i])) {
                    $cell['note'] = $m['notes'][$i];
                }
                if ($cell !== []) {
                    $cells[$row['key']][$col['key']] = (object) $cell;
                }
            }
        }
        $value = [];
        if (($m['mode'] ?? 'check') === 'override') {
            // v0.95.0: every column, a map of the overridden rows only (inherit is the default — never printed)
            foreach ($m['columns'] as $c => $col) {
                $map = [];
                foreach ($m['rows'] as $r => $row) {
                    $s = $m['st'][$r * $C + $c] ?? 0;
                    if ($s > 0) {
                        $map[$row['key']] = $s === 1 ? 'grant' : 'deny';
                    }
                }
                $value[$col['key']] = (object) $map;
            }
            return ['columns' => $columns, 'rows' => $rows,
                'cells' => (object) array_map(static fn (array $x): object => (object) $x, $cells), 'value' => (object) $value];
        }
        foreach ($m['columns'] as $c => $col) {
            $list = [];
            foreach ($m['rows'] as $r => $row) {
                if (isset($m['on'][$r * $C + $c])) {
                    $list[] = $row['key'];
                }
            }
            $value[$col['key']] = $list;
        }
        return ['columns' => $columns, 'rows' => $rows,
            'cells' => (object) array_map(static fn (array $x): object => (object) $x, $cells), 'value' => (object) $value];
    }

    /**
     * @internal v0.95.0 (ADR 0040) the override-mode markup of td_check_matrix — byte for byte what renderMatrix({ ssr })
     * prints in src/utils/check-matrix-render.js (renderOverride): one native <select> per applicable cell (a locked
     * cell: disabled select without a name + a hidden input carrying its state), bulk cells as disabled buttons showing
     * the state of their set, the bar (column picker + reset button, disabled), the keys line; markers first, `_v=2` last.
     */
    function td__check_matrix_override_html(array $m, string $name, string $hid, array $L, callable $fill, bool $disabled, string $layout, string $nameEl): string
    {
        $C = count($m['columns']);
        $R = count($m['rows']);
        $states = ['inherit', 'grant', 'deny'];
        $dis = $disabled ? ' disabled' : '';
        $glyph = '<span class="td-check td-check--md td-check--drawn td-check-matrix__glyph" aria-hidden="true"></span>';
        $lbl = static fn (string $key, array $vars): string => Td::e($fill($L[$key], $vars));
        // the shown state of a set: every applicable cell (locked included) in one state → that state, else mixed
        $setState = static function (int $r0, int $r1, int $c0, int $c1) use ($m, $C, $states): string {
            $total = 0;
            $n = [0, 0, 0];
            for ($r = $r0; $r < $r1; $r++) {
                for ($c = $c0; $c < $c1; $c++) {
                    if (td__check_matrix_cell($m, $r, $c) === 'na') {
                        continue;
                    }
                    $total++;
                    $n[$m['st'][$r * $C + $c] ?? 0]++;
                }
            }
            if ($total === 0) {
                return 'inherit';
            }
            foreach ($n as $s => $count) {
                if ($count === $total) {
                    return $states[$s];
                }
            }
            return 'mixed';
        };
        $stateText = static fn (int $s, int $inh): string => $s === 1 ? $L['grant'] : ($s === 2 ? $L['deny']
            : ($inh === 1 ? $L['inheritOn'] : ($inh === 2 ? $L['inheritOff'] : $L['inherit'])));
        $k = 0;
        $bulkBtn = static fn (string $aria, string $desc, string $state, string $id, bool $roving = true): string => '<button type="button" class="td-check-matrix__tri"'
            . ($roving ? ' tabindex="-1"' : '') . ' aria-labelledby="' . $id . ' ' . $id . 's"'
            . ($desc !== '' ? ' aria-describedby="' . $desc . '"' : '') . ' disabled>' . $glyph
            . '<span class="td-sr-only" id="' . $id . '">' . $aria . '</span><span class="td-sr-only" id="' . $id . 's">'
            . Td::e($L[$state]) . '</span></button>';
        $bulk = static function (string $kind, string $state, string $aria, string $desc, string $more = '') use ($hid, $bulkBtn, &$k): string {
            $id = $hid . '-k' . ($k++);
            return '<td class="td-check-matrix__bulk" data-kind="' . $kind . '" data-state="' . $state . '"' . $more . ' tabindex="-1">'
                . $bulkBtn($aria, $desc !== '' ? $hid . '-keys ' . $desc : $hid . '-keys', $state, $id) . '</td>';
        };

        $out = '';
        foreach ($m['columns'] as $col) {
            $out .= '<input type="hidden" name="' . Td::e($name . '[' . $col['key'] . ']') . '" value=""' . $dis . '>';
        }
        $out .= '<div class="td-check-matrix" data-state="ready" data-layout="' . $layout . '" data-mode="override">' . $nameEl
            . '<div class="td-check-matrix__bar"><label class="td-check-matrix__colpick-label" for="' . $hid . '-colpick">' . Td::e($L['columnPick'])
            . '</label><select class="td-check-matrix__colpick" id="' . $hid . '-colpick" disabled>';
        foreach ($m['columns'] as $j => $col) {
            $out .= '<option value="' . $j . '">' . Td::e($col['label']) . '</option>';
        }
        $col0 = $setState(0, $R, 0, 1);
        $out .= '</select><span class="td-check-matrix__bulk" data-kind="column-active" data-state="' . $col0 . '">'
            . $bulkBtn($lbl('cycleColumn', ['col' => $m['columns'][0]['label']]), '', $col0, $hid . '-kb', false) . '</span>'
            . '<button type="button" class="td-btn td-btn--ghost td-btn--sm td-check-matrix__reset" disabled>' . Td::e($L['resetAll']) . '</button></div>';
        $out .= '<div class="td-check-matrix__scroll"><table class="td-check-matrix__grid" role="grid" aria-labelledby="' . $hid . '-label"><thead>'
            . '<tr class="td-check-matrix__head"><td class="td-check-matrix__corner" tabindex="-1"></td>'
            . '<th scope="col" class="td-check-matrix__rowtitle" tabindex="-1">' . Td::e($L['rows']) . '</th>';
        foreach ($m['columns'] as $j => $col) {
            $out .= '<th scope="col" class="td-check-matrix__colhead" id="' . $hid . '-c' . $j . '" data-c="' . $j . '" tabindex="-1">'
                . '<span class="td-check-matrix__label">' . Td::e($col['label']) . '</span>'
                . ($col['description'] !== '' ? '<span class="td-check-matrix__desc" id="' . $hid . '-c' . $j . 'd" aria-hidden="true">' . Td::e($col['description']) . '</span>' : '')
                . '</th>';
        }
        $out .= '</tr><tr class="td-check-matrix__bulkrow">' . $bulk('all', $setState(0, $R, 0, $C), $lbl('cycleAll', []), '')
            . '<td class="td-check-matrix__gap" tabindex="-1"></td>';
        foreach ($m['columns'] as $j => $col) {
            $out .= $bulk('column', $setState(0, $R, $j, $j + 1), $lbl('cycleColumn', ['col' => $col['label']]),
                $col['description'] !== '' ? $hid . '-c' . $j . 'd' : '', ' data-c="' . $j . '"');
        }
        $out .= '</tr></thead>';
        $note = 0;
        $row = static function (int $r) use ($m, $C, $hid, $name, $dis, $glyph, $lbl, $bulk, $setState, $stateText, $states, $L, &$note): string {
            $rw = $m['rows'][$r];
            $s = '<tr class="td-check-matrix__row" data-r="' . $r . '">'
                . $bulk('row', $setState($r, $r + 1, 0, $C), $lbl('cycleRow', ['row' => $rw['label']]), $rw['description'] !== '' ? $hid . '-r' . $r . 'd' : '')
                . '<th scope="row" class="td-check-matrix__rowhead" id="' . $hid . '-r' . $r . '" tabindex="-1"><span class="td-check-matrix__label">'
                . Td::e($rw['label']) . '</span>'
                . ($rw['description'] !== '' ? '<span class="td-check-matrix__desc" id="' . $hid . '-r' . $r . 'd" aria-hidden="true">' . Td::e($rw['description']) . '</span>' : '')
                . '</th>';
            for ($c = 0; $c < $C; $c++) {
                $i = $r * $C + $c;
                $text = $m['notes'][$i] ?? null;
                $nid = $text !== null ? $hid . '-n' . ($note++) : '';
                $noteEl = $text !== null ? '<span class="td-sr-only" id="' . $nid . '">' . Td::e($text) . '</span>' : '';
                $noteAttr = $text !== null ? ' data-note' : '';
                $kind = td__check_matrix_cell($m, $r, $c);
                if ($kind === 'na') {
                    $s .= '<td class="td-check-matrix__cell" data-c="' . $c . '" data-na' . $noteAttr . ' tabindex="-1">'
                        . '<span class="td-check-matrix__na" aria-hidden="true">–</span><span class="td-sr-only">' . Td::e($L['na']) . '</span>' . $noteEl . '</td>';
                    continue;
                }
                $locked = $kind === 'locked';
                $st = $m['st'][$i] ?? 0;
                $inh = $m['inh'][$i] ?? 0;
                $field = Td::e($name . '[' . $m['columns'][$c]['key'] . '][' . $rw['key'] . ']');
                $s .= '<td class="td-check-matrix__cell" data-c="' . $c . '" data-state="' . $states[$st] . '"'
                    . ($inh !== 0 ? ' data-inherited="' . ($inh === 1 ? 'on' : 'off') . '"' : '') . ($locked ? ' data-locked' : '') . $noteAttr . ' tabindex="-1">'
                    . '<select class="td-check-matrix__select" aria-labelledby="' . $hid . '-r' . $r . ' ' . $hid . '-c' . $c . '"'
                    . ($nid !== '' ? ' aria-describedby="' . $nid . '"' : '')
                    . ($locked ? ' disabled' : ' name="' . $field . '"' . $dis) . '>';
                foreach ($states as $v => $sn) {
                    $s .= '<option value="' . $sn . '"' . ($v === $st ? ' selected' : '') . '>' . Td::e($stateText($v, $inh)) . '</option>';
                }
                $s .= '</select>' . ($locked ? '<input type="hidden" name="' . $field . '" value="' . $states[$st] . '"' . $dis . '>' : '')
                    . $noteEl . '</td>';
            }
            return $s . '</tr>';
        };
        foreach ($m['segments'] as $seg) {
            if ($seg['group'] < 0) {
                $out .= '<tbody class="td-check-matrix__body">';
                for ($r = $seg['start']; $r < $seg['end']; $r++) {
                    $out .= $row($r);
                }
                $out .= '</tbody>';
                continue;
            }
            $g = $seg['group'];
            $grp = $m['groups'][$g];
            $shut = $grp['collapsed'];
            $out .= '<tbody class="td-check-matrix__group" id="' . $hid . '-g' . $g . '" data-g="' . $g . '"' . ($shut ? ' data-collapsed' : '') . '>'
                . '<tr class="td-check-matrix__grouprow">' . $bulk('group', $setState($grp['start'], $grp['end'], 0, $C), $lbl('cycleGroup', ['group' => $grp['label']]), '')
                . '<th scope="row" class="td-check-matrix__grouphead"><button type="button" class="td-check-matrix__group-toggle" tabindex="-1" aria-expanded="'
                . ($shut ? 'false' : 'true') . '" aria-controls="' . $hid . '-g' . $g . '" disabled>'
                . '<span class="td-check-matrix__chevron" data-td-icon="next" data-td-icon-size="s" aria-hidden="true">' . Td::icon('next', 's') . '</span>'
                . '<span class="td-check-matrix__label">' . Td::e($grp['label']) . '</span> <span class="td-check-matrix__count">(' . ($grp['end'] - $grp['start'])
                . ')</span></button></th>';
            foreach ($m['columns'] as $j => $col) {
                $out .= $bulk('group-column', $setState($grp['start'], $grp['end'], $j, $j + 1),
                    $lbl('cycleGroupColumn', ['group' => $grp['label'], 'col' => $col['label']]), '', ' data-c="' . $j . '"');
            }
            $out .= '</tr>';
            for ($r = $seg['start']; $r < $seg['end']; $r++) {
                $out .= $row($r);
            }
            $out .= '</tbody>';
        }
        return $out . '</table></div><p class="td-check-matrix__note" aria-hidden="true"></p><p class="td-sr-only" role="status"></p>'
            . '<span class="td-sr-only" id="' . $hid . '-keys">' . Td::e($L['keys']) . '</span></div>'
            . '<input type="hidden" name="' . Td::e($name . '[_v]') . '" value="2"' . $dis . '>';
    }

    /**
     * Permission-style checkbox grid rows × columns (v0.47.0) — `<td-check-matrix data-td-ssr="check-matrix@1">` + the FULL
     * no-JS form (CHANGELOG v0.47.0): one hidden marker `name[col]=""` per column first, a checkbox `name[col][]=row` per
     * applicable cell (a locked-ticked cell: disabled checkbox + a hidden input right after it), the sentinel
     * `name[_v]=1` last. PHP reads `['col' => ['row', …], 'empty-col' => '', '_v' => '1']`. The server MUST reject a post
     * without `_v` (max_input_vars cut it) and enforce locks itself.
     *
     *   echo td_check_matrix('perms', $roles, $perms, $current, ['label' => 'Quyền theo vai trò', 'cells' => $special]);
     *
     * $columns: [['key', 'label', 'description'?, 'locked'?], …] (≤ 32); $rows: rows or groups ['key', 'label',
     * 'collapsed'?, 'locked'?, 'rows' => [...]] (one level, ≤ 500 rows, ≤ 64 groups, ≤ 10 000 cells); $value:
     * ['col' => ['row', …]]. Keys: `^[A-Za-z0-9][A-Za-z0-9_.:-]{0,127}$` or int ≥ 0. $o: cells (['row' => ['col' =>
     * ['locked'?, 'na'?, 'note'?]]]), label, max_height (`none` | number + px/rem/em/vh/svh/dvh/lvh/%), layout
     * (auto|grid|column), disabled, id, class, attrs (host, allowlisted; `aria-label` names the grid without `label`),
     * labels (TdCheckMatrix.labels keys). Invalid data / name (empty or ending in `[]`) / a `data` JSON over 512 KiB of
     * UTF-8 (the JS limit) → the fail-closed state: NO
     * input at all (the server sees no key → keeps everything) + one E_USER_WARNING naming the reason only.
     *
     * v0.95.0 (ADR 0040) 'mode' => 'override': three states per cell — $value ['col' => ['row' => 'grant'|'deny'|
     * 'inherit']] (missing = inherit), cells may carry 'inherited' => bool (shown only); host `mode="override"`
     * `data-td-ssr="check-matrix@2"` + data `"v":2`; the no-JS form is one <select name="name[col][row]"> per applicable
     * cell (a locked cell: disabled select + a hidden input with its state), markers first, `name[_v]=2` last. PHP reads
     * ['col' => ['row' => 'inherit'|'grant'|'deny', …], 'empty-col' => '', '_v' => '2'] — EVERY applicable cell, always
     * (max_input_vars ≥ cells + columns + 1). Unknown 'mode' → check + one E_USER_WARNING.
     */
    function td_check_matrix(string $name, array $columns, array $rows, array $value = [], array $o = []): string
    {
        $L = Td::CHECK_MATRIX_LABELS;
        if (is_array($o['labels'] ?? null)) {
            foreach ($o['labels'] as $k => $v) {
                if (isset($L[$k]) && is_string($v)) {
                    $L[$k] = $v;
                }
            }
        }
        $fill = static fn (string $tpl, array $vars): string => (string) preg_replace_callback('/\{(\w+)\}/',
            static fn (array $m): string => array_key_exists($m[1], $vars) ? (string) $vars[$m[1]] : $m[0], $tpl);
        $h = td__str($o['id'] ?? null) ?? Td::uid('td-cm');
        $hid = Td::e($h);
        $label = isset($o['label']) && is_string($o['label']) ? $o['label'] : '';
        $extra = is_array($o['attrs'] ?? null) ? $o['attrs'] : [];
        $aria = '';
        foreach ($extra as $k => $v) {
            if (strtolower((string) $k) === 'aria-label' && is_scalar($v) && !is_bool($v)) {
                $aria = (string) $v;
            }
        }
        $layout = in_array($o['layout'] ?? null, ['auto', 'grid', 'column'], true) ? $o['layout'] : null;
        $maxH = isset($o['max_height']) && is_string($o['max_height'])
            && preg_match('/^(none|\d{1,4}(\.\d{1,2})?(px|rem|em|vh|svh|dvh|lvh|%))$/D', $o['max_height']) === 1 ? $o['max_height'] : null;
        $disabled = !empty($o['disabled']);
        $help = td__helper_opt($o); // v0.54.0: the helper note (last child; the component puts its id on the active cell)
        // v0.95.0 (D1): 'mode' => 'override' | 'check' (default); anything else → check + one sanitised warning (SEC-02)
        $modeOpt = $o['mode'] ?? null;
        $override = $modeOpt === 'override';
        if ($modeOpt !== null && $modeOpt !== 'check' && !$override) {
            $rawMode = is_scalar($modeOpt) && !is_bool($modeOpt) ? (string) $modeOpt : get_debug_type($modeOpt);
            $shownMode = addcslashes(substr((string) preg_replace('/[^\x20-\x7E]/', '', $rawMode), 0, 64), '\\"');
            trigger_error('td_check_matrix: unknown mode "' . $shownMode . '" (' . strlen($rawMode) . ' bytes) — treated as "check"', E_USER_WARNING);
        }
        $res = $name === '' || str_ends_with($name, '[]') ? ['ok' => false, 'reason' => 'name', 'model' => null]
            : td__check_matrix_data($columns, $rows, $o['cells'] ?? null, $value, $override ? 'override' : 'check');
        // review r1 #2: the `data` attribute obeys the JS limit — 512 KiB of UTF-8 (strlen of the JSON printed; the
        // attribute escaping is undone by the HTML parser, so the component measures this very string)
        $json = null;
        if ($res['ok']) {
            $json = json_encode(['v' => $override ? 2 : 1] + td__check_matrix_canonical($res['model']), Td::JSON_FLAGS | JSON_UNESCAPED_UNICODE);
            if (strlen($json) > 524288) {
                $res = ['ok' => false, 'reason' => 'data-size', 'model' => null];
                $json = null;
            }
        }
        $taken = [];
        $host = '<td-check-matrix' . Td::ownAttrs([
            'data-td-ssr' => $override ? Td::SSR_CHECK_MATRIX_OVERRIDE : Td::SSR_CHECK_MATRIX,
            'id' => $h,
            'class' => ltrim(Td::classTokens($o['class'] ?? null)) ?: null,
            'name' => $name !== '' ? $name : null,
            'label' => $label !== '' ? $label : null,
            'mode' => $override ? 'override' : null,
            'layout' => $layout,
            'max-height' => $maxH,
            'disabled' => $disabled,
            'data' => $json,
            'helper-text' => $help,
            'full-width' => !empty($o['full_width']), // K-DSU-13: the host fills its flex row / grid cell (CSS only)
        ], $taken);
        $taken = td__reserve(['id', 'class', 'name', 'label', 'mode', 'layout', 'max-height', 'disabled', 'data', 'value', 'helper-text', 'full-width'],
            $extra, $taken);
        $host .= Td::attrs($extra, $taken) . '>';
        $nameEl = $label !== '' ? '<p class="td-field__label" id="' . $hid . '-label">' . Td::e($label) . '</p>'
            : '<span class="td-sr-only" id="' . $hid . '-label">' . Td::e($aria !== '' ? $aria : $L['grid']) . '</span>';
        if (!$res['ok']) {
            trigger_error('td_check_matrix: invalid ' . ($res['reason'] === 'name' ? 'name (empty or ending in [])' : 'data (' . $res['reason'] . ')')
                . ' — nothing is submitted', E_USER_WARNING);
            return $host . '<div class="td-check-matrix" data-state="broken">' . $nameEl
                . '<p class="td-check-matrix__broken">' . Td::e($L['broken']) . '</p></div>' . td__helper_note($help, $h, false) . '</td-check-matrix>';
        }
        $m = $res['model'];
        if ($override) {
            return $host . td__check_matrix_override_html($m, $name, $hid, $L, $fill, $disabled, $layout ?? 'auto', $nameEl)
                . td__helper_note($help, $h, false) . '</td-check-matrix>';
        }
        $C = count($m['columns']);
        $dis = $disabled ? ' disabled' : '';
        $mark = '<span class="td-check td-check--md td-check--drawn" aria-hidden="true"></span>';
        $lbl = static fn (string $key, array $vars): string => Td::e($fill($L[$key], $vars));
        $bulkInput = static fn (string $aria, string $desc, bool $roving = true): string => '<input type="checkbox" class="td-check-matrix__input"'
            . ($roving ? ' tabindex="-1"' : '') . ' aria-label="'
            . $aria . '"' . ($desc !== '' ? ' aria-describedby="' . $desc . '"' : '') . ' disabled>' . $mark;
        $bulk = static fn (string $kind, string $aria, string $desc, string $more = ''): string => '<td class="td-check-matrix__bulk" data-kind="'
            . $kind . '"' . $more . ' tabindex="-1">' . $bulkInput($aria, $desc) . '</td>';

        $out = '';
        foreach ($m['columns'] as $col) {
            $out .= '<input type="hidden" name="' . Td::e($name . '[' . $col['key'] . ']') . '" value=""' . $dis . '>';
        }
        $out .= '<div class="td-check-matrix" data-state="ready" data-layout="' . ($layout ?? 'auto') . '">' . $nameEl
            . '<div class="td-check-matrix__bar"><label class="td-check-matrix__colpick-label" for="' . $hid . '-colpick">' . Td::e($L['columnPick'])
            . '</label><select class="td-check-matrix__colpick" id="' . $hid . '-colpick" disabled>';
        foreach ($m['columns'] as $j => $col) {
            $out .= '<option value="' . $j . '">' . Td::e($col['label']) . '</option>';
        }
        $out .= '</select><span class="td-check-matrix__bulk" data-kind="column-active">' . $bulkInput($lbl('column', ['col' => $m['columns'][0]['label']]), '', false)
            . '</span></div>';
        $out .= '<div class="td-check-matrix__scroll"><table class="td-check-matrix__grid" role="grid" aria-labelledby="' . $hid . '-label"><thead>'
            . '<tr class="td-check-matrix__head"><td class="td-check-matrix__corner" tabindex="-1"></td>'
            . '<th scope="col" class="td-check-matrix__rowtitle" tabindex="-1">' . Td::e($L['rows']) . '</th>';
        foreach ($m['columns'] as $j => $col) {
            $out .= '<th scope="col" class="td-check-matrix__colhead" id="' . $hid . '-c' . $j . '" data-c="' . $j . '" tabindex="-1">'
                . '<span class="td-check-matrix__label">' . Td::e($col['label']) . '</span>'
                . ($col['description'] !== '' ? '<span class="td-check-matrix__desc" id="' . $hid . '-c' . $j . 'd" aria-hidden="true">' . Td::e($col['description']) . '</span>' : '')
                . '</th>';
        }
        $out .= '</tr><tr class="td-check-matrix__bulkrow">' . $bulk('all', $lbl('all', []), '')
            . '<td class="td-check-matrix__gap" tabindex="-1"></td>';
        foreach ($m['columns'] as $j => $col) {
            $out .= $bulk('column', $lbl('column', ['col' => $col['label']]), $col['description'] !== '' ? $hid . '-c' . $j . 'd' : '', ' data-c="' . $j . '"');
        }
        $out .= '</tr></thead>';
        $note = 0;
        $row = static function (int $r) use ($m, $C, $hid, $name, $dis, $mark, $lbl, $bulk, $L, &$note): string {
            $rw = $m['rows'][$r];
            $s = '<tr class="td-check-matrix__row" data-r="' . $r . '">'
                . $bulk('row', $lbl('row', ['row' => $rw['label']]), $rw['description'] !== '' ? $hid . '-r' . $r . 'd' : '')
                . '<th scope="row" class="td-check-matrix__rowhead" id="' . $hid . '-r' . $r . '" tabindex="-1"><span class="td-check-matrix__label">'
                . Td::e($rw['label']) . '</span>'
                . ($rw['description'] !== '' ? '<span class="td-check-matrix__desc" id="' . $hid . '-r' . $r . 'd" aria-hidden="true">' . Td::e($rw['description']) . '</span>' : '')
                . '</th>';
            for ($c = 0; $c < $C; $c++) {
                $i = $r * $C + $c;
                $text = $m['notes'][$i] ?? null;
                $nid = $text !== null ? $hid . '-n' . ($note++) : '';
                $noteEl = $text !== null ? '<span class="td-sr-only" id="' . $nid . '">' . Td::e($text) . '</span>' : '';
                $noteAttr = $text !== null ? ' data-note' : '';
                $kind = td__check_matrix_cell($m, $r, $c);
                if ($kind === 'na') {
                    $s .= '<td class="td-check-matrix__cell" data-c="' . $c . '" data-na' . $noteAttr . ' tabindex="-1">'
                        . '<span class="td-check-matrix__na" aria-hidden="true">–</span><span class="td-sr-only">' . Td::e($L['na']) . '</span>' . $noteEl . '</td>';
                    continue;
                }
                $locked = $kind === 'locked';
                $on = isset($m['on'][$i]);
                $field = Td::e($name . '[' . $m['columns'][$c]['key'] . '][]');
                $s .= '<td class="td-check-matrix__cell" data-c="' . $c . '"' . ($locked ? ' data-locked' : '') . $noteAttr . ' tabindex="-1">'
                    . '<input type="checkbox" class="td-check-matrix__input" tabindex="-1" aria-labelledby="' . $hid . '-r' . $r . ' ' . $hid . '-c' . $c . '"'
                    . ($nid !== '' ? ' aria-describedby="' . $nid . '"' : '')
                    . (!$locked ? ' name="' . $field . '" value="' . Td::e($rw['key']) . '"' : '')
                    . ($on ? ' checked' : '') . ($locked ? ' disabled' : $dis) . '>'
                    . ($locked && $on ? '<input type="hidden" name="' . $field . '" value="' . Td::e($rw['key']) . '"' . $dis . '>' : '')
                    . $mark . $noteEl . '</td>';
            }
            return $s . '</tr>';
        };
        foreach ($m['segments'] as $seg) {
            if ($seg['group'] < 0) {
                $out .= '<tbody class="td-check-matrix__body">';
                for ($r = $seg['start']; $r < $seg['end']; $r++) {
                    $out .= $row($r);
                }
                $out .= '</tbody>';
                continue;
            }
            $g = $seg['group'];
            $grp = $m['groups'][$g];
            $shut = $grp['collapsed'];
            $out .= '<tbody class="td-check-matrix__group" id="' . $hid . '-g' . $g . '" data-g="' . $g . '"' . ($shut ? ' data-collapsed' : '') . '>'
                . '<tr class="td-check-matrix__grouprow">' . $bulk('group', $lbl('group', ['group' => $grp['label']]), '')
                . '<th scope="row" class="td-check-matrix__grouphead"><button type="button" class="td-check-matrix__group-toggle" tabindex="-1" aria-expanded="'
                . ($shut ? 'false' : 'true') . '" aria-controls="' . $hid . '-g' . $g . '" disabled>'
                . '<span class="td-check-matrix__chevron" data-td-icon="next" data-td-icon-size="s" aria-hidden="true">' . Td::icon('next', 's') . '</span>'
                . '<span class="td-check-matrix__label">' . Td::e($grp['label']) . '</span> <span class="td-check-matrix__count">(' . ($grp['end'] - $grp['start'])
                . ')</span></button></th>';
            foreach ($m['columns'] as $j => $col) {
                $out .= $bulk('group-column', $lbl('groupColumn', ['group' => $grp['label'], 'col' => $col['label']]), '', ' data-c="' . $j . '"');
            }
            $out .= '</tr>';
            for ($r = $seg['start']; $r < $seg['end']; $r++) {
                $out .= $row($r);
            }
            $out .= '</tbody>';
        }
        $out .= '</table></div><p class="td-check-matrix__note" aria-hidden="true"></p><p class="td-sr-only" role="status"></p></div>'
            . '<input type="hidden" name="' . Td::e($name . '[_v]') . '" value="1"' . $dis . '>';
        return $host . $out . td__helper_note($help, $h, false) . '</td-check-matrix>';
    }

    /**
     * v0.48.0: THE server normalisation of a colour setting — call it on every POSTed
     * value BEFORE validating / storing. `#rgb` / `#rrggbb` (the `#` optional, case-insensitive, surrounding white space
     * ignored) → `#rrggbb` lowercase; `''` / null / white space → `''` (no colour); anything else (another type, longer
     * than 64, rgb(), names, alpha) → null — answer 422. Contract: the stored value is the RESULT of this function, which
     * matches `^#[0-9a-f]{6}$` or is empty.
     *
     *   $v = td_color_value($request->input('brand_color'));
     *   if ($v === null) abort(422);
     */
    function td_color_value(mixed $v): ?string
    {
        if ($v === null) {
            return '';
        }
        if (!is_string($v) || strlen($v) > 64) {
            return null;
        }
        $s = trim($v, " \t\n\r\f\v");
        if ($s === '') {
            return '';
        }
        if (preg_match('/^#?([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/D', $s, $m) !== 1) {
            return null;
        }
        $h = strtolower($m[1]);
        if (strlen($h) === 3) {
            $h = $h[0] . $h[0] . $h[1] . $h[1] . $h[2] . $h[2];
        }
        return '#' . $h;
    }

    /**
     * v0.48.0: a colour field. NATIVE by default (works without JS): `div.td-color` >
     * [label] + `div.td-color__box` > grey swatch + `input.td-color__input[type=text]` with name / value / `pattern`
     * `#[0-9a-fA-F]{6}` (only #RRGGBB without JS — never type=color, which cannot be empty). ELEMENT mode (`element => true`
     * or Td::configure ssr_elements) wraps the same field in `<td-color-picker data-td-ssr="color-picker@1">`, adopted IN
     * PLACE by `@dazzxq/td-components/color-picker`. `value` / `presets` go through td_color_value(): an unparsable value
     * is kept as is (escaped; the element reports badInput) + one E_USER_WARNING, a bad preset is dropped + one warning.
     * Options: label, aria_label, value, presets (list or a string of codes), required, disabled, readonly, custom
     * (false = presets only), contrast, eyedropper (false = no button), placement ('top' | 'bottom', element mode only —
     * the popup side, v0.131.0; anything else = the component's auto), placeholder, error, attrs (the input: allowlisted;
     * owned names + data-td-* reserved), class (wrapper / host), id (the INPUT id; element mode: host = {id}-host),
     * element. ALWAYS normalise the POSTed value with td_color_value().
     */
    function td_color_picker(string $name, array $o = []): string
    {
        $element = td__element($o);
        $callerId = td__str($o['id'] ?? null);
        $hostId = $element ? ($callerId !== null ? $callerId . '-host' : td__host_uid($name)) : null;
        $cid = $callerId ?? ($element ? $hostId . '-input' : td__host_uid($name) . '-input');
        $label = isset($o['label']) && is_scalar($o['label']) && !is_bool($o['label']) && (string) $o['label'] !== '' ? (string) $o['label'] : null;
        $aria = isset($o['aria_label']) && is_scalar($o['aria_label']) && !is_bool($o['aria_label']) && (string) $o['aria_label'] !== '' ? (string) $o['aria_label'] : null;
        $placeholder = td__str($o['placeholder'] ?? null);
        $error = td__str($o['error'] ?? null);
        $required = !empty($o['required']);
        $disabled = !empty($o['disabled']);
        $readonly = !empty($o['readonly']);
        $nameAttr = $name !== '' ? $name : null;
        $value = '';
        if (array_key_exists('value', $o) && $o['value'] !== null && $o['value'] !== '') {
            $norm = td_color_value($o['value']);
            if ($norm !== null) {
                $value = $norm;
            } elseif (is_string($o['value']) && strlen($o['value']) <= Td::COLOR_MAX_INPUT) {
                // a short unparsable value is kept (escaped): the element reports badInput, no server data is lost
                trigger_error('td_color_picker: value is not a #rgb / #rrggbb colour; printed as is (the element reports it)', E_USER_WARNING);
                $value = $o['value'];
            } else {
                // SEC-01: never reflect an oversized / non-string value — omitted (the field shows empty)
                trigger_error('td_color_picker: value is not a #rgb / #rrggbb colour and too long to print; omitted', E_USER_WARNING);
            }
        }
        $presets = null;
        if (array_key_exists('presets', $o) && $o['presets'] !== null) {
            // SEC-01 bounded work (= src/utils/color-picker-model.js parsePresets): a string over COLOR_PRESET_STRING
            // bytes is rejected before the split; at most COLOR_PRESET_CANDIDATES entries are ever inspected
            $presets = [];
            $bad = 0;
            $capped = false;
            $list = [];
            if (is_string($o['presets'])) {
                if (strlen($o['presets']) > Td::COLOR_PRESET_STRING) {
                    $capped = true;
                } else {
                    $list = preg_split('/[\s,]+/', $o['presets'], Td::COLOR_PRESET_CANDIDATES + 2, PREG_SPLIT_NO_EMPTY) ?: [];
                }
            } elseif (is_array($o['presets'])) {
                $list = $o['presets'];
            } else {
                $bad = 1;
            }
            $seen = 0;
            foreach ($list as $p) {
                if ($seen >= Td::COLOR_PRESET_CANDIDATES) {
                    $capped = true;
                    break;
                }
                $seen++;
                $h = is_string($p) ? td_color_value($p) : null;
                if ($h === null || $h === '') {
                    $bad++;
                } elseif (!in_array($h, $presets, true) && count($presets) < 48) {
                    $presets[] = $h;
                }
            }
            if ($bad > 0 || $capped) {
                trigger_error('td_color_picker: some presets were dropped (not a #rgb / #rrggbb colour, or over the input limit)', E_USER_WARNING);
            }
        }
        $flag = static fn (string $k): bool => array_key_exists($k, $o) && $o[$k] !== null && !$o[$k];
        $placement = is_string($o['placement'] ?? null) ? strtolower(trim($o['placement'])) : null; // v0.131.0 (element mode)
        $errId = ($element ? $hostId : $cid) . '-error';
        $help = td__helper_opt($o); // v0.54.0
        $ownDesc = trim(($help !== null && $error === null ? ($element ? $hostId : $cid) . '-note ' : '') . ($error !== null ? $errId : ''));
        $taken = [];
        $input = '<input' . Td::ownAttrs([
            'type' => 'text',
            'class' => 'td-color__input',
            'id' => $cid,
            'inputmode' => 'text',
            'autocomplete' => 'off',
            'autocapitalize' => 'none',
            'autocorrect' => 'off',
            'spellcheck' => 'false',
            'maxlength' => '64',
            'placeholder' => $placeholder ?? Td::COLOR_LABELS['placeholder'],
            'name' => $nameAttr,
            'value' => $value !== '' ? $value : null,
            'pattern' => Td::COLOR_PATTERN,
            'title' => Td::COLOR_LABELS['hint'],
            'required' => $required,
            'disabled' => $disabled,
            'readonly' => $readonly,
            'autofocus' => !empty($o['autofocus']),
            'aria-label' => $label === null ? ($aria ?? Td::COLOR_LABELS['input']) : null,
            'aria-invalid' => $error !== null ? 'true' : null,
            'aria-errormessage' => $error !== null ? $errId : null,
            'aria-describedby' => td__desc_ids($o, $ownDesc, true),
        ], $taken);
        $extra = is_array($o['attrs'] ?? null) ? $o['attrs'] : [];
        $taken = td__reserve(['type', 'class', 'id', 'inputmode', 'autocomplete', 'autocapitalize', 'autocorrect', 'spellcheck',
            'maxlength', 'minlength', 'placeholder', 'name', 'value', 'pattern', 'title', 'required', 'disabled', 'readonly',
            'autofocus', 'aria-label', 'aria-labelledby', 'aria-invalid', 'aria-errormessage', 'aria-describedby'], $extra, $taken);
        $input .= Td::attrs($extra, $taken) . '>';
        $labelHtml = $label !== null ? '<label class="td-color__label" for="' . Td::e($cid) . '">' . Td::e($label) . '</label>' : '';
        $note = td__helper_note($help, $element ? $hostId : $cid, $error !== null) . ($error !== null
            ? '<span class="td-field-error" id="' . Td::e($errId) . '" data-for="' . Td::e($element ? $hostId : $cid) . '">' . Td::e($error) . '</span>'
            : '');
        $box = '<div class="td-color__box"><span class="td-color__swatch" aria-hidden="true"></span>' . $input . '</div>';
        if (!$element) {
            return '<div class="td-color' . Td::e(Td::classTokens($o['class'] ?? null)) . '">' . $labelHtml . $box . $note . '</div>';
        }
        $hostTaken = [];
        return '<td-color-picker' . Td::ownAttrs([
            'data-td-ssr' => Td::SSR_COLOR,
            'id' => $hostId,
            'class' => ltrim(Td::classTokens($o['class'] ?? null)) ?: null,
            'name' => $nameAttr,
            'value' => $value !== '' ? $value : null,
            'label' => $label,
            'placeholder' => $placeholder,
            'presets' => $presets !== null ? implode(' ', $presets) : null,
            'custom' => $flag('custom') ? 'false' : null,
            'contrast' => !empty($o['contrast']),
            'eyedropper' => $flag('eyedropper') ? 'false' : null,
            'placement' => in_array($placement, ['top', 'bottom'], true) ? $placement : null,
            'required' => $required,
            'disabled' => $disabled,
            'readonly' => $readonly,
            'helper-text' => $help,
            'error-text' => $error,
            'aria-label' => $aria,
            'full-width' => !empty($o['full_width']), // K-DSU-13: the host fills its flex row / grid cell (CSS only)
        ], $hostTaken) . '><div class="td-color">' . $labelHtml . $box . '</div>' . $note . '</td-color-picker>';
    }

    /**
     * @internal v0.100.0: parseFileSize() of src/utils/upload-queue.js — `5242880` | `500KB` | `5MB` | `1.5 GB` (1 KB = 1024 B,
     * case-insensitive, b|k|kb|m|mb|g|gb) → bytes, null = no limit / invalid.
     */
    function td__file_size(mixed $v): ?int
    {
        if (!is_scalar($v) || is_bool($v) || !preg_match('/^\s*(\d+(?:\.\d+)?)\s*(b|kb?|mb?|gb?)?\s*$/i', (string) $v, $m)) {
            return null;
        }
        $units = ['b' => 1, 'k' => 1024, 'kb' => 1024, 'm' => 1048576, 'mb' => 1048576, 'g' => 1073741824, 'gb' => 1073741824];
        $n = (float) $m[1] * $units[strtolower($m[2] ?? 'b') ?: 'b'];
        return is_finite($n) && $n > 0 && $n < 4.0e16 ? (int) floor($n) : null; // 0.5 → 0 (falsy, like the JS)
    }

    /**
     * @internal v0.100.0: formatFileSize() of src/utils/dom-utils.js for a positive integer (`1.13 KB`, `5 MB`): units of 1024,
     * two decimals rounded half up on the exact value, trailing zeros dropped (the integer arithmetic is exact).
     */
    function td__format_file_size(int $bytes): string
    {
        if ($bytes <= 0) {
            return '0 Bytes';
        }
        $units = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
        $i = 0;
        $pow = 1;
        while ($i < 4 && $bytes >= $pow * 1024) {
            $pow *= 1024;
            $i++;
        }
        $q = intdiv(200 * $bytes + $pow, 2 * $pow); // round(bytes / pow * 100), ties up
        $whole = intdiv($q, 100);
        $frac = $q % 100;
        $num = (string) $whole . ($frac === 0 ? '' : '.' . rtrim(str_pad((string) $frac, 2, '0', STR_PAD_LEFT), '0'));
        return $num . ' ' . $units[$i];
    }

    /**
     * @internal v0.100.0: the hint parts of <td-dropzone> (`_hintParts()` of src/form/td-dropzone.js): formats · size · count.
     * @param array{accept: ?string, accept_label: ?string, max_size: ?string, max_files: ?string, multiple: bool} $a the host attributes
     * @return list<string>
     */
    function td__dropzone_hint_parts(array $a, bool $badges): array
    {
        $L = Td::DROPZONE_LABELS;
        $fmt = static fn (string $tpl, array $vars): string => strtr($tpl, array_combine(
            array_map(static fn (string $k): string => '{' . $k . '}', array_keys($vars)),
            array_map('strval', array_values($vars)),
        ));
        $parts = [];
        $tokens = array_values(array_filter(array_map('trim', explode(',', (string) $a['accept'])), static fn (string $t): bool => $t !== ''));
        if ($tokens) {
            $friendly = $a['accept_label'] !== null ? trim($a['accept_label']) : null;
            if ($badges) {
                // extensions / MIME subtypes are ASCII; plain strtoupper (no mbstring, plain PHP >= 8.0): a non-ASCII letter stays as typed
                $upper = static fn (string $s): string => strtoupper($s);
                $list = $friendly ?? implode(', ', array_values(array_unique(array_map(static function (string $t) use ($upper): string {
                    if ($t[0] === '.') {
                        return $upper(substr($t, 1));
                    }
                    $sub = explode('/', $t)[1] ?? '';
                    return $sub !== '' && $sub !== '*' ? $upper(explode('+', $sub)[0]) : $t;
                }, $tokens))));
                if ($list !== '') {
                    $parts[] = $fmt($L['badgeAccept'], ['accept' => $list]);
                }
            } elseif ($friendly === null) {
                $parts[] = $fmt($L['hintAccept'], ['accept' => implode(', ', $tokens)]);
            } elseif ($friendly !== '') {
                $parts[] = $fmt($L['hintAccept'], ['accept' => $friendly]);
            }
        }
        $max = td__file_size($a['max_size']);
        if ($max) {
            $parts[] = $fmt($badges ? $L['badgeSize'] : $L['hintSize'], ['size' => td__format_file_size($max)]);
        }
        $limit = $a['multiple'] && $a['max_files'] !== null && preg_match('/^\s*([+-]?\d+)/', $a['max_files'], $m) ? (int) $m[1] : 0;
        if ($limit > 1) {
            $parts[] = $fmt($badges ? $L['badgeCount'] : $L['hintCount'], ['n' => $limit]);
        }
        return $parts;
    }

    /**
     * v0.100.0 (ADR 0012, CHANGELOG v0.100.0 C; contract `dropzone@1`): a file field.
     * NATIVE by default (works without JS): a `div.td-field` > [label] + `input.td-field__control[type=file]` (name, accept,
     * multiple, required, disabled; the browser validates `required`) + the hint as helper text. `max_size` / `max_files` /
     * `accept_label` / `prompt_*` / `hint_style` / `preview` need the element and are dropped here. ELEMENT mode
     * (`element => true` or Td::configure ssr_elements) prints `<td-dropzone data-td-ssr="dropzone@1">` + exactly the markup
     * <td-dropzone> renders for an empty dropzone (hint filled), with the real `input[type=file]` carrying the no-JS-only
     * attributes `name` / `required` (+ its accessible name and `aria-describedby`; NOT `tabindex="-1"` / `aria-hidden`, so it
     * is operable before the module loads, see `td-dropzone:not(:defined)` in td.css). The element adopts that input in place:
     * files already picked stay (queue), the host takes over the form value and the input loses `name` / `required`.
     * Options: label, hint (alias `helper_text`; → `helper-text`), accept (string | list), accept_label, multiple, max_size
     * (bytes | `5MB`), max_files, prompt_title, prompt_text, hint_style (`badges`), preview, required, disabled, aria_label,
     * id (host; native: wrapper, control = {id}-control), class, element. No upload adapter on the server: the SERVER must
     * re-validate type, size and content of every POSTed file (`accept` / `max_size` are UX hints). Texts are the defaults of
     * `TdDropzone.labels`: a site that overrides them in JS gets the safe render instead of the in-place adoption.
     */
    function td_dropzone(string $name, array $o = []): string
    {
        $element = td__element($o);
        $nameAttr = $name !== '' ? $name : null;
        $id = td__str($o['id'] ?? null) ?? td__host_uid($name !== '' ? $name : 'dropzone');
        $label = trim((string) (td__str($o['label'] ?? null) ?? ''));
        $label = $label !== '' ? $label : null;
        $aria = td__str($o['aria_label'] ?? null);
        $help = td__helper_opt($o, true);
        $required = !empty($o['required']);
        $disabled = !empty($o['disabled']);
        $multiple = !empty($o['multiple']);
        $accept = $o['accept'] ?? null;
        if (is_array($accept)) {
            $accept = implode(',', array_filter(array_map('strval', array_filter($accept, 'is_scalar'))));
        }
        $accept = td__str($accept);
        $star = $required ? '<span class="td-field__required" aria-hidden="true"> *</span>' : '';
        $L = Td::DROPZONE_LABELS;
        if (!$element) {
            $desc = $help !== null ? $id . '-note' : null;
            $input = '<input' . Td::ownAttrs([
                'type' => 'file',
                'class' => 'td-field__control',
                'id' => $id . '-control',
                'name' => $nameAttr,
                'accept' => $accept,
                'multiple' => $multiple,
                'required' => $required,
                'disabled' => $disabled,
                'aria-label' => $label === null ? ($aria ?? $L['browse']) : null,
                'aria-describedby' => $desc,
            ]) . '>';
            $labelHtml = $label !== null
                ? '<label class="td-field__label" id="' . Td::e($id) . '-label" for="' . Td::e($id) . '-control">' . Td::e($label) . $star . '</label>'
                : '';
            return '<div class="td-field td-field--md' . Td::e(Td::classTokens($o['class'] ?? null)) . '" id="' . Td::e($id) . '">' . $labelHtml . $input
                . ($help !== null ? '<div class="td-field__footer">' . td__helper_note($help, $id, false) . '</div>' : '') . '</div>';
        }
        $acceptLabel = array_key_exists('accept_label', $o) && is_scalar($o['accept_label']) && !is_bool($o['accept_label']) ? (string) $o['accept_label'] : null;
        $maxSize = td__str($o['max_size'] ?? null);
        $maxFiles = Td::intOpt($o['max_files'] ?? null, 1);
        $title = td__str($o['prompt_title'] ?? null);
        $sub = td__str($o['prompt_text'] ?? null);
        $style = td__str($o['hint_style'] ?? null);
        $stacked = trim((string) $title) !== '' || trim((string) $sub) !== '';
        $badges = strtolower(trim((string) $style)) === 'badges';
        $hintParts = td__dropzone_hint_parts([
            'accept' => $accept, 'accept_label' => $acceptLabel, 'max_size' => $maxSize, 'max_files' => $maxFiles, 'multiple' => $multiple,
        ], $badges);
        $e = static fn (string $s): string => Td::e($s);
        $hintId = $id . '-hint';
        if ($badges) {
            $hint = '<div class="td-dropzone__hint td-dropzone__hint--badges" id="' . $e($hintId) . '"' . ($hintParts ? '' : ' hidden') . '>'
                . implode(' ', array_map(static fn (string $p): string => '<span class="td-badge td-dropzone__badge">' . Td::e($p) . '</span>', $hintParts))
                . '</div>';
        } else {
            $hint = '<p class="td-dropzone__hint" id="' . $e($hintId) . '"' . ($hintParts ? '' : ' hidden') . '>' . $e(implode(' · ', $hintParts)) . '</p>';
        }
        $browse = '<button type="button" class="td-dropzone__browse td-btn td-btn--secondary td-btn--sm"' . ($disabled ? ' disabled' : '') . '>' . $e($L['browse']) . '</button>';
        $prompt = $stacked
            ? '<span class="td-dropzone__icon" data-td-icon="upload" data-td-icon-size="64" aria-hidden="true"></span>'
                . (trim((string) $title) !== '' ? '<p class="td-dropzone__title">' . $e(trim((string) $title)) . '</p>' : '')
                . (trim((string) $sub) !== '' ? '<p class="td-dropzone__subtext">' . $e(trim((string) $sub)) . '</p>' : '')
                . '<p class="td-dropzone__prompt">' . $browse . '</p>'
            : '<span class="td-dropzone__icon" data-td-icon="upload" aria-hidden="true"></span>'
                . '<p class="td-dropzone__prompt"><span class="td-dropzone__text">' . $e($L['prompt']) . '</span> ' . $browse . '</p>';
        $describedBy = trim(($hintParts ? $hintId . ' ' : '') . ($help !== null ? $id . '-note' : ''));
        $input = '<input' . Td::ownAttrs([
            'type' => 'file',
            'class' => 'td-dropzone__input',
            'name' => $nameAttr,
            'accept' => $accept,
            'multiple' => $multiple,
            'required' => $required,
            'disabled' => $disabled,
            'aria-labelledby' => $label !== null ? $id . '-label' : null,
            'aria-label' => $label === null ? ($aria ?? $L['browse']) : null,
            'aria-describedby' => $describedBy !== '' ? $describedBy : null,
        ]) . '>';
        $labelHtml = $label !== null ? '<span class="td-dropzone__label" id="' . $e($id) . '-label">' . $e($label) . $star . '</span>' : '';
        $root = '<div class="' . ($stacked ? 'td-dropzone td-dropzone--stacked' : 'td-dropzone') . '" role="group"'
            . ($label !== null ? ' aria-labelledby="' . $e($id) . '-label"' : '') . ' data-state="idle"' . ($disabled ? ' data-disabled=""' : '') . '>'
            . $labelHtml . $input
            . '<div class="td-dropzone__zone">' . $prompt . $hint . '</div>'
            . '<ul class="td-dropzone__rejected" hidden></ul>'
            . '<ul class="td-dropzone__list" aria-label="' . $e($L['list']) . '" hidden></ul>'
            . '<span class="td-sr-only td-dropzone__live" aria-live="polite"></span>'
            . td__helper_note($help, $id, false)
            . '</div>';
        $hostTaken = [];
        return '<td-dropzone' . Td::ownAttrs([
            'data-td-ssr' => Td::SSR_DROPZONE,
            'id' => $id,
            'class' => ltrim(Td::classTokens($o['class'] ?? null)) ?: null,
            'name' => $nameAttr,
            'label' => $label,
            'accept' => $accept,
            'accept-label' => $acceptLabel,
            'multiple' => $multiple,
            'max-size' => $maxSize,
            'max-files' => $maxFiles,
            'prompt-title' => $title,
            'prompt-text' => $sub,
            'hint-style' => $style,
            'preview' => !empty($o['preview']),
            'required' => $required,
            'disabled' => $disabled,
            'helper-text' => $help,
            'aria-label' => $aria,
            'full-width' => !empty($o['full_width']), // K-DSU-13: the host fills its flex row / grid cell (CSS only)
        ], $hostTaken) . '>' . $root . '</td-dropzone>';
    }

    /**
     * v0.94.0: THE server normalisation of an icon setting (td_icon_picker) — call it on
     * every POSTed value BEFORE validating / storing (the picker is not a safety boundary). A string matching the icon
     * name rule AND known to Td::hasIcon() → its canonical name (alias → target); `''` / null → `''` (no icon); anything
     * else (unknown name, bad format, another type) → null — answer 422.
     *
     *   $v = td_icon_value($request->input('menu_icon'));
     *   if ($v === null) abort(422);
     *
     * v0.96.1: `$o['none_value']` (= the `none_value` of td_icon_picker, a name matching `^[a-z][a-z0-9-]{0,47}$` that is NOT
     * a registered icon) makes that one word valid too: `td_icon_value('none', ['none_value' => 'none'])` → `'none'`.
     * Without the option it is an unknown name → null, as before.
     */
    function td_icon_value(mixed $v, array $o = []): ?string
    {
        if ($v === null || $v === '') {
            return '';
        }
        if (is_string($v) && array_key_exists('none_value', $o)) {
            $none = td__icon_none_value($o['none_value'], 'td_icon_value');
            if ($none !== '' && $v === $none) {
                return $none;
            }
        }
        if (!is_string($v) || strlen($v) > 64 || !preg_match('/^[a-z][a-z0-9-]{0,63}$/D', $v)) {
            return null;
        }
        return Td::iconName($v);
    }

    /**
     * @internal v0.96.1: the `none_value` option of td_icon_picker / td_icon_value → '' (none) or a valid word: matching
     * `^[a-z][a-z0-9-]{0,47}$` and not a registered icon name (nor an alias); anything else → '' + one E_USER_WARNING.
     */
    function td__icon_none_value(mixed $nv, string $fn): string
    {
        if ($nv === null || $nv === '') {
            return '';
        }
        if (!is_string($nv) || !preg_match('/^[a-z][a-z0-9-]{0,47}$/D', $nv)) {
            trigger_error("$fn: none_value is not a valid name; ignored", E_USER_WARNING);
            return '';
        }
        if (Td::iconName($nv) !== null) {
            trigger_error("$fn: none_value is a registered icon name; ignored", E_USER_WARNING);
            return '';
        }
        return $nv;
    }

    /**
     * @internal v0.94.0: a name list option of td_icon_picker (`suggestions` / `icons`): a list or a string (space / comma
     * separated; over Td::ICON_PICKER_LIST_STRING bytes → ignored) → canonical registered names, deduped, at most `$max`;
     * unknown / bad entries dropped + ONE warning naming the option. Same rules as the JS property / attribute.
     * @return array<int,string>
     */
    function td__icon_names(mixed $src, string $opt, int $max): array
    {
        $list = [];
        $bad = false;
        if (is_string($src)) {
            if (strlen($src) > Td::ICON_PICKER_LIST_STRING) {
                trigger_error("td_icon_picker: $opt is longer than " . Td::ICON_PICKER_LIST_STRING . ' bytes; ignored', E_USER_WARNING);
                return [];
            }
            $list = preg_split('/[\s,]+/', $src, Td::ICON_PICKER_LIST_CANDIDATES + 1, PREG_SPLIT_NO_EMPTY) ?: [];
        } elseif (is_array($src)) {
            $list = array_slice(array_values($src), 0, Td::ICON_PICKER_LIST_CANDIDATES);
        } elseif ($src !== null) {
            $bad = true;
        }
        $out = [];
        foreach ($list as $n) {
            $c = is_string($n) && preg_match('/^[a-z][a-z0-9-]{0,63}$/D', $n) ? Td::iconName($n) : null;
            if ($c === null) {
                $bad = true;
            } elseif (!in_array($c, $out, true) && count($out) < $max) {
                $out[] = $c;
            }
        }
        if ($bad) {
            trigger_error("td_icon_picker: some $opt entries were dropped (not a registered icon name)", E_USER_WARNING);
        }
        return $out;
    }

    /**
     * v0.94.0 (contract icon-picker@1): an icon field — ALWAYS the element
     * `<td-icon-picker data-td-ssr="icon-picker@1">` + the tree <td-icon-picker> builds (adopted IN PLACE by
     * `@dazzxq/td-components/icon-picker`), plus a hidden input carrying name / value for the form until the upgrade (then
     * removed: ElementInternals submits). The trigger shows the icon + its CANONICAL name (never the search metadata, except
     * with `trigger_text => 'label'`; otherwise Td::iconSearchData() is not read). Options: label, aria_label, value, placeholder, suggestions (list or string, max 24),
     * icons (list or string: the grid's set; empty = every icon), required, disabled, readonly, allow_clear (false = no clear
     * button), helper_text (or hint), error, class (host), id (host id). `value`: alias → canonical; a well-formed name PHP
     * does not know (a JS-only site icon) is kept + one E_USER_WARNING; a bad name → empty + one warning. ALWAYS normalise
     * the POSTed value with td_icon_value().
     * v0.96.1 (all opt-in): `trigger_text` => 'label' (the trigger shows the VI label: `value_label` when given and valid, else
     * the label of Td::iconSearchData() — kit + site metadata — else the name; printed as the host's `value-label` too, so
     * the JS adopts the text in place), `none_option` (the "Không icon" cell on top of the popup), `none_value` (the value of
     * that cell, see td__icon_none_value(); when `value` equals it the trigger is printed in state `none`: icon `ban` +
     * "Không icon"). Without them the markup is the one of 0.94.0 (the metadata is read only in label mode).
     */
    function td_icon_picker(string $name, array $o = []): string
    {
        $h = td__str($o['id'] ?? null) ?? td__host_uid($name);
        $label = td__str($o['label'] ?? null);
        $aria = td__str($o['aria_label'] ?? null);
        $placeholder = td__str($o['placeholder'] ?? null);
        $error = td__str($o['error'] ?? null);
        $required = !empty($o['required']);
        $disabled = !empty($o['disabled']);
        $readonly = !empty($o['readonly']);
        $allowClear = !(array_key_exists('allow_clear', $o) && $o['allow_clear'] !== null && !$o['allow_clear']);
        $nameAttr = $name !== '' ? $name : null;
        $help = array_key_exists('helper_text', $o) ? td__helper_opt($o) : td__str($o['hint'] ?? $o['helper'] ?? null);
        $labelMode = ($o['trigger_text'] ?? null) === 'label';
        $noneOption = !empty($o['none_option']);
        $none = array_key_exists('none_value', $o) ? td__icon_none_value($o['none_value'], 'td_icon_picker') : '';
        $value = '';
        $known = false;
        $isNone = false;
        if (array_key_exists('value', $o) && $o['value'] !== null && $o['value'] !== '') {
            $raw = $o['value'];
            if ($none !== '' && $raw === $none) {
                $value = $none;
                $isNone = true;
            } elseif (is_string($raw) && preg_match('/^[a-z][a-z0-9-]{0,63}$/D', $raw)) {
                $canon = Td::iconName($raw);
                $known = $canon !== null;
                $value = $canon ?? $raw;
                if (!$known) {
                    trigger_error('td_icon_picker: value is not an icon registered in PHP; kept as is (register the site icon with Td::registerIcons() to print it)', E_USER_WARNING);
                }
            } else {
                trigger_error('td_icon_picker: value is not a valid icon name; printed empty', E_USER_WARNING);
            }
        }
        $suggestions = array_key_exists('suggestions', $o) ? td__icon_names($o['suggestions'], 'suggestions', Td::ICON_PICKER_SUGGESTIONS) : [];
        $icons = array_key_exists('icons', $o) ? td__icon_names($o['icons'], 'icons', Td::ICON_PICKER_LIST_CANDIDATES) : [];
        if ($label === null && $aria === null) {
            trigger_error('td_icon_picker: give a label or an aria_label (the field has no accessible name)', E_USER_WARNING);
        }
        $locked = $disabled || $readonly;
        $errId = $h . '-error';
        $ownDesc = trim(($help !== null && $error === null ? $h . '-note ' : '') . ($error !== null ? $errId : ''));
        $by = trim(($label !== null ? $h . '-label' : ($aria !== null ? $h . '-name' : '')) . ' ' . $h . '-text');
        $state = $value === '' ? 'empty' : ($isNone ? 'none' : ($known ? 'value' : 'unknown'));
        $valueLabel = null;
        if ($labelMode && $known) {
            if (array_key_exists('value_label', $o) && $o['value_label'] !== null) {
                $valueLabel = Td::iconText($o['value_label']);
                if ($valueLabel === null) {
                    trigger_error('td_icon_picker: value_label is not a valid text (1–48 characters, trimmed, NFC, no control character); ignored', E_USER_WARNING);
                }
            }
            if ($valueLabel === null) {
                $meta = Td::iconSearchData()[$value]['label'] ?? null;
                $valueLabel = is_string($meta) && $meta !== '' ? $meta : null;
            }
        }
        $text = $state === 'empty' ? ($placeholder ?? Td::ICON_PICKER_LABELS['placeholder'])
            : ($isNone ? Td::ICON_PICKER_LABELS['none'] : ($valueLabel ?? $value));
        $t = [];
        $trigger = '<button' . Td::ownAttrs([
            'type' => 'button',
            'class' => 'td-icon-picker__trigger',
            'id' => $h . '-trigger',
            'aria-haspopup' => 'dialog',
            'aria-expanded' => 'false',
            'aria-labelledby' => $by,
            'aria-invalid' => $error !== null ? 'true' : null,
            'aria-errormessage' => $error !== null ? $errId : null,
            'aria-describedby' => $ownDesc !== '' ? $ownDesc : null,
            'disabled' => $locked,
        ], $t) . '><span class="td-icon-picker__glyph" aria-hidden="true">' . ($isNone ? Td::icon('ban', 'm') : ($known ? Td::icon($value, 'm') : '')) . '</span>'
            . '<span class="td-icon-picker__text" id="' . Td::e($h . '-text') . '" data-state="' . $state . '">'
            . Td::e($text) . '</span>'
            . Td::icon('down', 's', '', 'td-icon-picker__chevron') . '</button>';
        $clearHidden = $value === '' || $required || $locked || !$allowClear;
        $clear = '<button type="button" class="td-icon-picker__clear" aria-label="' . Td::e(Td::ICON_PICKER_LABELS['clear']) . '"'
            . ($clearHidden ? ' hidden' : '') . '>' . Td::icon('close', 's') . '</button>';
        $root = '<div class="td-icon-picker">'
            . ($label !== null ? '<label class="td-icon-picker__label" id="' . Td::e($h . '-label') . '" for="' . Td::e($h . '-trigger') . '">' . Td::e($label) . '</label>' : '')
            . '<div class="td-icon-picker__box">' . $trigger . $clear . '</div>'
            . ($label === null && $aria !== null ? '<span class="td-sr-only" id="' . Td::e($h . '-name') . '">' . Td::e($aria) . '</span>' : '')
            . ($nameAttr !== null ? '<input type="hidden" class="td-icon-picker__native" name="' . Td::e($nameAttr) . '"'
                . ($value !== '' ? ' value="' . Td::e($value) . '"' : '') . ($disabled ? ' disabled' : '') . '>' : '')
            . '</div>';
        $note = td__helper_note($help, $h, $error !== null) . ($error !== null
            ? '<span class="td-field-error" id="' . Td::e($errId) . '" data-for="' . Td::e($h) . '">' . Td::e($error) . '</span>'
            : '');
        $hostTaken = [];
        return '<td-icon-picker' . Td::ownAttrs([
            'data-td-ssr' => Td::SSR_ICON_PICKER,
            'id' => $h,
            'class' => ltrim(Td::classTokens($o['class'] ?? null)) ?: null,
            'name' => $nameAttr,
            'value' => $value !== '' ? $value : null,
            'label' => $label,
            'placeholder' => $placeholder,
            'suggestions' => $suggestions ? implode(' ', $suggestions) : null,
            'icons' => $icons ? implode(' ', $icons) : null,
            'trigger-text' => $labelMode ? 'label' : null,
            'value-label' => $valueLabel,
            'none-option' => $noneOption,
            'none-value' => $none !== '' ? $none : null,
            'allow-clear' => $allowClear ? null : 'false',
            'required' => $required,
            'disabled' => $disabled,
            'readonly' => $readonly,
            'helper-text' => $help,
            'error-text' => $error,
            'aria-label' => $aria,
            'full-width' => !empty($o['full_width']), // K-DSU-13: the host fills its flex row / grid cell (CSS only)
        ], $hostTaken) . '>' . $root . $note . '</td-icon-picker>';
    }

    /**
     * v0.49.0 choice group (contract choice-group@1, CHANGELOG v0.49.0, ADR 0023) — ALWAYS the element
     * `<td-choice-group data-td-ssr="choice-group@1">` + the exact tree <td-choice-group> renders, with NATIVE radios that
     * carry the real `name` (+ `required` on every radio, `checked` on the selected one): the form submits `name=value`,
     * arrows / Space / Tab work, no JS. `@dazzxq/td-components/choice-group` adopts it IN PLACE (same radio nodes: checked +
     * focus kept; the radios move to a private group without a form owner and the HOST submits).
     * $options: list of ['value' => string|int|float (finite; canonical = its JS String(): 5 → "5", 1.5 → "1.5"), 'label' => string, 'hint'?, 'swatch'? (colour → SVG `fill` through
     * Td::safeColor()), 'image'? (td__media_url(): https: / scheme-less; http: only with Td::allowHttpLinks(true)),
     * 'disabled'? (combination that does not exist), 'unavailable'? (selectable, struck through + note), 'unavailable_label'?].
     * Bounded by Td::CHOICE_LIMITS (= the JS CHOICE_LIMITS): at most 400 entries read, 100 options printed; label / hint cut
     * to 200 code points, note to 100; value over 200, swatch over 128, image over 8192 refused. A wrong option (not an
     * array, value not canonical — td__choice_value: valid UTF-8, no control characters, 1–200 code points — label not a
     * string or empty after the ECMAScript trim (Td::JS_WS), duplicate canonical value) is dropped; a wrong / refused / cut field is ignored (the option stays). At most
     * ONE E_USER_WARNING per call with the counts only ("{n} option(s) dropped, {m} field(s) ignored or shortened" + a note
     * when $value is not one of the options) — never a value. $value: the selected option (absent → nothing checked).
     * Options: label, variant ('button' | 'swatch' | 'segmented'), required, disabled, helper_text, error_text, id (the HOST
     * id), aria_label, class. v0.52.0 segmented: `size` ('sm' | 'md' | 'lg', default md), `icon_only` (bool: labels become
     * visually hidden names; an option without a valid icon keeps its label), option key `icon` (icon registry name —
     * /^[a-z][a-z0-9-]{0,63}$/ and known to Td::icon(); otherwise ignored + counted); segmented shows no swatch / image and
     * the hint only as a description (never <td-tabs>: a tablist is navigation, this is a form value). v0.53.1 segmented:
     * `stretch` (bool) → host attribute `stretch` (the rail fills its container; the rest of the markup is unchanged).
     * `columns` (int 2–12, segmented only; ignored otherwise or out of range) → host attribute `columns` (the segments lay out
     * as an N-column wrapping grid instead of the one-row rail; the inner markup is unchanged).
     * `tooltips` (bool, opt-in; segmented + `icon_only` only, else ignored) → host attribute `tooltips` + `data-tooltip="{label}"` on the
     * `<label>` of each option with a valid icon (the kit tooltip shows the label; the radio's name / description are unchanged).
     */
    function td_choice_group(string $name, array $options, string|int|null $value = null, array $o = []): string
    {
        $L = Td::CHOICE_LIMITS;
        // review r4: group inputs that land in attributes / text are capped like the component's SSR preflight — over a cap
        // → fail closed (nothing printed) + ONE fixed counts-only warning: the kit never prints markup its JS would refuse
        $over = 0;
        foreach ([[$name, 'name'], [$o['id'] ?? null, 'id'], [$o['label'] ?? null, 'groupLabel'], [$o['aria_label'] ?? null, 'groupLabel'],
            [$o['helper_text'] ?? null, 'helper'], [$o['error_text'] ?? null, 'error']] as [$g, $k]) {
            if (is_scalar($g) && !is_bool($g) && td__choice_over((string) $g, $L[$k])) {
                $over++;
            }
        }
        // review r5: the class input is bounded BEFORE Td::classTokens() (string ≤ 4 × cap bytes; array ≤ 64 entries and
        // ≤ 4 × cap bytes in total, every entry valid UTF-8), normalised ONCE, capped, and that result is what is printed
        $classRaw = $o['class'] ?? null;
        $classOk = true;
        if (is_string($classRaw)) {
            $classOk = strlen($classRaw) <= 4 * $L['class'] && preg_match('//u', $classRaw) === 1;
        } elseif (is_array($classRaw)) {
            $bytes = 0;
            $classOk = count($classRaw) <= 64;
            foreach ($classOk ? $classRaw : [] as $c) {
                if (is_string($c)) {
                    $bytes += strlen($c);
                    if ($bytes > 4 * $L['class'] || preg_match('//u', $c) !== 1) {
                        $classOk = false;
                        break;
                    }
                }
            }
        }
        $class = $classOk ? ltrim(Td::classTokens($classRaw)) : '';
        if (!$classOk || td__choice_over($class, $L['class'])) {
            $over++;
        }
        if ($over) {
            trigger_error("td_choice_group: $over group field(s) over the limits — nothing rendered", E_USER_WARNING);
            return '';
        }
        $list = [];
        $seen = [];
        $dropped = 0;
        $ignored = 0;
        // review S1: bounded — at most `candidates` entries are read, at most `options` accepted
        $n = 0;
        foreach ($options as $opt) {
            if ($n === $L['candidates'] || count($list) === $L['options']) {
                break;
            }
            $n++;
            if (!is_array($opt)) {
                $dropped++;
                continue;
            }
            $v = td__choice_value($opt['value'] ?? null);
            $label = $opt['label'] ?? null;
            if ($v === null || !is_string($label) || isset($seen[$v])) {
                $dropped++;
                continue;
            }
            $short = td__choice_text($label, $L['label']);
            if ($short === null || preg_match('/^[' . Td::JS_WS . ']*$/uD', $short)) { // ECMAScript trim set (= String.prototype.trim)
                $dropped++;
                continue;
            }
            if ($short !== $label) {
                $ignored++;
            }
            $seen[$v] = true;
            $text = static function (string $k, int $cap) use ($opt, &$ignored): string {
                $t = $opt[$k] ?? null;
                if ($t === null || $t === '') {
                    return '';
                }
                $cut = is_string($t) ? td__choice_text($t, $cap) : null;
                if ($cut !== $t) {
                    $ignored++;
                }
                return $cut ?? '';
            };
            $gated = static function (mixed $t, int $cap, callable $gate) use (&$ignored): string {
                if ($t === null || $t === '') {
                    return '';
                }
                $out = is_string($t) && !td__choice_over($t, $cap) ? (string) ($gate($t) ?? '') : '';
                if ($out === '') {
                    $ignored++;
                }
                return $out;
            };
            $list[] = [
                'value' => $v, 'label' => $short, 'hint' => $text('hint', $L['hint']),
                'swatch' => $gated($opt['swatch'] ?? null, $L['swatch'], static fn (string $c): string => Td::safeColor($c)),
                'image' => $gated($opt['image'] ?? null, $L['image'], static fn (string $u): ?string => td__media_url($u)),
                'disabled' => ($opt['disabled'] ?? false) === true, 'unavailable' => ($opt['unavailable'] ?? false) === true,
                'note' => $text('unavailable_label', $L['note']),
                // v0.52.0: = choice-options.js (name pattern + the registry)
                'icon' => $gated($opt['icon'] ?? null, $L['icon'],
                    static fn (string $i): string => preg_match('/^[a-z][a-z0-9-]{0,63}$/D', $i) && Td::icon($i) !== '' ? $i : ''),
            ];
        }
        $dropped += count($options) - $n;
        $variant = in_array($o['variant'] ?? null, ['swatch', 'segmented'], true) ? $o['variant'] : 'button';
        $swatchMode = $variant === 'swatch';
        $segmented = $variant === 'segmented';
        $segSize = $segmented && in_array($o['size'] ?? null, ['sm', 'md', 'lg'], true) ? $o['size'] : 'md';
        $iconOnly = $segmented && !empty($o['icon_only']);
        $stretch = $segmented && !empty($o['stretch']); // v0.53.1: the rail fills its container (host attribute only)
        // `tooltips` (opt-in, segmented + icon_only only): host attribute + `data-tooltip` (= the label) on each option label with a valid icon
        $tooltips = $iconOnly && !empty($o['tooltips']);
        // `columns`: an int 2–12 (or its canonical decimal string) → host attribute only; anything else is ignored
        $colsRaw = $o['columns'] ?? null;
        $columns = $segmented && (is_int($colsRaw) || (is_string($colsRaw) && preg_match('/^(?:[2-9]|1[0-2])$/D', $colsRaw) === 1))
            && (int) $colsRaw >= 2 && (int) $colsRaw <= 12 ? (string) (int) $colsRaw : null;
        $sel = $value === null ? '' : (string) $value;
        $current = null;
        foreach ($list as $it) {
            if ($it['value'] === $sel) {
                $current = $it;
            }
        }
        $missing = $sel !== '' && $current === null;
        if ($missing) {
            $sel = '';
        }
        if ($dropped || $ignored || $missing) { // review S1: ONE aggregate warning, counts only — never a value
            trigger_error("td_choice_group: $dropped option(s) dropped, $ignored field(s) ignored or shortened (invalid, duplicate or over the limits: {$L['candidates']} inspected, {$L['options']} options)"
                . ($missing ? '; the selected value is not one of the options — nothing selected' : ''), E_USER_WARNING);
        }
        // review r6: an auto id derived from a long name stays within CHOICE_LIMITS.id (the component's SSR preflight cap)
        $host = td__str($o['id'] ?? null) ?? td__host_uid($name, $L['id']);
        $h = Td::e($host);
        $label = td__str($o['label'] ?? null);
        $aria = td__str($o['aria_label'] ?? null);
        $hint = td__str($o['helper_text'] ?? null);
        $error = td__str($o['error_text'] ?? null);
        $required = !empty($o['required']);
        $disabled = !empty($o['disabled']);
        $enabled = false;
        foreach ($list as $it) {
            $enabled = $enabled || !$it['disabled'];
        }
        $L = Td::CHOICE_LABELS;
        $noteOf = static fn (array $it): string => $it['note'] !== '' ? $it['note'] : $L['unavailable'];
        // a nameless group still needs ONE name for the native keyboard group — private + no form owner (never submitted)
        $radioName = $name !== '' ? $name : $host . '-group';
        $html = '<div class="td-field td-choice td-choice--' . $variant
            . ($segmented ? ' td-choice--' . $segSize . ($iconOnly ? ' td-choice--icon-only' : '') : '') . '">';
        if ($label !== null) {
            $html .= '<div class="td-field__label td-choice__label" id="' . $h . '-label">' . Td::e($label)
                . ($required ? '<span class="td-field__required" aria-hidden="true"> *</span>' : '')
                . ($swatchMode ? '<span class="td-choice__current" aria-hidden="true">'
                    . ($current !== null ? Td::e(': ' . $current['label'] . ($current['unavailable'] ? ' — ' . $noteOf($current) : '')) : '')
                    . '</span>' : '')
                . '</div>';
        }
        $desc = trim(($hint !== null && $error === null ? "$host-note " : '') . ($error !== null ? "$host-error" : ''));
        $taken = [];
        $html .= '<div' . Td::ownAttrs([
            'class' => 'td-choice__options',
            'role' => 'radiogroup',
            'aria-labelledby' => $label !== null ? "$host-label" : null,
            'aria-label' => $label === null ? $aria : null,
            'aria-required' => $required && $enabled ? 'true' : null,
            'aria-invalid' => $error !== null ? 'true' : null,
            'aria-errormessage' => $error !== null ? "$host-error" : null,
            'aria-describedby' => $desc !== '' ? $desc : null,
        ], $taken) . '>';
        foreach ($list as $n => $it) {
            $oid = "$host-o$n";
            $e = Td::e($oid);
            $d = trim(($it['hint'] !== '' ? "$oid-h " : '') . ($it['unavailable'] ? "$oid-n" : ''));
            $sr = $swatchMode ? ' td-sr-only' : '';
            $visual = '';
            if ($segmented) {
                // v0.52.0: [icon slot] + label (data-label = the bold-width placeholder) + hint / note as descriptions only
                $hide = $iconOnly && $it['icon'] !== '';
                $face = ($it['icon'] !== '' ? '<span class="td-choice__icon" data-td-icon="' . Td::e($it['icon']) . '" aria-hidden="true">'
                        . Td::icon($it['icon']) . '</span>' : '')
                    . '<span class="td-choice__text' . ($hide ? ' td-sr-only' : '') . '" id="' . $e . '-l"'
                    . ($hide ? '' : ' data-label="' . Td::e($it['label']) . '"') . '>' . Td::e($it['label']) . '</span>'
                    . ($it['hint'] !== '' ? '<span class="td-choice__hint td-sr-only" id="' . $e . '-h">' . Td::e($it['hint']) . '</span>' : '')
                    . ($it['unavailable'] ? '<span class="td-choice__note td-sr-only" id="' . $e . '-n"' . ($it['note'] !== '' ? ' data-td-custom' : '')
                        . '>' . Td::e($noteOf($it)) . '</span>' : '');
            } elseif ($it['image'] !== '') {
                $visual = '<img class="td-choice__image" src="' . Td::e($it['image']) . '" alt="" width="32" height="32" loading="lazy" decoding="async">';
            } elseif ($it['swatch'] !== '' || $swatchMode) {
                $visual = '<svg class="td-choice__swatch' . ($it['swatch'] !== '' ? '' : ' td-choice__swatch--none') . '" viewBox="0 0 32 32" aria-hidden="true">'
                    . '<circle cx="16" cy="16" r="16"' . ($it['swatch'] !== '' ? ' fill="' . Td::e($it['swatch']) . '"' : '') . '></circle></svg>';
            }
            $texts = '<span class="td-choice__text' . $sr . '" id="' . $e . '-l">' . Td::e($it['label']) . '</span>'
                . ($it['hint'] !== '' ? '<span class="td-choice__hint' . $sr . '" id="' . $e . '-h">' . Td::e($it['hint']) . '</span>' : '')
                . ($it['unavailable'] ? '<span class="td-choice__note' . $sr . '" id="' . $e . '-n"' . ($it['note'] !== '' ? ' data-td-custom' : '')
                    . '>' . Td::e($noteOf($it)) . '</span>' : '');
            $rt = [];
            $html .= '<label class="td-choice__option" data-td-value="' . Td::e($it['value']) . '"'
                . ($tooltips && $segmented && $it['icon'] !== '' ? ' data-tooltip="' . Td::e($it['label']) . '"' : '')
                . ($it['unavailable'] ? ' data-unavailable' : '') . ($it['disabled'] ? ' data-disabled' : '') . '>'
                . '<input' . Td::ownAttrs([
                    'type' => 'radio',
                    'class' => 'td-choice__input',
                    'id' => $oid,
                    'value' => $it['value'],
                    'name' => $radioName,
                    'form' => $name === '' ? '' : null,
                    'aria-labelledby' => "$oid-l",
                    'aria-describedby' => $d !== '' ? $d : null,
                    'checked' => $it['value'] === $sel,
                    'required' => $required,
                    'disabled' => $disabled || $it['disabled'],
                ], $rt) . '>'
                . '<span class="td-choice__face">' . ($segmented ? $face : $visual . ($swatchMode ? $texts : '<span class="td-choice__body">' . $texts . '</span>')) . '</span>'
                . '</label>';
        }
        $html .= '</div>';
        $footer = $error !== null ? '<span class="td-field-error" id="' . $h . '-error" data-for="' . $h . '">' . Td::e($error) . '</span>' : '';
        $footer .= '<div class="td-field__note" id="' . $h . '-note"' . ($hint === null || $error !== null ? ' hidden' : '') . '>' . Td::e($hint ?? '') . '</div>';
        $html .= '<div class="td-field__footer"' . ($hint === null && $error === null ? ' hidden' : '') . '>' . $footer . '</div></div>';
        $ht = [];
        return '<td-choice-group' . Td::ownAttrs([
            'data-td-ssr' => Td::SSR_CHOICE,
            'id' => $host,
            'class' => $class !== '' ? $class : null,
            'name' => $name !== '' ? $name : null,
            'value' => $sel !== '' ? $sel : null,
            'label' => $label,
            'variant' => $variant !== 'button' ? $variant : null,
            'size' => $segmented && $segSize !== 'md' ? $segSize : null,
            'icon-only' => $iconOnly,
            'stretch' => $stretch,
            'tooltips' => $tooltips,
            'columns' => $columns,
            'required' => $required,
            'disabled' => $disabled,
            'helper-text' => $hint,
            'error-text' => $error,
            'aria-label' => $aria,
        ], $ht) . '>' . $html . '</td-choice-group>';
    }

    /** @internal v0.49.0 review S1 / r5: is $s longer than $n code points, or not valid UTF-8? (byte length first; bounded) */
    function td__choice_over(string $s, int $n): bool
    {
        // review r5: malformed UTF-8 counts as over (preg_match_all() === false must never pass as 0)
        if (strlen($s) > 4 * $n) {
            return true;
        }
        $c = preg_match_all('/./su', $s);
        return $c === false || $c > $n;
    }

    /**
     * @internal v0.49.0 review S1: the first $n code points of a text field (cut BEFORE any trim / regex on the whole
     * string); null when the kept part is not valid UTF-8.
     */
    function td__choice_text(string $s, int $n): ?string
    {
        if (strlen($s) <= $n) {
            return preg_match('//u', $s) ? $s : null;
        }
        $head = substr($s, 0, 4 * $n);
        for ($k = 0; $k < 3 && !preg_match('//u', $head); $k++) {
            $head = substr($head, 0, -1); // a code point cut at the byte limit
        }
        if (!preg_match('//u', $head)) {
            return null;
        }
        return preg_match('/^.{0,' . $n . '}/su', $head, $m) === 1 ? $m[0] : null;
    }

    /**
     * @internal v0.49.0 review S2 — the canonical option value (= src/utils/choice-options.js canonicalValue, shared cases
     * test/ssr/choice-value.cases.json): int / finite float → its JS String(); a string must be valid UTF-8, 1–200 code
     * points, without C0 / DEL / C1 controls (\r \n \t refused — values are identifiers); never trimmed. Else null.
     */
    function td__choice_value(mixed $v): ?string
    {
        if (is_int($v)) {
            return (string) $v;
        }
        if (is_float($v)) {
            return is_finite($v) ? td__js_number($v) : null;
        }
        if (!is_string($v) || $v === '' || td__choice_over($v, Td::CHOICE_LIMITS['value']) || !preg_match('//u', $v)
            || preg_match('/[\x{0}-\x{1F}\x{7F}-\x{9F}]/u', $v)) {
            return null;
        }
        return $v;
    }
}
