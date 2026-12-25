// Each case gets an isolated, offline Chrome profile. The player's save
// and the local game server are never involved.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { fileURLToPath, pathToFileURL } = require('node:url');

const root = path.resolve(__dirname, '../..');
const product = path.resolve(root, process.env.WHALEPOST_BUILD || 'out');
const game = path.join(product, 'game');
const index = path.join(game, 'index.html');
const journalKey = 'whalepost.island.1';
const desktop = { width: 1280, height: 720 };

function openChrome() {
  if (!fs.existsSync(index)) throw new Error('Build the game with main.ts before the browser tests');
  const { chromium } = require('playwright');
  const options = { headless: true, channel: process.env.WHALEPOST_BROWSER || 'chrome' };
  if (process.env.WHALEPOST_SOFTWARE === '1') options.args = ['--use-angle=swiftshader'];
  return chromium.launch(options);
}

function observeTraffic(context, base) {
  const allowed = new Set();
  const denied = [];
  const faults = [];
  const blocked = reason => denied.push(reason);
  const allowedRoot = path.dirname(base);
  context.on('page', page => {
    page.on('pageerror', error => faults.push(error.message.slice(0, 240)));
    page.on('crash', () => faults.push('Page crashed'));
    page.on('websocket', () => blocked('WebSocket'));
    page.on('console', msg => {
      if (msg.type() === 'error') faults.push(msg.text().slice(0, 200));
    });
  });
  context.on('request', request => {
    const url = new URL(request.url());
    if (url.protocol === 'blob:' || url.protocol === 'data:') return;
    if (url.protocol !== 'file:' || url.host) {
      blocked(request.resourceType() + ' over ' + url.protocol);
      return;
    }
    const file = fileURLToPath(url);
    const local = path.relative(allowedRoot, file).replaceAll(path.sep, '/');
    if (path.isAbsolute(local) || local.startsWith('../')) {
      blocked('Outside the game directory');
      return;
    }
    allowed.add(local);
  });
  context.on('requestfailed', request => {
    faults.push(request.resourceType() + ': ' + (request.failure()?.errorText || 'failed'));
  });
  context.on('serviceworker', () => blocked('Service worker'));
  return {
    files: allowed,
    verify() {
      assert.deepEqual(denied, [], 'No external requests, even failed ones');
      assert.deepEqual(faults, [], 'No exceptions, resource errors or page crashes');
    }
  };
}

async function visit(browser, options, task) {
  const { viewport = desktop, lang = 'en', touch = false, file = index } = options;
  const context = await browser.newContext({
    offline: true,
    serviceWorkers: 'block',
    acceptDownloads: true,
    viewport,
    hasTouch: touch,
    isMobile: touch,
    deviceScaleFactor: 1,
    locale: lang === 'zh' ? 'zh-CN' : 'en-US'
  });
  try {
    const traffic = observeTraffic(context, file);
    const page = await context.newPage();
    page.setDefaultTimeout(22000);
    const base = pathToFileURL(file);
    const open = async (query = '?lang=' + lang) => {
      const address = new URL(base);
      address.search = query;
      await page.goto(address.href);
      await ready(page);
    };
    const result = await task({ page, open, traffic, input: controls(page) });
    traffic.verify();
    return result;
  } finally {
    await context.close();
  }
}

async function ready(page) {
  await page.waitForFunction(() => window.__shotReady === true);
  await page.locator('#loading').waitFor({ state: 'hidden' });
  await page.evaluate(() => document.fonts.ready.then(() => true));
  assert.equal(await page.locator('#scene').count(), 1);
}

async function journal(page) {
  return page.evaluate(key => {
    const record = localStorage.getItem(key);
    if (!record) return null;
    const save = JSON.parse(record);
    const prints = save.frames.map((_, index) => {
      const value = localStorage.getItem(key + '.print.' + index);
      return value && value.startsWith('data:image/jpeg;base64,') ? value.length : 0;
    });
    return { ...save, prints };
  }, journalKey);
}

function controls(page) {
  const mode = (name, timeout = 22000) => page.locator('#scene[data-mode="' + name + '"]').waitFor({ timeout });
  const travel = (name, timeout = 22000) =>
    page.locator('#scene[data-travel="' + name + '"]').waitFor({ timeout });
  const button = action => page.locator('button[data-act="' + action + '"]:visible').first();
  async function press(key, destination) {
    await page.keyboard.press(key);
    if (destination) await mode(destination);
  }
  async function choose(action, destination) {
    await button(action).click();
    if (destination) await mode(destination);
  }
  async function hold(keys, whileHeld) {
    const held = [];
    try {
      for (const key of keys) {
        await page.keyboard.down(key);
        held.push(key);
      }
      return await whileHeld();
    } finally {
      for (const key of held.reverse()) await page.keyboard.up(key);
    }
  }
  async function download(action) {
    const [file] = await Promise.all([
      page.waitForEvent('download'),
      choose(action)
    ]);
    assert.equal(await file.failure(), null);
    const bytes = fs.readFileSync(await file.path());
    assert.ok(bytes.length > 8000, 'Expected a non-empty exported photograph');
    assert.match(file.suggestedFilename(), /^Whalepost-\d+-(photo|postcard)\.jpg$/);
    return { bytes, name: file.suggestedFilename() };
  }
  return { mode, travel, press, choose, button, hold, download };
}

// Wait for new animation frames even on a slow software renderer.
async function rendered(page, count = 2) {
  return page.evaluate(async amount => {
    for (let index = 0; index < amount; index++) {
      await new Promise(resolve => requestAnimationFrame(resolve));
    }
  }, count);
}

module.exports = { root, product, game, index, desktop, journalKey, openChrome, visit, ready, journal, rendered };
