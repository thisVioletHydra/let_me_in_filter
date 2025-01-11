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
    'cookie': '_ga=GA1.1.793742749.1704314076; SL_G_WPT_TO=ru; SL_GWPT_Show_Hide_tmp=0; SL_wptGlobTipTmp=0; _ga_R6TM1WQ9DW=GS1.1.1712328227.2.1.1712328474.0.0.0; cf_clearance=IalwZVRx0_YR8dbYUZEOP79_jj_S_uRfPCx5.sNyU_E-1736230337-1.2.1.1-PfMVtX2AuCBCZQBVOjRQzXHV138GNPJKyCg5Kg3Df.tP3W2Hy3p1PlvR5peAXT18UlGF0zlTMGa6SkB.LFJnMfRD0ZgB1QszjG_eaasv0rEusHS_qcgSOap95MgO7RcVRUQpwp.ipp5oJ7R7mVUos5noy_LmfAhAycAAIPEM1w1tHVrLcsWfW5ItIXwkXjWgwhl1sD9x47o3lQJinGA4bGuqaoewjrFIbGD66UGYJfhNZQzS_9TDDBfB89KIZS7jXaNxiuLGOmycimlkmnVJfVoZaqdNbK8kypbyk.6fkkXY8pwhMQfg0Sw5Vp3GMTQF6S.8ffVSCCflFzZPQreYwXEYktYhKxG_RSaSXWFX0tHGS232IC6lvAXa_9BHN7DllcBJn.K5GS5czsyfh1IFVTHwetEl3Gd0H5wZXs5Jg9IeROnt18nho6ZBXxL.ZU.c5Rm4FL4j5dZIm1BtsoXSUQ; POESESSID=15e479bf21fe01957a176c66fd9ad6d0',
    'Referer': 'https://www.pathofexile.com/trade2/search/poe2/Standard',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
  },
  body: '{"query":{"status":{"option":"online"},"name":"Prism of Belief","type":"Diamond","stats":[{"type":"and","filters":[],"disabled":false},{"type":"weight2","filters":[{"id":"explicit.stat_448592698","disabled":false}],"disabled":false}]},"sort":{"price":"asc"}}',
  method: 'POST',
} as ResponseInit;

type ChunkResult = {
  id: string
  complexity: number
  result: string[]
  total: number
  inexact: boolean
};

export const PARSER_PATH = path.join(process.cwd(), 'dev', 'parserDiamond');
console.log(`[LOG] PARSER_PATH`, `<${typeof PARSER_PATH}>`, PARSER_PATH);

const timelostFile = path.join(PARSER_PATH, 'timelost.json');
const chunkResult = path.join(PARSER_PATH, 'chunkResult.json');
const chunkGroupsResult = (name: string) => path.join(PARSER_PATH, 'chunk', `${name}.json`);
const chunkJsonResult = (name: string, id: string) => path.join(PARSER_PATH, 'jsonDir', `${id}`, `${name}.json`);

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

  if (await isFileExist(path.join(PARSER_PATH, 'chunk'))) {
    await fs.writeFile(chunkGroupsResult(SHARED_NAME), JSON.stringify(chunkGroups, null, 2));
  } else {
    await fs.mkdir(path.join(PARSER_PATH, 'chunk'), { recursive: true });
    await fs.writeFile(chunkGroupsResult(SHARED_NAME), JSON.stringify(chunkGroups, null, 2));
  }

  for (let i = 0; i < chunkGroups.length; i += 1) {
    console.log(`[FETCH READY]`, `<${typeof i}>`, i);
    await fetchChunks(chunkGroups[i]);

    if (i < chunkGroups.length - 1) {
      await countdown(31);
    }
  }
}

// Функция для отправки запроса
async function fetchChunks(chunks: string[]) {
  const chunkString = chunks.join(',');
  const chunkName = chunks.join(',').slice(0, 10);
  console.log(`[LOG] chunkString`, `<${typeof chunkString}>`, chunkString);
  const response = await fetch(`https://www.pathofexile.com/api/trade2/fetch/${chunkString}?query=9b6Bo2yuK&realm=poe2`, option);

  if (response.ok) {
    const data = await response.json() as Response;
    console.log(data);

    if (await isFileExist(path.join(PARSER_PATH, 'jsonDir', SHARED_NAME))) {
      await fs.writeFile(chunkJsonResult(chunkName, SHARED_NAME), JSON.stringify(data, null, 2));
    } else {
      await fs.mkdir(path.join(PARSER_PATH, 'jsonDir', SHARED_NAME), { recursive: true });
      await fs.writeFile(chunkJsonResult(chunkName, SHARED_NAME), JSON.stringify(data, null, 2));
    }
  }
}

export async function timelost() {
  console.log('timelost');

  const response = await fetch('https://www.pathofexile.com/api/trade2/search/poe2/Standard', option);

  if (response.ok === false) {
    console.warn('response.ok', response);
    console.error(`Error in timelost: ${response.status} ${response.statusText}`);
    process.exit(1);
  }

  if (response.ok === true) {
    console.log('response.ok', response);

    const data = await response.json() as Response;

    console.log(`[LOG] timelostFile`, `<${typeof timelostFile}>`, timelostFile);
    if (await isFileExist(timelostFile)) {
      await fs.writeFile(timelostFile, JSON.stringify(data, null, 2), { encoding: 'utf-8' });
    } else {
      await fs.writeFile(timelostFile, JSON.stringify(data, null, 2), { encoding: 'utf-8' });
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
  await timelost();
  const savedFile = await fs.readFile(timelostFile, { encoding: 'utf-8' });

  for (const f of Array.from({ length: (
    JSON.parse(savedFile) as ChunkResult
  ).result.length }, (_, dex) => dex)) {
    console.log(`🔴 code running... [${f}] lap`);
    await main();
  }
}

run().catch(console.error);
