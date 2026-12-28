// Moves a tested branch to main and pushes it. Stops at the first thing that is not in order.
//   node tools/publish.mjs             check only
//   node tools/publish.mjs --push      check, then fast-forward main and push. A new number from tools/version.mjs also gets its tag
import { execFileSync } from 'node:child_process';
import { homedir, userInfo } from 'node:os';
import { readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { ROOT } from './browser.mjs';

const OWNER = 'GoTo225',
  MAIL = '10572430+GoTo225@users.noreply.github.com',
  git = (...a) => execFileSync('git', a, { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, GH_HOST: 'github.com' } }).trim(), // another GitHub host may be signed in
  quiet = (...a) => {
    try {
      return git(...a);
    } catch {
      return '';
    }
  },
  bad = [];
git('fetch', '-q', 'origin');
const branch = git('branch', '--show-current'),
  range = 'origin/main..HEAD',
  commits = git('log', '--format=%h%x09%an%x09%ae%x09%cn%x09%ce', range).split('\n').filter(Boolean);
if (git('status', '--porcelain')) bad.push('there are changes that are not committed');
if (!commits.length) bad.push('nothing new compared with origin/main');
if (quiet('merge-base', 'origin/main', 'HEAD') !== git('rev-parse', 'origin/main')) bad.push('origin/main has commits that are missing here: merge it first and test again');
if (!git('remote', 'get-url', 'origin').includes(`github.com/${OWNER}/`)) bad.push('origin is not the repository of ' + OWNER);
// Commits of others keep their name, but only from a pull request approved on GitHub and with the anonymous address of GitHub
const approved = () => {
  try {
    const l = execFileSync('gh', ['pr', 'list', '-R', `${OWNER}/winkelhag`, '--json', 'reviewDecision,commits'], { encoding: 'utf8', env: { ...process.env, GH_HOST: 'github.com' } });
    return JSON.parse(l).filter((p) => p.reviewDecision === 'APPROVED').flatMap((p) => p.commits.map((c) => c.oid));
  } catch {
    return [];
  }
};
let guests;
for (const c of commits) {
  const [h, an, ae, cn, ce] = c.split('\t');
  if (an !== OWNER && [ae, ce].every((m) => m.endsWith('@users.noreply.github.com')) && (guests ??= approved()).some((o) => o.startsWith(h))) continue;
  if (an !== OWNER || cn !== OWNER || ae !== MAIL || ce !== MAIL) bad.push(`${h}: author or committer is not ${OWNER}`);
}
if (/co-authored-by|generated with|noreply@anthropic/i.test(git('log', '--format=%B', range))) bad.push('a commit message has an attribution line');
// Personal words come from this computer, so they are never written down in the repository
const words = [userInfo().username, basename(homedir()), ...['user.name', 'user.email'].flatMap((k) => quiet('config', '--global', k).split(/[@\s]/)), ...quiet('config', 'winkelhag.private').split(',')]
    .map((w) => w.trim())
    .filter((w) => w.length > 3 && !w.toLowerCase().includes(OWNER.toLowerCase()) && !/noreply|^github/i.test(w)),
  added = git('log', '-p', '--no-color', '--format=%B', range).split('\n').filter((l) => !l.startsWith('-')),
  esc = (w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
if (commits.length)
  for (const w of new Set(words)) {
    const n = added.filter((l) => new RegExp(`(?<![a-zäöüß])${esc(w)}(?![a-zäöüß])`, 'i').test(l)).length;
    if (n) bad.push(`a personal word (${w.slice(0, 2)}…) appears in ${n} added lines`);
  }
const mails = [...new Set(added.join('\n').match(/[\w.+-]+@[\w-]+(?:\.[\w-]+)*\.[a-z]{2,}/gi) || [])].filter((m) => m !== MAIL && !m.startsWith('git@'));
if (mails.length) bad.push('mail addresses in the changes: ' + mails.length);

// A version that has no tag yet is released with this push
const tag = 'v' + readFileSync(join(ROOT, 'src/version.js'), 'utf8').match(/VERSION = '([\d.]+)'/)[1],
  fresh = !git('ls-remote', '--tags', 'origin', 'refs/tags/' + tag);
if (fresh && !readFileSync(join(ROOT, 'CHANGELOG.md'), 'utf8').includes(`\n## ${tag.slice(1)} `)) bad.push(tag + ' has no part in CHANGELOG.md: use tools/version.mjs');

console.log(`${branch}: ${commits.length} new commits${fresh ? ', releases ' + tag : ', no new version'}`);
if (bad.length) {
  console.log('NOT READY\n- ' + bad.join('\n- '));
  process.exit(1);
}
if (!process.argv.includes('--push')) {
  console.log('Ready. Add --push to publish.');
  process.exit(0);
}
// main may be checked out in the folder the player starts the game from: move it there, so F5 shows the new version
const home = git('worktree', 'list', '--porcelain').split('\n\n').find((w) => /branch refs\/heads\/main$/m.test(w))?.match(/^worktree (.*)$/m)[1];
if (branch !== 'main') {
  if (home) execFileSync('git', ['merge', '--ff-only', '-q', git('rev-parse', 'HEAD')], { cwd: home, stdio: 'inherit' });
  else git('branch', '-f', 'main', 'HEAD');
}
git('push', '-q', 'origin', 'main');
git('fetch', '-q', 'origin');
if (git('rev-parse', 'main') !== git('rev-parse', 'origin/main')) throw new Error('push did not arrive');
console.log('Published', git('rev-parse', '--short', 'main'), home ? 'and updated ' + home : '');
if (fresh) {
  git('-c', 'user.name=' + OWNER, '-c', 'user.email=' + MAIL, 'tag', '-a', tag, '-m', 'Winkelhag ' + tag.slice(1), 'main');
  git('push', '-q', 'origin', tag);
  console.log(`Tagged ${tag}. GitHub now updates the site and writes the release: gh run watch`);
}
