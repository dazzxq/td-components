/**
 * td icons — render icons BY NAME from one registry (ADR 0010). The FULL facade (`./icons`, and the barrel `.`): importing
 * it installs every core icon (registry.js) into the runtime (icon-runtime.js) — v0.148.0 (ADR 0054); components import
 * the runtime + their own per-icon modules instead.
 *
 *   import { tdIcon, registerIcons } from '@dazzxq/td-components/icons';
 *   button.appendChild(tdIcon('close'));                         // decorative (aria-hidden)
 *   host.appendChild(tdIcon('info', { size: 'l', label: 'Thông tin' })); // meaningful → role="img"
 *   registerIcons({ 'site-camera': { viewBox: '0 0 24 24', paint: 'stroke', nodes: [['path', { d: '…' }]] } });
 *
 * Markup contract, validation and aliases: icon-runtime.js. Core geometry: Lucide (ISC) — see THIRD_PARTY_NOTICES.md.
 */
import CORE from './registry.js';
import { installCoreIcons } from './icon-runtime.js';

installCoreIcons(CORE);

export {
  tdIcon, registerIcons, hasIcon, listIcons, resolveIconName, fillIconSlots,
  svgStringToDefinition, renderIconDefinition, SVG_TAGS, SVG_ATTRS, SVG_VIEWBOX,
} from './icon-runtime.js';
