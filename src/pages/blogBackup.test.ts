import { createBlogBackup, parseBlogBackup } from './blogBackup';
import { demoBlog, readLegacyBlogDrafts, restoreBlogDrafts, saveBlogDraft } from './blogDrafts';

beforeEach(() => localStorage.clear());

test('round trips images, post state, order, categories, template, and stable IDs', () => {
  const blog = demoBlog();
  blog.template = 'night';
  blog.posts[0].cover = 'data:image/png;base64,aGVsbG8=';
  blog.posts[0].published = false;
  blog.posts[0].blocks.push({ id: 'photo', type: 'image', text: 'Sample alt text', url: 'data:image/webp;base64,d29ybGQ=' });
  expect(parseBlogBackup('\uFEFF' + createBlogBackup([blog]))).toEqual([blog]);
});

test('rejects malformed backups and duplicate draft or post IDs', () => {
  const blog = demoBlog();
  expect(() => parseBlogBackup('{')).toThrow('not valid JSON');
  expect(() => parseBlogBackup('{"format":"another-widget","version":1,"drafts":[]}')).toThrow('Choose a Dev Widget Hub Blog backup');
  expect(() => parseBlogBackup(createBlogBackup([blog]).replace('"version": 1', '"version": 2'))).toThrow('version is not supported');
  expect(() => parseBlogBackup(createBlogBackup([blog, blog]))).toThrow('invalid or duplicate draft');
  blog.posts[1].id = blog.posts[0].id;
  expect(() => parseBlogBackup(createBlogBackup([blog]))).toThrow('invalid or duplicate draft');
});

test('skips an existing browser-saved blog when restoring a backup', async () => {
  const existing = demoBlog();
  const incoming = demoBlog();
  await saveBlogDraft(existing);
  const oldCopy = { ...existing, title: 'Old title' };
  const drafts = parseBlogBackup(createBlogBackup([oldCopy, incoming]));
  expect(await restoreBlogDrafts(drafts)).toEqual({ imported: 1, skipped: 1 });
  expect(readLegacyBlogDrafts()).toEqual([incoming, existing]);
});
