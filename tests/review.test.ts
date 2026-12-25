import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { surveyCaptures } from '../entry/captures.ts';
import { islandCaps } from '../entry/build-output.ts';
import { archiveMembers, checkManifest, fileDigest } from '../review/archive.ts';
import { summarizeCheck } from '../review/check.ts';
import { readDossier, reviewOutput } from '../review/output.ts';
import { confirmPublic } from '../review/public.ts';
import {
  digest, homepage, publicRepository, verifyOwner, verifyReadme
} from '../review/source.ts';
import { buildDossier } from '../vendor/makefun-game.ts';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = (name: string) => readFileSync(join(root, name), 'utf8');
const slug = 'ruifengdao-hash/whalepost';

test('a remote is normalized to a public URL without echoing authentication data', () => {
  const expected = { slug, link: 'https://github.com/' + slug };
  for (const prefix of ['https://github.com/', 'git@github.com:', 'ssh://git@github.com/']) {
    assert.deepEqual(publicRepository(prefix + slug + '.git\n'), expected);
    assert.deepEqual(publicRepository(prefix + slug + '/'), expected);
  }
  for (const invalid of [
    'file:///work/tree', 'https://github.com.invalid/' + slug,
    'https://example@github.com/' + slug, expected.link + '?local', expected.link + '/issues'
  ]) {
    assert.throws(() => publicRepository(invalid), /GitHub origin/);
  }
});

test('README badges must be live and belong to this specific project', () => {
  const original = read('README.md');
  assert.equal(verifyReadme(original, slug), 3);
  assert.throws(() => verifyReadme(original, slug + '-fork'), /rank\.svg/);
  assert.throws(() => verifyReadme(original.replace('rank.svg', 'fixed.png'), slug), /rank\.svg/);
  assert.throws(() => verifyReadme('<!-- ' + original + ' -->', slug), /README badge/);
  const code = ['```md', original.split('背着')[0], '```'].join('\n');
  assert.throws(() => verifyReadme(code, slug), /README badge/);
});

test('the owner check does not print the owner address or allow additional fields', () => {
  const proof = read('.makefun/owner.json');
  assert.equal(verifyOwner(proof), true);
  assert.throws(() => verifyOwner('null'), /owner proof/);
  assert.throws(() => verifyOwner('{'), /must be JSON/);
  const extra = JSON.stringify({ ...JSON.parse(proof), unused: 0 });
  assert.throws(() => verifyOwner(extra), /only the wallet/);
  assert.throws(() => verifyOwner(JSON.stringify({ wallet: '0'.repeat(40) })), /base58/);
  assert.throws(() => verifyOwner(JSON.stringify({ wallet: 'z'.repeat(44) })), /32-byte/);
});

test('the transcript inventory cannot contain a second manifest, escaped names or patterns', () => {
  const files = archiveMembers('manifest.json\r\ncontext/rules.md\r\n');
  assert.deepEqual([...files], ['context/rules.md']);
  const header = 'manifest.json\n';
  for (const name of ['manifest.json', '../item', '/root', '-f', 'a//x', '*.jsonl', 'a\\b', 'items/./entry']) {
    assert.throws(() => archiveMembers(header + name), /Ambiguous|Duplicate|Unexpected/);
  }
  assert.throws(() => archiveMembers('context/note\n'), /Missing transcript manifest/);
});

test('a misplaced project file must not be mistaken for a session manifest', () => {
  const candidate = read('shots.json');
  const inventory = new Set<string>();
  const identity = { slug, revision: 'absent' };
  assert.throws(() => checkManifest(candidate, inventory, identity), /transcript bundle/);
  assert.throws(() => checkManifest('truncated', inventory, identity), /unreadable/);
});

test('streaming large-file verification agrees with hashing all bytes at once', async () => {
  for (const name of ['game/audio/updraft.mp3', 'game/art/trees.js', 'screenshots/3-map.jpg']) {
    const file = join(root, name);
    const streamed = await fileDigest(file);
    assert.equal(streamed, digest(readFileSync(file)));
  }
});

test('a partial CLI response cannot be mistaken for a complete preflight', () => {
  assert.throws(() => summarizeCheck('offline', 1), /JSON status/);
  assert.throws(() => summarizeCheck('{"checks":[]}', 0), /Missing official/);
  const row = { check: 'entrypoint', status: 'skip' };
  const partial = { ok: true, checks: [row], failed: [] };
  const incomplete = summarizeCheck(JSON.stringify(partial), 0);
  assert.equal(incomplete.ready, false);
  assert.ok(incomplete.missing.includes('thinking_reproduces'));
  assert.ok(incomplete.missing.includes('thinking_revised'));
  assert.throws(() => summarizeCheck(JSON.stringify(partial), 1), /exit status/);
  assert.throws(() => summarizeCheck(JSON.stringify({ ...partial, checks: [row, row] }), 0), /repeated/);
});

test('a failure in the official rows stays a failure even with inconsistent summary fields', () => {
  const checks = [{ check: 'snapshot', status: 'fail' }];
  const badSummary = { ok: true, failed: [], checks };
  assert.throws(() => summarizeCheck(JSON.stringify(badSummary), 0), /overall status/);
  const missingCode = { ok: false, failed: [], checks };
  assert.throws(() => summarizeCheck(JSON.stringify(missingCode), 1), /list of failures/);
  const consistent = { ...missingCode, failed: ['snapshot'] };
  const verdict = summarizeCheck(JSON.stringify(consistent), 1);
  assert.equal(verdict.ready, false);
  assert.deepEqual(verdict.groups.fail, ['snapshot']);
});

test('the public branch has to be the same tree and commit as the local checkout', () => {
  const identity = { slug, tree: 'local-tree', revision: 'local-revision' };
  const stale = { sha: 'old-revision', commit: { tree: { sha: 'old-tree' } } };
  const about = {
    full_name: slug, visibility: 'public', private: false, homepage, topics: ['makefun'],
    created_at: '2026-12-25T00:00:00Z', description: 'Whalepost', default_branch: 'main'
  };
  assert.throws(() => confirmPublic(identity, about, stale), /different revision/);
  assert.throws(() => confirmPublic(identity, about, { ...stale, sha: identity.revision }), /tree differs/);
  assert.throws(() => confirmPublic(identity, { ...about, topics: [] }, stale), /topic/);
  assert.throws(() => confirmPublic(identity, { ...about, private: true }, stale), /visibility/);
  assert.throws(() => confirmPublic(identity, { ...about, homepage: null }, stale), /website/);
});

test('the real dossier decodes to the project captures in order', () => {
  const reference = surveyCaptures(root);
  const data = Buffer.from(buildDossier(root, islandCaps));
  const decoded = readDossier(data, reference);
  assert.equal(decoded.sha256, digest(data));
  assert.equal(decoded.pictures.length, reference.length);
  const changed = reference.map(shot => ({ ...shot }));
  changed[2].sha256 = changed[1].sha256;
  assert.throws(() => readDossier(data, changed), /Embedded frame/);
  assert.throws(() => readDossier(data, reference.slice(1)), /cover/);
  const stale = JSON.parse(data.toString('utf8'));
  stale.images.pop();
  assert.throws(() => readDossier(Buffer.from(JSON.stringify(stale)), reference), /Missing dossier frames/);
});

test('a built directory cannot silently add an untracked file to a snapshot', {
  skip: !existsSync(join(root, 'out/dossier.json')) && 'Build out/ to check output inventory'
}, () => {
  const empty = new Map<string, string>();
  assert.throws(() => reviewOutput(root, { objects: empty }), /different asset counts/);
});
