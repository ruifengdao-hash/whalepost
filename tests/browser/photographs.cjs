const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { root, product, visit, rendered } = require('./island.cjs');

const expectations = {
  cover: { mode: 'play', travel: 'free', visible: '#mini' },
  flight: { mode: 'play', travel: 'gliding', visible: '#altitude' },
  map: { mode: 'map', visible: '#chart' },
  finder: { mode: 'camera', visible: '#subject' }
};

function submittedImage(item, image) {
  assert.equal(image.name, item.name);
  assert.equal(image.media_type, 'image/jpeg');
  assert.equal(image.sha256, item.sha256);
  const source = readFileSync(join(root, 'screenshots', item.name));
  const packaged = readFileSync(join(product, 'screenshots', item.name));
  assert.ok(source.equals(packaged), 'The built screenshot must match the project');
  assert.ok(source.equals(Buffer.from(image.base64, 'base64')), 'The judge should see the same bytes');
  return source;
}

// Always let Chrome encode the entire viewport directly. Never crop or
// write over the reference files while comparing a build.
async function photograph(page, limit) {
  let low = 60;
  let high = 98;
  let best;
  while (low <= high) {
    const quality = Math.floor((high + low) * 0.5);
    const bytes = await page.screenshot({ type: 'jpeg', quality, scale: 'css', fullPage: false });
    if (bytes.byteLength <= limit) {
      best = { quality, bytes };
      low = quality + 1;
    } else {
      high = quality - 1;
    }
  }
  assert.ok(best, 'No browser JPEG fits the screenshot budget at the requested size');
  return best;
}

// Give a useful visual error for differences in fonts or WebGL drivers.
// A small measured distance is still reported separately from an exact hash.
async function difference(page, first, second) {
  return page.evaluate(async data => {
    async function pixels(base64) {
      const picture = new Image();
      picture.src = 'data:image/jpeg;base64,' + base64;
      await picture.decode();
      if (picture.width !== innerWidth || picture.height !== innerHeight) {
        throw new Error('The screenshot does not cover the requested viewport');
      }
      const surface = document.createElement('canvas');
      surface.width = picture.width;
      surface.height = picture.height;
      const context = surface.getContext('2d', { willReadFrequently: true });
      context.drawImage(picture, 0, 0);
      return context.getImageData(0, 0, picture.width, picture.height).data;
    }
    const [reference, actual] = await Promise.all(data.map(pixels));
    const regions = Array.from({ length: 16 }, () => ({ count: 0, delta: 0 }));
    let distance = 0;
    let changed = 0;
    for (let pixel = 0; pixel < actual.length; pixel += 4) {
      const column = (pixel / 4) % innerWidth;
      const row = Math.floor(pixel / (4 * innerWidth));
      const tile = Math.floor(column * 4 / innerWidth) + 4 * Math.floor(row * 4 / innerHeight);
      const dr = Math.abs(reference[pixel] - actual[pixel]);
      const dg = Math.abs(reference[pixel + 1] - actual[pixel + 1]);
      const db = Math.abs(reference[pixel + 2] - actual[pixel + 2]);
      const amount = (dr + dg + db) / 3;
      distance += amount;
      regions[tile].delta += amount;
      regions[tile].count++;
      if (amount > 32) changed++;
    }
    const area = innerWidth * innerHeight;
    return {
      mean: distance / area,
      changed: changed / area,
      worstTile: Math.max(...regions.map(r => r.delta / r.count))
    };
  }, [first.toString('base64'), second.toString('base64')]);
}

async function compare(browser, report) {
  const { surveyCaptures, exposureLimit } = await import('../../entry/captures.ts');
  const dossier = JSON.parse(readFileSync(join(product, 'dossier.json'), 'utf8'));
  const scenes = surveyCaptures(root);
  assert.equal(dossier.cover, 0);
  assert.equal(dossier.images.length, scenes.length);
  const results = [];
  await visit(browser, {}, async ({ page, open, input }) => {
    for (const [number, shot] of scenes.entries()) {
      const baseline = submittedImage(shot, dossier.images[number]);
      const scene = expectations[shot.view];
      await page.setViewportSize({ width: shot.width, height: shot.height });
      await open(shot.query);
      await input.mode(scene.mode);
      if (scene.travel) await input.travel(scene.travel);
      await page.locator(scene.visible).waitFor();
      await rendered(page, 4);
      const { bytes, quality } = await photograph(page, exposureLimit);
      const digest = createHash('sha256').update(bytes).digest('hex');
      const exact = digest === shot.sha256;
      const measured = await difference(page, baseline, bytes);
      const description = exact ? 'byte-identical' : JSON.stringify(measured);
      report(shot.name + ' at JPEG ' + quality + ' — ' + description);
      assert.equal(await page.evaluate(() => localStorage.length), 0, 'A preview changed the album');
      results.push({ name: shot.name, exact, ...measured });
    }
  });
  const different = results.filter(row => !row.exact);
  if (process.env.WHALEPOST_EXACT === '1') {
    assert.deepEqual(different.map(row => row.name), [], 'Require the original browser, fonts and renderer');
  }
  for (const row of different) {
    assert.ok(row.mean < 3 && row.changed < 0.025 && row.worstTile < 9, 'Review ' + row.name + ' in the browser');
  }
  return results;
}

module.exports = { compare, difference };
