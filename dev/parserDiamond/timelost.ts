import fs from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';

const option = {
  headers: {
    'accept': '*/*',
    'accept-language': 'en-US,en;q=0.9,ru;q=0.8,ca;q=0.7',
    'cache-control': 'no-cache',
    'content-type': 'application/json',
    'pragma': 'no-cache',
    'priority': 'u=1, i',
    'sec-ch-ua': '"Microsoft Edge";v="131", "Chromium";v="131", "Not_A Brand";v="24"',
    'sec-ch-ua-arch': '"x86"',
    'sec-ch-ua-bitness': '"64"',
    'sec-ch-ua-full-version': '"131.0.2903.112"',
    'sec-ch-ua-full-version-list': '"Microsoft Edge";v="131.0.2903.112", "Chromium";v="131.0.6778.205", "Not_A Brand";v="24.0.0.0"',
    'sec-ch-ua-mobile': '?0',
    'sec-ch-ua-model': '""',
    'sec-ch-ua-platform': '"Windows"',
    'sec-ch-ua-platform-version': '"19.0.0"',
    'sec-fetch-dest': 'empty',
    'sec-fetch-mode': 'cors',
    'sec-fetch-site': 'same-origin',
    'x-requested-with': 'XMLHttpRequest',
  },
  referrer: 'https://www.pathofexile.com/trade2/search/poe2/Standard',
  referrerPolicy: 'strict-origin-when-cross-origin',
  body: '{"query":{"status":{"option":"online"},"name":"Against the Darkness","type":"Time-Lost Diamond","stats":[{"type":"and","filters":[],"disabled":false}]},"sort":{"price":"asc"}}',
  method: 'POST',
  mode: 'cors',
  credentials: 'include',
} as ResponseInit;

type ChunkResult = {
  id: string
  complexity: number
  result: string[]
  total: number
};

const timelostFile = path.join(process.cwd(), 'dev', 'timelost.json');
const chunkResult = path.join(process.cwd(), 'dev', 'chunkResult.json');
const chunkGroupsResult = (name: string) => path.join(process.cwd(), 'dev', 'chunk', `${name}.json`);
const chunkJsonResult = (name: string, id: string) => path.join(process.cwd(), 'dev', 'jsonDir', `${id}`, `${name}.json`);

const isFileExist = async (path: string) => fs.stat(path).then((f) => true).catch((f) => false);

let SHARED_NAME = 'undefined';

async function countdown(seconds: number) {
  return new Promise<void>((resolve) => {
    let remaining = seconds;
    const interval = setInterval(() => {
      console.log(`[COUNTDOWN] ${remaining} seconds remaining`);
      remaining -= 1;
      if (remaining <= 0) {
        clearInterval(interval);
        resolve();
      }
    }, 1000);
  });
}

export async function timelostChunkFetch() {
  console.log('timelostChunkFetch');

  const chunk = await fs.readFile(timelostFile, { encoding: 'utf-8' });
  // console.log(`[LOG] chunk`, `<${typeof chunk}>`, chunk);
  const chunkJson = JSON.parse(chunk) as ChunkResult;
  const chunkArray = chunkJson.result;

  const chunkGroups = chunkArray.reduce<string[][]>((acc, curr, index) => {
    if (index % 10 === 0) {
      acc.push([]);
    }
    acc[acc.length - 1].push(curr);

    return acc;
  }, []);
  SHARED_NAME = chunkGroups[0][0].slice(0, 10);
  console.log(`[LOG] chunkGroups`, `<${typeof chunkGroups}>`, SHARED_NAME);

  if (await isFileExist(path.join(process.cwd(), 'dev', 'chunk'))) {
    await fs.writeFile(chunkGroupsResult(SHARED_NAME), JSON.stringify(chunkGroups, null, 2));
  } else {
    await fs.mkdir(path.join(process.cwd(), 'dev', 'chunk'), { recursive: true });
    await fs.writeFile(chunkGroupsResult(SHARED_NAME), JSON.stringify(chunkGroups, null, 2));
  }

  for (let i = 0; i < chunkGroups.length; i += 1) {
    console.log(`[FETCH READY]`, `<${typeof i}>`, i);
    await fetchChunks(chunkGroups[i]);

    if (i < chunkGroups.length - 1) {
      await countdown(14);
    }
  }
}

// Функция для отправки запроса
async function fetchChunks(chunks: string[]) {
  const chunkString = chunks.join(',');
  const chunkName = chunks.join(',').slice(0, 10);
  console.log(`[LOG] chunkString`, `<${typeof chunkString}>`, chunkString);
  const response = await fetch(`https://www.pathofexile.com/api/trade2/fetch/${chunkString}?query=L60jOWlTn&realm=poe2`, option);

  if (response.ok) {
    const data = await response.json() as Response;
    console.log(data);

    if (await isFileExist(path.join(process.cwd(), 'dev', 'jsonDir', SHARED_NAME))) {
      await fs.writeFile(chunkJsonResult(chunkName, SHARED_NAME), JSON.stringify(data, null, 2));
    } else {
      await fs.mkdir(path.join(process.cwd(), 'dev', 'jsonDir', SHARED_NAME), { recursive: true });
      await fs.writeFile(chunkJsonResult(chunkName, SHARED_NAME), JSON.stringify(data, null, 2));
    }
  }
}

export async function timelost() {
  console.log('timelost');

  const response = await fetch('https://www.pathofexile.com/api/trade2/search/poe2/Standard', option);
  console.log(`[LOG] response`, `<${typeof response}>`, response);

  if (response.ok) {
    console.log('response.ok', response);

    const data = await response.json() as Response;

    if (await isFileExist(timelostFile)) {
      await fs.writeFile(timelostFile, JSON.stringify(data, null, 2));
    } else {
      await fs.writeFile(timelostFile, JSON.stringify(data, null, 2));
    }
  }
}
async function main() {
  try {
    await timelost();
    await timelostChunkFetch();
    console.log('DONE!🔥🔥');
  } catch (error) {
    console.log(`[LOG] error`, `<${typeof error}>`, error);
  }
}

async function run() {
  for (const f of Array.from({ length: 50 }, (_, dex) => dex)) {
    console.log(`🔴 code running... [${f}] lap`);
    await main();
  }
}

run().catch(console.error);
