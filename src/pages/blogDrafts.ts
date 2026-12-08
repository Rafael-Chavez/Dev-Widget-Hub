import { createImageDraftStore, imageDraftNameLimit } from './imageDraftStore';

export const blogTemplates = {
  field: { name: 'Field Notes', description: 'Featured story and list', ink: '#14251e', muted: '#465b50', accent: '#285d49' },
  studio: { name: 'Studio Journal', description: 'Photo-first grid', ink: '#30243e', muted: '#605268', accent: '#703c68' },
  night: { name: 'Night Edition', description: 'Dark image-overlay cards', ink: '#f4f5ff', muted: '#bac5dc', accent: '#bed1fb' },
  brief: { name: 'Business Brief', description: 'Clean, date-led grid', ink: '#182841', muted: '#455771', accent: '#224d94' },
} as const;

export const blockTypes = {
  paragraph: 'Text', heading: 'Heading', list: 'Bulleted list', quote: 'Quote', image: 'Image', link: 'Link',
} as const;

export type BlogTemplate = keyof typeof blogTemplates;
export const defaultBlogPageSize = 6;
export const maxBlogPageSize = 24;
export const blogHeaderAlignments = ['left', 'center', 'right'] as const;
export type BlogHeaderAlignment = typeof blogHeaderAlignments[number];
export const blogTitleFontSizes = Array.from({ length: 19 }, (_, index) => 24 + index * 4);
export const blogIntroductionFontSizes = Array.from({ length: 21 }, (_, index) => 12 + index);
export const blogHeaderFontWeights = [
  { value: 300, label: 'Light' },
  { value: 400, label: 'Regular' },
  { value: 500, label: 'Medium' },
  { value: 600, label: 'Semibold' },
  { value: 700, label: 'Bold' },
  { value: 800, label: 'Extra bold' },
] as const;
export const blogHeaderFontFamilies = {
  system: { label: 'System sans', stack: 'system-ui,sans-serif' },
  arial: { label: 'Arial', stack: 'Arial,Helvetica,sans-serif' },
  verdana: { label: 'Verdana', stack: 'Verdana,Geneva,sans-serif' },
  georgia: { label: 'Georgia', stack: 'Georgia,serif' },
  times: { label: 'Times New Roman', stack: "'Times New Roman',Times,serif" },
  courier: { label: 'Courier New', stack: "'Courier New',Courier,monospace" },
} as const;
export type BlogHeaderFontFamily = keyof typeof blogHeaderFontFamilies;
export const blogHeaderLineHeights = Array.from({ length: 11 }, (_, index) => (index + 10) / 10);
export const blogHeaderLetterSpacings = Array.from({ length: 16 }, (_, index) => (index - 5) / 100);
export const blogHeaderTextTransforms = [
  { value: 'none', label: 'Original case' },
  { value: 'uppercase', label: 'Uppercase' },
  { value: 'lowercase', label: 'Lowercase' },
  { value: 'capitalize', label: 'Capitalize each word' },
] as const;
export type BlogHeaderTextTransform = typeof blogHeaderTextTransforms[number]['value'];
export const blogHeaderTextDecorations = [
  { value: 'none', label: 'None' },
  { value: 'underline', label: 'Underline' },
  { value: 'overline', label: 'Overline' },
  { value: 'line-through', label: 'Strikethrough' },
] as const;
export type BlogHeaderTextDecoration = typeof blogHeaderTextDecorations[number]['value'];
export const blogHeaderFontStyles = [
  { value: 'normal', label: 'Normal' },
  { value: 'italic', label: 'Italic' },
] as const;
export type BlogHeaderFontStyle = typeof blogHeaderFontStyles[number]['value'];
export const blogHeaderTextShadows = {
  none: { label: 'None' },
  subtle: { label: 'Subtle', offsetY: 1, blur: 2, opacity: 0.25 },
  medium: { label: 'Medium', offsetY: 2, blur: 4, opacity: 0.4 },
  strong: { label: 'Strong', offsetY: 3, blur: 6, opacity: 0.55 },
} as const;
export const blogShadowBlurOptions = Array.from({ length: 21 }, (_, blur) => blur);
export const blogShadowOffsetOptions = Array.from({ length: 41 }, (_, index) => index - 20);
export const blogOpacityOptions = Array.from({ length: 21 }, (_, index) => index * 5);
export const defaultBlogShadowColor = '#000000';
export type BlogHeaderTextShadow = keyof typeof blogHeaderTextShadows;
export const blogHeaderTextOutlines = [
  { value: 0, label: 'None' },
  { value: 0.5, label: 'Thin' },
  { value: 1, label: 'Medium' },
  { value: 1.5, label: 'Thick' },
] as const;
export type BlockType = keyof typeof blockTypes;
export type BlogBlock = { id: string; type: BlockType; text: string; url: string };
export type BlogCategory = { id: string; name: string };
export type BlogPost = {
  id: string; title: string; excerpt: string; author: string; date: string;
  cover: string; alt: string; categoryId: string; published: boolean; blocks: BlogBlock[];
};
export type Blog = {
  id: string; title: string; description: string; template: BlogTemplate;
  featuredId: string; categories: BlogCategory[]; posts: BlogPost[];
  showTitle?: boolean;
  showIntroduction?: boolean;
  headerAlignment?: BlogHeaderAlignment;
  titleFontSize?: number;
  introductionFontSize?: number;
  titleFontWeight?: number;
  introductionFontWeight?: number;
  titleFontFamily?: BlogHeaderFontFamily;
  introductionFontFamily?: BlogHeaderFontFamily;
  titleLineHeight?: number;
  introductionLineHeight?: number;
  titleLetterSpacing?: number;
  introductionLetterSpacing?: number;
  titleTextTransform?: BlogHeaderTextTransform;
  introductionTextTransform?: BlogHeaderTextTransform;
  titleTextDecoration?: BlogHeaderTextDecoration;
  introductionTextDecoration?: BlogHeaderTextDecoration;
  titleFontStyle?: BlogHeaderFontStyle;
  introductionFontStyle?: BlogHeaderFontStyle;
  titleTextShadow?: BlogHeaderTextShadow;
  introductionTextShadow?: BlogHeaderTextShadow;
  titleShadowColor?: string;
  introductionShadowColor?: string;
  titleShadowBlur?: number;
  introductionShadowBlur?: number;
  titleShadowOffsetX?: number;
  titleShadowOffsetY?: number;
  introductionShadowOffsetX?: number;
  introductionShadowOffsetY?: number;
  titleShadowOpacity?: number;
  introductionShadowOpacity?: number;
  titleTextOutline?: number;
  introductionTextOutline?: number;
  titleOutlineColor?: string;
  introductionOutlineColor?: string;
  titleOutlineOpacity?: number;
  introductionOutlineOpacity?: number;
  titleColor?: string;
  introductionColor?: string;
  postOrder?: 'manual';
  showSearch?: boolean;
  showSort?: boolean;
  showReadingTime?: boolean;
  showAuthor?: boolean;
  showDate?: boolean;
  showCardCoverImages?: boolean;
  showCardExcerpts?: boolean;
  showCardCategoryLabels?: boolean;
  showCategoryFilters?: boolean;
  showFeaturedBadge?: boolean;
  showLoadMore?: boolean;
  postsPerPage?: number;
};

