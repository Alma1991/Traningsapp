import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseChangelog } from '../scripts/changelog.mjs';

test('paket, låsfil, README och appens senaste versionsanteckning stämmer överens', () => {
 const {version} = JSON.parse(readFileSync('package.json', 'utf8'));
 const lock = JSON.parse(readFileSync('package-lock.json', 'utf8'));
 const releases = parseChangelog(readFileSync('CHANGELOG.md', 'utf8'), version);
 assert.equal(lock.version, version);
 assert.equal(lock.packages[''].version, version);
 assert.equal(readFileSync('README.md', 'utf8').split(/\r?\n/)[0], '# FORMA v' + version);
 assert.equal(releases[0].version, version);
 assert.deepEqual(releases.slice(-3).map(r => r.version), ['0.2.1', '0.2.0', '0.1.0']);
});

test('versionshistoriken bevarar svensk text, punktlistor och numerisk ordning', () => {
 const notes = [
  '# FORMA', '', '## v0.2.10 – Större text', '- Tydligare övningar.', '- Även offline.',
  '', '## v0.2.9 – Träning', '- Pågående pass.',
 ].join('\r\n');
 assert.deepEqual(parseChangelog(notes, '0.2.10'), [
  {version:'0.2.10', title:'Större text', changes:['Tydligare övningar.', 'Även offline.']},
  {version:'0.2.9', title:'Träning', changes:['Pågående pass.']},
 ]);
});

test('byggets kontroll avvisar saknade, felordnade, dubbla och ofullständiga versioner', () => {
 const release = '## v0.2.1 – Träning\n- En ändring.\n';
 assert.throws(() => parseChangelog('', '0.2.1'), /package.json/);
 assert.throws(() => parseChangelog(release, '0.2.2'), /package.json/);
 assert.throws(() => parseChangelog(release + release, '0.2.1'), /unika versioner/);
 assert.throws(() => parseChangelog(release + '## v0.3.0 – Nyare\n- Nytt.', '0.2.1'), /senaste först/);
 assert.throws(() => parseChangelog(release + '## v0.2.0 – Tom', '0.2.1'), /minst en ändring/);
 assert.throws(() => parseChangelog(release + 'Saknar punkt.', '0.2.1'), /Ogiltig rad/);
});
