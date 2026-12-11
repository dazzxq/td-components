/**
 * `@dazzxq/td-components/icons/runtime` (v0.148.0, ADR 0054): the icon API WITHOUT the full core registry. For a site
 * that draws its own icons (registerIcons) and imports components one by one: each component brings the core icons it
 * draws; a core name used here before its geometry is installed renders at once and is completed after one lazy load of
 * the registry. No side effects on import. `svgStringToDefinition` / `renderIconDefinition` stay in `./icons`.
 * Reference: docs/components/icons.md.
 */
export { tdIcon, registerIcons, hasIcon, listIcons, resolveIconName, fillIconSlots } from './icon-runtime.js';
