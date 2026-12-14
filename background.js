if (typeof importScripts === 'function') {
  importScripts('url_builder.js');
} else if (typeof module !== 'undefined') {
  Object.assign(globalThis, require('./url_builder.js'));
}

const MULTI_SEARCH_PREFIX = 'searchAll|';
const MULTI_SEARCH_MAX_TABS = 10;

// Preset URL to category mapping (for grouping presets in context menu)
const PRESET_CATEGORY_MAP = {
  'https://www.google.com/search?q=%s': 'General Search',
  'https://www.bing.com/search?q=%s': 'General Search',
  'https://duckduckgo.com/?q=%s': 'General Search',
  'https://search.brave.com/search?q=%s': 'General Search',
  'https://www.ecosia.org/search?q=%s': 'General Search',
  'https://github.com/search?q=%s': 'Developer',
  'https://github.com/search?q=%s&type=code': 'Developer',
  'https://stackoverflow.com/search?q=%s': 'Developer',
  'https://developer.mozilla.org/en-US/search?q=%s': 'Developer',
  'https://www.npmjs.com/search?q=%s': 'Developer',
  'https://pypi.org/search/?q=%s': 'Developer',
  'https://crates.io/search?q=%s': 'Developer',
  'https://search.maven.org/search?q=%s': 'Developer',
  'https://caniuse.com/?search=%s': 'Developer',
  'https://devdocs.io/#q=%s': 'Developer',
  'https://gitlab.com/search?search=%s': 'Developer',
  'https://chatgpt.com/?q=%s': 'AI & Reference',
  'https://www.perplexity.ai/search?q=%s': 'AI & Reference',
  'https://www.wolframalpha.com/input?i=%s': 'AI & Reference',
  'https://en.wikipedia.org/wiki/Special:Search/%s': 'AI & Reference',
  'https://www.youtube.com/results?search_query=%s': 'Social & Media',
  'https://www.reddit.com/search/?q=%s': 'Social & Media',
  'https://x.com/search?q=%s': 'Social & Media',
  'https://www.linkedin.com/search/results/all/?keywords=%s': 'Social & Media',
  'https://dribbble.com/search/%s': 'Design',
  'https://unsplash.com/s/photos/%s': 'Design',
  'https://fonts.google.com/?query=%s': 'Design',
  'https://www.figma.com/community/search?resource_type=mixed&sort_by=relevancy&query=%s': 'Design',
  'https://hub.docker.com/search?q=%s': 'Cloud & DevOps',
  'https://docs.aws.amazon.com/search/doc-search.html#facet_doc_product=&facet_doc_guide=&this_doc_guide=&doc_locale=en_us#702702702702702702&q=%s': 'Cloud & DevOps',
  'https://registry.terraform.io/search?q=%s': 'Cloud & DevOps',
  'https://www.amazon.com/s?k=%s': 'Shopping & Maps',
  'https://www.google.com/maps/search/%s': 'Shopping & Maps',
  'https://www.ebay.com/sch/i.html?_nkw=%s': 'Shopping & Maps'
};

// Create a parent menu item on installation
if (typeof chrome !== 'undefined') {
  chrome.runtime.onInstalled.addListener(() => {
    createParentMenu();
    loadMenuItems();
  });
}

function createParentMenu() {
    chrome.contextMenus.create({
        id: 'customSearchParent',
        title: 'Custom Search',
        contexts: ['selection']
    });
}

