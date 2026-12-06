import { fireEvent, render, screen, within } from '@testing-library/react';
import { deflateSync } from 'fflate';
import { MemoryRouter } from 'react-router-dom';
import FAQAccordionPage from './FAQAccordionPage';
import FAQEmbedTestPage from './FAQEmbedTestPage';
import { createFAQDraftBackup, importFAQDraftBackup, listFAQDrafts, readFAQDraft, saveFAQDraft } from './faqAccordionDrafts';
import { createFAQPreviewPayload, readFAQPreviewPayload } from './faqEmbedShare';

const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const fill = (label: string | RegExp, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const embed = () => screen.getByRole<HTMLTextAreaElement>('textbox', { name: 'Generated embed code' }).value;
function questionLink(question: string) {
  const template = document.createElement('template');
  template.innerHTML = embed();
  const links = Array.from(template.content.querySelectorAll('.dwh-faq-share a'));
  return links.find((link) => link.getAttribute('aria-label') === 'Copy link to ' + question)?.getAttribute('href');
}
const draftStatus = () => screen.getByRole('status', { name: 'Draft status' });
const openDefaultPicker = () => fireEvent.click(screen.getByText('Choose items to open by default'));
const chooseDefault = (kind: string, label: string) =>
  fireEvent.click(screen.getByRole('checkbox', { name: `Open ${kind} ${label} by default` }));

function dragTo(handle: string, target: Element) {
  const source = screen.getByTitle(handle);
  const dataTransfer = { setData: jest.fn() };
  fireEvent.dragStart(source, { dataTransfer });
  fireEvent.dragOver(target, { dataTransfer });
  fireEvent.drop(target, { dataTransfer });
  fireEvent.dragEnd(source, { dataTransfer });
}

beforeEach(() => localStorage.clear());
afterEach(() => jest.restoreAllMocks());

test('opens an unsaved test snapshot without local storage and keeps template layout in saved backups', () => {
  const view = render(<FAQAccordionPage />, { wrapper: MemoryRouter });
  fill('Title', 'My unsaved FAQ — 日本語');
  click('Style');
  click('Night Desk');
  expect(screen.getByLabelText('Question style')).toHaveValue('accent');
  expect(screen.getByLabelText('Layout')).toHaveValue('2');
  expect(screen.getByText('What is your return policy?', { exact: true })).toBeVisible();
  const launch = screen.getByRole('link', { name: 'Test embed' });
  const testUrl = new URL(launch.getAttribute('href')!, 'http://localhost');
  const anchor = questionLink('What is your return policy?');
  const fragment = new URLSearchParams(testUrl.hash.slice(1));
  expect(fragment.get('preview')).toMatch(/^1\./);
  fragment.set('question', anchor!.slice(1));
  testUrl.hash = fragment.toString();
  fireEvent.click(launch);
  expect(listFAQDrafts()).toEqual([]);

  click('Drafts');
  fill('Draft name', 'My FAQ');
  click('Save draft');
  const drafts = listFAQDrafts();
  const backup = createFAQDraftBackup(drafts);
  const settings = drafts[0].settings;

  view.unmount();
  localStorage.clear();
  const testView = render(<MemoryRouter initialEntries={[testUrl.pathname + testUrl.search + testUrl.hash]}><FAQEmbedTestPage /></MemoryRouter>);
  const widget = screen.getByRole('region', { name: 'My unsaved FAQ — 日本語' });
  expect(widget).toHaveAttribute('data-row-style', 'accent');
  expect(widget).toHaveAttribute('data-columns', '2');
  expect(widget.querySelector('.dwh-faq-item')?.id).toBe(anchor?.slice(1));
  expect(screen.getByRole('button', { name: 'Copy preview link' })).toBeVisible();
  testView.unmount();
  localStorage.clear();
  expect(importFAQDraftBackup(backup).imported).toBe(1);
  expect(listFAQDrafts()[0].settings).toMatchObject({ rowStyle: 'accent', columns: 2 });
  render(<MemoryRouter initialEntries={[testUrl.pathname + testUrl.search + '#preview=1.invalid']}><FAQEmbedTestPage /></MemoryRouter>);
  expect(screen.getByText(/This preview link is invalid or incomplete/)).toBeVisible();

  const missing = createFAQPreviewPayload({ ...settings, title: 'a'.repeat(256 * 1024) });
  expect(missing).toBeNull();
  const categorized = createFAQPreviewPayload({ ...settings, useCategories: true })!;
  expect(readFAQPreviewPayload(categorized)?.faqs).toEqual([]);
});

test('shares a larger categorized FAQ and rejects oversized expanded snapshots', () => {
  const editor = render(<FAQAccordionPage />, { wrapper: MemoryRouter });
  click('Drafts');
  fill('Draft name', 'Support library');
  click('Save draft');
  editor.unmount();

  const [draft] = listFAQDrafts();
  const categories = Array.from({ length: 6 }, (_, group) => ({
    id: 'group-' + group,
    name: 'Support topic ' + group,
    faqs: Array.from({ length: 16 }, (_, item) => ({
      id: 'item-' + group + '-' + item,
      question: 'Question ' + group + '-' + item,
      answer: ('<p>Open your account to review the request and contact support for next steps. Ref '
        + group + '-' + item + ' \u2014 \u65e5\u672c\u8a9e.</p>').repeat(8),
    })),
  }));
  const settings = { ...draft.settings, title: 'Support library', useCategories: true, faqs: [], categories };
  expect(new TextEncoder().encode(JSON.stringify(settings)).length).toBeGreaterThan(60_000);
  const payload = createFAQPreviewPayload(settings)!;
  expect(payload).toMatch(/^2\./);
  expect(payload.length).toBeLessThan(32_000);
  expect(readFAQPreviewPayload(payload)).toEqual(settings);

  localStorage.clear();
  const question = 'faq-' + draft.id + ':item-5-15';
  const hash = new URLSearchParams({ preview: payload, question });
  render(<MemoryRouter initialEntries={['/faq-accordion/test?widget=' + draft.id + '#' + hash]}>
    <FAQEmbedTestPage />
  </MemoryRouter>);
  const widget = screen.getByRole('region', { name: 'Support library' });
  const last = Array.from(widget.querySelectorAll('.dwh-faq-item')).pop();
  expect(last).toHaveAttribute('id', question);
  expect(last?.closest('.dwh-faq-group')?.querySelector('summary')).toHaveTextContent('Support topic 5');
  expect(readFAQPreviewPayload(payload.slice(0, Math.floor(payload.length / 2)))).toBeNull();

  const oversized = JSON.stringify({ ...settings, title: 'a'.repeat(256 * 1024) });
  const compressed: Uint8Array = deflateSync(new TextEncoder().encode(oversized));
  const encoded = btoa(Array.from(compressed, (byte) => String.fromCharCode(byte)).join(''))
    .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  expect(readFAQPreviewPayload('2.' + encoded)).toBeNull();
});

test('round trips both sets of questions, categorized answer links, styling, and opening behavior', () => {
  const view = render(<FAQAccordionPage />, { wrapper: MemoryRouter });
  fill('Title', 'Help with orders');
  fireEvent.click(screen.getByRole('checkbox', { name: 'Group questions into categories' }));
  click('+ Add Category');
  const category = screen.getByRole('heading', { name: 'New Category', level: 3 });
  category.textContent = 'Shipping';
  fireEvent.blur(category);
  click('+ Add FAQ to Shipping');
  click('Toggle answer for New Question');
  fireEvent.click(screen.getByText('Answer goes here...', { exact: true }));
  fill('Edit answer', 'Track your order online.');
  click('+ Add Link');
  fill('Link text', 'Track order');
  fill('URL', 'https://example.com/tracking');
  click('Insert Link');
  openDefaultPicker();
  chooseDefault('question', 'New Question');
  click('Style');
  click('Studio');
  fill(/^Border Radius/, '23');
  const originalEmbed = embed();
  expect(originalEmbed).toContain('https://example.com/tracking');

  click('Drafts');
  fill('Draft name', 'Shipping support');
  click('Save draft');
  expect(draftStatus()).toHaveTextContent('Draft saved.');
  const [draft] = listFAQDrafts();
  expect(draft.settings.faqs[0].question).toBe('What is your return policy?');
  expect(draft.settings.borderRadius).toBe(23);

  view.unmount();
  const backup = createFAQDraftBackup(listFAQDrafts());
  localStorage.clear();
  expect(importFAQDraftBackup('\uFEFF' + backup)).toEqual({ imported: 1, skipped: 0, failed: 0 });
  expect(readFAQDraft(draft.id)).toEqual(draft);
  render(<MemoryRouter initialEntries={['/faq-accordion?draft=' + draft.id]}><FAQAccordionPage /></MemoryRouter>);
  expect(screen.getByRole('heading', { name: 'Shipping', level: 3 })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Track order' })).toHaveAttribute('href', 'https://example.com/tracking');
  expect(embed()).toBe(originalEmbed);
});

test('skips existing drafts and rejects malformed backups before writing anything', () => {
  render(<FAQAccordionPage />, { wrapper: MemoryRouter });
  click('Drafts');
  fill('Draft name', 'Current FAQ');
  click('Save draft');
  const [original] = listFAQDrafts();
  const backup = createFAQDraftBackup([original]);
  saveFAQDraft(original.id, 'Newer local name', { ...original.settings, title: 'Newer local title' });
  expect(importFAQDraftBackup(backup)).toEqual({ imported: 0, skipped: 1, failed: 0 });
  expect(readFAQDraft(original.id)?.name).toBe('Newer local name');
  expect(readFAQDraft(original.id)?.settings.title).toBe('Newer local title');

  const valid = { ...original, id: 'ready-to-import' };
  const invalid = { ...original, id: 'invalid', settings: { ...original.settings, borderRadius: -1 } };
  expect(() => importFAQDraftBackup(createFAQDraftBackup([valid, invalid]))).toThrow('No drafts were imported.');
  expect(() => importFAQDraftBackup(createFAQDraftBackup([valid, valid]))).toThrow('No drafts were imported.');
  expect(() => importFAQDraftBackup(backup.replace('"version": 1', '"version": 2'))).toThrow('version is not supported');
  expect(readFAQDraft(valid.id)).toBeNull();
  expect(readFAQDraft(invalid.id)).toBeNull();
});

test('renames only the saved copy and duplicates the working FAQ under a new name', () => {
  jest.spyOn(window, 'confirm').mockReturnValue(false);
  render(<FAQAccordionPage />, { wrapper: MemoryRouter });
  fill('Title', 'Original content');
  const originalQuestionLink = questionLink('What is your return policy?');
  expect(originalQuestionLink).toMatch(/^#faq-.*:1$/);
  click('Drafts');
  fill('Draft name', 'Main FAQ');
  click('Save draft');
  const [original] = listFAQDrafts();
  expect(questionLink('What is your return policy?')).toBe(originalQuestionLink);
  click('Content');
  fill('Title', 'Draft working copy');
  click('Drafts');
  fill('Draft name', 'Renamed FAQ');
  click('Rename');
  expect(readFAQDraft(original.id)?.name).toBe('Renamed FAQ');
  expect(readFAQDraft(original.id)?.settings.title).toBe('Original content');
  expect(screen.getByText('Unsaved changes')).toBeInTheDocument();
  click('New draft');
  expect(window.confirm).toHaveBeenCalled();
  expect(screen.getByRole('heading', { name: 'Draft working copy' })).toBeInTheDocument();

  click('Duplicate');
  expect(draftStatus()).toHaveTextContent('Draft duplicated.');
  expect(screen.getByLabelText('Draft name')).toHaveValue('Renamed FAQ (copy)');
  expect(questionLink('What is your return policy?')).not.toBe(originalQuestionLink);
  const duplicate = listFAQDrafts().find(({ id }) => id !== original.id);
  expect(duplicate?.settings.title).toBe('Draft working copy');
  click('New draft');
  fill('Saved draft', original.id);
  click('Open draft');
  expect(screen.getByLabelText('Draft name')).toHaveValue('Renamed FAQ');
  expect(screen.getByRole('heading', { name: 'Original content' })).toBeInTheDocument();
  expect(questionLink('What is your return policy?')).toBe(originalQuestionLink);
});

test('keeps the working FAQ and reports storage failure', () => {
  jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('Storage full'); });
  render(<FAQAccordionPage />, { wrapper: MemoryRouter });
  fill('Title', 'Keep these changes');
  click('Drafts');
  fill('Draft name', 'A draft');
  click('Save draft');
  expect(draftStatus()).toHaveTextContent('Could not save the draft');
  expect(screen.getByRole('heading', { name: 'Keep these changes' })).toBeInTheDocument();
});

test('searches questions and visible answer text across categories after a backup round trip', () => {
  const view = render(<FAQAccordionPage />, { wrapper: MemoryRouter });
  expect(screen.queryByRole('searchbox', { name: 'Search FAQs' })).not.toBeInTheDocument();
  click('Drafts');
  fill('Draft name', 'Store FAQ');
  click('Save draft');
  const [draft] = listFAQDrafts();
  const oldDraft = { ...draft, id: 'old-faq', settings: { ...draft.settings, showSearch: undefined, showBulkControls: undefined } };
  const searchable = {
    ...draft.settings, useCategories: true, showSearch: true,
    categories: [
      { id: 'delivery', name: 'Delivery', faqs: [
        { id: 'tracking', question: 'Where is my package?', answer: '<p>Find a <a href="https://example.com/private-path">tracking number</a> online.</p>' },
      ] },
      { id: 'returns', name: 'Returns', faqs: [
        { id: 'return-label', question: 'Where is my return tracking number?', answer: 'Open your return confirmation.' },
      ] },
      { id: 'payment', name: 'Payment', faqs: [
        { id: 'card', question: 'Can I pay by card?', answer: 'Yes.' },
      ] },
    ],
  };
  const saved = saveFAQDraft(draft.id, draft.name, searchable);
  const backup = createFAQDraftBackup([saved, oldDraft]);
  view.unmount();
  localStorage.clear();
  expect(importFAQDraftBackup(backup)).toEqual({ imported: 2, skipped: 0, failed: 0 });
  const restored = render(<MemoryRouter initialEntries={['/faq-accordion?draft=' + draft.id]}><FAQAccordionPage /></MemoryRouter>);
  expect(screen.getByRole('searchbox', { name: 'Search FAQs' })).toHaveValue('');
  fill('Search FAQs', '  TRACKING  NUMBER  ');
  expect(screen.getByText('2 matching questions.')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Toggle answer for Where is my package?' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Toggle answer for Where is my return tracking number?' })).toBeInTheDocument();
  expect(screen.queryByRole('heading', { name: 'Payment' })).not.toBeInTheDocument();
  click('Toggle answer for Where is my package?');
  expect(screen.getByRole('link', { name: 'tracking number' })).toHaveAttribute('href', 'https://example.com/private-path');
  expect(embed()).toContain('data-faq-search="where is my package? find a tracking number online.');
  fill('Search FAQs', 'private-path');
  expect(screen.getByText('No matching questions.')).toBeInTheDocument();
  fill('Search FAQs', '');
  expect(screen.getByRole('button', { name: 'Toggle category Delivery' })).toHaveAttribute('aria-expanded', 'false');
  expect(screen.getByRole('heading', { name: 'Payment' })).toBeInTheDocument();
  restored.unmount();

  render(<MemoryRouter initialEntries={['/faq-accordion?draft=' + oldDraft.id]}><FAQAccordionPage /></MemoryRouter>);
  expect(screen.queryByRole('searchbox', { name: 'Search FAQs' })).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Expand All' })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('checkbox', { name: 'Show search bar' }));
  fill('Search FAQs', 'credit cards');
  expect(screen.getByText('1 matching question.')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Toggle answer for What payment methods do you accept?' })).toBeInTheDocument();
  click('Drafts');
  click('Save draft');
  expect(readFAQDraft(oldDraft.id)?.settings.showSearch).toBe(true);
});

