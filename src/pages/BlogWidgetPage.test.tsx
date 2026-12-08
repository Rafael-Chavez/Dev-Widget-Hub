import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import BlogWidgetPage from './BlogWidgetPage';
import { createBlogBackup, parseBlogBackup } from './blogBackup';
import { readBlogDrafts, restoreBlogDrafts } from './blogDrafts';
import { initBlogReader } from './blogReader';

const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const edit = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label, { exact: true }), { target: { value } });
const code = () => screen.getByRole<HTMLTextAreaElement>('textbox', { name: 'Blog embed code' }).value;

beforeEach(() => localStorage.clear());

test('applies independent outline opacity to custom colors and template accents through a backup restore', async () => {
  const builder = render(<BlogWidgetPage />, { wrapper: MemoryRouter });
  click('Design');
  const title = () => screen.getByLabelText('Title outline opacity', { exact: true });
  const intro = () => screen.getByLabelText('Introduction outline opacity', { exact: true });
  expect(title()).toHaveValue('');
  expect(intro()).toHaveValue('');

  function checkColors(titleColor: string, introColor: string) {
    for (const markup of [code(), screen.getByTitle('Blog live preview').getAttribute('srcdoc')!]) {
      const html = document.createElement('div');
      html.innerHTML = markup;
      const header = html.querySelector<HTMLElement>('.dwh-blog-header')!;
      expect(header.style.getPropertyValue('--dwh-blog-title-outline-color')).toBe(titleColor);
      expect(header.style.getPropertyValue('--dwh-blog-introduction-outline-color')).toBe(introColor);
      expect(header.style.getPropertyValue('--dwh-blog-title-outline')).toBe('1.5px');
    }
  }
  edit('Title text outline', '1.5');
  edit('Title outline color', '#803040');
  edit('Title outline opacity', '0');
  checkColors('rgba(128, 48, 64, 0)', '');
  edit('Introduction outline opacity', '50');
  checkColors('rgba(128, 48, 64, 0)', 'rgba(40, 93, 73, 0.5)');
  click('Night Edition');
  checkColors('rgba(128, 48, 64, 0)', 'rgba(190, 209, 251, 0.5)');

  click('Save blog');
  await screen.findByText('Blog saved in this browser.');
  const drafts = parseBlogBackup(createBlogBackup(await readBlogDrafts()));
  expect(drafts[0]).toMatchObject({ titleOutlineOpacity: 0, introductionOutlineOpacity: 50 });
  builder.unmount();
  localStorage.clear();
  await restoreBlogDrafts(drafts);
  render(<BlogWidgetPage />, { wrapper: MemoryRouter });
  click('Design');
  expect(title()).toHaveValue('0');
  expect(intro()).toHaveValue('50');
  checkColors('rgba(128, 48, 64, 0)', 'rgba(190, 209, 251, 0.5)');
  edit('Title outline opacity', '');
  checkColors('#803040', 'rgba(190, 209, 251, 0.5)');
});

test('applies independent shadow opacity including zero and preserves it through a backup restore', async () => {
  const builder = render(<BlogWidgetPage />, { wrapper: MemoryRouter });
  click('Design');
  const title = () => screen.getByLabelText('Title shadow opacity', { exact: true });
  const intro = () => screen.getByLabelText('Introduction shadow opacity', { exact: true });
  expect(title()).toHaveValue('');
  expect(intro()).toHaveValue('');

  function checkShadows(titleShadow: string, introShadow: string) {
    for (const markup of [code(), screen.getByTitle('Blog live preview').getAttribute('srcdoc')!]) {
      const html = document.createElement('div');
      html.innerHTML = markup;
      const header = html.querySelector<HTMLElement>('.dwh-blog-header')!;
      expect(header.style.getPropertyValue('--dwh-blog-title-shadow')).toBe(titleShadow);
      expect(header.style.getPropertyValue('--dwh-blog-introduction-shadow')).toBe(introShadow);
    }
  }
  const defaultTitle = '-4px 3px 8px rgba(128, 48, 64, 0.55)';
  const transparentTitle = '-4px 3px 8px rgba(128, 48, 64, 0)';
  const opaqueIntro = '0 1px 2px rgba(0, 0, 0, 1)';
  edit('Title text shadow', 'strong');
  edit('Title shadow color', '#803040');
  edit('Title shadow blur', '8');
  edit('Title horizontal shadow offset', '-4');
  edit('Introduction text shadow', 'subtle');
  checkShadows(defaultTitle, '0 1px 2px rgba(0, 0, 0, 0.25)');
  edit('Title shadow opacity', '0');
  edit('Introduction shadow opacity', '100');
  checkShadows(transparentTitle, opaqueIntro);
  edit('Introduction text shadow', 'none');
  checkShadows(transparentTitle, 'none');

  click('Save blog');
  await screen.findByText('Blog saved in this browser.');
  const drafts = parseBlogBackup(createBlogBackup(await readBlogDrafts()));
  expect(drafts[0]).toMatchObject({ titleShadowOpacity: 0, introductionShadowOpacity: 100 });
  builder.unmount();
  localStorage.clear();
  await restoreBlogDrafts(drafts);
  render(<BlogWidgetPage />, { wrapper: MemoryRouter });
  click('Design');
  expect(title()).toHaveValue('0');
  expect(intro()).toHaveValue('100');
  edit('Introduction text shadow', 'subtle');
  checkShadows(transparentTitle, opaqueIntro);
  edit('Title shadow opacity', '');
  checkShadows(defaultTitle, opaqueIntro);
});

test('keeps independent shadow offsets, including zero, through a backup restore', async () => {
  const builder = render(<BlogWidgetPage />, { wrapper: MemoryRouter });
  click('Design');
  const labels = ['Title horizontal shadow offset', 'Title vertical shadow offset',
    'Introduction horizontal shadow offset', 'Introduction vertical shadow offset'];
  const offset = (label: string) => screen.getByLabelText(label, { exact: true });
  labels.forEach((label) => expect(offset(label)).toHaveValue(''));
  edit('Title text shadow', 'strong');
  edit('Title shadow color', '#803040');
  edit('Title shadow blur', '8');
  edit('Introduction text shadow', 'subtle');
  const values = ['-4', '0', '5', '-3'];
  labels.forEach((label, index) => edit(label, values[index]));

  function checkShadows(titleShadow: string, introShadow: string) {
    for (const markup of [code(), screen.getByTitle('Blog live preview').getAttribute('srcdoc')!]) {
      const html = document.createElement('div');
      html.innerHTML = markup;
      const header = html.querySelector<HTMLElement>('.dwh-blog-header')!;
      expect(header.style.getPropertyValue('--dwh-blog-title-shadow')).toBe(titleShadow);
      expect(header.style.getPropertyValue('--dwh-blog-introduction-shadow')).toBe(introShadow);
    }
  }
  const titleShadow = '-4px 0px 8px rgba(128, 48, 64, 0.55)';
  const introShadow = '5px -3px 2px rgba(0, 0, 0, 0.25)';
  checkShadows(titleShadow, introShadow);
  edit('Introduction text shadow', 'none');
  checkShadows(titleShadow, 'none');

  click('Save blog');
  await screen.findByText('Blog saved in this browser.');
  const drafts = parseBlogBackup(createBlogBackup(await readBlogDrafts()));
  expect(drafts[0]).toMatchObject({
    titleShadowOffsetX: -4, titleShadowOffsetY: 0, introductionShadowOffsetX: 5, introductionShadowOffsetY: -3,
  });
  builder.unmount();
  localStorage.clear();
  await restoreBlogDrafts(drafts);
  render(<BlogWidgetPage />, { wrapper: MemoryRouter });
  click('Design');
  labels.forEach((label, index) => expect(offset(label)).toHaveValue(values[index]));
  edit('Introduction text shadow', 'subtle');
  checkShadows(titleShadow, introShadow);
  edit('Title vertical shadow offset', '');
  checkShadows('-4px 3px 8px rgba(128, 48, 64, 0.55)', introShadow);
});