// Function to load menu items from storage
function loadMenuItems() {
  chrome.storage.sync.get({ urls: [], variables: [], environments: [], categories: [], favorites: [], settings: {} }, (data) => {
    chrome.contextMenus.removeAll(() => {
      createParentMenu();
      const { urls, environments, categories, favorites, settings } = data;
      const favSet = new Set(favorites || []);
      const DEFAULT_ORDER = ['favorites', 'presets', 'urls', 'categories'];
      const contextMenuOrder = (settings && settings.contextMenuOrder) || DEFAULT_ORDER;

      if (urls && urls.length > 0) {
        const categoryMap = {};
        categories.forEach(cat => { categoryMap[cat.id] = `cat_${cat.id}`; });

        // Helper to add a URL menu item under a given parent
        const addUrlMenu = (urlItem, parentMenuId, idSuffix) => {
          const suffix = idSuffix || '';
          const hasVariablesInUrl = hasUserVariables(urlItem.url);
          const hasEnvironments = environments && environments.length > 0;
          const shouldShowEnvironments = hasVariablesInUrl && hasEnvironments;
          const urlMenuId = shouldShowEnvironments ? `parent_${urlItem.id}${suffix}` : `${urlItem.id}|NO_ENV${suffix}`;

          chrome.contextMenus.create({
            id: urlMenuId,
            title: urlItem.name,
            contexts: ['selection'],
            parentId: parentMenuId
          });

          if (shouldShowEnvironments) {
            environments.forEach(env => {
              chrome.contextMenus.create({
                id: `${urlItem.id}|${env.id}${suffix}`,
                title: env.name,
                contexts: ['selection'],
                parentId: urlMenuId
              });
            });
          }
        };

        // Prepare section data
        const presetUrls = urls.filter(u => u.source === 'preset');
        const nonPresetUrls = urls.filter(u => u.source !== 'preset');
        const favUrls = nonPresetUrls.filter(u => favSet.has(u.id));
        const nonFavUrls = nonPresetUrls.filter(u => !favSet.has(u.id));
        const uncategorizedUrls = nonFavUrls.filter(u => !u.category || !categoryMap[u.category]);
        const usedCategories = categories.filter(cat => nonPresetUrls.some(u => u.category === cat.id));

        // Render sections in user-defined order
        let sectionsRendered = 0;

        const renderSection = {
          favorites: () => {
            if (favUrls.length === 0) return;
            if (sectionsRendered > 0) {
              chrome.contextMenus.create({
                id: 'separator-favorites',
                type: 'separator',
                contexts: ['selection'],
                parentId: 'customSearchParent'
              });
            }
            favUrls.forEach(urlItem => addUrlMenu(urlItem, 'customSearchParent'));
            sectionsRendered++;
          },
          presets: () => {
            if (presetUrls.length === 0) return;
            if (sectionsRendered > 0) {
              chrome.contextMenus.create({
                id: 'separator-presets',
                type: 'separator',
                contexts: ['selection'],
                parentId: 'customSearchParent'
              });
            }
            chrome.contextMenus.create({
              id: 'preset-submenu',
              title: '📚 Presets',
              contexts: ['selection'],
              parentId: 'customSearchParent'
            });
            const presetMenuLayout = (settings && settings.presetMenuLayout) || 'flat';
            if (presetMenuLayout === 'grouped') {
              const presetGroups = {};
              presetUrls.forEach(urlItem => {
                const cat = urlItem.presetCategory || PRESET_CATEGORY_MAP[urlItem.url] || 'Other';
                if (!presetGroups[cat]) presetGroups[cat] = [];
                presetGroups[cat].push(urlItem);
              });
              Object.keys(presetGroups).forEach(cat => {
                const groupId = `preset-group-${cat.replace(/[^a-zA-Z0-9]/g, '_')}`;
                chrome.contextMenus.create({
                  id: groupId,
                  title: cat,
                  contexts: ['selection'],
                  parentId: 'preset-submenu'
                });
                presetGroups[cat].forEach(urlItem => {
                  const suffix = favSet.has(urlItem.id) ? '_preset' : '';
                  addUrlMenu(urlItem, groupId, suffix);
                });
              });
            } else {
              presetUrls.forEach(urlItem => {
                const suffix = favSet.has(urlItem.id) ? '_preset' : '';
                addUrlMenu(urlItem, 'preset-submenu', suffix);
              });
            }
            sectionsRendered++;
          },
          urls: () => {
            if (uncategorizedUrls.length === 0) return;
            if (sectionsRendered > 0) {
              chrome.contextMenus.create({
                id: 'separator-urls',
                type: 'separator',
                contexts: ['selection'],
                parentId: 'customSearchParent'
              });
            }
            uncategorizedUrls.forEach(urlItem => addUrlMenu(urlItem, 'customSearchParent'));
            sectionsRendered++;
          },
          categories: () => {
            if (usedCategories.length === 0) return;
            if (sectionsRendered > 0) {
              chrome.contextMenus.create({
                id: 'separator-categories',
                type: 'separator',
                contexts: ['selection'],
                parentId: 'customSearchParent'
              });
            }
            usedCategories.forEach(cat => {
              const icon = cat.icon || '📁';
              chrome.contextMenus.create({
                id: categoryMap[cat.id],
                title: `${icon} ${cat.name}`,
                contexts: ['selection'],
                parentId: 'customSearchParent'
              });
              const catUrls = nonPresetUrls.filter(u => u.category === cat.id);
              if (catUrls.length > 1) {
                const count = Math.min(catUrls.length, MULTI_SEARCH_MAX_TABS);
                chrome.contextMenus.create({
                  id: `${MULTI_SEARCH_PREFIX}${cat.id}`,
                  title: `🔎 Search all (${count})`,
                  contexts: ['selection'],
                  parentId: categoryMap[cat.id]
                });
                chrome.contextMenus.create({
                  id: `separator-searchAll-${cat.id}`,
                  type: 'separator',
                  contexts: ['selection'],
                  parentId: categoryMap[cat.id]
                });
              }
              catUrls.forEach(urlItem => {
                const suffix = favSet.has(urlItem.id) ? '_cat' : '';
                addUrlMenu(urlItem, categoryMap[cat.id], suffix);
              });
            });
            sectionsRendered++;
          }
        };

        contextMenuOrder.forEach(sectionKey => {
          if (renderSection[sectionKey]) renderSection[sectionKey]();
        });
      }

      // Management options (always at the bottom)
      if (urls && urls.length > 0) {
        chrome.contextMenus.create({
          id: 'separator',
          type: 'separator',
          contexts: ['selection'],
          parentId: 'customSearchParent'
        });
      }

      chrome.contextMenus.create({
        id: 'manage',
        title: 'Manage Custom Searches',
        contexts: ['selection'],
        parentId: 'customSearchParent'
      });

      chrome.contextMenus.create({
        id: 'addCurrentUrl',
        title: 'Add Current Page to Search List',
        contexts: ['selection'],
        parentId: 'customSearchParent'
      });
    });
  });
}

