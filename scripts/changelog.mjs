// Läs bara versionsrubriker och punktlistor. Appen visar texten utan HTML.
export function parseChangelog(markdown, appVersion) {
 const releases = [];
 for (const line of markdown.split(/\r?\n/).map(line => line.trim())) {
  if (!line || line.startsWith('# ')) continue;
  const heading = /^## v(\d+\.\d+\.\d+) – (.+)$/.exec(line);
  const previous = releases.at(-1);
  if (heading) {
   const [, version, title] = heading;
   if (previous && previous.version.localeCompare(version, 'sv', {numeric: true}) <= 0) {
    throw new Error('CHANGELOG.md ska ha unika versioner med den senaste först.');
   }
   releases.push({version, title, changes: []});
  } else if (previous && line.startsWith('- ')) {
   previous.changes.push(line.slice(2));
  } else {
   throw new Error(`Ogiltig rad i CHANGELOG.md: ${line}`);
  }
 }
 if (releases[0]?.version !== appVersion) {
  throw new Error(`Första versionen i CHANGELOG.md ska vara v${appVersion} enligt package.json.`);
 }
 if (releases.some(release => !release.changes.length)) {
  throw new Error('Varje version i CHANGELOG.md behöver minst en ändring.');
 }
 return releases;
}
