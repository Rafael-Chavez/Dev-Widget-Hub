export const gangSheetTitleLimit = 80;
export const minGangSheetTitleFontSize = 16;
export const maxGangSheetTitleFontSize = 72;
export const minGangSheetEmbedHeight = 600;
export const maxGangSheetEmbedHeight = 1800;
export const minGangSheetLogoSize = 24;
export const maxGangSheetLogoSize = 128;
export const gangSheetAlignments = ['Left', 'Center', 'Right'] as const;
type GangSheetAlignment = typeof gangSheetAlignments[number];
const logoLengthLimit = 12_000;

export const defaultGangSheetBranding = {
  title: 'Gang Sheet Builder',
  titleFontSize: null as number | null,
  titleAlignment: 'Left' as GangSheetAlignment,
  background: '#f0f4fb',
  cartButtonBackground: '#166534',
  cartButtonText: null as string | null,
  logo: '',
  logoSize: 64,
  logoAlignment: 'Left' as GangSheetAlignment,
  embedHeight: 1000,
};

export type GangSheetBranding = typeof defaultGangSheetBranding;

function isLogo(source: unknown): source is string {
  return typeof source === 'string' && source.length <= logoLengthLimit &&
    /^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(source);
}

function isHexColor(value: unknown): value is string {
  return typeof value === 'string' && /^#[\da-f]{6}$/i.test(value);
}

export function normalizeGangSheetBranding(input: unknown): GangSheetBranding {
  if (!input || typeof input !== 'object') return defaultGangSheetBranding;
  const { title, titleFontSize, titleAlignment, background, cartButtonBackground, cartButtonText,
    logo, logoSize, logoAlignment, embedHeight } = input as Partial<GangSheetBranding>;
  return {
    title: (typeof title === 'string' && title.trim().slice(0, gangSheetTitleLimit)) || defaultGangSheetBranding.title,
    titleFontSize: typeof titleFontSize === 'number' && Number.isInteger(titleFontSize) &&
      titleFontSize >= minGangSheetTitleFontSize && titleFontSize <= maxGangSheetTitleFontSize ? titleFontSize : defaultGangSheetBranding.titleFontSize,
    titleAlignment: titleAlignment && gangSheetAlignments.includes(titleAlignment) ? titleAlignment : defaultGangSheetBranding.titleAlignment,
    background: isHexColor(background) ? background : defaultGangSheetBranding.background,
    cartButtonBackground: isHexColor(cartButtonBackground) ? cartButtonBackground : defaultGangSheetBranding.cartButtonBackground,
    cartButtonText: isHexColor(cartButtonText) ? cartButtonText : defaultGangSheetBranding.cartButtonText,
    logo: isLogo(logo) ? logo : '',
    logoSize: typeof logoSize === 'number' && Number.isInteger(logoSize) &&
      logoSize >= minGangSheetLogoSize && logoSize <= maxGangSheetLogoSize ? logoSize : defaultGangSheetBranding.logoSize,
    logoAlignment: logoAlignment && gangSheetAlignments.includes(logoAlignment) ? logoAlignment : defaultGangSheetBranding.logoAlignment,
    embedHeight: typeof embedHeight === 'number' && Number.isInteger(embedHeight) &&
      embedHeight >= minGangSheetEmbedHeight && embedHeight <= maxGangSheetEmbedHeight ? embedHeight : defaultGangSheetBranding.embedHeight,
  };
}

export function gangSheetBrandingFragment(branding: GangSheetBranding) {
  const { title, titleFontSize, titleAlignment, background, cartButtonBackground, cartButtonText,
    logo, logoSize, logoAlignment } = normalizeGangSheetBranding(branding);
  const params = new URLSearchParams();
  if (title !== defaultGangSheetBranding.title) params.set('name', title);
  if (titleFontSize !== null) params.set('titleFontSize', String(titleFontSize));
  if (titleAlignment !== defaultGangSheetBranding.titleAlignment) params.set('titleAlignment', titleAlignment);
  if (background !== defaultGangSheetBranding.background) params.set('background', background);
  if (cartButtonBackground !== defaultGangSheetBranding.cartButtonBackground) params.set('cartBg', cartButtonBackground);
  if (cartButtonText) params.set('cartText', cartButtonText);
  if (logo) params.set('logo', logo);
  if (logoSize !== defaultGangSheetBranding.logoSize) params.set('logoSize', String(logoSize));
  if (logoAlignment !== defaultGangSheetBranding.logoAlignment) params.set('logoAlignment', logoAlignment);
  return params.toString();
}

export function readGangSheetBrandingFragment(hash: string): GangSheetBranding {
  const params = new URLSearchParams(hash.slice(1));
  return normalizeGangSheetBranding({
    title: params.get('name'), background: params.get('background'), logo: params.get('logo'),
    cartButtonBackground: params.get('cartBg'), cartButtonText: params.get('cartText'),
    titleFontSize: Number(params.get('titleFontSize')), titleAlignment: params.get('titleAlignment'),
    logoSize: Number(params.get('logoSize')), logoAlignment: params.get('logoAlignment'),
  });
}

export function gangSheetContrastColor(background: string) {
  const channels = [1, 3, 5].map(offset => {
    const channel = parseInt(background.slice(offset, offset + 2), 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  const luminance = 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
  return luminance > 0.179 ? '#000000' : '#ffffff';
}

export async function prepareGangSheetLogo(file: File) {
  if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024) {
    throw new Error('Choose a PNG, JPEG, or WebP up to 5 MB.');
  }
  const source = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = source;
    await image.decode().catch(() => { throw new Error('Could not open this logo. Choose a readable PNG, JPEG, or WebP.'); });
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    if (context) {
      for (const maxEdge of [256, 192, 144, 96, 64]) {
        const scale = Math.min(1, maxEdge / Math.max(image.naturalWidth, image.naturalHeight));
        canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
        canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        const logo = canvas.toDataURL('image/webp', 0.8);
        if (isLogo(logo)) return logo;
      }
    }
    throw new Error('Could not prepare this logo for the embed. Try a smaller image.');
  } finally {
    URL.revokeObjectURL(source);
  }
}