test('applies separate shadow blur overrides and restores zero blur from a backup', async () => {
  const builder = render(<BlogWidgetPage />, { wrapper: MemoryRouter });
  click('Design');
  const title = () => screen.getByLabelText('Title shadow blur', { exact: true });
  const intro = () => screen.getByLabelText('Introduction shadow blur', { exact: true });
  expect(title()).toHaveValue('');
  expect(intro()).toHaveValue('');

  function checkShadows(titleShadow: string, introShadow: string) {
    for (const markup of [code(), screen.getByTitle('Blog live preview').getAttribute('srcdoc')!]) {
      const html = document.createElement('div');
      html.innerHTML = markup;
      const header = html.querySelector<HTMLElement>('.dwh-blog-header')!;
      expect(header.style.getPropertyValue('--dwh-blog-title-shadow')).toBe(titleShadow);
      expect(header.style.getPropertyValue('--dwh-blog-introduction-shadow')).toBe(introShadow);
    }
  }
  const defaultTitle = '0 3px 6px rgba(128, 48, 64, 0.55)';
  const sharpTitle = '0 3px 0px rgba(128, 48, 64, 0.55)';
  const blurredIntro = '0 1px 12px rgba(0, 0, 0, 0.25)';
  edit('Title text shadow', 'strong');
  edit('Title shadow color', '#803040');
  edit('Introduction text shadow', 'subtle');
  checkShadows(defaultTitle, '0 1px 2px rgba(0, 0, 0, 0.25)');
  edit('Title shadow blur', '0');
  edit('Introduction shadow blur', '12');
  checkShadows(sharpTitle, blurredIntro);
  edit('Introduction text shadow', 'none');
  checkShadows(sharpTitle, 'none');

  click('Save blog');
  await screen.findByText('Blog saved in this browser.');
  const drafts = parseBlogBackup(createBlogBackup(await readBlogDrafts()));
  expect(drafts[0]).toMatchObject({ titleShadowBlur: 0, introductionShadowBlur: 12 });
  builder.unmount();
  localStorage.clear();
  await restoreBlogDrafts(drafts);
  render(<BlogWidgetPage />, { wrapper: MemoryRouter });
  click('Design');
  expect(title()).toHaveValue('0');
  expect(intro()).toHaveValue('12');
  edit('Introduction text shadow', 'subtle');
  checkShadows(sharpTitle, blurredIntro);
  edit('Title shadow blur', '');
  checkShadows(defaultTitle, blurredIntro);
});

test('keeps independent shadow colors and preset opacity through a backup restore', async () => {
  const builder = render(<BlogWidgetPage />, { wrapper: MemoryRouter });
  click('Design');
  const title = () => screen.getByLabelText('Title shadow color', { exact: true });
  const intro = () => screen.getByLabelText('Introduction shadow color', { exact: true });
  expect(title()).toHaveValue('#000000');
  expect(intro()).toHaveValue('#000000');

  function checkShadows(titleShadow: string, introShadow: string) {
    for (const markup of [code(), screen.getByTitle('Blog live preview').getAttribute('srcdoc')!]) {
      const html = document.createElement('div');
      html.innerHTML = markup;
      const header = html.querySelector<HTMLElement>('.dwh-blog-header')!;
      expect(header.style.getPropertyValue('--dwh-blog-title-shadow')).toBe(titleShadow);
      expect(header.style.getPropertyValue('--dwh-blog-introduction-shadow')).toBe(introShadow);
    }
  }
  const titleShadow = '0 3px 6px rgba(128, 48, 64, 0.55)';
  const introShadow = '0 1px 2px rgba(35, 69, 103, 0.25)';
  edit('Title text shadow', 'strong');
  edit('Introduction text shadow', 'subtle');
  edit('Title shadow color', '#803040');
  checkShadows(titleShadow, '0 1px 2px rgba(0, 0, 0, 0.25)');
  edit('Introduction shadow color', '#234567');
  edit('Title text shadow', 'none');
  checkShadows('none', introShadow);

  click('Save blog');
  await screen.findByText('Blog saved in this browser.');
  const drafts = parseBlogBackup(createBlogBackup(await readBlogDrafts()));
  expect(drafts[0]).toMatchObject({ titleShadowColor: '#803040', introductionShadowColor: '#234567' });
  builder.unmount();
  localStorage.clear();
  await restoreBlogDrafts(drafts);
  render(<BlogWidgetPage />, { wrapper: MemoryRouter });
  click('Design');
  expect(title()).toHaveValue('#803040');
  expect(intro()).toHaveValue('#234567');
  edit('Title text shadow', 'strong');
  checkShadows(titleShadow, introShadow);
  click('Template default for title shadow color');
  checkShadows('0 3px 6px rgba(0, 0, 0, 0.55)', introShadow);
});

test('sets outline colors independently and restores them from a backup', async () => {
  const builder = render(<BlogWidgetPage />, { wrapper: MemoryRouter });
  click('Design');
  const title = () => screen.getByLabelText('Title outline color', { exact: true });
  const intro = () => screen.getByLabelText('Introduction outline color', { exact: true });
  expect(title()).toHaveValue('#285d49');
  expect(intro()).toHaveValue('#285d49');

  function checkColors(titleColor: string, introColor: string) {
    for (const markup of [code(), screen.getByTitle('Blog live preview').getAttribute('srcdoc')!]) {
      const html = document.createElement('div');
      html.innerHTML = markup;
      const header = html.querySelector<HTMLElement>('.dwh-blog-header')!;
      expect(header.style.getPropertyValue('--dwh-blog-title-outline-color')).toBe(titleColor);
      expect(header.style.getPropertyValue('--dwh-blog-introduction-outline-color')).toBe(introColor);
    }
  }
  edit('Title outline color', '#803040');
  checkColors('#803040', '');
  edit('Introduction outline color', '#234567');
  click('Night Edition');
  checkColors('#803040', '#234567');

  click('Save blog');
  await screen.findByText('Blog saved in this browser.');
  const drafts = parseBlogBackup(createBlogBackup(await readBlogDrafts()));
  expect(drafts[0]).toMatchObject({ titleOutlineColor: '#803040', introductionOutlineColor: '#234567' });
  builder.unmount();
  localStorage.clear();
  await restoreBlogDrafts(drafts);
  render(<BlogWidgetPage />, { wrapper: MemoryRouter });
  click('Design');
  expect(title()).toHaveValue('#803040');
  expect(intro()).toHaveValue('#234567');
  checkColors('#803040', '#234567');
  click('Template default for title outline color');
  expect(title()).toHaveValue('#bed1fb');
  checkColors('', '#234567');
});