test('optionally expands and collapses a flat FAQ and keeps single-open behavior for individual questions', () => {
  render(<FAQAccordionPage />, { wrapper: MemoryRouter });
  const first = 'Toggle answer for What is your return policy?';
  const second = 'Toggle answer for How long does shipping take?';
  expect(screen.queryByRole('button', { name: 'Expand All' })).not.toBeInTheDocument();
  expect(embed()).not.toContain('data-faq-bulk');
  fireEvent.click(screen.getByRole('checkbox', { name: 'Show Expand All and Collapse All' }));
  click('Expand All');
  expect(screen.getAllByRole('button', { name: /Toggle answer for/, expanded: true })).toHaveLength(4);
  click(first);
  expect(screen.getAllByRole('button', { name: /Toggle answer for/, expanded: true })).toHaveLength(3);
  click(first);
  expect(screen.getAllByRole('button', { name: /Toggle answer for/, expanded: true })).toHaveLength(1);
  expect(screen.getByRole('button', { name: second })).toHaveAttribute('aria-expanded', 'false');
  click('Collapse All');
  expect(screen.getAllByRole('button', { name: /Toggle answer for/, expanded: false })).toHaveLength(4);
  expect(embed()).toContain('data-faq-bulk="expand">Expand All');
});

test('uses the current FAQ search results and restores the bulk controls setting from a backup', () => {
  const view = render(<FAQAccordionPage />, { wrapper: MemoryRouter });
  click('Drafts');
  fill('Draft name', 'FAQ with opening controls');
  click('Save draft');
  const [draft] = listFAQDrafts();
  const saved = saveFAQDraft(draft.id, draft.name, {
    ...draft.settings, useCategories: true, showSearch: true,
    categories: [
      { id: 'delivery', name: 'Delivery', faqs: [{ id: 'tracking', question: 'Track a package', answer: 'Find your tracking code.' }] },
      { id: 'returns', name: 'Returns', faqs: [{ id: 'return-label', question: 'Track a return', answer: 'Find your tracking code.' }] },
      { id: 'payment', name: 'Payment', faqs: [{ id: 'card', question: 'Pay by card', answer: 'We accept credit cards.' }] },
    ],
  });
  view.unmount();
  const secondView = render(<MemoryRouter initialEntries={['/faq-accordion?draft=' + saved.id]}><FAQAccordionPage /></MemoryRouter>);
  fireEvent.click(screen.getByRole('checkbox', { name: 'Show Expand All and Collapse All' }));
  click('Expand All');
  expect(screen.getByRole('button', { name: 'Toggle answer for Pay by card' })).toHaveAttribute('aria-expanded', 'true');
  fill('Search FAQs', 'tracking code');
  click('Collapse All');
  expect(screen.getAllByRole('button', { name: /Toggle category/, expanded: false })).toHaveLength(2);
  click('Expand All');
  expect(screen.getAllByRole('button', { name: /Toggle answer for/, expanded: true })).toHaveLength(2);
  click('Collapse All');
  fill('Search FAQs', 'unknown');
  expect(screen.getByRole('button', { name: 'Expand All' })).toBeDisabled();
  fill('Search FAQs', '');
  expect(screen.getByRole('button', { name: 'Toggle answer for Pay by card' })).toHaveAttribute('aria-expanded', 'true');
  expect(screen.getByRole('button', { name: 'Toggle answer for Track a return' })).toHaveAttribute('aria-expanded', 'false');
  click('Drafts');
  click('Save draft');
  const backup = createFAQDraftBackup(listFAQDrafts());
  secondView.unmount();
  localStorage.clear();
  expect(importFAQDraftBackup(backup)).toEqual({ imported: 1, skipped: 0, failed: 0 });
  render(<MemoryRouter initialEntries={['/faq-accordion?draft=' + saved.id]}><FAQAccordionPage /></MemoryRouter>);
  expect(screen.getByRole('checkbox', { name: 'Show Expand All and Collapse All' })).toBeChecked();
  click('Expand All');
  expect(screen.getAllByRole('button', { name: /Toggle answer for/, expanded: true })).toHaveLength(3);
  expect(embed()).toContain('data-faq-bulk="collapse">Collapse All');
});

