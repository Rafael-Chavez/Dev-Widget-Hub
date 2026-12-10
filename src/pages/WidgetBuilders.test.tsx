import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import FAQAccordionPage from './FAQAccordionPage';
import NumberCounterPage from './NumberCounterPage';
import WhatsAppChatPage from './WhatsAppChatPage';

const embedCode = () => screen.getByRole<HTMLTextAreaElement>('textbox', { name: 'Generated embed code' }).value;

test('FAQ styles preserve the content and export the active category with its first question open', () => {
  render(<FAQAccordionPage />, { wrapper: MemoryRouter });
  fireEvent.change(screen.getByLabelText('Title'), { target: { value: 'Support & help' } });
  fireEvent.click(screen.getByRole('checkbox', { name: 'Group questions into categories' }));
  fireEvent.click(screen.getByRole('button', { name: '+ Add Category' }));
  fireEvent.click(screen.getByRole('button', { name: '+ Add FAQ to New Category' }));
  fireEvent.click(screen.getByText('Choose items to open by default'));
  fireEvent.click(screen.getByRole('checkbox', { name: 'Open question New Question by default' }));
  expect(screen.getByRole('button', { name: 'Toggle answer for New Question' })).toHaveAttribute('aria-expanded', 'true');
  fireEvent.click(screen.getByRole('button', { name: 'Style' }));
  fireEvent.click(screen.getByRole('button', { name: 'Coastal' }));
  expect(screen.getByRole('button', { name: 'Coastal' })).toHaveAttribute('aria-pressed', 'true');
  expect(embedCode()).toContain('Support &amp; help');
  expect(embedCode()).toContain('--faq-bg:#ecfeff');
  expect(embedCode()).toContain('<details class="dwh-faq-group" open>');
  expect(embedCode()).toMatch(/<details class="dwh-faq-item" id="faq-[^"]+" open>/);
  expect(embedCode()).toContain('New Question');
  expect(embedCode()).not.toContain('What is your return policy?');
});

test('the counter preserves decimal formatting and requires a valid target', () => {
  render(<NumberCounterPage />, { wrapper: MemoryRouter });
  const stat = within(screen.getByRole('group', { name: 'Statistic 1' }));
  const number = stat.getByLabelText('Target number');
  fireEvent.change(number, { target: { value: '1200.50' } });
  fireEvent.change(stat.getByLabelText('Prefix'), { target: { value: '$' } });
  expect(embedCode()).toContain('$1,200.50+');
  fireEvent.click(screen.getByRole('checkbox', { name: 'Count up when visible' }));
  expect(embedCode()).not.toContain('<script>');
  fireEvent.change(number, { target: { value: '' } });
  expect(number).toHaveAttribute('aria-invalid', 'true');
  expect(screen.queryByRole('button', { name: 'Copy embed code' })).not.toBeInTheDocument();
});

test('WhatsApp requires an international number and preserves the message and placement', () => {
  render(<WhatsAppChatPage />, { wrapper: MemoryRouter });
  expect(screen.queryByRole('button', { name: 'Copy embed code' })).not.toBeInTheDocument();
  fireEvent.change(screen.getByLabelText('WhatsApp phone number'), { target: { value: '020 555 0100' } });
  expect(screen.getByLabelText('WhatsApp phone number')).toHaveAttribute('aria-invalid', 'true');
  fireEvent.change(screen.getByLabelText('WhatsApp phone number'), { target: { value: '+1 (202) 555-0100' } });
  fireEvent.change(screen.getByLabelText('Prefilled message (optional)'), { target: { value: 'Hello & thanks!' } });
  fireEvent.change(screen.getByLabelText('Welcome message'), { target: { value: 'Welcome <friend>!' } });
  fireEvent.change(screen.getByLabelText('Placement'), { target: { value: 'bottom-left' } });
  const href = screen.getByRole('link', { name: 'Test WhatsApp link' }).getAttribute('href')!;
  expect(new URL(href).pathname).toBe('/12025550100');
  expect(new URL(href).searchParams.get('text')).toBe('Hello & thanks!');
  expect(embedCode()).toContain(href);
  expect(embedCode()).toContain('left:16px');
  expect(embedCode()).toContain('Welcome &lt;friend&gt;!');
  expect(embedCode()).toContain('Hello &amp; thanks!');
  expect(embedCode()).toContain('Get a quote');
  expect(embedCode()).toContain('Check my order');
  expect(screen.getByTitle('WhatsApp Chat preview')).toHaveAttribute('srcdoc', expect.stringContaining(embedCode()));
});

