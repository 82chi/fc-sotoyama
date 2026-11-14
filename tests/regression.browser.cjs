// Real Next.js pages with in-memory API responses only. No real API/DB is used.
const assert = require('node:assert/strict');
const test = require('node:test');
const { chromium } = require('playwright');
const { startLocalApp, installLocalTransport } = require('./helpers/local-app.cjs');
const productionHomeUrl = require('node:fs').readFileSync(require('node:path').resolve(__dirname, '../src/lib/app-config.ts'), 'utf8').match(/PRODUCTION_HOME_URL = "([^"]+)"/)[1];
let app, browser;
test.before(async () => {
  app = await startLocalApp();
  browser = await chromium.launch({ headless: true, channel: 'chrome' });
});
test.after(async () => { await browser?.close(); await app?.stop(); });

const id = '10000000-0000-4000-8000-000000000001';
const pastId = '10000000-0000-4000-8000-000000000002';
const fixtureNow = new Date('2026-11-12T06:45:00Z');
function fixture() {
  const events = [
    { id, date: '2026-11-14', time: '19:45', venue: 'QA架空会場', venueUrl: 'https://example.invalid/venue', notes: 'QA架空の備考' },
    { id: pastId, date: '2000-01-01', time: '19:00', venue: 'QA過去の会場', notes: '' },
  ];
  const responses = ['join', 'pending', 'absent'].map((status, index) => ({ eventId: id, memberId: `m${index + 1}`, status, comment: '', updatedAt: '2026-01-01T00:00:00Z' }));
  responses.push(...['m4', 'm24'].map(memberId => ({ eventId: id, memberId, status: 'join', comment: '', updatedAt: '2026-01-01T00:00:00Z' })));
  const deleted = new Set();
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  const guests = [];
  const state = { events, responses, guests, deleted, release, mode: 'success', guestFailure: false };
  state.handle = async (route, url) => {
    const method = route.request().method();
    const body = method === 'GET' ? null : route.request().postDataJSON();
    const json = (value, status = 200) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(value) });
    if (url.pathname === '/api/guest-responses') {
      if (state.guestFailure) return json({ code: 'FAILED' }, 500);
      const eventId = method === 'GET' ? url.searchParams.get('eventId') : body.eventId;
      const rows = guests.filter(guest => guest.eventId === eventId && !deleted.has(guest.eventId));
      if (method === 'GET' && eventId) return json(rows);
      if (method === 'GET') {
        const counts = {};
        for (const guest of guests) {
          if (guest.cancelledAt || deleted.has(guest.eventId)) continue;
          const eventCounts = counts[guest.eventId] ??= { join: 0, pending: 0, absent: 0 };
          eventCounts[guest.status]++;
        }
        return json(counts);
      }
      if (!events.some(event => event.id === eventId && !deleted.has(eventId))) return json({ code: 'NOT_FOUND' }, 404);
      const nameKey = value => value.normalize('NFKC').trim().replace(/\s+/gu, ' ').toLowerCase();
      const sameName = body.name ? rows.filter(row => row.id !== body.id && nameKey(row.name) === nameKey(body.name)) : [];
      const guest = rows.find(row => row.id === body.id);
      if (method === 'POST' && guest) return json(guest);
      if (method === 'PATCH' && (!guest || guest.version !== body.version)) return json({ code: 'CONFLICT' }, 409);
      const changesName = !guest || (body.action === 'edit' && nameKey(guest.name) !== nameKey(body.name));
      if (changesName && sameName.length && !body.allowDuplicate) return json({ code: 'DUPLICATE_NAME', matches: sameName }, 409);
      const nameNumber = Math.max(0, ...sameName.map(row => row.nameNumber)) + 1;
      const now = new Date().toISOString();
      if (method === 'POST') {
        const created = { id: body.id, eventId, name: body.name, nameNumber, status: body.status, comment: body.comment,
          createdAt: now, updatedAt: now, cancelledAt: null, version: 1 };
        guests.push(created);
        return json(created, 201);
      }
      if (body.action === 'edit') Object.assign(guest, { name: body.name, status: body.status, comment: body.comment, ...(changesName && { nameNumber }) });
      else guest.cancelledAt = body.action === 'cancel' ? now : null;
      guest.version++;
      guest.updatedAt = now;
      return json(guest);
    }
    if (url.pathname === '/api/events' && method === 'GET') {
      await gate;
      if (state.mode === 'error') return json({ error: 'QA simulated failure' }, 500);
      return json(state.mode === 'empty' ? [] : events.filter(event => !deleted.has(event.id)));
    }
    if (url.pathname === '/api/events' && method === 'POST') { events.push(body); return json(body); }
    if (url.pathname === '/api/responses' && method === 'GET') return json(responses.filter(response => !deleted.has(response.eventId) && (!url.searchParams.has('eventId') || response.eventId === url.searchParams.get('eventId'))));
    if (url.pathname === '/api/responses' && method === 'POST') {
      const previous = responses.findIndex(response => response.eventId === body.eventId && response.memberId === body.memberId);
      if (previous < 0) responses.push(body); else responses[previous] = body;
      return json(body);
    }
    const event = events.find(item => url.pathname === `/api/events/${item.id}`);
    if (event && method === 'GET') return json(event);
    if (event && method === 'PATCH') { Object.assign(event, body); return json(event); }
    if (event && method === 'DELETE') { deleted.add(event.id); return route.fulfill({ status: 204 }); }
    throw new Error(`Unexpected mock request: ${method} ${url.pathname}`);
  };
  return state;
}

