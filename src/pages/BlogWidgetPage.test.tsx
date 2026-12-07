import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import BlogWidgetPage from './BlogWidgetPage';

const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const edit = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label, { exact: true }), { target: { value } });
const code = () => screen.getByRole<HTMLTextAreaElement>('textbox', { name: 'Blog embed code' }).value;

beforeEach(() => localStorage.clear());

test('reopens an unpublished article and exports it only after publishing', async () => {
  const builder = render(<BlogWidgetPage />, { wrapper: MemoryRouter });
  click('Categories');
  click('Add category');
  edit('Category 3 name', 'Newsroom');
  click('Posts');
  click('Add post');
  click('Publish post');
  expect(screen.getByRole('alert')).toHaveTextContent('Add a title');
  edit('Post title', 'Studio & news');
  edit('Text', 'A private first draft');
  const category = screen.getByRole<HTMLOptionElement>('option', { name: 'Newsroom' });
  edit('Category', category.value);
  edit('Block type', 'heading');
  click('Add block');
  edit('Heading text', 'What changed');
  click('Move block 2 up');
  expect(code()).not.toContain('A private first draft');
  expect(screen.getByTitle('Blog live preview').getAttribute('srcdoc')).toContain('A private first draft');
  click('Design');
  click('Night Edition');
  click('Save blog');
  await screen.findByText('Blog saved in this browser.');
  builder.unmount();

  render(<BlogWidgetPage />, { wrapper: MemoryRouter });
  fireEvent.click(screen.getByRole('button', { name: 'Studio & news Draft' }));
  expect(screen.getByLabelText('Heading text')).toHaveValue('What changed');
  expect(screen.getByLabelText('Category')).toHaveDisplayValue('Newsroom');
  click('Publish post');
  expect(code()).toContain('data-theme="night"');
  expect(code()).toContain('Studio &amp; news');
  expect(code()).toContain('Newsroom');
  expect(code().indexOf('What changed')).toBeLessThan(code().indexOf('A private first draft'));
  click('Move to draft');
  expect(code()).not.toContain('A private first draft');
});

test('preserves uploaded images through the blog preview, save, and export', async () => {
  const builder = render(<BlogWidgetPage />, { wrapper: MemoryRouter });
  const image = new File(['example png'], 'cover.png', { type: 'image/png' });
  const attachment = new File(['example webp'], 'article.webp', { type: 'image/webp' });
  const ImageElement = window.Image;
  const decode = jest.spyOn(window, 'Image').mockImplementation(() => {
    const element = new ImageElement();
    Promise.resolve().then(() => element.dispatchEvent(new Event('load')));
    return element;
  });

  try {
    fireEvent.change(screen.getByLabelText('Upload cover image'), { target: { files: [image] } });
    edit('Block type', 'image');
    click('Add block');
    fireEvent.change(screen.getByLabelText('Upload image'), { target: { files: [attachment] } });
    await screen.findByRole('button', { name: 'Remove uploaded cover image' });
    await screen.findByRole('button', { name: 'Remove uploaded image' });
    expect(screen.getByTitle('Blog live preview').getAttribute('srcdoc')).toContain('data:image/png;base64,');
    expect(code()).toContain('data:image/webp;base64,');
    expect(code().match(/data:image\/png;base64,/g)).toHaveLength(1);
    click('Save blog');
    await screen.findByText('Blog saved in this browser.');
    builder.unmount();

    render(<BlogWidgetPage />, { wrapper: MemoryRouter });
    expect(screen.getByRole('button', { name: 'Remove uploaded cover image' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Remove uploaded image' })).toBeVisible();
    click('Remove uploaded cover image');
    expect(code()).not.toContain('data:image/png;base64,');
    expect(code()).toContain('data:image/webp;base64,');

    fireEvent.change(screen.getByLabelText('Upload cover image'), {
      target: { files: [new File(['<svg/>'], 'unsupported.svg', { type: 'image/svg+xml' })] },
    });
    expect(await screen.findByRole('alert')).toHaveTextContent('Choose a JPEG, PNG, WebP, or GIF image.');
  } finally {
    decode.mockRestore();
  }
});

test('keeps an article target stable across templates and title edits', () => {
  render(<BlogWidgetPage />, { wrapper: MemoryRouter });
  function firstArticleId() {
    const source = document.createElement('template');
    source.innerHTML = code();
    return source.content.querySelector('[data-post]')?.id;
  }
  const id = firstArticleId();
  expect(id).toMatch(/^blog-/);
  edit('Post title', 'Revised article title');
  edit('Cover image URL', 'javascript:alert(1)');
  edit('Text', '<script>untrusted text</script>');
  click('Design');
  for (const template of ['Studio Journal', 'Night Edition', 'Business Brief', 'Field Notes']) {
    click(template);
    expect(firstArticleId()).toBe(id);
  }
  expect(code()).toContain('Revised article title');
  expect(code()).not.toContain('javascript:alert');
  expect(code()).toContain('&lt;script&gt;untrusted text&lt;/script&gt;');
});
