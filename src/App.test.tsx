import React from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import App from './App';

test('shows the FAQ demo, widget previews, and the existing catalog links', () => {
  render(<App />);

  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Widget library');
  expect(screen.getByText('Can I match my brand?').closest('details')).toHaveAttribute('open');
  expect(screen.getByText('How do I add a widget to my site?').closest('details')).not.toHaveAttribute('open');

  const library = within(screen.getByRole('region', { name: 'Widget library' }));
  expect(library.getAllByRole('listitem')).toHaveLength(19);
  expect(library.getByRole('link', { name: 'Customize Gang Sheet Builder' })).toHaveAttribute('href', '/gang-sheet-builder');
  expect(library.getByRole('link', { name: 'Customize Logo Showcase' })).toHaveAttribute('href', '/logo-showcase');
  expect(library.getByRole('link', { name: 'Customize Blog' })).toHaveAttribute('href', '/blog-widget');
  expect(library.getByRole('link', { name: 'Customize Pricing Table' })).toHaveAttribute('href', '/pricing-table');
  expect(library.getByRole('link', { name: 'Customize Google Reviews' })).toHaveAttribute('href', '/google-reviews');
  expect(library.getByRole('link', { name: 'Customize Before & After Slider' })).toHaveAttribute('href', '/before-after-slider');
  expect(library.getByRole('link', { name: 'Customize Number Counter' })).toHaveAttribute('href', '/number-counter');
  expect(library.getByRole('link', { name: 'Customize Back to Top' })).toHaveAttribute('href', '/back-to-top');
  expect(library.getByRole('link', { name: 'Customize WhatsApp Chat' })).toHaveAttribute('href', '/whatsapp-chat');
  expect(library.getByRole('link', { name: 'Browse email templates' })).toHaveAttribute('href', '/email-templates');
  expect(library.queryByRole('link', { name: /Instagram Feed/ })).not.toBeInTheDocument();
  expect(library.getAllByText('Coming soon')).toHaveLength(1);
});

test('filters collections and availability, and changes the catalog order and layout', () => {
  render(<App />);

  const library = within(screen.getByRole('region', { name: 'Widget library' }));
  fireEvent.click(library.getByRole('button', { name: 'Social proof' }));
  expect(library.getByRole('status')).toHaveTextContent('5 results');
  fireEvent.click(library.getByRole('checkbox', { name: 'Ready to customize' }));
  expect(library.getByRole('status')).toHaveTextContent('4 results');
  expect(library.queryByRole('heading', { name: 'Instagram Feed' })).not.toBeInTheDocument();
  fireEvent.change(library.getByRole('combobox', { name: 'Sort' }), { target: { value: 'title' } });
  const widgets = library.getByRole('list', { name: 'Matching widgets' });
  expect(within(widgets).getAllByRole('heading').map((heading) => heading.textContent)).toEqual(['Google Reviews', 'Logo Showcase', 'Logo Ticker', 'Number Counter']);
  fireEvent.click(library.getByRole('button', { name: 'List view' }));
  expect(widgets).toHaveAttribute('data-view', 'list');
  expect(library.getByRole('button', { name: 'List view', pressed: true })).toBeInTheDocument();
});

test('combines category filters and search, and resets empty results', () => {
  render(<App />);

  const library = within(screen.getByRole('region', { name: 'Widget library' }));
  const search = library.getByRole('searchbox');
  fireEvent.click(library.getByRole('button', { name: 'Email templates' }));
  expect(library.getByRole('status')).toHaveTextContent('1 result');
  expect(library.getByRole('heading', { name: 'Email Templates' })).toBeInTheDocument();

  fireEvent.change(search, { target: { value: ' countdown ' } });
  expect(library.getByRole('status')).toHaveTextContent('0 results');
  expect(library.getByRole('heading', { name: 'No matches' })).toBeInTheDocument();

  fireEvent.click(library.getByRole('button', { name: 'Website widgets' }));
  expect(library.getByRole('status')).toHaveTextContent('1 result');
  expect(library.getByRole('link', { name: 'Customize Countdown Timer +' })).toHaveAttribute('href', '/countdown-timer');

  fireEvent.change(search, { target: { value: 'no matching widget' } });
  fireEvent.click(library.getByRole('button', { name: 'Clear filters' }));
  expect(search).toHaveValue('');
  expect(search).toHaveFocus();
  expect(library.getByRole('button', { name: 'All', pressed: true })).toBeInTheDocument();
  expect(library.getByRole('status')).toHaveTextContent('19 results');
});
