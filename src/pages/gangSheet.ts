import { defaultGangSheetBranding, gangSheetBrandingFragment, normalizeGangSheetBranding } from './gangSheetBranding';
import type { GangSheetBranding } from './gangSheetBranding';

export const sheetDpi = 300;
export const maxSheetItems = 40;
export const defaultSheetSpacing = { horizontal: 0.125, vertical: 0.125 };
export const maxSheetSpacing = 2;
export type SheetSpacing = typeof defaultSheetSpacing;

export function gangSheetFilename(name: string, size: SheetSize, includeSize: boolean) {
  const cleaned = name.trim().replace(/\.png$/i, '').normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9_-]+/gi, '-')
    .slice(0, 80).replace(/^[-_]+|[-_]+$/g, '');
  const stem = /^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])$/i.test(cleaned) ? 'gang-sheet-' + cleaned : cleaned;
  return (stem || 'gang-sheet') + (includeSize || !stem ? '-' + size.width + 'x' + size.length + 'in' : '') + '.png';
}
export const defaultSheet = { width: 22, length: 24 };
export const maxSheetPixels = 130_000_000;

export type SheetSize = typeof defaultSheet;
export type Placement = { x: number; y: number; width: number; height: number; rotated: boolean };
export type SheetItem = Placement & { id: string; image: HTMLImageElement; name: string };
export type ResizeCorner = 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';

export function validSheet(size: SheetSize) {
  return Number.isFinite(size.width) && Number.isFinite(size.length) &&
    size.width >= 4 && size.width <= 24 && size.length >= 4 && size.length <= 60 &&
    Math.round(size.width * sheetDpi) * Math.round(size.length * sheetDpi) <= maxSheetPixels;
}

export function productUrl(value: string) {
  try {
    const url = new URL(value.trim());
    if (url.protocol === 'https:' && !url.username && !url.password) return url.href;
  } catch {
    // The product URL can be incomplete while being edited.
  }
  return '';
}

const escapeAttribute = (value: string) => value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

export function gangSheetEmbed(origin: string, size: SheetSize, product: string, showInstructions = true, branding = defaultGangSheetBranding) {
  const url = new URL('/gang-sheet-builder', origin);
  url.search = new URLSearchParams({
    embed: '1', width: String(size.width), length: String(size.length), product,
  }).toString();
  if (!showInstructions) url.searchParams.set('instructions', '0');
  const appearance = normalizeGangSheetBranding(branding);
  url.hash = gangSheetBrandingFragment(appearance);
  return '<iframe title="' + escapeAttribute(appearance.title) + '" src="' + escapeAttribute(url.href) +
    '" width="100%" height="' + appearance.embedHeight + '" style="border:0" loading="lazy"></iframe>';
}

export function decoCartProduct(value: string) {
  const normalized = productUrl(value);
  if (!normalized) return null;
  const url = new URL(normalized);
  const id = /^\/blank_product\/([1-9][0-9]*)(?:\/[^/]*)?\/?$/.exec(url.pathname)?.[1];
  return id ? { id, url: url.origin + url.pathname, origin: url.origin } : null;
}

export function gangSheetStorefront(product: string, page: string, size: SheetSize) {
  const target = decoCartProduct(product);
  if (!target || !validSheet(size)) return null;
  const cafeBlue = target.id === '346243446' && size.width === 22 && size.length === 24 &&
    target.origin === 'https://www.detailatl.com' ? target.origin + '/page/cafe-blue' : '';
  const storefront = productUrl(page.trim() || cafeBlue);
  if (!storefront) return null;
  const url = new URL(storefront);
  if (url.origin !== target.origin) return null;
  url.hash = '';
  url.searchParams.delete('gangSheetCheckout');
  url.searchParams.delete('gangSheetSetup');
  return { product: target, url };
}

export function gangSheetCustomerLink(origin: string, size: SheetSize, product: string, page: string, branding = defaultGangSheetBranding) {
  const connection = gangSheetStorefront(product, page, size);
  if (!connection) return '';
  const url = new URL('/gang-sheet-builder', origin);
  url.search = new URLSearchParams({
    cart: 'direct', width: String(size.width), length: String(size.length),
    product: connection.product.url, storefront: connection.url.href,
  }).toString();
  url.hash = gangSheetBrandingFragment(branding);
  return url.href;
}

