import type { Blog, BlogBlock, BlogHeaderTextShadow, BlogPost } from './blogDrafts';
import { blogHeaderFontFamilies, blogHeaderTextShadows, blogTemplates, defaultBlogPageSize, defaultBlogShadowColor, isBlogTextColor, orderedBlogPosts } from './blogDrafts';
import { blogEmbedStyles } from './blogEmbedStyles';
import { initBlogReader } from './blogReader';
import { isBlogImageUpload } from './blogImages';

const readingWordsPerMinute = 200;
const wordSegmenter = typeof Intl.Segmenter === 'function'
  ? new Intl.Segmenter(undefined, { granularity: 'word' })
  : undefined;

function escapeHtml(value: string) {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

export function blogHttpUrl(value: string) {
  try {
    const url = new URL(value.trim());
    if ((url.protocol === 'https:' || url.protocol === 'http:') && !url.username && !url.password) return url.href;
  } catch {
    // A block with an incomplete URL can still be edited.
  }
  return '';
}

function photo(url: string, alt: string, cssClass = '') {
  const src = isBlogImageUpload(url) ? url : blogHttpUrl(url);
  return src ? `<img class="${cssClass}" src="${escapeHtml(src)}" alt="${escapeHtml(alt)}" loading="lazy" decoding="async" referrerpolicy="no-referrer">` : '';
}

function articleBlock({ type, text, url }: BlogBlock) {
  const body = escapeHtml(text.trim());
  switch (type) {
    case 'image': return photo(url, text);
    case 'link': {
      const href = blogHttpUrl(url);
      return href && body ? `<p><a href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer">${body}</a></p>` : '';
    }
    case 'heading': return body ? `<h3>${body}</h3>` : '';
    case 'quote': return body ? `<blockquote>${body}</blockquote>` : '';
    case 'list': {
      const items = body.split('\n').map((line) => line.trim()).filter(Boolean);
      return items.length ? '<ul>' + items.map((item) => `<li>${item}</li>`).join('') + '</ul>' : '';
    }
    default: return body ? `<p>${body.replace(/\n/g, '<br>')}</p>` : '';
  }
}

function readingMinutes(text: string) {
  const words = wordSegmenter
    ? Array.from(wordSegmenter.segment(text)).filter(({ isWordLike }) => isWordLike).length
    : (text.match(/\S+/g)?.length ?? 0);
  return Math.ceil(words / readingWordsPerMinute);
}

function parsePostDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;
  const date = new Date(value + 'T00:00:00Z');
  return Number.isNaN(date.valueOf()) ? undefined : date;
}

function postMetadata(post: BlogPost, blog: Blog, date: Date | undefined, minutes: number) {
  const dateText = blog.showDate !== false && date
    ? `<time datetime="${escapeHtml(post.date)}">${date.toLocaleDateString('en-US', { timeZone: 'UTC', dateStyle: 'medium' })}</time>` : '';
  const author = blog.showAuthor !== false && post.author.trim() ? '<span>' + escapeHtml(post.author.trim()) + '</span>' : '';
  const estimate = minutes ? '<span>' + minutes + ' min read</span>' : '';
  return dateText || author || estimate ? '<div class="dwh-blog-meta">' + dateText + author + estimate + '</div>' : '';
}

function rgba(hex: string, alpha: number) {
  const channels = [1, 3, 5].map((index) => parseInt(hex.slice(index, index + 2), 16));
  return `rgba(${channels.join(', ')}, ${alpha})`;
}

function outlineColor(color: string | undefined, opacity: number | undefined, accent: string) {
  const custom = isBlogTextColor(color) ? color : undefined;
  return opacity === undefined ? custom : rgba(custom ?? accent, opacity / 100);
}

function textShadow(preset: BlogHeaderTextShadow, overrides: {
  color?: string; blur?: number; offsetX?: number; offsetY?: number; opacity?: number;
}) {
  if (preset === 'none') return 'none';
  const { color, blur, offsetX, offsetY, opacity } = overrides;
  const hex = isBlogTextColor(color) ? color : defaultBlogShadowColor;
  const defaults = blogHeaderTextShadows[preset];
  const horizontal = offsetX === undefined ? '0' : `${offsetX}px`;
  const alpha = opacity === undefined ? defaults.opacity : opacity / 100;
  return `${horizontal} ${offsetY ?? defaults.offsetY}px ${blur ?? defaults.blur}px ${rgba(hex, alpha)}`;
}

