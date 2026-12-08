import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { blogId, blogTemplates, blockTypes, demoBlog, newBlock, newBlog, newPost, orderedBlogPosts, readBlogDrafts, readLegacyBlogDrafts, restoreBlogDrafts, saveBlogDraft } from './blogDrafts';
import type { Blog, BlogBlock, BlogHeaderAlignment, BlogHeaderFontFamily, BlogHeaderFontStyle, BlogHeaderTextDecoration, BlogHeaderTextShadow, BlogHeaderTextTransform, BlogPost, BlogTemplate, BlockType } from './blogDrafts';
import { blogOpacityOptions, blogShadowBlurOptions, blogShadowOffsetOptions } from './blogDrafts';
import { blogHeaderAlignments, blogHeaderFontFamilies, blogHeaderFontStyles, blogHeaderFontWeights, blogHeaderLetterSpacings, blogHeaderLineHeights, blogHeaderTextDecorations, blogHeaderTextOutlines, blogHeaderTextShadows, blogHeaderTextTransforms, blogIntroductionFontSizes, blogTitleFontSizes, defaultBlogPageSize, defaultBlogShadowColor, maxBlogPageSize } from './blogDrafts';
import { blogEmbed, blogHttpUrl, blogPreviewDocument } from './blogEmbed';
import { blogImageAccept, isBlogImageUpload, readBlogImage } from './blogImages';
import { createBlogBackup, parseBlogBackup } from './blogBackup';
import './BlogWidgetPage.css';

const tabs = ['Posts', 'Categories', 'Design'] as const;
const pageSizes = Array.from({ length: maxBlogPageSize }, (_, index) => index + 1);
const postName = (post: BlogPost) => post.title.trim() || 'Untitled post';

type TrackUpload = (change: number) => void;

function BlogNumberSelect({ label, value, onChange, options = blogShadowOffsetOptions, suffix = ' px', defaultLabel = 'Preset default' }: {
  label: string; value?: number; onChange: (value: number | undefined) => void; options?: number[]; suffix?: string; defaultLabel?: string;
}) {
  return (
    <label>
      {label}
      <select value={value ?? ''} onChange={(e) => onChange(e.target.value === '' ? undefined : Number(e.target.value))}>
        <option value="">{defaultLabel}</option>
        {options.map((option) => <option key={option} value={option}>{option}{suffix}</option>)}
      </select>
    </label>
  );
}

function BlogTextColor({ label, color, defaultColor, onChange }: {
  label: string; color?: string; defaultColor: string; onChange: (color: string | undefined) => void;
}) {
  return (
    <div className="blog-color-field">
      <label>{label}
        <input type="color" value={color ?? defaultColor} onChange={(event) => onChange(event.target.value)} />
      </label>
      <button type="button" className="blog-button" disabled={color === undefined}
        aria-label={'Template default for ' + label.toLowerCase()} onClick={() => onChange(undefined)}>Template default</button>
    </div>
  );
}

function BlogImageField({ label, value, onChange, trackUpload }: {
  label: string; value: string; onChange: (source: string) => void; trackUpload: TrackUpload;
}) {
  const [message, setMessage] = useState('');
  const [pending, setPending] = useState(false);
  const active = useRef(false);
  const request = useRef(0);
  const uploaded = useMemo(() => isBlogImageUpload(value), [value]);

  const finish = useCallback(() => {
    if (active.current) {
      active.current = false;
      trackUpload(-1);
    }
  }, [trackUpload]);

  useEffect(() => () => {
    request.current++;
    finish();
  }, [finish]);

  function changeSource(source: string) {
    request.current++;
    finish();
    setPending(false);
    setMessage('');
    onChange(source);
  }

  async function upload(file: File) {
    const version = ++request.current;
    if (!active.current) {
      active.current = true;
      trackUpload(1);
    }
    setMessage('');
    setPending(true);
    try {
      const source = await readBlogImage(file);
      if (version === request.current) onChange(source);
    } catch (error) {
      if (version === request.current) setMessage(error instanceof Error ? error.message : 'Could not open this image.');
    } finally {
      if (version === request.current) {
        finish();
        setPending(false);
      }
    }
  }

  return (
    <div className="blog-image-field">
      <label>{label} URL
        <input type="url" value={uploaded ? '' : value} placeholder="https://example.com/image.jpg" onChange={(e) => changeSource(e.target.value)} />
      </label>
      {!uploaded && value.trim() && !blogHttpUrl(value) && <p className="blog-hint">Enter a full HTTP or HTTPS URL.</p>}
      <label>Upload {label.toLowerCase()}
        <input type="file" accept={blogImageAccept} onChange={(e) => {
          const file = e.currentTarget.files?.[0];
          e.currentTarget.value = '';
          if (file) void upload(file);
        }} />
      </label>
      {message && <p className="blog-error" role="alert">{message}</p>}
      {pending && <p className="blog-hint" role="status">Loading image…</p>}
      {uploaded && (
        <div className="blog-uploaded-image">
          <img src={value} alt="" />
          <p className="blog-hint">Image uploaded</p>
          <button className="blog-button" type="button" onClick={() => changeSource('')} aria-label={'Remove uploaded ' + label.toLowerCase()}>Remove</button>
        </div>
      )}
    </div>
  );
}

