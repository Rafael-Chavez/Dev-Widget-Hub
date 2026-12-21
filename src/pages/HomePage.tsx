import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import HomeWidgetPreview, { homeWidgets, widgetCollections } from '../components/HomeWidgetPreview';
import './HomePage.css';
import { listPopupDrafts, popupDraftUrl } from './popupDrafts';

const categories = [
  { id: 'all', label: 'All' },
  { id: 'website', label: 'Website widgets' },
  { id: 'email', label: 'Email templates' },
] as const;
const collections = [
  ['all', 'All collections'], ...Object.entries(widgetCollections),
] as const;

const faqs = [
  {
    question: 'Can I match my brand?',
    answer: 'Yes. Adjust the colors, type, and layout to fit your site.',
  },
  {
    question: 'How do I add a widget to my site?',
    answer: 'Copy the embed code from the builder and paste it into an HTML block on your site.',
  },
  {
    question: 'Can I preview it first?',
    answer: 'Open a builder to see your widget while you customize it.',
  },
];

function HomePage() {
  const [recentDraft, setRecentDraft] = useState(() => listPopupDrafts()[0]);
  useEffect(() => {
    const refresh = () => setRecentDraft(listPopupDrafts()[0]);
    window.addEventListener('storage', refresh);
    return () => window.removeEventListener('storage', refresh);
  }, []);
  const [category, setCategory] = useState<(typeof categories)[number]['id']>('all');
  const [collection, setCollection] = useState('all');
  const [readyOnly, setReadyOnly] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [view, setView] = useState<'grid' | 'list'>('grid');
  const [sort, setSort] = useState('featured');
  const [search, setSearch] = useState('');
  const [reportStatus, setReportStatus] = useState('');
  const reportDialog = useRef<HTMLDialogElement>(null);
  const searchInput = useRef<HTMLInputElement>(null);
  const query = search.trim().toLowerCase();
  const hasFilters = Boolean(query || category !== 'all' || collection !== 'all' || readyOnly);
  const results = homeWidgets.filter((widget) => (
    (category === 'all' || widget.category === category)
    && (collection === 'all' || widget.collection === collection)
    && (!readyOnly || widget.available)
    && [widget.title, widget.description, widgetCollections[widget.collection]].some((text) => text.toLowerCase().includes(query))
  ));
  if (sort === 'title') results.sort((first, second) => first.title.localeCompare(second.title));

  function clearFilters() {
    setSearch('');
    setCategory('all');
    setCollection('all');
    setReadyOnly(false);
    searchInput.current?.focus();
  }

  function openReport() {
    setReportStatus('');
    reportDialog.current?.showModal();
  }

  function handleReportSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const issueType = fields.get('issueType');
    const subject = 'DecoStudio Issue Report - ' + issueType;
    const body = [
      'Issue Type: ' + issueType,
      'Widget: ' + fields.get('widget'),
      'User Email: ' + (fields.get('email') || 'Not provided'),
      '',
      'Description:',
      fields.get('description'),
    ].join('\n');
    window.location.href = 'mailto:info@detailatl.com?subject='
      + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
    setReportStatus('Send the draft from your email app to submit your report.');
  }

  return (
    <div className="deco-home">
      <main className="deco-shell">
        <section aria-labelledby="deco-library-title">
          <header className="deco-header">
            <a className="deco-brand" href="/" aria-label="DecoStudio home">
              <span className="deco-brand-mark" aria-hidden="true"><i /><i /><i /></span>
              DecoStudio
            </a>
            <label className="deco-search">
              <span className="deco-visually-hidden">Search widgets and templates</span>
              <span className="deco-search-icon" aria-hidden="true" />
              <input ref={searchInput} type="search" value={search} placeholder="Search widgets and templates"
                onChange={(event) => setSearch(event.target.value)} />
            </label>
            <nav aria-label="Library tools">
              <a href="#faq-demo">FAQ demo</a>
              <button type="button" onClick={openReport}>Report an issue</button>
            </nav>
          </header>

          <div className="deco-mobile-bar">
            <button type="button" className="deco-secondary" aria-controls="deco-sidebar" aria-expanded={filtersOpen}
              onClick={() => setFiltersOpen(!filtersOpen)}>
              <span className="deco-filter-icon" aria-hidden="true" /> {filtersOpen ? 'Hide filters' : 'Filters'}
            </button>
          </div>

          <div className="deco-dashboard">
            <aside className="deco-sidebar" id="deco-sidebar" aria-labelledby="deco-filters-title" data-expanded={filtersOpen}>
              <div className="deco-sidebar-heading">
                <h2 id="deco-filters-title"><span className="deco-filter-icon" aria-hidden="true" /> Filters</h2>
                {hasFilters && <button type="button" className="deco-reset" onClick={clearFilters}>Reset filters</button>}
              </div>
              <fieldset className="deco-filter-group">
                <legend>Collections</legend>
                {collections.map(([id, label]) => (
                  <button key={id} type="button" aria-pressed={id === collection} onClick={() => setCollection(id)}>
                    {label}
                  </button>
                ))}
              </fieldset>
              <fieldset className="deco-filter-group">
                <legend>Availability</legend>
                <label className="deco-check">
                  <input type="checkbox" checked={readyOnly} onChange={(event) => setReadyOnly(event.target.checked)} />
                  Ready to customize
                </label>
              </fieldset>
            </aside>

            <div className="deco-catalog">
              <div className="deco-library-tools">
                <div className="deco-filters" role="group" aria-label="Filter by category">
                  {categories.map(({ id, label }) => (
                    <button key={id} type="button" aria-pressed={id === category} onClick={() => setCategory(id)}>
                      {label}
                    </button>
                  ))}
                </div>
                <div className="deco-view-tools">
                  <label className="deco-sort">
                    <span>Sort</span>
                    <select value={sort} onChange={(event) => setSort(event.target.value)}>
                      <option value="featured">Featured</option>
                      <option value="title">Name A–Z</option>
                    </select>
                  </label>
                  <div className="deco-view-switch" role="group" aria-label="Catalog view">
                    <button type="button" aria-label="Grid view" aria-pressed={view === 'grid'} onClick={() => setView('grid')}>
                      <span className="deco-view-grid" aria-hidden="true" />
                    </button>
                    <button type="button" aria-label="List view" aria-pressed={view === 'list'} onClick={() => setView('list')}>
                      <span className="deco-view-list" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
              <div className="deco-library">
                <div className="deco-library-title">
                  <h1 id="deco-library-title">Widget library</h1>
                  <p className="deco-count" role="status">{results.length} {results.length === 1 ? 'result' : 'results'}</p>
                </div>
                {recentDraft && (
                  <section className="deco-continue" aria-labelledby="deco-continue-title">
                    <div>
                      <h2 id="deco-continue-title">Continue editing</h2>
                      <p>{recentDraft.name}</p>
                    </div>
                    <Link className="deco-text-link" to={popupDraftUrl(recentDraft.id)} aria-label={'Open popup draft: ' + recentDraft.name}>
                      Open popup draft <span aria-hidden="true">↗</span>
                    </Link>
                  </section>
                )}

                {results.length > 0 ? (
                  <ul className="deco-grid" data-view={view} aria-label="Matching widgets">
                    {results.map((widget) => (
                      <li key={widget.id} className="deco-widget">
                        <HomeWidgetPreview id={widget.id} />
                        <div className="deco-widget-info">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                            <h2>{widget.title}</h2>
                            {widget.id === 'sales-notification' && (
                              <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-xs font-semibold text-indigo-900">
                                Enterprise<span className="sr-only"> for automatic DecoNetwork purchases</span>
                              </span>
                            )}
                          </div>
                          <p>{widget.description}</p>
                          {widget.available ? (
                            <Link
                              className="deco-text-link"
                              to={widget.route}
                              aria-label={widget.category === 'email' ? 'Browse email templates' : 'Customize ' + widget.title}
                            >
                              {widget.category === 'email' ? 'Browse templates' : 'Customize'} <span aria-hidden="true">↗</span>
                            </Link>
                          ) : <span className="deco-coming-soon">Coming soon</span>}
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div className="deco-empty">
                    <h2>No matches</h2>
                    <p>Try a different search or clear your filters.</p>
                    <button className="deco-secondary" type="button" onClick={clearFilters}>Clear filters</button>
                  </div>
                )}
                <section className="deco-demo" id="faq-demo" aria-labelledby="deco-faq-title">
                  <div className="deco-demo-top">
                    <h2 id="deco-faq-title">FAQ demo</h2>
                    <Link className="deco-text-link" to="/faq-accordion">Customize an FAQ <span aria-hidden="true">↗</span></Link>
                  </div>
                  <div className="deco-questions">
                    {faqs.map(({ question, answer }, index) => (
                      <details key={question} name="decostudio-faq-demo" open={index === 0}>
                        <summary>{question}</summary>
                        <p>{answer}</p>
                      </details>
                    ))}
                  </div>
                </section>
              </div>
            </div>
          </div>
        </section>
      </main>

      <dialog ref={reportDialog} className="deco-report" aria-labelledby="deco-report-title">
        <h2 id="deco-report-title">Report an issue</h2>
        <form onSubmit={handleReportSubmit}>
          <label>
            Issue type
            <select name="issueType">
              <option>Bug</option>
              <option>Responsive Issue</option>
              <option>Suggestion</option>
            </select>
          </label>
          <label>
            Widget
            <select name="widget" defaultValue="" required>
              <option value="" disabled>Select a widget</option>
              {homeWidgets.filter((widget) => widget.available).map((widget) => (
                <option key={widget.id}>{widget.title}</option>
              ))}
              <option>General / Multiple Widgets</option>
            </select>
          </label>
          <label>
            Your email (optional)
            <input name="email" type="email" />
          </label>
          <label>
            Description
            <textarea name="description" rows={4} required />
          </label>
          {reportStatus && <p role="status">{reportStatus}</p>}
          <div className="deco-report-actions">
            <button type="button" onClick={() => reportDialog.current?.close()}>Close</button>
            <button className="deco-primary" type="submit">Open email draft</button>
          </div>
        </form>
      </dialog>
    </div>
  );
}

export default HomePage;
