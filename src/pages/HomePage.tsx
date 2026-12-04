import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import HomeWidgetPreview, { homeWidgets } from '../components/HomeWidgetPreview';
import './HomePage.css';
import { listPopupDrafts, popupDraftUrl } from './popupDrafts';

const categories = [
  { id: 'all', label: 'All' },
  { id: 'website', label: 'Website widgets' },
  { id: 'email', label: 'Email templates' },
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
  const [search, setSearch] = useState('');
  const [reportStatus, setReportStatus] = useState('');
  const reportDialog = useRef<HTMLDialogElement>(null);
  const searchInput = useRef<HTMLInputElement>(null);
  const query = search.trim().toLowerCase();
  const results = homeWidgets.filter((widget) => (
    (category === 'all' || widget.category === category)
    && [widget.title, widget.description].some((text) => text.toLowerCase().includes(query))
  ));

  function clearFilters() {
    setSearch('');
    setCategory('all');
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
      <header className="deco-header deco-container">
        <a className="deco-brand" href="/" aria-label="DecoStudio home">
          DecoStudio<span aria-hidden="true">.</span>
        </a>
        <nav aria-label="Homepage">
          <a href="#widgets-grid">Widget library</a>
          <button type="button" onClick={openReport}>Report an issue</button>
        </nav>
      </header>

      <main>
        <section className="deco-hero deco-container" aria-labelledby="deco-title">
          <div className="deco-intro">
            <h1 id="deco-title">Build a widget.<br /><em>Make it yours.</em></h1>
            <p>Customize website widgets and email templates. Preview the result and copy the code when you’re ready.</p>
            <a className="deco-primary" href="#widgets-grid">Browse the library <span aria-hidden="true">↓</span></a>
          </div>

          <div className="deco-demo">
            <div className="deco-demo-top">
              <h2>FAQ Accordion</h2>
              <span>Interactive demo</span>
            </div>
            <div className="deco-questions">
              {faqs.map(({ question, answer }, index) => (
                <details key={question} name="decostudio-faq-demo" open={index === 0}>
                  <summary>{question}</summary>
                  <p>{answer}</p>
                </details>
              ))}
            </div>
            <Link className="deco-text-link" to="/faq-accordion">Customize an FAQ <span aria-hidden="true">↗</span></Link>
          </div>
        </section>

        <section className="deco-library" id="widgets-grid" aria-labelledby="deco-library-title">
          <div className="deco-container">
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
            <div className="deco-library-title">
              <h2 id="deco-library-title">Widget library</h2>
              <label className="deco-search">
                <span className="deco-visually-hidden">Search widgets and templates</span>
                <span className="deco-search-icon" aria-hidden="true" />
                <input
                  ref={searchInput}
                  type="search"
                  value={search}
                  placeholder="Search widgets and templates"
                  onChange={(event) => setSearch(event.target.value)}
                />
              </label>
            </div>

            <div className="deco-library-tools">
              <div className="deco-filters" role="group" aria-label="Filter by category">
                {categories.map(({ id, label }) => (
                  <button key={id} type="button" aria-pressed={id === category} onClick={() => setCategory(id)}>
                    {label}
                  </button>
                ))}
              </div>
              <p className="deco-count" role="status">{results.length} {results.length === 1 ? 'result' : 'results'}</p>
            </div>

            {results.length > 0 ? (
              <ul className="deco-grid">
                {results.map((widget) => (
                  <li key={widget.id} className="deco-widget">
                    <HomeWidgetPreview id={widget.id} />
                    <div className="deco-widget-info">
                      <h3>{widget.title}</h3>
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
                <h3>No matches</h3>
                <p>Try a different search or category.</p>
                <button type="button" onClick={clearFilters}>Clear filters</button>
              </div>
            )}
          </div>
        </section>
      </main>

      <footer className="deco-footer deco-container">
        <a className="deco-brand" href="/" aria-label="DecoStudio home">DecoStudio<span aria-hidden="true">.</span></a>
      </footer>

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