// Function to substitute environment variables in a URL
function substituteEnvVars(url, envId, variables, environments) {
  return url.replace(/\{\{(.+?)\}\}/g, (match, varName) => {
    const trimmedVarName = varName.trim();
    const variable = variables.find(v => v.name === trimmedVarName);

    if (variable) {
      const env = environments.find(e => e.id === envId);
      if (env) {
        const envValue = env.values.find(v => v.key === trimmedVarName);
        if (envValue && envValue.value) {
          return envValue.value; // Use environment-specific value
        }
      }
      return variable.defaultValue || ''; // Fallback to default value
    }
    return match; // If variable is not defined, return the original placeholder
  });
}

/**
 * Builds a page context object from a chrome Tab for built-in placeholders.
 * @param {chrome.tabs.Tab} [tab]
 * @returns {{ url: string, title: string }}
 */
function getPageContext(tab) {
  return { url: (tab && tab.url) || '', title: (tab && tab.title) || '' };
}

/**
 * Returns the URLs to open for a category multi-search, capped at a tab limit.
 * Presets are excluded because they never belong to user categories.
 * @param {Array<object>} urls
 * @param {string} categoryId
 * @param {number} [limit=MULTI_SEARCH_MAX_TABS]
 * @returns {Array<object>}
 */
function getMultiSearchTargets(urls, categoryId, limit) {
  const max = typeof limit === 'number' && limit > 0 ? limit : MULTI_SEARCH_MAX_TABS;
  return (urls || [])
    .filter(u => u.source !== 'preset' && categoryId && u.category === categoryId)
    .slice(0, max);
}

/**
 * Opens a search for every shortcut in a category.
 * The first tab is focused; the rest open in the background, in order.
 * @param {string} categoryId
 * @param {string} query
 * @param {chrome.tabs.Tab} [tab] - Tab the search was launched from.
 */
function runMultiSearch(categoryId, query, tab) {
  chrome.storage.sync.get({ urls: [], variables: [], environments: [], settings: {} }, (data) => {
    const targets = getMultiSearchTargets(data.urls, categoryId);
    const pageContext = getPageContext(tab);
    const openNext = (data.settings.tabPosition || 'next') === 'next' && tab && typeof tab.index === 'number';
    targets.forEach((urlItem, i) => {
      const resolvedUrl = substituteEnvVars(urlItem.url, 'NO_ENV', data.variables, data.environments);
      const tabOpts = { url: buildSearchUrl(resolvedUrl, query, pageContext), active: i === 0 };
      if (openNext) tabOpts.index = tab.index + 1 + i;
      chrome.tabs.create(tabOpts);
      recordUsage(urlItem.id, query);
    });
  });
}

