// From the project root: node scripts/refresh-js.mjs (Node 20+ and npm).
// Only maintainers updating vendor/ need a build tool or network access.
// To upgrade, review the new source commit, license and generated diff,
// then update the source and bundle digests below.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

const packages = [
  {
    name: 'html-to-image',
    source: 'bubkoo/html-to-image/995728147e4459a58188af51b5fcc3f8a7010207',
    files: [
      'apply-style', 'clone-node', 'clone-pseudos', 'dataurl', 'embed-images',
      'embed-resources', 'embed-webfonts', 'index', 'mimes', 'types', 'util',
    ].map(file => 'src/' + file + '.ts'),
    notice: 'html-to-image v1.11.13 | Copyright (c) 2017-2025 W.Y. | MIT (LICENSE.html-to-image.txt)',
    args: ['src/index.ts', '--bundle', '--format=iife', '--global-name=htmlToImage'],
    inputs: '90ba568b1a51670d884146679c615633da7fc351071d0595206e735e4dc942cc',
    output: '71b2ea94a47950374eae832c24ef0e851cd2803b6cee60e863eaa75c8e70367f',
  },
  {
    name: 'qrcode',
    source: 'kazuhikoarase/qrcode-generator/5dbec88f2fb70a14282c9c3643524aa71478f4d0',
    files: ['js/qrcode.js'],
    notice: 'qrcode-generator v1.4.4 | Copyright (c) 2009 Kazuhiko Arase | MIT (LICENSE.qrcode.txt) | QR Code is a registered trademark of DENSO WAVE INCORPORATED.',
    args: ['js/qrcode.js'],
    inputs: '5705330dc27f2794f958b44e4d4fb7918a982f186323e8b6b205768d187d0843',
    output: '33a060a1ffb64e6466f42efe8d4f8e69014608f3c8385341b5930599947b30cc',
  },
];

async function build(pkg, cwd) {
  const paths = [...pkg.files, 'LICENSE'];
  const files = await Promise.all(paths.map(async file => {
    const response = await fetch('https://raw.githubusercontent.com/' + pkg.source + '/' + file);
    if (!response.ok) throw new Error(response.status + ' fetching ' + response.url);
    return Buffer.from(await response.arrayBuffer());
  }));
  const hash = createHash('sha256');
  for (const file of files) hash.update(file).update('\0');
  const digest = hash.digest('hex');
  if (digest !== pkg.inputs) throw new Error(pkg.name + ' unexpected source SHA256 ' + digest);
  await Promise.all(pkg.files.map(async (path, index) => {
    const dest = join(cwd, path);
    await mkdir(dirname(dest), { recursive: true });
    await writeFile(dest, files[index]);
  }));
  const bundle = execFileSync('npx', [
    '--yes', 'esbuild@0.27.3', ...pkg.args, '--target=es2018', '--minify',
    '--legal-comments=none', '--banner:js=/*! ' + pkg.notice + ' */',
  ], { cwd });
  const built = createHash('sha256').update(bundle).digest('hex');
  if (built !== pkg.output) throw new Error(pkg.name + ' unexpected bundle SHA256 ' + built);
  return [[pkg.name + '.js', bundle], ['LICENSE.' + pkg.name + '.txt', files.at(-1)]];
}

const cwd = await mkdtemp(join(tmpdir(), 'program-vendor-'));
try {
  const results = [];
  for (const pkg of packages) results.push(...await build(pkg, cwd));
  await mkdir('vendor', { recursive: true });
  for (const [file, bytes] of results) await writeFile(join('vendor', file), bytes);
} finally {
  await rm(cwd, { recursive: true, force: true });
}
