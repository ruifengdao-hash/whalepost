const assert = require('node:assert/strict');
const { basename, resolve } = require('node:path');
const { readFileSync } = require('node:fs');
const { game, visit, journal, ready } = require('./island.cjs');

async function standalone(browser, destination) {
  const { asDocument } = await import('../../review/portable.ts');
  const { jpegFrame } = await import('../../entry/captures.ts');
  const file = resolve(destination);
  const source = asDocument(game);
  assert.ok(source.html.equals(readFileSync(file)), 'Portable file must match the current build');
  await visit(browser, { file, lang: 'zh' }, async ({ page, open, input, traffic }) => {
    await open('');
    await input.mode('play');
    assert.match(await page.locator('#walkTips').innerText(), /按住转弯/);
    const counts = await page.evaluate(() => ({
      scripts: document.scripts.length,
      external: document.querySelectorAll('script[src], link[rel="stylesheet"][href]').length
    }));
    assert.equal(counts.scripts, source.scripts);
    assert.equal(counts.external, 0);
    await input.hold(['Space'], async () => {
      await input.travel('gliding');
      await page.waitForFunction(() => document.querySelector('#altitude')?.textContent.includes('↑'));
      await page.waitForFunction(() => sound?.music?.currentTime > 0.15);
    });
    const track = await page.evaluate(() => ({
      local: sound.music.currentSrc.startsWith('data:audio/mpeg;base64,'),
      playable: !sound.music.error && Number.isFinite(sound.music.duration),
      loop: sound.music.loop
    }));
    assert.ok(track.local && track.playable && track.loop);
    await input.press('n');
    await page.waitForFunction(() => sound.music.muted);
    await input.press('c', 'camera');
    await input.press('Space', 'review');
    const picture = await input.download('raw');
    assert.deepEqual(jpegFrame(picture.bytes), page.viewportSize());
    await input.press('Enter', 'play');
    await page.reload();
    await ready(page);
    await input.press('b', 'album');
    assert.equal((await journal(page)).frames.length, 1);
    await page.locator('.albumGrid img').evaluate(img => img.decode());
    assert.deepEqual([...traffic.files], [basename(file)]);
  });
}

module.exports = { standalone };
