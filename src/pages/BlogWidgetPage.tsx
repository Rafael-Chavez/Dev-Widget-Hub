import { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { blogId, blogTemplates, blockTypes, demoBlog, newBlock, newBlog, newPost, readBlogDrafts, saveBlogDraft } from './blogDrafts';
import type { Blog, BlogBlock, BlogPost, BlogTemplate, BlockType } from './blogDrafts';
import { blogEmbed, blogHttpUrl, blogPreviewDocument } from './blogEmbed';
import './BlogWidgetPage.css';

const tabs = ['Posts', 'Categories', 'Design'] as const;
const postName = (post: BlogPost) => post.title.trim() || 'Untitled post';

function BlockEditor({ block, index, count, onChange, onMove, onRemove }: {
  block: BlogBlock; index: number; count: number; onChange: (update: Partial<BlogBlock>) => void;
  onMove: (direction: number) => void; onRemove: () => void;
}) {
  const label = blockTypes[block.type];
  const urlBlock = block.type === 'image' || block.type === 'link';
  return (
    <fieldset className="blog-block">
      <legend>{label}</legend>
      <div className="blog-actions blog-block-tools">
        <button type="button" className="blog-button" disabled={index === 0} onClick={() => onMove(-1)} aria-label={`Move block ${index + 1} up`}>Up</button>
        <button type="button" className="blog-button" disabled={index === count - 1} onClick={() => onMove(1)} aria-label={`Move block ${index + 1} down`}>Down</button>
        <button type="button" className="blog-button" onClick={onRemove} aria-label={`Remove block ${index + 1}`}>Remove</button>
      </div>
      {urlBlock && (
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
      {urlBlock && block.url.trim() && !blogHttpUrl(block.url) && <p className="blog-hint">Enter a full HTTP or HTTPS URL.</p>}
    </fieldset>
  );
}

function BlogWidgetPage() {
  const [saved, setSaved] = useState(readBlogDrafts);
  const [blog, setBlog] = useState(() => saved[0] ?? demoBlog());
  const [tab, setTab] = useState<(typeof tabs)[number]>('Posts');
  const [selected, setSelected] = useState(blog.posts[0]?.id ?? '');
  const [nextBlock, setNextBlock] = useState<BlockType>('paragraph');
  const [includeDrafts, setIncludeDrafts] = useState(true);
  const [narrow, setNarrow] = useState(false);
  const [notice, setNotice] = useState('');
  const [postError, setPostError] = useState('');
  const [copyResult, setCopyResult] = useState({ code: '', message: '' });
  const codeRef = useRef<HTMLTextAreaElement>(null);
  const post = blog.posts.find(({ id }) => id === selected);
  const code = useMemo(() => blogEmbed(blog), [blog]);
  const preview = useMemo(() => blogPreviewDocument(blog, includeDrafts), [blog, includeDrafts]);
  const draft = saved.find(({ id }) => id === blog.id);
  const dirty = draft ? draft !== blog : true;
  const liveCount = blog.posts.filter(({ published }) => published).length;

  function save() {
    try {
      setSaved(saveBlogDraft(blog));
      setNotice('Blog saved in this browser.');
    } catch {
      setNotice('Could not save this blog. Check your browser storage and try again.');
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

  function updatePost(update: Partial<BlogPost>) {
    setBlog((current) => ({
      ...current, posts: current.posts.map((item) => item.id === selected ? { ...item, ...update } : item),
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

  function moveBlock(item: BlogPost, index: number, direction: number) {
    const blocks = [...item.blocks];
    const [block] = blocks.splice(index, 1);
    blocks.splice(index + direction, 0, block);
    updatePost({ blocks });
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
            <select aria-label="Open saved blog" value={draft?.id ?? ''} onChange={(event) => {
              const next = saved.find(({ id }) => id === event.target.value);
              if (next) openBlog(next);
            }}>
              <option value="" disabled>Open saved blog</option>
              {saved.map((item) => <option key={item.id} value={item.id}>{item.title.trim() || 'Untitled blog'}</option>)}
            </select>
            <button className="blog-button" type="button" onClick={() => openBlog(newBlog())}>New blog</button>
            <button className="blog-button blog-primary" type="button" onClick={save}>Save blog</button>
          </div>
          <p className="blog-hint" role="status">{dirty && notice === 'Blog saved in this browser.' ? 'Unsaved changes.' : notice}</p>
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
              {blog.posts.length > 0 ? <div className="blog-post-list" aria-label="Choose a post">
                {blog.posts.map((item) => (
                  <button key={item.id} type="button" aria-pressed={item.id === selected}
                    onClick={() => { setSelected(item.id); setPostError(''); }}>
                    <span>{postName(item)}</span><small>{item.published ? 'Published' : 'Draft'}</small>
                  </button>
                ))}
              </div> : <p className="blog-hint">Add your first post to start writing.</p>}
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
                  <label>Cover image URL<input type="url" placeholder="https://example.com/cover.jpg" value={post.cover} onChange={(e) => updatePost({ cover: e.target.value })} /></label>
                  {post.cover.trim() && !blogHttpUrl(post.cover) && <p className="blog-hint">Enter a full HTTP or HTTPS URL for the cover.</p>}
                  <label>Cover alt text<input value={post.alt} onChange={(e) => updatePost({ alt: e.target.value })} /></label>
                  <label className="blog-toggle">
                    <input type="checkbox" checked={blog.featuredId === post.id}
                      onChange={(e) => setBlog({ ...blog, featuredId: e.target.checked ? post.id : '' })} />
                    Feature this post
                  </label>
                  <div className="blog-section-header"><h2>Article blocks</h2></div>
                  {post.blocks.map((block, index) => (
                    <BlockEditor key={block.id} block={block} index={index} count={post.blocks.length}
                      onChange={(update) => updatePost({ blocks: post.blocks.map((item) => item.id === block.id ? { ...item, ...update } : item) })}
                      onMove={(direction) => moveBlock(post, index, direction)}
                      onRemove={() => updatePost({ blocks: post.blocks.filter((item) => item.id !== block.id) })} />
                  ))}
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
              <p className="blog-hint">Assign categories in the Posts tab. Visitors can filter published posts by category.</p>
              {blog.categories.map((category, index) => (
                <div key={category.id} className="blog-category-row">
                  <label>Category {index + 1} name<input value={category.name} onChange={(e) => setBlog({
                    ...blog, categories: blog.categories.map((item) => item.id === category.id ? { ...item, name: e.target.value } : item),
                  })} /></label>
                  <button type="button" className="blog-button" aria-label={`Remove category ${index + 1}`} onClick={() => setBlog({
                    ...blog, categories: blog.categories.filter(({ id }) => id !== category.id),
                    posts: blog.posts.map((item) => item.categoryId === category.id ? { ...item, categoryId: '' } : item),
                  })}>Remove</button>
                </div>
              ))}
            </div>
          )}

          {tab === 'Design' && (
            <div className="blog-panel">
              <h2>Design</h2>
              <label>Blog title<input value={blog.title} onChange={(e) => setBlog({ ...blog, title: e.target.value })} /></label>
              <label>Blog introduction<textarea rows={2} value={blog.description} onChange={(e) => setBlog({ ...blog, description: e.target.value })} /></label>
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
              <button type="button" className="blog-button blog-primary" onClick={copyCode} disabled={liveCount === 0}>Copy embed code</button>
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
