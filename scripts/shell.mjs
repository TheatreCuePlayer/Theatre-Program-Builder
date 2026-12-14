// Run from the site root after changing static assets. No build step for visitors.
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';

const assets = ['index.html'];
for (const [dir, pattern] of [
  ['css', /\.css$/], ['js', /\.js$/], ['vendor', /\.js$/], ['fonts', /\.woff2$/],
]) {
  for (const name of readdirSync(dir).sort()) {
    if (pattern.test(name)) assets.push(dir + '/' + name);
  }
}
const worker = readFileSync('sw.js', 'utf8');
const body = worker.slice(worker.indexOf('// End of generated section.'));
const digest = createHash('sha256').update(body);
for (const path of assets) digest.update(path).update('\0').update(readFileSync(path));
const revision = digest.digest('hex').slice(0, 16);
const output = worker.split('\n')[0] + "\nconst REVISION = '" + revision +
  "';\nconst SHELL = " + JSON.stringify(assets, null, 2) + ';\n' + body;
if (process.argv.includes('--check')) {
  if (output !== worker) throw new Error('Stale shell. Run node scripts/shell.mjs');
} else {
  writeFileSync('sw.js', output);
}
