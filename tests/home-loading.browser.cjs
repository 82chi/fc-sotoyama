// Optional isolated component visual test; uses an existing Playwright install.
// No server, API, database, or external page is accessed.
const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const vm = require('node:vm');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const ts = require('typescript');
const { chromium } = require('playwright');
const root = path.resolve(__dirname, '..');
const cssSource = fs.readFileSync(path.join(root, 'src/components/home-loading.module.css'), 'utf8');
const classes = [...new Set([...cssSource.matchAll(/\.([a-zA-Z][\w-]*)/g)].map(match => match[1]))].filter(name => name !== 'theme-dark');
const css = classes.reduce((value, name) => value.replace(new RegExp(`\\.${name}\\b`, 'g'), `.homeLoading_${name}`), cssSource.replaceAll(':global(.theme-dark)', '.theme-dark'));
const styles = Object.fromEntries(classes.map(name => [name, `homeLoading_${name}`]));
const exportsObject = {};
const compiled = ts.transpileModule(fs.readFileSync(path.join(root, 'src/components/home-loading.tsx'), 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
}).outputText;
vm.runInNewContext(compiled, { exports: exportsObject, require: name => name.endsWith('.module.css') ? { __esModule: true, default: styles } : require(name) });
const globalCss = fs.readFileSync(path.join(root, 'src/app/globals.css'), 'utf8').replace('@import "tailwindcss";', '');

test('390px loading component: Japanese/English, light/dark, reduced motion', async () => {
  const browser = await chromium.launch({ headless: true, channel: process.env.LOADING_BROWSER_CHANNEL || 'chrome' });
  try {
    for (const theme of ['light', 'dark']) {
      for (const language of ['ja', 'en']) {
        const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
        try {
          await context.route('**/*', route => route.abort());
          const page = await context.newPage();
          const label = language === 'ja' ? '読み込み中...' : 'Loading...';
          const markup = renderToStaticMarkup(React.createElement(exportsObject.HomeLoading, { label }));
          await page.setContent(`<style>${globalCss}\n${css}</style><div class="app-shell theme-${theme}"><main class="app"><header class="header"><div class="brand">FC SOTOYAMA <small>v1.2</small></div></header><div class="section-heading"><h2 class="section-title">${language === 'ja' ? '今後の予定' : 'Upcoming Events'}</h2></div>${markup}</main></div>`);
          const metrics = await page.evaluate(() => ({
            width: innerWidth,
            contentWidth: document.documentElement.scrollWidth,
            card: getComputedStyle(document.querySelector('.card')).backgroundColor,
            reduced: getComputedStyle(document.querySelector('.homeLoading_ball'), '::before').animationName,
            shimmer: getComputedStyle(document.querySelector('.homeLoading_skeleton'), '::after').animationName,
          }));
          assert.ok(metrics.contentWidth <= metrics.width, JSON.stringify(metrics));
          assert.equal(metrics.card, theme === 'dark' ? 'rgb(26, 31, 29)' : 'rgb(255, 255, 255)');
          assert.equal(metrics.reduced, 'none');
          assert.equal(metrics.shimmer, 'none');
          assert.ok((await page.getByRole('status').innerText()).includes(label));
          await page.emulateMedia({ reducedMotion: 'no-preference' });
          assert.notEqual(await page.locator('.homeLoading_ball').evaluate(element => getComputedStyle(element, '::before').animationName), 'none');
          await page.screenshot({ path: path.join(os.tmpdir(), `fc-loading-${language}-${theme}.png`), fullPage: true });
        } finally { await context.close(); }
      }
    }
  } finally { await browser.close(); }
});
