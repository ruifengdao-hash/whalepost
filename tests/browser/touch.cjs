const assert = require('node:assert/strict');
const { visit, journal, rendered } = require('./island.cjs');
const { observePilot, horizontal } = require('./pilot.cjs');

const landscape = { width: 844, height: 390 };
const portrait = { width: 390, height: 844 };

// Check actual hit targets after layout. A visible icon behind an overlay
// must fail here even if a forced click would have triggered its listener.
async function target(locator) {
  await locator.waitFor();
  const box = await locator.evaluate(button => {
    const rect = button.getBoundingClientRect();
    const x = rect.x + rect.width * 0.5;
    const y = rect.y + rect.height * 0.5;
    const hit = document.elementFromPoint(x, y);
    return {
      x, y,
      name: button.id || button.dataset.act,
      inside: x > 0 && y > 0 && x < innerWidth && y < innerHeight,
      active: hit !== null && button.contains(hit),
      size: Math.min(rect.width, rect.height)
    };
  });
  assert.ok(box.inside, box.name + ' has left the viewport');
  assert.ok(box.active, box.name + ' is under another control');
  assert.ok(box.size >= 24, box.name + ' is too small to tap');
  return { x: box.x, y: box.y };
}

async function mobileFlight(browser) {
  await visit(browser, { touch: true, viewport: landscape }, async ({ page, open, input }) => {
    const pilot = await observePilot(page);
    await open();
    const stick = page.locator('#stick');
    const neutral = await target(stick);
    const thumb = { id: 1, ...neutral };
    const forward = { ...thumb, y: thumb.y - 31 };
    const wing = { id: 2, ...await target(input.button('glide')) };
    const session = await page.context().newCDPSession(page);
    const touch = (type, ...points) => session.send('Input.dispatchTouchEvent', {
      type, touchPoints: points.map(point => ({ ...point, radiusX: 4, radiusY: 4, force: 1 }))
    });
    try {
      const before = await pilot();
      await touch('touchStart', thumb);
      await touch('touchMove', forward);
      await page.waitForFunction(() => window.readFlight().footsteps > 1);
      await touch('touchStart', forward, wing);
      await input.travel('gliding');
      await page.waitForFunction(() => {
        const state = window.readFlight();
        return state.distance > 8 && state.rising && state.speed > 8;
      });
      const soaring = await pilot();
      assert.ok(soaring.location[1] > before.location[1] + 3);
      await touch('touchEnd');
      await page.waitForFunction(() => window.readFlight().sinking);
      const fall = await pilot();
      await page.waitForTimeout(700);
      const floating = await pilot();
      assert.ok(horizontal(fall, floating) > 2);
      assert.ok(floating.location[1] < fall.location[1]);

      const lift = { id: 3, ...await target(input.button('rise')) };
      await touch('touchStart', lift);
      await page.waitForFunction(height => window.readFlight().location[1] > height + 1, floating.location[1]);
      await touch('touchCancel');
      await page.waitForFunction(() => !window.readFlight().rising && window.readFlight().sinking);
      assert.equal(await input.button('rise').evaluate(b => b.classList.contains('rising')), false);
      assert.ok(await stick.locator('i').evaluate(knob => knob.style.transform === ''));
    } finally {
      await session.detach();
    }
  });
}

async function mobileAlbum(browser) {
  await visit(browser, { touch: true, lang: 'zh', viewport: portrait }, async ({ page, open, input }) => {
    const tap = async (name, screen) => {
      const position = await target(input.button(name));
      await page.touchscreen.tap(position.x, position.y);
      if (screen) await input.mode(screen);
    };
    await open();
    await target(page.locator('#stick'));
    for (const name of ['album', 'glide', 'camera', 'map', 'pause']) {
      await target(input.button(name));
    }
    await tap('camera', 'camera');
    await tap('hold');
    await tap('shutter', 'review');
    const photo = page.locator('.printView figure img');
    await photo.evaluate(image => image.decode());
    const aspect = await photo.evaluate(image => image.naturalHeight / image.naturalWidth);
    assert.ok(aspect > 1.9, 'Preserve a portrait exposure');
    await page.setViewportSize(landscape);
    await rendered(page, 4);
    await tap('keep', 'play');
    assert.equal((await journal(page)).frames.length, 1);
    await tap('album', 'album');
    await tap('view-0', 'view');
    assert.equal(await photo.evaluate(image => image.naturalHeight / image.naturalWidth), aspect);
    await tap('back', 'album');
    await tap('map', 'map');
    await page.setViewportSize(portrait);
    await rendered(page, 3);
    await target(page.locator('#chart'));
    await tap('letter', 'letter');
    const { pin } = await journal(page);
    await target(input.button('track-' + pin));
  });
}

module.exports = { mobileFlight, mobileAlbum };
