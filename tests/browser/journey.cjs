const assert = require('node:assert/strict');
const { visit, ready, journal, journalKey, rendered } = require('./island.cjs');

// These journeys use the same route finder, time menu and shutter as a
// player. There is no fast-forward, teleport or advance-to-next-letter call.
async function walkToLetter(page, input, number) {
  const slot = number - 1;
  await input.press('j', 'letter');
  await input.choose('select-' + slot);
  const label = await page.locator('.letterPage h2').innerText();
  assert.ok(label.length > 0);
  await input.choose('pin-' + slot, 'map');
  await page.locator('#chart').waitFor();
  if (number > 1) {
    const itinerary = await page.locator('#range').innerText();
    assert.match(itinerary, /\d+ m/);
  }
  await input.choose('go');
  await page.waitForFunction(() => {
    const view = document.querySelector('#scene').dataset;
    return view.mode === 'camera' || view.travel === 'walking';
  });
  if (await page.locator('#scene').getAttribute('data-mode') !== 'camera') {
    await input.travel('free', 95000);
    await input.press('c', 'camera');
  }
  return label;
}

async function compose(page, input, number) {
  const light = number >= 6 ? '4' : number === 2 ? '3' : '2';
  await input.press('t', 'time');
  await input.press(light, 'camera');
  await input.press('r');
  if (number === 2) await input.press('f');
  await page.locator('#frameHint.ready').waitFor({ timeout: 16000 });
  await input.press('p');
  await rendered(page, 3);
  await input.press('Space', 'review');
  await page.locator('.printView figure img').evaluate(image => image.decode());
  assert.ok(await page.locator('.printView .score .bright').count() > 0);
}

async function resumeAlbum(page, input, expected) {
  await page.reload();
  await ready(page);
  await input.press('b', 'album');
  const prints = page.locator('.albumGrid button img');
  assert.equal(await prints.count(), expected);
  const loaded = await prints.evaluateAll(async images => {
    await Promise.all(images.map(image => image.decode()));
    return images.every(image => image.naturalWidth > 0 && image.naturalWidth <= 800);
  });
  assert.ok(loaded, 'Reload should restore every preview at album resolution');
  await input.choose('view-0', 'view');
  if (expected > 1) {
    // The whaleback portrait can fulfil the first letter again. Match the
    // actual local print and position, since two pictures may share a title.
    async function currentPrint(index) {
      const visible = await page.locator('.printView figure img').evaluate(async (img, key) => {
        await img.decode();
        return img.src === localStorage.getItem(key);
      }, journalKey + '.print.' + index);
      assert.ok(visible, 'Unexpected photograph at slot ' + index);
      const counter = await page.locator('.printView aside .eyebrow').innerText();
      assert.ok(counter.trim().endsWith(String(index + 1).padStart(2, '0')));
    }
    await currentPrint(0);
    await input.press('ArrowLeft');
    await currentPrint(expected - 1);
    await input.press('ArrowRight');
    await currentPrint(0);
  }
  await input.press('Escape', 'album');
  await input.press('Escape', 'play');
}

async function postLetters(page, input) {
  await input.press('j', 'letter');
  await input.choose('postRoute');
  await page.waitForFunction(() => {
    const canvas = document.querySelector('#scene');
    return canvas.dataset.mode === 'post' || canvas.dataset.travel === 'walking';
  });
  const alreadyThere = await page.locator('#scene').getAttribute('data-mode') === 'post';
  if (!alreadyThere) {
    await input.travel('free', 45000);
    await input.press('e', 'post');
  }
  await input.choose('send', 'ending');
  const state = await journal(page);
  assert.deepEqual(state.sent, [1, 2, 3, 4, 5, 6, 7]);
  await input.press('Enter', 'play');
  await input.travel('whale');
  await input.press('c', 'camera');
  await input.press('v');
  await input.press('p');
  await input.press('Enter', 'review');
  await input.choose('keep', 'play');
  const epilogue = await journal(page);
  assert.equal(epilogue.frames.at(-1).place, 10, 'The last portrait was taken on the whale');
  await input.hold(['Space'], () => input.travel('gliding'));
  await resumeAlbum(page, input, 8);
  await input.press('j', 'letter');
  await input.choose('ending', 'ending');
}

async function entireJourney(browser, report) {
  const start = Date.now();
  await visit(browser, { lang: 'zh' }, async ({ page, open, input }) => {
    await open();
    await input.press('n');
    const titles = new Set();
    for (let number = 1; number <= 7; number++) {
      const title = await walkToLetter(page, input, number);
      titles.add(title);
      await compose(page, input, number);
      assert.equal(await page.locator('.printView h2').innerText(), title);
      await input.press('Enter', 'play');
      const state = await journal(page);
      assert.equal(state.filed[number], number - 1);
      assert.equal(state.frames.length, number);
      assert.ok(state.frames.at(-1).matched.includes(number));
      assert.equal(state.frames.at(-1).selected, number);
      assert.ok(state.prints.every(length => length > 8000));
      assert.deepEqual(state.sent, []);
      if (number === 3 || number === 7) await resumeAlbum(page, input, number);
      report('Letter ' + number + ' · ' + title + ' · ' + Math.round((Date.now() - start) / 1000) + 's');
    }
    assert.equal(titles.size, 7);
    await postLetters(page, input);
  });
}

module.exports = { entireJourney, resumeAlbum };
