import type { TierList } from '../@types/itemfilter';
import type { ValidObject } from './schema/BaseRule.schema';
import fs from 'node:fs/promises';
import path from 'node:path';

// Function to map state to the corresponding line
function mapState(state: string): string {
  return `${state}`;
}

// Function to map fontSize to the corresponding line
function mapFontSize(fontSize?: TierList): string | undefined {
  if (typeof fontSize !== 'string')
    return undefined;

  const tier = {
    S: 39,
    A: 36,
    B: 33,
    C: 30,
    D: 27,
    E: 24,
  } as const;

  const key = fontSize.toUpperCase() as keyof typeof tier;

  return `SetFontSize ${String(tier[key])}`;
}

// Function to map playerEffect to the corresponding line
function mapPlayerEffect(playerEffect?: string): string | undefined {
  if (typeof playerEffect !== 'string')
    return undefined;

  return `PlayEffect ${playerEffect}`;
}

// Function to map rarity to the corresponding line
function mapRarity(rarity?: string[]): string | undefined {
  if (!Array.isArray(rarity))
    return undefined;

  return `Rarity "${[...new Set(rarity)].join('" "')}"`;
}

// Function to map minimap to the corresponding line
function mapMinimap(enter?: string[]): string | undefined {
  if (!Array.isArray(enter))
    return undefined;

  return `MinimapIcon ${enter.length} ${enter.join(' ')}`;
}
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

  return `SetTextColor ${r} ${g} ${b} ${a}`;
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

  return `SetBackgroundColor ${r} ${g} ${b} ${a}`;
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

  return `SetBorderColor ${r} ${g} ${b} ${a}`;
}

function mapClass(enter?: string[]): string | undefined {
  if (!Array.isArray(enter))
    return undefined;

  return `Class "${enter.join('" "')}"`;
}

function mapType(enter?: string[]): string | undefined {
  if (!Array.isArray(enter))
    return undefined;

  return `BaseType "${enter.join('" "')}"`;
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
    mapBackground(obj.border),
    mapBoarder(obj.background),
    mapPlayerEffect(obj.playerEffect),
    mapMinimap(obj.minimap),
    mapFontSize(obj.fontSize),
  ].filter(Boolean);

  return lines.join('\n');
}

export async function itemFilter() {
  const list: ValidObject[] = [
    {
      state: 'Show',
      class: ['Stackable Currency'],
      type: ['Regal Shard'],
      fontSize: 'E',
      text: 'rgba(0, 0, 0, 255)',
      background: 'rgba(249, 181, 25, 255)',
      border: 'rgba(0, 0, 0, 255)',
    },
    {
      state: 'Show',
      rarity: ['Magic', 'Rare', 'Rare'],
      class: ['Belt', 'Ring', 'Amulet', 'Charm'],
      border: 'rgba(209, 209, 209, 244)',
    },
    {
      state: 'Show',
      rarity: ['Normal', 'Magic', 'Rare'],
      quality: '>= 1',
      border: 'rgba(209, 209, 209, 244)',
    },
  ];

  console.log('itemFilter');
  await fs.writeFile(
    path.join(__dirname, 'dist', 'example.filter'),
    list.map(generateContent).join('\n\n'),
  );
}
itemFilter().catch(console.error);
