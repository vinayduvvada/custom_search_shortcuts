const { buildSearchUrl, hasUserVariables, hasSearchPlaceholder, getPageDomain } = require('../../url_builder.js');
const { substituteEnvVars } = require('../../background.js');

const PAGE = { url: 'https://docs.example.com/guide?a=1&b=2', title: 'Guide & Tips' };

describe('buildSearchUrl', () => {
  describe('%s (encoded query)', () => {
    test('encodes the query', () => {
      expect(buildSearchUrl('https://g.com/?q=%s', 'hello world')).toBe('https://g.com/?q=hello%20world');
    });

    test('replaces every %s occurrence', () => {
      expect(buildSearchUrl('https://x.com/%s?q=%s', 'a b')).toBe('https://x.com/a%20b?q=a%20b');
    });

    test('encodes special characters including $ and &', () => {
      expect(buildSearchUrl('https://x.com/?q=%s', 'a&b $1 #')).toBe('https://x.com/?q=a%26b%20%241%20%23');
    });

    test('treats undefined / null query as empty', () => {
      expect(buildSearchUrl('https://x.com/?q=%s')).toBe('https://x.com/?q=');
      expect(buildSearchUrl('https://x.com/?q=%s', null)).toBe('https://x.com/?q=');
    });

    test('encodes unicode', () => {
      expect(buildSearchUrl('https://x.com/?q=%s', 'café')).toBe('https://x.com/?q=caf%C3%A9');
    });
  });

  describe('%S (raw query)', () => {
    test('inserts the query without encoding', () => {
      expect(buildSearchUrl('https://x.com/%S', 'path/to/file')).toBe('https://x.com/path/to/file');
    });

    test('%s and %S can be combined in one template', () => {
      expect(buildSearchUrl('https://x.com/%S?q=%s', 'a/b')).toBe('https://x.com/a/b?q=a%2Fb');
    });

    test('a raw query containing "%s" is not substituted again', () => {
      expect(buildSearchUrl('https://x.com/%S', '100%s')).toBe('https://x.com/100%s');
    });

    test('encoded query output is never re-processed as %S', () => {
      expect(buildSearchUrl('https://x.com/?q=%s', '%S')).toBe('https://x.com/?q=%25S');
    });
  });

  describe('built-in page placeholders', () => {
    test('{{$url}} is replaced with the encoded page URL', () => {
      expect(buildSearchUrl('https://x.com/?u={{$url}}', '', PAGE))
        .toBe('https://x.com/?u=' + encodeURIComponent(PAGE.url));
    });

    test('{{$domain}} is replaced with the page hostname', () => {
      expect(buildSearchUrl('https://g.com/?q=%s+site:{{$domain}}', 'api', PAGE))
        .toBe('https://g.com/?q=api+site:docs.example.com');
    });

    test('{{$title}} is replaced with the encoded page title', () => {
      expect(buildSearchUrl('https://x.com/?t={{$title}}', '', PAGE)).toBe('https://x.com/?t=Guide%20%26%20Tips');
    });

    test('whitespace inside built-in braces is tolerated', () => {
      expect(buildSearchUrl('https://x.com/{{ $domain }}', '', PAGE)).toBe('https://x.com/docs.example.com');
    });

    test('built-ins resolve to empty strings when no page context is given', () => {
      expect(buildSearchUrl('https://x.com/?u={{$url}}&d={{$domain}}&t={{$title}}', 'q'))
        .toBe('https://x.com/?u=&d=&t=');
    });

    test('unknown {{$name}} placeholders are left unchanged', () => {
      expect(buildSearchUrl('https://x.com/{{$other}}', '', PAGE)).toBe('https://x.com/{{$other}}');
    });

    test('user {{variables}} are left untouched', () => {
      expect(buildSearchUrl('https://{{host}}/?q=%s', 'a', PAGE)).toBe('https://{{host}}/?q=a');
    });
  });

  test('template without placeholders is returned unchanged', () => {
    expect(buildSearchUrl('https://example.com/', 'q', PAGE)).toBe('https://example.com/');
  });
});

describe('getPageDomain', () => {
  test('returns hostname for a valid URL', () => {
    expect(getPageDomain('https://sub.example.org:8080/x')).toBe('sub.example.org');
  });

  test('returns empty string for invalid or missing URL', () => {
    expect(getPageDomain('not a url')).toBe('');
    expect(getPageDomain('')).toBe('');
    expect(getPageDomain(undefined)).toBe('');
  });
});

describe('hasUserVariables', () => {
  test('detects user variables', () => {
    expect(hasUserVariables('https://{{host}}/q=%s')).toBe(true);
  });

  test('ignores built-in {{$...}} placeholders', () => {
    expect(hasUserVariables('https://g.com/?q=%s+site:{{$domain}}')).toBe(false);
    expect(hasUserVariables('https://g.com/{{ $url }}')).toBe(false);
  });

  test('treats non-built-in {{$NAME}} (e.g. uppercase $URL) as a user variable', () => {
    expect(hasUserVariables('https://x.com/{{$URL}}')).toBe(true);
    expect(hasUserVariables('https://x.com/{{$other}}')).toBe(true);
  });

  test('detects a user variable alongside a built-in', () => {
    expect(hasUserVariables('https://{{host}}/?ref={{$url}}')).toBe(true);
  });

  test('returns false for empty input', () => {
    expect(hasUserVariables('')).toBe(false);
    expect(hasUserVariables(undefined)).toBe(false);
  });
});

describe('hasSearchPlaceholder', () => {
  test.each([
    ['https://x.com/?q=%s', true],
    ['https://x.com/%S', true],
    ['https://x.com/?u={{$url}}', true],
    ['https://{{host}}/', false],
    ['https://x.com/', false]
  ])('%s -> %s', (url, expected) => {
    expect(hasSearchPlaceholder(url)).toBe(expected);
  });
});

describe('substituteEnvVars + built-ins', () => {
  test('substituteEnvVars leaves built-in placeholders for buildSearchUrl', () => {
    const vars = [{ name: 'host', defaultValue: 'api.example.com' }];
    const resolved = substituteEnvVars('https://{{host}}/?q=%s&ref={{$domain}}', 'NO_ENV', vars, []);
    expect(resolved).toBe('https://api.example.com/?q=%s&ref={{$domain}}');
    expect(buildSearchUrl(resolved, 'x y', PAGE)).toBe('https://api.example.com/?q=x%20y&ref=docs.example.com');
  });

  test('a user variable whose name starts with $ is still substituted', () => {
    const vars = [{ name: '$URL', defaultValue: 'custom.example.com' }];
    expect(substituteEnvVars('https://{{$URL}}/?q=%s', 'NO_ENV', vars, [])).toBe('https://custom.example.com/?q=%s');
  });
});
