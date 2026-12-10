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