// Listen for clicks on context menu items
if (typeof chrome !== 'undefined') chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === 'manage') {
    chrome.runtime.openOptionsPage();
    return;
  }

  if (info.menuItemId === 'addCurrentUrl') {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0] &&
         !(tabs[0].url.startsWith('chrome-extension://') || tabs[0].url.startsWith('chrome://'))) {
        const tabUrl = tabs[0].url;
        const tabTitle = tabs[0].title || 'New Search';
        chrome.tabs.create({
          url: chrome.runtime.getURL('options.html') +
            '?prefillName=' + encodeURIComponent(tabTitle) +
            '&prefillUrl=' + encodeURIComponent(tabUrl)
        });
      }
    });
    return;
  }

  if (info.menuItemId.startsWith(MULTI_SEARCH_PREFIX)) {
    runMultiSearch(info.menuItemId.substring(MULTI_SEARCH_PREFIX.length), info.selectionText || '', tab);
    return;
  }

  if (info.menuItemId.startsWith('parent_')) return; // Ignore clicks on parent menu items

  const cleanedId = info.menuItemId.replace(/_(cat|preset)$/, '');
  const [urlId, envId] = cleanedId.split('|');
  if (!urlId) return;

  chrome.storage.sync.get({ urls: [], variables: [], environments: [], settings: {} }, (data) => {
    const urlItem = data.urls.find(item => item.id === urlId);
    if (urlItem) {
      const resolvedUrl = substituteEnvVars(urlItem.url, envId, data.variables, data.environments);
      const finalUrl = buildSearchUrl(resolvedUrl, info.selectionText || '', getPageContext(tab));
      const tabOpts = { url: finalUrl };
      if ((data.settings.tabPosition || 'next') === 'next' && tab && typeof tab.index === 'number') {
        tabOpts.index = tab.index + 1;
      }
      chrome.tabs.create(tabOpts);
      recordUsage(urlId, info.selectionText);
    }
  });
});

/**
 * Records a search usage event for a URL into chrome.storage.local.
 * Stores { lastUsed: timestamp, useCount: number, recentQueries: string[] } keyed by urlId.
 * @param {string} urlId
 * @param {string} [query] - Optional search query to record in recent history.
 */
// Serializes read-modify-write per URL so rapid recordUsage calls don't clobber each other.
const _usageQueues = {};
const RECENT_QUERIES_LIMIT = 5;

function recordUsage(urlId, query) {
  if (!urlId) return;
  const key = `usage_${urlId}`;
  const prev = _usageQueues[key] || Promise.resolve();
  const next = prev.then(() => {
    return new Promise((resolve) => {
      chrome.storage.local.get({ [key]: { lastUsed: 0, useCount: 0, recentQueries: [] } }, (data) => {
        const entry = data[key];
        const recentQueries = entry.recentQueries || [];
        if (query && query.trim()) {
          const trimmed = query.trim();
          const deduped = recentQueries.filter(q => q !== trimmed);
          deduped.unshift(trimmed);
          entry.recentQueries = deduped.slice(0, RECENT_QUERIES_LIMIT);
        } else {
          entry.recentQueries = recentQueries;
        }
        chrome.storage.local.set({
          [key]: { lastUsed: Date.now(), useCount: (entry.useCount || 0) + 1, recentQueries: entry.recentQueries }
        }, resolve);
      });
    });
  }).finally(() => {
    if (_usageQueues[key] === next) delete _usageQueues[key];
  });
  _usageQueues[key] = next;
  return next;
}

// Listen for changes in storage to update menu items
if (typeof chrome !== 'undefined') {
  chrome.storage.onChanged.addListener((changes, namespace) => {
    if (namespace === 'sync' && (changes.urls || changes.variables || changes.environments || changes.categories || changes.favorites || changes.settings)) {
      loadMenuItems();
    }
  });
}

