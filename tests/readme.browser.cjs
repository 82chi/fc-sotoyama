// Requires an isolated production build (QUALITY_APP_DIR) and an existing Playwright install.
const assert = require('node:assert/strict');
const test = require('node:test');
const os = require('node:os');
const path = require('node:path');
const appVersion = require('node:fs').readFileSync(path.resolve(__dirname, '../src/lib/app-config.ts'), 'utf8').match(/APP_VERSION = "([^"]+)"/)[1];
const { chromium } = require('playwright');
const { startLocalApp, installLocalTransport } = require('./helpers/local-app.cjs');

const baseUrl = 'http://127.0.0.1:3401';
let browser;
let app;
test.before(async () => {
  app = await startLocalApp();
  browser = await chromium.launch({ headless: true, channel: process.env.README_BROWSER_CHANNEL || 'chrome' });
});
test.after(async () => { await browser?.close(); await app?.stop(); });

for (const language of ['ja', 'en']) {
  for (const theme of ['light', 'dark']) {
    test(`390px README navigation, ${language}/${theme}`, async () => {
      const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
      try {
        const page = await context.newPage();
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
        await installLocalTransport(context, baseUrl);
        await context.addInitScript(({ language, theme }) => {
          localStorage.setItem('fc-sotoyama-language', language);
          localStorage.setItem('fc-sotoyama-theme', theme);
        }, { language, theme });
        await page.goto(`${baseUrl}/settings`);
        const link = page.getByRole('link', { name: 'README', exact: true });
        await link.waitFor();
        assert.ok(await link.evaluate(element => element.previousElementSibling.getAttribute('href') === '/settings/updates'));
        assert.ok((await link.boundingBox()).height >= 48);
        await link.click();
        await page.getByRole('heading', { name: 'README', exact: true }).waitFor();
        assert.ok(page.url().endsWith('/settings/readme'));
        assert.ok(await page.getByText(language === 'ja' ? '予定の作成・共有' : 'Create and share events', { exact: true }).isVisible());
        assert.equal(await page.locator('article a').count(), 0);
        assert.equal(await page.locator('article footer').innerText(), appVersion);
        const layout = await page.evaluate(() => ({
          width: window.innerWidth,
          scrollWidth: document.documentElement.scrollWidth,
          background: getComputedStyle(document.querySelector('article')).backgroundColor,
          color: getComputedStyle(document.querySelector('article')).color,
        }));
        assert.ok(layout.scrollWidth <= layout.width, JSON.stringify(layout));
        assert.notEqual(layout.background, layout.color);
        assert.equal(layout.background, theme === 'dark' ? 'rgb(26, 31, 29)' : 'rgb(255, 255, 255)');
        // A fixed navigation overlay is not considered by scrollIntoViewIfNeeded.
        await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
        const footer = await page.locator('article footer').boundingBox();
        const nav = await page.locator('nav').boundingBox();
        assert.ok(footer.y + footer.height <= nav.y, 'Version must not overlap bottom navigation');
        await page.screenshot({ path: path.join(os.tmpdir(), `fc-readme-${language}-${theme}.png`), fullPage: true });
        await page.getByRole('button', { name: language === 'ja' ? '‹ 設定' : '‹ Settings', exact: true }).click();
        await page.getByRole('link', { name: 'README', exact: true }).waitFor();
        assert.ok(page.url().endsWith('/settings'));
        assert.deepEqual(errors, []);
      } finally { await context.close(); }
    });
  }
}
