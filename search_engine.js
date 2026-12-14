// Shared fuzzy search for Custom Search Shortcuts: one engine behind the popup filter and the Command Palette, so the same query matches everywhere.
function normalizeText(value) {
  return String(value || '').toLowerCase().trim().replace(/\s+/g, ' ');
}

// Scores one query word against one text field. Exact match wins, then prefix, word start, substring, then a subsequence fallback. Returns -1 for no match.
function scoreWordInText(word, text) {
  if (!word || !text) return -1;
  if (text === word) return 100;
  if (text.startsWith(word)) return 80;
  if (text.split(/[^a-z0-9]+/).some((w) => w.startsWith(word))) return 60;
  if (text.includes(word)) return 40;
  let prev = -2;
  let run = 0;
  let bestRun = 0;
  let pos = 0;
  for (const ch of word) {
    const idx = text.indexOf(ch, pos);
    if (idx === -1) return -1;
    if (idx === prev + 1) run += 1; else run = 1;
    bestRun = Math.max(bestRun, run);
    prev = idx;
    pos = idx + 1;
  }
  return 15 + bestRun * 2;
}

// Scores an item's weighted fields against every query word. Every word must match at least one field, or the item scores -1.
function scoreItem(fields, queryWords) {
  let total = 0;
  for (const word of queryWords) {
    let best = -1;
    for (const f of fields) {
      const s = scoreWordInText(word, f.text);
      if (s >= 0) best = Math.max(best, s * f.weight);
    }
    if (best < 0) return -1;
    total += best;
  }
  return total;
}

// Ranks shortcuts by name (x3), alias (x3), category name (x2) and URL (x1). Empty query returns everything in original order.
function searchShortcuts(items, query, categoryMap) {
  const q = normalizeText(query);
  if (!q) return items.slice();
  const words = q.split(' ');
  const scored = [];
  items.forEach((item, index) => {
    const categoryName = (categoryMap && item.category && categoryMap[item.category]) || '';
    const fields = [
      { text: normalizeText(item.name), weight: 3 },
      { text: normalizeText(item.alias || ''), weight: 3 },
      { text: normalizeText(categoryName), weight: 2 },
      { text: normalizeText(item.url || ''), weight: 1 }
    ];
    const score = scoreItem(fields, words);
    if (score >= 0) scored.push({ item, score, index });
  });
  scored.sort((a, b) => (b.score - a.score) || (a.index - b.index));
  return scored.map((s) => s.item);
}

// Ranks palette commands by title (x3) and keywords (x2). Empty query returns everything in original order.
function searchCommands(commands, query) {
  const q = normalizeText(query);
  if (!q) return commands.slice();
  const words = q.split(' ');
  const scored = [];
  commands.forEach((cmd, index) => {
    const fields = [
      { text: normalizeText(cmd.title), weight: 3 },
      { text: normalizeText((cmd.keywords || []).join(' ')), weight: 2 }
    ];
    const score = scoreItem(fields, words);
    if (score >= 0) scored.push({ item: cmd, score, index });
  });
  scored.sort((a, b) => (b.score - a.score) || (a.index - b.index));
  return scored.map((s) => s.item);
}

// Orders shortcuts for the palette's empty-query suggestions, following the popup sort setting: default (favorites first, then saved order), recent (last used first), or most-used (use count first). Ties keep saved order; unused shortcuts go last in recent and most-used.
function orderShortcutsForPalette(items, sortMode, usageMap, favorites) {
  const list = (items || []).map((item, index) => ({ item, index }));
  const usage = usageMap || {};
  if (sortMode === 'recent') {
    list.sort((a, b) => {
      const la = (usage[a.item.id] && usage[a.item.id].lastUsed) || 0;
      const lb = (usage[b.item.id] && usage[b.item.id].lastUsed) || 0;
      return (lb - la) || (a.index - b.index);
    });
  } else if (sortMode === 'most-used') {
    list.sort((a, b) => {
      const ca = (usage[a.item.id] && usage[a.item.id].useCount) || 0;
      const cb = (usage[b.item.id] && usage[b.item.id].useCount) || 0;
      return (cb - ca) || (a.index - b.index);
    });
  } else {
    const favSet = new Set(favorites || []);
    list.sort((a, b) => {
      const fa = favSet.has(a.item.id) ? 0 : 1;
      const fb = favSet.has(b.item.id) ? 0 : 1;
      return (fa - fb) || (a.index - b.index);
    });
  }
  return list.map((entry) => entry.item);
}

if (typeof module !== 'undefined') {
  module.exports = { normalizeText, scoreWordInText, scoreItem, searchShortcuts, searchCommands, orderShortcutsForPalette };
}