export function orderedBlogPosts(blog: Blog) {
  if (blog.postOrder === 'manual') return blog.posts;
  const featured = blog.posts.find(({ id }) => id === blog.featuredId);
  const rest = blog.posts.filter((post) => post !== featured).sort((first, second) => second.date.localeCompare(first.date));
  return featured ? [featured, ...rest] : rest;
}

const draftKey = 'decostudio:blog-drafts:v1';
const blogDraftStore = createImageDraftStore<Blog>('decostudio-blog-drafts');

export function blogId() {
  return globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2);
}

export function newBlock(type: BlockType): BlogBlock {
  return { id: blogId(), type, text: '', url: '' };
}

export function newPost(): BlogPost {
  return {
    id: blogId(), title: '', excerpt: '', author: '', date: '', cover: '', alt: '',
    categoryId: '', published: false, blocks: [newBlock('paragraph')],
  };
}

export function newBlog(): Blog {
  return { id: blogId(), title: 'New blog', description: '', template: 'field', featuredId: '', categories: [], posts: [] };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function isId(value: unknown) {
  return typeof value === 'string' && /^[\w-]{1,80}$/.test(value);
}

function hasStrings(record: Record<string, unknown>, keys: string[]) {
  return keys.every((key) => typeof record[key] === 'string');
}

function isBlock(value: unknown) {
  return isRecord(value) && isId(value.id) && typeof value.type === 'string' &&
    Object.prototype.hasOwnProperty.call(blockTypes, value.type) && hasStrings(value, ['text', 'url']);
}

function isPost(value: unknown) {
  return isRecord(value) && isId(value.id) && typeof value.published === 'boolean' &&
    hasStrings(value, ['title', 'excerpt', 'author', 'date', 'cover', 'alt', 'categoryId']) &&
    Array.isArray(value.blocks) && value.blocks.every(isBlock);
}

export function isBlogTextColor(value: unknown): value is string {
  return typeof value === 'string' && /^#[\da-f]{6}$/i.test(value);
}

function isBlogHeaderFontFamily(value: unknown): value is BlogHeaderFontFamily {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(blogHeaderFontFamilies, value);
}

export function isBlog(value: unknown): value is Blog {
  return isRecord(value) && isId(value.id) && hasStrings(value, ['title', 'description', 'featuredId']) &&
    typeof value.template === 'string' && Object.prototype.hasOwnProperty.call(blogTemplates, value.template) &&
    (value.showTitle === undefined || typeof value.showTitle === 'boolean') &&
    (value.showIntroduction === undefined || typeof value.showIntroduction === 'boolean') &&
    (value.headerAlignment === undefined || blogHeaderAlignments.some((alignment) => alignment === value.headerAlignment)) &&
    (value.titleFontSize === undefined || blogTitleFontSizes.some((size) => size === value.titleFontSize)) &&
    (value.introductionFontSize === undefined || blogIntroductionFontSizes.some((size) => size === value.introductionFontSize)) &&
    (value.titleFontWeight === undefined || blogHeaderFontWeights.some(({ value: weight }) => weight === value.titleFontWeight)) &&
    (value.introductionFontWeight === undefined || blogHeaderFontWeights.some(({ value: weight }) => weight === value.introductionFontWeight)) &&
    (value.titleFontFamily === undefined || isBlogHeaderFontFamily(value.titleFontFamily)) &&
    (value.introductionFontFamily === undefined || isBlogHeaderFontFamily(value.introductionFontFamily)) &&
    (value.titleLineHeight === undefined || blogHeaderLineHeights.some((height) => height === value.titleLineHeight)) &&
    (value.introductionLineHeight === undefined || blogHeaderLineHeights.some((height) => height === value.introductionLineHeight)) &&
    (value.titleLetterSpacing === undefined || blogHeaderLetterSpacings.some((spacing) => spacing === value.titleLetterSpacing)) &&
    (value.introductionLetterSpacing === undefined || blogHeaderLetterSpacings.some((spacing) => spacing === value.introductionLetterSpacing)) &&
    (value.titleTextTransform === undefined || blogHeaderTextTransforms.some((option) => option.value === value.titleTextTransform)) &&
    (value.introductionTextTransform === undefined || blogHeaderTextTransforms.some((option) => option.value === value.introductionTextTransform)) &&
    (value.titleTextDecoration === undefined || blogHeaderTextDecorations.some((option) => option.value === value.titleTextDecoration)) &&
    (value.introductionTextDecoration === undefined || blogHeaderTextDecorations.some((option) => option.value === value.introductionTextDecoration)) &&
    (value.titleFontStyle === undefined || blogHeaderFontStyles.some((option) => option.value === value.titleFontStyle)) &&
    (value.introductionFontStyle === undefined || blogHeaderFontStyles.some((option) => option.value === value.introductionFontStyle)) &&
    (value.titleTextShadow === undefined || (typeof value.titleTextShadow === 'string' &&
      Object.prototype.hasOwnProperty.call(blogHeaderTextShadows, value.titleTextShadow))) &&
    (value.introductionTextShadow === undefined || (typeof value.introductionTextShadow === 'string' &&
      Object.prototype.hasOwnProperty.call(blogHeaderTextShadows, value.introductionTextShadow))) &&
    (value.titleTextOutline === undefined || blogHeaderTextOutlines.some((option) => option.value === value.titleTextOutline)) &&
    (value.introductionTextOutline === undefined || blogHeaderTextOutlines.some((option) => option.value === value.introductionTextOutline)) &&
    (value.titleOutlineColor === undefined || isBlogTextColor(value.titleOutlineColor)) &&
    (value.introductionOutlineColor === undefined || isBlogTextColor(value.introductionOutlineColor)) &&
    (value.titleOutlineOpacity === undefined || blogOpacityOptions.some((opacity) => opacity === value.titleOutlineOpacity)) &&
    (value.introductionOutlineOpacity === undefined || blogOpacityOptions.some((opacity) => opacity === value.introductionOutlineOpacity)) &&
    (value.titleShadowColor === undefined || isBlogTextColor(value.titleShadowColor)) &&
    (value.introductionShadowColor === undefined || isBlogTextColor(value.introductionShadowColor)) &&
    (value.titleShadowBlur === undefined || blogShadowBlurOptions.some((blur) => blur === value.titleShadowBlur)) &&
    (value.introductionShadowBlur === undefined || blogShadowBlurOptions.some((blur) => blur === value.introductionShadowBlur)) &&
    (value.titleShadowOffsetX === undefined || blogShadowOffsetOptions.some((offset) => offset === value.titleShadowOffsetX)) &&
    (value.titleShadowOffsetY === undefined || blogShadowOffsetOptions.some((offset) => offset === value.titleShadowOffsetY)) &&
    (value.introductionShadowOffsetX === undefined || blogShadowOffsetOptions.some((offset) => offset === value.introductionShadowOffsetX)) &&
    (value.introductionShadowOffsetY === undefined || blogShadowOffsetOptions.some((offset) => offset === value.introductionShadowOffsetY)) &&
    (value.titleShadowOpacity === undefined || blogOpacityOptions.some((opacity) => opacity === value.titleShadowOpacity)) &&
    (value.introductionShadowOpacity === undefined || blogOpacityOptions.some((opacity) => opacity === value.introductionShadowOpacity)) &&
    (value.titleColor === undefined || isBlogTextColor(value.titleColor)) &&
    (value.introductionColor === undefined || isBlogTextColor(value.introductionColor)) &&
    (value.postOrder === undefined || value.postOrder === 'manual') &&
    (value.showSearch === undefined || typeof value.showSearch === 'boolean') &&
    (value.showSort === undefined || typeof value.showSort === 'boolean') &&
    (value.showReadingTime === undefined || typeof value.showReadingTime === 'boolean') &&
    (value.showAuthor === undefined || typeof value.showAuthor === 'boolean') &&
    (value.showDate === undefined || typeof value.showDate === 'boolean') &&
    (value.showCardCoverImages === undefined || typeof value.showCardCoverImages === 'boolean') &&
    (value.showCardExcerpts === undefined || typeof value.showCardExcerpts === 'boolean') &&
    (value.showCardCategoryLabels === undefined || typeof value.showCardCategoryLabels === 'boolean') &&
    (value.showCategoryFilters === undefined || typeof value.showCategoryFilters === 'boolean') &&
    (value.showFeaturedBadge === undefined || typeof value.showFeaturedBadge === 'boolean') &&
    (value.showLoadMore === undefined || typeof value.showLoadMore === 'boolean') &&
    (value.postsPerPage === undefined || (typeof value.postsPerPage === 'number' &&
      Number.isInteger(value.postsPerPage) && value.postsPerPage >= 1 && value.postsPerPage <= maxBlogPageSize)) &&
    Array.isArray(value.categories) && value.categories.every((category) =>
      isRecord(category) && isId(category.id) && typeof category.name === 'string') &&
    Array.isArray(value.posts) && value.posts.every(isPost);
}

export function readLegacyBlogDrafts(): Blog[] {
  try {
    const archive: unknown = JSON.parse(localStorage.getItem(draftKey) ?? '[]');
    return Array.isArray(archive) ? archive.filter(isBlog) : [];
  } catch {
    return [];
  }
}

export async function readBlogDrafts() {
  const legacy = readLegacyBlogDrafts();
  if (typeof indexedDB === 'undefined') return legacy;
  const stored = (await blogDraftStore.readAll()).sort((a, b) => b.info.updatedAt - a.info.updatedAt)
    .map(({ content }) => content).filter(isBlog);
  const ids = new Set(stored.map(({ id }) => id));
  return [...stored, ...legacy.filter(({ id }) => !ids.has(id))];
}

function blogDraftName(blog: Blog) {
  return blog.title.trim().slice(0, imageDraftNameLimit) || 'Untitled blog';
}

export async function saveBlogDraft(blog: Blog) {
  if (typeof indexedDB === 'undefined') {
    const drafts = [blog, ...readLegacyBlogDrafts().filter(({ id }) => id !== blog.id)];
    localStorage.setItem(draftKey, JSON.stringify(drafts));
    return;
  }
  await blogDraftStore.save(blogDraftName(blog), blog, blog.id);
}

export async function restoreBlogDrafts(drafts: Blog[]) {
  const legacy = readLegacyBlogDrafts();
  const legacyIds = new Set(legacy.map(({ id }) => id));
  const candidates = drafts.filter(({ id }) => !legacyIds.has(id));
  const skippedLegacy = drafts.length - candidates.length;

  if (typeof indexedDB === 'undefined') {
    if (candidates.length) localStorage.setItem(draftKey, JSON.stringify([...candidates, ...legacy]));
    return { imported: candidates.length, skipped: skippedLegacy };
  }

  const updatedAt = Date.now();
  const { imported, skipped } = await blogDraftStore.restore(candidates.map((blog) => ({
    info: { id: blog.id, name: blogDraftName(blog), updatedAt },
    content: blog,
  })));
  return { imported, skipped: skipped + skippedLegacy };
}

export function demoBlog(): Blog {
  const journal = blogId();
  const guides = blogId();
  const stories = [
    {
      title: 'A quieter way to spend a weekend', categoryId: journal, date: '2026-10-18',
      excerpt: 'A field guide to leaving space in your itinerary and making room for the things you didn’t plan.',
      photo: 'photo-1570060362230-62bc5605eca2', alt: 'Evergreens reflected in a mountain lake',
      body: 'The best part of a weekend away is often the hour you didn’t schedule. Pick one place you would like to see, then leave the rest of the day open. Take the longer road if it looks interesting.',
    },
    {
      title: 'The case for an afternoon at the library', categoryId: journal, date: '2026-10-10',
      excerpt: 'What a good public space can teach us about attention and getting unstuck.',
      photo: 'photo-1704098623946-2f273eeeead2', alt: 'A light-filled library with green plants',
      body: 'Walk past the shelves you normally visit. Open a book on a subject you know nothing about, and read three pages. You might leave with a question worth carrying for the rest of the week.',
    },
    {
      title: 'What to pack for a day outside', categoryId: guides, date: '2026-10-02',
      excerpt: 'A small, practical packing list for a day on the trail.',
      photo: 'photo-1632568157697-43efc82e4928', alt: 'A lake below a snow-covered mountain',
      body: 'Start with water, a layer you can take off, and a snack you will actually want to eat. Make room for a paper map or download one before you leave.',
    },
  ];
  const posts = stories.map(({ photo, body, ...story }) => ({
    ...newPost(), ...story, author: 'Alex Morgan', published: true,
    cover: 'https://images.unsplash.com/' + photo + '?auto=format&fit=crop&w=960&q=78',
    blocks: [{ ...newBlock('paragraph'), text: body }],
  }));
  return {
    ...newBlog(), title: 'The Weekend Edit',
    description: 'Small trips, good reads, and practical ideas for unhurried days.',
    categories: [{ id: journal, name: 'Journal' }, { id: guides, name: 'Guides' }],
    posts, featuredId: posts[0].id,
  };
}