export function gangSheetCartEmbed(origin: string, size: SheetSize, product: string, field: string, quantity: string,
  showInstructions = true, branding: GangSheetBranding = defaultGangSheetBranding) {
  const target = decoCartProduct(product);
  if (!target || !validSheet(size) || (field && !/^[1-9][0-9]*$/.test(field)) ||
      (quantity && !/^mq_[0-9]+$/.test(quantity))) return '';
  const attributes = [
    'data-gang-sheet-checkout',
    'data-product="' + escapeAttribute(target.url) + '"',
    'data-width="' + size.width + '"',
    'data-length="' + size.length + '"',
  ];
  if (field) attributes.push('data-upload-field="' + field + '"');
  if (quantity) attributes.push('data-quantity-input="' + quantity + '"');
  if (!showInstructions) attributes.push('data-instructions="0"');

  const script = escapeAttribute(new URL('/gang-sheet-deco-cart-test.js', origin).href);
  return '<div ' + attributes.join(' ') + '>\n  ' + gangSheetEmbed(origin, size, target.url, showInstructions, branding) +
    '\n</div>\n<script src="' + script + '"></script>';
}

export function footprint(item: Placement) {
  return item.rotated ? { width: item.height, height: item.width } : { width: item.width, height: item.height };
}

export function resizePlacement(item: Placement, corner: ResizeCorner, dx: number, dy: number, size: SheetSize): Placement {
  const { width, height } = footprint(item);
  const left = corner.endsWith('left');
  const top = corner.startsWith('top');
  const minScale = Math.min(1, 0.01 / Math.min(width, height), size.width / width, size.length / height);
  const minWidth = width * minScale;
  const minHeight = height * minScale;
  // Keep the opposite corner fixed unless the starting artwork is already outside the sheet.
  const anchorX = left ? Math.min(size.width, Math.max(minWidth, item.x + width)) : Math.max(0, Math.min(size.width - minWidth, item.x));
  const anchorY = top ? Math.min(size.length, Math.max(minHeight, item.y + height)) : Math.max(0, Math.min(size.length - minHeight, item.y));
  const maxScale = Math.min((left ? anchorX : size.width - anchorX) / width, (top ? anchorY : size.length - anchorY) / height);
  // Project the pointer movement onto the diagonal so either axis can drive the same proportional scale.
  const change = ((left ? -dx : dx) * width + (top ? -dy : dy) * height) / (width * width + height * height);
  const scale = Math.min(maxScale, Math.max(minScale, 1 + change));
  return {
    x: left ? Math.max(0, anchorX - width * scale) : anchorX,
    y: top ? Math.max(0, anchorY - height * scale) : anchorY,
    width: item.width * scale,
    height: item.height * scale,
    rotated: item.rotated,
  };
}

export function fitsSheet(item: Placement, size: SheetSize) {
  const { width, height } = footprint(item);
  return item.x >= 0 && item.y >= 0 && item.x + width <= size.width + 1e-7 &&
    item.y + height <= size.length + 1e-7;
}

function placeResizedArtwork(item: Placement, size: SheetSize): Placement {
  const { width, height } = footprint(item);
  return {
    ...item,
    x: Math.max(0, Math.min(item.x, size.width - width)),
    y: Math.max(0, Math.min(item.y, size.length - height)),
  };
}

export function fitArtworkToSheet(item: Placement, size: SheetSize): Placement {
  const { width, height } = footprint(item);
  const scale = Math.min(size.width / width, size.length / height);
  return placeResizedArtwork({ ...item, width: item.width * scale, height: item.height * scale }, size);
}

export function resetArtworkToPrintSize({ image, x, y, rotated }: SheetItem, size: SheetSize): Placement | undefined {
  const reset = { x, y, rotated, width: image.naturalWidth / sheetDpi, height: image.naturalHeight / sheetDpi };
  const placed = placeResizedArtwork(reset, size);
  return fitsSheet(placed, size) ? placed : undefined;
}

