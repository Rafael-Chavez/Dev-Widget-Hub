import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import BlogWidgetPage from './BlogWidgetPage';

const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const edit = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label, { exact: true }), { target: { value } });
const code = () => screen.getByRole<HTMLTextAreaElement>('textbox', { name: 'Blog embed code' }).value;

beforeEach(() => localStorage.clear());

test('reopens an unpublished article and exports it only after publishing', () => {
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