test('sets header outlines independently and restores them from a backup', async () => {
  const builder = render(<BlogWidgetPage />, { wrapper: MemoryRouter });
  click('Design');
  const title = () => screen.getByLabelText('Title text outline', { exact: true });
  const intro = () => screen.getByLabelText('Introduction text outline', { exact: true });
  expect(title()).toHaveValue('0');
  expect(intro()).toHaveValue('0');

  function checkOutlines(titleOutline: string, introOutline: string) {
    for (const markup of [code(), screen.getByTitle('Blog live preview').getAttribute('srcdoc')!]) {
      const html = document.createElement('div');
      html.innerHTML = markup;
      const header = html.querySelector<HTMLElement>('.dwh-blog-header')!;
      expect(header.style.getPropertyValue('--dwh-blog-title-outline')).toBe(titleOutline);
      expect(header.style.getPropertyValue('--dwh-blog-introduction-outline')).toBe(introOutline);
    }
  }
  edit('Title text outline', '1.5');
  checkOutlines('1.5px', '');
  edit('Introduction text outline', '0.5');
  checkOutlines('1.5px', '0.5px');
  edit('Title text outline', '0');
  checkOutlines('0px', '0.5px');
  edit('Title text outline', '1');

  click('Save blog');
  await screen.findByText('Blog saved in this browser.');
  const drafts = parseBlogBackup(createBlogBackup(await readBlogDrafts()));
  expect(drafts[0]).toMatchObject({ titleTextOutline: 1, introductionTextOutline: 0.5 });
  builder.unmount();
  localStorage.clear();
  await restoreBlogDrafts(drafts);
  render(<BlogWidgetPage />, { wrapper: MemoryRouter });
  click('Design');
  expect(title()).toHaveValue('1');
  expect(intro()).toHaveValue('0.5');
  checkOutlines('1px', '0.5px');
});

test('sets title and introduction shadows independently and restores them from a backup', async () => {
  const builder = render(<BlogWidgetPage />, { wrapper: MemoryRouter });
  click('Design');
  const title = () => screen.getByLabelText('Title text shadow', { exact: true });
  const intro = () => screen.getByLabelText('Introduction text shadow', { exact: true });
  expect(title()).toHaveValue('none');
  expect(intro()).toHaveValue('none');
  const strong = '0 3px 6px rgba(0, 0, 0, 0.55)';
  const subtle = '0 1px 2px rgba(0, 0, 0, 0.25)';

  function checkShadows(titleShadow: string, introShadow: string) {
    for (const markup of [code(), screen.getByTitle('Blog live preview').getAttribute('srcdoc')!]) {
      const html = document.createElement('div');
      html.innerHTML = markup;
      const header = html.querySelector<HTMLElement>('.dwh-blog-header')!;
      expect(header.style.getPropertyValue('--dwh-blog-title-shadow')).toBe(titleShadow);
      expect(header.style.getPropertyValue('--dwh-blog-introduction-shadow')).toBe(introShadow);
    }
  }
  edit('Title text shadow', 'strong');
  checkShadows(strong, '');
  edit('Introduction text shadow', 'subtle');
  checkShadows(strong, subtle);

  click('Save blog');
  await screen.findByText('Blog saved in this browser.');
  const drafts = parseBlogBackup(createBlogBackup(await readBlogDrafts()));
  expect(drafts[0]).toMatchObject({ titleTextShadow: 'strong', introductionTextShadow: 'subtle' });
  builder.unmount();
  localStorage.clear();
  await restoreBlogDrafts(drafts);
  render(<BlogWidgetPage />, { wrapper: MemoryRouter });
  click('Design');
  expect(title()).toHaveValue('strong');
  expect(intro()).toHaveValue('subtle');
  checkShadows(strong, subtle);
  edit('Title text shadow', 'none');
  checkShadows('none', subtle);
});

test('sets title and introduction font styles independently and restores them from a backup', async () => {
  const builder = render(<BlogWidgetPage />, { wrapper: MemoryRouter });
  click('Design');
  const title = () => screen.getByLabelText('Title font style', { exact: true });
  const intro = () => screen.getByLabelText('Introduction font style', { exact: true });
  expect(title()).toHaveValue('normal');
  expect(intro()).toHaveValue('normal');

  function checkStyles(titleStyle: string, introStyle: string) {
    for (const markup of [code(), screen.getByTitle('Blog live preview').getAttribute('srcdoc')!]) {
      const html = document.createElement('div');
      html.innerHTML = markup;
      const header = html.querySelector<HTMLElement>('.dwh-blog-header')!;
      expect(header.style.getPropertyValue('--dwh-blog-title-font-style')).toBe(titleStyle);
      expect(header.style.getPropertyValue('--dwh-blog-introduction-font-style')).toBe(introStyle);
    }
  }
  edit('Title font style', 'italic');
  checkStyles('italic', '');
  edit('Introduction font style', 'italic');
  edit('Title font style', 'normal');
  checkStyles('normal', 'italic');

  click('Save blog');
  await screen.findByText('Blog saved in this browser.');
  const drafts = parseBlogBackup(createBlogBackup(await readBlogDrafts()));
  expect(drafts[0]).toMatchObject({ titleFontStyle: 'normal', introductionFontStyle: 'italic' });
  builder.unmount();
  localStorage.clear();
  await restoreBlogDrafts(drafts);
  render(<BlogWidgetPage />, { wrapper: MemoryRouter });
  click('Design');
  expect(title()).toHaveValue('normal');
  expect(intro()).toHaveValue('italic');
  checkStyles('normal', 'italic');
});

test('sets title and introduction decorations independently and restores them from a backup', async () => {
  const builder = render(<BlogWidgetPage />, { wrapper: MemoryRouter });
  click('Design');
  const title = () => screen.getByLabelText('Title text decoration', { exact: true });
  const intro = () => screen.getByLabelText('Introduction text decoration', { exact: true });
  expect(title()).toHaveValue('none');
  expect(intro()).toHaveValue('none');

  function checkDecorations(titleLine: string, introLine: string) {
    for (const markup of [code(), screen.getByTitle('Blog live preview').getAttribute('srcdoc')!]) {
      const html = document.createElement('div');
      html.innerHTML = markup;
      const header = html.querySelector<HTMLElement>('.dwh-blog-header')!;
      expect(header.style.getPropertyValue('--dwh-blog-title-decoration')).toBe(titleLine);
      expect(header.style.getPropertyValue('--dwh-blog-introduction-decoration')).toBe(introLine);
    }
  }
  edit('Title text decoration', 'underline');
  checkDecorations('underline', '');
  edit('Introduction text decoration', 'line-through');
  checkDecorations('underline', 'line-through');

  click('Save blog');
  await screen.findByText('Blog saved in this browser.');
  const drafts = parseBlogBackup(createBlogBackup(await readBlogDrafts()));
  expect(drafts[0]).toMatchObject({ titleTextDecoration: 'underline', introductionTextDecoration: 'line-through' });
  builder.unmount();
  localStorage.clear();
  await restoreBlogDrafts(drafts);
  render(<BlogWidgetPage />, { wrapper: MemoryRouter });
  click('Design');
  expect(title()).toHaveValue('underline');
  expect(intro()).toHaveValue('line-through');
  checkDecorations('underline', 'line-through');
  edit('Title text decoration', 'none');
  checkDecorations('none', 'line-through');
});

test('sets header case independently without altering the text saved in a backup', async () => {
  const builder = render(<BlogWidgetPage />, { wrapper: MemoryRouter });
  click('Design');
  const title = () => screen.getByLabelText('Title text transform', { exact: true });
  const intro = () => screen.getByLabelText('Introduction text transform', { exact: true });
  expect(title()).toHaveValue('');
  expect(intro()).toHaveValue('');
  edit('Blog title', 'A Mixed-Case Title');
  edit('Blog introduction', 'An introduction with NASA in uppercase.');

  function checkCase(titleCase: string, introCase: string) {
    for (const markup of [code(), screen.getByTitle('Blog live preview').getAttribute('srcdoc')!]) {
      const html = document.createElement('div');
      html.innerHTML = markup;
      const header = html.querySelector<HTMLElement>('.dwh-blog-header')!;
      expect(header.style.getPropertyValue('--dwh-blog-title-transform')).toBe(titleCase);
      expect(header.style.getPropertyValue('--dwh-blog-introduction-transform')).toBe(introCase);
      expect(header.querySelector('h2')?.textContent).toBe('A Mixed-Case Title');
      expect(header.querySelector('p')?.textContent).toBe('An introduction with NASA in uppercase.');
    }
  }
  edit('Title text transform', 'uppercase');
  checkCase('uppercase', '');
  edit('Introduction text transform', 'lowercase');
  checkCase('uppercase', 'lowercase');

  click('Save blog');
  await screen.findByText('Blog saved in this browser.');
  const drafts = parseBlogBackup(createBlogBackup(await readBlogDrafts()));
  expect(drafts[0]).toMatchObject({ titleTextTransform: 'uppercase', introductionTextTransform: 'lowercase' });
  builder.unmount();
  localStorage.clear();
  await restoreBlogDrafts(drafts);
  render(<BlogWidgetPage />, { wrapper: MemoryRouter });
  click('Design');
  expect(title()).toHaveValue('uppercase');
  expect(intro()).toHaveValue('lowercase');
  edit('Title text transform', 'none');
  checkCase('none', 'lowercase');
  edit('Title text transform', '');
  checkCase('', 'lowercase');
});