export function overlaps(first: Placement, second: Placement) {
  const a = footprint(first);
  const b = footprint(second);
  return first.x + 1e-7 < second.x + b.width && second.x + 1e-7 < first.x + a.width &&
    first.y + 1e-7 < second.y + b.height && second.y + 1e-7 < first.y + a.height;
}

export type SnapGuides = { x?: number; y?: number };

function snapAxis(item: Placement, others: Placement[], axis: 'x' | 'y', limit: number, tolerance: number) {
  const crossAxis = axis === 'x' ? 'y' : 'x';
  const extentKey = axis === 'x' ? 'width' : 'height';
  const crossKey = axis === 'x' ? 'height' : 'width';
  const bounds = footprint(item);
  let position = item[axis];
  let guide: number | undefined;
  let bestDistance = tolerance;
  function consider(edge: number, offset: number) {
    const next = edge - offset;
    const distance = Math.abs(next - item[axis]);
    if (next < 0 || next + bounds[extentKey] > limit + 1e-7 || distance > bestDistance ||
        (guide !== undefined && distance === bestDistance)) return;
    const snapped = { ...item, [axis]: next };
    if (others.some((other) => overlaps(snapped, other) && !overlaps(item, other))) return;
    position = next;
    guide = edge;
    bestDistance = distance;
  }

  consider(0, 0);
  consider(limit, bounds[extentKey]);
  for (const other of others) {
    const box = footprint(other);
    if (other[crossAxis] - (item[crossAxis] + bounds[crossKey]) > tolerance ||
        item[crossAxis] - (other[crossAxis] + box[crossKey]) > tolerance) continue;
    for (const edge of [other[axis], other[axis] + box[extentKey]]) {
      consider(edge, 0);
      consider(edge, bounds[extentKey]);
    }
  }
  return { position, guide };
}

export function snapArtwork(item: Placement, others: Placement[], size: SheetSize, tolerance: number) {
  const x = snapAxis(item, others, 'x', size.width, tolerance);
  const y = snapAxis({ ...item, x: x.position }, others, 'y', size.length, tolerance);
  return { position: { x: x.position, y: y.position }, guides: { x: x.guide, y: y.guide } };
}

export function findPosition(item: Placement, placed: Placement[], size: SheetSize, spacing = defaultSheetSpacing) {
  const xs = [0, ...placed.map((other) => other.x + footprint(other).width + spacing.horizontal)].sort((a, b) => a - b);
  const ys = [0, ...placed.map((other) => other.y + footprint(other).height + spacing.vertical)].sort((a, b) => a - b);
  const { width, height } = footprint(item);
  const occupied = placed.map((other) => ({ x: other.x, y: other.y, ...footprint(other) }));
  for (const y of ys) {
    for (const x of xs) {
      const next = { ...item, x, y };
      if (!fitsSheet(next, size)) continue;
      if (occupied.every((box) =>
        x + width + spacing.horizontal <= box.x + 1e-7 || box.x + box.width + spacing.horizontal <= x + 1e-7 ||
        y + height + spacing.vertical <= box.y + 1e-7 || box.y + box.height + spacing.vertical <= y + 1e-7)) return { x, y };
    }
  }
  return undefined;
}

function arrangePlacements(items: SheetItem[], size: SheetSize, spacing: SheetSpacing, allowRotation: boolean) {
  const placed: SheetItem[] = [];
  for (const item of items) {
    const position = findPosition(item, placed, size, spacing);
    if (allowRotation && item.width !== item.height) {
      const rotated = { ...item, rotated: !item.rotated };
      const alternative = findPosition(rotated, placed, size, spacing);
      // Favor an earlier row, then its leftmost position. Shorter pieces leave more room below.
      if (alternative && (!position || (alternative.y - position.y || alternative.x - position.x ||
        footprint(rotated).height - footprint(item).height) < 0)) {
        placed.push({ ...rotated, ...alternative });
        continue;
      }
    }
    if (!position) return undefined;
    placed.push({ ...item, ...position });
  }
  return placed;
}

