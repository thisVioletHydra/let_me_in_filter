import { checkFilter } from './validation/validate.ts';

import fsPromises from 'node:fs/promises';
import process from 'node:process';

async function main(): Promise<void> {
  const filename = process.argv[2] ?? 'generated/let_me_in.filter';
  const source = await fsPromises.readFile(filename, 'utf8');
  const issues = checkFilter(source);

  for (const issue of issues) {
    console.log(`${filename}:${issue.line} ${issue.severity}: ${issue.message}`);
  }

  const errors = issues.filter((issue) => issue.severity === 'error').length;
  console.log(`${filename}: ${errors} ошибок, ${issues.length - errors} предупреждений`);
  process.exitCode = errors ? 1 : 0;
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