test('sets header letter spacing independently and restores explicit zero from a backup', async () => {
  const builder = render(<BlogWidgetPage />, { wrapper: MemoryRouter });
  click('Design');
  const title = () => screen.getByLabelText('Title letter spacing', { exact: true });
  const intro = () => screen.getByLabelText('Introduction letter spacing', { exact: true });
  expect(title()).toHaveValue('');
  expect(intro()).toHaveValue('');

  function checkSpacing(titleSpacing: string, introSpacing: string) {
    for (const markup of [code(), screen.getByTitle('Blog live preview').getAttribute('srcdoc')!]) {
      const html = document.createElement('div');
      html.innerHTML = markup;
      const header = html.querySelector<HTMLElement>('.dwh-blog-header')!;
      expect(header.style.getPropertyValue('--dwh-blog-title-letter-spacing')).toBe(titleSpacing);
      expect(header.style.getPropertyValue('--dwh-blog-introduction-letter-spacing')).toBe(introSpacing);
    }
  }
  checkSpacing('', '');
  edit('Title letter spacing', '-0.02');
  checkSpacing('-0.02em', '');
  edit('Title letter spacing', '0');
  edit('Introduction letter spacing', '0.08');
  checkSpacing('0em', '0.08em');

  click('Save blog');
  await screen.findByText('Blog saved in this browser.');
  const drafts = parseBlogBackup(createBlogBackup(await readBlogDrafts()));
  expect(drafts[0]).toMatchObject({ titleLetterSpacing: 0, introductionLetterSpacing: 0.08 });
  builder.unmount();
  localStorage.clear();
  await restoreBlogDrafts(drafts);
  render(<BlogWidgetPage />, { wrapper: MemoryRouter });
  click('Design');
  expect(title()).toHaveValue('0');
  expect(intro()).toHaveValue('0.08');
  checkSpacing('0em', '0.08em');
  edit('Title letter spacing', '');
  checkSpacing('', '0.08em');
});

test('sets header line heights independently and restores them from a backup', async () => {
  const builder = render(<BlogWidgetPage />, { wrapper: MemoryRouter });
  click('Design');
  const title = () => screen.getByLabelText('Title line height', { exact: true });
  const intro = () => screen.getByLabelText('Introduction line height', { exact: true });
  expect(title()).toHaveValue('');
  expect(intro()).toHaveValue('');

  function checkHeights(titleHeight: string, introHeight: string) {
    for (const markup of [code(), screen.getByTitle('Blog live preview').getAttribute('srcdoc')!]) {
      const html = document.createElement('div');
      html.innerHTML = markup;
      const header = html.querySelector<HTMLElement>('.dwh-blog-header')!;
      expect(header.style.getPropertyValue('--dwh-blog-title-line-height')).toBe(titleHeight);
      expect(header.style.getPropertyValue('--dwh-blog-introduction-line-height')).toBe(introHeight);
    }
  }
  checkHeights('', '');
  edit('Title line height', '1.2');
  checkHeights('1.2', '');
  edit('Introduction line height', '1.8');
  checkHeights('1.2', '1.8');

  click('Save blog');
  await screen.findByText('Blog saved in this browser.');
  const drafts = parseBlogBackup(createBlogBackup(await readBlogDrafts()));
  expect(drafts[0]).toMatchObject({ titleLineHeight: 1.2, introductionLineHeight: 1.8 });
  builder.unmount();
  localStorage.clear();
  await restoreBlogDrafts(drafts);
  render(<BlogWidgetPage />, { wrapper: MemoryRouter });
  click('Design');
  expect(title()).toHaveValue('1.2');
  expect(intro()).toHaveValue('1.8');
  checkHeights('1.2', '1.8');
  edit('Title line height', '');
  checkHeights('', '1.8');
});

test('sets header font families independently and restores them from a backup', async () => {
  const builder = render(<BlogWidgetPage />, { wrapper: MemoryRouter });
  click('Design');
  const title = () => screen.getByLabelText('Title font family', { exact: true });
  const intro = () => screen.getByLabelText('Introduction font family', { exact: true });
  expect(title()).toHaveValue('');
  expect(intro()).toHaveValue('');
  const titleStack = 'Verdana,Geneva,sans-serif';
  const introStack = "'Courier New',Courier,monospace";

  function checkFonts(titleFont: string, introFont: string) {
    for (const markup of [code(), screen.getByTitle('Blog live preview').getAttribute('srcdoc')!]) {
      const html = document.createElement('div');
      html.innerHTML = markup;
      const header = html.querySelector<HTMLElement>('.dwh-blog-header')!;
      expect(header.style.getPropertyValue('--dwh-blog-title-family')).toBe(titleFont);
      expect(header.style.getPropertyValue('--dwh-blog-introduction-family')).toBe(introFont);
    }
  }
  checkFonts('', '');
  edit('Title font family', 'verdana');
  checkFonts(titleStack, '');
  edit('Introduction font family', 'courier');
  checkFonts(titleStack, introStack);

  click('Save blog');
  await screen.findByText('Blog saved in this browser.');
  const drafts = parseBlogBackup(createBlogBackup(await readBlogDrafts()));
  expect(drafts[0]).toMatchObject({ titleFontFamily: 'verdana', introductionFontFamily: 'courier' });
  builder.unmount();
  localStorage.clear();
  await restoreBlogDrafts(drafts);
  render(<BlogWidgetPage />, { wrapper: MemoryRouter });
  click('Design');
  expect(title()).toHaveValue('verdana');
  expect(intro()).toHaveValue('courier');
  checkFonts(titleStack, introStack);
  edit('Title font family', '');
  checkFonts('', introStack);
});

test('sets header font weights independently and restores them from a backup', async () => {
  const builder = render(<BlogWidgetPage />, { wrapper: MemoryRouter });
  click('Design');
  const title = () => screen.getByLabelText('Title font weight', { exact: true });
  const intro = () => screen.getByLabelText('Introduction font weight', { exact: true });
  expect(title()).toHaveValue('');
  expect(intro()).toHaveValue('');

  function checkWeights(titleWeight: string, introWeight: string) {
    for (const markup of [code(), screen.getByTitle('Blog live preview').getAttribute('srcdoc')!]) {
      const html = document.createElement('div');
      html.innerHTML = markup;
      const header = html.querySelector<HTMLElement>('.dwh-blog-header')!;
      expect(header.style.getPropertyValue('--dwh-blog-title-weight')).toBe(titleWeight);
      expect(header.style.getPropertyValue('--dwh-blog-introduction-weight')).toBe(introWeight);
    }
  }
  checkWeights('', '');
  edit('Title font weight', '400');
  checkWeights('400', '');
  edit('Introduction font weight', '700');
  checkWeights('400', '700');

  click('Save blog');
  await screen.findByText('Blog saved in this browser.');
  const drafts = parseBlogBackup(createBlogBackup(await readBlogDrafts()));
  expect(drafts[0]).toMatchObject({ titleFontWeight: 400, introductionFontWeight: 700 });
  builder.unmount();
  localStorage.clear();
  await restoreBlogDrafts(drafts);
  render(<BlogWidgetPage />, { wrapper: MemoryRouter });
  click('Design');
  expect(title()).toHaveValue('400');
  expect(intro()).toHaveValue('700');
  checkWeights('400', '700');
  edit('Title font weight', '');
  checkWeights('', '700');
});

