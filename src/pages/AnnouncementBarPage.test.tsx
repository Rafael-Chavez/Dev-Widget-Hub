import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import AnnouncementBarPage from './AnnouncementBarPage';

function snippet() {
  return screen.getByRole<HTMLTextAreaElement>('textbox', { name: 'Generated announcement bar snippet' }).value;
}

function mountEmbed(html: string) {
  const template = document.createElement('template');
  template.innerHTML = html;
  const bar = template.content.querySelector<HTMLElement>('.dwh-announcement')!;
  const script = document.createElement('script');
  script.textContent = template.content.querySelector('script')!.textContent;
  const host = document.createElement('div');
  host.dataset.testEmbed = '';
  host.append(bar);
  document.body.append(host);
  host.append(script);
  return bar;
}

afterEach(() => {
  document.querySelectorAll('[data-test-embed]').forEach((node) => node.remove());
  localStorage.clear();
});

test('uses the same link, placement, and message in the preview and installation snippet', () => {
  render(<AnnouncementBarPage />, { wrapper: MemoryRouter });
  expect(screen.queryByRole('button', { name: 'Copy snippet' })).not.toBeInTheDocument();
  fireEvent.change(screen.getByLabelText('Announcement text'), { target: { value: 'Save <today> & tomorrow' } });
  fireEvent.change(screen.getByLabelText('Action'), { target: { value: 'link' } });
  fireEvent.change(screen.getByLabelText('Destination link'), { target: { value: '/sale?offer=1&day=2' } });
  fireEvent.change(screen.getByLabelText('Action label'), { target: { value: 'See offers' } });
  fireEvent.change(screen.getByLabelText('Placement'), { target: { value: 'bottom' } });
  fireEvent.click(screen.getByRole('button', { name: 'mobile' }));

  const preview = screen.getByTitle('Announcement bar preview');
  expect(screen.getByRole('button', { name: 'mobile' })).toHaveAttribute('aria-pressed', 'true');
  expect(preview.getAttribute('srcdoc')).toContain(snippet().replace('data-preview="false"', 'data-preview="true"'));
  const bar = mountEmbed(snippet());
  expect(bar.hidden).toBe(false);
  expect(bar).toHaveAttribute('data-position', 'bottom');
  expect(bar.querySelector('p')).toHaveTextContent('Save <today> & tomorrow');
  expect(bar.querySelector('a')).toHaveAttribute('href', '/sale?offer=1&day=2');
});

test('remembers a dismissal for only its own bar and honors the toggle', () => {
  const first = render(<AnnouncementBarPage />, { wrapper: MemoryRouter });
  fireEvent.change(screen.getByLabelText('Action'), { target: { value: 'none' } });
  const firstCode = snippet();
  const firstBar = mountEmbed(firstCode);
  firstBar.querySelector('button')!.click();
  expect(firstBar.hidden).toBe(true);
  expect(mountEmbed(firstCode).hidden).toBe(true);

  fireEvent.click(screen.getByLabelText('Remember dismissal'));
  expect(mountEmbed(snippet()).hidden).toBe(false);
  first.unmount();

  render(<AnnouncementBarPage />, { wrapper: MemoryRouter });
  fireEvent.change(screen.getByLabelText('Action'), { target: { value: 'none' } });
  expect(mountEmbed(snippet()).hidden).toBe(false);
});

test('applies the display schedule on the site and keeps the preview repeatable', () => {
  render(<AnnouncementBarPage />, { wrapper: MemoryRouter });
  fireEvent.change(screen.getByLabelText('Action'), { target: { value: 'none' } });
  fireEvent.change(screen.getByLabelText('Display schedule'), { target: { value: 'first-visit' } });
  const code = snippet();
  expect(mountEmbed(code).hidden).toBe(false);
  expect(mountEmbed(code).hidden).toBe(true);
  expect(mountEmbed(code.replace('data-preview="false"', 'data-preview="true"')).hidden).toBe(false);

  fireEvent.change(screen.getByLabelText('Display schedule'), { target: { value: 'time-limited' } });
  const scheduled = snippet();
  const scheduledBar = mountEmbed(scheduled);
  expect(scheduledBar.hidden).toBe(false);
  localStorage.setItem('dwh-announcement:' + scheduledBar.dataset.barId + ':first-seen', String(Date.now() - 7 * 86400000));
  expect(mountEmbed(scheduled).hidden).toBe(true);
});

test('uses the countdown preset with an expiry and a configured email form', () => {
  render(<AnnouncementBarPage />, { wrapper: MemoryRouter });
  fireEvent.click(screen.getByRole('button', { name: 'Countdown' }));
  fireEvent.change(screen.getByLabelText(/countdown end date/i), { target: { value: '2000-01-01' } });
  fireEvent.change(screen.getByLabelText('Action'), { target: { value: 'form' } });
  fireEvent.change(screen.getByLabelText('Signup destination'), { target: { value: 'http://example.com/subscribe' } });
  expect(screen.queryByRole('button', { name: 'Copy snippet' })).not.toBeInTheDocument();
  fireEvent.change(screen.getByLabelText('Signup destination'), { target: { value: 'https://example.com/subscribe' } });

  const bar = mountEmbed(snippet());
  expect(bar.querySelector('.dwh-bar-timer')).toHaveTextContent('Expired');
  expect(bar.querySelector('form')).toHaveAttribute('method', 'post');
  expect(bar.querySelector('form')).toHaveAttribute('action', 'https://example.com/subscribe');
  expect(bar.querySelector('input[type="email"]')).toHaveAttribute('name', 'email');
});
