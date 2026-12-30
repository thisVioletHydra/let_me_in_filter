import { casterWeapons, martial } from '../crafting-sim/data.ts';

import sharp from 'sharp';
import data from '../../data/craft-sim.json' with { type: 'json' };

const weapons = new Set([...casterWeapons, ...martial]);

type Point = { x: number, y: number };

function bounds(points: Point[], angle: number) {
  const radians = angle * Math.PI / 180;
  const cos = Math.cos(radians);
  const sin = Math.sin(radians);
  let left = Infinity;
  let top = Infinity;
  let right = -Infinity;
  let bottom = -Infinity;

  for (const point of points) {
    const x = point.x * cos - point.y * sin;
    const y = point.x * sin + point.y * cos;
    left = Math.min(left, x);
    right = Math.max(right, x);
    top = Math.min(top, y);
    bottom = Math.max(bottom, y);
  }

  return { angle, x: (left + right) / 2, y: (top + bottom) / 2, span: Math.max(right - left, bottom - top) + 2 };
}

async function thumbnail(file: string, cls: string): Promise<string> {
  const { data: alpha, info } = await sharp('public/base-art/' + file)
    .ensureAlpha()
    .extractChannel('alpha')
    .raw()
    .toBuffer({ resolveWithObject: true });
  const edges: Point[] = [];
  let area = 0;

  // The two ends of each scanline determine the bounds at any rotation.
  for (let y = 0; y < info.height; y++) {
    let first = info.width;
    let last = -1;

    for (let x = 0; x < info.width; x++) {
      const opacity = alpha[y * info.width + x];
      if (opacity < 8)
        continue;

      area += opacity / 255;
      first = Math.min(first, x);
      last = x;
    }

    if (last >= 0)
      edges.push({ x: first + 0.5, y: y + 0.5 }, { x: last + 0.5, y: y + 0.5 });
  }

  if (area === 0)
    throw new Error('Empty base art: ' + file);

  const upright = bounds(edges, 0);
  let best = upright;
  if (weapons.has(cls)) {
    for (let angle = -45; angle <= 45; angle += 3) {
      const candidate = bounds(edges, angle);
      if (candidate.span < best.span)
        best = candidate;
    }
  }

  const frame = best.span < upright.span * 0.92 ? best : upright;
  // Match painted area for bulky items and leave a two-pixel margin for long weapons.
  const scale = Math.min(92 / frame.span, Math.max(70 / frame.span, 52 / Math.sqrt(area)));
  const percent = (value: number) => (value * 100 / 96).toFixed(3) + '%';

  return `width:${percent(info.width * scale)};left:${percent(48 - frame.x * scale)};top:${percent(48 - frame.y * scale)};transform:rotate(${frame.angle}deg)`;
}

export async function baseThumbnails(): Promise<Record<string, string>> {
  const files = new Map(data.bases.map(base => [base.art, base.cls]));
  const styles: Record<string, string> = {};

  await Promise.all([...files].map(async ([file, cls]) => {
    styles[file] = await thumbnail(file, cls);
  }));

  return styles;
}