test('sets header colors independently and restores them from a backup', async () => {
  const builder = render(<BlogWidgetPage />, { wrapper: MemoryRouter });
  click('Design');
  const title = () => screen.getByLabelText('Title text color', { exact: true });
  const intro = () => screen.getByLabelText('Introduction text color', { exact: true });
  expect(title()).toHaveValue('#14251e');
  expect(intro()).toHaveValue('#465b50');

  function checkColors(titleColor: string, introColor: string) {
    for (const markup of [code(), screen.getByTitle('Blog live preview').getAttribute('srcdoc')!]) {
      const html = document.createElement('div');
      html.innerHTML = markup;
      const header = html.querySelector<HTMLElement>('.dwh-blog-header')!;
      expect(header.style.getPropertyValue('--dwh-blog-title-color')).toBe(titleColor);
      expect(header.style.getPropertyValue('--dwh-blog-introduction-color')).toBe(introColor);
    }
  }
  checkColors('', '');
  edit('Title text color', '#803040');
  checkColors('#803040', '');
  edit('Introduction text color', '#234567');
  checkColors('#803040', '#234567');
  click('Night Edition');
  checkColors('#803040', '#234567');

  click('Save blog');
  await screen.findByText('Blog saved in this browser.');
  const drafts = parseBlogBackup(createBlogBackup(await readBlogDrafts()));
  expect(drafts[0]).toMatchObject({ titleColor: '#803040', introductionColor: '#234567' });
  builder.unmount();
  localStorage.clear();
  await restoreBlogDrafts(drafts);
  render(<BlogWidgetPage />, { wrapper: MemoryRouter });
  click('Design');
  expect(title()).toHaveValue('#803040');
  expect(intro()).toHaveValue('#234567');
  checkColors('#803040', '#234567');
  click('Template default for title text color');
  expect(title()).toHaveValue('#f4f5ff');
  checkColors('', '#234567');
  click('Template default for introduction text color');
  expect(intro()).toHaveValue('#bac5dc');
  checkColors('', '');
});

test('sets header font sizes independently and restores them from a backup', async () => {
  const builder = render(<BlogWidgetPage />, { wrapper: MemoryRouter });
  click('Design');
  const title = () => screen.getByLabelText('Title font size', { exact: true });
  const intro = () => screen.getByLabelText('Introduction font size', { exact: true });
  expect(title()).toHaveValue('');
  expect(intro()).toHaveValue('');

  function checkSizes(titleSize: string, introSize: string) {
    for (const markup of [code(), screen.getByTitle('Blog live preview').getAttribute('srcdoc')!]) {
      const html = document.createElement('div');
      html.innerHTML = markup;
      const header = html.querySelector<HTMLElement>('.dwh-blog-header')!;
      expect(header.style.getPropertyValue('--dwh-blog-title-size')).toBe(titleSize);
      expect(header.style.getPropertyValue('--dwh-blog-introduction-size')).toBe(introSize);
    }
  }
  checkSizes('', '');
  edit('Title font size', '56');
  checkSizes('56px', '');
  edit('Introduction font size', '22');
  checkSizes('56px', '22px');

  click('Save blog');
  await screen.findByText('Blog saved in this browser.');
  const drafts = parseBlogBackup(createBlogBackup(await readBlogDrafts()));
  expect(drafts[0]).toMatchObject({ titleFontSize: 56, introductionFontSize: 22 });
  builder.unmount();
  localStorage.clear();
  await restoreBlogDrafts(drafts);
  render(<BlogWidgetPage />, { wrapper: MemoryRouter });
  click('Design');
  expect(title()).toHaveValue('56');
  expect(intro()).toHaveValue('22');
  checkSizes('56px', '22px');
  edit('Title font size', '');
  checkSizes('', '22px');
});

test('aligns the header in both outputs and restores the alignment from a backup', async () => {
  const builder = render(<BlogWidgetPage />, { wrapper: MemoryRouter });
  click('Design');
  const alignment = () => screen.getByLabelText('Header alignment', { exact: true });
  expect(alignment()).toHaveValue('left');

  function checkAlignment(value: string, showTitle = true) {
    for (const markup of [code(), screen.getByTitle('Blog live preview').getAttribute('srcdoc')!]) {
      const html = document.createElement('div');
      html.innerHTML = markup;
      const header = html.querySelector('.dwh-blog-header');
      expect(header).toHaveAttribute('data-alignment', value);
      expect(Boolean(header?.querySelector('h2'))).toBe(showTitle);
      expect(header?.querySelector('p')).toBeTruthy();
    }
  }
  checkAlignment('left');
  edit('Header alignment', 'center');
  checkAlignment('center');
  edit('Header alignment', 'right');
  checkAlignment('right');
  fireEvent.click(screen.getByRole('checkbox', { name: 'Show blog title' }));
  checkAlignment('right', false);

  click('Save blog');
  await screen.findByText('Blog saved in this browser.');
  const drafts = parseBlogBackup(createBlogBackup(await readBlogDrafts()));
  expect(drafts[0].headerAlignment).toBe('right');
  builder.unmount();
  localStorage.clear();
  await restoreBlogDrafts(drafts);
  render(<BlogWidgetPage />, { wrapper: MemoryRouter });
  click('Design');
  expect(alignment()).toHaveValue('right');
  checkAlignment('right', false);
});

test('controls header text independently and preserves it when restoring a backup with the header hidden', async () => {
  const builder = render(<BlogWidgetPage />, { wrapper: MemoryRouter });
  click('Design');
  const title = () => screen.getByRole('checkbox', { name: 'Show blog title' });
  const intro = () => screen.getByRole('checkbox', { name: 'Show blog introduction' });
  expect(title()).toBeChecked();
  expect(intro()).toBeChecked();

  function checkHeader(showTitle: boolean, showIntro: boolean) {
    for (const markup of [code(), screen.getByTitle('Blog live preview').getAttribute('srcdoc')!]) {
      const html = document.createElement('div');
      html.innerHTML = markup;
      const header = html.querySelector('.dwh-blog-header');
      expect(Boolean(header)).toBe(showTitle || showIntro);
      expect(Boolean(header?.querySelector('h2'))).toBe(showTitle);
      expect(Boolean(header?.querySelector('p'))).toBe(showIntro);
      expect(html.querySelector('.dwh-blog')?.getAttribute('aria-label')).toBe('The Weekend Edit');
    }
  }
  checkHeader(true, true);
  fireEvent.click(title());
  checkHeader(false, true);
  fireEvent.click(title());
  fireEvent.click(intro());
  checkHeader(true, false);
  fireEvent.click(title());
  checkHeader(false, false);

  click('Save blog');
  await screen.findByText('Blog saved in this browser.');
  const drafts = parseBlogBackup(createBlogBackup(await readBlogDrafts()));
  expect(drafts[0]).toMatchObject({ showTitle: false, showIntroduction: false });
  builder.unmount();
  localStorage.clear();
  await restoreBlogDrafts(drafts);
  render(<BlogWidgetPage />, { wrapper: MemoryRouter });
  click('Design');
  expect(title()).not.toBeChecked();
  expect(intro()).not.toBeChecked();
  checkHeader(false, false);
  expect(screen.getByLabelText('Blog title', { exact: true })).toHaveValue('The Weekend Edit');
  expect(screen.getByLabelText('Blog introduction', { exact: true })).toHaveValue(drafts[0].description);
  fireEvent.click(title());
  fireEvent.click(intro());
  checkHeader(true, true);
});

