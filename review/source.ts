// Release checks run on a developer's machine only. All Git operations
// are read-only and all public metadata is reduced to a few safe fields.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { lstatSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

export const competition = 'best-open-world-game-20261224-0000';
export const homepage = 'https://make.fun/bounty/' + competition;
export const digest = (data: Buffer) => createHash('sha256').update(data).digest('hex');

export class ReviewFailure extends Error {}

export function requireFact(condition: unknown, message: string): asserts condition {
  if (!condition) throw new ReviewFailure(message);
}

export function publicRepository(remote: string) {
  const match = remote.trim().match(/^(?:https:\/\/github\.com\/|git@github\.com:|ssh:\/\/git@github\.com\/)([a-z0-9-]+)\/([a-z0-9_.-]+?)\/?$/i);
  requireFact(match, 'Use a GitHub origin without embedded credentials or URL parameters');
  const owner = match[1];
  const repo = match[2].replace(/\.git$/i, '');
  requireFact(!['', '.', '..'].includes(repo), 'Missing GitHub repository name');
  const slug = owner + '/' + repo;
  return { slug, link: 'https://github.com/' + slug };
}

export function gitText(root: string, args: string[]) {
  try {
    return execFileSync('git', ['-C', root, ...args], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
      timeout: 30000,
      maxBuffer: 4 * 1024 * 1024,
      windowsHide: true,
      env: { ...process.env, GIT_TERMINAL_PROMPT: '0', GIT_OPTIONAL_LOCKS: '0' }
    });
  } catch {
    throw new ReviewFailure('Could not read Git metadata with git ' + args[0]);
  }
}

export function verifyReadme(markdown: string, slug: string) {
  const base = 'https://make.fun/badge/' + competition;
  const project = base + '/' + slug;
  const expected = [base + '.svg', project + '/rank.svg', project + '/reward.svg'];
  const prose = markdown.replace(/^`{3}[^\n]*\n[\s\S]*?^`{3}/gm, '').replace(/<!--[\s\S]*?-->/g, '');
  const images = [...prose.matchAll(/!\[[^\]]*\]\((https:\/\/[^\s)]+)\)/g)].map(match => match[1]);
  for (const badge of expected) {
    requireFact(images.includes(badge), 'Check the README badge ending in ' + badge.split('/').at(-1));
  }
  requireFact(prose.includes('](' + homepage), 'Link the README to the open world competition');
  return expected.length;
}

export function verifyOwner(text: string) {
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new ReviewFailure('The owner proof must be JSON');
  }
  requireFact(data && typeof data === 'object' && !Array.isArray(data), 'Invalid owner proof');
  requireFact(Object.keys(data).length === 1 && typeof data.wallet === 'string',
    'The publicly committed owner proof must contain only the wallet field');
  const alphabet = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
  const address = data.wallet;
  requireFact(address.length >= 32 && address.length <= 44, 'Unexpected address length');
  let value = 0n;
  for (const digit of address) {
    const index = alphabet.indexOf(digit);
    requireFact(index >= 0, 'The owner address is not base58');
    value = value * 58n + BigInt(index);
  }
  const zeroBytes = address.match(/^1*/)[0].length;
  let length = zeroBytes;
  while (value) {
    length++;
    value >>= 8n;
  }
  requireFact(length === 32, 'Expected a 32-byte public address');
  // Only make.fun can confirm account linkage at submission time.
  return true;
}

