/*
 * Run from this folder with Node 20+, Python 3 and Playwright.
 *   node browser-smoke.cjs
 * For a preinstalled playwright-core and browser, set PLAYWRIGHT_CORE to
 * that module and CHROME to the executable. ENGINE=firefox or ENGINE=webkit also work with matching browsers.
 * The test starts private ephemeral hosts and never writes a report to disk.
 */
'use strict';
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const { createInterface } = require('node:readline');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
const pw = require(process.env.PLAYWRIGHT_CORE || 'playwright');
const engine = process.env.ENGINE || 'chromium';

async function run(browser, width) {
  const host = spawn(process.env.PYTHON || 'python3', ['-B', 'server.py', '--port', '0'],
    { cwd: __dirname, stdio: ['ignore', 'pipe', 'inherit'] });
  const lines = createInterface({ input: host.stdout });
  const started = new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(Error('Local host did not start.')), 8000);
    const done = fn => value => { clearTimeout(timer); fn(value); };
    lines.once('line', done(resolve));
    host.once('error', done(reject));
    host.once('exit', done(() => reject(Error('Local host stopped.'))));
  });
  let context;
  try {
    const url = await started;
    assert.match(url, /^http:\/\/127\.0\.0\.1:\d+\/$/);
    context = await browser.newContext({ viewport: { width, height: 900 } });
    const errors = [], commands = [];
    const page = await context.newPage();
    page.setDefaultTimeout(8000);
    page.on('pageerror', e => errors.push(e.message));
    await context.route('**/*', route => {
      const request = route.request();
      if (!request.url().startsWith(url) && !request.url().startsWith('file:')) {
        errors.push('External request blocked');
        return route.abort();
      }
      if (request.method() === 'POST') commands.push(request.postDataJSON().action);
      return route.continue();
    });
    const ready = async () => {
      await page.locator('#filename:not(:empty)').waitFor({ state: 'attached' });
      await page.locator('#inspect:enabled').waitFor();
    };
    const text = id => page.locator('#' + id).textContent();
    const click = async id => { await page.click('#' + id); await ready(); };
    async function example(name) {
      await page.selectOption('#example', name);
      await ready();
      assert.equal(await text('filename'), name + '.love');
    }
    async function activate(name) {
      if (name) await example(name);
      await click('check');
      assert.ok(await page.isEnabled('#swap'), await text('checks'));
      await click('swap');
    }
    async function send(value) {
      await page.fill('#value', String(value));
      await click('run');
    }
    async function frame(value, tint, revision) {
      assert.equal(await text('screen'), String(value));
      assert.equal(await text('tint'), 'tint ' + tint);
      assert.equal(await text('revision'), String(revision));
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    }
    await page.goto(pathToFileURL(path.join(__dirname, 'index.html')).href);
    await page.waitForSelector('#launch');
    await page.goto(url);
    await ready();
    assert.deepEqual(commands, ['inspect']);
    await activate();
    await frame(0, 1, 0);
    await send(1);
    await frame(1, 1, 1);
    await activate('fault');
    await send(2);
    await frame(3, 1, 2);
    assert.equal(await text('incident'), '#1 open');
    assert.equal(await text('generation'), '3');
    assert.ok(await page.isDisabled('#rollback'));
    await page.fill('#owner', 'atlas');
    await click('claim');
    await click('resolve');
    assert.equal(await text('incident'), '#1 resolved');
    await activate('next');
    await frame(3, 2, 2);
    await send(2);
    await frame(7, 2, 3);
    await click('prev');
    await page.click('#step button');
    assert.ok(await page.locator('#source').evaluate(el => el.selectionStart < el.selectionEnd));
    await example('mock');
    await send(9);
    await frame(1, 1, 3);
    assert.equal(await text('states'), 'xo.count = 7');
    await click('check');
    assert.ok(await page.isDisabled('#swap'));
    await page.reload();
    await ready();
    await frame(7, 2, 3);
    await click('rollback');
    await frame(7, 1, 3);
    await send(1);
    await frame(8, 1, 4);
    assert.deepEqual(errors, []);
    return { width, commands: commands.length, generation: await text('generation'), revision: await text('revision') };
  } finally {
    lines.close();
    try {
      if (context) await context.close();
    } finally {
      if (host.pid && host.exitCode == null) {
        const closed = once(host, 'exit');
        host.kill('SIGTERM');
        await closed;
      }
    }
  }
}
(async () => {
  const opts = { headless: true, timeout: 20000 };
  if (engine === 'chromium' && process.env.CHROME) opts.executablePath = process.env.CHROME;
  const browser = await pw[engine].launch(opts);
  try {
    const results = [];
    for (const width of [1280, 390]) results.push(await run(browser, width));
    console.log(JSON.stringify({ engine, ok: true, results }, null, 2));
  } finally {
    await browser.close();
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