test('hides category filters independently of card labels and restores the setting from a backup', async () => {
  const builder = render(<BlogWidgetPage />, { wrapper: MemoryRouter });
  click('Design');
  const filters = () => screen.getByRole('checkbox', { name: 'Show category filters' });
  expect(filters()).toBeChecked();
  expect(code()).toContain('aria-label="Filter articles"');
  fireEvent.click(filters());
  fireEvent.click(screen.getByRole('checkbox', { name: 'Show search bar' }));

  function checkCategoryFilters() {
    for (const markup of [code(), screen.getByTitle('Blog live preview').getAttribute('srcdoc')!]) {
      const html = document.createElement('div');
      html.innerHTML = markup;
      const root = html.querySelector<HTMLElement>('.dwh-blog')!;
      expect(root.querySelector('[aria-label="Filter articles"]')).toBeNull();
      expect(root.querySelector('.is-featured .dwh-blog-kicker')?.textContent).toBe('Featured · Journal');
      initBlogReader(root, true);
      const visible = () => Array.from(root.querySelectorAll('[data-post]:not([hidden]) h3'), (title) => title.textContent);
      expect(visible()).toHaveLength(3);
      fireEvent.input(root.querySelector('[data-post-search]')!, { target: { value: 'paper map' } });
      expect(visible()).toEqual(['What to pack for a day outside']);
    }
  }
  checkCategoryFilters();

  click('Save blog');
  await screen.findByText('Blog saved in this browser.');
  const drafts = parseBlogBackup(createBlogBackup(await readBlogDrafts()));
  expect(drafts[0].showCategoryFilters).toBe(false);
  builder.unmount();
  localStorage.clear();
  await restoreBlogDrafts(drafts);
  render(<BlogWidgetPage />, { wrapper: MemoryRouter });
  click('Design');
  expect(filters()).not.toBeChecked();
  checkCategoryFilters();
});

test('hides the Featured badge while keeping the featured layout and restores the setting from a backup', async () => {
  const builder = render(<BlogWidgetPage />, { wrapper: MemoryRouter });
  click('Design');
  const badge = () => screen.getByRole('checkbox', { name: 'Show Featured badge on cards' });
  expect(badge()).toBeChecked();
  expect(code()).toMatch(/class="dwh-blog-kicker">Featured/);
  fireEvent.click(badge());

  function checkFeaturedCard(categoryLabel: string | undefined) {
    for (const markup of [code(), screen.getByTitle('Blog live preview').getAttribute('srcdoc')!]) {
      const html = document.createElement('div');
      html.innerHTML = markup;
      const featured = html.querySelector('[data-post].is-featured');
      expect(featured?.querySelector('h3')?.textContent).toBe('A quieter way to spend a weekend');
      expect(featured?.querySelector('.dwh-blog-kicker')?.textContent).toBe(categoryLabel);
    }
  }
  checkFeaturedCard('Journal');
  fireEvent.click(screen.getByRole('checkbox', { name: 'Show category labels on cards' }));
  checkFeaturedCard(undefined);

  click('Save blog');
  await screen.findByText('Blog saved in this browser.');
  const drafts = parseBlogBackup(createBlogBackup(await readBlogDrafts()));
  expect(drafts[0].showFeaturedBadge).toBe(false);
  builder.unmount();
  localStorage.clear();
  await restoreBlogDrafts(drafts);
  render(<BlogWidgetPage />, { wrapper: MemoryRouter });
  click('Design');
  expect(badge()).not.toBeChecked();
  checkFeaturedCard(undefined);
});

test('hides card category labels while keeping filters and restores the setting from a backup', async () => {
  const builder = render(<BlogWidgetPage />, { wrapper: MemoryRouter });
  click('Design');
  const labels = () => screen.getByRole('checkbox', { name: 'Show category labels on cards' });
  expect(labels()).toBeChecked();
  expect(code()).toMatch(/class="dwh-blog-kicker"[^>]*>[^<]*Journal/);
  fireEvent.click(labels());

  for (const markup of [code(), screen.getByTitle('Blog live preview').getAttribute('srcdoc')!]) {
    const html = document.createElement('div');
    html.innerHTML = markup;
    const root = html.querySelector<HTMLElement>('.dwh-blog')!;
    const kickers = Array.from(root.querySelectorAll('.dwh-blog-kicker'), (label) => label.textContent);
    expect(kickers).toEqual(['Featured']);
    const filters = Array.from(root.querySelectorAll('[data-category-filter]'));
    expect(filters.map((filter) => filter.textContent)).toEqual(['All posts', 'Journal', 'Guides']);
    initBlogReader(root, true);
    fireEvent.click(filters[2]);
    const visible = () => Array.from(root.querySelectorAll('[data-post]:not([hidden]) h3'), (title) => title.textContent);
    expect(visible()).toEqual(['What to pack for a day outside']);
    fireEvent.click(filters[0]);
    expect(visible()).toHaveLength(3);
  }

  click('Save blog');
  await screen.findByText('Blog saved in this browser.');
  const drafts = parseBlogBackup(createBlogBackup(await readBlogDrafts()));
  expect(drafts[0].showCardCategoryLabels).toBe(false);
  builder.unmount();
  localStorage.clear();
  await restoreBlogDrafts(drafts);
  render(<BlogWidgetPage />, { wrapper: MemoryRouter });
  click('Design');
  expect(labels()).not.toBeChecked();
  expect(code()).not.toMatch(/class="dwh-blog-kicker"[^>]*>[^<]*Journal/);
});

test('controls card images and excerpts independently and keeps article covers after a backup restore', async () => {
  const builder = render(<BlogWidgetPage />, { wrapper: MemoryRouter });
  click('Design');
  const covers = () => screen.getByRole('checkbox', { name: 'Show cover images on cards' });
  const excerpts = () => screen.getByRole('checkbox', { name: 'Show excerpts on cards' });
  expect(covers()).toBeChecked();
  expect(excerpts()).toBeChecked();

  function checkCards(showCover: boolean, showExcerpt: boolean) {
    for (const markup of [code(), screen.getByTitle('Blog live preview').getAttribute('srcdoc')!]) {
      const html = document.createElement('div');
      html.innerHTML = markup;
      const post = html.querySelector('[data-post]')!;
      const cover = post.querySelector('a img');
      const readerCover = post.querySelector('template')!.content
        .querySelector<HTMLTemplateElement>('[data-article-cover]')!.content.querySelector('img');
      expect(Boolean(cover)).toBe(showCover);
      expect(Boolean(post.querySelector('.has-photo'))).toBe(showCover);
      expect(Boolean(post.querySelector('.dwh-blog-copy > p'))).toBe(showExcerpt);
      expect(Boolean(readerCover)).toBe(!showCover);
      expect((cover ?? readerCover)?.getAttribute('alt')).toBe('Evergreens reflected in a mountain lake');
    }
  }

  checkCards(true, true);
  fireEvent.click(covers());
  checkCards(false, true);
  fireEvent.click(covers());
  fireEvent.click(excerpts());
  checkCards(true, false);
  fireEvent.click(covers());
  checkCards(false, false);

  click('Save blog');
  await screen.findByText('Blog saved in this browser.');
  const drafts = parseBlogBackup(createBlogBackup(await readBlogDrafts()));
  expect(drafts[0]).toMatchObject({ showCardCoverImages: false, showCardExcerpts: false });
  builder.unmount();
  localStorage.clear();
  await restoreBlogDrafts(drafts);
  render(<BlogWidgetPage />, { wrapper: MemoryRouter });
  click('Design');
  expect(covers()).not.toBeChecked();
  expect(excerpts()).not.toBeChecked();
  checkCards(false, false);
});