function BlockEditor({ block, index, onChange, onRemove, trackUpload, controls }: {
  block: BlogBlock; index: number; onChange: (update: Partial<BlogBlock>) => void;
  onRemove: () => void; trackUpload: TrackUpload; controls: ReactNode;
}) {
  const label = blockTypes[block.type];
  const urlBlock = block.type === 'image' || block.type === 'link';
  return (
    <fieldset className="blog-block">
      <legend>{label}</legend>
      <div className="blog-actions blog-block-tools">
        {controls}
        <button type="button" className="blog-button" onClick={onRemove} aria-label={`Remove block ${index + 1}`}>Remove</button>
      </div>
      {block.type === 'image' && <BlogImageField label="Image" value={block.url} onChange={(url) => onChange({ url })} trackUpload={trackUpload} />}
      {block.type === 'link' && (
        <label>{label} URL
          <input type="url" value={block.url} placeholder="https://example.com/…" onChange={(event) => onChange({ url: event.target.value })} />
        </label>
      )}
      {urlBlock || block.type === 'heading' ? (
        <label>{block.type === 'image' ? 'Alt text' : block.type === 'link' ? 'Link label' : 'Heading text'}
          <input value={block.text} onChange={(event) => onChange({ text: event.target.value })} />
        </label>
      ) : (
        <label>{block.type === 'list' ? 'List items, one per line' : label}
          <textarea rows={3} value={block.text} onChange={(event) => onChange({ text: event.target.value })} />
        </label>
      )}
      {block.type === 'link' && block.url.trim() && !blogHttpUrl(block.url) && <p className="blog-hint">Enter a full HTTP or HTTPS URL.</p>}
    </fieldset>
  );
}

function BlogReorderRows<Item extends { id: string }>({ items, kind, rowClass, describe, onReorder, children }: {
  items: Item[]; kind: 'block' | 'post' | 'category'; rowClass: string; describe: (item: Item) => string;
  onReorder: (sourceId: string, targetId: string) => void;
  children: (item: Item, index: number, controls: ReactNode) => ReactNode;
}) {
  const [drag, setDrag] = useState<{ sourceId: string; targetId?: string } | null>(null);
  const [announcement, setAnnouncement] = useState('');
  const sourceIndex = items.findIndex(({ id }) => id === drag?.sourceId);

  function move(from: number, to: number) {
    if (from < 0 || to < 0 || to >= items.length || from === to) return;
    const source = items[from];
    onReorder(source.id, items[to].id);
    setAnnouncement(`${describe(source)} moved to position ${to + 1} of ${items.length}.`);
  }

  return (
    <>
      {items.map((item, index) => (
        <div className={`blog-reorder-row ${rowClass}`} key={item.id}
          data-drop-edge={drag?.targetId === item.id ? (sourceIndex < index ? 'after' : 'before') : undefined}
          onDragOver={(event) => {
            if (!drag || sourceIndex < 0 || drag.sourceId === item.id) return;
            event.preventDefault();
            event.dataTransfer.dropEffect = 'move';
            if (drag.targetId !== item.id) setDrag({ ...drag, targetId: item.id });
          }}
          onDragLeave={(event) => {
            if (drag?.targetId === item.id && !(event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget))) {
              setDrag({ sourceId: drag.sourceId });
            }
          }}
          onDrop={(event) => {
            if (!drag || sourceIndex < 0 || drag.sourceId === item.id) return;
            event.preventDefault();
            move(sourceIndex, index);
            setDrag(null);
          }}>
          {children(item, index, <>
            {items.length > 1 && <span className={kind === 'block' ? 'blog-block-grip blog-reorder-grip' : 'blog-reorder-grip'}
              draggable aria-hidden="true" title={`Drag to reorder ${kind} ${index + 1}`}
              onDragStart={(event) => {
                event.dataTransfer.effectAllowed = 'move';
                event.dataTransfer.setData('application/x-decostudio-blog-item', item.id);
                setDrag({ sourceId: item.id });
              }} onDragEnd={() => setDrag(null)}>&#10303;</span>}
            <button type="button" className="blog-button" disabled={index === 0} onClick={() => move(index, index - 1)} aria-label={`Move ${kind} ${index + 1} up`}>Up</button>
            <button type="button" className="blog-button" disabled={index === items.length - 1} onClick={() => move(index, index + 1)} aria-label={`Move ${kind} ${index + 1} down`}>Down</button>
          </>)}
        </div>
      ))}
      <p className="sr-only" role="status">{announcement}</p>
    </>
  );
}

function reorderById<Item extends { id: string }>(items: Item[], sourceId: string, targetId: string) {
  const from = items.findIndex(({ id }) => id === sourceId);
  const to = items.findIndex(({ id }) => id === targetId);
  if (from < 0 || to < 0 || from === to) return items;
  const ordered = [...items];
  const [item] = ordered.splice(from, 1);
  ordered.splice(to, 0, item);
  return ordered;
}

function BlogWidgetPage() {
  const [drafts, setDrafts] = useState<Blog[] | null>(() => typeof indexedDB === 'undefined' ? readLegacyBlogDrafts() : null);

  useEffect(() => {
    if (typeof indexedDB === 'undefined') return;
    let active = true;
    void readBlogDrafts().catch(readLegacyBlogDrafts).then((stored) => { if (active) setDrafts(stored); });
    return () => { active = false; };
  }, []);

  return drafts ? <BlogEditor initialDrafts={drafts} /> : <main className="blog-builder"><p role="status">Loading saved blogs…</p></main>;
}

