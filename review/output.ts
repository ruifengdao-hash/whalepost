import { lstatSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { surveyCaptures, type Exposure } from '../entry/captures.ts';
import { islandCaps, maxDossier } from '../entry/build-output.ts';
import { traceGame } from '../entry/offline.ts';
import { buildDossier, DOSSIER_SCHEMA } from '../vendor/makefun-game.ts';
import { digest, requireFact, type Snapshot } from './source.ts';

export function readDossier(bytes: Buffer, photos: Exposure[]) {
  requireFact(bytes.byteLength <= maxDossier, 'The complete dossier is over budget');
  const header = JSON.parse(bytes.toString('utf8'));
  requireFact(header.schema === DOSSIER_SCHEMA, 'Unexpected dossier schema');
  requireFact(header.cover === 0 && photos[0]?.view === 'cover', 'Opening view is not the cover');
  requireFact(typeof header.text === 'string' && header.text.trim().length > 0, 'Empty source outline');
  const textSize = Buffer.byteLength(header.text);
  requireFact(textSize <= islandCaps.text_max_bytes, 'Source outline is over budget');
  requireFact(Array.isArray(header.images) && header.images.length === photos.length, 'Missing dossier frames');
  const pictures = photos.map((expected, slot) => {
    const actual = header.images[slot];
    requireFact(actual?.name === expected.name && actual.media_type === 'image/jpeg',
      'Incorrect dossier frame at position ' + (slot + 1));
    requireFact(typeof actual.base64 === 'string', 'Expected embedded JPEG bytes');
    const file = Buffer.from(actual.base64, 'base64');
    requireFact(file.length === expected.size && digest(file) === expected.sha256,
      'Embedded frame differs from ' + expected.name);
    requireFact(actual.sha256 === expected.sha256, 'The declared picture hash is stale');
    return {
      view: expected.view,
      bytes: expected.size,
      dimensions: [expected.width, expected.height]
    };
  });
  return { sha256: digest(bytes), bytes: bytes.byteLength, textSize, pictures };
}

function inventory(base: string) {
  const required = ['game', 'screenshots', 'dossier.json'];
  const content = readdirSync(base, { withFileTypes: true });
  requireFact(content.length === required.length && content.every(entry => required.includes(entry.name)),
    'Use an output directory containing only the two trees and the dossier');
  const names = new Set<string>();
  function scan(dir: string) {
    for (const item of readdirSync(join(base, dir), { withFileTypes: true })) {
      const name = dir + '/' + item.name;
      if (item.isDirectory() && dir.startsWith('game')) scan(name);
      else {
        requireFact(item.isFile(), 'Output should contain ordinary files');
        names.add(name);
      }
    }
  }
  for (const folder of ['game', 'screenshots']) {
    requireFact(lstatSync(join(base, folder)).isDirectory(), 'Unexpected output link');
    scan(folder);
  }
  requireFact(lstatSync(join(base, 'dossier.json')).isFile(), 'Expected a regular dossier file');
  return names;
}

// Compare even files beyond the dossier's truncated source excerpt, as
// well as media which the scorer only counts by file type.
export function reviewOutput(root: string, snapshot: Pick<Snapshot, 'objects'>) {
  const build = join(root, 'out');
  const copied = inventory(build);
  const expected = [...snapshot.objects.keys()].filter(filename => /^(game|screenshots)\//.test(filename));
  requireFact(expected.length === copied.size, 'Output and commit have different asset counts');
  let byteCount = 0;
  for (const asset of expected) {
    requireFact(copied.has(asset), 'Build is missing ' + asset);
    const bytes = readFileSync(join(build, asset));
    requireFact(bytes.equals(readFileSync(join(root, asset))), 'Rebuild after changes to ' + asset);
    byteCount += bytes.length;
  }
  const plan = traceGame(join(build, 'game'), islandCaps);
  const dossier = readFileSync(join(build, 'dossier.json'));
  const report = readDossier(dossier, surveyCaptures(root));
  const rebuilt = buildDossier(build, islandCaps);
  requireFact(dossier.equals(rebuilt), 'Reassembling the dossier produced different bytes');
  return {
    assetBytes: byteCount,
    assets: expected.length,
    referenced: plan.reached.size,
    totalGameFiles: plan.tree.files.length,
    dossier: report
  };
}