test('dragging a flat question updates the preview and embed, and saving and importing preserve its order', () => {
  const view = render(<FAQAccordionPage />, { wrapper: MemoryRouter });
  const first = 'What is your return policy?';
  const second = 'How long does shipping take?';
  openDefaultPicker();
  chooseDefault('question', first);
  chooseDefault('question', second);
  const target = screen.getByRole('button', { name: 'Toggle answer for ' + second }).closest('.faq-card')!;
  dragTo('Drag to reorder question ' + first, target);
  expect(screen.getAllByRole('button', { name: /Toggle answer for/ }).slice(0, 2).map((button) => button.getAttribute('aria-label')))
    .toEqual(['Toggle answer for ' + second, 'Toggle answer for ' + first]);
  expect(embed().indexOf(second)).toBeLessThan(embed().indexOf(first));
  expect(screen.getByRole('button', { name: 'Toggle answer for ' + first })).toHaveAttribute('aria-expanded', 'true');
  expect(screen.getByRole('button', { name: 'Toggle answer for ' + second })).toHaveAttribute('aria-expanded', 'true');
  click('Toggle answer for ' + first);
  click('Reset preview');
  expect(screen.getByRole('button', { name: 'Toggle answer for ' + first })).toHaveAttribute('aria-expanded', 'true');
  expect(screen.getByRole('button', { name: 'Toggle answer for ' + second })).toHaveAttribute('aria-expanded', 'true');

  click('Drafts');
  fill('Draft name', 'Reordered FAQ');
  click('Save draft');
  const [draft] = listFAQDrafts();
  const expectedCode = embed();
  const backup = createFAQDraftBackup([draft]);
  view.unmount();
  localStorage.clear();
  importFAQDraftBackup(backup);
  render(<MemoryRouter initialEntries={['/faq-accordion?draft=' + draft.id]}><FAQAccordionPage /></MemoryRouter>);
  expect(embed()).toBe(expectedCode);
  expect(readFAQDraft(draft.id)?.settings.faqs.map(({ question }) => question).slice(0, 2)).toEqual([second, first]);
});

