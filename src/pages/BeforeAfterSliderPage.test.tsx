import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import BeforeAfterSliderPage from './BeforeAfterSliderPage';
import { beforeAfterDrafts } from './beforeAfterDrafts';
import type { BeforeAfterDraftContent } from './beforeAfterDrafts';

jest.mock('./beforeAfterDrafts', () => ({
  ...jest.requireActual('./beforeAfterDrafts'),
  beforeAfterDrafts: { list: jest.fn(), read: jest.fn(), save: jest.fn(), rename: jest.fn() },
}));

beforeEach(() => {
  jest.resetAllMocks();
  jest.mocked(beforeAfterDrafts.list).mockResolvedValue([]);
});

test('uses both uploaded images, labels, and start position in the preview and copied embed', async () => {
  const decode = jest.spyOn(window, 'Image').mockImplementation(() => {
    const image = document.createElement('img');
    Object.defineProperties(image, { naturalWidth: { value: 600 }, naturalHeight: { value: 400 } });
    Object.defineProperty(image, 'src', { set: () => image.dispatchEvent(new Event('load')) });
    return image;
  });
  const writeText = jest.fn().mockResolvedValue(undefined);
  const clipboard = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });

  try {
    render(<BeforeAfterSliderPage />, { wrapper: MemoryRouter });
    expect(screen.queryByRole('button', { name: 'Copy embed code' })).not.toBeInTheDocument();
    const swap = screen.getByRole('button', { name: 'Swap images' });
    expect(swap).toBeDisabled();
    fireEvent.change(screen.getByLabelText('Before image'), {
      target: { files: [new File(['before'], 'original.png', { type: 'image/png' })] },
    });
    await screen.findByText('original.png');
    expect(screen.getByText('Upload the after image to compare.')).toBeInTheDocument();
    fireEvent.click(swap);
    expect(screen.getByText('Upload the before image to compare.')).toBeInTheDocument();
    expect(screen.getByLabelText('After label')).toHaveValue('Before');
    fireEvent.click(swap);
    fireEvent.change(screen.getByLabelText('After image'), {
      target: { files: [new File(['after'], 'edited.webp', { type: 'image/webp' })] },
    });
    await screen.findByText('edited.webp');
    expect(screen.getByLabelText('Slider direction')).toHaveValue('horizontal');
    expect(screen.getByLabelText('Aspect ratio')).toHaveValue('auto');
    expect(screen.getByLabelText('Image fit')).toHaveValue('cover');
    fireEvent.change(screen.getByLabelText('Before label'), { target: { value: 'Original <&">' } });
    fireEvent.change(screen.getByLabelText('After label'), { target: { value: '' } });
    fireEvent.change(screen.getByLabelText('Starting position'), { target: { value: '72' } });
    fireEvent.change(screen.getByLabelText('Slider direction'), { target: { value: 'vertical' } });
    fireEvent.change(screen.getByLabelText('Aspect ratio'), { target: { value: '1:1' } });
    fireEvent.change(screen.getByLabelText('Image fit'), { target: { value: 'contain' } });
    fireEvent.change(screen.getByLabelText('Before horizontal position'), { target: { value: '-14' } });
    fireEvent.change(screen.getByLabelText('Before vertical position'), { target: { value: '8' } });
    fireEvent.change(screen.getByLabelText('After horizontal position'), { target: { value: '21' } });
    fireEvent.change(screen.getByLabelText('After vertical position'), { target: { value: '-5' } });
    fireEvent.change(screen.getByLabelText('Before image zoom'), { target: { value: '75' } });
    fireEvent.change(screen.getByLabelText('After image zoom'), { target: { value: '165' } });
    fireEvent.change(screen.getByLabelText('Before image rotation'), { target: { value: '-14' } });
    fireEvent.change(screen.getByLabelText('After image rotation'), { target: { value: '37' } });
    expect(screen.getByLabelText('Before image rotation')).toHaveAttribute('aria-valuetext', '14 degrees counterclockwise');

    const code = screen.getByRole<HTMLTextAreaElement>('textbox', { name: 'Generated embed code' }).value;
    expect(screen.getByTitle('Before and After Slider preview').getAttribute('srcdoc')).toContain(code);
    const template = document.createElement('template');
    template.innerHTML = code;
    const images = template.content.querySelectorAll('img');
    expect(images[0].getAttribute('src')).toBe('data:image/png;base64,YmVmb3Jl');
    expect(images[0].getAttribute('alt')).toBe('Original <&">');
    expect(images[1].getAttribute('src')).toBe('data:image/webp;base64,YWZ0ZXI=');
    expect(images[1].getAttribute('alt')).toBe('After image');
    expect(images[0].getAttribute('style')).toBe('transform:translate(-14%,8%) rotate(-14deg) scale(0.75)');
    expect(images[1].getAttribute('style')).toBe('transform:translate(21%,-5%) rotate(37deg) scale(1.65)');
    expect(template.content.querySelectorAll('.dwh-comparison-label')).toHaveLength(1);
    expect(template.content.querySelector('input')?.getAttribute('value')).toBe('72');
    expect(template.content.querySelector('input')?.getAttribute('aria-orientation')).toBe('vertical');
    expect(template.content.querySelector('section')?.getAttribute('data-orientation')).toBe('vertical');
    expect(template.content.querySelector('section')?.style.getPropertyValue('--dwh-comparison-position')).toBe('72%');
    expect(template.content.querySelector('section')?.getAttribute('style')).toContain('aspect-ratio:1;');
    expect(template.content.querySelector('section')?.style.getPropertyValue('--dwh-comparison-fit')).toBe('contain');

    fireEvent.click(screen.getByRole('button', { name: 'Copy embed code' }));
    await screen.findByText('Embed code copied.');
    expect(writeText).toHaveBeenCalledWith(code);
    writeText.mockRejectedValueOnce(new Error('clipboard unavailable'));
    fireEvent.click(screen.getByRole('button', { name: 'Copy embed code' }));
    await screen.findByText('Select and copy the embed code below.');
  } finally {
    decode.mockRestore();
    if (clipboard) Object.defineProperty(navigator, 'clipboard', clipboard);
    else Reflect.deleteProperty(navigator, 'clipboard');
  }
});