export function arrangeItems(
  items: SheetItem[], size: SheetSize, spacing = defaultSheetSpacing, allowRotation = false,
): SheetItem[] | undefined {
  const arranged = arrangePlacements(items, size, spacing, false);
  if (arranged || !allowRotation) return arranged;
  return arrangePlacements(items, size, spacing, true)
    ?? arrangePlacements(items.map(item => ({ ...item, rotated: !item.rotated })), size, spacing, false);
}

export function populatePositions(
  item: Placement, placed: Placement[], size: SheetSize, spacing: SheetSpacing, count: number,
) {
  const positions: { x: number; y: number }[] = [];
  const occupied = [...placed];
  const limit = Math.min(count, maxSheetItems - occupied.length);
  for (let index = 0; index < limit; index++) {
    const position = findPosition(item, occupied, size, spacing);
    if (!position) break;
    positions.push(position);
    occupied.push({ ...item, ...position });
  }
  return positions;
}

// Canvas PNGs typically have screen-resolution metadata. Replace the pHYs chunk with the print resolution.
export function pngWithPrintResolution(bytes: Uint8Array): Blob {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const density = new Uint8Array(21);
  const chunk = new DataView(density.buffer);
  chunk.setUint32(0, 9);
  chunk.setUint32(4, 0x70485973); // pHYs
  chunk.setUint32(8, Math.round(sheetDpi / 0.0254));
  chunk.setUint32(12, Math.round(sheetDpi / 0.0254));
  density[16] = 1;
  let crc = 0xffffffff;
  for (const byte of Array.from(density.subarray(4, 17))) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
  }
  chunk.setUint32(17, (crc ^ 0xffffffff) >>> 0);

  const parts: BlobPart[] = [bytes.subarray(0, 8)];
  for (let offset = 8; offset + 12 <= bytes.length;) {
    const end = offset + 12 + view.getUint32(offset);
    const type = view.getUint32(offset + 4);
    if (end > bytes.length) throw new Error('The PNG could not be encoded.');
    if (type !== 0x70485973) parts.push(bytes.subarray(offset, end));
    if (type === 0x49484452) parts.push(density); // After IHDR, before IDAT.
    offset = end;
  }
  return new Blob(parts, { type: 'image/png' });
}

export async function renderSheet(size: SheetSize, items: SheetItem[]) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(size.width * sheetDpi);
  canvas.height = Math.round(size.length * sheetDpi);
  const context = canvas.getContext('2d');
  if (!context) throw new Error('This browser could not allocate the sheet.');
  context.imageSmoothingQuality = 'high';
  try {
    for (const item of items) {
      context.save();
      context.translate((item.x + (item.rotated ? item.height : 0)) * sheetDpi, item.y * sheetDpi);
      if (item.rotated) context.rotate(Math.PI / 2);
      context.drawImage(item.image, 0, 0, item.width * sheetDpi, item.height * sheetDpi);
      context.restore();
    }
    const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob((result) => {
      if (result) resolve(result);
      else reject(new Error('This browser could not export a sheet this large.'));
    }, 'image/png'));
    return pngWithPrintResolution(new Uint8Array(await blob.arrayBuffer()));
  } finally {
    canvas.width = 1;
    canvas.height = 1;
  }
}

export async function renderSetupTestSheet(size: SheetSize) {
  const sample = document.createElement('canvas');
  sample.width = 600;
  sample.height = 300;
  const context = sample.getContext('2d');
  if (!context) throw new Error('This browser could not make the test artwork.');
  context.fillStyle = '#244c9a';
  context.fillRect(0, 0, sample.width, sample.height);
  context.fillStyle = '#fff';
  context.font = 'bold 64px sans-serif';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText('SETUP TEST', 300, 150);
  const image = new Image();
  image.src = sample.toDataURL('image/png');
  await image.decode();
  return renderSheet(size, [{ id: 'setup-test', name: 'Setup test', image, x: 0.5, y: 0.5, width: 2, height: 1, rotated: false }]);
}
