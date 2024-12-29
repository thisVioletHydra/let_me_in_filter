// import { z } from 'zod';

// const HexColor = z.string().regex(/^#(?:[0-9A-F]{3,4}){1,2}$/i);
// const RgbaColor = z.string().regex(/^rgba\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*0?\.\d+\s*\)$/);
// const HslaColor = z.string().regex(/^hsla\(\s*\d{1,3}\s*,\s*\d{1,3}%\s*,\s*\d{1,3}%\s*,\s*0?\.\d+\s*\)$/);

// export const Color = z.union([HexColor, RgbaColor, HslaColor]);

// export type ReturnColor = z.infer<typeof Color>;

// // Пример использования
// const color1: ReturnColor = '#FF5733'; // HEX color
// const color2: ReturnColor = 'rgba(255, 87, 51, 0.5)'; // RGBA color
// const color3: ReturnColor = 'hsla(9, 100%, 50%, 0.5)'; // HSLA color

// console.log(Color.parse(color1));
// console.log(Color.parse(color2));
// console.log(Color.parse(color3));

type HexColor = `#${string}` & { __brand: 'HexColor' };
type RgbaColor = `rgba(${number}, ${number}, ${number}, ${number})` & { __brand: 'RgbaColor' };
type HslaColor = `hsla(${number}, ${number}%, ${number}%, ${number})` & { __brand: 'HslaColor' };

export type ColorType = HexColor | RgbaColor | HslaColor | undefined;

function createHexColor(color: string): HexColor {
  if (/^#(?:[0-9A-F]{3,4}){1,2}$/i.test(color)) {
    return color as HexColor;
  }
  throw new Error(`Invalid HEX color: ${color}`);
}

function createRgbaColor(color: string): RgbaColor {
  if (/^rgba\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*0?\.\d+\s*\)$/.test(color)) {
    return color as RgbaColor;
  }
  throw new Error(`Invalid RGBA color: ${color}`);
}

function createHslaColor(color: string): HslaColor {
  if (/^hsla\(\s*\d{1,3}\s*,\s*\d{1,3}%\s*,\s*\d{1,3}%\s*,\s*0?\.\d+\s*\)$/.test(color)) {
    return color as HslaColor;
  }
  throw new Error(`Invalid HSLA color: ${color}`);
}

export {
  createHexColor,
  createHslaColor,
  createRgbaColor,
};
