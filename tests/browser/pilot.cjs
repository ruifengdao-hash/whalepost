const assert = require('node:assert/strict');
const { visit, rendered } = require('./island.cjs');

// The movement HUD displays clearance above uneven ground. Record world
// altitude as well, otherwise a descent over a cliff looks like a climb.
// Observation only: all commands still come from physical browser inputs.
async function observePilot(page) {
  await page.addInitScript(() => {
    addEventListener('load', () => {
      const bind = bindGame;
      bindGame = function (trip, surface, renderer) {
        const input = bind(trip, surface, renderer);
        window.readFlight = () => ({
          location: [...trip.p.pos],
          heading: trip.p.course,
          camera: trip.yaw,
          glide: trip.p.air,
          rising: trip.p.climbing,
          sinking: trip.p.vy < 0,
          speed: trip.p.speed,
          footsteps: trip.walked,
          distance: trip.flown,
          train: trip.rode,
          banking: trip.p.bank,
          zoom: trip.zoom,
          pressed: trip.keys ?? '',
          elapsed: trip.time
        });
        return input;
      };
    }, { once: true });
  });
  return () => page.evaluate(() => window.readFlight());
}

function horizontal(a, b) {
  const [x, , z] = a.location;
  return Math.hypot(x - b.location[0], z - b.location[2]);
}

function signedTurn(a, b) {
  return (b.camera - a.camera) * 180 / Math.PI;
}

function aligned(a, b) {
  const dx = b.location[0] - a.location[0];
  const dz = b.location[2] - a.location[2];
  const course = Math.atan2(dx, -dz);
  return Math.cos(course - a.camera) > 0.995;
}

async function controlsInFlight(browser, report) {
  await visit(browser, { lang: 'zh' }, async ({ page, open, input }) => {
    const observe = await observePilot(page);
    await open();
    await input.press('n');
    const start = await observe();
    const top = await input.hold(['Space'], async () => {
      await input.travel('gliding');
      await page.waitForFunction(() => window.readFlight().location[1] > 35);
      assert.ok((await observe()).rising);
      return observe();
    });
    assert.ok(horizontal(start, top) > 4);
    await page.waitForFunction(() => window.readFlight().sinking);
    const drifting = await observe();
    await page.waitForTimeout(1250);
    const lower = await observe();
    assert.ok(lower.location[1] < drifting.location[1]);
    assert.ok(aligned(drifting, lower));
    const velocity = horizontal(drifting, lower) / (lower.elapsed - drifting.elapsed);
    assert.ok(velocity > 4.15 && velocity < 4.55, 'Automatic forward flight ' + velocity);
    report('No keys held: ' + velocity.toFixed(2) + ' m/s');

    await input.hold(['Space', 'w'], async () => {
      await page.waitForFunction(() => {
        const frame = window.readFlight();
        return frame.rising && frame.speed > 9.8;
      });
      const before = await observe();
      const turn = await input.hold(['ArrowLeft'], async () => {
        await page.waitForTimeout(1150);
        const tilted = await observe();
        assert.ok(Math.abs(tilted.banking) > 0.1);
        assert.ok(signedTurn(before, tilted) < -60);
        assert.ok(horizontal(before, tilted) > 6);
        return tilted;
      });
      await rendered(page, 3);
      const straight = await observe();
      assert.equal(straight.pressed, 'W');
      await page.waitForTimeout(480);
      const further = await observe();
      assert.ok(horizontal(straight, further) > 3);
      assert.ok(aligned(straight, further));
      assert.ok(Math.abs(signedTurn(straight, further)) < 0.1);
      assert.ok(Math.abs(further.banking) < Math.abs(turn.banking));
    });
    await page.waitForFunction(() => window.readFlight().speed < 6);
    await input.press('c', 'camera');
    const frame = await observe();
    await page.waitForTimeout(400);
    assert.deepEqual((await observe()).location, frame.location);
    await input.press('c', 'play');
    await page.waitForTimeout(840);
    const moving = await observe();
    assert.ok(moving.glide && moving.sinking && horizontal(frame, moving) > 2);
  });
}

async function circles(browser, report) {
  await visit(browser, {}, async ({ page, open, input }) => {
    const observe = await observePilot(page);
    await open();
    for (const [key, flying, sign] of [
      ['a', false, -1], ['ArrowRight', false, 1],
      ['d', true, 1], ['ArrowLeft', true, -1]
    ]) {
      await input.press('Escape', 'pause');
      await input.choose('home', 'play');
      if (flying) {
        await input.hold(['Space'], () => page.waitForFunction(() => window.readFlight().location[1] > 40));
      }
      const initial = await observe();
      await input.hold([key], async () => {
        const expected = sign > 0 ? 'D' : 'A';
        const held = page.locator('#directionKeys .pressed');
        await held.waitFor();
        assert.equal(await held.innerText(), expected);
        let previous = initial;
        for (let quadrant = 0; quadrant < 5; quadrant++) {
          await page.waitForTimeout(flying ? 930 : 785);
          const current = await observe();
          assert.equal(current.glide, flying);
          assert.ok(sign * signedTurn(previous, current) > 40, 'Turn stopped in segment ' + quadrant);
          assert.ok(horizontal(previous, current) > 1.5, 'Turn became stationary');
          previous = current;
        }
      });
      const released = await observe();
      const degrees = signedTurn(initial, released);
      assert.ok(sign * degrees > 360);
      await page.waitForTimeout(650);
      const later = await observe();
      assert.equal(later.pressed, '');
      assert.equal(later.camera, released.camera);
      if (flying) {
        assert.ok(aligned(released, later));
        assert.ok(horizontal(released, later) > 2.5);
      } else {
        assert.deepEqual(later.location, released.location);
      }
      report((flying ? 'Air ' : 'Ground ') + key + ': ' + Math.round(degrees) + '° before release');
    }
  });
}

async function manualTravel(browser) {
  await visit(browser, {}, async ({ page, open, input }) => {
    const observe = await observePilot(page);
    await open();
    await input.press('j', 'letter');
    await input.choose('select-5');
    await input.choose('track-5', 'play');
    await input.travel('walking');
    const walking = await observe();
    await input.hold(['w', 'd'], async () => {
      await input.travel('free');
      await page.waitForTimeout(550);
      const manual = await observe();
      assert.ok(manual.footsteps > walking.footsteps + 1);
      assert.equal(manual.pressed, 'WD');
      assert.ok(signedTurn(walking, manual) > 20);
    });
    await input.press('c', 'camera');
    await page.mouse.move(610, 380);
    const first = await observe();
    await page.mouse.wheel(0, -200);
    await page.waitForFunction(start => window.readFlight().zoom > start, first.zoom);
    await page.mouse.down();
    await page.mouse.move(840, 334, { steps: 7 });
    await page.mouse.up();
    await input.press('Escape', 'play');
    assert.ok(Math.abs(signedTurn(first, await observe())) > 10);
  });
}

module.exports = { observePilot, horizontal, signedTurn, controlsInFlight, circles, manualTravel };
