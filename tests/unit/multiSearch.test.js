const {
  getMultiSearchTargets,
  getPageContext,
  MULTI_SEARCH_PREFIX,
  MULTI_SEARCH_MAX_TABS
} = require('../../background.js');

const URLS = [
  { id: 'u1', name: 'GitHub', url: 'https://github.com/search?q=%s', category: 'dev' },
  { id: 'u2', name: 'MDN', url: 'https://developer.mozilla.org/search?q=%s', category: 'dev' },
  { id: 'u3', name: 'YouTube', url: 'https://youtube.com/results?search_query=%s', category: 'media' },
  { id: 'p1', name: 'NPM', url: 'https://www.npmjs.com/search?q=%s', category: 'dev', source: 'preset' },
  { id: 'u4', name: 'Google', url: 'https://www.google.com/search?q=%s' }
];

describe('getMultiSearchTargets', () => {
  test('returns all non-preset URLs of the category, in order', () => {
    expect(getMultiSearchTargets(URLS, 'dev').map(u => u.id)).toEqual(['u1', 'u2']);
  });

  test('excludes presets', () => {
    expect(getMultiSearchTargets(URLS, 'dev').some(u => u.source === 'preset')).toBe(false);
  });

  test('returns empty array for unknown / empty category', () => {
    expect(getMultiSearchTargets(URLS, 'nope')).toEqual([]);
    expect(getMultiSearchTargets(URLS, '')).toEqual([]);
    expect(getMultiSearchTargets(URLS, undefined)).toEqual([]);
  });

  test('does not match uncategorized URLs', () => {
    expect(getMultiSearchTargets(URLS, undefined).some(u => u.id === 'u4')).toBe(false);
  });

  test('handles missing url list', () => {
    expect(getMultiSearchTargets(undefined, 'dev')).toEqual([]);
  });

  test('caps the result at MULTI_SEARCH_MAX_TABS by default', () => {
    const many = Array.from({ length: MULTI_SEARCH_MAX_TABS + 5 }, (_, i) => ({ id: `m${i}`, name: `M${i}`, url: 'https://x/%s', category: 'c' }));
    const targets = getMultiSearchTargets(many, 'c');
    expect(targets).toHaveLength(MULTI_SEARCH_MAX_TABS);
    expect(targets[0].id).toBe('m0');
  });

  test('respects a custom limit', () => {
    expect(getMultiSearchTargets(URLS, 'dev', 1).map(u => u.id)).toEqual(['u1']);
  });

  test('ignores invalid limits and uses the default', () => {
    expect(getMultiSearchTargets(URLS, 'dev', 0)).toHaveLength(2);
    expect(getMultiSearchTargets(URLS, 'dev', -3)).toHaveLength(2);
  });
});

describe('getPageContext', () => {
  test('extracts url and title from a tab', () => {
    expect(getPageContext({ url: 'https://a.com/', title: 'A', index: 2 })).toEqual({ url: 'https://a.com/', title: 'A' });
  });

  test('returns empty values for a missing tab', () => {
    expect(getPageContext(undefined)).toEqual({ url: '', title: '' });
    expect(getPageContext({})).toEqual({ url: '', title: '' });
  });
});

describe('multi-search menu id', () => {
  test('prefix cannot collide with the "<urlId>|<envId>" format of URL menu items', () => {
    expect(MULTI_SEARCH_PREFIX).toBe('searchAll|');
    expect(`${MULTI_SEARCH_PREFIX}dev`.startsWith('custom-search-')).toBe(false);
  });
});
