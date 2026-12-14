// Command Palette for Custom Search Shortcuts: Ctrl+Shift+P (Cmd+Shift+P on Mac) opens a keyboard-first overlay on any page to search shortcuts and run commands.
(function () {
  // The palette hotkey: Ctrl/Cmd + Shift + P. Kept in one place so the opener and the toggle check cannot drift apart.
  function isPaletteHotkey(e) {
    return (e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === 'P' || e.key === 'p');
  }

  // Commands the palette offers next to shortcut results. Keywords feed the shared search engine; run is handled by runCommand below.
  const COMMANDS = [
    { id: 'add-this-site', title: 'Add this site', hint: 'Save the current page as a shortcut', icon: '＋', keywords: ['add', 'current', 'site', 'save', 'page'] },
    { id: 'open-options', title: 'Open Options', hint: 'Manage shortcuts and settings', icon: '⚙', keywords: ['options', 'settings', 'manage'] },
    { id: 'toggle-theme', title: 'Toggle theme', hint: 'Cycle Light, Dark, System', icon: '◐', keywords: ['theme', 'dark', 'light', 'mode'] },
    { id: 'export-config', title: 'Export configuration', hint: 'Download shortcuts as JSON', icon: '⭳', keywords: ['export', 'backup', 'download', 'json'] },
    { id: 'show-tutorial', title: 'Show tutorial', hint: 'Replay the first-run walkthrough', icon: '?', keywords: ['tutorial', 'help', 'tour', 'guide'] }
  ];

  function buildExportFilename(now) {
    const d = now || new Date();
    const pad = (n) => String(n).padStart(2, '0');
    return 'custom-search-shortcuts-backup-' + d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + '.json';
  }

  // Variable names used in a shortcut URL, deduped in order of appearance.
  function variablesInUrl(url) {
    const names = [];
    const seen = new Set();
    String(url || '').replace(/\{\{(.+?)\}\}/g, (match, name) => {
      const trimmed = name.trim();
      if (trimmed && !seen.has(trimmed)) {
        seen.add(trimmed);
        names.push(trimmed);
      }
      return match;
    });
    return names;
  }

  // The value a variable resolves to in one environment, mirroring the background substitution: environment value first, then the variable default.
  function variableValueFor(name, envId, variables, environments) {
    const variable = (variables || []).find((v) => v.name === name);
    const env = (environments || []).find((e) => e.id === envId);
    if (env) {
      const envValue = (env.values || []).find((v) => v.key === name);
      if (envValue && envValue.value) return envValue.value;
    }
    return (variable && variable.defaultValue) || '';
  }

  // Rows for the environment step: default values first, then each environment, each with a preview of the shortcut's variable values.
  function envEntriesFor(shortcut, variables, environments) {
    const names = variablesInUrl(shortcut && shortcut.url);
    const preview = (envId) => names.map((name) => name + ' = ' + (variableValueFor(name, envId, variables, environments) || '(empty)')).join(' · ');
    const entries = [{ id: 'NO_ENV', name: 'Default values', preview: preview('NO_ENV') }];
    (environments || []).forEach((env) => {
      entries.push({ id: env.id, name: env.name, preview: preview(env.id) });
    });
    return entries;
  }

  if (typeof module !== 'undefined') {
    module.exports = { COMMANDS, isPaletteHotkey, buildExportFilename, variablesInUrl, variableValueFor, envEntriesFor };
  }

  if (typeof window === 'undefined' || typeof document === 'undefined' || typeof chrome === 'undefined') return;

  const PALETTE_HOTKEY_HINT = 'Ctrl+Shift+P';
  let host = null;
  let shadow = null;
  let inputEl = null;
  let listEl = null;
  let modeEl = null;
  let isOpen = false;
  let mode = 'search';
  let selectedShortcut = null;
  let selectedEnvId = 'NO_ENV';
  let pendingQuery = '';
  let shortcuts = [];
  let categories = [];
  let categoryMap = {};
  let favorites = [];
  let environments = [];
  let variables = [];
  let usageMap = {};
  let sortMode = 'default';
  let results = [];
  let activeIndex = 0;
  let lastSelection = '';

  document.addEventListener('selectionchange', () => {
    const text = window.getSelection().toString().trim();
    if (text) lastSelection = text;
  });

  function currentSelection() {
    return window.getSelection().toString().trim() || lastSelection;
  }

  function domainOf(url) {
    if (typeof getPageDomain === 'function') return getPageDomain(url);
    try { return new URL(url).hostname; } catch (_) { return ''; }
  }

  function subFor(item) {
    const parts = [];
    if (item.alias) parts.push('~' + item.alias);
    if (item.category && categoryMap[item.category]) parts.push(categoryMap[item.category]);
    const domain = domainOf(item.url || '');
    if (domain) parts.push(domain);
    const vars = variablesInUrl(item.url).filter((name) => domain.indexOf('{{' + name + '}}') === -1);
    if (vars.length) parts.push(vars.map((name) => '{{' + name + '}}').join(' '));
    return parts.join(' · ');
  }

  function buildPalette() {
    host = document.createElement('div');
    host.id = 'css-command-palette-host';
    shadow = host.attachShadow({ mode: 'open' });
    const link = document.createElement('link');
    link.setAttribute('rel', 'stylesheet');
    link.setAttribute('href', chrome.runtime.getURL('palette.css'));
    const wrap = document.createElement('div');
    wrap.innerHTML =
      '<div class="css-palette-backdrop"></div>' +
      '<div class="css-palette-panel">' +
      '<div class="css-palette-mode" style="display:none"></div>' +
      '<input class="css-palette-input" type="text" placeholder="Search shortcuts and commands…" autocomplete="off" spellcheck="false" />' +
      '<div class="css-palette-list"></div>' +
      '<div class="css-palette-footer"><span><b>↑↓</b> navigate</span><span><b>↵</b> run</span><span><b>esc</b> close</span><span>' + PALETTE_HOTKEY_HINT + ' to toggle</span></div>' +
      '</div>';
    shadow.appendChild(link);
    shadow.appendChild(wrap);
    inputEl = shadow.querySelector('.css-palette-input');
    listEl = shadow.querySelector('.css-palette-list');
    modeEl = shadow.querySelector('.css-palette-mode');
    wrap.querySelector('.css-palette-backdrop').addEventListener('click', closePalette);
    inputEl.addEventListener('input', render);
    inputEl.addEventListener('keydown', onPaletteKeydown);
    listEl.addEventListener('click', (e) => {
      const row = e.target.closest('[data-index]');
      if (!row) return;
      activeIndex = Number(row.getAttribute('data-index'));
      runActive();
    });
    listEl.addEventListener('mouseover', (e) => {
      const row = e.target.closest('[data-index]');
      if (!row) return;
      activeIndex = Number(row.getAttribute('data-index'));
      paintActive();
    });
  }

  function openPalette() {
    if (isOpen) return;
    if (!host) buildPalette();
    document.documentElement.appendChild(host);
    isOpen = true;
    mode = 'search';
    selectedShortcut = null;
    selectedEnvId = 'NO_ENV';
    pendingQuery = '';
    activeIndex = 0;
    modeEl.style.display = 'none';
    modeEl.textContent = '';
    inputEl.value = '';
    inputEl.placeholder = 'Search shortcuts and commands…';
    chrome.storage.sync.get({ urls: [], categories: [], favorites: [], environments: [], variables: [], settings: {} }, (data) => {
      shortcuts = data.urls || [];
      categories = data.categories || [];
      favorites = data.favorites || [];
      environments = data.environments || [];
      variables = data.variables || [];
      sortMode = (data.settings && data.settings.popupDefaultSort) || 'default';
      categoryMap = {};
      categories.forEach((c) => { categoryMap[c.id] = c.name; });
      const usageKeys = shortcuts.map((u) => 'usage_' + u.id);
      if (!usageKeys.length) {
        usageMap = {};
        render();
        return;
      }
      chrome.storage.local.get(usageKeys, (local) => {
        usageMap = {};
        shortcuts.forEach((u) => {
          const entry = local && local['usage_' + u.id];
          if (entry) usageMap[u.id] = entry;
        });
        render();
      });
    });
    inputEl.focus();
  }

  function closePalette() {
    if (!isOpen) return;
    isOpen = false;
    if (host && host.parentNode) host.parentNode.removeChild(host);
  }

  function flatResults() {
    const q = inputEl.value.trim();
    if (mode === 'query' && selectedShortcut) return [{ kind: 'shortcut', item: selectedShortcut }];
    if (mode === 'env' && selectedShortcut) {
      const needle = q.toLowerCase();
      return envEntriesFor(selectedShortcut, variables, environments)
        .filter((entry) => !needle || entry.name.toLowerCase().indexOf(needle) !== -1)
        .map((item) => ({ kind: 'env', item }));
    }
    // Empty query: suggestions follow the popup sort setting, so the right shortcut is usually one Enter away.
    const found = q
      ? searchShortcuts(shortcuts, q, categoryMap).slice(0, 8)
      : (typeof orderShortcutsForPalette === 'function'
        ? orderShortcutsForPalette(shortcuts, sortMode, usageMap, favorites)
        : shortcuts).slice(0, 8);
    const cmds = searchCommands(COMMANDS, q);
    return found.map((item) => ({ kind: 'shortcut', item }))
      .concat(cmds.map((item) => ({ kind: 'command', item })));
  }

  function escapeHtml(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function render() {
    if (!isOpen) return;
    results = flatResults();
    if (activeIndex >= results.length) activeIndex = Math.max(0, results.length - 1);
    if (results.length === 0) {
      listEl.innerHTML = '<div class="css-palette-empty">No matches. Try another name, alias, or category.</div>';
      return;
    }
    let html = '';
    let lastKind = '';
    const shortcutHeading = inputEl.value.trim()
      ? 'Shortcuts'
      : (sortMode === 'recent' ? 'Recently used' : sortMode === 'most-used' ? 'Most used' : 'Shortcuts');
    results.forEach((r, i) => {
      if (r.kind !== lastKind) {
        html += '<div class="css-palette-heading">' + (r.kind === 'shortcut' ? shortcutHeading : r.kind === 'env' ? 'Environment' : 'Commands') + '</div>';
        lastKind = r.kind;
      }
      if (r.kind === 'shortcut') {
        const title = mode === 'query' ? 'Search ' + r.item.name + ' for “' + inputEl.value.trim() + '”' : r.item.name;
        html += '<div class="css-palette-row" data-index="' + i + '"><span class="icon">🔎</span><span class="title">' + escapeHtml(title) + '</span><span class="sub">' + escapeHtml(subFor(r.item)) + '</span></div>';
      } else if (r.kind === 'env') {
        html += '<div class="css-palette-row" data-index="' + i + '"><span class="icon">🔀</span><span class="title">' + escapeHtml(r.item.name) + '</span><span class="sub">' + escapeHtml(r.item.preview) + '</span></div>';
      } else {
        html += '<div class="css-palette-row" data-index="' + i + '"><span class="icon">' + escapeHtml(r.item.icon) + '</span><span class="title">' + escapeHtml(r.item.title) + '</span><span class="sub">' + escapeHtml(r.item.hint) + '</span></div>';
      }
    });
    listEl.innerHTML = html;
    paintActive();
  }

  function paintActive() {
    const rows = listEl.querySelectorAll('.css-palette-row');
    rows.forEach((row, i) => row.classList.toggle('active', i === activeIndex));
  }

  function onPaletteKeydown(e) {
    if (isPaletteHotkey(e)) {
      e.preventDefault();
      e.stopPropagation();
      closePalette();
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      activeIndex = Math.min(results.length - 1, activeIndex + 1);
      paintActive();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      activeIndex = Math.max(0, activeIndex - 1);
      paintActive();
    } else if (e.key === 'Enter') {
      e.preventDefault();
      runActive();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      if (mode === 'query' || mode === 'env') {
        mode = 'search';
        selectedShortcut = null;
        selectedEnvId = 'NO_ENV';
        pendingQuery = '';
        activeIndex = 0;
        modeEl.style.display = 'none';
        inputEl.value = '';
        inputEl.placeholder = 'Search shortcuts and commands…';
        render();
      } else {
        closePalette();
      }
    }
  }

  function sendPaletteSearch(item, query) {
    chrome.runtime.sendMessage({ type: 'PALETTE_SEARCH', urlId: item.id, query, envId: selectedEnvId });
    closePalette();
  }

  function enterQueryMode(item) {
    mode = 'query';
    selectedShortcut = item;
    activeIndex = 0;
    modeEl.style.display = 'block';
    modeEl.textContent = 'Search ' + item.name + ' for…';
    inputEl.value = '';
    inputEl.placeholder = 'Type your query, then Enter…';
    inputEl.focus();
    render();
  }

  function runActive() {
    const entry = results[activeIndex];
    if (!entry) return;
    if (entry.kind === 'command') {
      runCommand(entry.item.id);
      return;
    }
    if (mode === 'env') {
      selectedEnvId = entry.item.id;
      if (pendingQuery) {
        sendPaletteSearch(selectedShortcut, pendingQuery);
      } else {
        enterQueryMode(selectedShortcut);
      }
      return;
    }
    const item = entry.item;
    if (mode === 'query') {
      const query = inputEl.value.trim();
      if (!query) return;
      sendPaletteSearch(item, query);
      return;
    }
    const selection = currentSelection();
    // Shortcuts with variables ask for an environment first when environments exist, like the right-click submenus.
    if (environments.length && variablesInUrl(item.url).length) {
      mode = 'env';
      selectedShortcut = item;
      pendingQuery = selection || '';
      activeIndex = 0;
      modeEl.style.display = 'block';
      modeEl.textContent = 'Run ' + item.name + ' with which environment?';
      inputEl.value = '';
      inputEl.placeholder = 'Pick an environment, Enter to continue…';
      inputEl.focus();
      render();
      return;
    }
    if (selection) {
      sendPaletteSearch(item, selection);
      return;
    }
    enterQueryMode(item);
  }

  function runCommand(id) {
    if (id === 'open-options') {
      chrome.runtime.openOptionsPage();
      closePalette();
      return;
    }
    if (id === 'add-this-site') {
      const prefillName = (typeof deriveSiteName === 'function' ? deriveSiteName(window.location.href) : '') || document.title;
      chrome.runtime.sendMessage({ type: 'PALETTE_OPEN_OPTIONS', prefillName, prefillUrl: window.location.href });
      closePalette();
      return;
    }
    if (id === 'toggle-theme') {
      chrome.storage.sync.get({ settings: {} }, (data) => {
        const current = (data.settings && data.settings.theme) || 'system';
        const next = current === 'system' ? 'light' : current === 'light' ? 'dark' : 'system';
        chrome.storage.sync.set({ settings: { ...data.settings, theme: next } });
      });
      closePalette();
      return;
    }
    if (id === 'export-config') {
      chrome.storage.sync.get({ urls: [], variables: [], environments: [], categories: [], favorites: [], settings: {} }, (data) => {
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = buildExportFilename(new Date());
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      });
      closePalette();
      return;
    }
    if (id === 'show-tutorial') {
      chrome.storage.sync.get({ settings: {} }, (data) => {
        chrome.storage.sync.set({ settings: { ...data.settings, tutorialSeen: false } }, () => {
          chrome.runtime.openOptionsPage();
        });
      });
      closePalette();
    }
  }

  // Capture phase, registered before the user-shortcut handler, so the palette hotkey always wins on a conflict.
  window.addEventListener('keydown', (e) => {
    if (isOpen && host && host.contains(e.target)) return;
    const tag = (e.target && e.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || (e.target && e.target.isContentEditable)) return;
    if (!isPaletteHotkey(e)) return;
    e.preventDefault();
    e.stopPropagation();
    if (isOpen) closePalette(); else openPalette();
  }, true);
})();
