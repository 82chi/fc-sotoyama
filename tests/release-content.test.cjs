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

test('v1.4 version and guest notice; old notices/read-key unchanged', () => {
  const [latest, v13, v12, ...older] = updates.appUpdates;
  assert.equal(config.APP_VERSION, 'v1.4');
  assert.equal(updates.latestUpdateId, 'v1.4-guest-attendance');
  assert.equal(updates.appUpdates.length, 4);
  assert.equal(new Set(updates.appUpdates.map(update => update.id)).size, 4);
  assert.equal(latest.id, updates.latestUpdateId);
  assert.equal(latest.version, config.APP_VERSION);
  assert.equal(latest.date, '2026-11-14');
  assert.deepEqual(latest.title, { ja: 'ゲストの出欠回答に対応しました', en: 'Guest attendance is now supported' });
  for (const language of ['ja', 'en']) {
    assert.equal(latest.summary[language].split('\n').filter(line => line.startsWith('• ')).length, 5);
  }
  assert.equal(v13.id, 'v1.3-ui');
  assert.equal(v13.version, 'v1.3');
  assert.equal(v13.date, '2026-11-12');
  assert.equal(v13.sections.length, 0);
  assert.deepEqual(v13.title, { ja: '操作性を改善しました', en: 'Usability improvements' });
  assert.deepEqual(v13.summary.ja.split('\n'), [
    'ホーム画面の予定表示を見やすく調整しました。',
    '',
    '• 開催までの残り時間の表示を改善',
    '• 不要な更新ボタンを削除',
    '• 参加者の並び替えを「背番号順／名前順」の2種類に整理',
  ]);
  assert.equal(v13.summary.en.split('\n').filter(line => line.startsWith('• ')).length, 3);
  assert.equal(v12.id, 'v1.2-loading-ui');
  assert.equal(v12.version, 'v1.2');
  assert.equal(v12.date, '2026-10-23');
  assert.equal(v12.title.ja, '読み込み中の表示を改善しました');
  assert.deepEqual(older, require('./fixtures/v1.1-updates.json'));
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
