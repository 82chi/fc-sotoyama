const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const ts = require('typescript');
require.extensions['.ts'] = (module, filename) => {
  module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS },
  }).outputText, filename);
};
const config = require('../src/lib/app-config.ts');
const updates = require('../src/lib/updates.ts');
const { formatEventShareText } = require('../src/lib/event-share.ts');

test('v1.2 version and exactly one loading notice; old notice/read-key unchanged', () => {
  assert.equal(config.APP_VERSION, 'v1.2');
  assert.equal(updates.latestUpdateId, 'v1.2-loading-ui');
  assert.equal(updates.appUpdates.length, 2);
  assert.equal(updates.appUpdates[0].version, 'v1.2');
  assert.equal(updates.appUpdates[0].date, null);
  assert.equal(updates.appUpdates[0].sections.length, 0);
  assert.equal(updates.appUpdates[0].title.ja, '読み込み中の表示を改善しました');
  assert.deepEqual(updates.appUpdates.slice(1), require('./fixtures/v1.1-updates.json'));
  assert.equal(updates.LAST_READ_VERSION_KEY, 'fc-sotoyama-last-read-version');
});
test('sharing keeps the existing production homepage in both languages', () => {
  assert.equal(config.getAppHomeUrl, undefined);
  for (const language of ['ja', 'en']) {
    const text = formatEventShareText({ id: 'fixture', date: '2099-10-10', time: '19:45', venue: 'QA架空会場' }, { join: 2, pending: 1 }, language);
    assert.ok(text.includes('https://fc-sotoyama.vercel.app/'));
    assert.ok(!text.includes('localhost'));
  }
});
test('DB/API/environment/dependency files match v1.1 (line-ending normalized)', () => {
  const baseline = require('./fixtures/v1.1-protected-files.json');
  for (const [relative, expected] of Object.entries(baseline)) {
    const actual = crypto.createHash('sha256').update(fs.readFileSync(path.resolve(__dirname, '..', relative), 'utf8').replace(/\r\n/g, '\n')).digest('hex');
    assert.equal(actual, expected, relative);
  }
  assert.ok(!fs.existsSync(path.resolve(__dirname, '../docs/development/phase-0.md')));
  assert.ok(!fs.existsSync(path.resolve(__dirname, 'phase0.test.cjs')));
});
