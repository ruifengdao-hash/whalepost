// Export a separate, double-clickable copy for offline play on another
// computer. The contest always receives game/ with the original files.
import { existsSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { dirname, extname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { islandCaps } from '../entry/build-output.ts';
import { traceGame } from '../entry/offline.ts';
import { htmlFacts, INDEX_HTML, resolveGamePath } from '../vendor/makefun-game.ts';
import { digest, requireFact, ReviewFailure } from './source.ts';

const mediaTypes = new Map([
  ['.mp3', 'audio/mpeg'],
  ['.ogg', 'audio/ogg'],
  ['.png', 'image/png'],
  ['.jpg', 'image/jpeg'],
  ['.webp', 'image/webp'],
  ['.svg', 'image/svg+xml'],
  ['.woff2', 'font/woff2']
]);

export function asDocument(folder: string) {
  const { tree, reached } = traceGame(folder, islandCaps);
  const available = new Set(tree.files.map(item => item.path));
  const used = new Set<string>([INDEX_HTML]);
  const embedded = new Map<string, string>();
  const loadText = (name: string) => readFileSync(join(folder, name), 'utf8');

  function asset(raw: string, from: string) {
    const path = resolveGamePath(decodeURIComponent(raw), from);
    requireFact(path && available.has(path), 'Unknown asset while combining ' + from);
    used.add(path);
    return path;
  }

  function inlineMedia(ref: string, origin: string) {
    if (/^data:/i.test(ref) || ref.startsWith('#')) return ref;
    const local = asset(ref, origin);
    let uri = embedded.get(local);
    if (uri) return uri;
    const mime = mediaTypes.get(extname(local).toLowerCase());
    requireFact(mime, 'Unsupported portable media type in ' + local);
    const payload = readFileSync(join(folder, local)).toString('base64');
    uri = 'data:' + mime + ';base64,' + payload;
    embedded.set(local, uri);
    return uri;
  }

  function css(ref: string) {
    const filename = asset(ref, INDEX_HTML);
    const text = loadText(filename);
    requireFact(!/<\/style\b/i.test(text), 'Unexpected style end tag in ' + filename);
    requireFact(!/@import\b/i.test(text), 'Separate stylesheet imports need a file-based build');
    const tokens = /url\(\s*(['"]?)([^)'"]+)\1\s*\)/gi;
    const sheet = text.replace(tokens, (_, quote, location) => {
      const url = inlineMedia(location.trim(), filename);
      return 'url(' + JSON.stringify(url) + ')';
    });
    return '<style>\n' + sheet + '\n</style>';
  }

  function script(ref: string) {
    const name = asset(ref, INDEX_HTML);
    const js = loadText(name);
    requireFact(!/<\/script\b/i.test(js), 'Unexpected script end tag in ' + name);
    const media = /\bnew\s+Audio\(\s*(['"])([^'"\r\n]+)\1\s*\)/g;
    const code = js.replace(media, (_, quote, url) => {
      return 'new Audio(' + JSON.stringify(inlineMedia(url, INDEX_HTML)) + ')';
    });
    return '<script>\n' + code + '\n</script>';
  }

  const page = loadText(INDEX_HTML);
  const tags = htmlFacts(page);
  requireFact(tags.importMaps.length === 0 && tags.scripts.every(s => !s.type),
    'The portable edition supports this project’s classic scripts');
  const styles = /<link\s+rel="stylesheet"\s+href="([^"]+)"\s*>/gi;
  const scripts = /<script\s+src="([^"]+)"\s*><\/script>/gi;
  const combined = page.replace(styles, (_, url) => css(url)).replace(scripts, (_, url) => script(url));
  const result = htmlFacts(combined);
  requireFact(result.scripts.length === tags.scripts.length, 'Unexpected number of scripts in the portable document');
  requireFact(result.scripts.every(item => item.src === null), 'There are still scripts to load');
  requireFact(result.links.every(link => link.href.startsWith('data:')), 'There are still linked resources');
  requireFact(result.resources.every(media => media.src.startsWith('data:')), 'There are still media files to load');
  for (const name of reached) requireFact(used.has(name), 'No portable representation of ' + name);
  return { html: Buffer.from(combined, 'utf8'), scripts: tags.scripts.length, files: used.size };
}

export function savePortable(project: string, destination: string) {
  requireFact(extname(destination).toLowerCase() === '.html', 'Choose an .html file for offline play');
  const target = resolve(destination);
  const parent = realpathSync(dirname(target));
  const within = relative(realpathSync(project), parent);
  const outside = isAbsolute(within) || within === '..' || within.startsWith('..' + sep);
  requireFact(outside || within.split(sep)[0] === 'output',
    'For a portable copy use output/ or a folder outside the repository');
  requireFact(!existsSync(target), 'Choose a new filename to avoid overwriting an earlier export');
  const source = join(project, 'out', 'game');
  const content = asDocument(source);
  writeFileSync(target, content.html, { flag: 'wx' });
  const saved = readFileSync(target);
  requireFact(saved.equals(content.html), 'HTML did not round-trip to disk');
  return {
    sha256: digest(saved),
    bytes: saved.length,
    files: content.files,
    scripts: content.scripts
  };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const project = fileURLToPath(new URL('../', import.meta.url));
  try {
    const args = process.argv.slice(2);
    requireFact(args.length === 1, 'Usage: node review/portable.ts <new filename.html>');
    const result = savePortable(project, args[0]);
    console.log('Whalepost offline edition:', result.files, 'source files,', result.bytes, 'bytes');
    console.log('SHA-256', result.sha256);
  } catch (error) {
    console.error(error instanceof ReviewFailure ? error.message : 'Check your build and destination folder.');
    process.exitCode = 1;
  }
}
