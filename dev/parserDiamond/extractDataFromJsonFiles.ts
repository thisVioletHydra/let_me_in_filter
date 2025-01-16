import fs from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';

type Item = {
  id: string
  listing: {
    method: string
    indexed: string
    stash: {
      name: string
      x: number
      y: number
    }
    whisper: string
    account: {
      name: string
      online: {
        league: string
      }
      lastCharacterName: string
      language: string
      realm: string
    }
    price: {
      type: string
      amount: number
      currency: string
    }
  }
  item: {
    realm: string
    verified: boolean
    w: number
    h: number
    icon: string
    league: string
    id: string
    name: string
    typeLine: string
    baseType: string
    rarity: string
    ilvl: number
    identified: boolean
    note: string
    properties: {
      name: string
      values: any[]
      displayMode: number
      type?: number
    }[]
    explicitMods: string[]
    descrText: string
    flavourText: string[]
    frameType: number
    extended: {
      mods: {
        explicit: {
          name: string
          tier: string
          level: number
          magnitudes: {
            hash: string
            min: string
            max: string
          }[]
        }[]
        implicit: {
          name: string
          tier: string
          level: number
          magnitudes: null
        }[]
      }
      hashes: Record<string, never>
    }
  }
};

type Result = {
  result: Item[]
};

type ExtractedData = {
  price: {
    type: string
    amount: number
    currency: string
  }
  whisper: string
  explicitMods: string[]
}[];

const PARSER_PATH = path.join(process.cwd(), 'dev', 'parserDiamond');
const jsonDir = path.join(PARSER_PATH, 'jsonDir');
const outputFile = path.join(PARSER_PATH, 'extractedData.json');

const SEARCH_MOD = 'Skeletal Brute Skills';

async function readDirectoryRecursively(dir: string): Promise<string[]> {
  const files = await fs.readdir(dir, { withFileTypes: true });
  const filePaths: string[] = [];

  for (const file of files) {
    const filePath = path.join(dir, file.name);
    if (file.isDirectory()) {
      filePaths.push(...await readDirectoryRecursively(filePath));
    } else if (file.isFile() && path.extname(filePath) === '.json') {
      filePaths.push(filePath);
    }
  }

  return filePaths;
}

function removeDuplicates(data: ExtractedData): ExtractedData {
  const seen = new Map<string, boolean>();
  const uniqueData: ExtractedData = [];

  for (const item of data) {
    const key = JSON.stringify(item);
    if (!seen.has(key)) {
      seen.set(key, true);
      uniqueData.push(item);
    }
  }

  return uniqueData;
}

async function extractDataFromJsonFiles() {
  try {
    const filePaths = await readDirectoryRecursively(jsonDir);
    const extractedData: ExtractedData = [];

    for (const filePath of filePaths) {
      const data = await fs.readFile(filePath, { encoding: 'utf-8' });
      // console.log(`[LOG] data`, `<${typeof data}>`, data, data.length);
      // if (data.length <= 10) {
      //   await fs.unlink(path.join(filePath));
      //   console.log('DELETED', filePath);
      // }

      // console.log(`[LOG] filePath`, `<${typeof filePath}>`, filePath);
      const jsonData = JSON.parse(data) as Result;

      jsonData.result.forEach((item) => {
        const pass = [...item.item.explicitMods]
          .some((mod) => mod.toLowerCase().includes(SEARCH_MOD.toLowerCase()));

        pass
          ? extractedData.push({
              price: item.listing.price,
              whisper: item.listing.whisper,
              explicitMods: item.item.explicitMods,
            })
          : undefined;
      });
    }

    const uniqueData = removeDuplicates(extractedData);

    await fs.writeFile(outputFile, JSON.stringify(uniqueData, null, 2));
    console.log('Data extracted and saved to', outputFile);
  } catch (error) {
    console.error('Error extracting data:', error);
  }
}

// Вызов функции
extractDataFromJsonFiles().catch(console.error);