test('controls author and date independently in both views and restores the toggles from a backup', async () => {
  const builder = render(<BlogWidgetPage />, { wrapper: MemoryRouter });
  click('Design');
  const author = () => screen.getByRole('checkbox', { name: 'Show author' });
  const date = () => screen.getByRole('checkbox', { name: 'Show date' });
  expect(author()).toBeChecked();
  expect(date()).toBeChecked();
  fireEvent.click(screen.getByRole('checkbox', { name: 'Show sort menu' }));
  fireEvent.click(screen.getByRole('checkbox', { name: 'Show reading time' }));

  function checkMetadata(showAuthor: boolean, showDate: boolean) {
    for (const markup of [code(), screen.getByTitle('Blog live preview').getAttribute('srcdoc')!]) {
      const html = document.createElement('div');
      html.innerHTML = markup;
      const root = html.querySelector<HTMLElement>('.dwh-blog')!;
      const post = root.querySelector('[data-post]')!;
      for (const meta of [
        post.querySelector('.dwh-blog-meta')!,
        post.querySelector('template')!.content.querySelector('.dwh-blog-meta')!,
      ]) {
        expect(meta.textContent?.includes('Alex Morgan')).toBe(showAuthor);
        expect(Boolean(meta.querySelector('time'))).toBe(showDate);
        expect(meta.textContent).toContain('1 min read');
      }
      if (!showDate) {
        initBlogReader(root, true);
        fireEvent.change(root.querySelector('[data-post-sort]')!, { target: { value: 'oldest' } });
        expect(root.querySelector('[data-post] h3')?.textContent).toBe('What to pack for a day outside');
      }
    }
  }
  checkMetadata(true, true);
  fireEvent.click(author());
  checkMetadata(false, true);
  fireEvent.click(author());
  fireEvent.click(date());
  checkMetadata(true, false);
  fireEvent.click(author());
  checkMetadata(false, false);

  click('Save blog');
  await screen.findByText('Blog saved in this browser.');
  const drafts = parseBlogBackup(createBlogBackup(await readBlogDrafts()));
  expect(drafts[0]).toMatchObject({ showAuthor: false, showDate: false });
  builder.unmount();
  localStorage.clear();
  await restoreBlogDrafts(drafts);
  render(<BlogWidgetPage />, { wrapper: MemoryRouter });
  click('Design');
  expect(author()).not.toBeChecked();
  expect(date()).not.toBeChecked();
});

test('shows the article reading estimate in cards and articles and restores its setting from a backup', async () => {
  const builder = render(<BlogWidgetPage />, { wrapper: MemoryRouter });
  expect(code()).not.toContain('min read');
  const longText = 'word '.repeat(200).trim();
  edit('Text', longText);
  edit('Excerpt', longText);
  edit('Cover alt text', longText);
  click('Design');
  fireEvent.click(screen.getByRole('checkbox', { name: 'Show reading time' }));
  expect(code().match(/1 min read/g)).toHaveLength(6);

  click('Posts');
  edit('Block type', 'heading');
  click('Add block');
  edit('Heading text', 'Conclusion');
  for (const markup of [code(), screen.getByTitle('Blog live preview').getAttribute('srcdoc')!]) {
    const html = document.createElement('div');
    html.innerHTML = markup;
    const post = html.querySelector('[data-post]')!;
    expect(post.querySelector('.dwh-blog-meta')).toHaveTextContent('2 min read');
    expect(post.querySelector('template')!.content.querySelector('.dwh-blog-meta')?.textContent).toContain('2 min read');
  }

  click('Save blog');
  await screen.findByText('Blog saved in this browser.');
  const drafts = parseBlogBackup(createBlogBackup(await readBlogDrafts()));
  expect(drafts[0].showReadingTime).toBe(true);
  builder.unmount();
  localStorage.clear();
  await restoreBlogDrafts(drafts);
  render(<BlogWidgetPage />, { wrapper: MemoryRouter });
  click('Design');
  const toggle = screen.getByRole('checkbox', { name: 'Show reading time' });
  expect(toggle).toBeChecked();
  fireEvent.click(toggle);
  expect(code()).not.toContain('min read');
});

test('sorts matching posts before pagination and restores the sort menu from a backup', async () => {
  const builder = render(<BlogWidgetPage />, { wrapper: MemoryRouter });
  expect(code()).not.toContain('<select data-post-sort');
  click('Move post 3 up');
  click('Design');
  fireEvent.click(screen.getByRole('checkbox', { name: 'Show sort menu' }));
  fireEvent.click(screen.getByRole('checkbox', { name: 'Show search bar' }));
  fireEvent.click(screen.getByRole('checkbox', { name: 'Show Load more button' }));
  edit('Posts per page', '1');

  const newest = 'A quieter way to spend a weekend';
  const middle = 'The case for an afternoon at the library';
  const oldest = 'What to pack for a day outside';
  for (const markup of [code(), screen.getByTitle('Blog live preview').getAttribute('srcdoc')!]) {
    const html = document.createElement('div');
    html.innerHTML = markup;
    const root = html.querySelector<HTMLElement>('.dwh-blog')!;
    initBlogReader(root, true);
    const sort = root.querySelector<HTMLSelectElement>('[data-post-sort]')!;
    const more = root.querySelector<HTMLButtonElement>('[data-load-more]')!;
    const search = root.querySelector<HTMLInputElement>('[data-post-search]')!;
    const visible = () => Array.from(root.querySelectorAll('[data-post]:not([hidden]) h3'), (title) => title.textContent);
    expect(sort).toHaveValue('default');
    fireEvent.click(more);
    expect(visible()).toEqual([newest, oldest]);
    fireEvent.change(sort, { target: { value: 'newest' } });
    expect(visible()).toEqual([newest]);
    fireEvent.click(more);
    expect(visible()).toEqual([newest, middle]);
    fireEvent.change(sort, { target: { value: 'oldest' } });
    expect(visible()).toEqual([oldest]);
    fireEvent.input(search, { target: { value: 'Alex Morgan' } });
    fireEvent.click(more);
    expect(visible()).toEqual([oldest, middle]);
    fireEvent.click(Array.from(root.querySelectorAll('button')).find((button) => button.textContent === 'Journal')!);
    expect(visible()).toEqual([middle]);
    fireEvent.change(sort, { target: { value: 'default' } });
    expect(visible()).toEqual([newest]);
    expect(root.querySelector('[data-search-status]')).toHaveTextContent('2 matching posts.');
  }

  click('Save blog');
  await screen.findByText('Blog saved in this browser.');
  const drafts = parseBlogBackup(createBlogBackup(await readBlogDrafts()));
  expect(drafts[0].showSort).toBe(true);
  builder.unmount();
  localStorage.clear();
  await restoreBlogDrafts(drafts);
  render(<BlogWidgetPage />, { wrapper: MemoryRouter });
  click('Design');
  expect(screen.getByRole('checkbox', { name: 'Show sort menu' })).toBeChecked();
});

