const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const ts = require('typescript');

function compile(relativePath, dependencies = {}, globals = {}) {
  const source = fs.readFileSync(path.resolve(__dirname, '..', relativePath), 'utf8');
  const code = ts.transpileModule(source, { compilerOptions: {
    module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true,
  }}).outputText;
  const exports = {};
  vm.runInNewContext(code, { ...globals, exports, require: name => {
    if (Object.hasOwn(dependencies, name)) return dependencies[name];
    if (name.endsWith('.module.css')) return { __esModule: true, default: new Proxy({}, { get: (_, key) => String(key) }) };
    return require(name);
  }});
  return exports;
}
const { translations } = compile('src/lib/settings.ts');
const { HomeLoading } = compile('src/components/home-loading.tsx');
function deferred() {
  let resolve, reject;
  const promise = new Promise((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve, reject };
}
const flush = () => new Promise(resolve => setImmediate(resolve));

function mount(language = 'ja') {
  let cursor = 0, first = true, calls = 0;
  const slots = [], effects = [], requests = [], cleanups = [];
  const document = Object.assign(new EventTarget(), { visibilityState: 'visible' });
  const window = new EventTarget();
  const hooks = { ...React,
    useState: initial => {
      const index = cursor++;
      if (!(index in slots)) slots[index] = initial;
      return [slots[index], value => { slots[index] = typeof value === 'function' ? value(slots[index]) : value; }];
    },
    useRef: initial => { const index = cursor++; return slots[index] ||= { current: initial }; },
    useCallback: callback => callback,
    useEffect: effect => { if (first) effects.push(effect); },
  };
  const dependencies = {
    react: hooks,
    '@/components/app-shell': { useSettings: () => ({ language, t: key => translations[language][key] }) },
    '@/lib/guest-copy': compile('src/lib/guest-copy.ts'),
    '@/lib/guest-repository': { guestRepository: { counts: () => Promise.resolve({}) } },
    '@/components/home-loading': { HomeLoading },
    '@/components/ui': {
      Header: props => {
        assert.equal(props.onRefresh, undefined);
        return React.createElement('header', null, 'FC SOTOYAMA');
      },
      EventCard: ({ event }) => React.createElement('article', null, event.venue),
      isPast: () => false,
    },
    '@/lib/event-repository': { eventRepository: {
      listEvents: () => { calls++; const request = deferred(); requests.push(request); return request.promise; },
      listResponses: () => Promise.resolve([]),
    } },
  };
  const { default: Home } = compile('src/app/page.tsx', dependencies, { document, window });
  const render = () => { cursor = 0; const html = renderToStaticMarkup(React.createElement(Home)); first = false; return html; };
  const initial = render();
  effects.forEach(effect => { const cleanup = effect(); if (cleanup) cleanups.push(cleanup); });
  const visibility = value => {
    document.visibilityState = value;
    document.dispatchEvent(new Event('visibilitychange'));
  };
  const pageShow = persisted => window.dispatchEvent(Object.assign(new Event('pageshow'), { persisted }));
  return { initial, render, visibility, pageShow, requests, calls: () => calls, unmount: () => cleanups.forEach(cleanup => cleanup()) };
}

for (const language of ['ja', 'en']) {
  test(`${language}: loading never shows empty state; success displays events`, async () => {
    const home = mount(language);
    assert.ok(home.initial.includes(translations[language].loading));
    assert.ok(!home.initial.includes(translations[language].noEvents));
    assert.equal((home.initial.match(/class="card event skeleton"/g) || []).length, 3);
    home.requests[0].resolve([{ id: 'mock', venue: '架空テスト会場', date: '2099-10-10' }]);
    await flush();
    const html = home.render();
    assert.ok(html.includes('架空テスト会場'));
    assert.ok(!html.includes('aria-busy="true"'));
  });
  test(`${language}: successful empty result shows empty state only after resolving`, async () => {
    const home = mount(language);
    home.requests[0].resolve([]);
    await flush();
    assert.ok(home.render().includes(translations[language].noEvents));
  });
  test(`${language}: error exits loading without showing empty state; retry recovers`, async () => {
    const home = mount(language);
    home.requests[0].reject(new Error('mock network failure'));
    await flush();
    const html = home.render();
    assert.ok(html.includes(translations[language].refreshFailed));
    assert.ok(!html.includes(translations[language].noEvents));
    assert.ok(!html.includes('aria-busy="true"'));
    home.visibility('visible');
    home.requests[1].resolve([]);
    await flush();
    assert.ok(home.render().includes(translations[language].noEvents));
  });
}

test('returning preserves existing events, prevents duplicate requests, and preserves data on failure', async () => {
  const home = mount();
  home.requests[0].resolve([{ id: 'mock', venue: '保持する架空会場', date: '2099-10-10' }]);
  await flush(); home.render();
  home.visibility('hidden');
  home.pageShow(false);
  assert.equal(home.calls(), 1);
  home.visibility('visible');
  home.pageShow(true);
  assert.equal(home.calls(), 2);
  const html = home.render();
  assert.ok(html.includes('保持する架空会場'));
  assert.ok(html.includes('aria-busy="true"'));
  assert.ok(!html.includes('class="card event skeleton"'));
  home.requests[1].reject(new Error('mock refresh failed'));
  await flush();
  const failed = home.render();
  assert.ok(failed.includes('保持する架空会場'));
  assert.ok(!failed.includes('aria-busy="true"'));
});

test('loading supports reduced motion and dark theme without artificial fetch delay', () => {
  const css = fs.readFileSync(path.resolve(__dirname, '../src/components/home-loading.module.css'), 'utf8');
  assert.ok(css.includes('prefers-reduced-motion:reduce'));
  assert.ok(css.includes('animation:none'));
  assert.ok(css.includes(':global(.theme-dark)'));
  assert.ok(!fs.readFileSync(path.resolve(__dirname, '../src/app/page.tsx'), 'utf8').includes('setTimeout(resolve'));
});
test('refreshing an empty result does not show a premature empty state', async () => {
  const home = mount();
  home.requests[0].resolve([]);
  await flush(); home.render();
  home.pageShow(true);
  assert.ok(!home.render().includes(translations.ja.noEvents));
  home.requests[1].reject(new Error('mock refresh failure'));
  await flush();
  const html = home.render();
  assert.ok(html.includes(translations.ja.refreshFailed));
  assert.ok(!html.includes(translations.ja.noEvents));
});

test('restoring a cached page reloads, and unmount removes both listeners', async () => {
  const home = mount();
  home.requests[0].resolve([]);
  await flush();
  home.pageShow(true);
  assert.equal(home.calls(), 2);
  home.requests[1].resolve([]);
  await flush();
  home.unmount();
  home.visibility('visible');
  home.pageShow(true);
  assert.equal(home.calls(), 2);
});

test('countdown wording retains JST boundaries and English singular forms', () => {
  const { eventCountdown } = compile('src/components/ui.tsx', {
    'next/link': {},
    '@/lib/device-member': {},
    '@/lib/date-time': compile('src/lib/date-time.ts'),
    '@/lib/event-share': {},
    '@/lib/app-config': {},
    './app-shell': {},
  });
  const now = new Date('2026-11-12T06:45:00Z'); // 15:45 JST
  for (const [date, time, ja, en] of [
    ['2026-11-19', '19:45', '7日後', 'In 7 days'],
    ['2026-11-13', '19:45', '明日', 'Tomorrow'],
    ['2026-11-12', '19:45', '4時間後', 'In 4 hours'],
    ['2026-11-12', '16:45', '1時間後', 'In 1 hour'],
    ['2026-11-12', '16:44', 'まもなく', 'Starting soon'],
    ['2026-11-12', '15:45', '開始済み', 'Started'],
    ['2026-11-11', '19:45', null, null],
  ]) {
    assert.equal(eventCountdown({ date, time }, 'ja', now), ja);
    assert.equal(eventCountdown({ date, time }, 'en', now), en);
  }
});
