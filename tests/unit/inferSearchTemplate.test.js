/**
 * Jest tests for Smart "Add this site" template inference.
 * Covers url_builder.js: inferSearchTemplate() and deriveSiteName().
 * Existing behaviour of buildSearchUrl / hasUserVariables /
 * hasSearchPlaceholder is unchanged (see the regression check in the
 * plain-node runner; run with jest when available).
 */
const { inferSearchTemplate, deriveSiteName, buildSearchUrl } = require('../../url_builder.js');

describe('inferSearchTemplate - query-param inference', () => {
  test('replaces the q param with %s', () => {
    const result = inferSearchTemplate('https://github.com/search?q=react&type=code');
    expect(result).not.toBeNull();
    expect(result.template).toBe('https://github.com/search?q=%s&type=code');
    expect(result.name).toBe('GitHub Search');
    expect(result.queryParam).toBe('q');
  });

  test('picks the first param in priority order, not the first in the URL', () => {
    // "s" appears first in the URL but "q" outranks it.
    const result = inferSearchTemplate('https://example.com/find?s=old&q=react');
    expect(result).not.toBeNull();
    expect(result.template).toBe('https://example.com/find?s=old&q=%s');
    expect(result.queryParam).toBe('q');
  });

  test('handles a non-q param such as Amazon k', () => {
    const result = inferSearchTemplate('https://www.amazon.com/s?k=headphones');
    expect(result).not.toBeNull();
    expect(result.template).toBe('https://www.amazon.com/s?k=%s');
    expect(result.name).toBe('Amazon Search');
    expect(result.queryParam).toBe('k');
  });

  test('keeps other params and only replaces the search param', () => {
    const result = inferSearchTemplate('https://www.youtube.com/results?search_query=cats&sp=abc');
    expect(result).not.toBeNull();
    expect(result.template).toBe('https://www.youtube.com/results?search_query=%s&sp=abc');
    expect(result.queryParam).toBe('search_query');
  });
});

describe('inferSearchTemplate - tracking-param stripping', () => {
  test('strips utm_*, fbclid and gclid from the template', () => {
    const result = inferSearchTemplate('https://github.com/search?q=react&utm_source=google&utm_medium=cpc&fbclid=abc123&gclid=xyz');
    expect(result).not.toBeNull();
    expect(result.template).toBe('https://github.com/search?q=%s');
  });

  test('strips the full tracking list but keeps other params', () => {
    const result = inferSearchTemplate('https://example.com/search?q=tea&utm_campaign=sale&msclkid=1&mc_cid=2&_ga=3&igshid=4&si=5&lang=en');
    expect(result).not.toBeNull();
    expect(result.template).toBe('https://example.com/search?q=%s&lang=en');
  });
});

describe('inferSearchTemplate - path-based search', () => {
  test('replaces the segment after /search/ with %s', () => {
    const result = inferSearchTemplate('https://example.com/search/coffee');
    expect(result).not.toBeNull();
    expect(result.template).toBe('https://example.com/search/%s');
    expect(result.queryParam).toBeNull();
  });

  test('handles /s/<term>', () => {
    const result = inferSearchTemplate('https://example.com/s/coffee');
    expect(result).not.toBeNull();
    expect(result.template).toBe('https://example.com/s/%s');
  });

  test('strips tracking params on a path-based URL too', () => {
    const result = inferSearchTemplate('https://example.com/search/coffee?utm_source=x');
    expect(result).not.toBeNull();
    expect(result.template).toBe('https://example.com/search/%s');
  });
});

describe('inferSearchTemplate - hash query', () => {
  test('handles #...?q=...', () => {
    const result = inferSearchTemplate('https://example.com/page#section?q=coffee');
    expect(result).not.toBeNull();
    expect(result.template).toBe('https://example.com/page#section?q=%s');
    expect(result.queryParam).toBe('q');
  });

  test('handles #q=... (DevDocs-style)', () => {
    const result = inferSearchTemplate('https://devdocs.io/#q=react');
    expect(result).not.toBeNull();
    expect(result.template).toBe('https://devdocs.io/#q=%s');
  });
});

describe('inferSearchTemplate - generic fallback (v9.0 behaviour kept)', () => {
  test('infers Wolfram Alpha via its i param', () => {
    const result = inferSearchTemplate('https://www.wolframalpha.com/input?i=2%2B2');
    expect(result).not.toBeNull();
    expect(result.template).toBe('https://www.wolframalpha.com/input?i=%s');
    expect(result.queryParam).toBe('i');
  });

  test('infers LinkedIn via keywords and eBay via _nkw', () => {
    expect(inferSearchTemplate('https://www.linkedin.com/search/results/all/?keywords=react').template)
      .toBe('https://www.linkedin.com/search/results/all/?keywords=%s');
    expect(inferSearchTemplate('https://www.ebay.com/sch/i.html?_nkw=shoes').template)
      .toBe('https://www.ebay.com/sch/i.html?_nkw=%s');
  });

  test('infers Unsplash /s/photos/<term>', () => {
    const result = inferSearchTemplate('https://unsplash.com/s/photos/mountains');
    expect(result).not.toBeNull();
    expect(result.template).toBe('https://unsplash.com/s/photos/%s');
  });

  test('does not treat lang/page/sort params as a search', () => {
    expect(inferSearchTemplate('https://example.com/about?lang=en')).toBeNull();
    expect(inferSearchTemplate('https://example.com/list?page=2&sort=name')).toBeNull();
  });
});

describe('inferSearchTemplate - null cases', () => {
  test('returns null for a plain homepage with no search', () => {
    expect(inferSearchTemplate('https://example.com/')).toBeNull();
    expect(inferSearchTemplate('https://example.com/about?lang=en')).toBeNull();
  });

  test('returns null for non-http URLs', () => {
    expect(inferSearchTemplate('chrome://extensions/')).toBeNull();
    expect(inferSearchTemplate('ftp://example.com/search?q=x')).toBeNull();
  });

  test('returns null for invalid input', () => {
    expect(inferSearchTemplate('')).toBeNull();
    expect(inferSearchTemplate(null)).toBeNull();
    expect(inferSearchTemplate('not a url')).toBeNull();
  });

  test('returns null when the search param is empty', () => {
    expect(inferSearchTemplate('https://example.com/search?q=')).toBeNull();
  });
});

describe('deriveSiteName', () => {
  test('known hosts use their friendly name', () => {
    expect(deriveSiteName('github.com')).toBe('GitHub Search');
    expect(deriveSiteName('www.github.com')).toBe('GitHub Search');
    expect(deriveSiteName('youtube.com')).toBe('YouTube Search');
    expect(deriveSiteName('en.wikipedia.org')).toBe('Wikipedia Search');
    expect(deriveSiteName('developer.mozilla.org')).toBe('MDN Web Docs Search');
  });

  test('unknown domains Title-Case the first label', () => {
    expect(deriveSiteName('example.com')).toBe('Example Search');
    expect(deriveSiteName('docs.example.com')).toBe('Docs Search');
  });
});

describe('existing behaviour unchanged', () => {
  test('buildSearchUrl still replaces %s', () => {
    expect(buildSearchUrl('https://github.com/search?q=%s', 'react hooks')).toBe(
      'https://github.com/search?q=react%20hooks'
    );
  });
});