test('explains unsupported and unreadable files without generating an embed', async () => {
  const decode = jest.spyOn(window, 'Image').mockImplementation(() => {
    const image = document.createElement('img');
    Object.defineProperty(image, 'src', { set: () => image.dispatchEvent(new Event('error')) });
    return image;
  });
  try {
    render(<BeforeAfterSliderPage />, { wrapper: MemoryRouter });
    fireEvent.change(screen.getByLabelText('Before image'), {
      target: { files: [new File(['svg'], 'example.svg', { type: 'image/svg+xml' })] },
    });
    expect(screen.getByRole('alert')).toHaveTextContent('Choose a JPG, PNG, or WebP image.');
    fireEvent.change(screen.getByLabelText('After image'), {
      target: { files: [new File(['broken'], 'bad.png', { type: 'image/png' })] },
    });
    await waitFor(() => expect(screen.getByText('This image could not be opened. Try a different file.')).toBeInTheDocument());
    expect(screen.queryByRole('textbox', { name: 'Generated embed code' })).not.toBeInTheDocument();
  } finally {
    decode.mockRestore();
  }
});

test('reopens both images and settings, renames only the saved name, and duplicates edits separately', async () => {
  const original = { id: 'project', name: 'Project', updatedAt: 1 };
  const content: BeforeAfterDraftContent = {
    before: { name: 'original.png', src: 'data:image/png;base64,YmVmb3Jl', width: 600, height: 400 },
    after: { name: 'edited.webp', src: 'data:image/webp;base64,YWZ0ZXI=', width: 600, height: 400 },
    labels: { before: 'Original', after: '' },
    startPosition: 0,
  };
  const saved = { id: 'duplicate', name: 'Renamed (copy)', updatedAt: 3 };
  jest.mocked(beforeAfterDrafts.list).mockResolvedValue([original]);
  jest.mocked(beforeAfterDrafts.read).mockResolvedValueOnce({ info: original, content });
  jest.mocked(beforeAfterDrafts.rename).mockResolvedValue({ ...original, name: 'Renamed', updatedAt: 2 });
  const edited: BeforeAfterDraftContent = {
    ...content, labels: { before: 'Updated original', after: '' }, startPosition: 82,
    orientation: 'vertical', aspectRatio: '9:16', imageFit: 'contain',
    beforePosition: { x: -18, y: 0 }, afterPosition: { x: 0, y: 11 },
    beforeZoom: 135, afterZoom: 80,
    beforeRotation: -12, afterRotation: 95,
  };
  jest.mocked(beforeAfterDrafts.save).mockResolvedValue(saved);
  jest.mocked(beforeAfterDrafts.read).mockResolvedValueOnce({ info: saved, content: edited });

  render(<MemoryRouter initialEntries={['/before-after-slider?draft=project']}><BeforeAfterSliderPage /></MemoryRouter>);
  await screen.findByText('original.png');
  expect(screen.getByText('edited.webp')).toBeInTheDocument();
  expect(screen.getByLabelText('Starting position')).toHaveValue('0');
  expect(screen.getByLabelText('Slider direction')).toHaveValue('horizontal');
  expect(screen.getByLabelText('Aspect ratio')).toHaveValue('auto');
  expect(screen.getByLabelText('Image fit')).toHaveValue('cover');
  expect(screen.getByLabelText('Before horizontal position')).toHaveValue('0');
  expect(screen.getByLabelText('After vertical position')).toHaveValue('0');
  expect(screen.getByLabelText('Before image zoom')).toHaveValue('100');
  expect(screen.getByLabelText('After image zoom')).toHaveValue('100');
  expect(screen.getByLabelText('Before image rotation')).toHaveValue('0');
  expect(screen.getByLabelText('After image rotation')).toHaveValue('0');
  expect(screen.getByLabelText('After label')).toHaveValue('');
  expect(screen.getByRole<HTMLTextAreaElement>('textbox', { name: 'Generated embed code' }).value)
    .toContain('data:image/webp;base64,YWZ0ZXI=');
  fireEvent.change(screen.getByLabelText('Before label'), { target: { value: 'Updated original' } });
  fireEvent.change(screen.getByLabelText('Starting position'), { target: { value: '82' } });
  fireEvent.change(screen.getByLabelText('Slider direction'), { target: { value: 'vertical' } });
  fireEvent.change(screen.getByLabelText('Aspect ratio'), { target: { value: '9:16' } });
  fireEvent.change(screen.getByLabelText('Image fit'), { target: { value: 'contain' } });
  fireEvent.change(screen.getByLabelText('Before horizontal position'), { target: { value: '-18' } });
  fireEvent.change(screen.getByLabelText('After vertical position'), { target: { value: '11' } });
  fireEvent.change(screen.getByLabelText('Before image zoom'), { target: { value: '135' } });
  fireEvent.change(screen.getByLabelText('After image zoom'), { target: { value: '80' } });
  fireEvent.change(screen.getByLabelText('Before image rotation'), { target: { value: '-12' } });
  fireEvent.change(screen.getByLabelText('After image rotation'), { target: { value: '95' } });
  fireEvent.change(screen.getByLabelText('Draft name'), { target: { value: 'Renamed' } });
  fireEvent.click(screen.getByRole('button', { name: 'Rename' }));
  await screen.findByText('Draft renamed.');
  expect(beforeAfterDrafts.rename).toHaveBeenCalledWith('project', 'Renamed');
  expect(beforeAfterDrafts.save).not.toHaveBeenCalled();
  expect(screen.getByText('Unsaved changes')).toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: 'Duplicate' }));
  await screen.findByText('Draft duplicated.');
  expect(beforeAfterDrafts.save).toHaveBeenCalledWith('Renamed (copy)', edited);
  expect(beforeAfterDrafts.read).toHaveBeenLastCalledWith('duplicate');
  expect(await screen.findByText('edited.webp')).toBeInTheDocument();
  expect(screen.getByLabelText('Draft name')).toHaveValue('Renamed (copy)');
  expect(screen.getByLabelText('Starting position')).toHaveValue('82');
  expect(screen.getByLabelText('Slider direction')).toHaveValue('vertical');
  expect(screen.getByLabelText('Aspect ratio')).toHaveValue('9:16');
  expect(screen.getByLabelText('Image fit')).toHaveValue('contain');
  expect(screen.getByLabelText('Before horizontal position')).toHaveValue('-18');
  expect(screen.getByLabelText('After vertical position')).toHaveValue('11');
  expect(screen.getByLabelText('Before image zoom')).toHaveValue('135');
  expect(screen.getByLabelText('After image zoom')).toHaveValue('80');
  expect(screen.getByLabelText('Before image rotation')).toHaveValue('-12');
  expect(screen.getByLabelText('After image rotation')).toHaveValue('95');
});

