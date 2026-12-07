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
  const resources = await page.evaluate(() => performance.getEntriesByType('resource')
    .filter(r => new URL(r.name).origin === location.origin && new URL(r.name).pathname.endsWith('.js'))
    .map(r => ({ path: new URL(r.name).pathname, decodedBytes: r.decodedBodySize, transferredBytes: r.transferSize, durationMs: Math.round(r.duration) })));
  console.log('Initial JavaScript resource timing (CI, cache-dependent):', JSON.stringify(resources));
  await page.locator('#displaySettings summary').click();
  await page.locator('#displayTextSize').selectOption('xlarge');
  assert.equal(await page.locator('html').getAttribute('data-text-size'),'xlarge');
  await page.locator('#displayContrast').check();
  await page.locator('#displayClassroom').check();
  assert.ok(await page.locator('html').evaluate(el=>el.classList.contains('high-contrast') && el.classList.contains('classroom-view')));
  await page.reload({waitUntil:'domcontentloaded',timeout:120000});
  await page.locator('#mainContent:not([inert])').waitFor({state:'visible',timeout:120000});
  assert.equal(await page.locator('html').getAttribute('data-text-size'),'xlarge');
  assert.ok(await page.locator('html').evaluate(el=>el.classList.contains('high-contrast') && el.classList.contains('classroom-view')));
  await page.locator('#displaySettings summary').click();
  await page.locator('#displayReset').click();
  assert.equal(await page.locator('html').getAttribute('data-text-size'),'normal');
  assert.ok(await page.locator('html').evaluate(el=>!el.classList.contains('high-contrast') && !el.classList.contains('classroom-view')));
  await page.locator('#displaySettings summary').click();
  for (const form of ['ἔλαβον', 'ελαβον']) {
    await page.locator('#analyzeInput').fill(form);
    await page.locator('#analyzeBtn').click();
    await page.waitForFunction(() => document.querySelector('#analyzeResults')?.textContent?.includes('λαμβάνω'), {}, { timeout: 30000 });
  }
  await page.locator('#searchAssist').waitFor({ state: 'visible' });
  await page.locator('#analyzeInput').fill('ελα');
  await page.locator('#schoolSuggestionList button').first().waitFor({ state: 'visible' });
  assert.ok(await page.locator('#schoolSuggestionList button').count() <= 8);
  await page.locator('#clearAnalyzeInput').click();
  assert.equal(await page.locator('#analyzeInput').inputValue(), '');
  await page.locator('#polytonicKeyboard summary').click();
  await page.getByRole('button', { name: 'Εισαγωγή ἔ', exact: true }).click();
  assert.equal(await page.locator('#analyzeInput').inputValue(), 'ἔ');
  await page.locator('#analyzeInput').fill('ἔλαβον');
  await page.locator('#saveSearchBtn').click();
  await page.locator('#savedSearches summary').click();
  await page.locator('#savedSearchList').getByRole('button', { name: 'ἔλαβον', exact: true }).waitFor();
  await page.reload({ waitUntil: 'domcontentloaded', timeout: 120000 });
  await page.locator('#searchAssist').waitFor({ state: 'visible', timeout: 120000 });
  await page.locator('#savedSearches summary').click();
  await page.locator('#savedSearchList').getByRole('button', { name: 'ἔλαβον', exact: true }).waitFor();
  await page.getByRole('button', { name: 'Αφαίρεση του τύπου ἔλαβον', exact: true }).click();
  assert.equal(await page.locator('#savedSearchList button').count(), 0);
  await page.locator('#recentSearches summary').click();
  await page.locator('#recentSearchList button').first().waitFor();
  await page.locator('#clearRecentSearches').click();
  assert.equal(await page.locator('#recentSearchList button').count(), 0);
  await page.locator('[data-tab="conjugationTab"]').click();
  await page.waitForFunction(()=>document.querySelector('[data-tab="conjugationTab"]').getAttribute('aria-pressed')==='true');
  assert.equal(await page.locator('[data-tab="analyzeTab"]').getAttribute('aria-pressed'),'false');
  await page.waitForFunction(() => document.querySelector('#lemmaSelect')?.options?.length > 1, {}, { timeout: 30000 });
  await page.locator('#lemmaSelect').selectOption({ index: 1 });
  await page.waitForFunction(() => document.querySelector('#finiteSection')?.textContent?.trim().length > 0, {}, { timeout: 30000 });
  await page.locator('#compareCaptureA').click();
  assert.ok(await page.locator('#compareContentA table').count() > 0);
  const firstHeading = await page.locator('#compareHeadingA').innerText();
  const firstSnapshot = await page.locator('#compareContentA').textContent();
  await page.locator('#compareCaptureB').click();
  assert.match(await page.locator('#compareStatus').innerText(), /διαφορετικό λήμμα/);
  const secondIndex = await page.locator('#lemmaSelect').evaluate(s => Array.from(s.options).findIndex(o => o.value && o.value !== s.value));
  assert.ok(secondIndex >= 0);
  await page.locator('#lemmaSelect').selectOption({ index: secondIndex });
  await page.waitForFunction(() => document.querySelector('#finiteSection table') || document.querySelector('#nonFiniteSection table'));
  await page.locator('#compareCaptureB').click();
  assert.ok(await page.locator('#compareContentB table').count() > 0);
  assert.notEqual(await page.locator('#compareHeadingB').innerText(), firstHeading);
  assert.equal(await page.locator('#compareContentA').textContent(), firstSnapshot);
  assert.equal(await page.locator('#compareContentA [id], #compareContentB [id]').count(), 0);
  await page.locator('#compareClear').click();
  assert.equal(await page.locator('#compareContentA table, #compareContentB table').count(), 0);
  await page.locator('[data-tab="gameTab"]').click();
  await page.locator('#newQuestionBtn').click();
  await page.waitForFunction(() => {
    const card = document.querySelector('#gameCard');
    return card && card.textContent.trim().length > 0 && !card.textContent.includes('Επίλεξε ρυθμίσεις και πάτησε');
  }, {}, { timeout: 30000 });
  for (const type of ['recognize','produce']) {
    await page.locator('#gameTypeSelect').selectOption(type);
    await page.locator('#newQuestionBtn').click();
    await page.locator('#gameCard .choice-btn').first().waitFor({ state: 'visible', timeout: 30000 });
    const choices = await page.locator('#gameCard .choice-btn').allTextContents();
    assert.equal(choices.length, 4);
    assert.equal(new Set(choices).size, 4);
  }
  await page.locator('#guidedPractice').waitFor({ state: 'visible' });
  await page.locator('#guidedCount').selectOption('10');
  await page.locator('#guidedTense').selectOption('present');
  await page.locator('#guidedVoice').selectOption('active');
  await page.locator('#guidedMood').selectOption('indicative');
  await page.locator('#guidedStart').click();
  await page.locator('#guidedQuestion').waitFor({ state: 'visible', timeout: 30000 });
  assert.match(await page.locator('#guidedPrompt').innerText(), /^1\/10/);
  const download = page.waitForEvent('download');
  await page.locator('#guidedWorksheet').click();
  assert.equal((await download).suggestedFilename(), 'agvl-worksheet.txt');
  for(let i=0;i<10;i++){
    await page.locator('#guidedReveal').click();
    assert.match(await page.locator('#guidedFeedback').innerText(), /Καταχωρισμένοι τύποι:/);
    await page.locator('#guidedNext').click();
  }
  assert.match(await page.locator('#guidedResults').innerText(), /0\/10/);
  await page.locator('#guidedReview').click();
  await page.locator('#guidedQuestion').waitFor({ state: 'visible' });
  assert.match(await page.locator('#guidedPrompt').innerText(), /^1\/10/);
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
