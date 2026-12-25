const assert = require('node:assert/strict');
const { journal, journalKey, rendered, visit, ready, desktop, game } = require('./island.cjs');
const { observePilot } = require('./pilot.cjs');
const { resumeAlbum } = require('./journey.cjs');

async function checkPostcard(page, input, label) {
  const { jpegFrame } = await import('../../entry/captures.ts');
  const photograph = await input.download('raw');
  assert.deepEqual(jpegFrame(photograph.bytes), desktop);
  await input.choose('write', 'write');
  const title = page.locator('#message');
  const print = page.locator('#cardCanvas');
  await page.waitForFunction(() => !document.querySelector('button[data-act="download"]').disabled);
  const fingerprint = () => print.evaluate(canvas => {
    const ink = canvas.getContext('2d').getImageData(0, canvas.height - 215, canvas.width, 215).data;
    let count = 0;
    for (let i = 0; i < ink.length; i += 4) if (ink[i] < 100) count++;
    return count;
  });
  const original = await fingerprint();
  await title.fill(label);
  await title.press('End');
  await title.pressSequentially(' WASD wasd');
  assert.equal(await title.inputValue(), label + ' WASD wasd');
  assert.equal(await page.locator('#scene').getAttribute('data-mode'), 'write');
  assert.notEqual(await fingerprint(), original, 'The message should appear in the actual card canvas');
  const stamps = page.locator('.stampDrawer [data-stamp]');
  assert.equal(await stamps.count(), 12);
  assert.ok(await stamps.last().isDisabled());
  await stamps.first().click();
  assert.equal(await stamps.first().getAttribute('aria-pressed'), 'true');
  const card = await input.download('download');
  assert.match(card.name, /-postcard\.jpg$/);
  const extent = await print.evaluate(canvas => ({ width: canvas.width, height: canvas.height }));
  assert.deepEqual(jpegFrame(card.bytes), extent);
  assert.ok(extent.width > desktop.width && extent.height > desktop.height);
  assert.ok(!photograph.bytes.equals(card.bytes));
  await input.press('Escape', 'review');
  const again = await input.download('raw');
  assert.ok(again.bytes.equals(photograph.bytes), 'Writing on a card should leave the original print alone');
}

async function postcardAndReload(browser) {
  await visit(browser, { lang: 'zh' }, async ({ page, open, input, traffic }) => {
    await open();
    await input.press('c', 'camera');
    await page.locator('#frameHint.ready').waitFor();
    await input.press('p');
    await input.press('Space', 'review');
    await input.press('r', 'camera');
    assert.equal((await journal(page))?.frames.length ?? 0, 0);
    const initial = await page.locator('#film').innerText();
    const films = new Set([initial]);
    for (let index = 0; index < 4; index++) {
      await input.press('q');
      films.add(await page.locator('#film').innerText());
    }
    assert.equal(films.size, 4);
    assert.equal(await page.locator('#film').innerText(), initial);
    await input.press('g');
    assert.ok(await page.locator('.guides.off').count());
    await input.press('r');
    await input.press('p');
    await input.press('Enter', 'review');
    await checkPostcard(page, input, '湖面来信');
    await input.choose('keep', 'play');
    const saved = await journal(page);
    assert.equal(saved.frames.length, 1);
    assert.equal(saved.grid, false);
    assert.doesNotMatch(JSON.stringify(saved), /湖面来信/);
    await input.press('l');
    await resumeAlbum(page, input, 1);
    assert.equal((await journal(page)).chinese, false);
    await input.press('c', 'camera');
    assert.ok(await page.locator('.guides.off').count());
    const { traceGame } = await import('../../entry/offline.ts');
    const actual = [...traffic.files].sort();
    const planned = [...traceGame(game, {}).reached].sort();
    assert.deepEqual(actual, planned, 'Every local resource, including the soundtrack, was exercised');
  });
}

