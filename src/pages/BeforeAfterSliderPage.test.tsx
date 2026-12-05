import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import BeforeAfterSliderPage from './BeforeAfterSliderPage';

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
    fireEvent.change(screen.getByLabelText('Before image'), {
      target: { files: [new File(['before'], 'original.png', { type: 'image/png' })] },
    });
    await screen.findByText('original.png');
    expect(screen.getByText('Upload the after image to compare.')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('After image'), {
      target: { files: [new File(['after'], 'edited.webp', { type: 'image/webp' })] },
    });
    await screen.findByText('edited.webp');
    fireEvent.change(screen.getByLabelText('Before label'), { target: { value: 'Original <&">' } });
    fireEvent.change(screen.getByLabelText('After label'), { target: { value: '' } });
    fireEvent.change(screen.getByLabelText('Starting position'), { target: { value: '72' } });

    const code = screen.getByRole<HTMLTextAreaElement>('textbox', { name: 'Generated embed code' }).value;
    expect(screen.getByTitle('Before and After Slider preview').getAttribute('srcdoc')).toContain(code);
    const template = document.createElement('template');
    template.innerHTML = code;
    const images = template.content.querySelectorAll('img');
    expect(images[0].getAttribute('src')).toBe('data:image/png;base64,YmVmb3Jl');
    expect(images[0].getAttribute('alt')).toBe('Original <&">');
    expect(images[1].getAttribute('src')).toBe('data:image/webp;base64,YWZ0ZXI=');
    expect(images[1].getAttribute('alt')).toBe('After image');
    expect(template.content.querySelectorAll('.dwh-comparison-label')).toHaveLength(1);
    expect(template.content.querySelector('input')?.getAttribute('value')).toBe('72');
    expect(template.content.querySelector('section')?.style.getPropertyValue('--dwh-comparison-position')).toBe('72%');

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
