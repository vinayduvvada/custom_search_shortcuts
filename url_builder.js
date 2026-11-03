/**
 * Shared URL-building helpers for Custom Search Shortcuts.
 * Loaded by the service worker (importScripts), the popup and options pages (<script>),
 * and by Jest (require).
 *
 * Supported placeholders:
 *   %s           Search query, URL-encoded
 *   %S           Search query, raw (not encoded)
 *   {{$url}}     Current page URL, URL-encoded
 *   {{$domain}}  Current page hostname
 *   {{$title}}   Current page title, URL-encoded
 */

const SEARCH_PLACEHOLDER_PATTERN = /%[sS]|\{\{\s*\$(url|domain|title)\s*\}\}/g;
const USER_VARIABLE_PATTERN = /\{\{(?!\s*\$(?:url|domain|title)\s*\}\})(.+?)\}\}/;

/**
 * Extracts the hostname of a page URL.
 * @param {string} pageUrl
 * @returns {string} Hostname, or an empty string when the URL is invalid.
 */
function getPageDomain(pageUrl) {
  if (!pageUrl) return '';
  try { return new URL(pageUrl).hostname; } catch { return ''; }
}

/**
 * Builds the final search URL by replacing query and built-in page placeholders.
 * User-defined {{variables}} must be resolved beforehand (see substituteEnvVars).
 * @param {string} template - URL template.
 * @param {string} [query] - Search query text.
 * @param {{ url?: string, title?: string }} [pageContext] - Page the search was launched from.
 * @returns {string}
 */
function buildSearchUrl(template, query, pageContext) {
  const q = query == null ? '' : String(query);
  const ctx = pageContext || {};
  const builtins = {
    url: encodeURIComponent(ctx.url || ''),
    domain: getPageDomain(ctx.url),
    title: encodeURIComponent(ctx.title || '')
  };
  return String(template || '').replace(SEARCH_PLACEHOLDER_PATTERN, (match, builtinName) => {
    if (match === '%s') return encodeURIComponent(q);
    if (match === '%S') return q;
    return builtins[builtinName];
  });
}

/**
 * Checks whether a URL template references user-defined {{variables}}
 * (built-in {{$...}} placeholders are ignored).
 * @param {string} url
 * @returns {boolean}
 */
function hasUserVariables(url) {
  return USER_VARIABLE_PATTERN.test(url || '');
}

/**
 * Checks whether a URL template contains any search placeholder (%s, %S or a built-in).
 * @param {string} url
 * @returns {boolean}
 */
function hasSearchPlaceholder(url) {
  return /%[sS]|\{\{\s*\$(url|domain|title)\s*\}\}/.test(url || '');
}

if (typeof module !== 'undefined') {
  module.exports = { buildSearchUrl, hasUserVariables, hasSearchPlaceholder, getPageDomain };
}
