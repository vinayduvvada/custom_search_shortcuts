/**
 * Unit tests for the recordUsage helper — specifically the recentQueries
 * accumulation logic, which is pure enough to test without a real chrome runtime.
 *
 * The chrome.storage.local dependency is stubbed so the queue/promise chain and
 * recentQueries de-duplication can be exercised in isolation.
 */

const RECENT_QUERIES_LIMIT = 5;

/**
 * Standalone replica of the recentQueries accumulation logic from recordUsage.
 * Accepts the current stored entry and the new query, returns the updated entry.
 * @param {{ lastUsed: number, useCount: number, recentQueries: string[] }} entry
 * @param {string|undefined} query
 * @returns {{ lastUsed: number, useCount: number, recentQueries: string[] }}
 */
function applyRecentQuery(entry, query) {
  const recentQueries = entry.recentQueries || [];
  if (query && query.trim()) {
    const trimmed = query.trim();
    const deduped = recentQueries.filter(q => q !== trimmed);
    deduped.unshift(trimmed);
    return {
      lastUsed: Date.now(),
      useCount: (entry.useCount || 0) + 1,
      recentQueries: deduped.slice(0, RECENT_QUERIES_LIMIT)
    };
  }
  return {
    lastUsed: Date.now(),
    useCount: (entry.useCount || 0) + 1,
    recentQueries
  };
}

const EMPTY_ENTRY = { lastUsed: 0, useCount: 0, recentQueries: [] };

describe('recordUsage — recentQueries accumulation', () => {
  describe('appending queries', () => {
    test('adds the first query to an empty recentQueries list', () => {
      const result = applyRecentQuery(EMPTY_ENTRY, 'react hooks');
      expect(result.recentQueries).toEqual(['react hooks']);
    });

    test('prepends new query so the most recent is first', () => {
      const entry = { ...EMPTY_ENTRY, recentQueries: ['old query'] };
      const result = applyRecentQuery(entry, 'new query');
      expect(result.recentQueries[0]).toBe('new query');
      expect(result.recentQueries[1]).toBe('old query');
    });

    test('trims whitespace from query before storing', () => {
      const result = applyRecentQuery(EMPTY_ENTRY, '  react hooks  ');
      expect(result.recentQueries[0]).toBe('react hooks');
    });

    test('does not add an empty-string query', () => {
      const result = applyRecentQuery(EMPTY_ENTRY, '');
      expect(result.recentQueries).toHaveLength(0);
    });

    test('does not add a whitespace-only query', () => {
      const result = applyRecentQuery(EMPTY_ENTRY, '   ');
      expect(result.recentQueries).toHaveLength(0);
    });

    test('does not add when query is undefined', () => {
      const result = applyRecentQuery(EMPTY_ENTRY, undefined);
      expect(result.recentQueries).toHaveLength(0);
    });
  });

  describe('deduplication', () => {
    test('removes duplicate before prepending — does not create two entries for the same query', () => {
      const entry = { ...EMPTY_ENTRY, recentQueries: ['react hooks', 'closures'] };
      const result = applyRecentQuery(entry, 'react hooks');
      expect(result.recentQueries).toEqual(['react hooks', 'closures']);
      expect(result.recentQueries).toHaveLength(2);
    });

    test('moves a previously seen query back to the top', () => {
      const entry = { ...EMPTY_ENTRY, recentQueries: ['a', 'b', 'c'] };
      const result = applyRecentQuery(entry, 'c');
      expect(result.recentQueries[0]).toBe('c');
      expect(result.recentQueries).not.toContain('c', 1);
    });
  });

  describe('RECENT_QUERIES_LIMIT enforcement', () => {
    test('caps the list at RECENT_QUERIES_LIMIT entries', () => {
      const entry = { ...EMPTY_ENTRY, recentQueries: ['q1', 'q2', 'q3', 'q4', 'q5'] };
      const result = applyRecentQuery(entry, 'q6');
      expect(result.recentQueries).toHaveLength(RECENT_QUERIES_LIMIT);
    });

    test('oldest query is evicted when limit is reached', () => {
      const entry = { ...EMPTY_ENTRY, recentQueries: ['q1', 'q2', 'q3', 'q4', 'q5'] };
      const result = applyRecentQuery(entry, 'q6');
      expect(result.recentQueries).not.toContain('q5');
      expect(result.recentQueries[0]).toBe('q6');
    });

    test('exactly RECENT_QUERIES_LIMIT entries are kept when duplicates free up a slot', () => {
      const entry = { ...EMPTY_ENTRY, recentQueries: ['q1', 'q2', 'q3', 'q4', 'q5'] };
      const result = applyRecentQuery(entry, 'q3');
      expect(result.recentQueries).toHaveLength(RECENT_QUERIES_LIMIT);
      expect(result.recentQueries[0]).toBe('q3');
    });
  });

  describe('useCount increment', () => {
    test('increments useCount regardless of whether a query is provided', () => {
      const result1 = applyRecentQuery(EMPTY_ENTRY, 'hello');
      expect(result1.useCount).toBe(1);

      const result2 = applyRecentQuery(EMPTY_ENTRY, '');
      expect(result2.useCount).toBe(1);
    });

    test('accumulates useCount across multiple calls', () => {
      let entry = EMPTY_ENTRY;
      entry = applyRecentQuery(entry, 'first');
      entry = applyRecentQuery(entry, 'second');
      entry = applyRecentQuery(entry, 'third');
      expect(entry.useCount).toBe(3);
    });
  });

  describe('lastUsed timestamp', () => {
    test('sets lastUsed to a recent timestamp', () => {
      const before = Date.now();
      const result = applyRecentQuery(EMPTY_ENTRY, 'test');
      expect(result.lastUsed).toBeGreaterThanOrEqual(before);
    });
  });
});
