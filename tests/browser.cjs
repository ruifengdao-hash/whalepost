// Run "node --test tests/browser.cjs" after a build. Playwright is a local
// QA tool only. Neither main.ts nor the browser game imports this file.
const { before, after, test } = require('node:test');
const { openChrome } = require('./browser/island.cjs');
const { compare } = require('./browser/photographs.cjs');
const { entireJourney } = require('./browser/journey.cjs');
const { controlsInFlight, circles, manualTravel } = require('./browser/pilot.cjs');
const keepsakes = require('./browser/keepsakes.cjs');
const { mobileFlight, mobileAlbum } = require('./browser/touch.cjs');
const { standalone } = require('./browser/portable.cjs');

let browser;
before(async () => { browser = await openChrome(); });
after(async () => { if (browser) await browser.close(); });

test('the four published pictures replay in an offline browser', async context => {
  await compare(browser, text => context.diagnostic(text));
});

test('steering continues beyond a complete circle on foot and in the air', async context => {
  await circles(browser, line => context.diagnostic(line));
});

test('the glider coasts between climbs and holds still for framing', async context => {
  await controlsInFlight(browser, line => context.diagnostic(line));
});

test('manual input reclaims an automatic route, mouse drag and wheel frame a picture', async () => {
  await manualTravel(browser);
});

test('filters, postcard exports and restored prints work without the network', async () => {
  await keepsakes.postcardAndReload(browser);
});

test('Southwind gives a stamp, a train ride and a gliding launch', async () => {
  await keepsakes.stationSouvenir(browser);
});

test('a full local store allows a temporary print and download', async () => {
  await keepsakes.storageFallback(browser);
});

test('all preview scenes leave existing journal data intact', async () => {
  await keepsakes.galleryProtection(browser);
});

test('touch flight supports a second finger and releases on cancellation', async () => {
  await mobileFlight(browser);
});

test('touch photography and the album survive rotating the screen', async () => {
  await mobileAlbum(browser);
});

test('the portable file includes working local music, a shutter and album storage', {
  skip: process.env.WHALEPOST_PORTABLE ? false : 'Set WHALEPOST_PORTABLE to a freshly exported HTML file'
}, async () => {
  await standalone(browser, process.env.WHALEPOST_PORTABLE);
});

test('complete the seven letters, post them and fly from the whale deck', {
  timeout: 360000,
  skip: process.env.WHALEPOST_JOURNEY === '1' ? false : 'Set WHALEPOST_JOURNEY=1 for the unaccelerated expedition'
}, async context => {
  await entireJourney(browser, text => context.diagnostic(text));
});
