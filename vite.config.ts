import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import { version } from './package.json';
import { parseChangelog } from './scripts/changelog.mjs';

const changelog = readFileSync(new URL('./CHANGELOG.md', import.meta.url), 'utf8');

export default defineConfig({
  plugins: [{
    name: 'forma-offline',
    apply: 'build',
    enforce: 'post',
    generateBundle(_, bundle) {
      // The service worker does not control requests made during the first page load.
      const assets = Object.keys(bundle).filter(file => /\.(js|css)$/.test(file));
      const worker = readFileSync(new URL('./public/sw.js', import.meta.url), 'utf8');
      this.emitFile({
        type: 'asset',
        fileName: 'sw.js',
        source: worker.replace('[/* Vite assets */]', JSON.stringify(assets)),
      });
    },
  }],
  base: '/Traningsapp/',
  define: {
    __APP_VERSION__: JSON.stringify(version),
    __RELEASES__: JSON.stringify(parseChangelog(changelog, version)),
  },
});
