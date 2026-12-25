import { lstatSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  htmlFacts, importMapMatch, importMapOf, INDEX_HTML, INDEX_HTML_MAX_BYTES,
  isRelativeSpecifier, readGameTree, resolveGamePath, sourceImports,
  type GameCaps, type GameTree
} from '../vendor/makefun-game.ts';

export type Load = {
  source: string;
  target: string;
  via: string;
};

export interface OfflinePlan {
  tree: GameTree;
  loads: Load[];
  reached: Set<string>;
}

function shortLabel(value: string) {
  return value.split(/[?#]/, 1)[0].slice(0, 100);
}

// Walk literal references for this game's file:// layout. Runtime requests,
// including computed image URLs, still need observing in a real browser.
export function traceGame(folder: string, caps: GameCaps): OfflinePlan {
  if (!lstatSync(folder).isDirectory()) throw new Error('game/ must be a plain directory');
  const tree = readGameTree(folder, caps);
  const read = (file: string) => readFileSync(join(folder, file), 'utf8');
  return traceReferences(tree, read);
}

export function traceReferences(tree: GameTree, read: (path: string) => string): OfflinePlan {
  const files = new Map(tree.files.map(file => [file.path, file]));
  const index = files.get(INDEX_HTML);
  if (!index || index.bytes > INDEX_HTML_MAX_BYTES) throw new Error('Check game/index.html and its size');
  const page = htmlFacts(read(INDEX_HTML));
  const { map, error } = importMapOf(page);
  if (error) throw new Error(error);
  const problems = new Set<string>();
  const loads: Load[] = [];
  const reached = new Set([INDEX_HTML]);
  const folded = new Map<string, string>();

  for (const file of files.keys()) {
    const key = file.toLowerCase();
    const twin = folded.get(key);
    if (twin) problems.add('Ambiguous filename case: ' + twin + ' and ' + file);
    folded.set(key, file);
  }

  function link(source: string, ref: string, via: string, base = source) {
    const raw = ref.trim();
    if (/^data:/i.test(raw)) return;
    const label = source + ' (' + via + ') ' + shortLabel(raw);
    let decoded: string;
    try {
      decoded = decodeURIComponent(raw.split(/[?#]/, 1)[0]);
    } catch {
      problems.add('Malformed URL: ' + label);
      return;
    }
    const file = resolveGamePath(decoded, base);
    if (!file || decoded.includes('\\') || decoded.includes('\0')) {
      problems.add('Reference outside the game: ' + label);
      return;
    }
    if (!files.has(file)) {
      const otherCase = folded.get(file.toLowerCase());
      const suffix = otherCase ? ' (spelled ' + otherCase + ' on disk)' : '';
      problems.add('Missing resource: ' + label + suffix);
      return;
    }
    loads.push({ source, target: file, via });
    reached.add(file);
  }

  function javascript(file: string, source: string) {
    for (const spec of sourceImports(source)) {
      if (isRelativeSpecifier(spec) || /^data:/i.test(spec)) {
        link(file, spec, 'import');
      } else {
        const match = importMapMatch(map, spec, file);
        if (match.value === null) problems.add(file + ' cannot resolve import ' + shortLabel(spec));
        else link(file, match.value, 'import map', INDEX_HTML);
      }
    }
    // Audio elements and fetch in a window use the document base, even
    // when their constructor appears inside a script in src/.
    const literal = /\b(new\s+Audio|fetch)\s*\(\s*(['"])([^'"\r\n]+)\2/g;
    for (const hit of source.matchAll(literal)) {
      link(file, hit[3], hit[1], INDEX_HTML);
    }
  }

  function stylesheet(file: string) {
    const sheet = read(file).replace(/\/\*[\s\S]*?\*\//g, '');
    const urls = /url\(\s*(?:"([^"]*)"|'([^']*)'|([^)]*))\s*\)/gi;
    for (const ref of sheet.matchAll(urls)) {
      const value = (ref[1] ?? ref[2] ?? ref[3]).trim();
      if (!value.startsWith('#')) link(file, value, 'CSS url');
    }
    for (const ref of sheet.matchAll(/@import\s+(['"])([^'"]+)\1/gi)) {
      link(file, ref[2], 'CSS import');
    }
  }

  if (map) {
    for (const group of [map.imports, ...Object.values(map.scopes)]) {
      for (const target of Object.values(group)) {
        if (target && !target.endsWith('/')) link(INDEX_HTML, target, 'import map');
      }
    }
  }
  for (const tag of page.links) link(INDEX_HTML, tag.href, tag.rel || 'link');
  for (const tag of page.resources) link(INDEX_HTML, tag.src, tag.tag);
  for (const script of page.scripts) {
    if (script.src !== null) link(INDEX_HTML, script.src, 'script');
    else if (script.type !== 'importmap') javascript(INDEX_HTML, script.text);
  }
  // Set iteration includes new members. This handles cycles and keeps
  // dependency chains shallow in memory even with deeply nested sheets.
  for (const file of reached) {
    if (/\.m?js$/i.test(file)) javascript(file, read(file));
    if (/\.css$/i.test(file)) stylesheet(file);
  }
  if (problems.size) throw new Error([...problems].join('\n'));
  return { tree, loads, reached };
}
