const {
  parseShortcutToken,
  splitEnvToken,
  findEnvironmentByName,
  resolveOmniboxInput
} = require('../../background.js');

const ENVS = [
  { id: 'env-dev', name: 'Dev', values: [] },
  { id: 'env-prod', name: 'Production', values: [] },
  { id: 'env-stage', name: 'Staging', values: [] }
];

const URLS = [
  { id: 'g', name: 'Google', url: 'https://www.google.com/search?q=%s' },
  { id: 'gm', name: 'Google Maps', url: 'https://www.google.com/maps/search/%s' },
  { id: 'gh', name: 'GitHub', url: 'https://github.com/search?q=%s', alias: 'gh' },
  { id: 'so', name: 'Stack Overflow', url: 'https://stackoverflow.com/search?q=%s' },
  { id: 'api', name: 'API Docs', url: 'https://{{host}}/docs?q=%s', alias: 'api' },
  { id: 'mail', name: 'me@work', url: 'https://mail.example.com/?q=%s' }
];

describe('parseShortcutToken', () => {
  test('splits name and environment on "@"', () => {
    expect(parseShortcutToken('api@prod')).toEqual({ name: 'api', envName: 'prod' });
  });

  test('uses the last "@" as separator', () => {
    expect(parseShortcutToken('me@work@dev')).toEqual({ name: 'me@work', envName: 'dev' });
  });

  test('returns the whole token when there is no "@"', () => {
    expect(parseShortcutToken('github')).toEqual({ name: 'github', envName: '' });
  });

  test('leading "@" is not treated as a separator', () => {
    expect(parseShortcutToken('@prod')).toEqual({ name: '@prod', envName: '' });
  });

  test('trailing "@" yields an empty environment name', () => {
    expect(parseShortcutToken('api@')).toEqual({ name: 'api', envName: '' });
  });

  test('handles empty / undefined', () => {
    expect(parseShortcutToken('')).toEqual({ name: '', envName: '' });
    expect(parseShortcutToken(undefined)).toEqual({ name: '', envName: '' });
  });
});

describe('findEnvironmentByName', () => {
  test('matches exact name case-insensitively', () => {
    expect(findEnvironmentByName(ENVS, 'dev').id).toBe('env-dev');
    expect(findEnvironmentByName(ENVS, 'PRODUCTION').id).toBe('env-prod');
  });

  test('matches by prefix', () => {
    expect(findEnvironmentByName(ENVS, 'prod').id).toBe('env-prod');
    expect(findEnvironmentByName(ENVS, 'st').id).toBe('env-stage');
  });

  test('prefers exact match over prefix match', () => {
    const envs = [{ id: 'a', name: 'Prod EU' }, { id: 'b', name: 'Prod' }];
    expect(findEnvironmentByName(envs, 'prod').id).toBe('b');
  });

  test('returns null when nothing matches or input is empty', () => {
    expect(findEnvironmentByName(ENVS, 'qa')).toBeNull();
    expect(findEnvironmentByName(ENVS, '')).toBeNull();
    expect(findEnvironmentByName([], 'dev')).toBeNull();
    expect(findEnvironmentByName(undefined, 'dev')).toBeNull();
  });
});

describe('splitEnvToken', () => {
  test('splits when suffix matches an environment', () => {
    const r = splitEnvToken('api@prod', ENVS);
    expect(r.name).toBe('api');
    expect(r.env.id).toBe('env-prod');
  });

  test('keeps the whole token when suffix matches no environment', () => {
    expect(splitEnvToken('me@work', ENVS)).toEqual({ name: 'me@work', envName: '', env: null });
  });

  test('strips a trailing "@" while the user is still typing', () => {
    expect(splitEnvToken('api@', ENVS)).toEqual({ name: 'api', envName: '', env: null });
  });

  test('returns token unchanged when there is no "@"', () => {
    expect(splitEnvToken('github', ENVS)).toEqual({ name: 'github', envName: '', env: null });
  });
});

