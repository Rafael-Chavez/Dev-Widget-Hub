import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import FAQAccordionPage from './FAQAccordionPage';
import { createFAQDraftBackup, importFAQDraftBackup, listFAQDrafts, readFAQDraft, saveFAQDraft } from './faqAccordionDrafts';

const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const fill = (label: string | RegExp, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const embed = () => screen.getByRole<HTMLTextAreaElement>('textbox', { name: 'Generated embed code' }).value;
const draftStatus = () => screen.getByRole('status', { name: 'Draft status' });

beforeEach(() => localStorage.clear());
afterEach(() => jest.restoreAllMocks());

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
  fireEvent.click(screen.getByRole('checkbox', { name: 'First Item Open by Default' }));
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
  click('Drafts');
  fill('Draft name', 'Main FAQ');
  click('Save draft');
  const [original] = listFAQDrafts();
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
  const duplicate = listFAQDrafts().find(({ id }) => id !== original.id);
  expect(duplicate?.settings.title).toBe('Draft working copy');
  click('New draft');
  fill('Saved draft', original.id);
  click('Open draft');
  expect(screen.getByLabelText('Draft name')).toHaveValue('Renamed FAQ');
  expect(screen.getByRole('heading', { name: 'Original content' })).toBeInTheDocument();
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