function listSnapshot(root: string, revision: string) {
  const listing = gitText(root, ['ls-tree', '--full-tree', '-r', '-z', revision]);
  const objects = new Map<string, string>();
  for (const row of listing.split('\0')) {
    if (row === '') continue;
    const fields = /^(100644|100755) blob ([a-f0-9]{40})\t([^\r\n\t]+)$/.exec(row);
    requireFact(fields, 'Snapshot contains a link, submodule or unsupported path');
    const file = fields[3];
    requireFact(!/(?:^|\/)(?:\.env(?:\.|$)|transcripts?[^/]*\.tar\.gz$)|\.(?:jsonl|pem|key|pfx|log)$/i.test(file),
      'Keep local credentials, logs and session archives outside Git');
    requireFact(!/^(out|output|\.playwright-cli)\//.test(file), 'Generated output was added to the commit');
    requireFact(!file.startsWith('.makefun/') || file === '.makefun/owner.json',
      'Inspect non-public make.fun settings before publishing');
    objects.set(file, fields[2]);
  }
  return objects;
}

export function reviewSnapshot(root: string) {
  const revision = gitText(root, ['rev-parse', '--verify', 'HEAD']).trim();
  requireFact(/^[0-9a-f]{40}$/.test(revision), 'A committed SHA-1 snapshot is required');
  const origin = publicRepository(gitText(root, ['remote', 'get-url', 'origin']));
  const pending = gitText(root, ['status', '--porcelain=v1', '--untracked-files=normal']);
  requireFact(pending.length === 0, 'Working directory and committed snapshot differ');
  const objects = listSnapshot(root, revision);
  const needs = [
    'README.md', 'main.ts', 'shots.json', 'LICENSE', 'vendor/makefun-game.ts',
    'game/index.html', '.makefun/owner.json'
  ];
  for (const file of needs) requireFact(objects.has(file), 'Missing ' + file + ' in this commit');
  let totalBytes = 0;
  for (const [name, expected] of objects) {
    const path = join(root, name);
    const stat = lstatSync(path);
    requireFact(stat.isFile(), 'Expected plain source files');
    const handle = createHash('sha1');
    handle.update('blob ' + stat.size + '\0');
    handle.update(readFileSync(path));
    requireFact(handle.digest('hex') === expected, 'Local bytes differ from Git for ' + name);
    totalBytes += stat.size;
  }
  const read = (name: string) => readFileSync(join(root, name), 'utf8');
  requireFact(read('LICENSE').startsWith('SPDX-License-Identifier: MIT'), 'Expected the MIT licence');
  const badges = verifyReadme(read('README.md'), origin.slug);
  const proof = verifyOwner(read('.makefun/owner.json'));
  const tree = gitText(root, ['rev-parse', revision + '^{tree}']).trim();
  return { ...origin, revision, tree, files: objects.size, totalBytes, badges, proof, objects };
}

export type Snapshot = ReturnType<typeof reviewSnapshot>;

export function verifyKit(kit: string, root: string) {
  const description = JSON.parse(readFileSync(join(kit, 'kit.json'), 'utf8'));
  requireFact(description.competition === competition, 'The kit belongs to a different competition');
  requireFact(Array.isArray(description.files), 'Missing official kit manifest');
  const verified = new Set<string>();
  for (const file of description.files) {
    requireFact(typeof file?.path === 'string' && /^[a-z0-9_.\/-]+$/i.test(file.path),
      'Unexpected path in kit manifest');
    const parts = file.path.split('/');
    requireFact(parts.every((part: string) => part && part !== '.' && part !== '..'), 'Unsafe kit path');
    const filename = join(kit, ...parts);
    const onDisk = lstatSync(filename);
    requireFact(onDisk.isFile() && onDisk.size === file.size && digest(readFileSync(filename)) === file.sha256,
      'Kit integrity mismatch in ' + file.path);
    verified.add(file.path);
  }
  for (const name of ['cli/makefun.mjs', 'cli/site.json', 'starter/vendor/makefun-game.ts', 'starter/LICENSE']) {
    requireFact(verified.has(name), 'Missing kit record for ' + name);
  }
  for (const local of ['vendor/makefun-game.ts', 'LICENSE']) {
    const expected = readFileSync(join(kit, 'starter', local));
    requireFact(expected.equals(readFileSync(join(root, local))), 'Different from the starter: ' + local);
  }
  const endpoint = JSON.parse(readFileSync(join(kit, 'cli', 'site.json'), 'utf8'));
  requireFact(endpoint.origin === 'https://make.fun', 'Check the kit origin before running its CLI');
  return { competition, files: verified.size, libraryMatches: true, licenseMatches: true };
}