test('resets each image alignment independently and saves the resulting settings', async () => {
  const info = { id: 'aligned', name: 'Aligned comparison', updatedAt: 1 };
  const content: BeforeAfterDraftContent = {
    before: { name: 'before.png', src: 'data:image/png;base64,YmVmb3Jl', width: 600, height: 400 },
    after: { name: 'after.webp', src: 'data:image/webp;base64,YWZ0ZXI=', width: 600, height: 400 },
    labels: { before: 'Original', after: 'Updated' },
    startPosition: 64, orientation: 'vertical', aspectRatio: '4:5', imageFit: 'contain',
    beforePosition: { x: 12, y: -9 }, beforeZoom: 142, beforeRotation: -27,
    afterPosition: { x: -20, y: 18 }, afterZoom: 83, afterRotation: 32,
  };
  jest.mocked(beforeAfterDrafts.list).mockResolvedValue([info]);
  jest.mocked(beforeAfterDrafts.read).mockResolvedValue({ info, content });
  jest.mocked(beforeAfterDrafts.save).mockResolvedValue({ ...info, updatedAt: 2 });
  render(<MemoryRouter initialEntries={['/before-after-slider?draft=aligned']}><BeforeAfterSliderPage /></MemoryRouter>);
  await screen.findByText('before.png');

  const assertAlignment = (side: 'Before' | 'After', values: number[]) => {
    ['horizontal position', 'vertical position', 'image zoom', 'image rotation'].forEach((label, index) => {
      expect(screen.getByLabelText(`${side} ${label}`)).toHaveValue(String(values[index]));
    });
  };
  const embedCode = () => screen.getByRole<HTMLTextAreaElement>('textbox', { name: 'Generated embed code' }).value;

  fireEvent.click(screen.getByRole('button', { name: 'Reset alignment for Before image' }));
  assertAlignment('Before', [0, 0, 100, 0]);
  assertAlignment('After', [-20, 18, 83, 32]);
  expect(embedCode()).toContain('translate(0%,0%) rotate(0deg) scale(1)');
  expect(embedCode()).toContain('translate(-20%,18%) rotate(32deg) scale(0.83)');
  expect(screen.getByTitle('Before and After Slider preview').getAttribute('srcdoc')).toContain(embedCode());
  expect(screen.getByText('Unsaved changes')).toBeInTheDocument();
  expect(beforeAfterDrafts.save).not.toHaveBeenCalled();

  fireEvent.change(screen.getByLabelText('Before image zoom'), { target: { value: '109' } });
  fireEvent.click(screen.getByRole('button', { name: 'Reset alignment for After image' }));
  assertAlignment('Before', [0, 0, 109, 0]);
  assertAlignment('After', [0, 0, 100, 0]);
  fireEvent.click(screen.getByRole('button', { name: 'Save draft' }));
  await screen.findByText('Draft saved.');
  expect(beforeAfterDrafts.save).toHaveBeenCalledWith(info.name, {
    ...content,
    beforePosition: { x: 0, y: 0 }, beforeZoom: 109, beforeRotation: 0,
    afterPosition: { x: 0, y: 0 }, afterZoom: 100, afterRotation: 0,
  }, info.id);
});