test('restores independent category and question defaults from drafts and JSON, and preserves legacy first-question defaults', () => {
  const editor = render(<FAQAccordionPage />, { wrapper: MemoryRouter });
  click('Drafts');
  fill('Draft name', 'FAQs');
  click('Save draft');
  const [draft] = listFAQDrafts();
  const legacy = saveFAQDraft(draft.id, draft.name, {
    ...draft.settings, defaultOpen: true, useCategories: true,
    categories: [
      { id: 'shipping', name: 'Shipping', faqs: [
        { id: 'delivery', question: 'Delivery times', answer: 'Ships in two days.' },
        { id: 'tracking', question: 'Tracking', answer: 'Use your tracking number.' },
      ] },
      { id: 'billing', name: 'Billing', faqs: [] },
      { id: 'returns', name: 'Returns', faqs: [{ id: 'refund', question: 'Refund timing', answer: 'Allow one week.' }] },
    ],
  });
  editor.unmount();
  const route = '/faq-accordion?draft=' + legacy.id;
  const view = render(<MemoryRouter initialEntries={[route]}><FAQAccordionPage /></MemoryRouter>);
  expect(screen.getByRole('button', { name: 'Toggle answer for Delivery times' })).toHaveAttribute('aria-expanded', 'true');
  openDefaultPicker();
  chooseDefault('question', 'Delivery times');
  chooseDefault('question', 'Tracking');
  chooseDefault('question', 'Refund timing');
  chooseDefault('category', 'Billing');
  expect(screen.getByRole('button', { name: 'Toggle category Billing' })).toHaveAttribute('aria-expanded', 'true');
  expect(screen.getByRole('button', { name: 'Toggle answer for Tracking' })).toHaveAttribute('aria-expanded', 'true');
  expect(screen.getByRole('button', { name: 'Toggle answer for Refund timing' })).toHaveAttribute('aria-expanded', 'true');
  chooseDefault('category', 'Returns');
  expect(screen.getByRole('checkbox', { name: 'Open question Refund timing by default' })).not.toBeChecked();
  expect(screen.getByRole('button', { name: 'Toggle category Returns' })).toHaveAttribute('aria-expanded', 'false');

  const before = embed();
  click('Toggle category Billing');
  expect(embed()).toBe(before);
  click('Drafts');
  click('Save draft');
  const backup = createFAQDraftBackup(listFAQDrafts());
  view.unmount();
  localStorage.clear();
  importFAQDraftBackup(backup);
  expect(readFAQDraft(legacy.id)?.settings).toMatchObject({
    defaultOpenQuestionIds: expect.arrayContaining(['tracking', '1']), defaultOpenCategoryIds: ['billing'],
  });
  render(<MemoryRouter initialEntries={[route]}><FAQAccordionPage /></MemoryRouter>);
  expect(embed()).toBe(before);
  expect(screen.getByRole('button', { name: 'Toggle category Billing' })).toHaveAttribute('aria-expanded', 'true');
  expect(screen.getByRole('button', { name: 'Toggle answer for Delivery times' })).toHaveAttribute('aria-expanded', 'false');
  expect(screen.getByRole('button', { name: 'Toggle answer for Tracking' })).toHaveAttribute('aria-expanded', 'true');
});

