/**
 * Jest tests for Starter Packs (starter_packs.js).
 * The catalog used here mirrors the names in options.js PRESET_CATALOG;
 * the helpers only depend on name/url/category, so a small stand-in
 * catalog is enough to test ordering, skipping and empty-pack behaviour.
 */
const { STARTER_PACKS, getStarterPack, getPackPresets, buildPackItems } = require('../../starter_packs.js');

const CATALOG = [
  { name: 'Google', url: 'https://www.google.com/search?q=%s', icon: '🔍', category: 'General Search' },
  { name: 'GitHub', url: 'https://github.com/search?q=%s', icon: '🐙', category: 'Developer' },
  { name: 'Stack Overflow', url: 'https://stackoverflow.com/search?q=%s', icon: '📚', category: 'Developer' },
  { name: 'MDN Web Docs', url: 'https://developer.mozilla.org/en-US/search?q=%s', icon: '📖', category: 'Developer' },
  { name: 'npm', url: 'https://www.npmjs.com/search?q=%s', icon: '📦', category: 'Developer' },
  { name: 'PyPI', url: 'https://pypi.org/search/?q=%s', icon: '🐍', category: 'Developer' },
  { name: 'Can I Use', url: 'https://caniuse.com/?search=%s', icon: '✅', category: 'Developer' },
  { name: 'ChatGPT', url: 'https://chatgpt.com/?q=%s', icon: '🤖', category: 'AI & Reference' },
  { name: 'Perplexity', url: 'https://www.perplexity.ai/search?q=%s', icon: '🧠', category: 'AI & Reference' },
  { name: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Special:Search/%s', icon: '🌐', category: 'AI & Reference' },
  { name: 'Wolfram Alpha', url: 'https://www.wolframalpha.com/input?i=%s', icon: '🔬', category: 'AI & Reference' },
  { name: 'Amazon', url: 'https://www.amazon.com/s?k=%s', icon: '🛒', category: 'Shopping & Maps' },
  { name: 'eBay', url: 'https://www.ebay.com/sch/i.html?_nkw=%s', icon: '🏷️', category: 'Shopping & Maps' },
  { name: 'Google Maps', url: 'https://www.google.com/maps/search/%s', icon: '🗺️', category: 'Shopping & Maps' },
  { name: 'YouTube', url: 'https://www.youtube.com/results?search_query=%s', icon: '🎬', category: 'Social & Media' },
  { name: 'Reddit', url: 'https://www.reddit.com/search/?q=%s', icon: '🟠', category: 'Social & Media' },
  { name: 'X (Twitter)', url: 'https://x.com/search?q=%s', icon: '🐦', category: 'Social & Media' },
  { name: 'LinkedIn', url: 'https://www.linkedin.com/search/results/all/?keywords=%s', icon: '💼', category: 'Social & Media' }
];

describe('STARTER_PACKS', () => {
  test('has exactly 4 packs with the expected ids', () => {
    expect(STARTER_PACKS.map(p => p.id)).toEqual([
      'developer', 'ai-research', 'shopping-everyday', 'social-media'
    ]);
  });

  test('every pack has a name, icon, blurb and preset names', () => {
    for (const pack of STARTER_PACKS) {
      expect(pack.name).toBeTruthy();
      expect(pack.icon).toBeTruthy();
      expect(pack.blurb).toBeTruthy();
      expect(pack.presetNames.length).toBeGreaterThan(0);
    }
  });

  test('every preset name in every pack exists in the catalog', () => {
    const names = new Set(CATALOG.map(p => p.name));
    for (const pack of STARTER_PACKS) {
      for (const name of pack.presetNames) {
        expect(names.has(name)).toBe(true);
      }
    }
  });

  test('getStarterPack returns the pack, or null for an unknown id', () => {
    expect(getStarterPack('developer').name).toBe('Developer');
    expect(getStarterPack('nope')).toBeNull();
    expect(getStarterPack('')).toBeNull();
  });
});

describe('getPackPresets', () => {
  test('returns only catalog entries, in pack order', () => {
    const presets = getPackPresets('developer', CATALOG);
    expect(presets.map(p => p.name)).toEqual([
      'GitHub', 'Stack Overflow', 'MDN Web Docs', 'npm', 'PyPI', 'Can I Use'
    ]);
  });

  test('shopping pack keeps pack order even though the catalog order differs', () => {
    const presets = getPackPresets('shopping-everyday', CATALOG);
    expect(presets.map(p => p.name)).toEqual([
      'Amazon', 'eBay', 'Google Maps', 'YouTube', 'Google'
    ]);
  });

  test('skips names not found in the catalog', () => {
    const presets = getPackPresets('developer', CATALOG.filter(p => p.name !== 'npm'));
    expect(presets.map(p => p.name)).not.toContain('npm');
    expect(presets.length).toBe(5);
  });

  test('empty or unknown pack id returns an empty array', () => {
    expect(getPackPresets('nope', CATALOG)).toEqual([]);
    expect(getPackPresets('', CATALOG)).toEqual([]);
    expect(getPackPresets('developer', null)).toEqual([]);
  });
});

describe('buildPackItems', () => {
  test('returns all pack items with the preset-add shape when nothing is saved', () => {
    const { items, skipped } = buildPackItems('social-media', CATALOG, []);
    expect(items).toEqual([
      { name: 'YouTube', url: 'https://www.youtube.com/results?search_query=%s', source: 'preset', presetCategory: 'Social & Media' },
      { name: 'Reddit', url: 'https://www.reddit.com/search/?q=%s', source: 'preset', presetCategory: 'Social & Media' },
      { name: 'X (Twitter)', url: 'https://x.com/search?q=%s', source: 'preset', presetCategory: 'Social & Media' },
      { name: 'LinkedIn', url: 'https://www.linkedin.com/search/results/all/?keywords=%s', source: 'preset', presetCategory: 'Social & Media' }
    ]);
    expect(skipped).toEqual([]);
  });

  test('skips already-added URLs and lists them in skipped', () => {
    const existing = [
      'https://github.com/search?q=%s',
      { url: 'https://pypi.org/search/?q=%s' }
    ];
    const { items, skipped } = buildPackItems('developer', CATALOG, existing);
    expect(items.map(i => i.name)).toEqual(['Stack Overflow', 'MDN Web Docs', 'npm', 'Can I Use']);
    expect(skipped).toEqual(['GitHub', 'PyPI']);
  });

  test('returns empty items when the whole pack is already added', () => {
    const existing = getPackPresets('ai-research', CATALOG).map(p => p.url);
    const { items, skipped } = buildPackItems('ai-research', CATALOG, existing);
    expect(items).toEqual([]);
    expect(skipped).toEqual(['ChatGPT', 'Perplexity', 'Wikipedia', 'Wolfram Alpha', 'Google']);
  });

  test('empty or unknown pack id returns empty items and skipped', () => {
    expect(buildPackItems('nope', CATALOG, [])).toEqual({ items: [], skipped: [] });
    expect(buildPackItems('', CATALOG, [])).toEqual({ items: [], skipped: [] });
  });
});
