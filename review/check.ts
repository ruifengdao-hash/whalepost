import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { requireFact, ReviewFailure } from './source.ts';

const statuses = ['pass', 'fail', 'skip', 'submission'] as const;
type Verdict = typeof statuses[number];

interface CheckRow {
  check: string;
  status: Verdict;
}

interface Report {
  ok: boolean;
  checks: CheckRow[];
  failed: string[];
}

// Keep the official status codes, including skipped and site-only checks.
// Detailed diagnostics can contain local paths or pieces of a session.
export function summarizeCheck(text: string, exitCode: number | null) {
  let report: Report;
  try {
    report = JSON.parse(text);
  } catch {
    throw new ReviewFailure('No JSON status from the official check. Inspect the CLI locally.');
  }
  requireFact(Array.isArray(report?.checks) && report.checks.length, 'Missing official check rows');
  const unique = new Set<string>();
  const groups: Record<Verdict, string[]> = { pass: [], fail: [], skip: [], submission: [] };
  for (const row of report.checks) {
    requireFact(typeof row.check === 'string' && /^[a-z][a-z_0-9]+$/.test(row.check), 'Unknown check code');
    requireFact(statuses.includes(row.status) && !unique.has(row.check), 'Unexpected or repeated result');
    unique.add(row.check);
    groups[row.status].push(row.check);
  }
  const failed = groups.fail;
  requireFact(report.ok === (failed.length === 0), 'Official overall status differs from its rows');
  requireFact(Array.isArray(report.failed) && report.failed.length === failed.length &&
    failed.every(code => report.failed.includes(code)), 'The list of failures is inconsistent');
  requireFact(exitCode === (report.ok ? 0 : 1), 'Official exit status and JSON disagree');
  const required = [
    'competition_open', 'snapshot', 'entrypoint', 'license_osi', 'repo_readme',
    'entry_vendor', 'screenshot_caps', 'dossier_size', 'transcripts_present',
    'transcripts_recorded', 'transcripts_run_record', 'thinking_reproduces', 'thinking_revised'
  ];
  const missing = required.filter(name => !groups.pass.includes(name));
  return { officialOk: report.ok, exitCode, groups, missing, ready: report.ok && !missing.length };
}

export function runCheck(root: string, kit: string, revision: string, archive: string) {
  const cli = join(kit, 'cli', 'makefun.mjs');
  const args = [
    cli, 'check', '--kit', kit, '--repo', root, '--commit', revision,
    '--transcripts', archive, '--json', '--codes-only'
  ];
  // No dotenv, key, wallet, login or submission operation is needed for
  // reproducing this GitHub entry's check against an already downloaded kit.
  const result = spawnSync(process.execPath, args, {
    cwd: root,
    env: { ...process.env, MAKEFUN_OFFLINE: '1' },
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    timeout: 15 * 60 * 1000,
    maxBuffer: 8 * 1024 * 1024,
    windowsHide: true
  });
  requireFact(!result.error && !result.signal, 'The check did not complete');
  return summarizeCheck(result.stdout, result.status);
}
