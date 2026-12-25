import { homepage, requireFact, ReviewFailure, type Snapshot } from './source.ts';

type PublicInfo = {
  full_name: string;
  visibility: string;
  private: boolean;
  homepage: string | null;
  topics: string[];
  created_at: string;
  default_branch: string;
  description: string | null;
};

type BranchTip = {
  sha: string;
  commit: { tree: { sha: string } };
};

// Two unauthenticated GETs. Neither the session filename nor any local
// environment, credential, game byte or report is sent to GitHub.
async function fromGitHub<T>(slug: string, suffix = ''): Promise<T> {
  const address = 'https://api.github.com/repos/' + slug + suffix;
  const reply = await fetch(address, {
    headers: {
      Accept: 'application/vnd.github+json',
      'User-Agent': 'Whalepost-Local-Review'
    },
    redirect: 'error',
    credentials: 'omit',
    signal: AbortSignal.timeout(20000)
  });
  if (reply.status === 404) throw new ReviewFailure('The repository or branch is not publicly visible');
  if (reply.status === 403 || reply.status === 429) {
    throw new ReviewFailure('GitHub declined the public lookup. Check again after its rate limit resets.');
  }
  requireFact(reply.ok, 'Public repository lookup failed with HTTP ' + reply.status);
  return await reply.json() as T;
}

type PublicIdentity = Pick<Snapshot, 'slug' | 'tree' | 'revision'>;

export function confirmPublic(identity: PublicIdentity, info: PublicInfo, tip: BranchTip) {
  requireFact(info.full_name.toLowerCase() === identity.slug.toLowerCase(), 'Unexpected repository owner or name');
  requireFact(info.visibility === 'public' && info.private === false, 'GitHub visibility is not public');
  requireFact(info.homepage === homepage, 'Set the competition URL as the repository website');
  requireFact(info.topics.includes('makefun'), 'Add the required makefun topic');
  requireFact(!/(?:\bUSDC\b|\$\s*\d|奖金)/iu.test(info.description ?? ''),
    'The project introduction still includes an award amount');
  requireFact(Date.parse(info.created_at) >= Date.parse('2026-12-24T00:00:00Z'),
    'The public repository predates this competition');
  requireFact(tip.sha === identity.revision, 'The published default branch points at a different revision');
  requireFact(tip.commit.tree.sha === identity.tree, 'The public tree differs from the local tree');
  return {
    visibility: info.visibility,
    revision: tip.sha,
    tree: tip.commit.tree.sha,
    website: info.homepage,
    makefun: true
  };
}

export async function reviewPublic(identity: PublicIdentity) {
  const info = await fromGitHub<PublicInfo>(identity.slug);
  const reference = '/commits/' + encodeURIComponent(info.default_branch);
  const tip = await fromGitHub<BranchTip>(identity.slug, reference);
  return confirmPublic(identity, info, tip);
}
