import fs from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';

const isExist = async (path: string) => fs.stat(path).then((f) => true).catch((f) => false);

async function check(
  { target, callback }:
  { target: string, callback: () => Promise<void> },
): Promise<void> {
  if (await isExist(target) === false) {
    return new Promise((resolve) => resolve(callback()));
  }
}

function myPath(f: string) {
  let onPath = path.relative(process.cwd(), f);
  onPath = onPath.replaceAll(/\\/g, '/');

  return onPath;
}

type Items = {
  class: string | undefined
  rarity: string | undefined
  baseType: string | undefined
};

export async function generateManifest() {
  const pathToRules = path.join(process.cwd(), 'itemFilter', 'rules');
  const pathToManifest = path.join(process.cwd(), 'itemFilter', 'manifest.json');
  const pathToManifestType = path.join(process.cwd(), '@types', 'manifest.baseType.ts');

  await check({
    target: pathToManifest,
    callback: async () => {
      await fs.writeFile(pathToManifest, JSON.stringify({}, null, 2));
    },
  });

  const folderChild = await fs.readdir(pathToRules, { withFileTypes: true, recursive: true });

  const list = folderChild
    .filter((f) => f.isFile() && f.name.endsWith('.txt'))
    .map((f) => path.join(f.parentPath, f.name));

  const MANIFEST = new Map<string, Items[] >();

  for (const f of list) {
    const fileContent = await fs.readFile(f, 'utf-8');
    const itemDescriptions = fileContent.split(/\n\r?\n/).filter(Boolean);

    const items: Items[] = [];

    for (const description of itemDescriptions) {
      const classMatch = description.match(/Item Class: (.+)/);
      const rarityMatch = description.match(/Rarity: (.+)/);
      const baseTypeMatch = description.match(/Rarity: .+\r?\n([^\r\n]+)/);

      const [classArray] = classMatch ? [classMatch[1]] : [];
      const [rarityArray] = rarityMatch ? [rarityMatch[1]] : [];
      const [baseTypeArray] = baseTypeMatch ? [baseTypeMatch[1]] : [];

      const validate = [classArray, rarityArray, baseTypeArray].includes(undefined);

      if (validate === true)
        continue;

      const props = {
        class: classArray,
        rarity: rarityArray,
        baseType: baseTypeArray,
      };
      items.push(props);
    }

    MANIFEST.set(myPath(f), items);
  }

  // Convert the Map to a plain object
  const manifestObject = Object.fromEntries(MANIFEST);

  const baseType = Array.from(new Set(Object.values(manifestObject).flat().map(({ baseType }) => baseType)));

  // Convert the object to a JSON string
  const manifestJson = JSON.stringify(manifestObject, null, 2);

  // Write the JSON string to the manifest file
  await fs.writeFile(pathToManifest, manifestJson);

  await fs.writeFile(pathToManifestType, `
/** 
 *  ❗ATTENTION, DON'T EDIT THIS FILE MANUALLY - IT WILL BE OVERWRITTEN
 * 
 *  This file is generated from:
 *  📂${myPath(pathToManifest)}
 *  
 * */
    
const manifestBaseType = ${JSON.stringify(baseType)} as const;
type ManifestBaseType = typeof manifestBaseType[number];
export { manifestBaseType, ManifestBaseType };
`);

  console.log(`Manifest written to ${pathToManifest}`);
}