async function setup(language, theme, state) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  await installLocalTransport(context, app.baseUrl, state.handle);
  await context.addInitScript(({ language, theme }) => {
    if (!localStorage.getItem('qa-initialized')) {
      localStorage.setItem('fc-sotoyama-language', language);
      localStorage.setItem('fc-sotoyama-theme', theme);
      localStorage.setItem('fc-sotoyama-last-read-version', 'v1.2-loading-ui');
      localStorage.setItem('qa-initialized', '1');
    }
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async value => { window.qaClipboard = value; } } });
  }, { language, theme });
  const page = await context.newPage();
  await page.clock.setFixedTime(fixtureNow);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => {
    if (message.type() === 'error') errors.push({ text: message.text(), url: message.location().url });
  });
  return { context, page, errors };
}

async function checkCardHeader(page, { sameRow = true } = {}) {
  const layout = await page.locator('.event-top').first().evaluate(header => {
    const box = element => element.getBoundingClientRect().toJSON();
    const date = header.querySelector('.date');
    const time = header.querySelector('.time');
    const badge = header.querySelector('.countdown');
    return { header: box(header), date: box(date), time: box(time), badge: box(badge), wrap: getComputedStyle(badge).whiteSpace };
  });
  const center = rect => (rect.top + rect.bottom) / 2;
  assert.ok(layout.date.right <= layout.time.left, JSON.stringify(layout));
  assert.ok(layout.badge.right <= layout.header.right + 1, JSON.stringify(layout));
  assert.ok(Math.abs(layout.badge.right - layout.header.right) <= 1, JSON.stringify(layout));
  if (sameRow) {
    assert.ok(layout.time.right <= layout.badge.left, JSON.stringify(layout));
    assert.ok(Math.abs(center(layout.time) - center(layout.badge)) <= 3, JSON.stringify(layout));
  } else {
    assert.ok(layout.time.right <= layout.badge.left || layout.time.bottom <= layout.badge.top, JSON.stringify(layout));
  }
  assert.equal(layout.wrap, 'nowrap');
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
}