test('swaps images, labels, and alignment without changing the comparison settings', async () => {
  const info = { id: 'swap', name: 'Comparison', updatedAt: 1 };
  const content: BeforeAfterDraftContent = {
    before: { name: 'before.png', src: 'data:image/png;base64,YmVmb3Jl', width: 600, height: 400 },
    after: { name: 'after.webp', src: 'data:image/webp;base64,YWZ0ZXI=', width: 400, height: 600 },
    labels: { before: 'Original', after: 'Updated' },
    startPosition: 64, orientation: 'vertical', aspectRatio: 'auto', imageFit: 'contain',
    beforePosition: { x: 12, y: -9 }, beforeZoom: 142, beforeRotation: -27,
    afterPosition: { x: -20, y: 18 }, afterZoom: 83, afterRotation: 32,
  };
  jest.mocked(beforeAfterDrafts.read).mockResolvedValue({ info, content });
  jest.mocked(beforeAfterDrafts.save).mockResolvedValue({ ...info, updatedAt: 2 });
  render(<MemoryRouter initialEntries={['/before-after-slider?draft=swap']}><BeforeAfterSliderPage /></MemoryRouter>);
  await screen.findByText('before.png');

  const swap = screen.getByRole('button', { name: 'Swap images' });
  const embedCode = () => screen.getByRole<HTMLTextAreaElement>('textbox', { name: 'Generated embed code' }).value;
  const original = embedCode();
  fireEvent.click(swap);
  expect(screen.getByLabelText('Before label')).toHaveValue('Updated');
  expect(screen.getByLabelText('After label')).toHaveValue('Original');
  const swapped = embedCode();
  const template = document.createElement('template');
  template.innerHTML = swapped;
  const images = template.content.querySelectorAll('img');
  expect(images[0].getAttribute('src')).toBe(content.after?.src);
  expect(images[0].getAttribute('style')).toBe('transform:translate(-20%,18%) rotate(32deg) scale(0.83)');
  expect(images[1].getAttribute('src')).toBe(content.before?.src);
  expect(images[1].getAttribute('style')).toBe('transform:translate(12%,-9%) rotate(-27deg) scale(1.42)');
  expect(swapped).toContain('aspect-ratio:0.75;--dwh-comparison-fit:contain;--dwh-comparison-position:64%');
  expect(screen.getByTitle('Before and After Slider preview').getAttribute('srcdoc')).toContain(swapped);
  expect(beforeAfterDrafts.save).not.toHaveBeenCalled();

  fireEvent.click(swap);
  expect(embedCode()).toBe(original);
  fireEvent.click(swap);
  fireEvent.click(screen.getByRole('button', { name: 'Save draft' }));
  await screen.findByText('Draft saved.');
  expect(beforeAfterDrafts.save).toHaveBeenCalledWith(info.name, {
    ...content, before: content.after, after: content.before,
    labels: { before: 'Updated', after: 'Original' },
    beforePosition: content.afterPosition, beforeZoom: 83, beforeRotation: 32,
    afterPosition: content.beforePosition, afterZoom: 142, afterRotation: -27,
  }, info.id);
});

