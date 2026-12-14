// Tests for the shared fuzzy search engine behind the popup filter and the Command Palette.
const { searchShortcuts, searchCommands, scoreWordInText, orderShortcutsForPalette } = require('../../search_engine.js');

const ITEMS = [
  { id: '1', name: 'GitHub', alias: 'gh', category: 'dev', url: 'https://github.com/search?q=%s' },
  { id: '2', name: 'Google Maps', alias: '', category: 'travel', url: 'https://google.com/maps?q=%s' },
  { id: '3', name: 'MDN Web Docs', alias: 'mdn', category: 'dev', url: 'https://developer.mozilla.org/search?q=%s' },
  { id: '4', name: 'YouTube', alias: 'yt', category: 'media', url: 'https://youtube.com/results?search_query=%s' }
];
const CATEGORIES = { dev: 'Developer', travel: 'Travel', media: 'Media' };

describe('scoreWordInText', () => {
  test('exact match scores highest', () => {
    expect(scoreWordInText('github', 'github')).toBe(100);
    expect(scoreWordInText('git', 'github')).toBe(80);
    expect(scoreWordInText('hub', 'github')).toBe(40);
  });

  test('word start beats plain substring', () => {
    expect(scoreWordInText('maps', 'google maps')).toBe(60);
    expect(scoreWordInText('aps', 'google maps')).toBe(40);
  });

  test('subsequence fallback matches, unrelated text does not', () => {
    expect(scoreWordInText('gthb', 'github') >= 0).toBe(true);
    expect(scoreWordInText('zzz', 'github')).toBe(-1);
  });
});

describe('searchShortcuts', () => {
  test('empty query returns everything in original order', () => {
    expect(searchShortcuts(ITEMS, '', CATEGORIES).map((i) => i.id)).toEqual(['1', '2', '3', '4']);
  });

  test('exact name match ranks first', () => {
    const found = searchShortcuts(ITEMS, 'github', CATEGORIES);
    expect(found[0].id).toBe('1');
  });

  test('alias matches', () => {
    expect(searchShortcuts(ITEMS, 'gh', CATEGORIES).map((i) => i.id)).toContain('1');
    expect(searchShortcuts(ITEMS, 'yt', CATEGORIES)[0].id).toBe('4');
  });

  test('category name matches', () => {
    const found = searchShortcuts(ITEMS, 'developer', CATEGORIES).map((i) => i.id);
    expect(found).toEqual(['1', '3']);
  });

  test('URL domain matches', () => {
    expect(searchShortcuts(ITEMS, 'youtube.com', CATEGORIES)[0].id).toBe('4');
  });

  test('multi-word query requires every word to match', () => {
    expect(searchShortcuts(ITEMS, 'google maps', CATEGORIES).map((i) => i.id)).toEqual(['2']);
    expect(searchShortcuts(ITEMS, 'google youtube', CATEGORIES)).toHaveLength(0);
  });

  test('prefix beats substring in ranking', () => {
    const found = searchShortcuts(ITEMS, 'git', CATEGORIES);
    expect(found[0].id).toBe('1');
  });

  test('no match returns an empty list', () => {
    expect(searchShortcuts(ITEMS, 'qqqq', CATEGORIES)).toHaveLength(0);
  });
});

describe('searchCommands', () => {
  const COMMANDS = [
    { id: 'theme', title: 'Toggle theme', keywords: ['dark', 'light'] },
    { id: 'export', title: 'Export configuration', keywords: ['backup', 'download'] }
  ];

  test('title and keyword matches both work', () => {
    expect(searchCommands(COMMANDS, 'theme')[0].id).toBe('theme');
    expect(searchCommands(COMMANDS, 'backup')[0].id).toBe('export');
  });

  test('empty query returns everything in order', () => {
    expect(searchCommands(COMMANDS, '').map((c) => c.id)).toEqual(['theme', 'export']);
  });
});

describe('orderShortcutsForPalette', () => {
  const USAGE = {
    1: { lastUsed: 100, useCount: 2 },
    3: { lastUsed: 300, useCount: 9 },
    4: { lastUsed: 200, useCount: 9 }
  };

  test('default puts favorites first, then saved order', () => {
    expect(orderShortcutsForPalette(ITEMS, 'default', USAGE, ['3', '1']).map((i) => i.id)).toEqual(['1', '3', '2', '4']);
  });

  test('recent puts last used first and unused last', () => {
    expect(orderShortcutsForPalette(ITEMS, 'recent', USAGE, []).map((i) => i.id)).toEqual(['3', '4', '1', '2']);
  });

  test('most-used puts highest use count first, ties keep saved order', () => {
    expect(orderShortcutsForPalette(ITEMS, 'most-used', USAGE, []).map((i) => i.id)).toEqual(['3', '4', '1', '2']);
  });

  test('missing usage and favorites fall back to saved order', () => {
    expect(orderShortcutsForPalette(ITEMS, 'recent', {}, []).map((i) => i.id)).toEqual(['1', '2', '3', '4']);
    expect(orderShortcutsForPalette(ITEMS, 'unknown-mode', null, null).map((i) => i.id)).toEqual(['1', '2', '3', '4']);
  });
});
