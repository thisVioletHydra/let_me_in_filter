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
function mapStackSize(enter?: string): string | undefined {
  if (typeof enter !== 'string')
    return undefined;

  return `StackSize ${enter}`;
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
    mapRarity(obj.rarity),
    mapType(obj.type),
    mapText(obj.text),
    mapBoarder(obj.border),
    mapBackground(obj.background),
    mapPlayerEffect(obj.playerEffect),
    mapMinimap(obj.minimap),
    mapPlayerSound(obj.playerSound),
    mapFontSize(obj.fontSize),
    mapQuality(obj.quality),
    mapStackSize(obj.stackSize),
  ].filter(Boolean);

  return lines.join('\n');
}

function convertToFilter(list: ValidObject[]) {
  if (!Array.isArray(list))
    throw new Error('List is not an array');

  return list.map((f) => `${generateContent(f)}\n\n`).join('');
}

export async function itemFilter() {
  console.log('itemFilter', 'ready!');

  // Чтение содержимого первого файла
  const partOriginal = await fs.readFile(path.join(process.cwd(), 'itemFilter', 'originFilter.filter'), { encoding: 'utf-8' });

  // Чтение содержимого второго файла
  const partCurrency = convertToFilter(await reader());

  const partGoldGrow = convertToFilter(await goldGrow());
  console.log(`[LOG] partGoldGrow`, `<${typeof partGoldGrow}>`, partGoldGrow);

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