export function blogEmbed(blog: Blog, { preview = false, includeDrafts = false } = {}) {
  const title = escapeHtml(blog.title.trim() || 'Blog');
  const introduction = blog.showIntroduction !== false ? escapeHtml(blog.description.trim()) : '';
  const headerContent = (blog.showTitle !== false ? `<h2>${title}</h2>` : '') +
    (introduction ? `<p>${introduction}</p>` : '');
  const { accent } = blogTemplates[blog.template];
  const titleOutlineColor = outlineColor(blog.titleOutlineColor, blog.titleOutlineOpacity, accent);
  const introOutlineColor = outlineColor(blog.introductionOutlineColor, blog.introductionOutlineOpacity, accent);
  const headerStyles = [
    blog.titleFontSize && `--dwh-blog-title-size:${blog.titleFontSize}px`,
    blog.introductionFontSize && `--dwh-blog-introduction-size:${blog.introductionFontSize}px`,
    blog.titleFontWeight && `--dwh-blog-title-weight:${blog.titleFontWeight}`,
    blog.introductionFontWeight && `--dwh-blog-introduction-weight:${blog.introductionFontWeight}`,
    blog.titleFontStyle && `--dwh-blog-title-font-style:${blog.titleFontStyle}`,
    blog.introductionFontStyle && `--dwh-blog-introduction-font-style:${blog.introductionFontStyle}`,
    blog.titleFontFamily && `--dwh-blog-title-family:${blogHeaderFontFamilies[blog.titleFontFamily].stack}`,
    blog.introductionFontFamily && `--dwh-blog-introduction-family:${blogHeaderFontFamilies[blog.introductionFontFamily].stack}`,
    blog.titleLineHeight && `--dwh-blog-title-line-height:${blog.titleLineHeight}`,
    blog.introductionLineHeight && `--dwh-blog-introduction-line-height:${blog.introductionLineHeight}`,
    blog.titleLetterSpacing !== undefined && `--dwh-blog-title-letter-spacing:${blog.titleLetterSpacing}em`,
    blog.introductionLetterSpacing !== undefined && `--dwh-blog-introduction-letter-spacing:${blog.introductionLetterSpacing}em`,
    blog.titleTextTransform && `--dwh-blog-title-transform:${blog.titleTextTransform}`,
    blog.introductionTextTransform && `--dwh-blog-introduction-transform:${blog.introductionTextTransform}`,
    blog.titleTextDecoration && `--dwh-blog-title-decoration:${blog.titleTextDecoration}`,
    blog.introductionTextDecoration && `--dwh-blog-introduction-decoration:${blog.introductionTextDecoration}`,
    blog.titleTextShadow && `--dwh-blog-title-shadow:${textShadow(blog.titleTextShadow, {
      color: blog.titleShadowColor, blur: blog.titleShadowBlur, offsetX: blog.titleShadowOffsetX, offsetY: blog.titleShadowOffsetY,
      opacity: blog.titleShadowOpacity,
    })}`,
    blog.introductionTextShadow && `--dwh-blog-introduction-shadow:${textShadow(blog.introductionTextShadow, {
      color: blog.introductionShadowColor, blur: blog.introductionShadowBlur,
      offsetX: blog.introductionShadowOffsetX, offsetY: blog.introductionShadowOffsetY,
      opacity: blog.introductionShadowOpacity,
    })}`,
    blog.titleTextOutline !== undefined && `--dwh-blog-title-outline:${blog.titleTextOutline}px`,
    blog.introductionTextOutline !== undefined && `--dwh-blog-introduction-outline:${blog.introductionTextOutline}px`,
    titleOutlineColor && `--dwh-blog-title-outline-color:${titleOutlineColor}`,
    introOutlineColor && `--dwh-blog-introduction-outline-color:${introOutlineColor}`,
    isBlogTextColor(blog.titleColor) && `--dwh-blog-title-color:${blog.titleColor}`,
    isBlogTextColor(blog.introductionColor) && `--dwh-blog-introduction-color:${blog.introductionColor}`,
  ].filter(Boolean).join(';');
  const posts = orderedBlogPosts(blog).filter((post) => post.published || (preview && includeDrafts));
  const featured = posts.find((post) => post.id === blog.featuredId);
  const usedCategories = new Set(posts.map(({ categoryId }) => categoryId));
  const categories = blog.categories.filter(({ id, name }) => name.trim() && usedCategories.has(id));
  const filters = blog.showCategoryFilters !== false && categories.length ? `<div class="dwh-blog-filters" role="group" aria-label="Filter articles">
    <button type="button" data-category-filter="" aria-pressed="true">All posts</button>
    ${categories.map(({ id, name }) => `<button type="button" aria-pressed="false" data-category-filter="${escapeHtml(id)}">${escapeHtml(name.trim())}</button>`).join('')}
  </div>` : '';
  const cards = posts.map((post) => {
    const id = escapeHtml('blog-' + blog.id + '-' + post.id);
    const name = escapeHtml(post.title.trim() || 'Untitled post');
    const category = blog.showCardCategoryLabels !== false
      ? escapeHtml(categories.find(({ id: categoryId }) => categoryId === post.categoryId)?.name.trim() ?? '')
      : '';
    const featuredLabel = post === featured && blog.showFeaturedBadge !== false ? 'Featured' : '';
    const headingLabel = [featuredLabel, category, !post.published ? 'Draft' : ''].filter(Boolean).join(' · ');
    const showCardCover = blog.showCardCoverImages !== false;
    const cover = photo(post.cover, post.alt, showCardCover ? 'dwh-blog-media' : '');
    const cardImage = showCardCover ? cover : '';
    const blocks = post.blocks.map((block) => ({ type: block.type, text: block.text, markup: articleBlock(block) }));
    const minutes = blog.showReadingTime
      ? readingMinutes(blocks.filter(({ markup, type }) => markup && type !== 'image').map(({ text }) => text).join(' '))
      : 0;
    const date = parsePostDate(post.date);
    const sortDate = blog.showSort && date ? ` data-post-date="${escapeHtml(post.date)}"` : '';
    const meta = postMetadata(post, blog, date, minutes);
    return `<article class="dwh-blog-post${post === featured ? ' is-featured' : ''}" id="${id}" data-post data-category="${escapeHtml(post.categoryId)}"${sortDate}>
      <a class="dwh-blog-card${cardImage ? ' has-photo' : ''}" href="#${id}">
        ${cardImage}
        <div class="dwh-blog-copy">
          ${headingLabel ? `<span class="dwh-blog-kicker">${headingLabel}</span>` : ''}
          <h3>${name}</h3>
          ${blog.showCardExcerpts !== false && post.excerpt.trim() ? `<p>${escapeHtml(post.excerpt.trim())}</p>` : ''}
          ${meta}
        </div>
      </a>
      <template>
        <h2 tabindex="-1">${name}</h2>
        ${meta}
        ${cover ? `<template data-article-cover>${cardImage ? '' : cover}</template>` : ''}
        ${blocks.map(({ markup }) => markup).join('')}
      </template>
    </article>`;
  }).join('\n');

  return `<!-- Dev Widget Hub Blog -->
<style>${blogEmbedStyles}</style>
<section class="dwh-blog" data-theme="${escapeHtml(blog.template)}" aria-label="${title}" tabindex="-1">
  ${headerContent ? `<header class="dwh-blog-header" data-alignment="${escapeHtml(blog.headerAlignment ?? 'left')}"${headerStyles ? ` style="${escapeHtml(headerStyles)}"` : ''}>${headerContent}</header>` : ''}
  ${blog.showSearch ? `<div class="dwh-blog-search">
    <label>Search posts <input data-post-search type="search" placeholder="Search titles and articles"></label>
    <p data-search-status role="status"></p>
  </div>` : ''}
  ${blog.showSort ? '<label class="dwh-blog-sort">Sort posts <select data-post-sort autocomplete="off">' +
    '<option value="default">Default order</option><option value="newest">Newest</option>' +
    '<option value="oldest">Oldest</option></select></label>' : ''}
  ${filters}
  <div class="dwh-blog-grid">${cards}</div>
  <p data-empty${posts.length ? ' hidden' : ''}>No articles to display.</p>
  ${blog.showLoadMore ? '<div class="dwh-blog-pagination"><p data-pagination-status role="status"></p>' +
    '<button type="button" data-load-more="' + (blog.postsPerPage ?? defaultBlogPageSize) + '" hidden>Load more</button></div>' : ''}
  <dialog>
    <div class="dwh-blog-reader-tools">
      <form method="dialog"><button type="submit">Back to posts</button></form>
      <button type="button" data-share${preview ? ' hidden' : ''}>Copy article link</button>
      <span role="status"></span>
      <input readonly hidden data-share-url aria-label="Article link">
    </div>
    <article class="dwh-blog-article" data-article-body></article>
  </dialog>
</section>
<script>(${initBlogReader.toString()})(document.currentScript.previousElementSibling, ${preview});</script>`;
}

export function blogPreviewDocument(blog: Blog, includeDrafts: boolean) {
  return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<style>body{margin:0}</style></head><body>' + blogEmbed(blog, { preview: true, includeDrafts }) + '</body></html>';
}
