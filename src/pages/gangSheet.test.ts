import { arrangeItems, findPosition, fitArtworkToSheet, fitsSheet, footprint, gangSheetCartEmbed, gangSheetCustomerLink, gangSheetEmbed, gangSheetFilename, gangSheetStorefront, overlaps, pngWithPrintResolution, populatePositions, productUrl, resetArtworkToPrintSize, resizePlacement, snapArtwork, validSheet } from './gangSheet';
import type { Placement, ResizeCorner, SheetItem } from './gangSheet';

const size = { width: 22, length: 24 };
const first: Placement = { x: 0, y: 0, width: 3, height: 2, rotated: false };

test('optional rotation fits a mixed-orientation batch without reducing either gap', () => {
  const image = document.createElement('img');
  const items = [1, 2, 3].map(id => ({
    ...first, id: String(id), name: 'design.png', image, width: 2.25, height: 1.5,
  }));
  const sheet = { width: 4, length: 4 };
  const spacing = { horizontal: 0.25, vertical: 0.5 };
  expect(arrangeItems(items, sheet, spacing)).toBeUndefined();
  expect(arrangeItems(items, sheet, spacing, true)).toEqual([
    { ...items[0], x: 0, y: 0 },
    { ...items[1], x: 2.5, y: 0, rotated: true },
    { ...items[2], x: 0, y: 2 },
  ]);
  expect(arrangeItems(items, sheet, { ...spacing, horizontal: 0.5 }, true)).toBeUndefined();
  expect(arrangeItems(items.slice(0, 2), sheet, spacing, true)).toEqual([
    { ...items[0], x: 0, y: 0 },
    { ...items[1], x: 0, y: 2 },
  ]);
});

test('tries a fully rotated layout if filling the earliest rows leaves copies out', () => {
  const image = document.createElement('img');
  const items = Array.from({ length: 6 }, (_, index) => ({
    ...first, id: String(index), name: 'design.png', image,
  }));
  const sheet = { width: 4.25, length: 9.5 };
  const spacing = { horizontal: 0.25, vertical: 0.25 };
  expect(arrangeItems(items, sheet, spacing)).toBeUndefined();
  const arranged = arrangeItems(items, sheet, spacing, true);
  expect(arranged).toHaveLength(6);
  expect(arranged?.every(item => item.rotated && fitsSheet(item, sheet))).toBe(true);
});

test('generates a portable retail embed with a manual fallback and clean product URL', () => {
  const host = document.createElement('div');
  host.innerHTML = gangSheetCartEmbed('https://widgets.example', { width: 8, length: 12 },
    'https://shop.example/blank_product/937/Gang-Sheet?unneeded=1#options', '51', 'mq_12');
  const mount = host.querySelector<HTMLElement>('[data-gang-sheet-checkout]');
  expect(mount?.dataset).toMatchObject({
    product: 'https://shop.example/blank_product/937/Gang-Sheet',
    width: '8', length: '12', uploadField: '51', quantityInput: 'mq_12',
  });
  const frame = mount?.querySelector('iframe');
  expect(new URL(frame!.src).searchParams.has('cart')).toBe(false);
  expect(mount?.nextElementSibling).toHaveAttribute('src', 'https://widgets.example/gang-sheet-deco-cart-test.js');
});

test('rejects unsafe or incompatible merchant checkout configuration', () => {
  const origin = 'https://widgets.example';
  const target = 'https://shop.example/blank_product/937/Gang-Sheet';
  expect(gangSheetCartEmbed(origin, size, 'https://shop.example/another-route/937', '', '')).toBe('');
  expect(gangSheetCartEmbed(origin, size, 'https://username@shop.example/blank_product/937', '', '')).toBe('');
  expect(gangSheetCartEmbed(origin, size, target, '51" other="', '')).toBe('');
  expect(gangSheetCartEmbed(origin, size, target, '', 'button')).toBe('');
});

test('builds a standalone checkout link for the installed storefront page', () => {
  const shop = 'https://studio.example';
  const product = shop + '/blank_product/584/Studio-Sheet';
  const link = new URL(gangSheetCustomerLink('https://widgets.example', size, product,
    shop + '/page/sheets?view=full&gangSheetCheckout=previous#editor'));
  expect(Object.fromEntries(link.searchParams)).toEqual({
    cart: 'direct', width: '22', length: '24', product, storefront: shop + '/page/sheets?view=full',
  });
  expect(gangSheetStorefront(product, 'https://other.example/page/sheets', size)).toBeNull();
});

test('uses the known Cafe Blue storefront for the existing 22 × 24 product', () => {
  const product = 'https://www.detailatl.com/blank_product/346243446/DTF-Gang-Sheet-22-24-in-';
  expect(gangSheetStorefront(product, '', size)?.url.pathname).toBe('/page/cafe-blue');
  expect(gangSheetStorefront(product, '', { width: 8, length: 8 })).toBeNull();
});

