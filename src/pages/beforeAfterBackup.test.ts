import { createBeforeAfterBackup, parseBeforeAfterBackup } from './beforeAfterBackup';
import type { BeforeAfterDraft } from './beforeAfterDrafts';
import { comparisonImageSizeLimit } from './beforeAfterDrafts';

const project: BeforeAfterDraft = {
  info: { id: 'project', name: 'Original and edited', updatedAt: 1733000000000 },
  content: {
    before: { name: 'original.png', src: 'data:image/png;base64,aW1hZ2U=', width: 600, height: 400 },
    after: { name: 'edited.webp', src: 'data:image/webp;base64,ZWRpdA==', width: 800, height: 600 },
    labels: { before: 'Original & unedited', after: '' },
    startPosition: 72,
    orientation: 'vertical',
    aspectRatio: '4:5',
    imageFit: 'contain',
  },
};

test('round-trips complete and partial drafts with their original image data and settings', () => {
  const partial: BeforeAfterDraft = {
    info: { id: 'partial', name: 'In progress', updatedAt: 0 },
    content: {
      before: project.content.before, labels: { before: '', after: 'After' }, startPosition: 0,
      orientation: 'horizontal', aspectRatio: 'auto', imageFit: 'cover',
    },
  };
  expect(parseBeforeAfterBackup('\uFEFF' + createBeforeAfterBackup([project, partial]))).toEqual([project, partial]);
});

test('restores a backup created before slider directions were added as horizontal', () => {
  const backup = JSON.parse(createBeforeAfterBackup([project]));
  delete backup.drafts[0].content.orientation;
  expect(parseBeforeAfterBackup(JSON.stringify(backup))).toEqual([
    { ...project, content: { ...project.content, orientation: 'horizontal' } },
  ]);
  backup.drafts[0].content.orientation = 'diagonal';
  expect(() => parseBeforeAfterBackup(JSON.stringify(backup))).toThrow('No drafts were imported');
});

test('defaults missing framing settings and rejects unsupported options', () => {
  const backup = JSON.parse(createBeforeAfterBackup([project]));
  const content = backup.drafts[0].content;
  delete content.aspectRatio;
  delete content.imageFit;
  expect(parseBeforeAfterBackup(JSON.stringify(backup))).toEqual([
    { ...project, content: { ...project.content, aspectRatio: 'auto', imageFit: 'cover' } },
  ]);
  content.aspectRatio = '3:2';
  expect(() => parseBeforeAfterBackup(JSON.stringify(backup))).toThrow('No drafts were imported');
  content.aspectRatio = 'auto';
  content.imageFit = 'fill';
  expect(() => parseBeforeAfterBackup(JSON.stringify(backup))).toThrow('No drafts were imported');
});

test('rejects invalid JSON, another widget type, an unsupported version, or repeated draft IDs', () => {
  const backup = createBeforeAfterBackup([project]);
  expect(() => parseBeforeAfterBackup('{')).toThrow('not valid JSON');
  expect(() => parseBeforeAfterBackup(backup.replace('decostudio.before-after-slider-drafts', 'decostudio.logo-ticker-drafts')))
    .toThrow('Choose a Dev Widget Hub Before & After Slider backup');
  expect(() => parseBeforeAfterBackup(backup.replace('"version": 1', '"version": 2'))).toThrow('version is not supported');
  expect(() => parseBeforeAfterBackup(createBeforeAfterBackup([project, project]))).toThrow('duplicate draft');
});

test.each([
  'https://example.com/photo.png',
  'data:image/svg+xml;base64,PHN2Zy8+',
  'data:image/png;base64,invalid!',
  'data:image/png;base64,A',
  'data:image/png;base64,' + 'A'.repeat(Math.ceil((comparisonImageSizeLimit + 1) / 3) * 4),
])('rejects the entire backup when it includes an invalid image (%#)', (src) => {
  const backup = JSON.parse(createBeforeAfterBackup([project, { ...project, info: { ...project.info, id: 'second' } }]));
  backup.drafts[1].content.after.src = src;
  expect(() => parseBeforeAfterBackup(JSON.stringify(backup))).toThrow('No drafts were imported');
});

test('rejects invalid labels, dimensions, and divider positions', () => {
  const backup = JSON.parse(createBeforeAfterBackup([project]));
  backup.drafts[0].content.labels.after = null;
  expect(() => parseBeforeAfterBackup(JSON.stringify(backup))).toThrow('No drafts were imported');
  backup.drafts[0].content.labels.after = '';
  backup.drafts[0].content.before.width = 0;
  expect(() => parseBeforeAfterBackup(JSON.stringify(backup))).toThrow('No drafts were imported');
  backup.drafts[0].content.before.width = 600;
  backup.drafts[0].content.startPosition = 101;
  expect(() => parseBeforeAfterBackup(JSON.stringify(backup))).toThrow('No drafts were imported');
});
