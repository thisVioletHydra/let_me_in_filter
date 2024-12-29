import type { TierList } from '../@types/itemfilter';
import type { ValidObject } from './schema/BaseRule.schema';
import fs from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { goldGrow } from './logic/goldGrow';
import { reader } from './rules/reader';
import {
  mapClass,
  mapFontSize,
  mapMinimap,
  mapPlayerEffect,
  mapPlayerSound,
  mapRarity,
  mapState,
  mapType,
} from './schema';

// Function to map minimap to the corresponding line
function mapQuality(enter?: string): string | undefined {
  if (typeof enter !== 'string')
    return undefined;

  return `Quality ${enter}`;
}

// Function to map border to the corresponding line
function mapText(enter?: string): string | undefined {
  if (typeof enter !== 'string')
    return undefined;

  const rgbaMatch = enter.match(/rgba\((\d+), (\d+), (\d+), (\d+)\)/);
  if (!rgbaMatch) {
    throw new Error(`Invalid border format: ${enter}`);
  }
  const [, r, g, b, a] = rgbaMatch.map(Number);

  return `SetTextColor ${r} ${g} ${b} ${a === 1 ? 255 : a}`;
}

// Function to map border to the corresponding line
function mapBackground(enter?: string): string | undefined {
  if (typeof enter !== 'string')
    return undefined;

  const rgbaMatch = enter.match(/rgba\((\d+), (\d+), (\d+), (\d+)\)/);
  if (!rgbaMatch) {
    throw new Error(`Invalid border format: ${enter}`);
  }
  const [, r, g, b, a] = rgbaMatch.map(Number);

  return `SetBackgroundColor ${r} ${g} ${b} ${a === 1 ? 244 : a}`;
}

// Function to map border to the corresponding line
function mapBoarder(enter?: string): string | undefined {
  if (typeof enter !== 'string')
    return undefined;

  const rgbaMatch = enter.match(/rgba\((\d+), (\d+), (\d+), (\d+)\)/);
  if (!rgbaMatch) {
    throw new Error(`Invalid border format: ${enter}`);
  }
  const [, r, g, b, a] = rgbaMatch.map(Number);

  return `SetBorderColor ${r} ${g} ${b} ${a === 1 ? 255 : a}`;
}

// Function to generate content for a ValidObject
function generateContent(obj: ValidObject): string {
  const lines = [
    mapState(obj.state),
    mapClass(obj.class),
    mapType(obj.type),
    mapRarity(obj.rarity),
    mapQuality(obj.quality),
    mapText(obj.text),
    mapBoarder(obj.border),
    mapBackground(obj.background),
    mapFontSize(obj.fontSize),
    mapPlayerEffect(obj.playerEffect),
    mapPlayerSound(obj.playerSound),
    mapMinimap(obj.minimap),
  ].filter(Boolean);

  return lines.join('\n');
}

export async function itemFilter() {
  console.log('itemFilter', 'ready!');

  // Чтение содержимого первого файла
  const partOriginal = await fs.readFile(path.join(process.cwd(), 'itemFilter', 'originFilter.filter'), { encoding: 'utf-8' });

  // Чтение содержимого второго файла
  const partCurrency = (await reader()).map((f) => `${generateContent(f)}\n\n`).join('');

  const partGoldGrow = await goldGrow();

  // Объединение содержимого двух файлов
  const combinedContent = [
    partCurrency,
    partGoldGrow,
    partOriginal,
  ].join('\n');

  // Запись объединенного содержимого в новый файл
  await fs.writeFile(path.join('c:/Users/Mirajana/OneDrive/Documenten/My Games/Path of Exile 2/', 'let_me_in.filter'), combinedContent, { encoding: 'utf-8' });
}
itemFilter().catch(console.error);
