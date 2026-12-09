import { findPosition, fitsSheet, footprint, gangSheetEmbed, overlaps, pngWithPrintResolution, productUrl, validSheet } from './gangSheet';
import type { Placement } from './gangSheet';

const size = { width: 22, length: 24 };
const first: Placement = { x: 0, y: 0, width: 3, height: 2, rotated: false };

test('uses rotated artwork bounds for collision, placement, and export validation', () => {
  const rotated = { ...first, x: 2, rotated: true };
  expect(footprint(rotated)).toEqual({ width: 2, height: 3 });
  expect(overlaps(first, rotated)).toBe(true);
  expect(overlaps(first, { ...rotated, x: 3 })).toBe(false);
  expect(findPosition(rotated, [first], size)).toEqual({ x: 3.125, y: 0 });
  expect(fitsSheet({ ...rotated, y: 22 }, size)).toBe(false);
  expect(validSheet({ width: 22, length: 60 })).toBe(true);
});

test('keeps product parameters and exact sheet dimensions in the customer embed', () => {
  const product = 'https://print.example/shop/sheet?product=22&variant=24';
  const container = document.createElement('div');
  container.innerHTML = gangSheetEmbed('https://widgets.example', size, product);
  const url = new URL(container.querySelector('iframe')!.src);
  expect(url.pathname).toBe('/gang-sheet-builder');
  expect(Object.fromEntries(url.searchParams)).toEqual({ embed: '1', width: '22', length: '24', product });
  expect(productUrl('javascript:void(0)')).toBe('');
  expect(productUrl('https://user:pass@print.example/shop')).toBe('');
});

test('marks PNG density in pixels per metre for 300 DPI', async () => {
  const source = Uint8Array.from(Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aALcAAAAASUVORK5CYII=', 'base64'));
  const blob = pngWithPrintResolution(source);
  const bytes = await new Promise<ArrayBuffer>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as ArrayBuffer);
    reader.onerror = reject;
    reader.readAsArrayBuffer(blob);
  });
  const view = new DataView(bytes);
  expect(blob.type).toBe('image/png');
  expect(view.getUint32(37)).toBe(0x70485973);
  expect(view.getUint32(41)).toBe(11811);
  expect(view.getUint32(45)).toBe(11811);
  expect(view.getUint8(49)).toBe(1);
});
