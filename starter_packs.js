/**
 * Starter packs for Custom Search Shortcuts.
 * Curated one-click bundles of presets from PRESET_CATALOG, so a new user
 * gets a useful set of searches without adding presets one by one.
 * Loaded by the options page (<script>) before options.js, and by Jest (require).
 * Local-only: no network calls, no new permissions.
 */

const STARTER_PACKS = [
  {
    id: 'developer',
    name: 'Developer',
    icon: '💻',
    blurb: 'Code, docs and packages: search GitHub, Stack Overflow and MDN in one click.',
    presetNames: ['GitHub', 'Stack Overflow', 'MDN Web Docs', 'npm', 'PyPI', 'Can I Use']
  },
  {
    id: 'ai-research',
    name: 'AI Research',
    icon: '🤖',
    blurb: 'Ask AI and check the facts: ChatGPT, Perplexity, Wikipedia and more.',
    presetNames: ['ChatGPT', 'Perplexity', 'Wikipedia', 'Wolfram Alpha', 'Google']
  },
  {
    id: 'shopping-everyday',
    name: 'Shopping & Everyday',
    icon: '🛒',
    blurb: 'Everyday searches: shops, maps and videos, ready to go.',
    presetNames: ['Amazon', 'eBay', 'Google Maps', 'YouTube', 'Google']
  },
  {
    id: 'social-media',
    name: 'Social & Media',
    icon: '🎬',
    blurb: 'Keep up with video and social: YouTube, Reddit, X and LinkedIn.',
    presetNames: ['YouTube', 'Reddit', 'X (Twitter)', 'LinkedIn']
  }
];

/**
 * Returns the pack with the given id, or null when there is none.
 * @param {string} packId
 * @returns {object|null}
 */
function getStarterPack(packId) {
  if (!packId) return null;
  return STARTER_PACKS.find(p => p.id === packId) || null;
}

/**
 * Returns the PRESET_CATALOG entries for a pack, in pack order.
 * Names not found in the catalog are skipped.
 * @param {string} packId
 * @param {Array} catalog - PRESET_CATALOG entries ({name, url, category}).
 * @returns {Array}
 */
function getPackPresets(packId, catalog) {
  const pack = getStarterPack(packId);
  if (!pack || !Array.isArray(catalog)) return [];
  const byName = new Map(catalog.map(p => [p.name, p]));
  const presets = [];
  for (const name of pack.presetNames) {
    if (byName.has(name)) presets.push(byName.get(name));
  }
  return presets;
}

function normalizeExistingUrls(existingUrls) {
  const urls = new Set();
  if (!Array.isArray(existingUrls)) return urls;
  for (const entry of existingUrls) {
    if (typeof entry === 'string') urls.add(entry);
    else if (entry && typeof entry.url === 'string') urls.add(entry.url);
  }
  return urls;
}

/**
 * Builds the items to add for a pack, skipping presets already saved.
 * @param {string} packId
 * @param {Array} catalog - PRESET_CATALOG entries.
 * @param {Array} existingUrls - Saved URLs (strings or {url} objects).
 * @returns {{ items: Array, skipped: Array }} items use the same shape as
 *   existing preset adds ({name, url, source: 'preset', presetCategory});
 *   skipped lists the names already present, by exact URL match.
 */
function buildPackItems(packId, catalog, existingUrls) {
  const existing = normalizeExistingUrls(existingUrls);
  const items = [];
  const skipped = [];
  const seen = new Set(existing);
  for (const preset of getPackPresets(packId, catalog)) {
    if (seen.has(preset.url)) { skipped.push(preset.name); continue; }
    seen.add(preset.url);
    items.push({ name: preset.name, url: preset.url, source: 'preset', presetCategory: preset.category });
  }
  return { items, skipped };
}

if (typeof module !== 'undefined') {
  module.exports = { STARTER_PACKS, getStarterPack, getPackPresets, buildPackItems };
}
