import { isBlog, type Blog } from './blogDrafts';

const format = 'decostudio.blog-drafts';
const version = 1;

export function createBlogBackup(drafts: Blog[]) {
  return JSON.stringify({ format, version, drafts }, null, 2);
}

function uniqueIds(items: { id: string }[]) {
  return new Set(items.map(({ id }) => id)).size === items.length;
}

function validBlogIds(blog: Blog) {
  const categories = new Set(blog.categories.map(({ id }) => id));
  return categories.size === blog.categories.length && uniqueIds(blog.posts) &&
    (!blog.featuredId || blog.posts.some(({ id }) => id === blog.featuredId)) &&
    blog.posts.every((post) => uniqueIds(post.blocks) && (!post.categoryId || categories.has(post.categoryId)));
}

export function parseBlogBackup(text: string): Blog[] {
  let raw: unknown;
  try {
    raw = JSON.parse(text.replace(/^\uFEFF/, ''));
  } catch {
    throw new Error('This file is not valid JSON. Choose a Blog backup.');
  }

  if (!raw || typeof raw !== 'object' || !('format' in raw) || raw.format !== format ||
      !('drafts' in raw) || !Array.isArray(raw.drafts)) {
    throw new Error('Choose a Dev Widget Hub Blog backup.');
  }
  if (!('version' in raw) || raw.version !== version) throw new Error('This Blog backup version is not supported.');

  const drafts: Blog[] = [];
  const ids = new Set<string>();
  for (const draft of raw.drafts as unknown[]) {
    if (!isBlog(draft) || ids.has(draft.id) || !validBlogIds(draft)) {
      throw new Error('This backup contains an invalid or duplicate draft. No drafts were imported.');
    }
    ids.add(draft.id);
    drafts.push(draft);
  }
  return drafts;
}