for (const language of ['ja', 'en']) for (const theme of ['light', 'dark']) {
  test(`integrated pages, 390px ${language}/${theme}`, { timeout: 60000 }, async () => {
    const state = fixture();
    const { context, page, errors } = await setup(language, theme, state);
    try {
      await page.goto(app.baseUrl);
      assert.equal((await page.locator('header .brand small').innerText()).trim(), 'v1.4');
      await page.getByRole('status').waitFor();
      assert.equal(await page.locator('[role="status"] [class*="ball"]').evaluate(element => getComputedStyle(element, '::before').animationName), 'none');
      assert.equal(await page.getByText(language === 'ja' ? '予定はまだありません' : 'No events yet', { exact: true }).count(), 0);
      state.release();
      await page.getByText('QA架空会場', { exact: false }).waitFor();
      assert.equal(await page.getByRole('status').count(), 0);
      assert.equal(await page.locator('header .header-refresh').count(), 0);
      assert.equal(await page.locator('.card-chevron').count(), 0);
      assert.equal(await page.locator('.badge.countdown').innerText(), language === 'ja' ? '2日後' : 'In 2 days');
      await checkCardHeader(page);
      const venue = page.locator('.venue-link').first();
      assert.equal(await venue.getAttribute('href'), 'https://example.invalid/venue');
      assert.equal(await venue.getAttribute('target'), '_blank');
      if (language === 'ja' && theme === 'light') {
        // Stub the new tab so this exercises the real click without an external connection.
        await context.route('https://example.invalid/venue', route => route.fulfill({ body: 'QA venue' }));
        const [popup] = await Promise.all([page.waitForEvent('popup'), venue.click()]);
        await popup.waitForURL('https://example.invalid/venue');
        assert.equal(new URL(page.url()).pathname, '/');
        await popup.close();
        await page.locator('.copy-event-button').click();
        assert.ok((await page.evaluate(() => window.qaClipboard)).includes(productionHomeUrl));
        assert.equal(new URL(page.url()).pathname, '/');
        await page.locator('.card-response').click();
        await page.waitForURL(`**/events/${id}/respond`);
        await page.goBack();
        await page.locator('.event-card-hitarea').first().waitFor();
      }
      await page.locator('.event-card-hitarea').first().click();
      await page.locator('.accordion-trigger').first().waitFor();
      assert.deepEqual(await page.locator('.accordion-trigger').evaluateAll(elements => elements.map(element => element.getAttribute('aria-expanded'))), ['true', 'false', 'false']);
      await page.locator('.accordion-trigger').nth(1).click();
      assert.equal(await page.locator('.accordion-trigger').nth(1).getAttribute('aria-expanded'), 'true');
      await page.locator('.sort-trigger').click();
      assert.equal(await page.locator('.sort-trigger').innerText(), language === 'ja' ? '並び替え' : 'Sort');
      const options = page.locator('.sort-menu button');
      assert.deepEqual(await options.allTextContents(), language === 'ja' ? ['背番号順', '名前順'] : ['Number', 'Name']);
      assert.equal(await options.first().getAttribute('aria-pressed'), 'true');
      const goingNames = page.locator('.accordion-section.join .member .name');
      assert.deepEqual(await goingNames.allTextContents(), ['ともくん', 'お父さん', 'だいき']);
      await options.last().click();
      assert.deepEqual(await goingNames.allTextContents(), ['お父さん', 'だいき', 'ともくん']);
      await page.locator('.sort-trigger').click();
      await options.first().click();
      assert.deepEqual(await goingNames.allTextContents(), ['ともくん', 'お父さん', 'だいき']);
      if (language === 'ja' && theme === 'light') {
        await page.locator('a[href$="/respond"]').click();
        await page.locator('select').selectOption('m1');
        await page.locator('.choice.join').click();
        await page.locator('textarea').fill('QAコメント1');
        await page.locator('button[type="submit"]').click();
        await page.waitForURL(`**/events/${id}?updated=1`);
        await page.getByText('QAコメント1', { exact: true }).waitFor();
        assert.equal(await page.evaluate(() => localStorage.getItem('fc-sotoyama-member-id')), 'm1');
        await page.locator('a[href$="/respond"]').click();
        await page.locator('.choice.pending').click();
        await page.locator('textarea').fill('QAコメント2');
        await page.locator('button[type="submit"]').click();
        await page.waitForURL(`**/events/${id}?updated=1`);
        await page.locator('.accordion-trigger').first().waitFor();
        assert.equal(state.responses.filter(response => response.memberId === 'm1' && response.eventId === id).length, 1);
        assert.equal(state.responses.find(response => response.memberId === 'm1').status, 'pending');
        await page.locator('.accordion-trigger').nth(1).click();
        await page.getByText('QAコメント2', { exact: true }).waitFor();
        await page.locator('a[href$="/respond"]').click();
        await page.locator('select').selectOption('m2');
        await page.locator('.choice.absent').click();
        await page.locator('button[type="submit"]').click();
        await page.getByRole('dialog').waitFor();
        await page.locator('[role="dialog"] .secondary').click();
        assert.equal(state.responses.find(response => response.memberId === 'm2').status, 'pending');
        await page.locator('button[type="submit"]').click();
        await page.locator('[role="dialog"] .primary').click();
        await page.waitForURL(`**/events/${id}?updated=1`);
        assert.equal(state.responses.find(response => response.memberId === 'm2').status, 'absent');
        assert.equal(await page.evaluate(() => localStorage.getItem('fc-sotoyama-member-id')), 'm1');
        await page.reload();
        await page.locator('.accordion-trigger').nth(1).click();
        await page.getByText('QAコメント2', { exact: true }).waitFor();
        await page.locator('nav a[href="/events/new"]').click();
        await page.locator('input[type="date"]').fill('2099-11-02');
        await page.locator('input[type="time"]').fill('19:15');
        await page.getByRole('button', { name: 'J-GREEN堺', exact: true }).click();
        assert.equal(await page.locator('input[name="venueUrl"]').inputValue(), 'https://jgreen-sakai.jp/');
        await page.locator('textarea').fill('QA新規予定');
        await page.locator('button[type="submit"]').click();
        await page.locator('.event').filter({ hasText: 'J-GREEN堺' }).waitFor();
        const created = state.events.find(event => event.notes === 'QA新規予定');
        assert.ok(created);
        const card = page.locator('.event').filter({ hasText: 'J-GREEN堺' });
        await card.locator('.copy-event-button').click();
        assert.ok((await page.evaluate(() => window.qaClipboard)).includes(productionHomeUrl));
        await card.locator('.event-card-hitarea').click();
        await page.locator('a[href$="/edit"]').click();
        await page.locator('input[name="venue"]').fill('QA変更会場');
        await page.locator('button[type="submit"]').click();
        await page.getByText('QA変更会場', { exact: false }).waitFor();
        await page.locator('.danger-action').click();
        await page.locator('[role="dialog"] .secondary').click();
        assert.ok(!state.deleted.has(created.id));
        await page.locator('.danger-action').click();
        await page.locator('.delete-confirm').click();
        await page.locator('.event-card-hitarea').first().waitFor();
        assert.ok(state.deleted.has(created.id));
        assert.ok(!state.deleted.has(id));
        await page.locator('.toggle').click();
        assert.ok(await page.locator('.badge.done').isVisible());
        await page.locator('.toggle').click();
      }
      await page.locator('nav a[href="/players"]').click();
      await page.locator('.player-list').waitFor();
      await page.locator('nav a[href="/settings"]').click();
      await page.getByRole('link', { name: 'README', exact: true }).click();
      await page.locator('article footer').waitFor();
      assert.equal(await page.locator('article footer').innerText(), 'v1.4');
      assert.equal(await page.locator('article').getAttribute('lang'), language);
      assert.ok(await page.locator(`.theme-${theme}`).count());
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      await page.getByRole('button', { name: language === 'ja' ? '‹ 設定' : '‹ Settings', exact: true }).click();
      await page.getByRole('link', { name: 'README', exact: true }).waitFor();
      assert.equal(await page.locator('.updates-link-label .unread-dot').count(), 1);
      await page.locator('a[href="/settings/updates"]').click();
      await page.getByText(language === 'ja' ? 'ゲストの出欠回答に対応しました' : 'Guest attendance is now supported', { exact: true }).waitFor();
      const updateCards = page.locator('.update-card');
      assert.equal(await updateCards.count(), 4);
      assert.ok((await updateCards.first().innerText()).includes(language === 'ja' ? 'ゲストの出欠回答に対応しました' : 'Guest attendance is now supported'));
      assert.ok((await updateCards.first().innerText()).includes('2026-11-14'));
      const releaseSummary = page.locator('.update-card').first().locator('.update-summary');
      assert.equal(await releaseSummary.evaluate(element => getComputedStyle(element).whiteSpace), 'pre-line');
      assert.equal((await releaseSummary.innerText()).split('\n').filter(line => line.startsWith('• ')).length, 5);
      assert.ok((await updateCards.nth(1).innerText()).includes('2026-11-12'));
      assert.ok((await updateCards.nth(2).innerText()).includes('2026-10-23'));
      assert.ok((await updateCards.nth(3).innerText()).includes('2026-09-23'));
      assert.equal(await page.evaluate(() => localStorage.getItem('fc-sotoyama-last-read-version')), 'v1.4-guest-attendance');
      if (language === 'ja' && theme === 'light') {
        await page.getByRole('button', { name: '‹ 設定', exact: true }).click();
        await page.locator('.theme-switch').click();
        assert.equal(await page.evaluate(() => localStorage.getItem('fc-sotoyama-theme')), 'dark');
        await page.locator('a[href="/settings/language"]').click();
        await page.getByRole('button', { name: /English/ }).click();
        await page.getByRole('link', { name: 'README', exact: true }).waitFor();
        assert.equal(await page.evaluate(() => localStorage.getItem('fc-sotoyama-language')), 'en');
        await page.getByRole('link', { name: 'README', exact: true }).click();
        await page.getByText('Create and share events', { exact: true }).waitFor();
        await page.reload();
        await page.getByText('Create and share events', { exact: true }).waitFor();
        assert.ok(await page.locator('.theme-dark').count());
      }
      assert.deepEqual(errors, []);
    } finally { await context.close(); }
  });
}

