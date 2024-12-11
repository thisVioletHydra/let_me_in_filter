import type { AxiosResponse } from 'axios';
import type { Readable } from 'node:stream';
import { createWriteStream } from 'node:fs';
import fs from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import axios from 'axios';
import { list } from '../web/currency';
// Массив ссылок на файлы
const urls: string[] = list;

// Функция для загрузки файла
async function downloadFile(url: string, outputPath: string): Promise<void> {
  const writer = createWriteStream(outputPath);

  const response: AxiosResponse<Readable> = await axios ({
    url,
    method: 'GET',
    responseType: 'stream',
  });

  const dataStream = response.data;
  dataStream.pipe(writer);

  return new Promise((resolve, reject) => {
    writer.on('finish', resolve);
    writer.on('error', reject);
  });
}

// Основная функция для загрузки всех файлов
async function downloadFiles(urls: string[]): Promise<void> {
  const downloadDir = path.join(process.cwd(), 'download', 'currency');

  try {
    await fs.mkdir(downloadDir, { recursive: true });
  } catch (error) {
    console.error(`Error creating directory ${downloadDir}:`, error);
    throw error;
  }

  for (const url of urls) {
    const fileName = path.basename(url);
    const outputPath = path.join(downloadDir, fileName);

    try {
      await downloadFile(url, outputPath);
      console.log(`Downloaded ${fileName}`);
    } catch (error) {
      console.error(`Error downloading ${fileName}:`, error);
    }
  }
}

// Запуск загрузки файлов
downloadFiles(urls).then(() => {
  console.log('All files downloaded');
}).catch((error) => {
  console.error('Error downloading files:', error);
});
