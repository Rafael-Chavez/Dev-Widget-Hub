import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import SpinningWheelPage from './SpinningWheelPage';
import { pickWheelPrize, wheelRotation } from './spinningWheelEmbed';

test('skips zero-weight prizes and lands under the pointer at the selected segment center', () => {
  expect(pickWheelPrize([0, 20, 30], 0)).toBe(1);
  expect(pickWheelPrize([0, 20, 30], 0.399)).toBe(1);
  expect(pickWheelPrize([0, 20, 30], 0.4)).toBe(2);
  expect(pickWheelPrize([0, 0], 0)).toBe(-1);
  for (let index = 0; index < 6; index++) {
    expect((wheelRotation(index, 6) + (index + 0.5) * 60) % 360).toBe(0);
  }
});

test('exposes the real odds and pauses export when every prize has zero weight', () => {
  render(<SpinningWheelPage />, { wrapper: MemoryRouter });
  const first = within(screen.getByRole('group', { name: 'Prize 1' }));
  expect(first.getByText('40% chance')).toBeInTheDocument();
  fireEvent.change(first.getByLabelText('Weight'), { target: { value: '0' } });
  expect(first.getByText('0% chance')).toBeInTheDocument();
  expect(screen.getByText('50% chance')).toBeInTheDocument();
  screen.getAllByLabelText('Weight').forEach((input) => fireEvent.change(input, { target: { value: '0' } }));
  expect(screen.queryByRole('textbox', { name: 'Generated embed code' })).not.toBeInTheDocument();
  expect(screen.getByRole('alert')).toHaveTextContent('Give at least one prize a positive weight.');
  expect(screen.getByTitle('Spinning Wheel preview').getAttribute('srcdoc')).toContain('type="submit" disabled');
});

test('enables full motion only in the preview when selected', () => {
  render(<SpinningWheelPage />, { wrapper: MemoryRouter });
  const preview = screen.getByTitle('Spinning Wheel preview');
  const embed = screen.getByRole<HTMLTextAreaElement>('textbox', { name: 'Generated embed code' });
  expect(preview.getAttribute('srcdoc')).toContain('"animatePreview":false');
  fireEvent.click(screen.getByLabelText('Play full spin animation in preview'));
  expect(preview.getAttribute('srcdoc')).toContain('"animatePreview":true');
  expect(embed.value).toContain('"animatePreview":false');
  fireEvent.click(screen.getByRole('button', { name: 'Reset preview' }));
  expect(screen.getByTitle('Spinning Wheel preview').getAttribute('srcdoc')).toContain('"animatePreview":true');
});

test('builds a self-contained embed, validates the signup URL, and keeps preview submissions local', () => {
  render(<SpinningWheelPage />, { wrapper: MemoryRouter });
  const embed = () => screen.getByRole<HTMLTextAreaElement>('textbox', { name: 'Generated embed code' }).value;
  expect(embed()).toContain('SAVE10');
  expect(embed()).not.toContain('<script src=');
  expect(embed()).not.toContain('name="email"');
  fireEvent.click(screen.getByRole('button', { name: 'Email signup' }));
  const destination = screen.getByLabelText('Submission URL (optional)');
  fireEvent.change(destination, { target: { value: 'http://example.com/insecure' } });
  expect(destination).toHaveAttribute('aria-invalid', 'true');
  expect(screen.queryByRole('button', { name: 'Copy embed code' })).not.toBeInTheDocument();
  fireEvent.change(destination, { target: { value: 'https://example.com/spins' } });
  expect(embed()).toContain('https://example.com/spins');
  expect(embed()).toContain('name="email"');
  expect(screen.getByTitle('Spinning Wheel preview').getAttribute('srcdoc')).not.toContain('https://example.com/spins');

  fireEvent.click(screen.getByRole('button', { name: 'Prizes & odds' }));
  const first = within(screen.getByRole('group', { name: 'Prize 1' }));
  fireEvent.change(first.getByLabelText('Label'), { target: { value: '</script><img onerror="bad()">' } });
  expect(embed()).not.toContain('</script><img');
  expect(embed()).toContain('&lt;/script&gt;');
});
