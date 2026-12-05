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
 *
 * page URL into a clean "%s" template, with tracking params stripped.
 */

const SEARCH_PLACEHOLDER_PATTERN = /%[sS]|\{\{\s*\$(url|domain|title)\s*\}\}/g;
const USER_VARIABLE_PATTERN = /\{\{(?!\s*\$(?:url|domain|title)\s*\}\})(.+?)\}\}/;

// Query params checked, in priority order, when inferring a search template.
// 'search_query' is YouTube's param (a snake_case twin of 'searchQuery').
const SEARCH_QUERY_PARAMS = ['q', 'query', 'search', 's', 'text', 'keyword', 'k', 'p', 'term', 'wd', 'w', 'searchTerm', 'searchQuery', 'search_query'];

// Tracking params stripped from an inferred template. All other params kept.
const TRACKING_PARAMS = new Set([
  'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'utm_id',
  'fbclid', 'gclid', 'msclkid', 'mc_cid', '_ga', 'igshid', 'si'
]);

// Hostnames with a friendly display name (matched after stripping leading www.).
const KNOWN_SITE_NAMES = {
  'github.com': 'GitHub',
  'stackoverflow.com': 'Stack Overflow',
  'youtube.com': 'YouTube',
  'amazon.com': 'Amazon',
  'reddit.com': 'Reddit',
  'en.wikipedia.org': 'Wikipedia',
  'google.com': 'Google',
  'developer.mozilla.org': 'MDN Web Docs',
  'npmjs.com': 'npm',
  'pypi.org': 'PyPI'
};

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

/**
 * Derives a friendly name for a search shortcut from a hostname.
 * Known hosts use a fixed name; otherwise the first label is Title-Cased.
 * @param {string} hostname
 * @returns {string} e.g. "GitHub Search", "Docs Search", "Example Search".
 */
function deriveSiteName(hostname) {
  if (!hostname) return 'Search';
  const host = String(hostname).toLowerCase().replace(/^www\./, '');
  if (KNOWN_SITE_NAMES[host]) return KNOWN_SITE_NAMES[host] + ' Search';
  const first = host.split('.')[0] || host;
  const base = first.split('-').map(part => part ? part[0].toUpperCase() + part.slice(1) : part).join('-');
  return base + ' Search';
}

function stripTrackingParams(params) {
  for (const name of TRACKING_PARAMS) params.delete(name);
}

/**
 * Infers a clean search template from a search-results page URL.
 * Query-param case: the first non-empty param in SEARCH_QUERY_PARAMS order
 * is replaced with %s. Hash-query case (#...?q=... or #q=...) works the same.
 * Path case: /search/<term>, /s/<term> or /s/photos/<term> has <term> replaced with %s.
 * Generic fallback: any other query param whose value looks like a search term
 * (e.g. Wolfram 'i', LinkedIn 'keywords', eBay '_nkw') is used, except for
 * non-search params such as lang/page/sort.
 * Tracking params are stripped; all other params are kept. Returns null
 * when the URL is not http/https, is invalid, or shows no detectable search.
 * @param {string} pageUrl
 * @returns {{ template: string, name: string, queryParam: string|null } | null}
 */
function inferSearchTemplate(pageUrl) {
  if (!pageUrl || typeof pageUrl !== 'string') return null;
  let parsed;
  try { parsed = new URL(pageUrl); } catch { return null; }
  if (!['http:', 'https:'].includes(parsed.protocol)) return null;
  const name = deriveSiteName(parsed.hostname);

  // Query-param case (also covers the hash-query case below via searchParams).
  for (const param of SEARCH_QUERY_PARAMS) {
    if (parsed.searchParams.has(param) && parsed.searchParams.get(param) !== '') {
      const out = new URL(pageUrl);
      stripTrackingParams(out.searchParams);
      out.searchParams.set(param, '%s');
      const template = out.toString().replace(param + '=%25s', param + '=%s');
      return { template, name, queryParam: param };
    }
  }

  // Generic fallback (v9.0 behaviour, kept): any other non-empty query param
  // whose value looks like a search term is treated as the search param.
  // Params that are clearly not a search (language, page, sort, ...) are skipped.
  const NON_SEARCH_PARAMS = new Set([
    'lang', 'locale', 'hl', 'gl', 'page', 'per_page', 'sort', 'order', 'orderby',
    'tab', 'type', 'filter', 'category', 'view', 'mode', 'safe', 'source', 'ref',
    'id', 'cid', 'session', 'token'
  ]);
  for (const [key, value] of parsed.searchParams.entries()) {
    if (TRACKING_PARAMS.has(key) || NON_SEARCH_PARAMS.has(key)) continue;
    if (value.length > 1 && /^[a-z0-9 _+%.-]+$/i.test(value)) {
      const out = new URL(pageUrl);
      stripTrackingParams(out.searchParams);
      out.searchParams.set(key, '%s');
      const template = out.toString().replace(key + '=%25s', key + '=%s');
      return { template, name, queryParam: key };
    }
  }

  // Hash-query case: "#section?q=coffee" or "#q=coffee".
  if (parsed.hash) {
    const hashBody = parsed.hash.slice(1);
    let prefix = '';
    let queryString = null;
    const qIndex = hashBody.indexOf('?');
    if (qIndex !== -1) {
      prefix = hashBody.slice(0, qIndex);
      queryString = hashBody.slice(qIndex + 1);
    } else if (hashBody.includes('=')) {
      queryString = hashBody;
    }
    if (queryString) {
      const hashParams = new URLSearchParams(queryString);
      for (const param of SEARCH_QUERY_PARAMS) {
        if (hashParams.has(param) && hashParams.get(param) !== '') {
          stripTrackingParams(hashParams);
          hashParams.set(param, '%s');
          const hashQuery = hashParams.toString().replace(param + '=%25s', param + '=%s');
          const out = new URL(pageUrl);
          stripTrackingParams(out.searchParams);
          out.hash = '#' + (prefix ? prefix + '?' + hashQuery : hashQuery);
          return { template: out.toString(), name, queryParam: param };
        }
      }
    }
  }

  // Path case: /search/<term> or exactly /s/<term>.
  const segments = parsed.pathname.split('/');
  let termIndex = -1;
  for (let i = 0; i < segments.length - 1; i++) {
    if (segments[i].toLowerCase() === 'search' && segments[i + 1] !== '') { termIndex = i + 1; break; }
  }
  if (termIndex === -1 && segments.length === 3 && segments[1] === 's' && segments[2] !== '') {
    termIndex = 2;
  }
  // /s/photos/<term> (e.g. Unsplash): the last path segment is the search term.
  if (termIndex === -1 && segments.length >= 4 && segments[1] === 's' && segments[segments.length - 1] !== '') {
    termIndex = segments.length - 1;
  }
  if (termIndex === -1) return null;
  const out = new URL(pageUrl);
  stripTrackingParams(out.searchParams);
  const outSegments = out.pathname.split('/');
  outSegments[termIndex] = '%s';
  out.pathname = outSegments.join('/');
  return { template: out.toString().replace('/%25s', '/%s'), name, queryParam: null };
}

if (typeof module !== 'undefined') {
  module.exports = { buildSearchUrl, hasUserVariables, hasSearchPlaceholder, getPageDomain, inferSearchTemplate, deriveSiteName };
}
