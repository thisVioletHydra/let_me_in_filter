import type { Plugin } from 'vite';

import { writeSearchPages } from './search-pages.ts';
import { craftRulePublication } from '#features/crafting/craft-rule-audit.ts';
import { craftContracts, familyAudit } from '#features/crafting/sim/index.ts';

import currencyCoverage from '#features/crafting/data/currency-coverage.json' with { type: 'json' };
import deprecatedMechanics from '#shared/data/deprecated-mechanics.json' with { type: 'json' };
import deprecatedSchema from '#shared/data/deprecated-mechanics.schema.json' with { type: 'json' };
import childProcess from 'node:child_process';
import fsPromises from 'node:fs/promises';
import path from 'node:path';
import util from 'node:util';

const commitId = 'virtual:studio-commit';
const resolvedCommitId = `\0${commitId}`;
const execFile = util.promisify(childProcess.execFile);
const datesId = 'virtual:studio-data-dates';
const resolvedDatesId = `\0${datesId}`;
// Two modules run at start-up and need a few fields of the half-megabyte unique snapshot, not all of it.
const startupUniques = {
  'chance-preset': { id: '\0virtual:chance-prices', fields: ['name', 'base', 'price'] },
  'unique-chips': { id: '\0virtual:unique-chips', fields: ['name', 'base', 'icon'] },
};
// Price history the site never shows.
const unusedFields = new Set(['samples', 'change']);
// Data without its own date field. «Метрики» shows the day the file last changed instead.
const undated = {
  kulemak: 'src/features/rings/data/kulemak.json',
  affinities: 'src/features/rings/data/affinity-offers.json',
  jewels: 'src/features/jewels/data/jewel-guide.ts',
};

