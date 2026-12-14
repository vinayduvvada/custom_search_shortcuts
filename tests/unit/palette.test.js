// Tests for the Command Palette: hotkey, command registry, and export filename. DOM wiring is not covered here; it needs a real page.
const { COMMANDS, isPaletteHotkey, buildExportFilename, variablesInUrl, variableValueFor, envEntriesFor } = require('../../palette.js');
const { searchCommands } = require('../../search_engine.js');

describe('palette commands', () => {
  test('registers the five palette commands', () => {
    expect(COMMANDS.map((c) => c.id)).toEqual(['add-this-site', 'open-options', 'toggle-theme', 'export-config', 'show-tutorial']);
  });

  test('every command has a title, hint, icon, and keywords', () => {
    COMMANDS.forEach((c) => {
      expect(c.title.length > 0).toBe(true);
      expect(c.hint.length > 0).toBe(true);
      expect(c.icon.length > 0).toBe(true);
      expect(c.keywords.length > 0).toBe(true);
    });
  });

  test('commands are searchable by keyword', () => {
    expect(searchCommands(COMMANDS, 'theme')[0].id).toBe('toggle-theme');
    expect(searchCommands(COMMANDS, 'backup')[0].id).toBe('export-config');
    expect(searchCommands(COMMANDS, 'tutorial')[0].id).toBe('show-tutorial');
  });
});

describe('isPaletteHotkey', () => {
  test('Ctrl+Shift+P and Cmd+Shift+P open the palette', () => {
    expect(isPaletteHotkey({ ctrlKey: true, metaKey: false, shiftKey: true, key: 'P' })).toBe(true);
    expect(isPaletteHotkey({ ctrlKey: false, metaKey: true, shiftKey: true, key: 'p' })).toBe(true);
  });

  test('plain Ctrl+P, Ctrl+Shift+K, and Shift+P do not', () => {
    expect(isPaletteHotkey({ ctrlKey: true, metaKey: false, shiftKey: false, key: 'P' })).toBe(false);
    expect(isPaletteHotkey({ ctrlKey: true, metaKey: false, shiftKey: true, key: 'K' })).toBe(false);
    expect(isPaletteHotkey({ ctrlKey: false, metaKey: false, shiftKey: true, key: 'P' })).toBe(false);
  });
});

describe('buildExportFilename', () => {
  test('builds a dated backup filename', () => {
    expect(buildExportFilename(new Date(2026, 11, 8))).toBe('custom-search-shortcuts-backup-2026-12-08.json');
  });
});

describe('palette environments', () => {
  const VARIABLES = [
    { name: 'api_host', defaultValue: 'api.example.com' },
    { name: 'tenant', defaultValue: 'demo' }
  ];
  const ENVIRONMENTS = [
    { id: 'prod', name: 'Prod', values: [{ key: 'api_host', value: 'api.prod.com' }] },
    { id: 'dev', name: 'Dev', values: [{ key: 'api_host', value: 'localhost:8080' }, { key: 'tenant', value: 'dev-tenant' }] }
  ];
  const SHORTCUT = { id: '9', name: 'API Doc Search', url: 'https://{{api_host}}/docs/{{tenant}}?q=%s' };

  test('variablesInUrl finds deduped variable names in order', () => {
    expect(variablesInUrl(SHORTCUT.url)).toEqual(['api_host', 'tenant']);
    expect(variablesInUrl('https://{{ api_host }}/{{api_host}}')).toEqual(['api_host']);
    expect(variablesInUrl('https://example.com/search?q=%s')).toEqual([]);
  });

  test('variableValueFor prefers the environment value, then the default', () => {
    expect(variableValueFor('api_host', 'prod', VARIABLES, ENVIRONMENTS)).toBe('api.prod.com');
    expect(variableValueFor('tenant', 'prod', VARIABLES, ENVIRONMENTS)).toBe('demo');
    expect(variableValueFor('api_host', 'NO_ENV', VARIABLES, ENVIRONMENTS)).toBe('api.example.com');
    expect(variableValueFor('missing', 'prod', VARIABLES, ENVIRONMENTS)).toBe('');
  });

  test('envEntriesFor lists default values first with a value preview per environment', () => {
    const entries = envEntriesFor(SHORTCUT, VARIABLES, ENVIRONMENTS);
    expect(entries.map((e) => e.id)).toEqual(['NO_ENV', 'prod', 'dev']);
    expect(entries[0].name).toBe('Default values');
    expect(entries[0].preview).toBe('api_host = api.example.com · tenant = demo');
    expect(entries[1].preview).toBe('api_host = api.prod.com · tenant = demo');
    expect(entries[2].preview).toBe('api_host = localhost:8080 · tenant = dev-tenant');
  });
});