test('real home page: empty, reload, return, and stale-data failure without a refresh button', async () => {
  const state = fixture(); state.mode = 'empty'; state.release();
  const { context, page } = await setup('en', 'dark', state);
  try {
    await page.goto(app.baseUrl);
    await page.getByText('No events yet', { exact: true }).waitFor();
    state.mode = 'error';
    await page.reload();
    await page.locator('.error-message[role="alert"]').waitFor();
    assert.equal(await page.getByRole('status').count(), 0);
    assert.equal(await page.getByText('No events yet', { exact: true }).count(), 0);
    state.mode = 'success';
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    await page.getByText('QA架空会場', { exact: false }).waitFor();
    await page.locator('nav a[href="/players"]').click();
    await page.locator('.player-list').waitFor();
    state.events[0].venue = 'QA再表示で取得した会場';
    await page.goBack();
    await page.getByText('QA再表示で取得した会場', { exact: false }).waitFor();
    state.mode = 'error';
    await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })));
    await page.locator('.error-message[role="alert"]').waitFor();
    assert.ok(await page.getByText('QA再表示で取得した会場', { exact: false }).isVisible());
    assert.equal(await page.getByRole('status').count(), 0);
  } finally { await context.close(); }
});

for (const [language, theme] of [['ja', 'light'], ['en', 'dark']]) {
  test(`guest attendance, duplicate, cancellation, restoration and combined counts: ${language}/${theme}`, { timeout: 60000 }, async () => {
    const state = fixture(); state.release();
    const membersBefore = structuredClone(state.responses);
    const { context, page, errors } = await setup(language, theme, state);
    const name = 'ともくん';
    const nameInput = page.locator('#guest-name');
    const submit = page.locator('.guest-form button[type="submit"]');
    const join = page.locator('.accordion-section.join');
    const respond = async () => {
      await page.locator('.attendance-action').click();
      await page.locator('#response-name').selectOption('guest');
      await nameInput.waitFor();
    };
    try {
      await page.goto(app.baseUrl + '/events/' + id);
      await respond();
      await nameInput.fill(name);
      await page.locator('.guest-form textarea').fill('Guest QA comment');
      await submit.click();
      await page.waitForURL(`**/events/${id}?updated=1`);
      await join.getByText('Guest QA comment', { exact: true }).waitFor();
      assert.deepEqual(await join.locator('.member .name').allTextContents(),
        ['ともくん', 'お父さん', 'だいき', language === 'ja' ? 'ともくん ゲスト' : 'ともくん Guest']);
      assert.match(await join.locator('.accordion-trigger').innerText(), /\(4\)/);
      assert.equal(await page.evaluate(() => localStorage.getItem('fc-sotoyama-member-id')), null);
      await respond();
      await nameInput.fill(name);
      await page.locator('.choice.pending').click();
      const duplicateResponse = page.waitForResponse(response =>
        response.url() === app.baseUrl + '/api/guest-responses' && response.request().method() === 'POST');
      await submit.click();
      const duplicate = await duplicateResponse;
      assert.equal(duplicate.status(), 409);
      assert.equal((await duplicate.json()).code, 'DUPLICATE_NAME');
      await page.getByRole('button', { name: language === 'ja' ? '別人として保存' : 'Save as a different guest' }).click();
      await page.waitForURL(`**/events/${id}?updated=1`);
      assert.equal(state.guests[1].nameNumber, 2);
      assert.equal(state.guests[1].status, 'pending');
      await page.locator('.accordion-section.pending .accordion-trigger').click();
      await page.locator('.accordion-section.pending .guest-edit-link').click();
      await page.locator('.guest-form textarea').fill('Updated guest comment');
      await submit.click();
      await page.waitForURL(`**/events/${id}?updated=1`);
      await page.locator('.accordion-section.pending .accordion-trigger').click();
      await page.getByText('Updated guest comment', { exact: true }).waitFor();
      await page.locator('.accordion-section.pending .guest-edit-link').click();
      page.once('dialog', dialog => dialog.accept());
      await page.locator('.guest-cancel').click();
      await page.locator('.guest-form details').filter({ hasText: language === 'ja' ? '取り消し済みのゲスト' : 'Cancelled guests' }).locator('summary').click();
      assert.ok(state.guests[1].cancelledAt);
      await page.getByRole('button', { name: language === 'ja' ? '復元する' : 'Restore', exact: true }).click();
      await page.getByRole('option', { name: language === 'ja' ? 'ともくん（2）' : 'ともくん (2)', exact: true }).waitFor({ state: 'attached' });
      assert.equal(state.guests[1].cancelledAt, null);
      assert.equal(state.guests[1].comment, 'Updated guest comment');
      const history = page.locator('.guest-form details').filter({ hasText: language === 'ja' ? '入力履歴' : 'Recent guest names' });
      await history.locator('summary').click();
      await history.getByRole('button', { name: /^(履歴から削除|Remove from history)/ }).click();
      assert.equal(await page.evaluate(() => localStorage.getItem('fc-sotoyama-guest-names')), '[]');
      assert.equal(state.guests.length, 2);
      await page.locator('nav a[href="/"]').click();
      await page.locator('.event .pill.join').filter({ hasText: '4' }).waitFor();
      await page.locator('.copy-event-button').click();
      const share = await page.evaluate(() => window.qaClipboard);
      assert.ok(share.includes(language === 'ja' ? '参加：4人　未定：2人' : 'Going: 4  Maybe: 2'), share);
      assert.deepEqual(state.responses, membersBefore);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      const unexpectedErrors = errors.filter(error =>
        !(error?.url === app.baseUrl + '/api/guest-responses' && /status of 409\b/.test(error.text)));
      assert.deepEqual(unexpectedErrors, []);
    } finally { await context.close(); }
  });
}

