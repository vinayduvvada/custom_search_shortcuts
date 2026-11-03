const { test, expect } = require('@playwright/test');
const { launchWithExtension, seedStorage, clearStorage, waitBetweenTests } = require('./helpers/extensionHelper');

let context, serviceWorker;

test.beforeAll(async () => {
  ({ context, serviceWorker } = await launchWithExtension());
});

test.afterAll(async () => {
  await context.close();
});

test.beforeEach(async () => {
  await waitBetweenTests();
  await clearStorage(serviceWorker);
});

const SEED = {
  urls: [
    { id: 'u1', name: 'Example A', url: 'https://example.com/a?q=%s', source: 'custom', category: 'c1' },
    { id: 'u2', name: 'Example B', url: 'https://example.com/b?q=%s&from={{$domain}}', source: 'custom', category: 'c1' },
    { id: 'u3', name: 'Example C', url: 'https://example.com/c?q=%s', source: 'custom', category: 'c2' }
  ],
  categories: [{ id: 'c1', name: 'Group', icon: '🧪' }, { id: 'c2', name: 'Solo', icon: '📁' }],
  favorites: [], variables: [], environments: [], settings: {}
};

/**
 * Returns the URLs of all open tabs that point at example.com.
 */
async function getExampleTabUrls(sw) {
  return sw.evaluate(() => new Promise(resolve => {
    chrome.tabs.query({}, tabs => resolve(tabs.map(t => t.url || t.pendingUrl || '').filter(u => u.includes('example.com'))));
  }));
}

async function closeExampleTabs(sw) {
  await sw.evaluate(() => new Promise(resolve => {
    chrome.tabs.query({}, tabs => {
      const ids = tabs.filter(t => (t.url || t.pendingUrl || '').includes('example.com')).map(t => t.id);
      if (ids.length === 0) return resolve();
      chrome.tabs.remove(ids, resolve);
    });
  }));
}

test.describe('Multi-search — context menu build', () => {
  test('loadMenuItems builds "Search all" entries without error', async () => {
    await seedStorage(serviceWorker, SEED);
    const error = await serviceWorker.evaluate(() => {
      try { loadMenuItems(); return null; } catch (e) { return e.message; }
    });
    expect(error).toBeNull();
  });
});

test.describe('Multi-search — runMultiSearch', () => {
  test.afterEach(async () => {
    await closeExampleTabs(serviceWorker);
  });

  test('opens one tab per shortcut in the category with built-ins resolved', async () => {
    await seedStorage(serviceWorker, SEED);

    await serviceWorker.evaluate(() => {
      runMultiSearch('c1', 'hello world', { url: 'https://source.test/page', title: 'Src', index: 0 });
    });

    await expect.poll(() => getExampleTabUrls(serviceWorker), { timeout: 10000 }).toHaveLength(2);
    const urls = await getExampleTabUrls(serviceWorker);
    expect(urls).toEqual(expect.arrayContaining([
      'https://example.com/a?q=hello%20world',
      'https://example.com/b?q=hello%20world&from=source.test'
    ]));
  });

  test('records usage for every shortcut opened', async () => {
    await seedStorage(serviceWorker, SEED);

    await serviceWorker.evaluate(() => {
      runMultiSearch('c1', 'abc', undefined);
    });

    await expect.poll(async () => serviceWorker.evaluate(() => new Promise(resolve => {
      chrome.storage.local.get(['usage_u1', 'usage_u2', 'usage_u3'], d => resolve([
        d.usage_u1 ? d.usage_u1.useCount : 0,
        d.usage_u2 ? d.usage_u2.useCount : 0,
        d.usage_u3 ? d.usage_u3.useCount : 0
      ]));
    })), { timeout: 10000 }).toEqual([1, 1, 0]);
  });
});

test.describe('Omnibox — resolveOmniboxInput via service worker', () => {
  test('selects environment via @env suffix', async () => {
    const result = await serviceWorker.evaluate(() => {
      const urls = [{ id: 'api', name: 'API Docs', url: 'https://{{host}}/q=%s', alias: 'api' }];
      const envs = [{ id: 'env-prod', name: 'Prod', values: [] }];
      const r = resolveOmniboxInput('api@prod auth', urls, envs, []);
      return { id: r.urlItem.id, envId: r.envId, query: r.query };
    });
    expect(result).toEqual({ id: 'api', envId: 'env-prod', query: 'auth' });
  });

  test('buildSearchUrl is available in the service worker', async () => {
    const url = await serviceWorker.evaluate(() => buildSearchUrl('https://x.com/%S?q=%s', 'a/b'));
    expect(url).toBe('https://x.com/a/b?q=a%2Fb');
  });
});
