/**
 * Download file-name sanitiser (v0.17.0 E5a), shared by td-menu and td-lightbox. Moved out of td-menu.js (which still
 * re-exports it) so td-lightbox can use it without statically importing the menu module (K3: the menu loads lazily).
 */

const DOWNLOAD_NAME_MAX = 200;

/**
 * Sanitise a download file name: drops path separators / reserved characters (/ \ : * ? " < > |)
 * and control characters, trims spaces/dots at the ends, caps the length. '' when nothing usable remains.
 * @param {unknown} name
 * @returns {string}
 */
export function sanitizeDownloadName(name) {
  if (typeof name !== 'string') return '';
  const clean = name.replace(/[/\\:*?"<>|\u0000-\u001f\u007f-\u009f]/g, '').replace(/^[\s.]+|[\s.]+$/g, '');
  return Array.from(clean).slice(0, DOWNLOAD_NAME_MAX).join('').trim();
}
