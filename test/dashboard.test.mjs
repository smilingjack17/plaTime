import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { runInNewContext } from 'node:vm';

const [script, html, css, themeInitializer] = await Promise.all([
  readFile(new URL('../public/app.js', import.meta.url), 'utf8'),
  readFile(new URL('../public/index.html', import.meta.url), 'utf8'),
  readFile(new URL('../public/styles.css', import.meta.url), 'utf8'),
  readFile(new URL('../public/theme-init.js', import.meta.url), 'utf8').catch((error) => {
    if (error.code === 'ENOENT') return '';
    throw error;
  }),
]);

const validToken = 'Az0_-'.repeat(12) + 'Az0_';
const status = { connected: true, onlineId: 'Example account', lastUpdated: null };

class DashboardElement {
  dataset = {};
  attributes = {};
  listeners = new Map();
  children = new Map();
  nodes = [];
  styleValues = {};
  style = { setProperty(name, value) { this.owner.styleValues[name] = String(value); }, owner: this };
  classList = { add() {}, remove() {}, toggle() {}, contains() { return false; } };
  value = '';
  content = '';

  addEventListener(type, listener) {
    this.listeners.set(type, listener);
  }

  dispatch(type, event = {}) {
    return this.listeners.get(type)?.(event);
  }

  append(...nodes) { this.nodes.push(...nodes); }
  replaceChildren(...nodes) { this.nodes = [...nodes]; }
  removeAttribute() {}
  setAttribute(name, value) { this.attributes[name] = String(value); }
  getAttribute(name) { return this.attributes[name] ?? null; }
  querySelector(selector) {
    if (!this.children.has(selector)) this.children.set(selector, new DashboardElement());
    return this.children.get(selector);
  }
  querySelectorAll() { return []; }

  checkValidity() {
    return /^[A-Za-z0-9_-]{64}$/.test(this.value);
  }
}

async function startDashboard(routes, { systemDark = false } = {}) {
  const elements = new Map();
  const calls = [];
  const storedValues = new Map();
  const element = (id) => {
    if (!elements.has(id)) elements.set(id, new DashboardElement());
    return elements.get(id);
  };
  const meta = element('meta[name="color-scheme"]');
  meta.content = 'light dark';
  const localStorage = {
    getItem(key) { return storedValues.get(key) ?? null; },
    setItem(key, value) { storedValues.set(key, value); },
    removeItem(key) { storedValues.delete(key); },
  };
  const systemMediaQuery = { matches: systemDark, listeners: new Map() };
  systemMediaQuery.addEventListener = (type, listener) => systemMediaQuery.listeners.set(type, listener);
  const windowListeners = new Map();
  const documentElement = { dataset: {} };
  const window = {
    matchMedia: () => systemMediaQuery,
    addEventListener: (type, listener) => windowListeners.set(type, listener),
  };
  element('#game-table').tHead = { rows: [{ cells: [] }] };
  element('#platform-filter').value = 'all';

  runInNewContext(themeInitializer, {
    document: { querySelector: element, documentElement },
    localStorage,
  }, { filename: 'public/theme-init.js' });

  await runInNewContext(script, {
    document: {
      querySelector: element,
      querySelectorAll: () => [],
      documentElement,
      createElement: () => new DashboardElement(),
      createElementNS: () => new DashboardElement(),
    },
    window,
    localStorage,
    HTMLButtonElement: DashboardElement,
    async fetch(path, options) {
      calls.push([path, options.method ?? 'GET']);
      const { payload, ok = true } = routes[path] ?? {};
      return { ok, json: async () => payload };
    },
  }, { filename: 'public/app.js' });

  return {
    element,
    calls,
    localStorage,
    storedKeys: () => [...storedValues.keys()],
    meta,
    documentElement,
    systemMediaQuery,
    windowListeners,
  };
}

function translationsFromSource() {
  const source = script.match(/const translations = (\{[\s\S]*?\n\});\n\nconst apiMessageKeys/)?.[1];
  assert.ok(source, 'translation dictionaries must remain directly testable');
  return JSON.parse(JSON.stringify(runInNewContext(`(${source})`)));
}

