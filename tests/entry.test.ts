import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { capturePlan, jpegFrame, surveyCaptures } from '../entry/captures.ts';
import { inspectDestination, prepareOutput } from '../entry/build-output.ts';
import { traceGame, traceReferences } from '../entry/offline.ts';
import { classifyGamePath, type GameTree } from '../vendor/makefun-game.ts';

const project = fileURLToPath(new URL('../', import.meta.url));
const gallery = surveyCaptures(project);
const paths = gallery.map(({ name, query }) => ({ name, query }));

function inspect(page: string, resources: Record<string, string> = {}) {
  const disk = new Map(Object.entries({ 'index.html': page, ...resources }));
  const files = [...disk].map(([path, data]) => ({
    path,
    cls: classifyGamePath(path),
    bytes: Buffer.byteLength(data)
  }));
  const tree: GameTree = {
    files,
    count: files.length,
    totalBytes: files.reduce((n, file) => n + file.bytes, 0),
    directories: []
  };
  return traceReferences(tree, name => {
    assert.ok(disk.has(name), 'Unexpected read of ' + name);
    return disk.get(name)!;
  });
}

test('all current Whalepost resources can be reached by the packaged page', () => {
  const graph = traceGame(join(project, 'game'), {});
  assert.deepEqual(graph.reached, new Set(graph.tree.files.map(f => f.path)));
  const music = graph.loads.find(edge => edge.via === 'new Audio');
  assert.equal(music?.source, 'src/sound.js');
  assert.equal(music?.target, 'audio/updraft.mp3');
  assert.ok(graph.loads.some(edge => edge.target === 'journal.css'));
});

test('external, escaping, and incorrectly capitalized paths are reported together', () => {
  const page = [
    '<script src="Src/pilot.js"></script>',
    '<link href="//invalid.example/remote.css" rel="stylesheet">',
    '<video src="%2e%2e/movie.mp4"></video>'
  ].join('');
  assert.throws(() => inspect(page, { 'src/pilot.js': '' }), error => {
    assert.ok(error instanceof Error);
    assert.match(error.message, /spelled src\/pilot\.js on disk/);
    assert.match(error.message, /remote\.css/);
    assert.match(error.message, /movie\.mp4/);
    return true;
  });
});

test('browser path rules differ for media and CSS backgrounds', () => {
  const graph = inspect('<script src="app/a.js"></script><link href="ui/mat.css?v=2">', {
    'app/a.js': "new Audio('music/main.mp3')",
    'music/main.mp3': '',
    'ui/mat.css': "@import 'grid.css'; .mark {background:url('../art/blue%20petal.png#one')}",
    'ui/grid.css': "b{mask:url(#vignette)} /* url(old.png) */",
    'art/blue petal.png': ''
  });
  assert.equal(graph.reached.size, 6);
  assert.ok(graph.reached.has('art/blue petal.png'));
  assert.ok(graph.reached.has('ui/grid.css'));
});

test('cyclic modules terminate and a mapped specifier uses the document base', () => {
  const graph = inspect(
    '<script type="importmap">{"imports":{"wind":"./breeze.js"}}</script>' +
    '<script type="module" src="src/entry.js"></script>', {
      'src/entry.js': "import 'wind'; import './sky.js';",
      'src/sky.js': "export { draw } from './entry.js';",
      'breeze.js': "export const drift = 2;"
    }
  );
  assert.ok(graph.loads.some(edge => edge.source === 'src/entry.js' && edge.target === 'breeze.js'));
  assert.equal(graph.loads.filter(edge => edge.target === 'src/sky.js').length, 1);
});

test('broken imports cannot silently disappear from the build plan', () => {
  assert.throws(() => inspect('<script type="module">import "fog";</script>'), /resolve import fog/);
  assert.throws(() => inspect('<script type="importmap">{</script>'), /import map/);
  assert.throws(() => inspect('<img src="a%xx.png">'), /Malformed URL/);
  assert.throws(() => inspect('<link href="icons.css">', {
    'icons.css': 'p { mask: url(https://invalid.example/icon.svg); }'
  }), /outside the game/);
});

test('captured views are four distinct, reproducible landscape frames', () => {
  assert.equal(new Set(gallery.map(item => item.sha256)).size, 4);
  for (const item of gallery) {
    assert.equal(item.width, 1280);
    assert.equal(item.height, 720);
    assert.equal(new URLSearchParams(item.query).get('shot'), item.view);
  }
});

test('ambiguous preview URLs and accidental thumbnail substitutions are refused', () => {
  const withFirst = (query: string) => [{ ...paths[0], query }, ...paths.slice(1)];
  assert.throws(() => capturePlan(withFirst('?shot=cover&shot=map&lang=en')), /preview/);
  assert.throws(() => capturePlan(withFirst('?shot=flight&lang=en')), /preview/);
  assert.throws(() => capturePlan(withFirst('file:///demo.html')), /local preview/);
  assert.throws(() => capturePlan([paths[1], paths[0], ...paths.slice(2)]), /cover-first/);
  assert.throws(() => capturePlan(paths.slice(1)), /four/);
});

test('the image reader rejects truncated and corrupt frames', () => {
  const bytes = readFileSync(join(project, 'screenshots', gallery[0].name));
  assert.throws(() => jpegFrame(bytes.subarray(1)), /start marker/);
  assert.throws(() => jpegFrame(bytes.subarray(0, -2)), /Truncated/);
  const damagedHeader = Buffer.from(bytes);
  damagedHeader.writeUInt16BE(0, 4);
  assert.throws(() => jpegFrame(damagedHeader), /segment length/);
  const noScan = Buffer.from([255, 216, 255, 217]);
  assert.throws(() => jpegFrame(noScan), /no image scan/);
});

test('a build aimed at the source or its parent stops before copying', () => {
  for (const path of ['.', '..', 'screenshots', 'game/out', 'game/src/entry']) {
    const build = () => prepareOutput(project, join(project, path), gallery, { text_max_bytes: 163840 });
    assert.throws(build, /overlaps/);
  }
});

test('an existing folder with unrecognized entries is left alone', () => {
  const folder = join(project, 'screenshots');
  const valid = new Set(paths.map(p => p.name));
  assert.doesNotThrow(() => inspectDestination(folder, new Set(), valid));
  valid.delete(gallery[1].name);
  assert.throws(() => inspectDestination(folder, new Set(), valid), /2-flight\.jpg/);
  assert.deepEqual(surveyCaptures(project), gallery);
});