async function stationSouvenir(browser) {
  await visit(browser, {}, async ({ page, open, input }) => {
    const read = await observePilot(page);
    await open();
    await input.press('m', 'map');
    const chart = await page.locator('#chart').boundingBox();
    assert.ok(chart);
    const station = { east: -5, south: 91 };
    await page.mouse.click(
      chart.x + chart.width * (0.5 + station.east / 288),
      chart.y + chart.height * (0.5 + station.south / 288)
    );
    assert.match(await page.locator('.atlasBody h2').innerText(), /Southwind/);
    await input.choose('go', 'play');
    await input.travel('walking');
    await input.travel('free');
    assert.match(await page.locator('#place').innerText(), /Southwind/);
    await input.press('c', 'camera');
    await input.press('r');
    await page.locator('#frameHint.ready').waitFor();
    assert.match(await page.locator('#shootGoal').innerText(), /water tower/i);
    await input.press('p');
    await input.press('Space', 'review');
    await input.choose('write', 'write');
    const commemorative = page.locator('[data-stamp="8"]');
    assert.ok(await commemorative.isEnabled());
    assert.equal(await commemorative.getAttribute('aria-pressed'), 'true');
    await input.press('Escape', 'review');
    await input.press('Enter', 'play');
    assert.ok((await journal(page)).frames[0].ids.includes(16));
    await input.press('e');
    await input.travel('riding');
    const boarded = await read();
    await page.waitForFunction(distance => window.readFlight().train > distance + 10, boarded.train);
    await input.hold(['Space'], async () => {
      await input.travel('gliding');
      await page.waitForFunction(() => window.readFlight().rising);
    });
    await page.reload();
    await ready(page);
    await input.press('b', 'album');
    await input.choose('view-0', 'view');
    await input.choose('write', 'write');
    assert.ok(await commemorative.isEnabled());
    assert.equal(await page.locator('[data-stamp="10"]').isDisabled(), true);
  });
}

async function storageFallback(browser) {
  await visit(browser, {}, async ({ page, open, input }) => {
    // A simulated full disk affects only this disposable browser context.
    await page.addInitScript(prefix => {
      const write = Storage.prototype.setItem;
      Storage.prototype.setItem = function (key, value) {
        if (key.startsWith(prefix + '.print.')) throw new DOMException('No space', 'QuotaExceededError');
        return write.call(this, key, value);
      };
    }, journalKey);
    await open();
    await input.press('n');
    const before = await journal(page);
    await input.choose('camera', 'camera');
    await input.press('Space', 'review');
    await input.press('Enter', 'play');
    await input.press('b', 'album');
    assert.match(await page.locator('.album .localNote').innerText(), /Session only/);
    await input.choose('view-0', 'view');
    await input.download('raw');
    assert.deepEqual(await journal(page), before);
    await page.reload();
    await ready(page);
    await input.press('b', 'album');
    assert.equal(await page.locator('.albumGrid .empty').count(), 1);
  });
}

async function galleryProtection(browser) {
  await visit(browser, {}, async ({ page, open, input }) => {
    await open();
    await input.press('c', 'camera');
    await input.press('Space', 'review');
    await input.press('Enter', 'play');
    const keySnapshot = () => page.evaluate(() => {
      const all = [];
      for (let n = 0; n < localStorage.length; n++) {
        const key = localStorage.key(n);
        all.push([key, localStorage.getItem(key)]);
      }
      return all.sort((a, b) => a[0].localeCompare(b[0]));
    });
    await open('?shot=map&lang=zh');
    const saved = await keySnapshot();
    assert.ok(saved.some(([name]) => name === journalKey + '.print.0'));
    for (const view of ['cover', 'finder', 'flight', 'map']) {
      await open('?shot=' + view + '&lang=en');
      await input.press('l');
      await input.press('n');
      await rendered(page, 2);
      assert.ok(JSON.stringify(saved) === JSON.stringify(await keySnapshot()), view + ' touched a personal save');
    }
    await open();
    await resumeAlbum(page, input, 1);
  });
}

module.exports = { postcardAndReload, stationSouvenir, storageFallback, galleryProtection };