test('guest API failure leaves existing events and member answers accessible', async () => {
  const state = fixture(); state.release(); state.guestFailure = true;
  const { context, page } = await setup('en', 'light', state);
  try {
    await page.goto(app.baseUrl);
    await page.locator('.guest-warning').waitFor();
    await page.locator('.event-card-hitarea').first().click();
    await page.locator('.guest-warning').waitFor();
    await page.locator('.accordion-section.join .member').first().waitFor();
    await page.locator('.attendance-action').click();
    await page.locator('#response-name').selectOption('m1');
    await page.locator('textarea').fill('Member still works');
    await page.locator('button[type="submit"]').click();
    await page.waitForURL(`**/events/${id}?updated=1`);
    assert.equal(state.responses.find(row => row.memberId === 'm1').comment, 'Member still works');
  } finally { await context.close(); }
});

for (const [language, theme, label] of [['ja', 'light', 'まもなく'], ['en', 'dark', 'Starting soon']]) {
  test(`long countdown fits on mobile and desktop: ${language}/${theme}`, async () => {
    const state = fixture();
    Object.assign(state.events[0], { date: '2026-11-12', time: '16:30' });
    state.release();
    const { context, page } = await setup(language, theme, state);
    try {
      await page.goto(app.baseUrl);
      await page.getByText(label, { exact: true }).waitFor();
      await checkCardHeader(page);
      await page.setViewportSize({ width: 320, height: 844 });
      await checkCardHeader(page, { sameRow: false });
      await page.setViewportSize({ width: 1280, height: 900 });
      await checkCardHeader(page);
    } finally { await context.close(); }
  });
}
