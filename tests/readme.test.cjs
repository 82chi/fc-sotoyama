const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const ts = require('typescript');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

const pagePath = path.resolve(__dirname, '../src/app/settings/readme/page.tsx');
const appVersion = fs.readFileSync(path.resolve(__dirname, '../src/lib/app-config.ts'), 'utf8').match(/APP_VERSION = "([^"]+)"/)[1];
const originalRequire = Module.prototype.require;
let language = 'ja';
let pushTarget;
Module.prototype.require = function (id) {
  if (id === 'next/navigation') return { useRouter: () => ({ push: value => { pushTarget = value; } }) };
  if (id === '@/components/app-shell') return { useSettings: () => ({ language, t: () => language === 'ja' ? '設定' : 'Settings' }) };
  if (id === '@/lib/app-config') return { APP_VERSION: appVersion };
  if (id.endsWith('.module.css')) return {};
  return originalRequire.call(this, id);
};
const compiled = ts.transpileModule(fs.readFileSync(pagePath, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
}).outputText;
const pageModule = new Module(pagePath, module);
pageModule.filename = pagePath;
pageModule.paths = module.paths;
pageModule._compile(compiled, pagePath);

test('README renders both languages, roles and the understated version without private links', () => {
  for (language of ['ja', 'en']) {
    const html = renderToStaticMarkup(React.createElement(pageModule.exports.default));
    assert.ok(html.includes('README'));
    assert.ok(html.includes('FC SOTOYAMA'));
    assert.ok(html.includes(language === 'ja' ? '予定の作成・共有' : 'Create and share events'));
    assert.ok(html.includes(language === 'ja' ? '出欠回答・変更・コメント' : 'Submit and edit attendance'));
    for (const value of ['Frontend', 'Styling', 'Backend / API', 'Database', 'Hosting', 'Neon PostgreSQL', 'Next.js Route Handlers', `<small>${appVersion}</small>`]) assert.ok(html.includes(value));
    assert.ok(!/<a(?:\s|>)/.test(html));
    assert.ok(!html.includes('DATABASE_URL'));
    assert.ok(!html.includes('Messaging API'));
    pageModule.exports.default().props.children[0].props.onClick();
    assert.equal(pushTarget, '/settings');
  }
});
test('README is immediately below Updates without changing its unread behavior', () => {
  const settings = fs.readFileSync(path.resolve(__dirname, '../src/app/settings/page.tsx'), 'utf8');
  assert.match(settings, /href="\/settings\/updates"[\s\S]*?hasUnreadUpdates[\s\S]*?href="\/settings\/readme"/);
  assert.ok(!fs.readFileSync(pagePath, 'utf8').includes('markUpdatesRead'));
});