test('paginates matching posts and restores the page size from a backup', async () => {
  const builder = render(<BlogWidgetPage />, { wrapper: MemoryRouter });
  expect(code()).not.toContain('<button type="button" data-load-more=');
  click('Design');
  fireEvent.click(screen.getByRole('checkbox', { name: 'Show search bar' }));
  fireEvent.click(screen.getByRole('checkbox', { name: 'Show Load more button' }));
  expect(screen.getByLabelText('Posts per page')).toHaveValue('6');
  edit('Posts per page', '1');

  for (const markup of [code(), screen.getByTitle('Blog live preview').getAttribute('srcdoc')!]) {
    const html = document.createElement('div');
    html.innerHTML = markup;
    const root = html.querySelector<HTMLElement>('.dwh-blog')!;
    initBlogReader(root, true);
    const more = root.querySelector<HTMLButtonElement>('[data-load-more]')!;
    const search = root.querySelector<HTMLInputElement>('[data-post-search]')!;
    const visible = () => root.querySelectorAll('[data-post]:not([hidden])');
    expect(visible()).toHaveLength(1);
    fireEvent.click(more);
    expect(visible()).toHaveLength(2);
    fireEvent.input(search, { target: { value: 'paper map' } });
    expect(visible()).toHaveLength(1);
    expect(visible()[0]).toHaveTextContent('What to pack for a day outside');
    expect(more).toHaveAttribute('hidden');
    fireEvent.input(search, { target: { value: 'Alex Morgan' } });
    expect(visible()).toHaveLength(1);
    fireEvent.click(more);
    fireEvent.click(Array.from(root.querySelectorAll('button')).find((button) => button.textContent === 'Journal')!);
    expect(visible()).toHaveLength(1);
    expect(root.querySelector('[data-search-status]')).toHaveTextContent('2 matching posts.');
    fireEvent.click(more);
    expect(visible()).toHaveLength(2);
    expect(more).toHaveAttribute('hidden');
  }

  click('Save blog');
  await screen.findByText('Blog saved in this browser.');
  const drafts = parseBlogBackup(createBlogBackup(await readBlogDrafts()));
  expect(drafts[0]).toMatchObject({ showLoadMore: true, postsPerPage: 1 });
  builder.unmount();
  localStorage.clear();
  await restoreBlogDrafts(drafts);
  render(<BlogWidgetPage />, { wrapper: MemoryRouter });
  click('Design');
  expect(screen.getByRole('checkbox', { name: 'Show Load more button' })).toBeChecked();
  expect(screen.getByLabelText('Posts per page')).toHaveValue('1');
});

test('keeps the optional search bar in preview, embed, and restored backups', async () => {
  const builder = render(<BlogWidgetPage />, { wrapper: MemoryRouter });
  expect(code()).not.toContain('<input data-post-search');
  click('Design');
  fireEvent.click(screen.getByRole('checkbox', { name: 'Show search bar' }));
  expect(code()).toContain('<input data-post-search');
  expect(screen.getByTitle('Blog live preview').getAttribute('srcdoc')).toContain('<input data-post-search');
  click('Save blog');
  await screen.findByText('Blog saved in this browser.');
  const backup = parseBlogBackup(createBlogBackup(await readBlogDrafts()));
  expect(backup[0].showSearch).toBe(true);

  builder.unmount();
  localStorage.clear();
  await restoreBlogDrafts(backup);
  render(<BlogWidgetPage />, { wrapper: MemoryRouter });
  click('Design');
  const toggle = screen.getByRole('checkbox', { name: 'Show search bar' });
  expect(toggle).toBeChecked();
  fireEvent.click(toggle);
  expect(code()).not.toContain('<input data-post-search');
});

test('keeps manual post and category order in the preview, embed, and restored draft', async () => {
  const builder = render(<BlogWidgetPage />, { wrapper: MemoryRouter });
  function drag(kind: 'post' | 'category', from: number, to: number) {
    const source = screen.getByTitle(`Drag to reorder ${kind} ${from}`);
    const target = screen.getByTitle(`Drag to reorder ${kind} ${to}`).closest('.blog-reorder-row')!;
    const dataTransfer = { setData: jest.fn() };
    fireEvent.dragStart(source, { dataTransfer });
    fireEvent.dragOver(target, { dataTransfer });
    expect(target).toHaveAttribute('data-drop-edge', 'before');
    fireEvent.drop(target, { dataTransfer });
  }
  const articles = [
    'What to pack for a day outside',
    'A quieter way to spend a weekend',
    'The case for an afternoon at the library',
  ];
  drag('post', 3, 1);
  click('Categories');
  drag('category', 2, 1);
  expect(screen.getByLabelText('Category 1 name')).toHaveValue('Guides');

  for (const markup of [code(), screen.getByTitle('Blog live preview').getAttribute('srcdoc')!]) {
    const html = document.createElement('template');
    html.innerHTML = markup;
    expect(Array.from(html.content.querySelectorAll('[data-post] h3'), (node) => node.textContent)).toEqual(articles);
    expect(Array.from(html.content.querySelectorAll('[data-category-filter]'), (node) => node.textContent))
      .toEqual(['All posts', 'Guides', 'Journal']);
    expect(html.content.querySelector('.is-featured h3')?.textContent).toBe(articles[1]);
  }

  click('Save blog');
  await screen.findByText('Blog saved in this browser.');
  const backup = parseBlogBackup(createBlogBackup(await readBlogDrafts()));
  expect(backup[0].postOrder).toBe('manual');
  expect(backup[0].posts.map(({ title }) => title)).toEqual(articles);
  expect(backup[0].categories.map(({ name }) => name)).toEqual(['Guides', 'Journal']);
  builder.unmount();
  localStorage.clear();
  await restoreBlogDrafts(backup);

  const restored = render(<BlogWidgetPage />, { wrapper: MemoryRouter });
  expect(Array.from(restored.container.querySelectorAll('.blog-post-select span'), (node) => node.textContent)).toEqual(articles);
  click('Categories');
  expect(screen.getByLabelText('Category 1 name')).toHaveValue('Guides');
});

test('drags blocks in either direction and restores the new order from a backup', async () => {
  const builder = render(<BlogWidgetPage />, { wrapper: MemoryRouter });
  edit('Text', 'Opening paragraph');
  edit('Block type', 'heading');
  click('Add block');
  edit('Heading text', 'Section heading');
  edit('Block type', 'quote');
  click('Add block');
  edit('Quote', 'Closing quote');

  function drag(from: number, to: number, edge: string) {
    const source = screen.getByTitle('Drag to reorder block ' + from);
    const target = screen.getByTitle('Drag to reorder block ' + to).closest('.blog-block-row')!;
    const dataTransfer = { setData: jest.fn() };
    fireEvent.dragStart(source, { dataTransfer });
    fireEvent.dragOver(target, { dataTransfer });
    expect(target).toHaveAttribute('data-drop-edge', edge);
    fireEvent.drop(target, { dataTransfer });
    fireEvent.dragEnd(source, { dataTransfer });
    expect(target).not.toHaveAttribute('data-drop-edge');
  }

  drag(3, 1, 'before');
  drag(2, 3, 'after');
  const order = ['Closing quote', 'Section heading', 'Opening paragraph'];
  for (const markup of [code(), screen.getByTitle('Blog live preview').getAttribute('srcdoc')!]) {
    const html = document.createElement('template');
    html.innerHTML = markup;
    const article = html.content.querySelector<HTMLTemplateElement>('[data-post] template')!;
    expect(Array.from(article.content.querySelectorAll('blockquote,h3,p'), (node) => node.textContent)).toEqual(order);
  }

  click('Save blog');
  await screen.findByText('Blog saved in this browser.');
  const backup = parseBlogBackup(createBlogBackup(await readBlogDrafts()));
  expect(backup[0].posts[0].blocks.map(({ text }) => text)).toEqual(order);
  builder.unmount();
  localStorage.clear();
  await restoreBlogDrafts(backup);
  render(<BlogWidgetPage />, { wrapper: MemoryRouter });
  expect(screen.getAllByRole('group').filter((group) => group.classList.contains('blog-block'))
    .map((group) => group.querySelector('legend')?.textContent)).toEqual(['Quote', 'Heading', 'Text']);
});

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
