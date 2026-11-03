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

test.describe('Usage Tracking — recordUsage', () => {
  test('creates a usage entry with useCount=1 on first call', async () => {
    const data = await serviceWorker.evaluate(() => {
      return new Promise(resolve => {
        recordUsage('u1');
        setTimeout(() => {
          chrome.storage.local.get({ usage_u1: { lastUsed: 0, useCount: 0 } }, resolve);
        }, 200);
      });
    });

    expect(data.usage_u1.useCount).toBe(1);
    expect(data.usage_u1.lastUsed).toBeGreaterThan(0);
  });

  test('increments useCount on repeated calls', async () => {
    const data = await serviceWorker.evaluate(() => {
      return new Promise(resolve => {
        recordUsage('u2');
        recordUsage('u2');
        recordUsage('u2');
        setTimeout(() => {
          chrome.storage.local.get({ usage_u2: { lastUsed: 0, useCount: 0 } }, resolve);
        }, 400);
      });
    });

    expect(data.usage_u2.useCount).toBe(3);
  });

  test('does not create an entry when urlId is null', async () => {
    await serviceWorker.evaluate(() => recordUsage(null));
    await new Promise(r => setTimeout(r, 200));

    const data = await serviceWorker.evaluate(() => {
      return new Promise(resolve => chrome.storage.local.get(null, resolve));
    });

    const usageKeys = Object.keys(data).filter(k => k.startsWith('usage_'));
    expect(usageKeys).toHaveLength(0);
  });

  test('does not create an entry when urlId is undefined', async () => {
    await serviceWorker.evaluate(() => recordUsage(undefined));
    await new Promise(r => setTimeout(r, 200));

    const data = await serviceWorker.evaluate(() => {
      return new Promise(resolve => chrome.storage.local.get(null, resolve));
    });

    const usageKeys = Object.keys(data).filter(k => k.startsWith('usage_'));
    expect(usageKeys).toHaveLength(0);
  });

  test('tracks usage independently per URL', async () => {
    const data = await serviceWorker.evaluate(() => {
      return new Promise(resolve => {
        recordUsage('urlA');
        recordUsage('urlA');
        recordUsage('urlB');
        setTimeout(() => {
          chrome.storage.local.get(
            { usage_urlA: { lastUsed: 0, useCount: 0 }, usage_urlB: { lastUsed: 0, useCount: 0 } },
            resolve
          );
        }, 400);
      });
    });

    expect(data.usage_urlA.useCount).toBe(2);
    expect(data.usage_urlB.useCount).toBe(1);
  });

  test('updates lastUsed timestamp on each call', async () => {
    const before = Date.now();

    const data = await serviceWorker.evaluate(() => {
      return new Promise(resolve => {
        recordUsage('u3');
        setTimeout(() => {
          chrome.storage.local.get({ usage_u3: { lastUsed: 0, useCount: 0 } }, resolve);
        }, 200);
      });
    });

    expect(data.usage_u3.lastUsed).toBeGreaterThanOrEqual(before);
  });

  test('stores a query string in recentQueries on first call', async () => {
    const data = await serviceWorker.evaluate(() => {
      return new Promise(resolve => {
        recordUsage('uQ1', 'react hooks');
        setTimeout(() => {
          chrome.storage.local.get({ usage_uQ1: { lastUsed: 0, useCount: 0, recentQueries: [] } }, resolve);
        }, 200);
      });
    });

    expect(data.usage_uQ1.recentQueries).toEqual(['react hooks']);
  });

  test('deduplicates repeated query — moves it to the top without adding a second entry', async () => {
    const data = await serviceWorker.evaluate(() => {
      return new Promise(resolve => {
        recordUsage('uQ2', 'closures');
        recordUsage('uQ2', 'async await');
        recordUsage('uQ2', 'closures');
        setTimeout(() => {
          chrome.storage.local.get({ usage_uQ2: { lastUsed: 0, useCount: 0, recentQueries: [] } }, resolve);
        }, 500);
      });
    });

    expect(data.usage_uQ2.recentQueries[0]).toBe('closures');
    expect(data.usage_uQ2.recentQueries.filter(q => q === 'closures')).toHaveLength(1);
  });

  test('caps recentQueries at 5 entries', async () => {
    const data = await serviceWorker.evaluate(() => {
      return new Promise(resolve => {
        recordUsage('uQ3', 'q1');
        recordUsage('uQ3', 'q2');
        recordUsage('uQ3', 'q3');
        recordUsage('uQ3', 'q4');
        recordUsage('uQ3', 'q5');
        recordUsage('uQ3', 'q6');
        setTimeout(() => {
          chrome.storage.local.get({ usage_uQ3: { lastUsed: 0, useCount: 0, recentQueries: [] } }, resolve);
        }, 800);
      });
    });

    expect(data.usage_uQ3.recentQueries).toHaveLength(5);
    expect(data.usage_uQ3.recentQueries[0]).toBe('q6');
    expect(data.usage_uQ3.recentQueries).not.toContain('q1');
  });

  test('does not add empty-string query to recentQueries', async () => {
    const data = await serviceWorker.evaluate(() => {
      return new Promise(resolve => {
        recordUsage('uQ4', '');
        setTimeout(() => {
          chrome.storage.local.get({ usage_uQ4: { lastUsed: 0, useCount: 0, recentQueries: [] } }, resolve);
        }, 200);
      });
    });

    expect(data.usage_uQ4.recentQueries).toHaveLength(0);
    expect(data.usage_uQ4.useCount).toBe(1);
  });
});