describe('resolveOmniboxInput', () => {
  test('returns null for empty input or no URLs', () => {
    expect(resolveOmniboxInput('   ', URLS, ENVS, [])).toBeNull();
    expect(resolveOmniboxInput('google x', [], ENVS, [])).toBeNull();
  });

  describe('full-name matching', () => {
    test('prefers the longest matching name (Google Maps over Google)', () => {
      const r = resolveOmniboxInput('Google Maps coffee', URLS, ENVS, []);
      expect(r.urlItem.id).toBe('gm');
      expect(r.query).toBe('coffee');
    });

    test('still matches the shorter name when appropriate', () => {
      const r = resolveOmniboxInput('google coffee near me', URLS, ENVS, []);
      expect(r.urlItem.id).toBe('g');
      expect(r.query).toBe('coffee near me');
    });

    test('multi-word name with no query', () => {
      const r = resolveOmniboxInput('stack overflow', URLS, ENVS, []);
      expect(r.urlItem.id).toBe('so');
      expect(r.query).toBe('');
    });

    test('preserves query casing', () => {
      const r = resolveOmniboxInput('GitHub React Hooks', URLS, ENVS, []);
      expect(r.query).toBe('React Hooks');
    });

    test('multi-word name followed by @env', () => {
      const r = resolveOmniboxInput('API Docs@prod auth', URLS, ENVS, []);
      expect(r.urlItem.id).toBe('api');
      expect(r.envId).toBe('env-prod');
      expect(r.query).toBe('auth');
    });

    test('name containing "@" is matched literally', () => {
      const r = resolveOmniboxInput('me@work invoices', URLS, ENVS, []);
      expect(r.urlItem.id).toBe('mail');
      expect(r.envId).toBe('NO_ENV');
      expect(r.query).toBe('invoices');
    });
  });

  describe('first-token matching', () => {
    test('alias match wins', () => {
      const r = resolveOmniboxInput('gh react', URLS, ENVS, []);
      expect(r.urlItem.id).toBe('gh');
      expect(r.query).toBe('react');
      expect(r.fallback).toBe(false);
    });

    test('alias with @env selects the environment', () => {
      const r = resolveOmniboxInput('api@dev login flow', URLS, ENVS, []);
      expect(r.urlItem.id).toBe('api');
      expect(r.envId).toBe('env-dev');
      expect(r.query).toBe('login flow');
    });

    test('environment prefix is accepted', () => {
      const r = resolveOmniboxInput('api@stag x', URLS, ENVS, []);
      expect(r.envId).toBe('env-stage');
    });

    test('unknown environment still resolves the shortcut with NO_ENV', () => {
      const r = resolveOmniboxInput('api@qa x', URLS, ENVS, []);
      expect(r.urlItem.id).toBe('api');
      expect(r.envId).toBe('NO_ENV');
      expect(r.query).toBe('x');
      expect(r.fallback).toBe(false);
    });

    test('name prefix match', () => {
      const r = resolveOmniboxInput('stack closures', URLS, ENVS, []);
      expect(r.urlItem.id).toBe('so');
      expect(r.query).toBe('closures');
    });

    test('name substring match', () => {
      const r = resolveOmniboxInput('overflow closures', URLS, ENVS, []);
      expect(r.urlItem.id).toBe('so');
    });

    test('defaults envId to NO_ENV without @', () => {
      expect(resolveOmniboxInput('gh x', URLS, ENVS, []).envId).toBe('NO_ENV');
    });
  });

  describe('fallback', () => {
    test('uses the first favorite with the whole input as query', () => {
      const r = resolveOmniboxInput('zzz qqq', URLS, ENVS, ['so']);
      expect(r.urlItem.id).toBe('so');
      expect(r.query).toBe('zzz qqq');
      expect(r.fallback).toBe(true);
    });

    test('uses a Google shortcut when there are no favorites', () => {
      const r = resolveOmniboxInput('zzz qqq', URLS, ENVS, []);
      expect(r.urlItem.id).toBe('g');
    });

    test('uses the first URL when there is no Google shortcut', () => {
      const urls = [{ id: 'x', name: 'Xyz', url: 'https://x.com/?q=%s' }];
      const r = resolveOmniboxInput('abc', urls, [], []);
      expect(r.urlItem.id).toBe('x');
      expect(r.fallback).toBe(true);
    });
  });
});
