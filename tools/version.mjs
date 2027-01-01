// Gives the next version its number: src/version.js, the heading in CHANGELOG.md, one commit.
// tools/publish.mjs --push then sets the tag, and GitHub turns the tag into a release and the public site.
//   node tools/version.mjs patch | minor | major
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from './browser.mjs';

const steps = ['major', 'minor', 'patch'],
  step = steps.indexOf(process.argv[2]),
  git = (...a) => execFileSync('git', a, { cwd: ROOT, encoding: 'utf8' }).trim(),
  stop = (why) => {
    console.log(why);
    process.exit(1);
  };
if (step < 0) stop('Usage: node tools/version.mjs ' + steps.join(' | '));
if (git('status', '--porcelain')) stop('There are changes that are not committed.');
const file = join(ROOT, 'src/version.js'),
  log = join(ROOT, 'CHANGELOG.md'),
  code = readFileSync(file, 'utf8'),
  text = readFileSync(log, 'utf8'),
  now = code.match(/VERSION = '(\d+)\.(\d+)\.(\d+)'/).slice(1).map(Number),
  next = now.map((n, i) => (i < step ? n : i === step ? n + 1 : 0)).join('.'),
  news = text.match(/^## Unreleased\r?\n([\s\S]*?)(?=^## |(?![\s\S]))/m);
if (!news?.[1].trim()) stop('Nothing under "## Unreleased" in CHANGELOG.md. Write there what is new for the player.');
// What players can try out is told inside the game as well: src/neues.js
const tell = join(ROOT, 'src/neues.js'),
  told = readFileSync(tell, 'utf8');
if (step < 2 && !told.includes("v: 'neu',")) stop("Nothing new for the players in src/neues.js. Add an entry with v: 'neu' at the top, in German, and its English text in src/en.js.");
writeFileSync(tell, told.replace("v: 'neu',", `v: '${next}',`));
const d = new Date(),
  day = [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
writeFileSync(file, code.replace(now.join('.'), next));
writeFileSync(log, text.replace(/^## Unreleased.*$/m, `## Unreleased\n\n## ${next} (${day})`));
git('add', 'src/version.js', 'src/neues.js', 'CHANGELOG.md');
git('-c', 'user.name=GoTo225', '-c', 'user.email=10572430+GoTo225@users.noreply.github.com', 'commit', '-q', '-m', 'Version ' + next);
console.log(`${now.join('.')} -> ${next}. Now: node tools/publish.mjs --push`);