// --- Keyboard Shortcut and Palette Handler ---
// Resolves a shortcut URL in the chosen environment (default variable values when none) and opens it next to the current tab when the setting says so.
function openShortcutSearch(urlId, query, senderTab, envId) {
  chrome.storage.sync.get({ urls: [], variables: [], environments: [], settings: {} }, (data) => {
    const urlItem = data.urls.find(item => item.id === urlId);
    if (!urlItem) return;
    const resolvedUrl = substituteEnvVars(urlItem.url, envId || 'NO_ENV', data.variables, data.environments);
    const finalUrl = buildSearchUrl(resolvedUrl, query, getPageContext(senderTab));
    const tabOpts = { url: finalUrl };
    if (senderTab && (data.settings.tabPosition || 'next') === 'next') {
      tabOpts.index = senderTab.index + 1;
    }
    chrome.tabs.create(tabOpts);
    recordUsage(urlId, query);
  });
}

if (typeof chrome !== 'undefined') chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'RECORD_USAGE') {
    recordUsage(message.urlId, message.query);
    return;
  }
  if (message.type === 'KEYBOARD_SHORTCUT_SEARCH') {
    openShortcutSearch(message.urlId, message.selectedText, sender.tab);
    return;
  }
  if (message.type === 'PALETTE_SEARCH') {
    openShortcutSearch(message.urlId, message.query, sender.tab, message.envId);
    return;
  }
  if (message.type === 'PALETTE_OPEN_OPTIONS') {
    const params = new URLSearchParams();
    if (message.prefillName) params.set('prefillName', message.prefillName);
    if (message.prefillUrl) params.set('prefillUrl', message.prefillUrl);
    const query = params.toString();
    chrome.tabs.create({ url: chrome.runtime.getURL('options.html') + (query ? '?' + query : '') });
  }
});

// --- Omnibox Handler (keyword: cs) ---
if (typeof chrome !== 'undefined') chrome.omnibox.onInputStarted.addListener(() => {
  chrome.omnibox.setDefaultSuggestion({
    description: 'Type to filter shortcuts — e.g. "g hello world" or just browse all'
  });
});

/**
 * Escapes special XML characters for omnibox description strings.
 * @param {string} str
 * @returns {string}
 */
