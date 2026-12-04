import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import LogoTickerPage from './LogoTickerPage';
import { listLogoTickerDrafts, readLogoTickerDraft, renameLogoTickerDraft, saveLogoTickerDraft } from './logoTickerDrafts';
import type { LogoTickerDraft } from './logoTickerDrafts';

jest.mock('./logoTickerDrafts', () => ({
  ...jest.requireActual('./logoTickerDrafts'),
  listLogoTickerDrafts: jest.fn(),
  readLogoTickerDraft: jest.fn(),
  renameLogoTickerDraft: jest.fn(),
  saveLogoTickerDraft: jest.fn(),
}));

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(listLogoTickerDrafts).mockResolvedValue([]);
});

async function renderTicker() {
  await act(async () => { render(<LogoTickerPage />, { wrapper: MemoryRouter }); });
}

function embedCode() {
  return screen.getByRole<HTMLTextAreaElement>('textbox', { name: 'Generated Logo Ticker embed' }).value;
}

function tickerOrder(code: string) {
  const fragment = document.createElement('template');
  fragment.innerHTML = code;
  return Array.from(fragment.content.querySelectorAll('.dwh-ticker-list > li'),
    (item) => item.querySelector('img')?.alt ?? item.textContent);
}

test('starts empty, matches the exported ticker in mobile preview, and stays empty after removing the last item', async () => {
  await renderTicker();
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

test('fills a wide viewport with a short track and exposes one keyboard stop per linked item', async () => {
  await renderTicker();
  fireEvent.click(screen.getByRole('button', { name: 'Start Blank' }));
  fireEvent.click(screen.getByRole('button', { name: '+ Add Text' }));
  fireEvent.click(screen.getByRole('button', { name: '+ Add Text' }));
  const [firstLink, secondLink] = screen.getAllByPlaceholderText('Add link (optional)');
  fireEvent.change(firstLink, { target: { value: 'https://example.com/partner' } });
  fireEvent.change(secondLink, { target: { value: 'javascript:alert(1)' } });
  expect(screen.getByRole('alert')).toHaveTextContent('Items with invalid links appear without a link.');
  fireEvent.click(screen.getByRole('button', { name: 'Layout' }));
  fireEvent.change(screen.getByLabelText('Scroll direction'), { target: { value: 'right' } });
  fireEvent.click(screen.getByLabelText('Pause on hover'));

  const template = document.createElement('template');
  template.innerHTML = embedCode();
  const widget = template.content.querySelector<HTMLElement>('.dwh-logo-ticker')!;
  expect(widget.getAttribute('data-scroll-direction')).toBe('right');
  expect(widget.getAttribute('data-pause-on-hover')).toBe('false');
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

test('keeps a dragged logo and text order in the preview, embed, reopened draft, and duplicate', async () => {
  const stored = new Map<string, LogoTickerDraft>();
  jest.mocked(listLogoTickerDrafts).mockImplementation(async () => Array.from(stored.values()));
  jest.mocked(readLogoTickerDraft).mockImplementation(async (id) => stored.get(id) ?? null);
  jest.mocked(saveLogoTickerDraft).mockImplementation(async (name, content, existingId) => {
    const draft = { id: existingId ?? String(stored.size + 1), name, updatedAt: 0, ...content };
    stored.set(draft.id, draft);
    return draft;
  });
  jest.mocked(renameLogoTickerDraft).mockImplementation(async (id, name) => {
    const draft = { ...stored.get(id)!, name };
    stored.set(id, draft);
    return draft;
  });

  await renderTicker();
  fireEvent.click(screen.getByRole('button', { name: 'Start Blank' }));
  const image = new File(['partner art'], 'partner-mark.png', { type: 'image/png' });
  fireEvent.change(document.getElementById('fileInput')!, { target: { files: [image] } });
  await screen.findByRole('img', { name: 'partner mark' });
  fireEvent.change(screen.getByPlaceholderText('Add link (optional)'), { target: { value: '/partners' } });
  fireEvent.click(screen.getByRole('button', { name: '+ Add Text' }));
  fireEvent.change(screen.getByPlaceholderText('Text content'), { target: { value: 'Original caption' } });
  const [imageCard, textCard] = within(screen.getByRole('list', { name: 'Your Items' })).getAllByRole('listitem');
  const handle = within(textCard).getByTitle('Drag to reorder');
  const dataTransfer = { setData: jest.fn() };
  fireEvent.dragStart(handle, { dataTransfer });
  fireEvent.dragOver(imageCard, { dataTransfer });
  expect(imageCard).toHaveAttribute('data-drop-target');
  fireEvent.drop(imageCard, { dataTransfer });
  expect(imageCard).not.toHaveAttribute('data-drop-target');
  expect(screen.getByText('Original caption moved to position 1 of 2.')).toBeInTheDocument();
  expect(tickerOrder(embedCode())).toEqual(['Original caption', 'partner mark']);
  expect(tickerOrder(screen.getByTitle('Logo Ticker preview').getAttribute('srcdoc')!))
    .toEqual(['Original caption', 'partner mark']);
  fireEvent.click(screen.getByRole('button', { name: 'Layout' }));
  fireEvent.change(screen.getByLabelText(/Mobile Height/i), { target: { value: '77' } });
  fireEvent.change(screen.getByLabelText('Scroll direction'), { target: { value: 'right' } });
  fireEvent.click(screen.getByLabelText('Pause on hover'));
  fireEvent.change(screen.getByLabelText('Draft name'), { target: { value: 'Partner ticker' } });
  const original = embedCode();
  expect(original).toContain('data-scroll-direction="right"');
  expect(original).toContain('data-pause-on-hover="false"');
  expect(screen.getByTitle('Logo Ticker preview').getAttribute('srcdoc')?.replace(' data-preview-device="desktop"', ''))
    .toContain(original);
  fireEvent.click(screen.getByRole('button', { name: 'Save draft' }));
  await screen.findByRole('button', { name: 'Rename' });
  expect(embedCode()).toBe(original);
  expect(original).toContain('--dwh-mobile-height:77px');
  expect(original).toContain('src="data:image/png;base64,');

  fireEvent.change(screen.getByPlaceholderText('Text content'), { target: { value: 'Copy caption' } });
  fireEvent.change(screen.getByLabelText('Draft name'), { target: { value: 'Partners' } });
  fireEvent.click(screen.getByRole('button', { name: 'Rename' }));
  await screen.findByText('Draft renamed.');
  fireEvent.click(screen.getByRole('button', { name: 'Duplicate' }));
  await screen.findByText('Draft duplicated.');
  expect(screen.getByLabelText('Draft name')).toHaveValue('Partners (copy)');
  expect(tickerOrder(embedCode())).toEqual(['Copy caption', 'partner mark']);
  expect(stored.get('2')?.logos[1]).toEqual(stored.get('1')?.logos[1]);
  expect(stored.get('2')?.settings).toMatchObject({ scrollDirection: 'right', pauseOnHover: false });

  fireEvent.change(screen.getByLabelText('Saved Logo Tickers'), { target: { value: '1' } });
  fireEvent.click(screen.getByRole('button', { name: 'Open draft' }));
  await waitFor(() => expect(screen.getByLabelText('Draft name')).toHaveValue('Partners'));
  expect(embedCode()).toBe(original);
});

test('defaults an older draft to scrolling left with pause on hover enabled', async () => {
  jest.mocked(readLogoTickerDraft).mockResolvedValue({
    id: 'legacy',
    name: 'Existing ticker',
    updatedAt: 0,
    logos: [{ id: '1', type: 'text', text: 'Existing logo' }],
    settings: { speed: 27 },
  });
  await act(async () => {
    render(<MemoryRouter initialEntries={['/logo-ticker?draft=legacy']}><LogoTickerPage /></MemoryRouter>);
  });

  fireEvent.click(screen.getByRole('button', { name: 'Layout' }));
  expect(screen.getByLabelText('Display layout')).toHaveValue('ticker');
  expect(screen.getByLabelText('Scroll direction')).toHaveValue('left');
  expect(screen.getByLabelText('Pause on hover')).toBeChecked();
  expect(embedCode()).toContain('data-scroll-direction="left"');
  expect(embedCode()).toContain('data-pause-on-hover="true"');
  expect(embedCode()).toContain('--dwh-duration:27s');
});

test('previews and saves a static grid in item order, with a script-free embed', async () => {
  let saved: LogoTickerDraft | null = null;
  jest.mocked(saveLogoTickerDraft).mockImplementation(async (name, content) => {
    saved = { id: 'grid-draft', name, updatedAt: 0, ...content };
    return saved;
  });
  jest.mocked(readLogoTickerDraft).mockImplementation(async () => saved);

  await renderTicker();
  fireEvent.click(screen.getByRole('button', { name: 'Start Blank' }));
  fireEvent.click(screen.getByRole('button', { name: '+ Add Text' }));
  fireEvent.click(screen.getByRole('button', { name: '+ Add Text' }));
  fireEvent.change(screen.getAllByPlaceholderText('Text content')[0], { target: { value: 'Alpha' } });
  fireEvent.change(screen.getAllByPlaceholderText('Text content')[1], { target: { value: 'Beta' } });
  fireEvent.change(screen.getAllByPlaceholderText('Add link (optional)')[1], { target: { value: '/partners' } });
  fireEvent.click(screen.getByRole('button', { name: 'Layout' }));
  fireEvent.change(screen.getByLabelText('Scroll direction'), { target: { value: 'right' } });
  fireEvent.change(screen.getByLabelText('Display layout'), { target: { value: 'grid' } });
  expect(screen.getByLabelText('Desktop columns')).toHaveValue('auto');
  expect(screen.getByLabelText('Mobile columns')).toHaveValue('auto');
  expect(embedCode()).toContain('repeat(auto-fit, minmax(min(100%, 9rem), 1fr))');
  expect(embedCode()).not.toContain('--dwh-desktop-columns:');
  fireEvent.change(screen.getByLabelText('Desktop columns'), { target: { value: '4' } });
  fireEvent.change(screen.getByLabelText('Mobile columns'), { target: { value: '2' } });

  const code = embedCode();
  expect(tickerOrder(code)).toEqual(['Alpha', 'Beta']);
  expect(code).toContain('data-layout="grid"');
  expect(code).toContain('href="/partners"');
  expect(code).not.toMatch(/<script|<button|@keyframes/);
  expect(code).toContain('--dwh-desktop-columns:repeat(4,minmax(0,1fr))');
  expect(code).toContain('--dwh-mobile-columns:repeat(2,minmax(0,1fr))');
  expect(screen.queryByLabelText('Pause on hover')).not.toBeInTheDocument();
  expect(screen.getByTitle('Logo Ticker preview').getAttribute('srcdoc')?.replace(' data-preview-device="desktop"', ''))
    .toContain(code);
  fireEvent.click(screen.getByRole('button', { name: 'Mobile' }));
  expect(screen.getByTitle('Logo Ticker preview').getAttribute('srcdoc')?.replace(' data-preview-device="mobile"', ''))
    .toContain(code);

  fireEvent.change(screen.getByLabelText('Draft name'), { target: { value: 'Partner grid' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save draft' }));
  await screen.findByRole('button', { name: 'Rename' });
  expect(embedCode()).toBe(code);
  fireEvent.click(screen.getByRole('button', { name: 'Layout' }));
  expect(screen.getByLabelText('Display layout')).toHaveValue('grid');
  expect(screen.getByLabelText('Desktop columns')).toHaveValue('4');
  expect(screen.getByLabelText('Mobile columns')).toHaveValue('2');
  fireEvent.change(screen.getByLabelText('Display layout'), { target: { value: 'ticker' } });
  expect(screen.getByLabelText('Scroll direction')).toHaveValue('right');
  expect(screen.queryByLabelText('Mobile columns')).not.toBeInTheDocument();
  fireEvent.change(screen.getByLabelText('Display layout'), { target: { value: 'grid' } });
  expect(embedCode()).toBe(code);
});

test('moves items in both directions with the arrow controls and keeps focus on the moved item', async () => {
  await renderTicker();
  fireEvent.click(screen.getByRole('button', { name: 'Start Blank' }));
  fireEvent.click(screen.getByRole('button', { name: '+ Add Text' }));
  fireEvent.click(screen.getByRole('button', { name: '+ Add Text' }));
  fireEvent.change(screen.getAllByPlaceholderText('Text content')[0], { target: { value: 'Alpha' } });
  fireEvent.change(screen.getAllByPlaceholderText('Text content')[1], { target: { value: 'Beta' } });

  const later = screen.getByRole('button', { name: 'Move item 1 later' });
  fireEvent.click(later);
  expect(tickerOrder(embedCode())).toEqual(['Beta', 'Alpha']);
  expect(screen.getByRole('button', { name: 'Move item 2 later' })).toHaveFocus();
  expect(later).toHaveAttribute('aria-disabled', 'true');
  fireEvent.click(later);
  expect(tickerOrder(embedCode())).toEqual(['Beta', 'Alpha']);

  const earlier = screen.getByRole('button', { name: 'Move item 2 earlier' });
  fireEvent.click(earlier);
  expect(tickerOrder(embedCode())).toEqual(['Alpha', 'Beta']);
  expect(screen.getByRole('button', { name: 'Move item 1 earlier' })).toHaveFocus();
});
