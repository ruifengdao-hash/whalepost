import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { fileDigest, verifyArchive } from './archive.ts';
import { runCheck } from './check.ts';
import { reviewOutput } from './output.ts';
import { reviewPublic } from './public.ts';
import { requireFact, ReviewFailure, verifyKit, reviewSnapshot } from './source.ts';

const usage = [
  'node review/verify.ts --kit <unpacked directory> --bundle <transcripts.tar.gz> [--github] [--json]',
  'Run main.ts with MAKEFUN_OUTPUT_DIR=out first. Use a clean, committed checkout.',
  'By default this only reads local files and runs the official offline check.',
  '--github also confirms the public repository and tree by anonymous GET requests.',
  '--json emits a short report that excludes credentials, local paths and session text.',
  'Exit 0 means checked. Exit 1 means the entry is not ready. Exit 2 means a verification error.'
].join('\n');

const root = fileURLToPath(new URL('../', import.meta.url));

async function review() {
  const { values } = parseArgs({
    strict: true,
    allowPositionals: false,
    options: {
      kit: { type: 'string' },
      bundle: { type: 'string' },
      github: { type: 'boolean' },
      json: { type: 'boolean' },
      help: { type: 'boolean', short: 'h' }
    }
  });
  if (values.help) {
    console.log(usage);
    return;
  }
  requireFact(values.kit && values.bundle, usage);
  const directory = resolve(values.kit);
  const archive = resolve(values.bundle);
  const kit = verifyKit(directory, root);
  const snapshot = reviewSnapshot(root);
  const output = reviewOutput(root, snapshot);
  const bundle = await verifyArchive(root, archive, snapshot);
  const result = runCheck(root, directory, snapshot.revision, archive);
  const github = values.github ? await reviewPublic(snapshot) : null;

  // Recheck after the child process exits so a commit, rebuild, or bundle
  // replacement during a long check cannot leave a stale approval.
  const final = reviewSnapshot(root);
  requireFact(final.revision === snapshot.revision && final.slug === snapshot.slug, 'Checkout changed during review');
  const current = reviewOutput(root, final);
  requireFact(current.dossier.sha256 === output.dossier.sha256, 'Dossier changed during review');
  requireFact(await fileDigest(archive) === bundle.sha256, 'The archive changed during review');
  const summary = {
    repository: snapshot.link,
    commit: snapshot.revision,
    tree: snapshot.tree,
    files: snapshot.files,
    badges: snapshot.badges,
    ownerFileValid: snapshot.proof,
    kit, output, bundle, github, result
  };
  if (values.json) {
    console.log(JSON.stringify(summary, null, 2));
  } else {
    console.log(snapshot.link + '/commit/' + snapshot.revision);
    console.log('Repository files', snapshot.files, '· README badges', snapshot.badges);
    console.log('Game files reached', output.referenced + '/' + output.totalGameFiles);
    console.log('Dossier SHA-256', output.dossier.sha256);
    console.log('Bundle SHA-256', bundle.sha256);
    console.log('Sessions', bundle.sessions, '· Context files', bundle.context, '· CLI', bundle.version);
    console.log('Public GitHub read-back', github ? 'verified' : 'not requested');
    for (const [name, items] of Object.entries(result.groups)) {
      console.log(name.toUpperCase(), items.length, items.join(' '));
    }
    if (result.missing.length) console.log('Missing required passes', result.missing.join(' '));
    console.log(result.ready ? 'Local checks passed. No submission sent.' : 'Hold this release for review.');
  }
  process.exitCode = result.ready ? 0 : 1;
}

review().catch(error => {
  const message = error instanceof ReviewFailure ? error.message : 'Review interrupted. Check arguments, build and file access.';
  console.error(message);
  process.exitCode = 2;
});