function BlogEditor({ initialDrafts }: { initialDrafts: Blog[] }) {
  const [saved, setSaved] = useState(initialDrafts);
  const [blog, setBlog] = useState(() => saved[0] ?? demoBlog());
  const [tab, setTab] = useState<(typeof tabs)[number]>('Posts');
  const [selected, setSelected] = useState(blog.posts[0]?.id ?? '');
  const [nextBlock, setNextBlock] = useState<BlockType>('paragraph');
  const [includeDrafts, setIncludeDrafts] = useState(true);
  const [narrow, setNarrow] = useState(false);
  const [notice, setNotice] = useState('');
  const [saving, setSaving] = useState(false);
  const [backupAction, setBackupAction] = useState<'import' | 'export' | null>(null);
  const [backupStatus, setBackupStatus] = useState('');
  const backupInput = useRef<HTMLInputElement>(null);
  const [uploads, setUploads] = useState(0);
  const trackUpload = useCallback<TrackUpload>((change) => setUploads((count) => count + change), []);
  const [postError, setPostError] = useState('');
  const [copyResult, setCopyResult] = useState({ code: '', message: '' });
  const codeRef = useRef<HTMLTextAreaElement>(null);
  const post = blog.posts.find(({ id }) => id === selected);
  const orderedPosts = useMemo(() => orderedBlogPosts(blog), [blog]);
  const code = useMemo(() => blogEmbed(blog), [blog]);
  const preview = useMemo(() => blogPreviewDocument(blog, includeDrafts), [blog, includeDrafts]);
  const draft = saved.find(({ id }) => id === blog.id);
  const dirty = draft ? draft !== blog : true;
  const storageBusy = saving || backupAction !== null;
  const liveCount = blog.posts.filter(({ published }) => published).length;

  async function save() {
    setSaving(true);
    try {
      await saveBlogDraft(blog);
      setSaved((current) => [blog, ...current.filter(({ id }) => id !== blog.id)]);
      setNotice('Blog saved in this browser.');
    } catch {
      setNotice('Could not save this blog. Check your browser storage and try again.');
    } finally {
      setSaving(false);
    }
  }

  async function exportBackup() {
    setBackupAction('export');
    setBackupStatus('');
    try {
      const drafts = await readBlogDrafts();
      if (!drafts.length) {
        setBackupStatus('Save a blog before exporting a backup.');
        return;
      }
      const url = URL.createObjectURL(new Blob([createBlogBackup(drafts)], { type: 'application/json' }));
      const download = document.createElement('a');
      download.href = url;
      download.download = 'blog-drafts-' + new Date().toISOString().slice(0, 10) + '.json';
      document.body.appendChild(download);
      try {
        download.click();
        setBackupStatus('Backup downloaded.');
      } finally {
        download.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      }
    } catch {
      setBackupStatus('Could not export the saved blogs. Try reopening the builder.');
    } finally {
      setBackupAction(null);
    }
  }

  async function importBackup(file: File) {
    setBackupAction('import');
    setBackupStatus('');
    try {
      const text = await file.text().catch(() => { throw new Error('Could not read the backup file.'); });
      const drafts = parseBlogBackup(text);
      if (!drafts.length) {
        setBackupStatus('This backup contains no drafts.');
        return;
      }
      const { imported, skipped } = await restoreBlogDrafts(drafts).catch(() => {
        throw new Error('Could not import the backup. Check browser storage and available space.');
      });
      const summary = `Imported ${imported} ${imported === 1 ? 'draft' : 'drafts'}.` +
        (skipped ? ` Skipped ${skipped} already saved in this browser.` : '');
      await readBlogDrafts().then((stored) => {
        // Keep the current saved revision for an open blog so dirty tracking is unchanged.
        setSaved((current) => stored.map((item) => current.find(({ id }) => id === item.id && id === blog.id) ?? item));
        setBackupStatus(summary);
      }, () => setBackupStatus(summary + ' Reload the builder to refresh the list.'));
    } catch (error) {
      setBackupStatus(error instanceof Error ? error.message : 'Could not import the backup.');
    } finally {
      setBackupAction(null);
    }
  }

  function openBlog(next: Blog) {
    if (next.id === blog.id) return;
    if (dirty && !window.confirm('Open another blog and discard the current unsaved edits?')) return;
    setBlog(next);
    setSelected(next.posts[0]?.id ?? '');
    setTab('Posts');
    setNotice('');
    setPostError('');
  }

  function updatePost(update: Partial<BlogPost> | ((post: BlogPost) => Partial<BlogPost>)) {
    setBlog((current) => ({
      ...current, posts: current.posts.map((item) => item.id === selected
        ? { ...item, ...(typeof update === 'function' ? update(item) : update) }
        : item),
    }));
    setPostError('');
  }

  function addPost() {
    const item = newPost();
    setBlog((current) => ({ ...current, posts: [...current.posts, item] }));
    setSelected(item.id);
    setPostError('');
  }

  function removePost(item: BlogPost) {
    if (!window.confirm('Remove ' + postName(item) + ' from this blog?')) return;
    const remaining = blog.posts.filter(({ id }) => id !== item.id);
    setBlog({ ...blog, posts: remaining, featuredId: blog.featuredId === item.id ? '' : blog.featuredId });
    setSelected(remaining[0]?.id ?? '');
    setPostError('');
  }

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(code);
      setCopyResult({ code, message: 'Embed code copied.' });
    } catch {
      codeRef.current?.focus();
      codeRef.current?.select();
      setCopyResult({ code, message: 'Embed code selected for copying.' });
    }
  }

  return (
    <main className="blog-builder">
      <header className="blog-builder-header">
        <div>
          <Link className="blog-home" to="/">← Widget library</Link>
          <h1>Blog</h1>
          <p>Write, organize, and embed posts on your site.</p>
        </div>
        <div className="blog-project">
          <div className="blog-actions">
            <select aria-label="Open saved blog" disabled={storageBusy} value={draft?.id ?? ''} onChange={(event) => {
              const next = saved.find(({ id }) => id === event.target.value);
              if (next) openBlog(next);
            }}>
              <option value="" disabled>Open saved blog</option>
              {saved.map((item) => <option key={item.id} value={item.id}>{item.title.trim() || 'Untitled blog'}</option>)}
            </select>
            <button className="blog-button" type="button" disabled={storageBusy} onClick={() => openBlog(newBlog())}>New blog</button>
            <button className="blog-button blog-primary" type="button" disabled={storageBusy || uploads > 0} onClick={save}>{saving ? 'Saving…' : 'Save blog'}</button>
          </div>
          <p className="blog-hint" role="status">{dirty && notice === 'Blog saved in this browser.' ? 'Unsaved changes.' : notice}</p>
          <div className="blog-actions blog-backup" role="group" aria-label="Saved blog backups">
            <button className="blog-button" type="button" disabled={storageBusy} onClick={exportBackup}>Export JSON</button>
            <button className="blog-button" type="button" disabled={storageBusy} onClick={() => backupInput.current?.click()}>Import JSON</button>
            <input ref={backupInput} type="file" accept=".json,application/json" aria-label="Blog backup file" hidden onChange={(event) => {
              const file = event.currentTarget.files?.[0];
              event.currentTarget.value = '';
              if (file && !storageBusy) void importBackup(file);
            }} />
          </div>
          <p className="blog-hint" role="status">{backupAction === 'export' ? 'Preparing backup…' : backupAction === 'import' ? 'Importing backup…' : backupStatus}</p>
        </div>
      </header>

      <div className="blog-builder-grid">
        <section className="blog-editor" aria-label="Blog editor">
          <nav className="blog-tabs" aria-label="Editor sections">
            {tabs.map((section) => (
              <button type="button" key={section} onClick={() => setTab(section)} aria-pressed={tab === section}>{section}</button>
            ))}
          </nav>

          {tab === 'Posts' && (
            <div className="blog-panel">
              <div className="blog-section-header"><h2>Posts</h2>
                <button className="blog-button" type="button" onClick={addPost}>Add post</button>
              </div>
              {orderedPosts.length > 0 ? (
                <>
                  {orderedPosts.length > 1 && <p className="blog-hint">Drag posts by their handles, or use Up and Down to set the order visitors see.</p>}
                  <div className="blog-post-list" aria-label="Choose a post">
                    <BlogReorderRows key={blog.id} items={orderedPosts} kind="post" rowClass="blog-post-row" describe={postName}
                      onReorder={(source, target) => setBlog((current) => ({
                        ...current, postOrder: 'manual', posts: reorderById(orderedBlogPosts(current), source, target),
                      }))}>
                      {(item, _index, controls) => (
                        <>
                          <button type="button" className="blog-post-select" aria-pressed={item.id === selected}
                            onClick={() => { setSelected(item.id); setPostError(''); }}>
                            <span>{postName(item)}</span><small>{item.published ? 'Published' : 'Draft'}</small>
                          </button>
                          <div className="blog-actions blog-row-controls">{controls}</div>
                        </>
                      )}
                    </BlogReorderRows>
                  </div>
                </>
              ) : <p className="blog-hint">Add your first post to start writing.</p>}
              {post && (
                <>
                  <label>Post title<input value={post.title} onChange={(e) => updatePost({ title: e.target.value })} /></label>
                  <label>Excerpt<textarea value={post.excerpt} rows={2} onChange={(e) => updatePost({ excerpt: e.target.value })} /></label>
                  <div className="blog-fields">
                    <label>Author<input value={post.author} onChange={(e) => updatePost({ author: e.target.value })} /></label>
                    <label>Post date<input type="date" value={post.date} onChange={(e) => updatePost({ date: e.target.value })} /></label>
                  </div>
                  <label>Category<select aria-label="Category" value={post.categoryId} onChange={(e) => updatePost({ categoryId: e.target.value })}>
                    <option value="">Uncategorized</option>
                    {blog.categories.map(({ id, name }) => <option value={id} key={id}>{name.trim() || 'Untitled category'}</option>)}
                  </select></label>
                  <BlogImageField key={post.id} label="Cover image" value={post.cover} onChange={(cover) => updatePost({ cover })} trackUpload={trackUpload} />
                  <label>Cover alt text<input value={post.alt} onChange={(e) => updatePost({ alt: e.target.value })} /></label>
                  <label className="blog-toggle">
                    <input type="checkbox" checked={blog.featuredId === post.id}
                      onChange={(e) => setBlog({ ...blog, featuredId: e.target.checked ? post.id : '' })} />
                    Feature this post
                  </label>
                  <div className="blog-section-header"><h2>Article blocks</h2></div>
                  {post.blocks.length > 1 && <p className="blog-hint">Drag a block by its handle, or use Up and Down to reorder it.</p>}
                  <BlogReorderRows key={'blocks:' + post.id} items={post.blocks} kind="block" rowClass="blog-block-row"
                    describe={(block) => blockTypes[block.type] + ' block'}
                    onReorder={(source, target) => updatePost((current) => ({ blocks: reorderById(current.blocks, source, target) }))}>
                    {(block, index, controls) => (
                      <BlockEditor block={block} index={index} controls={controls} trackUpload={trackUpload}
                        onChange={(update) => updatePost((current) => ({
                          blocks: current.blocks.map((item) => item.id === block.id ? { ...item, ...update } : item),
                        }))}
                        onRemove={() => updatePost((current) => ({ blocks: current.blocks.filter(({ id }) => id !== block.id) }))} />
                    )}
                  </BlogReorderRows>
                  <div className="blog-actions">
                    <select aria-label="Block type" value={nextBlock} onChange={(e) => setNextBlock(e.target.value as BlockType)}>
                      {Object.entries(blockTypes).map(([type, label]) => <option key={type} value={type}>{label}</option>)}
                    </select>
                    <button type="button" className="blog-button" onClick={() => updatePost({ blocks: [...post.blocks, newBlock(nextBlock)] })}>Add block</button>
                  </div>
                  <div className="blog-actions blog-post-actions">
                    <button type="button" className="blog-button blog-primary" onClick={() => {
                      if (!post.published && !post.title.trim()) setPostError('Add a title before publishing this post.');
                      else updatePost({ published: !post.published });
                    }}>{post.published ? 'Move to draft' : 'Publish post'}</button>
                    <button type="button" className="blog-button" onClick={() => removePost(post)}>Remove post</button>
                  </div>
                  {postError && <p role="alert" className="blog-error">{postError}</p>}
                </>
              )}
            </div>
          )}

          {tab === 'Categories' && (
            <div className="blog-panel">
              <div className="blog-section-header"><h2>Categories</h2>
                <button type="button" className="blog-button" onClick={() => setBlog((current) => ({
                  ...current, categories: [...current.categories, { id: blogId(), name: 'New category' }],
                }))}>Add category</button>
              </div>
              <p className="blog-hint">Assign categories in the Posts tab. Reorder them here to change the order of the filters visitors see.</p>
              <BlogReorderRows key={blog.id} items={blog.categories} kind="category" rowClass="blog-category-row"
                describe={({ name }) => name.trim() || 'Untitled category'}
                onReorder={(source, target) => setBlog((current) => ({
                  ...current, categories: reorderById(current.categories, source, target),
                }))}>
                {(category, index, controls) => (
                  <>
                    <label>Category {index + 1} name<input value={category.name} onChange={(e) => setBlog({
                      ...blog, categories: blog.categories.map((item) => item.id === category.id ? { ...item, name: e.target.value } : item),
                    })} /></label>
                    <div className="blog-actions blog-row-controls">
                      {controls}
                      <button type="button" className="blog-button" aria-label={`Remove category ${index + 1}`} onClick={() => setBlog({
                        ...blog, categories: blog.categories.filter(({ id }) => id !== category.id),
                        posts: blog.posts.map((item) => item.categoryId === category.id ? { ...item, categoryId: '' } : item),
                      })}>Remove</button>
                    </div>
                  </>
                )}
              </BlogReorderRows>
            </div>
          )}

          {tab === 'Design' && (
            <div className="blog-panel">
              <h2>Design</h2>
              <label>Blog title<input value={blog.title} onChange={(e) => setBlog({ ...blog, title: e.target.value })} /></label>
              <label className="blog-toggle">
                <input type="checkbox" checked={blog.showTitle ?? true}
                  onChange={(e) => setBlog({ ...blog, showTitle: e.target.checked })} />
                Show blog title
              </label>
              <label>
                Title font size
                <select value={blog.titleFontSize ?? ''}
                  onChange={(e) => setBlog({ ...blog, titleFontSize: Number(e.target.value) || undefined })}>
                  <option value="">Template default</option>
                  {blogTitleFontSizes.map((size) => <option key={size} value={size}>{size} px</option>)}
                </select>
              </label>
              <label>
                Title font weight
                <select value={blog.titleFontWeight ?? ''}
                  onChange={(e) => setBlog({ ...blog, titleFontWeight: Number(e.target.value) || undefined })}>
                  <option value="">Template default</option>
                  {blogHeaderFontWeights.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
                </select>
              </label>
              <label>
                Title font style
                <select value={blog.titleFontStyle ?? 'normal'}
                  onChange={(e) => setBlog({ ...blog, titleFontStyle: e.target.value as BlogHeaderFontStyle })}>
                  {blogHeaderFontStyles.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
                </select>
              </label>
              <label>
                Title font family
                <select value={blog.titleFontFamily ?? ''}
                  onChange={(e) => setBlog({ ...blog, titleFontFamily: (e.target.value || undefined) as BlogHeaderFontFamily | undefined })}>
                  <option value="">Template default</option>
                  {Object.entries(blogHeaderFontFamilies).map(([value, { label }]) => <option key={value} value={value}>{label}</option>)}
                </select>
              </label>
              <label>
                Title line height
                <select value={blog.titleLineHeight ?? ''}
                  onChange={(e) => setBlog({ ...blog, titleLineHeight: Number(e.target.value) || undefined })}>
                  <option value="">Template default</option>
                  {blogHeaderLineHeights.map((height) => <option key={height} value={height}>{height.toFixed(1)}×</option>)}
                </select>
              </label>
              <label>
                Title letter spacing
                <select value={blog.titleLetterSpacing ?? ''}
                  onChange={(e) => setBlog({ ...blog, titleLetterSpacing: e.target.value === '' ? undefined : Number(e.target.value) })}>
                  <option value="">Template default</option>
                  {blogHeaderLetterSpacings.map((spacing) => <option key={spacing} value={spacing}>{spacing.toFixed(2)} em</option>)}
                </select>
              </label>
              <label>
                Title text transform
                <select value={blog.titleTextTransform ?? ''}
                  onChange={(e) => setBlog({ ...blog, titleTextTransform: (e.target.value || undefined) as BlogHeaderTextTransform | undefined })}>
                  <option value="">Template default</option>
                  {blogHeaderTextTransforms.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
                </select>
              </label>
              <label>
                Title text decoration
                <select value={blog.titleTextDecoration ?? 'none'}
                  onChange={(e) => setBlog({ ...blog, titleTextDecoration: e.target.value as BlogHeaderTextDecoration })}>
                  {blogHeaderTextDecorations.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
                </select>
              </label>
              <label>
                Title text shadow
                <select value={blog.titleTextShadow ?? 'none'}
                  onChange={(e) => setBlog({ ...blog, titleTextShadow: e.target.value as BlogHeaderTextShadow })}>
                  {Object.entries(blogHeaderTextShadows).map(([value, { label }]) => <option key={value} value={value}>{label}</option>)}
                </select>
              </label>
              <label>
                Title shadow blur
                <select value={blog.titleShadowBlur ?? ''}
                  onChange={(e) => setBlog({ ...blog, titleShadowBlur: e.target.value === '' ? undefined : Number(e.target.value) })}>
                  <option value="">Preset default</option>
                  {blogShadowBlurOptions.map((blur) => <option key={blur} value={blur}>{blur} px</option>)}
                </select>
              </label>
              <BlogNumberSelect label="Title horizontal shadow offset" value={blog.titleShadowOffsetX}
                onChange={(titleShadowOffsetX) => setBlog({ ...blog, titleShadowOffsetX })} />
              <BlogNumberSelect label="Title vertical shadow offset" value={blog.titleShadowOffsetY}
                onChange={(titleShadowOffsetY) => setBlog({ ...blog, titleShadowOffsetY })} />
              <BlogNumberSelect label="Title shadow opacity" value={blog.titleShadowOpacity} options={blogOpacityOptions}
                suffix="%" onChange={(titleShadowOpacity) => setBlog({ ...blog, titleShadowOpacity })} />
              <BlogTextColor label="Title shadow color" color={blog.titleShadowColor} defaultColor={defaultBlogShadowColor}
                onChange={(titleShadowColor) => setBlog({ ...blog, titleShadowColor })} />
              <label>
                Title text outline
                <select value={blog.titleTextOutline ?? 0}
                  onChange={(e) => setBlog({ ...blog, titleTextOutline: Number(e.target.value) })}>
                  {blogHeaderTextOutlines.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
                </select>
              </label>
              <BlogTextColor label="Title outline color" color={blog.titleOutlineColor} defaultColor={blogTemplates[blog.template].accent}
                onChange={(titleOutlineColor) => setBlog({ ...blog, titleOutlineColor })} />
              <BlogNumberSelect label="Title outline opacity" value={blog.titleOutlineOpacity} options={blogOpacityOptions}
                suffix="%" defaultLabel="Default (100%)" onChange={(titleOutlineOpacity) => setBlog({ ...blog, titleOutlineOpacity })} />
              <BlogTextColor label="Title text color" color={blog.titleColor} defaultColor={blogTemplates[blog.template].ink}
                onChange={(titleColor) => setBlog({ ...blog, titleColor })} />
              <label>Blog introduction<textarea rows={2} value={blog.description} onChange={(e) => setBlog({ ...blog, description: e.target.value })} /></label>
              <label className="blog-toggle">
                <input type="checkbox" checked={blog.showIntroduction ?? true}
                  onChange={(e) => setBlog({ ...blog, showIntroduction: e.target.checked })} />
                Show blog introduction
              </label>
              <label>
                Introduction font size
                <select value={blog.introductionFontSize ?? ''}
                  onChange={(e) => setBlog({ ...blog, introductionFontSize: Number(e.target.value) || undefined })}>
                  <option value="">Template default</option>
                  {blogIntroductionFontSizes.map((size) => <option key={size} value={size}>{size} px</option>)}
                </select>
              </label>
              <label>
                Introduction font weight
                <select value={blog.introductionFontWeight ?? ''}
                  onChange={(e) => setBlog({ ...blog, introductionFontWeight: Number(e.target.value) || undefined })}>
                  <option value="">Template default</option>
                  {blogHeaderFontWeights.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
                </select>
              </label>
              <label>
                Introduction font style
                <select value={blog.introductionFontStyle ?? 'normal'}
                  onChange={(e) => setBlog({ ...blog, introductionFontStyle: e.target.value as BlogHeaderFontStyle })}>
                  {blogHeaderFontStyles.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
                </select>
              </label>
              <label>
                Introduction font family
                <select value={blog.introductionFontFamily ?? ''}
                  onChange={(e) => setBlog({ ...blog, introductionFontFamily: (e.target.value || undefined) as BlogHeaderFontFamily | undefined })}>
                  <option value="">Template default</option>
                  {Object.entries(blogHeaderFontFamilies).map(([value, { label }]) => <option key={value} value={value}>{label}</option>)}
                </select>
              </label>
              <label>
                Introduction line height
                <select value={blog.introductionLineHeight ?? ''}
                  onChange={(e) => setBlog({ ...blog, introductionLineHeight: Number(e.target.value) || undefined })}>
                  <option value="">Template default</option>
                  {blogHeaderLineHeights.map((height) => <option key={height} value={height}>{height.toFixed(1)}×</option>)}
                </select>
              </label>
              <label>
                Introduction letter spacing
                <select value={blog.introductionLetterSpacing ?? ''}
                  onChange={(e) => setBlog({ ...blog, introductionLetterSpacing: e.target.value === '' ? undefined : Number(e.target.value) })}>
                  <option value="">Template default</option>
                  {blogHeaderLetterSpacings.map((spacing) => <option key={spacing} value={spacing}>{spacing.toFixed(2)} em</option>)}
                </select>
              </label>
              <label>
                Introduction text transform
                <select value={blog.introductionTextTransform ?? ''}
                  onChange={(e) => setBlog({ ...blog, introductionTextTransform: (e.target.value || undefined) as BlogHeaderTextTransform | undefined })}>
                  <option value="">Template default</option>
                  {blogHeaderTextTransforms.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
                </select>
              </label>
              <label>
                Introduction text decoration
                <select value={blog.introductionTextDecoration ?? 'none'}
                  onChange={(e) => setBlog({ ...blog, introductionTextDecoration: e.target.value as BlogHeaderTextDecoration })}>
                  {blogHeaderTextDecorations.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
                </select>
              </label>
              <label>
                Introduction text shadow
                <select value={blog.introductionTextShadow ?? 'none'}
                  onChange={(e) => setBlog({ ...blog, introductionTextShadow: e.target.value as BlogHeaderTextShadow })}>
                  {Object.entries(blogHeaderTextShadows).map(([value, { label }]) => <option key={value} value={value}>{label}</option>)}
                </select>
              </label>
              <label>
                Introduction shadow blur
                <select value={blog.introductionShadowBlur ?? ''}
                  onChange={(e) => setBlog({ ...blog, introductionShadowBlur: e.target.value === '' ? undefined : Number(e.target.value) })}>
                  <option value="">Preset default</option>
                  {blogShadowBlurOptions.map((blur) => <option key={blur} value={blur}>{blur} px</option>)}
                </select>
              </label>
              <BlogNumberSelect label="Introduction horizontal shadow offset" value={blog.introductionShadowOffsetX}
                onChange={(introductionShadowOffsetX) => setBlog({ ...blog, introductionShadowOffsetX })} />
              <BlogNumberSelect label="Introduction vertical shadow offset" value={blog.introductionShadowOffsetY}
                onChange={(introductionShadowOffsetY) => setBlog({ ...blog, introductionShadowOffsetY })} />
              <BlogNumberSelect label="Introduction shadow opacity" value={blog.introductionShadowOpacity} options={blogOpacityOptions}
                suffix="%" onChange={(introductionShadowOpacity) => setBlog({ ...blog, introductionShadowOpacity })} />
              <BlogTextColor label="Introduction shadow color" color={blog.introductionShadowColor} defaultColor={defaultBlogShadowColor}
                onChange={(introductionShadowColor) => setBlog({ ...blog, introductionShadowColor })} />
              <label>
                Introduction text outline
                <select value={blog.introductionTextOutline ?? 0}
                  onChange={(e) => setBlog({ ...blog, introductionTextOutline: Number(e.target.value) })}>
                  {blogHeaderTextOutlines.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
                </select>
              </label>
              <BlogTextColor label="Introduction outline color" color={blog.introductionOutlineColor} defaultColor={blogTemplates[blog.template].accent}
                onChange={(introductionOutlineColor) => setBlog({ ...blog, introductionOutlineColor })} />
              <BlogNumberSelect label="Introduction outline opacity" value={blog.introductionOutlineOpacity} options={blogOpacityOptions}
                suffix="%" defaultLabel="Default (100%)" onChange={(introductionOutlineOpacity) => setBlog({ ...blog, introductionOutlineOpacity })} />
              <BlogTextColor label="Introduction text color" color={blog.introductionColor} defaultColor={blogTemplates[blog.template].muted}
                onChange={(introductionColor) => setBlog({ ...blog, introductionColor })} />
              <label>
                Header alignment
                <select value={blog.headerAlignment ?? 'left'}
                  onChange={(e) => setBlog({ ...blog, headerAlignment: e.target.value as BlogHeaderAlignment })}>
                  {blogHeaderAlignments.map((alignment) => (
                    <option key={alignment} value={alignment}>{alignment[0].toUpperCase() + alignment.slice(1)}</option>
                  ))}
                </select>
              </label>
              <label className="blog-toggle">
                <input type="checkbox" checked={blog.showSearch ?? false}
                  onChange={(e) => setBlog({ ...blog, showSearch: e.target.checked })} />
                Show search bar
              </label>
              <label className="blog-toggle">
                <input type="checkbox" checked={blog.showSort ?? false}
                  onChange={(e) => setBlog({ ...blog, showSort: e.target.checked })} />
                Show sort menu
              </label>
              <label className="blog-toggle">
                <input type="checkbox" checked={blog.showReadingTime ?? false}
                  onChange={(e) => setBlog({ ...blog, showReadingTime: e.target.checked })} />
                Show reading time
              </label>
              <label className="blog-toggle">
                <input type="checkbox" checked={blog.showAuthor ?? true}
                  onChange={(e) => setBlog({ ...blog, showAuthor: e.target.checked })} />
                Show author
              </label>
              <label className="blog-toggle">
                <input type="checkbox" checked={blog.showDate ?? true}
                  onChange={(e) => setBlog({ ...blog, showDate: e.target.checked })} />
                Show date
              </label>
              <label className="blog-toggle">
                <input type="checkbox" checked={blog.showCardCoverImages ?? true}
                  onChange={(e) => setBlog({ ...blog, showCardCoverImages: e.target.checked })} />
                Show cover images on cards
              </label>
              <label className="blog-toggle">
                <input type="checkbox" checked={blog.showCardExcerpts ?? true}
                  onChange={(e) => setBlog({ ...blog, showCardExcerpts: e.target.checked })} />
                Show excerpts on cards
              </label>
              <label className="blog-toggle">
                <input type="checkbox" checked={blog.showCardCategoryLabels ?? true}
                  onChange={(e) => setBlog({ ...blog, showCardCategoryLabels: e.target.checked })} />
                Show category labels on cards
              </label>
              <label className="blog-toggle">
                <input type="checkbox" checked={blog.showCategoryFilters ?? true}
                  onChange={(e) => setBlog({ ...blog, showCategoryFilters: e.target.checked })} />
                Show category filters
              </label>
              <label className="blog-toggle">
                <input type="checkbox" checked={blog.showFeaturedBadge ?? true}
                  onChange={(e) => setBlog({ ...blog, showFeaturedBadge: e.target.checked })} />
                Show Featured badge on cards
              </label>
              <label className="blog-toggle">
                <input type="checkbox" checked={blog.showLoadMore ?? false}
                  onChange={(e) => setBlog({ ...blog, showLoadMore: e.target.checked })} />
                Show Load more button
              </label>
              {blog.showLoadMore && (
                <label>Posts per page
                  <select value={blog.postsPerPage ?? defaultBlogPageSize}
                    onChange={(e) => setBlog({ ...blog, postsPerPage: Number(e.target.value) })}>
                    {pageSizes.map((size) => <option key={size} value={size}>{size}</option>)}
                  </select>
                </label>
              )}
              <div className="blog-templates" role="group" aria-label="Blog templates">
                {Object.entries(blogTemplates).map(([id, template]) => (
                  <button key={id} type="button" aria-pressed={blog.template === id} aria-label={template.name}
                    onClick={() => setBlog({ ...blog, template: id as BlogTemplate })}>
                    <span className="blog-template-thumbnail" data-layout={id} aria-hidden="true"><i /><i /><i /><i /></span>
                    <strong>{template.name}</strong><small>{template.description}</small>
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>

        <div className="blog-preview-column">
          <section className="blog-preview" aria-labelledby="blog-preview-title">
            <div className="blog-preview-header">
              <h2 id="blog-preview-title">Live preview</h2>
              <div className="blog-actions">
                <label className="blog-toggle"><input type="checkbox" checked={includeDrafts} onChange={(e) => setIncludeDrafts(e.target.checked)} />Include drafts</label>
                <button type="button" className="blog-button" onClick={() => setNarrow(!narrow)} aria-pressed={narrow}>Mobile width</button>
              </div>
            </div>
            <div className="blog-preview-stage">
              <iframe className={narrow ? 'is-narrow' : ''} title="Blog live preview" srcDoc={preview} sandbox="allow-scripts allow-forms allow-popups allow-popups-to-escape-sandbox" />
            </div>
          </section>
          <section className="blog-export" aria-labelledby="blog-export-title">
            <div className="blog-section-header"><h2 id="blog-export-title">Embed code</h2>
              <button type="button" className="blog-button blog-primary" onClick={copyCode} disabled={liveCount === 0 || uploads > 0}>Copy embed code</button>
            </div>
            <p className="blog-hint">{liveCount ? 'Paste into a custom HTML block on your site. Copy the new code after updating the blog.' : 'Publish a post to copy your embed code.'}</p>
            <textarea aria-label="Blog embed code" ref={codeRef} readOnly value={liveCount ? code : ''} rows={4} />
            <p role="status" className="blog-hint">{copyResult.code === code ? copyResult.message : ''}</p>
          </section>
        </div>
      </div>
    </main>
  );
}

export default BlogWidgetPage;
