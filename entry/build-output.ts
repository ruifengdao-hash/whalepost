import { lstatSync, mkdirSync, readFileSync, readdirSync, realpathSync, writeFileSync } from 'node:fs';
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { buildDossier, type DossierCaps } from '../vendor/makefun-game.ts';
import { traceGame } from './offline.ts';
import { exposureLimit, views, type Exposure } from './captures.ts';

// This limit applies to the complete JSON envelope, including base64.
export const maxDossier = 1536 * 1024;
const maxOutput = 64 * 1024 * 1024;
const maxEntries = 1000;

// The entry point and the independent read-back both use the contest's
// gate limits. The library also has defaults shared with other contests.
export const islandCaps: DossierCaps = {
  text_max_bytes: 160 * 1024,
  screenshots: { max: views.length, max_bytes: exposureLimit },
  game_max_files: maxEntries - 3 - views.length,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000
};

function under(parent: string, path: string) {
  const tail = relative(parent, path);
  return !isAbsolute(tail) && tail !== '..' && !tail.startsWith('..' + sep);
}

function physicalOutput(requested: string) {
  const missing: string[] = [];
  let current = resolve(requested);
  while (!lstatSync(current, { throwIfNoEntry: false })) {
    const parent = dirname(current);
    if (parent === current) throw new Error('No accessible parent for the output');
    missing.unshift(relative(parent, current));
    current = parent;
  }
  if (!lstatSync(current).isDirectory()) throw new Error('Output must be a real directory');
  return join(realpathSync(current), ...missing);
}

// A repeated build may update known files. Refuse to mix in stale files
// or to follow links into a different directory. Leave all cleanup to the owner.
export function inspectDestination(folder: string, folders: Set<string>, names: Set<string>) {
  const conflicts: string[] = [];
  function visit(prefix: string) {
    for (const entry of readdirSync(join(folder, prefix), { withFileTypes: true })) {
      const name = prefix ? prefix + '/' + entry.name : entry.name;
      if (entry.isDirectory() && folders.has(name)) {
        visit(name);
      } else if (entry.isFile() && names.has(name)) {
        if (lstatSync(join(folder, name)).nlink !== 1) conflicts.push(name + ' (shared file)');
      } else {
        conflicts.push(name);
      }
    }
  }
  if (lstatSync(folder, { throwIfNoEntry: false })) visit('');
  if (conflicts.length) {
    throw new Error('Use a fresh output folder. Unexpected entries: ' + conflicts.slice(0, 8).join(', '));
  }
}

function replaceIfChanged(file: string, expected: Uint8Array) {
  const existing = lstatSync(file, { throwIfNoEntry: false });
  if (existing && existing.size === expected.byteLength && readFileSync(file).equals(expected)) return;
  writeFileSync(file, expected, { flag: existing ? 'w' : 'wx' });
}

export function prepareOutput(root: string, target: string, captures: Exposure[], caps: DossierCaps) {
  const source = realpathSync(root);
  const output = physicalOutput(target);
  if (under(output, source) || under(join(source, 'game'), output) || under(join(source, 'screenshots'), output)) {
    throw new Error('Build output overlaps the game or its source directory');
  }

  const game = join(source, 'game');
  const { tree, reached } = traceGame(game, caps);
  const directories = new Set(['game', 'screenshots', ...tree.directories.map(dir => 'game/' + dir)]);
  const inputs = [
    ...tree.files.map(file => 'game/' + file.path),
    ...captures.map(image => 'screenshots/' + image.name)
  ];
  const allNames = new Set([...inputs, 'dossier.json']);
  const count = directories.size + allNames.size;
  if (count > maxEntries) throw new Error('Output would hold ' + count + ' files and directories');
  inspectDestination(output, directories, allNames);

  // Assemble once in memory to catch a rejection without altering a good build.
  const preview = buildDossier(source, caps);
  if (preview.length > maxDossier) throw new Error('Dossier exceeds its 1536 KiB budget');
  const imageBytes = captures.reduce((sum, item) => sum + item.size, 0);
  const bytes = tree.totalBytes + imageBytes + preview.length;
  if (bytes > maxOutput) throw new Error('Entry exceeds the 64 MiB output budget');

  for (const subfolder of directories) mkdirSync(join(output, subfolder), { recursive: true });
  for (const name of inputs) {
    const data = readFileSync(join(source, name));
    const copy = join(output, name);
    replaceIfChanged(copy, data);
    if (!readFileSync(copy).equals(data)) throw new Error('Incomplete copy of ' + name);
  }
  const finalDossier = buildDossier(output, caps);
  if (!Buffer.from(finalDossier).equals(preview)) {
    throw new Error('The dossier changed while copying. Retry from a stable workspace.');
  }
  replaceIfChanged(join(output, 'dossier.json'), finalDossier);
  return {
    files: allNames.size,
    bytes,
    accessible: reached.size,
    assets: tree.files.length,
    dossier: finalDossier.length
  };
}
