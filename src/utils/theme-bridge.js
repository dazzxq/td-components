/**
 * `@dazzxq/td-components/theme-bridge` (v0.130.0, dcms2) — the theme bridge the kit uses for its own popups (ADR 0020),
 * public: an element a site or package attaches to <body> (a floating bar, its own popup) renders in the
 * `data-td-theme` scope of the element it belongs to. Pure re-export: no element defined, nothing runs on import.
 *
 *   import { bridgeTheme } from '@dazzxq/td-components/theme-bridge';
 *   const unbridge = bridgeTheme(bar, editorEl); // on every show (snapshot at call time)
 *   unbridge();                                  // on hide / before reuse
 *
 * @module theme-bridge
 */
export { bridgeTheme, BRIDGE_TOKENS, BRIDGE_TOKENS_VERSION } from './layers.js';