test('WhatsApp uses edited and added shortcuts in the preview and embed and removes deleted shortcuts', () => {
  render(<WhatsAppChatPage />, { wrapper: MemoryRouter });
  fireEvent.change(screen.getByLabelText('WhatsApp phone number'), { target: { value: '+1 202 555 0100' } });
  const first = within(screen.getByRole('group', { name: 'Shortcut 1' }));
  fireEvent.change(first.getByLabelText('Label'), { target: { value: 'Book <a visit>' } });
  fireEvent.change(first.getByLabelText('Prefilled message'), { target: { value: 'Hi! Can I visit "Friday" & bring a friend?' } });
  fireEvent.click(screen.getByRole('button', { name: 'Remove shortcut 2' }));
  fireEvent.click(screen.getByRole('button', { name: 'Add shortcut' }));
  const second = within(screen.getByRole('group', { name: 'Shortcut 2' }));
  const readShortcuts = () => Array.from(new DOMParser().parseFromString(embedCode(), 'text/html').querySelectorAll('[data-message]'),
    button => [button.textContent, button.getAttribute('data-message')]);
  fireEvent.change(second.getByLabelText('Label'), { target: { value: 'Opening hours' } });
  expect(readShortcuts()).toEqual([['Book <a visit>', 'Hi! Can I visit "Friday" & bring a friend?']]);
  fireEvent.change(second.getByLabelText('Prefilled message'), { target: { value: 'When are you open?' } });
  expect(readShortcuts()).toEqual([
    ['Book <a visit>', 'Hi! Can I visit "Friday" & bring a friend?'],
    ['Opening hours', 'When are you open?'],
  ]);
  expect(screen.getByTitle('WhatsApp Chat preview')).toHaveAttribute('srcdoc', expect.stringContaining(embedCode()));
  fireEvent.click(screen.getByRole('button', { name: 'Remove shortcut 2' }));
  fireEvent.click(screen.getByRole('button', { name: 'Remove shortcut 1' }));
  expect(readShortcuts()).toEqual([]);
  expect(embedCode()).toContain('Your message');
});

test('WhatsApp saves, reopens, renames, and duplicates the complete chat draft', () => {
  localStorage.clear();
  render(<WhatsAppChatPage />, { wrapper: MemoryRouter });
  const draftControls = within(screen.getByRole('region', { name: 'Saved drafts' }));
  fireEvent.change(screen.getByLabelText('WhatsApp phone number'), { target: { value: '+1 (202) 555-0100' } });
  fireEvent.change(screen.getByLabelText('Welcome message'), { target: { value: 'Welcome to our print shop!' } });
  fireEvent.change(screen.getByLabelText('Prefilled message (optional)'), { target: { value: 'I have a print question.' } });
  fireEvent.change(screen.getByLabelText('Button label'), { target: { value: 'Message the print shop' } });
  fireEvent.change(screen.getByLabelText('Placement'), { target: { value: 'bottom-left' } });
  fireEvent.change(screen.getByLabelText('Button background'), { target: { value: '#123456' } });
  fireEvent.change(screen.getByLabelText('Text and icon color'), { target: { value: '#f0e0d0' } });
  const first = within(screen.getByRole('group', { name: 'Shortcut 1' }));
  fireEvent.change(first.getByLabelText('Label'), { target: { value: 'Ask about pickup' } });
  fireEvent.change(first.getByLabelText('Prefilled message'), { target: { value: 'Can I pick this up today?' } });
  fireEvent.click(screen.getByRole('button', { name: 'Remove shortcut 2' }));

  const original = embedCode();
  fireEvent.change(draftControls.getByLabelText('Draft name'), { target: { value: 'Print shop' } });
  fireEvent.click(draftControls.getByRole('button', { name: 'Save draft' }));
  const drafts = () => within(screen.getByRole('region', { name: 'Saved drafts' }));
  expect(drafts().getByRole('status')).toHaveTextContent('Draft saved.');
  fireEvent.change(drafts().getByLabelText('Draft name'), { target: { value: 'Storefront chat' } });
  fireEvent.click(drafts().getByRole('button', { name: 'Rename' }));
  expect(drafts().getByRole('status')).toHaveTextContent('Draft renamed.');

  fireEvent.change(screen.getByLabelText('Welcome message'), { target: { value: 'Welcome to the second shop!' } });
  fireEvent.click(drafts().getByRole('button', { name: 'Duplicate' }));
  expect(drafts().getByLabelText('Draft name')).toHaveValue('Storefront chat (copy)');
  expect(embedCode()).toContain('Welcome to the second shop!');
  const savedPicker = drafts().getByRole('combobox', { name: 'Saved WhatsApp drafts' });
  const originalId = within(savedPicker).getByRole<HTMLOptionElement>('option', { name: 'Storefront chat' }).value;
  fireEvent.change(savedPicker, { target: { value: originalId } });
  fireEvent.click(drafts().getByRole('button', { name: 'Open draft' }));
  expect(drafts().getByLabelText('Draft name')).toHaveValue('Storefront chat');
  expect(screen.getByLabelText('WhatsApp phone number')).toHaveValue('+1 (202) 555-0100');
  expect(embedCode()).toBe(original);
  expect(screen.getByTitle('WhatsApp Chat preview')).toHaveAttribute('srcdoc', expect.stringContaining(original));
  localStorage.clear();
});
