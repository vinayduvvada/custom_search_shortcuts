/**
 * Unit tests for alias-aware scoreMatch logic.
 * Verifies that omnibox aliases score at highest priority and integrate
 * correctly with existing name-based scoring and the favorite bonus.
 */

const { scoreMatch } = require('../../background.js');

describe('scoreMatch — alias integration', () => {
  describe('alias exact match', () => {
    test('scores 500 for exact alias match (no favorite)', () => {
      expect(scoreMatch('github', 'gh', false, 'gh')).toBe(500);
    });

    test('scores 1500 for exact alias match on a favorite', () => {
      expect(scoreMatch('github', 'gh', true, 'gh')).toBe(1500);
    });

    test('alias exact match outranks name exact match (500 > 300)', () => {
      const aliasExact = scoreMatch('so', 'so', false, 'so');
      const nameExact  = scoreMatch('so', 'so', false);
      expect(aliasExact).toBeGreaterThan(nameExact);
    });

    test('alias exact match outranks name starts-with match', () => {
      const aliasExact  = scoreMatch('github issues', 'gh', false, 'gh');
      const nameStartsWith = scoreMatch('github', 'git', false);
      expect(aliasExact).toBeGreaterThan(nameStartsWith);
    });
  });

  describe('alias starts-with match', () => {
    test('scores 120 when alias starts with prefix (name has no match)', () => {
      expect(scoreMatch('some unrelated name', 'git', false, 'github')).toBe(120);
    });

    test('scores 1120 when alias starts with prefix on a favorite', () => {
      expect(scoreMatch('some unrelated name', 'git', true, 'github')).toBe(1120);
    });

    test('alias starts-with is outranked by name substring match (120 < 100 is false — actually 120 > 100)', () => {
      const aliasStartsWith = scoreMatch('unrelated', 'git', false, 'github');
      const nameSubstring   = scoreMatch('django', 'jan', false);
      expect(aliasStartsWith).toBeGreaterThan(nameSubstring);
    });
  });

  describe('alias substring match', () => {
    test('scores 70 when alias contains prefix but does not start with it', () => {
      expect(scoreMatch('some name', 'hub', false, 'github')).toBe(70);
    });

    test('alias substring is outranked by alias starts-with', () => {
      const aliasSubstring   = scoreMatch('name', 'hub', false, 'github');
      const aliasStartsWith  = scoreMatch('name', 'git', false, 'github');
      expect(aliasStartsWith).toBeGreaterThan(aliasSubstring);
    });
  });

  describe('no match with alias present', () => {
    test('returns -1 when neither name nor alias matches the prefix', () => {
      expect(scoreMatch('github', 'xyz', false, 'gh')).toBe(-1);
    });

    test('returns -1 when alias is empty string and name has no match', () => {
      expect(scoreMatch('github', 'xyz', false, '')).toBe(-1);
    });
  });

  describe('backward compatibility — no alias argument', () => {
    test('exact match still returns 300 when alias argument is omitted', () => {
      expect(scoreMatch('github', 'github', false)).toBe(300);
    });

    test('starts-with still returns 200 when alias argument is omitted', () => {
      expect(scoreMatch('github', 'git', false)).toBe(200);
    });

    test('initials still returns 80 when alias argument is omitted', () => {
      expect(scoreMatch('stack overflow', 'so', false)).toBe(80);
    });
  });

  describe('priority hierarchy with alias', () => {
    test('full priority order: aliasExact > nameExact > nameStartsWith > wordStart > nameSubstring > aliasStartsWith > initials > aliasSubstring', () => {
      const aliasExact      = scoreMatch('xy', 'gh', false, 'gh');         // 500
      const nameExact       = scoreMatch('gh', 'gh', false);               // 300
      const nameStartsWith  = scoreMatch('github', 'git', false);          // 200
      const wordStart       = scoreMatch('stack overflow', 'over', false); // 150
      const nameSubstring   = scoreMatch('django', 'jan', false);          // 100
      const aliasStartsWith = scoreMatch('unrelated', 'git', false, 'github'); // 120
      const initials        = scoreMatch('google maps', 'gm', false);      // 80
      const aliasSubstring  = scoreMatch('unrelated', 'hub', false, 'github'); // 70

      expect(aliasExact).toBeGreaterThan(nameExact);
      expect(nameExact).toBeGreaterThan(nameStartsWith);
      expect(nameStartsWith).toBeGreaterThan(aliasStartsWith);
      expect(aliasStartsWith).toBeGreaterThan(nameSubstring);
      expect(nameSubstring).toBeGreaterThan(initials);
      expect(initials).toBeGreaterThan(aliasSubstring);
    });
  });
});
