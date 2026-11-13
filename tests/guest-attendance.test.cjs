const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');

function compile(relative, dependencies = {}) {
  const input = fs.readFileSync(path.resolve(__dirname, '..', relative), 'utf8');
  const js = ts.transpileModule(input, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
  const exports = {};
  vm.runInNewContext(js, {
    exports, Request, URL, TextDecoder, Number,
    require: name => Object.hasOwn(dependencies, name) ? dependencies[name] : require(name),
  });
  return exports;
}

const helpers = compile('src/lib/guest-attendance.ts');
const history = compile('src/lib/guest-history.ts', { './guest-attendance': helpers });
const { guestNameKey, guestDisplayName, countGuestResponses } = helpers;
const eventId = '10000000-0000-4000-8000-000000000001';
const id = '20000000-0000-4000-8000-000000000001';
const row = {
  id, event_id: eventId, name: 'たろう', name_key: 'たろう', name_number: 1, status: 'join', comment: 'test',
  created_at: '2026-01-01T00:00:00Z', updated_at: '2026-01-01T00:00:00Z', cancelled_at: null, version: 1,
};

function api(results, reads = []) {
  const state = { batches: [], queries: [] };
  const sql = (fragments, ...values) => {
    const query = { text: fragments.join('?'), values };
    state.queries.push(query);
    return Object.assign(query, { then: resolve => resolve(reads) });
  };
  sql.transaction = (batch, options) => {
    state.batches.push({ batch, options });
    return Promise.resolve(results);
  };
  const validation = compile('src/lib/server/validation.ts', { 'server-only': {}, '@/lib/mock-data': { members: [] } });
  const route = compile('src/app/api/guest-responses/route.ts', {
    '@/lib/guest-attendance': helpers, '@/lib/server/db': { sql }, '@/lib/server/validation': validation,
  });
  return { route, state };
}

function write(method, body, headers = {}) {
  return new Request('http://localhost/api/guest-responses', {
    method, body: JSON.stringify(body), headers: { 'Content-Type': 'application/json', ...headers },
  });
}
const create = { id, eventId, name: 'たろう', status: 'join', comment: 'test' };

test('same-name key normalizes width and spaces, without changing the display name', () => {
  assert.equal(guestNameKey('　Ｔａｒｏ　山田　'), 'taro 山田');
  assert.equal(guestNameKey('Taro   山田'), 'taro 山田');
  assert.equal(guestDisplayName({ name: 'Ｔａｒｏ', nameNumber: 2 }, 'ja'), 'Ｔａｒｏ（2）');
  assert.equal(guestDisplayName({ name: 'Ｔａｒｏ', nameNumber: 2 }, 'en'), 'Ｔａｒｏ (2)');
});

test('cancelled guests are not counted and history changes only its own key', () => {
  const counts = countGuestResponses([
    { status: 'join', cancelledAt: null }, { status: 'join', cancelledAt: '2026-01-01' }, { status: 'absent', cancelledAt: null },
  ]);
  assert.equal(JSON.stringify(counts), '{"join":1,"pending":0,"absent":1}');
  const data = new Map([['fc-sotoyama-member-id', 'm1'], [history.GUEST_HISTORY_KEY, 'invalid']]);
  const storage = { getItem: key => data.get(key), setItem: (key, value) => data.set(key, value) };
  assert.equal(history.readGuestHistory(storage).length, 0);
  history.updateGuestHistory(storage, 'Taro', 'add');
  history.updateGuestHistory(storage, 'Ｔａｒｏ', 'add');
  assert.equal(data.get(history.GUEST_HISTORY_KEY), '["Ｔａｒｏ"]');
  history.updateGuestHistory(storage, 'Taro', 'remove');
  assert.equal(data.get(history.GUEST_HISTORY_KEY), '[]');
  assert.equal(data.get('fc-sotoyama-member-id'), 'm1');
});

test('invalid, oversized and cross-origin payloads never reach SQL', async () => {
  const { route, state } = api([]);
  for (const body of [{ ...create, name: '  ' }, { ...create, status: 'other' }, { ...create, id: 'm1' },
    { ...create, comment: 'x'.repeat(9000) }, { ...create, allowDuplicate: 'true' }, { ...create, name: 'a\nb' }]) {
    assert.equal((await route.POST(write('POST', body))).status, 400);
  }
  assert.equal((await route.POST(write('POST', create, { Origin: 'https://example.invalid' }))).status, 403);
  assert.equal((await route.PATCH(write('PATCH', { id, eventId, version: 0, action: 'restore' }))).status, 400);
  assert.equal(state.queries.length, 0);
});

test('home API returns only active counts, never guest names or comments', async () => {
  const { route, state } = api([], [{ event_id: eventId, status: 'join', total: 2, name: 'not returned', comment: 'not returned' }]);
  const res = await route.GET(new Request('http://localhost/api/guest-responses'));
  assert.deepEqual(await res.json(), { [eventId]: { join: 2, pending: 0, absent: 0 } });
  assert.match(state.queries[0].text, /e\.deleted_at is null and g\.cancelled_at is null/);
});

test('create checks active event under a transaction lock and handles duplicates, retries and rate limit', async () => {
  const locked = [{ id: eventId }];
  const conflict = api([locked, [], [{ ...row, id: eventId }], [{ total: 1 }]]);
  const res = await conflict.route.POST(write('POST', create));
  assert.equal(res.status, 409);
  assert.equal((await res.json()).code, 'DUPLICATE_NAME');
  assert.match(conflict.state.batches[0].batch[0].text, /deleted_at is null for no key update/);
  assert.match(conflict.state.batches[0].batch[1].text, /on conflict \(id\) do nothing/);
  assert.equal(conflict.state.batches[0].options.isolationLevel, 'ReadCommitted');
  const inserted = await api([locked, [{ ...row, name_number: 2 }], [], []]).route.POST(write('POST', { ...create, allowDuplicate: true }));
  assert.equal(inserted.status, 201);
  assert.equal((await inserted.json()).nameNumber, 2);
  assert.equal((await api([locked, [], [row], []]).route.POST(write('POST', create))).status, 200);
  assert.equal((await api([locked, [], [], [{ total: 20 }]]).route.POST(write('POST', create))).status, 429);
  assert.equal((await api([[], [], [], []]).route.POST(write('POST', create))).status, 404);
});

test('guest edit/cancel/restore stays scoped to event, ID and version; stale updates fail', async () => {
  const body = { id, eventId, version: 1, action: 'cancel' };
  const current = { ...row, version: 2, cancelled_at: row.updated_at };
  const stale = api([[{ id: eventId }], [], [current]]);
  assert.equal((await stale.route.PATCH(write('PATCH', body))).status, 409);
  const statement = stale.state.batches[0].batch[1].text;
  assert.match(statement, /update guest_responses/);
  assert.match(statement, /g\.id = \? and g\.event_id = \? and g\.version = \?/);
  assert.doesNotMatch(statement, /\bdelete\b/i);
  const restored = api([[{ id: eventId }], [{ ...current, cancelled_at: null, version: 3 }], []]);
  const res = await restored.route.PATCH(write('PATCH', { ...body, action: 'restore', version: 2 }));
  assert.equal((await res.json()).comment, 'test');
});