test('snaps the dragged artwork to sheet edges inside the tolerance', () => {
  const dragged = { ...first, x: 18.91, y: 0.04 };
  expect(snapArtwork(dragged, [], size, 0.1)).toEqual({ position: { x: 19, y: 0 }, guides: { x: 22, y: 0 } });
  expect(snapArtwork(dragged, [], size, 0.02).position).toEqual({ x: 18.91, y: 0.04 });
});

test('matches edges of nearby artwork using the rotated footprint', () => {
  const reference = { ...first, x: 2, y: 4 };
  const dragged = { ...first, x: 5.08, y: 4.02, rotated: true };
  expect(snapArtwork(dragged, [reference], size, 0.1)).toEqual({ position: { x: 5, y: 4 }, guides: { x: 5, y: 4 } });
  expect(snapArtwork({ ...dragged, y: 18 }, [reference], size, 0.1).position).toEqual({ x: 5.08, y: 18 });
  const left = snapArtwork({ ...dragged, x: 0.08 }, [reference], size, 0.1);
  expect(left.position.x + footprint(dragged).width).toBe(reference.x);
});

test('skips a nearby snap target that would introduce an overlap', () => {
  const reference = { ...first, width: 0.05 };
  const dragged = { ...first, x: 0.08, y: 0.05 };
  const { position, guides } = snapArtwork(dragged, [reference], size, 0.1);
  expect(position.x).toBe(0.05);
  expect(guides.x).toBe(0.05);
  expect(overlaps({ ...dragged, ...position }, reference)).toBe(false);
});

test('fits rotated artwork proportionally and moves it only enough to stay within the sheet', () => {
  const item = { ...first, x: 4, y: 2, rotated: true };
  const bounds = { width: 8, length: 9 };
  const fitted = fitArtworkToSheet(item, bounds);
  expect(fitted).toEqual({ x: 2, y: 0, width: 9, height: 6, rotated: true });
  expect(fitsSheet(fitted, bounds)).toBe(true);
});

test('resets to original pixels at 300 DPI and declines if that exact size cannot fit', () => {
  const image = { naturalWidth: 1800, naturalHeight: 600 } as HTMLImageElement;
  const item: SheetItem = { ...first, x: 3, y: 4, rotated: true, image, id: 'art', name: 'art.png' };
  expect(resetArtworkToPrintSize(item, { width: 4, length: 8 })).toEqual({
    x: 2, y: 2, width: 6, height: 2, rotated: true,
  });
  expect(resetArtworkToPrintSize(item, { width: 4, length: 5 })).toBeUndefined();
  expect(item).toMatchObject({ x: 3, y: 4, width: 3, height: 2 });
});

test.each<[ResizeCorner, number, number, number, number]>([
  ['top-left', -3, -2, 1, 2],
  ['top-right', 3, -2, 4, 2],
  ['bottom-left', -3, 2, 1, 4],
  ['bottom-right', 3, 2, 4, 4],
])('resizes from %s around the opposite corner while preserving proportions', (corner, dx, dy, x, y) => {
  const start = { ...first, x: 4, y: 4 };
  expect(resizePlacement(start, corner, dx, dy, size)).toEqual({
    x, y, width: 6, height: 4, rotated: false,
  });
});

test('clamps rotated resizing at sheet edges and keeps artwork positive when dragged past its anchor', () => {
  const start = { ...first, x: 3, y: 3, rotated: true };
  const smallSheet = { width: 6, length: 10 };
  const expanded = resizePlacement(start, 'bottom-right', 30, 30, smallSheet);
  expect(expanded).toEqual({ x: 3, y: 3, width: 4.5, height: 3, rotated: true });
  expect(fitsSheet(expanded, smallSheet)).toBe(true);
  const shrunk = resizePlacement(start, 'top-left', 30, 30, smallSheet);
  expect(shrunk.height).toBeCloseTo(0.01);
  expect(shrunk.x + shrunk.height).toBeCloseTo(5);
  expect(shrunk.y + shrunk.width).toBeCloseTo(6);
  expect(fitsSheet(shrunk, smallSheet)).toBe(true);
});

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

test('packs selected artwork with independent gaps without changing its rotation', () => {
  const artwork = { ...first, rotated: true };
  const spacing = { horizontal: 0.5, vertical: 0.25 };
  const sheet = { width: 5, length: 7 };
  expect(populatePositions(artwork, [artwork], sheet, spacing, 2)).toEqual([
    { x: 2.5, y: 0 }, { x: 0, y: 3.25 },
  ]);
  expect(populatePositions(artwork, [artwork], sheet, spacing, 40)).toHaveLength(3);
  expect(findPosition(first, [first], { width: 6, length: 2 }, { horizontal: 0, vertical: 0 })).toEqual({ x: 3, y: 0 });
});

test('builds a portable print filename with an optional size suffix', () => {
  expect(gangSheetFilename('  Café / Crew.png  ', size, true)).toBe('Cafe-Crew-22x24in.png');
  expect(gangSheetFilename('Crew', size, false)).toBe('Crew.png');
  expect(gangSheetFilename('NUL', size, false)).toBe('gang-sheet-NUL.png');
  expect(gangSheetFilename('???', size, false)).toBe('gang-sheet-22x24in.png');
});