test('resetting the preview clears the search and restores defaults while preserving edits and the saved draft', () => {
  const newEditor = render(<FAQAccordionPage />, { wrapper: MemoryRouter });
  click('Drafts');
  fill('Draft name', 'Shipping FAQs');
  click('Save draft');
  const [draft] = listFAQDrafts();
  const saved = saveFAQDraft(draft.id, draft.name, {
    ...draft.settings, useCategories: true, showSearch: true, showBulkControls: true,
    defaultOpenQuestionIds: ['tracking'], defaultOpenCategoryIds: ['billing'],
    categories: [
      { id: 'shipping', name: 'Shipping', faqs: [
        { id: 'tracking', question: 'Track my order', answer: 'Find your tracking number.' },
        { id: 'delivery', question: 'Delivery timing', answer: 'Usually ships in two days.' },
      ] },
      { id: 'billing', name: 'Billing', faqs: [{ id: 'payment', question: 'Pay by card?', answer: 'Yes.' }] },
      { id: 'returns', name: 'Returns', faqs: [{ id: 'refund', question: 'Refund timing', answer: 'Allow one week.' }] },
    ],
  });
  newEditor.unmount();
  render(<MemoryRouter initialEntries={['/faq-accordion?draft=' + saved.id]}><FAQAccordionPage /></MemoryRouter>);
  fill('Title', 'Unsaved heading');
  const before = embed();
  click('Expand All');
  fill('Search FAQs', 'refund');
  click('Collapse All');
  expect(screen.queryByRole('button', { name: 'Toggle category Shipping' })).not.toBeInTheDocument();
  click('Reset preview');
  expect(screen.getByRole('searchbox', { name: 'Search FAQs' })).toHaveValue('');
  expect(screen.getByRole('button', { name: 'Toggle category Shipping' })).toHaveAttribute('aria-expanded', 'true');
  expect(screen.getByRole('button', { name: 'Toggle category Billing' })).toHaveAttribute('aria-expanded', 'true');
  expect(screen.getByRole('button', { name: 'Toggle category Returns' })).toHaveAttribute('aria-expanded', 'false');
  expect(screen.getByRole('button', { name: 'Toggle answer for Track my order' })).toHaveAttribute('aria-expanded', 'true');
  expect(screen.getByRole('button', { name: 'Toggle answer for Delivery timing' })).toHaveAttribute('aria-expanded', 'false');
  expect(screen.getByRole('button', { name: 'Toggle answer for Pay by card?' })).toHaveAttribute('aria-expanded', 'false');
  expect(screen.getByLabelText('Title')).toHaveValue('Unsaved heading');
  expect(embed()).toBe(before);
  expect(readFAQDraft(saved.id)).toEqual(saved);
});

