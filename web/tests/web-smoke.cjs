const assert = require('node:assert/strict');
const { chromium, webkit } = require('playwright');
const base = process.env.TEST_URL || 'http://127.0.0.1:8000/';
async function run(name, engine) {
  const browser = await engine.launch({headless:true});
  try {
    const context = await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'allow'});
    const page = await context.newPage();
    const errors = [];
    let mapRequests = 0;
    page.on('pageerror', e => errors.push(e.message));
    await context.route('https://api-maps.yandex.ru/**', route => { mapRequests++; return route.abort(); });
    await page.goto(base);
    await page.locator('#accept-agreement').click();
    await page.locator('#start-without-location').click();
    await page.locator('#stop-select').waitFor();
    assert.equal(await page.locator('#stop-select option').count(),34);
    assert.equal(mapRequests,0,'Map loaded before consent');
    await page.locator('#stop-select').selectOption('5');
    assert(await page.locator('#stop-no-audio').isVisible());
    await page.locator('#stop-select').selectOption('4');
    assert.equal(await page.locator('#stop-select').inputValue(),'4');
    assert(await page.locator('#audio-player').isVisible());
    assert.match(await page.locator('#stop-audio').getAttribute('src'),/04%20/);
    await page.locator('#map-enable').click();
    assert(await page.locator('#map-consent').isVisible());
    await page.locator('#map-consent form button').click();
    assert.equal(mapRequests,0,'Map loaded after decline');
    await page.reload();
    await page.locator('#stop-select').waitFor();
    assert.equal(mapRequests,0,'Map loaded after reload without consent');
    if(name==='chromium') {
      await page.evaluate(() => navigator.serviceWorker.ready);
      await page.waitForFunction(() => !!navigator.serviceWorker.controller);
      await context.setOffline(true);
      await page.reload({waitUntil:'domcontentloaded'});
      await page.locator('#stop-select').waitFor();
      assert(await page.locator('#offline-banner').isVisible());
      await page.locator('#stop-select').selectOption('5');
      assert(await page.locator('#stop-no-audio').isVisible());
      await context.setOffline(false);
    }
    await page.locator('#btn-settings').click();
    await page.locator('#withdraw-agreement').click();
    await page.locator('#declined-step').waitFor();
    assert.equal(await page.evaluate(() => localStorage.getItem('343e-agreement')),null);
    assert.equal(await page.evaluate(() => localStorage.getItem('343e-map-consent-v1')),null);
    assert.deepEqual(errors,[]);
    console.log(name + ': manual selection, missing audio, map consent/decline, reload, withdrawal OK');
    await context.close();
  } finally { await browser.close(); }
}
(async () => { await run('chromium',chromium); await run('webkit',webkit); })().catch(error => {console.error(error);process.exitCode=1;});
