import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import LogoTickerPage from './LogoTickerPage';

function embedCode() {
  return screen.getByRole<HTMLTextAreaElement>('textbox', { name: 'Generated Logo Ticker embed' }).value;
}

test('starts empty, matches the exported ticker in mobile preview, and stays empty after removing the last item', () => {
  render(<LogoTickerPage />, { wrapper: MemoryRouter });
  fireEvent.click(screen.getByRole('button', { name: 'Start Blank' }));
  expect(screen.getByText('No items added yet')).toBeInTheDocument();
  expect(screen.queryByTitle('Logo Ticker preview')).not.toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: '+ Add Text' }));
  fireEvent.change(screen.getByPlaceholderText('Text content'), { target: { value: 'Studio <One> & Co.' } });
  fireEvent.change(screen.getByPlaceholderText('Add link (optional)'), { target: { value: '/partners?ref=homepage&name=studio' } });
  fireEvent.click(screen.getByRole('button', { name: 'Mobile' }));

  const code = embedCode();
  expect(code).toContain('Studio &lt;One&gt; &amp; Co.');
  expect(code).toContain('href="/partners?ref=homepage&amp;name=studio"');
  expect(code).toContain('target="_blank" rel="noopener noreferrer"');
  const preview = screen.getByTitle('Logo Ticker preview');
  expect(preview).toHaveAttribute('data-device', 'mobile');
  expect(preview.getAttribute('srcdoc')?.replace(' data-preview-device="mobile"', '')).toContain(code);

  fireEvent.click(screen.getByRole('button', { name: 'Remove item' }));
  expect(screen.getByText('No items added yet')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Copy to Clipboard' })).not.toBeInTheDocument();
});

test('fills a wide viewport with a short track and exposes one keyboard stop per linked item', () => {
  render(<LogoTickerPage />, { wrapper: MemoryRouter });
  fireEvent.click(screen.getByRole('button', { name: 'Start Blank' }));
  fireEvent.click(screen.getByRole('button', { name: '+ Add Text' }));
  fireEvent.click(screen.getByRole('button', { name: '+ Add Text' }));
  const [firstLink, secondLink] = screen.getAllByPlaceholderText('Add link (optional)');
  fireEvent.change(firstLink, { target: { value: 'https://example.com/partner' } });
  fireEvent.change(secondLink, { target: { value: 'javascript:alert(1)' } });
  expect(screen.getByRole('alert')).toHaveTextContent('Items with invalid links appear without a link.');

  const template = document.createElement('template');
  template.innerHTML = embedCode();
  const widget = template.content.querySelector<HTMLElement>('.dwh-logo-ticker')!;
  const viewport = widget.querySelector('.dwh-ticker-window')!;
  const source = widget.querySelector('.dwh-ticker-list')!;
  Object.defineProperty(viewport, 'clientWidth', { value: 750 });
  jest.spyOn(source, 'getBoundingClientRect').mockReturnValue({ width: 200 } as DOMRect);
  const matchMedia = Object.getOwnPropertyDescriptor(window, 'matchMedia');
  const preference = new EventTarget() as MediaQueryList;
  Object.defineProperty(preference, 'matches', { value: false, writable: true });
  Object.defineProperty(window, 'matchMedia', { configurable: true, value: () => preference });
  const script = document.createElement('script');
  script.textContent = template.content.querySelector('script')!.textContent;
  const host = document.createElement('div');
  host.append(widget);
  document.body.append(host);

  try {
    host.append(script);
    expect(widget).toHaveAttribute('data-moving');
    expect(widget.style.getPropertyValue('--dwh-distance')).toBe('200px');
    expect(widget.querySelectorAll('[data-ticker-clone]')).toHaveLength(4);
    expect(widget.querySelectorAll('a:not([tabindex="-1"])')).toHaveLength(1);
    expect(widget.querySelectorAll('[data-ticker-clone][aria-hidden="true"] a[tabindex="-1"]')).toHaveLength(4);
    const pause = widget.querySelector<HTMLButtonElement>('.dwh-ticker-motion')!;
    fireEvent.click(pause);
    expect(widget).toHaveAttribute('data-paused');
    expect(pause).toHaveTextContent('Resume scrolling');
    fireEvent.click(pause);
    expect(widget).not.toHaveAttribute('data-paused');
    Object.defineProperty(preference, 'matches', { value: true });
    preference.dispatchEvent(new Event('change'));
    expect(widget).not.toHaveAttribute('data-moving');
    expect(widget.querySelectorAll('[data-ticker-clone]')).toHaveLength(0);
    expect(pause).toHaveAttribute('hidden');
  } finally {
    host.remove();
    if (matchMedia) Object.defineProperty(window, 'matchMedia', matchMedia);
    else Reflect.deleteProperty(window, 'matchMedia');
  }
});