test('moves questions across categories and preserves the destination order in a draft and JSON backup', () => {
  const view = render(<FAQAccordionPage />, { wrapper: MemoryRouter });
  fireEvent.click(screen.getByRole('checkbox', { name: 'Group questions into categories' }));
  function addCategory(name: string) {
    click('+ Add Category');
    const heading = screen.getByRole('heading', { name: 'New Category', level: 3 });
    heading.textContent = name;
    fireEvent.blur(heading);
    return heading.closest('.faq-category')!;
  }
  function addQuestion(category: Element, name: string) {
    fireEvent.click(within(category as HTMLElement).getByRole('button', { name: /^\+ Add FAQ to/ }));
    fireEvent.click(within(category as HTMLElement).getByText('New Question', { exact: true }));
    const input = within(category as HTMLElement).getByDisplayValue('New Question');
    fireEvent.change(input, { target: { value: name } });
    fireEvent.blur(input);
  }
  const shipping = addCategory('Shipping');
  addQuestion(shipping, 'Delivery window');
  addQuestion(shipping, 'Tracking link');
  const sharedLink = questionLink('Tracking link');
  expect(sharedLink).toMatch(/^#faq-/);
  const returns = addCategory('Returns');
  addQuestion(returns, 'Return window');
  const billing = addCategory('Billing');
  click('Toggle category Billing');
  const earlier = within(shipping as HTMLElement).getByRole('button', { name: 'Move question Tracking link up' });
  fireEvent.click(earlier);
  expect(earlier).toHaveFocus();
  expect(earlier).toHaveAttribute('aria-disabled', 'true');

  click('Toggle answer for Tracking link');
  fireEvent.click(screen.getByText('Answer goes here...', { exact: true }));
  fill('Edit answer', 'Follow your package here.');
  click('+ Add Link');
  fill('Link text', 'Track parcel');
  fill('URL', 'https://example.com/tracking');
  click('Insert Link');
  const otherQuestion = within(returns as HTMLElement).getByRole('button', { name: 'Toggle answer for Return window' }).closest('.faq-card')!;
  dragTo('Drag to reorder question Tracking link', otherQuestion);
  expect(questionLink('Tracking link')).toBe(sharedLink);
  expect(within(shipping as HTMLElement).queryByRole('button', { name: 'Toggle answer for Tracking link' })).not.toBeInTheDocument();
  expect(within(returns as HTMLElement).getByRole('link', { name: 'Track parcel' })).toHaveAttribute('href', 'https://example.com/tracking');

  dragTo('Drag to reorder question Delivery window', within(billing as HTMLElement).getByRole('heading', { name: 'Billing' }));
  expect(within(billing as HTMLElement).getByRole('button', { name: 'Toggle answer for Delivery window' })).toBeInTheDocument();
  const select = within(billing as HTMLElement).getByRole('combobox', { name: 'Move question Delivery window to category' });
  const returnsOption = within(select).getByRole<HTMLOptionElement>('option', { name: 'Returns' });
  fireEvent.change(select, { target: { value: returnsOption.value } });
  const movedSelect = within(returns as HTMLElement).getByRole('combobox', { name: 'Move question Delivery window to category' });
  expect(movedSelect).toHaveFocus();

  dragTo('Drag to reorder category Shipping', returns);
  expect(screen.getAllByRole('heading', { level: 3 }).filter((heading) => heading.closest('.faq-category')).map((heading) => heading.textContent))
    .toEqual(['Returns', 'Shipping', 'Billing']);
  expect(embed().indexOf('Tracking link')).toBeLessThan(embed().indexOf('Return window'));
  expect(embed().indexOf('Return window')).toBeLessThan(embed().indexOf('Delivery window'));

  click('Drafts');
  fill('Draft name', 'Reordered categories');
  click('Save draft');
  const [draft] = listFAQDrafts();
  const backup = createFAQDraftBackup([draft]);
  const expectedCode = embed();
  view.unmount();
  localStorage.clear();
  importFAQDraftBackup(backup);
  render(<MemoryRouter initialEntries={['/faq-accordion?draft=' + draft.id]}><FAQAccordionPage /></MemoryRouter>);
  expect(embed()).toBe(expectedCode);
  expect(questionLink('Tracking link')).toBe(sharedLink);
  expect(readFAQDraft(draft.id)?.settings.categories.map(({ name, faqs }) => [name, ...faqs.map(({ question }) => question)]))
    .toEqual([['Returns', 'Tracking link', 'Return window', 'Delivery window'], ['Shipping'], ['Billing']]);
});