export function studioBuild(): Plugin {
  let root = '';
  const documents = {
    'craft-rule-audit.json': () => JSON.stringify(craftRulePublication(), null, 2),
    'currency-coverage.json': () => JSON.stringify(currencyCoverage, null, 2),
    'craft-families.json': () => JSON.stringify(familyAudit, null, 2),
    'craft-contracts.json': () => JSON.stringify({
      schemaVersion: 1,
      patch: deprecatedMechanics.currentPatch,
      statusMeaning: {
        guarded: 'Shared executable eligibility; not a guarantee of exact outcome probabilities.',
        legacy: 'Existing simulation, not yet migrated to the shared eligibility contract.',
        reference: 'Reference only, no simulator action.',
      },
      contracts: craftContracts,
    }, null, 2),
    'deprecated-mechanics.json': () => JSON.stringify(deprecatedMechanics, null, 2),
    'deprecated-mechanics.schema.json': () => JSON.stringify(deprecatedSchema, null, 2),
    'llms.txt': () => '# Loot Studio · Path of Exile 2\n\n'
      + '> Current patch: ' + deprecatedMechanics.currentPatch + '. Check negative knowledge before recommending a build, craft, or farm guide.\n\n'
      + '- [Deprecated mechanics blocklist](deprecated-mechanics.json): blocked routes, fixed patch, current alternatives, official sources. Read first; popularity is not evidence a route still works.\n'
      + '- [Craft rule audit](craft-rule-audit.json): claims, confidence, current-patch evidence, corrections.\n'
      + '- [Craft currency coverage](currency-coverage.json): known missing and unsupported currency mechanics.\n'
      + '- [Executable craft contracts](craft-contracts.json): shared eligibility, effects, limits, evidence and coverage gaps. A guarded contract does not establish exact RNG odds.\n'
      + '- [Guaranteed modifier family audit](craft-families.json): exact currency/class/modifier IDs, all exclusive families, source hashes, and unverified effect rows. Evidence of families is not a guarantee of the recipe or its probabilities.\n',
  };

  async function lastCommit(): Promise<{ hash: string, date: string } | null> {
    try {
      const { stdout } = await execFile('git', ['log', '-1', '--format=%h %cI'], { cwd: root });
      const [hash = '', date = ''] = stdout.trim().split(' ');

      return { hash, date };
    } catch {
      return null;
    }
  }

  // Needs the full history: a shallow checkout would date every file by the last commit.
  async function dataDates(): Promise<Record<string, string>> {
    const entries = await Promise.all(Object.entries(undated).map(async ([key, file]) => {
      try {
        // A move to another folder is not an update, so renames are skipped.
        const { stdout } = await execFile('git', ['log', '-1', '--follow', '--diff-filter=AM', '--format=%cI', '--', file], { cwd: root });

        return [key, stdout.trim()] as const;
      } catch {
        return [key, ''] as const;
      }
    }));

    return Object.fromEntries(entries);
  }

  return {
    name: 'let-me-in-studio-build',
    // Sees the JSON text before Vite turns it into a module.
    enforce: 'pre',
    configResolved: (config) => {
      root = config.root;
    },
    resolveId: {
      // Before Vite's own resolver, which would otherwise take the relative JSON path.
      order: 'pre',
      handler: (id, importer) => {
        const startup = id.endsWith('data/uniques.json')
          ? Object.entries(startupUniques).find(([name]) => importer?.endsWith(`/${name}.ts`))
          : undefined;
        if (startup)
          return startup[1].id;

        if (id === datesId)
          return resolvedDatesId;

        if (id === commitId)
          return resolvedCommitId;

        return undefined;
      },
    },
    transform: (code, id) => {
      if (!id.endsWith('/src/shared/data/uniques.json'))
        return undefined;

      return { code: JSON.stringify(JSON.parse(code), (key, value: unknown) => unusedFields.has(key) ? undefined : value), map: null };
    },
    // A stylesheet in <head> holds back the first frame until it arrives. After the loading screen it does not.
    transformIndexHtml: {
      order: 'post',
      handler: (html) => {
        const styles = html.match(/[ \t]*<link rel="stylesheet"[^>]*>\n?/gu) ?? [];

        return styles.reduce((page, style) => page.replace(style, ''), html).replace('  </body>', () => `${styles.join('')}  </body>`);
      },
    },
    // Stable public endpoint for independent readers and AI tools, not a hashed
    // JavaScript module. The same data powers the human table.
    configureServer: (server) => {
      server.middlewares.use((request, response, next) => {
        const pathname = request.url?.split('?')[0];
        const requested = Object.entries(documents).find(([name]) => pathname === `${server.config.base}${name}` || pathname === '/' + name);
        if (requested === undefined)
          return next();

        response.setHeader('Content-Type', requested[0].endsWith('.json') ? 'application/json; charset=utf-8' : 'text/plain; charset=utf-8');
        response.end(requested[1]() + '\n');
      });
    },
    // The service worker reads this list to keep the current build available offline.
    generateBundle: function listOfflineFiles(_options, bundle) {
      for (const [fileName, render] of Object.entries(documents))
        this.emitFile({ type: 'asset', fileName, source: render() + '\n' });

      const files = Object.keys(bundle).filter((name) => name.startsWith('assets/'));
      this.emitFile({ type: 'asset', fileName: 'offline-files.json', source: JSON.stringify(files) });
    },
    // GitHub Pages answers an unknown path with 404.html, so every section address opens the site.
    writeBundle: async function copyFallback({ dir }, bundle) {
      const page = bundle['index.html'];
      if (dir && page?.type === 'asset') {
        await fsPromises.writeFile(path.join(dir, '404.html'), page.source);
        const html = typeof page.source === 'string' ? page.source : new TextDecoder().decode(page.source);
        const entry = Object.values(bundle).find(file => file.type === 'chunk' && file.isEntry);
        const styles = [...html.matchAll(/<link rel="stylesheet"[^>]*href="[^"]*\/(assets\/[^"]+\.css)"/gu)].map(match => match[1]);
        const commit = await lastCommit();
        if (!entry || !styles.length)
          throw new Error('Missing entry or styles for live updates');

        if (commit) {
          const release = { hash: commit.hash, entry: entry.fileName, styles };
          await fsPromises.writeFile(path.join(dir, 'release.json'), JSON.stringify(release));
        }

        await writeSearchPages(dir, html);
      }
    },
    load: async function load(id) {
      const startup = Object.values(startupUniques).find((entry) => entry.id === id);
      if (startup) {
        const file = path.join(root, 'src/shared/data/uniques.json');
        this.addWatchFile(file);
        const { items }: { items: Record<string, unknown>[] } = JSON.parse(await fsPromises.readFile(file, 'utf8'));
        const mentioned: string[] = JSON.parse(await fsPromises.readFile(path.join(root, 'src/shared/data/mentioned-uniques.json'), 'utf8'));
        const wanted = id.endsWith('unique-chips') ? items.filter((item) => mentioned.includes(String(item.name))) : items;

        return `export const items = ${JSON.stringify(wanted.map((item) => Object.fromEntries(startup.fields.map((field) => [field, item[field]]))))};`;
      }

      if (id === resolvedDatesId)
        return `export default ${JSON.stringify(await dataDates())};`;

      if (id === resolvedCommitId)
        return `export default ${JSON.stringify(await lastCommit())};`;

      return undefined;
    },
  };
}