test('failed account restoration leaves reconnect and exit available in the same tab', async () => {
  const { element, calls } = await startDashboard({
    '/api/status': { payload: status },
    '/api/games': { ok: false, payload: { code: 'NETWORK_ERROR' } },
    '/api/exit': { payload: { ok: true } },
  });

  assert.deepEqual(calls, [['/api/status', 'GET'], ['/api/games', 'GET']]);
  assert.equal(element('#welcome').hidden, false);
  assert.equal(element('#dashboard').hidden, true);
  assert.equal(element('#welcome-exit').disabled, false);

  const input = element('#npsso');
  input.value = validToken;
  input.dispatch('input');
  assert.equal(element('#connect-button').disabled, false);

  await element('#welcome-exit').dispatch('click');
  assert.deepEqual(calls.at(-1), ['/api/exit', 'POST']);
  assert.match(element('#live-status').textContent, /local app has closed/);
});

test('dashboard total distinguishes missing durations from a reported zero', async () => {
  const game = { title: 'Example game', platform: 'PS5', durationSeconds: null };

  for (const [games, expected] of [
    [[game], 'Not reported'],
    [[game, { ...game, durationSeconds: 0 }], '0 min'],
  ]) {
    const { element } = await startDashboard({
      '/api/status': { payload: status },
      '/api/games': { payload: games },
    });
    assert.equal(element('#dashboard').hidden, false);
    assert.equal(element('#total-playtime').textContent, expected);
  }
});

test('most-played chart renders proportional SVG bars and declares reduced-motion-safe animation', async () => {
  const { element } = await startDashboard({
    '/api/status': { payload: status },
    '/api/games': { payload: [
      { title: 'Longest game', durationSeconds: 7200 },
      { title: 'Half as long', durationSeconds: 3600 },
    ] },
  });
  const items = element('#top-games').nodes;
  assert.equal(items.length, 2);
  const svgFor = (item) => item.nodes[3].nodes[0];
  assert.equal(svgFor(items[0]).nodes[0].getAttribute('width'), '100');
  assert.equal(svgFor(items[1]).nodes[0].getAttribute('width'), '50');
  assert.equal(items[0].nodes[3].getAttribute('aria-hidden'), 'true');
  assert.equal(items[0].styleValues['--playtime-list-index'], '1');
  assert.equal(items[1].styleValues['--playtime-list-index'], '2');
  assert.match(css, /@media\s*\(prefers-reduced-motion:\s*no-preference\)[\s\S]*playtime-fill/);
  assert.match(css, /@media\s*\(prefers-reduced-motion:\s*reduce\)/);
});

test('trophy groups reveal when only a small part intersects the scroll viewport', () => {
  assert.match(
    script,
    /root: el\.trophyDialog\.querySelector\('\.trophy-dialog-content'\),\s*threshold: 0\s*\}\)/,
    'long trophy groups must reveal on any intersection, not only when 8% of the group is visible',
  );
});

test('every supported locale has complete messages and matching interpolation placeholders', () => {
  const translations = translationsFromSource();
  const expectedLocales = ['en', 'tr', 'de', 'fr', 'ja', 'es', 'zh', 'pt', 'it', 'ko'];
  assert.deepEqual(Object.keys(translations).sort(), expectedLocales.sort());

  const englishKeys = Object.keys(translations.en).sort();
  const placeholders = (message) => [...message.matchAll(/\{([a-zA-Z]+)\}/g)]
    .map((match) => match[1])
    .sort();
  for (const language of expectedLocales) {
    assert.deepEqual(Object.keys(translations[language]).sort(), englishKeys, `${language} must translate every English message`);
    for (const key of englishKeys) {
      assert.equal(typeof translations[language][key], 'string', `${language}.${key} must be text`);
      assert.ok(translations[language][key].trim(), `${language}.${key} must not be empty`);
      assert.deepEqual(placeholders(translations[language][key]), placeholders(translations.en[key]), `${language}.${key} must preserve placeholders`);
    }
  }
});

