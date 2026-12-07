import { blogTemplates } from './blogDrafts';

export const blogEmbedStyles = `
.dwh-blog { --paper:#fbfaf5; --ink:${blogTemplates.field.ink}; --muted:${blogTemplates.field.muted}; --accent:${blogTemplates.field.accent}; --line:#d7dfd5; --card:#fffefa; --headline:Georgia,serif;
  box-sizing:border-box; max-width:76rem; margin:0 auto; padding:clamp(16px,4%,52px); background:var(--paper); color:var(--ink);
  font:1rem/1.55 system-ui,sans-serif; overflow-wrap:anywhere; container-type:inline-size; text-align:left; }
.dwh-blog *, .dwh-blog *::before, .dwh-blog *::after { box-sizing:border-box; }
.dwh-blog [hidden] { display:none!important; }
.dwh-blog[data-theme="studio"] { --paper:#fff8f3; --ink:${blogTemplates.studio.ink}; --muted:${blogTemplates.studio.muted}; --accent:${blogTemplates.studio.accent}; --line:#e8dce5; --card:#fff; }
.dwh-blog[data-theme="night"] { --paper:#111725; --ink:${blogTemplates.night.ink}; --muted:${blogTemplates.night.muted}; --accent:${blogTemplates.night.accent}; --line:#394661; --card:#202a3e; --headline:system-ui,sans-serif; }
.dwh-blog[data-theme="brief"] { --paper:#f2f6fc; --ink:${blogTemplates.brief.ink}; --muted:${blogTemplates.brief.muted}; --accent:${blogTemplates.brief.accent}; --line:#d4deeb; --card:#fff; --headline:system-ui,sans-serif; }
.dwh-blog h2,.dwh-blog h3,.dwh-blog p { margin:0; }
.dwh-blog .dwh-blog-header { padding:4px 0 20px; border-bottom:1px solid var(--line); margin-bottom:18px; }
.dwh-blog .dwh-blog-header h2 { color:var(--dwh-blog-title-color,var(--ink)); font:var(--dwh-blog-title-weight,700) var(--dwh-blog-title-size,clamp(2rem,6cqi,4.5rem))/var(--dwh-blog-title-line-height,1.02) var(--dwh-blog-title-family,var(--headline)); letter-spacing:var(--dwh-blog-title-letter-spacing,-.045em); }
.dwh-blog .dwh-blog-header p { color:var(--dwh-blog-introduction-color,var(--muted)); font-size:var(--dwh-blog-introduction-size,inherit); font-weight:var(--dwh-blog-introduction-weight,inherit); font-family:var(--dwh-blog-introduction-family,inherit); line-height:var(--dwh-blog-introduction-line-height,inherit); letter-spacing:var(--dwh-blog-introduction-letter-spacing,inherit); max-width:58ch; }
.dwh-blog .dwh-blog-header h2 + p { margin-top:.65rem; }
.dwh-blog .dwh-blog-header h2 { text-shadow:var(--dwh-blog-title-shadow,none); }
.dwh-blog .dwh-blog-header p { text-shadow:var(--dwh-blog-introduction-shadow,none); }
.dwh-blog .dwh-blog-header :is(h2,p) { paint-order:stroke fill; }
.dwh-blog .dwh-blog-header h2 { -webkit-text-stroke:var(--dwh-blog-title-outline,0) var(--dwh-blog-title-outline-color,var(--accent)); }
.dwh-blog .dwh-blog-header p { -webkit-text-stroke:var(--dwh-blog-introduction-outline,0) var(--dwh-blog-introduction-outline-color,var(--accent)); }
.dwh-blog .dwh-blog-header h2 { font-style:var(--dwh-blog-title-font-style,normal); }
.dwh-blog .dwh-blog-header p { font-style:var(--dwh-blog-introduction-font-style,normal); }
.dwh-blog .dwh-blog-header h2 { text-transform:var(--dwh-blog-title-transform,inherit); text-decoration-line:var(--dwh-blog-title-decoration,none); }
.dwh-blog .dwh-blog-header p { text-transform:var(--dwh-blog-introduction-transform,inherit); text-decoration-line:var(--dwh-blog-introduction-decoration,none); }
.dwh-blog .dwh-blog-header[data-alignment="center"] { text-align:center; }
.dwh-blog .dwh-blog-header[data-alignment="right"] { text-align:right; }
.dwh-blog .dwh-blog-header[data-alignment="center"] p { margin-inline:auto; }
.dwh-blog .dwh-blog-header[data-alignment="right"] p { margin-left:auto; }
.dwh-blog .dwh-blog-search { margin:0 0 14px; max-width:32rem; }
.dwh-blog .dwh-blog-search label { display:grid; gap:5px; font-weight:650; font-size:.875rem; }
.dwh-blog .dwh-blog-search input,.dwh-blog .dwh-blog-sort select { width:100%; min-width:0; padding:9px 12px; border:1px solid var(--line); border-radius:8px; color:var(--ink); background:var(--card); font:inherit; font-weight:400; }
.dwh-blog .dwh-blog-sort { display:flex; flex-wrap:wrap; align-items:center; gap:8px; margin:0 0 14px; font-size:.875rem; font-weight:650; }
.dwh-blog .dwh-blog-sort select { width:auto; max-width:100%; }
.dwh-blog .dwh-blog-search input::placeholder { color:var(--muted); }
.dwh-blog [data-search-status]:not(:empty) { margin-top:5px; color:var(--muted); font-size:.85rem; }
.dwh-blog .dwh-blog-filters { display:flex; flex-wrap:wrap; gap:8px; margin:0 0 20px; }
.dwh-blog button { color:var(--ink); background:var(--card); border:1px solid var(--line); border-radius:7px; padding:7px 12px; font:600 .875rem/1.4 system-ui,sans-serif; cursor:pointer; }
.dwh-blog .dwh-blog-filters button { border-radius:999px; }
.dwh-blog button[aria-pressed="true"] { background:var(--ink); color:var(--paper); border-color:var(--ink); }
.dwh-blog :is(button,a,input,select):focus-visible { outline:2px solid var(--accent); outline-offset:3px; }
.dwh-blog .dwh-blog-grid { display:grid; align-items:stretch; gap:14px; grid-template-columns:repeat(auto-fit,minmax(min(100%,15rem),1fr)); }
.dwh-blog .dwh-blog-pagination { display:grid; justify-items:center; gap:8px; }
.dwh-blog [data-pagination-status]:not(:empty) { margin-top:16px; color:var(--muted); font-size:.85rem; }
.dwh-blog [data-load-more] { padding:8px 18px; }
.dwh-blog[data-theme="field"] .dwh-blog-grid { grid-template-columns:minmax(0,1fr); }
.dwh-blog .dwh-blog-post { position:relative; min-width:0; }
.dwh-blog .dwh-blog-post.is-featured { grid-column:1/-1; }
.dwh-blog .dwh-blog-card { display:flex; flex-direction:column; overflow:hidden; height:100%; border:1px solid var(--line); border-radius:14px; background:var(--card); color:var(--ink); text-decoration:none; }
.dwh-blog .dwh-blog-card:hover h3 { text-decoration:underline; text-underline-offset:3px; }
.dwh-blog .dwh-blog-media { display:block; width:100%; aspect-ratio:16/9; object-fit:cover; }
.dwh-blog .dwh-blog-copy { display:grid; align-content:center; gap:8px; padding:18px; }
.dwh-blog .dwh-blog-copy h3 { font:700 clamp(1.15rem,2.8cqi,1.6rem)/1.16 var(--headline); }
.dwh-blog .is-featured h3 { font-size:clamp(1.5rem,4.4cqi,3rem); }
.dwh-blog .dwh-blog-copy p,.dwh-blog .dwh-blog-meta { color:var(--muted); font-size:.88rem; }
.dwh-blog .dwh-blog-kicker { color:var(--accent); font-weight:750; font-size:.72rem; letter-spacing:.10em; text-transform:uppercase; }
.dwh-blog .dwh-blog-meta { display:flex; flex-wrap:wrap; gap:4px 12px; }
.dwh-blog .dwh-blog-card.has-photo { min-height:100%; }
.dwh-blog[data-theme="field"] .dwh-blog-post:not(.is-featured) .has-photo { display:grid; grid-template-columns:minmax(68px,22%) minmax(0,1fr); }
.dwh-blog[data-theme="field"] .dwh-blog-post:not(.is-featured) .dwh-blog-media { height:100%; max-height:180px; }
.dwh-blog[data-theme="field"] .dwh-blog-post:not(.is-featured) .dwh-blog-copy { padding:12px; }
.dwh-blog[data-theme="studio"] .dwh-blog-card { border-radius:20px; }
.dwh-blog[data-theme="brief"] .dwh-blog-card { border-radius:5px; border-top:3px solid var(--accent); }
.dwh-blog[data-theme="brief"] .dwh-blog-copy { align-content:start; }
.dwh-blog[data-theme="brief"] .dwh-blog-meta { grid-row:1; }
.dwh-blog[data-theme="brief"] .dwh-blog-post:not(.is-featured) .dwh-blog-copy { order:-1; }
.dwh-blog[data-theme="brief"] .dwh-blog-post:not(.is-featured) img { max-height:150px; margin-top:auto; }
.dwh-blog[data-theme="night"] .dwh-blog-card.has-photo { position:relative; min-height:230px; justify-content:end; }
.dwh-blog[data-theme="night"] .dwh-blog-card.has-photo .dwh-blog-media { position:absolute; height:100%; inset:0; }
.dwh-blog[data-theme="night"] .dwh-blog-card.has-photo .dwh-blog-copy { position:relative; padding-top:40px; background:linear-gradient(transparent,#101522 64%); }
@container (min-width: 36rem) {
  .dwh-blog .is-featured .has-photo { display:grid; grid-template-columns:1.15fr 1fr; }
  .dwh-blog .is-featured .dwh-blog-media { height:100%; min-height:245px; }
  .dwh-blog[data-theme="night"] .is-featured .has-photo { display:flex; min-height:340px; }
  .dwh-blog[data-theme="night"] .is-featured .dwh-blog-copy { padding-inline:28px; }
}
.dwh-blog dialog { position:fixed; inset:0; width:min(46rem,calc(100% - 24px)); max-height:calc(100% - 24px); margin:auto; padding:clamp(16px,4vw,32px); overflow:auto; color:var(--ink); background:var(--paper); border:1px solid var(--line); border-radius:16px; }
.dwh-blog dialog::backdrop { background:#101828b3; }
.dwh-blog .dwh-blog-reader-tools { display:flex; flex-wrap:wrap; gap:8px; margin-bottom:16px; }
.dwh-blog .dwh-blog-reader-tools form { margin:0; }
.dwh-blog .dwh-blog-reader-tools input { width:100%; padding:8px; border:1px solid var(--line); color:var(--ink); background:var(--card); }
.dwh-blog .dwh-blog-article { display:grid; gap:16px; color:var(--ink); }
.dwh-blog .dwh-blog-article h2 { font:700 clamp(1.7rem,5vw,3.2rem)/1.1 var(--headline); }
.dwh-blog .dwh-blog-article h3 { font:700 1.4rem/1.2 var(--headline); }
.dwh-blog .dwh-blog-article img { width:100%; height:auto; max-height:65vh; object-fit:contain; border-radius:8px; }
.dwh-blog .dwh-blog-article :is(ul,blockquote) { margin:0; padding-inline-start:1.4rem; }
.dwh-blog .dwh-blog-article blockquote { border-inline-start:3px solid var(--accent); }
.dwh-blog .dwh-blog-article a { color:var(--accent); text-decoration:underline; }
`;
