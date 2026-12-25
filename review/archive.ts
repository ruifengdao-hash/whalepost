import { execFileSync, spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createReadStream, lstatSync, realpathSync } from 'node:fs';
import { isAbsolute, relative, resolve, sep } from 'node:path';
import { publicRepository, requireFact, ReviewFailure } from './source.ts';

interface Member {
  path: string;
  sha256: string;
  bytes: number;
}

interface BundleIdentity {
  revision: string;
  slug: string;
}

// The inspection never writes a new transcript and never extracts files
// to disk. Only digests, counts and the kit version leave this module.
function tarText(archive: string, member?: string) {
  const args = member ? ['-xOzf', archive, member] : ['-tzf', archive];
  try {
    return execFileSync('tar', args, {
      windowsHide: true,
      encoding: 'utf8',
      timeout: 120000,
      maxBuffer: 4 * 1024 * 1024,
      stdio: ['ignore', 'pipe', 'pipe']
    });
  } catch {
    throw new ReviewFailure('Cannot read the local archive. Check tar and the kit bundle output.');
  }
}

export function archiveMembers(list: string) {
  const files = new Set<string>();
  for (const name of list.split(/\r?\n/)) {
    if (!name) continue;
    requireFact(!name.includes('\\') && !name.startsWith('-') && !/[?*\[\]]/.test(name),
      'Ambiguous archive member name');
    const components = name.split('/');
    requireFact(components.every(part => part && part !== '..' && part !== '.'), 'Unexpected archive path');
    requireFact(!files.has(name), 'Duplicate archive member');
    files.add(name);
  }
  requireFact(files.delete('manifest.json'), 'Missing transcript manifest');
  return files;
}

function fileRecord(item: unknown, category: string): Member {
  requireFact(typeof item === 'object' && item !== null, 'Invalid file record');
  const { path, bytes, sha256 } = item as Member;
  requireFact(typeof path === 'string' && path.startsWith(category + '/'), 'Incorrect record category');
  requireFact(Number.isSafeInteger(bytes) && bytes > 0, 'Invalid size in the archive manifest');
  requireFact(typeof sha256 === 'string' && /^[0-9a-f]{64}$/.test(sha256), 'Invalid member digest');
  return { path, bytes, sha256 };
}

export function checkManifest(
  raw: string, listed: Set<string>, identity: BundleIdentity
) {
  let data;
  try {
    data = JSON.parse(raw);
  } catch {
    throw new ReviewFailure('The kit manifest is unreadable');
  }
  requireFact(data?.format === 'agent-fun/transcript-bundle/v1', 'Expected a make.fun transcript bundle');
  requireFact(data.tool?.name === 'makefun-cli', 'Verify which CLI produced the archive');
  requireFact(typeof data.tool.version === 'string' && /^[0-9a-z.+-]+$/i.test(data.tool.version),
    'Unrecognized kit version');
  requireFact(data.repo?.commit === identity.revision, 'The transcript belongs to a different commit');
  requireFact(data.repo.dirty === false, 'The bundle was made with uncommitted changes');
  requireFact(typeof data.repo.remote_url === 'string', 'The manifest does not name the remote repository');
  const origin = publicRepository(data.repo.remote_url);
  requireFact(origin.slug.toLowerCase() === identity.slug.toLowerCase(), 'The bundle names another project');
  requireFact(Array.isArray(data.sessions) && data.sessions.length, 'No development session in the bundle');
  requireFact(Array.isArray(data.context), 'Missing context inventory');
  requireFact(Array.isArray(data.excluded_turns) && data.excluded_turns.length === 0,
    'Review exclusions before sharing this development record');
  requireFact(data.run?.prompt && data.run.system_prompt && data.run.instructions, 'Incomplete run metadata');
  const records: Member[] = [];
  const rest = new Set(listed);
  for (const [category, items] of [['sessions', data.sessions], ['context', data.context]] as const) {
    for (const item of items) {
      const member = fileRecord(item, category);
      requireFact(rest.delete(member.path), 'Missing or repeated file in the bundle manifest');
      records.push(member);
    }
  }
  requireFact(rest.size === 0, 'The bundle has unlisted content');
  return {
    records,
    sessionCount: Number(data.sessions.length),
    contextCount: Number(data.context.length),
    version: String(data.tool.version)
  };
}

async function verifyMember(archive: string, member: Member) {
  const reader = spawn('tar', ['-xOzf', archive, member.path], {
    stdio: ['ignore', 'pipe', 'ignore'],
    windowsHide: true,
    timeout: 120000
  });
  const finished = new Promise<boolean>(done => {
    reader.once('error', () => done(false));
    reader.once('close', code => done(code === 0));
  });
  const hash = createHash('sha256');
  let total = 0;
  for await (const chunk of reader.stdout) {
    total += chunk.length;
    if (total > member.bytes) {
      reader.kill();
      throw new ReviewFailure('Archive member exceeds its declared size');
    }
    hash.update(chunk);
  }
  requireFact(await finished, 'Unable to stream a member from the archive');
  requireFact(total === member.bytes, 'Truncated session or context file');
  requireFact(hash.digest('hex') === member.sha256, 'A session or context checksum does not match');
}

export async function fileDigest(filename: string) {
  const hash = createHash('sha256');
  for await (const part of createReadStream(filename)) hash.update(part);
  return hash.digest('hex');
}

export async function verifyArchive(root: string, filename: string, identity: BundleIdentity) {
  const archive = resolve(filename);
  const stat = lstatSync(archive);
  requireFact(stat.isFile() && stat.size > 0, 'Select a regular transcript archive');
  const localPath = relative(realpathSync(root), realpathSync(archive));
  requireFact(isAbsolute(localPath) || localPath.startsWith('..' + sep), 'Keep private transcripts outside the repository');
  const paths = archiveMembers(tarText(archive));
  const manifest = checkManifest(tarText(archive, 'manifest.json'), paths, identity);
  for (const member of manifest.records) await verifyMember(archive, member);
  const sha256 = await fileDigest(archive);
  const end = lstatSync(archive);
  requireFact(stat.size === end.size && stat.mtimeMs === end.mtimeMs, 'Bundle changed during verification');
  return {
    sha256,
    bytes: stat.size,
    version: manifest.version,
    sessions: manifest.sessionCount,
    context: manifest.contextCount,
    verifiedMembers: manifest.records.length
  };
}