test('language selector lists native names and selection updates the document locale', async () => {
  const optionMarkup = html.match(/<select\b[^>]*id="language-select"[^>]*>([\s\S]*?)<\/select>/)?.[1] ?? '';
  const locales = [
    ['en', 'en-US', 'English'], ['tr', 'tr-TR', 'Türkçe'], ['de', 'de-DE', 'Deutsch'],
    ['fr', 'fr-FR', 'Français'], ['ja', 'ja-JP', '日本語'], ['es', 'es-ES', 'Español'],
    ['zh', 'zh-CN', '简体中文'], ['pt', 'pt-BR', 'Português (Brasil)'],
    ['it', 'it-IT', 'Italiano'], ['ko', 'ko-KR', '한국어'],
  ];
  for (const [code, locale, label] of locales) {
    const option = [...optionMarkup.matchAll(/<option\b([^>]*)>([^<]*)<\/option>/g)]
      .find(([, attributes]) => attributes.includes(`value="${code}"`) && attributes.includes(`lang="${locale}"`));
    assert.equal(option?.[2], label);
  }

  const { element, documentElement } = await startDashboard({
    '/api/status': { payload: { connected: false, onlineId: null, lastUpdated: null, count: 0 } },
  });
  const selector = element('#language-select');
  assert.equal(documentElement.lang, 'en-US');
  for (const [code, locale] of locales) {
    selector.value = code;
    selector.dispatch('change');
    assert.equal(selector.value, code);
    assert.equal(documentElement.lang, locale);
  }
});

test('NPSSO input uses a valid HTML pattern and accepts the intended token characters', () => {
  const tokenInput = html.match(/<input\b[^>]*\bid="npsso"[^>]*>/)?.[0];
  const pattern = tokenInput?.match(/\bpattern="([^"]+)"/)?.[1];
  assert.ok(pattern, 'NPSSO input must set a character pattern');

  let regex;
  assert.doesNotThrow(() => { regex = new RegExp(`^(?:${pattern})$`, 'v'); });
  assert.equal(regex.test(validToken), true);
  assert.equal(regex.test(`${validToken.slice(1)}!`), false);
  assert.equal(regex.test(validToken.slice(1)), false);
});

test('theme bootstrap applies only a saved light or dark preference before styles load', () => {
  for (const [stored, expected] of [['dark', 'dark'], ['light', 'light'], ['unexpected', 'light dark'], [null, 'light dark']]) {
    const meta = { content: 'light dark' };
    const documentElement = { dataset: {} };
    runInNewContext(themeInitializer, {
      document: { querySelector: () => meta, documentElement },
      localStorage: { getItem: () => stored },
    }, { filename: 'public/theme-init.js' });
    assert.equal(meta.content, expected);
    assert.equal(documentElement.dataset.theme ?? null, expected === 'light dark' ? null : expected);
  }
});

test('theme toggle stores only an explicit override and returns to system mode on the next toggle', async () => {
  const { element, localStorage, storedKeys, meta } = await startDashboard({
    '/api/status': { payload: { connected: false, onlineId: null, lastUpdated: null, count: 0 } },
  });
  const toggle = element('#theme-toggle');

  assert.equal(meta.content, 'light dark');
  assert.equal(toggle.getAttribute('aria-pressed'), 'false');
  toggle.dispatch('click');
  assert.equal(meta.content, 'dark');
  assert.equal(toggle.getAttribute('aria-pressed'), 'true');
  assert.equal(localStorage.getItem('playtime-color-scheme'), 'dark');
  assert.deepEqual(storedKeys(), ['playtime-color-scheme']);

  toggle.dispatch('click');
  assert.equal(meta.content, 'light dark');
  assert.equal(toggle.getAttribute('aria-pressed'), 'false');
  assert.equal(localStorage.getItem('playtime-color-scheme'), null);
  assert.deepEqual(storedKeys(), []);
});

test('theme, privacy, and generic project attribution are present in the page', () => {
  assert.match(html, /<meta name="color-scheme" content="light dark">/);
  assert.match(html, /<script src="\/theme-init\.js"><\/script>\s*<link rel="stylesheet"/);
  assert.match(html, /<button[^>]*id="theme-toggle"[^>]*type="button"[^>]*aria-pressed="false"/);
  assert.match(html, /NPSSO is a password-equivalent[\s\S]*127\.0\.0\.1[\s\S]*Sony over HTTPS[\s\S]*theme preference/);
  const footer = html.match(/<footer\b[^>]*>([\s\S]*?)<\/footer>/)?.[1] ?? '';
  assert.equal((footer.match(/<span\b/g) ?? []).length, 1);
  assert.match(footer, /Unofficial personal dashboard/);
});