function escapeOmni(str) {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/**
 * Scores a shortcut name (and optional alias) against a search prefix for ranking.
 * Higher score = better match. Returns -1 for no match.
 * @param {string} name - Shortcut name (lowercase).
 * @param {string} prefix - User typed prefix (lowercase).
 * @param {boolean} isFav - Whether the shortcut is a favorite.
 * @param {string} [alias] - Optional alias (lowercase).
 * @returns {number}
 */
function scoreMatch(name, prefix, isFav, alias) {
  const bonus = isFav ? 1000 : 0;
  // Alias exact match is the highest non-favorite signal
  if (alias && alias === prefix) return 500 + bonus;
  if (name === prefix) return 300 + bonus;         // exact name match
  if (name.startsWith(prefix)) return 200 + bonus;  // name starts-with
  // match start of any word in the name (e.g. "stack" matches "Stack Overflow")
  const words = name.split(/[\s_\-]+/);
  if (words.some(w => w.startsWith(prefix))) return 150 + bonus;
  if (name.includes(prefix)) return 100 + bonus;     // substring
  // Alias prefix/substring match
  if (alias && alias.startsWith(prefix)) return 120 + bonus;
  if (alias && alias.includes(prefix)) return 70 + bonus;
  // initials match (e.g. "so" matches "Stack Overflow")
  const initials = words.map(w => w[0]).join('');
  if (initials.startsWith(prefix)) return 80 + bonus;
  return -1;
}

/**
 * Extracts domain from a URL for display.
 * @param {string} url
 * @returns {string}
 */
function getDomainForOmni(url) {
  try { return new URL(url.replace('%s', 'x')).hostname; } catch { return ''; }
}

/**
 * Splits an omnibox shortcut token into a shortcut name and an optional environment name.
 * Example: "api@prod" -> { name: "api", envName: "prod" }.
 * @param {string} token
 * @returns {{ name: string, envName: string }}
 */
function parseShortcutToken(token) {
  const value = token || '';
  const at = value.lastIndexOf('@');
  if (at <= 0) return { name: value, envName: '' };
  return { name: value.substring(0, at), envName: value.substring(at + 1) };
}

/**
 * Splits a shortcut token on "@env" only when the suffix matches a known environment
 * (or is still being typed, i.e. a trailing "@"), so names containing "@" keep working.
 * @param {string} token
 * @param {Array<object>} environments
 * @returns {{ name: string, envName: string, env: object|null }}
 */
function splitEnvToken(token, environments) {
  const parsed = parseShortcutToken(token);
  if (parsed.name === (token || '')) return { name: parsed.name, envName: '', env: null };
  if (!parsed.envName) return { name: parsed.name, envName: '', env: null };
  const env = findEnvironmentByName(environments, parsed.envName);
  return env ? { name: parsed.name, envName: parsed.envName, env } : { name: token, envName: '', env: null };
}

/**
 * Finds an environment by name (case-insensitive): exact match first, then prefix match.
 * @param {Array<{id: string, name: string}>} environments
 * @param {string} envName
 * @returns {object|null}
 */
function findEnvironmentByName(environments, envName) {
  if (!envName || !environments || environments.length === 0) return null;
  const target = envName.toLowerCase();
  return environments.find(e => (e.name || '').toLowerCase() === target)
    || environments.find(e => (e.name || '').toLowerCase().startsWith(target))
    || null;
}

/**
 * Resolves raw omnibox input into the shortcut, query and environment to use.
 * Resolution order:
 *   1. Full shortcut name (longest first), optionally followed by "@env"
 *   2. First token as alias / exact name / name prefix / name substring, optionally "token@env"
 *   3. Fallback: whole input as query on the first favorite, a Google shortcut, or the first URL
 * @param {string} text - Raw omnibox input.
 * @param {Array<object>} urls
 * @param {Array<object>} [environments]
 * @param {Array<string>} [favorites]
 * @returns {{ urlItem: object, query: string, envId: string, fallback: boolean }|null}
 */
function resolveOmniboxInput(text, urls, environments, favorites) {
  const input = (text || '').trim();
  if (!input || !urls || urls.length === 0) return null;
  const lowerInput = input.toLowerCase();
  const envs = environments || [];

  const byNameLength = [...urls].sort((a, b) => b.name.length - a.name.length);
  for (const u of byNameLength) {
    const name = u.name.toLowerCase();
    if (!name) continue;
    if (lowerInput === name) return { urlItem: u, query: '', envId: 'NO_ENV', fallback: false };
    if (lowerInput.startsWith(name + ' ')) {
      return { urlItem: u, query: input.substring(name.length).trim(), envId: 'NO_ENV', fallback: false };
    }
    if (lowerInput.startsWith(name + '@')) {
      const match = input.substring(name.length + 1).match(/^(\S+)\s*(.*)$/);
      const env = match && findEnvironmentByName(envs, match[1]);
      if (env) return { urlItem: u, query: match[2].trim(), envId: env.id, fallback: false };
    }
  }

  const parts = input.split(/\s+/);
  const { name, env } = splitEnvToken(parts[0], envs);
  const query = parts.slice(1).join(' ');
  const findByToken = (token) => urls.find(u => u.alias && u.alias.toLowerCase() === token)
    || urls.find(u => u.name.toLowerCase() === token)
    || urls.find(u => u.name.toLowerCase().startsWith(token))
    || urls.find(u => u.name.toLowerCase().includes(token));
  // Retry without an unknown "@env" suffix so "api@qa" still resolves to the "api" shortcut
  const urlItem = findByToken(name.toLowerCase())
    || (!env && name.includes('@') ? findByToken(parseShortcutToken(name).name.toLowerCase()) : undefined);
  if (urlItem) {
    return { urlItem, query, envId: env ? env.id : 'NO_ENV', fallback: false };
  }

  const favSet = new Set(favorites || []);
  const fallbackItem = urls.find(u => favSet.has(u.id))
    || urls.find(u => u.name.toLowerCase().includes('google'))
    || urls[0];
  return { urlItem: fallbackItem, query: input, envId: 'NO_ENV', fallback: true };
}

if (typeof chrome !== 'undefined') chrome.omnibox.onInputChanged.addListener((text, suggest) => {
  chrome.storage.sync.get({ urls: [], favorites: [], categories: [], environments: [] }, (data) => {
    const input = text.trim().toLowerCase();
    const favSet = new Set(data.favorites || []);
    const catMap = {};
    (data.categories || []).forEach(c => { catMap[c.id] = c.name; });

    // Split into shortcut-filter and query parts; "name@env" targets an environment
    const parts = input.split(/\s+/);
    const { name: prefix, envName, env: targetEnv } = splitEnvToken(parts[0] || '', data.environments);
    const queryText = parts.slice(1).join(' ');
    const envSuffix = targetEnv ? '@' + envName : '';
    const envLabel = targetEnv ? ` <dim>@${escapeOmni(targetEnv.name)}</dim>` : '';

    // Score and sort all shortcuts
    let scored;
    if (!prefix) {
      // Empty input — show all shortcuts, favorites first
      scored = data.urls.map(u => ({ item: u, score: favSet.has(u.id) ? 1000 : 0 }));
    } else {
      scored = data.urls
        .map(u => ({ item: u, score: scoreMatch(u.name.toLowerCase(), prefix, favSet.has(u.id), u.alias ? u.alias.toLowerCase() : '') }))
        .filter(s => s.score >= 0);
    }
    scored.sort((a, b) => b.score - a.score);

    // Update the default suggestion
    const total = scored.length;
    if (total > 0) {
      const topName = escapeOmni(scored[0].item.name);
      const hint = queryText
        ? `<match>${topName}</match> — "${escapeOmni(queryText)}"  <dim>(${total} match${total > 1 ? 'es' : ''})</dim>`
        : `<match>${topName}</match>  <dim>(${total} match${total > 1 ? 'es' : ''} — type query after name)</dim>`;
      chrome.omnibox.setDefaultSuggestion({ description: hint });
    } else {
      chrome.omnibox.setDefaultSuggestion({ description: `No shortcuts matching "${escapeOmni(prefix)}"` });
    }

    // Build suggestion list — always include ALL matches so arrow-key selection
    // works even when there is only a single result
    const suggestions = scored.slice(0, 10).map(s => {
      const u = s.item;
      const domain = getDomainForOmni(u.url);
      const catLabel = u.category && catMap[u.category] ? ` [${escapeOmni(catMap[u.category])}]` : '';
      const aliasLabel = u.alias ? ` <dim>[~${escapeOmni(u.alias)}]</dim>` : '';
      const favLabel = favSet.has(u.id) ? '★ ' : '';
      const q = queryText || '...';
      return {
        content: u.name + envSuffix + (queryText ? ' ' + queryText : ''),
        description: `${favLabel}<match>${escapeOmni(u.name)}</match>${envLabel}${catLabel}${aliasLabel} <dim>${escapeOmni(domain)}</dim> — "${escapeOmni(q)}"`
      };
    });
    suggest(suggestions);
  });
});

if (typeof chrome !== 'undefined') chrome.omnibox.onInputEntered.addListener((text, disposition) => {
  chrome.storage.sync.get({ urls: [], variables: [], environments: [], favorites: [], settings: {} }, (data) => {
    const resolved = resolveOmniboxInput(text, data.urls, data.environments, data.favorites);
    if (!resolved) return;

    const { urlItem, query, envId } = resolved;
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const resolvedUrl = substituteEnvVars(urlItem.url, envId, data.variables, data.environments);
      const finalUrl = buildSearchUrl(resolvedUrl, query, getPageContext(tabs && tabs[0]));
      openOmniboxResult(finalUrl, disposition);
      recordUsage(urlItem.id, query);
    });
  });
});

/**
 * Opens a URL based on the omnibox disposition.
 * @param {string} url - The URL to open.
 * @param {string} disposition - "currentTab", "newForegroundTab", or "newBackgroundTab".
 */
function openOmniboxResult(url, disposition) {
  switch (disposition) {
    case 'currentTab':
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        if (tabs[0]) chrome.tabs.update(tabs[0].id, { url });
      });
      break;
    case 'newForegroundTab':
      chrome.tabs.create({ url });
      break;
    case 'newBackgroundTab':
      chrome.tabs.create({ url, active: false });
      break;
    default:
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        if (tabs[0]) chrome.tabs.update(tabs[0].id, { url });
      });
  }
}

if (typeof module !== 'undefined') {
  module.exports = {
    scoreMatch, substituteEnvVars, escapeOmni, getDomainForOmni, recordUsage, PRESET_CATEGORY_MAP,
    buildSearchUrl, hasUserVariables, getPageContext, getMultiSearchTargets,
    parseShortcutToken, splitEnvToken, findEnvironmentByName, resolveOmniboxInput,
    MULTI_SEARCH_PREFIX, MULTI_SEARCH_MAX_TABS
  };
}