test('overlays the preview with adjustable opacity and keeps the generated embed a comparison slider', async () => {
  const info = { id: 'align-preview', name: 'Alignment preview', updatedAt: 1 };
  jest.mocked(beforeAfterDrafts.read).mockResolvedValue({
    info,
    content: {
      before: { name: 'before.png', src: 'data:image/png;base64,YmVmb3Jl', width: 600, height: 400 },
      after: { name: 'after.webp', src: 'data:image/webp;base64,YWZ0ZXI=', width: 600, height: 400 },
      labels: { before: 'Original', after: 'Updated' },
      startPosition: 64, orientation: 'vertical', afterZoom: 120,
    },
  });
  jest.mocked(beforeAfterDrafts.save).mockResolvedValue(info);

  render(<MemoryRouter initialEntries={['/before-after-slider?draft=align-preview']}><BeforeAfterSliderPage /></MemoryRouter>);
  await screen.findByText('before.png');
  const compare = screen.getByRole('button', { name: 'Compare', pressed: true });
  const alignment = screen.getByRole('button', { name: 'Alignment mode', pressed: false });
  const frame = screen.getByTitle<HTMLIFrameElement>('Before and After Slider preview');
  const embed = screen.getByRole<HTMLTextAreaElement>('textbox', { name: 'Generated embed code' });
  const original = embed.value;
  expect(screen.queryByLabelText('After image opacity')).not.toBeInTheDocument();

  fireEvent.click(alignment);
  expect(alignment).toHaveAttribute('aria-pressed', 'true');
  const opacity = screen.getByLabelText('After image opacity');
  expect(opacity).toHaveValue('50');
  const overlay = frame.getAttribute('srcdoc');
  expect(overlay).toContain('class="dwh-alignment-preview"');
  expect(overlay).toContain(original);
  const sendOpacity = jest.spyOn(frame.contentWindow!, 'postMessage');
  fireEvent.change(opacity, { target: { value: '20' } });
  expect(opacity).toHaveValue('20');
  expect(sendOpacity).toHaveBeenLastCalledWith({ type: 'dwh-after-image-opacity', value: 20 }, '*');
  sendOpacity.mockRestore();
  expect(frame.getAttribute('srcdoc')).toBe(overlay);
  expect(embed).toHaveValue(original);
  expect(screen.queryByText('Unsaved changes')).not.toBeInTheDocument();

  const sendPosition = (source: Window, x: number, y: number) => {
    fireEvent(window, new MessageEvent('message', {
      source, data: { type: 'dwh-after-image-position', value: { x, y } },
    }));
  };
  sendPosition(window, -19, 11);
  sendPosition(frame.contentWindow!, -51, 11);
  expect(embed.value).toBe(original);
  sendPosition(frame.contentWindow!, -19, 11);
  expect(screen.getByLabelText('After horizontal position')).toHaveValue('-19');
  expect(screen.getByLabelText('After vertical position')).toHaveValue('11');
  expect(screen.getByLabelText('Before horizontal position')).toHaveValue('0');
  expect(frame.getAttribute('srcdoc')).toContain(embed.value);
  expect(embed.value).toContain('translate(-19%,11%) rotate(0deg) scale(1.2)');
  expect(screen.getByText('Unsaved changes')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Save draft' }));
  await screen.findByText('Draft saved.');
  expect(beforeAfterDrafts.save).toHaveBeenCalledWith(info.name, expect.objectContaining({
    afterPosition: { x: -19, y: 11 }, afterZoom: 120,
  }), info.id);
  fireEvent.click(compare);
  expect(screen.queryByLabelText('After image opacity')).not.toBeInTheDocument();
  expect(frame.getAttribute('srcdoc')).not.toContain('dwh-alignment-preview');
  expect(embed.value).not.toContain('dwh-after-image-opacity');
  expect(frame.getAttribute('srcdoc')).toContain(embed.value);
});
