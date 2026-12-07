import assert from 'node:assert/strict';
import { chromium, firefox, webkit } from 'playwright';

const engine = process.env.BROWSER || 'chromium';
const browserType = { chromium, firefox, webkit }[engine];
assert(browserType, 'Unknown browser: ' + engine);
const base = process.env.APP_URL || 'http://127.0.0.1:8000/';
const browser = await browserType.launch({ headless: true });
try {
  const page = await browser.newPage({ viewport: engine === 'webkit' ? { width: 390, height: 844 } : { width: 1280, height: 900 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const started = Date.now();
  await page.goto(base, { waitUntil: 'domcontentloaded', timeout: 120000 });
  await page.waitForFunction(() => {
    const main = document.querySelector('#mainContent');
    return main && main.getAttribute('aria-busy') === 'false';
  }, { }, { timeout: 120000 });
  assert.equal(await page.locator('#mainContent').getAttribute('inert'), null, await page.locator('#startupStatus').innerText());
  assert.equal(await page.locator('#startupPanel').getAttribute('hidden'), '');
  console.log(engine + ' initial startup: ' + (Date.now() - started) + ' ms (CI only)');
  for (const form of ['ἔλαβον', 'ελαβον']) {
    await page.locator('#analyzeInput').fill(form);
    await page.locator('#analyzeBtn').click();
    await page.waitForFunction(() => document.querySelector('#analyzeResults')?.textContent?.includes('λαμβάνω'), {}, { timeout: 30000 });
  }
  await page.locator('[data-tab="conjugationTab"]').click();
  await page.waitForFunction(() => document.querySelector('#lemmaSelect')?.options?.length > 1, {}, { timeout: 30000 });
  await page.locator('#lemmaSelect').selectOption({ index: 1 });
  await page.waitForFunction(() => document.querySelector('#finiteSection')?.textContent?.trim().length > 0, {}, { timeout: 30000 });
  await page.locator('[data-tab="gameTab"]').click();
  await page.locator('#newQuestionBtn').click();
  await page.waitForFunction(() => {
    const card = document.querySelector('#gameCard');
    return card && card.textContent.trim().length > 0 && !card.textContent.includes('Επίλεξε ρυθμίσεις και πάτησε');
  }, {}, { timeout: 30000 });
  assert.deepEqual(errors, [], 'Uncaught JavaScript errors');
  // Simulate a missing app shard on a fresh page; the startup gate must remain locked.
  const failed = await browser.newPage();
  await failed.route('**/data/app_bundle_packed_01.js', route => route.abort());
  await failed.goto(base, { waitUntil: 'domcontentloaded', timeout: 120000 });
  await failed.locator('#startupRetry').waitFor({ state: 'visible', timeout: 120000 });
  assert.notEqual(await failed.locator('#mainContent').getAttribute('inert'), null);
  assert.match(await failed.locator('#startupStatus').innerText(), /Αποτυχία φόρτωσης/);
  console.log(engine + ': startup, recognition, paradigm, practice and error recovery PASS');
} finally {
  await browser.close();
}
