import React from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { randomUUID } from 'crypto';
import App from '../App';
import { createPopupDraftBackup, importPopupDraftBackup, listPopupDrafts, popupDraftUrl, readPopupDraft, writePopupDraft } from './popupDrafts';
import { popupPresets } from './popupEmbed';

Object.defineProperty(window, 'crypto', { configurable: true, value: { randomUUID } });

beforeEach(() => {
  localStorage.clear();
  window.history.replaceState(null, '', '/popup-widget');
});

test('restores a backup with campaign IDs, timestamps, and unfinished settings intact', () => {
  const draft = writePopupDraft({
    name: 'Newsletter launch', preset: 'newsletter', settings: {
      ...popupPresets,
      newsletter: { ...popupPresets.newsletter, newsletterDestination: 'https://example.com/signup', dismissalCooldownDays: NaN },
    },
  }, 'newsletter-campaign');
  const backup = createPopupDraftBackup(listPopupDrafts());
  localStorage.clear();

  expect(importPopupDraftBackup('\uFEFF' + backup)).toEqual({ imported: 1, skipped: 0, failed: 0 });
  expect(readPopupDraft(draft.id)).toEqual(draft);
  writePopupDraft({ ...draft, name: 'Updated on this browser' }, draft.id);
  expect(importPopupDraftBackup(backup)).toEqual({ imported: 0, skipped: 1, failed: 0 });
  expect(readPopupDraft(draft.id)?.name).toBe('Updated on this browser');
});

test('validates every record before storing any drafts', () => {
  const draft = { id: 'ready-to-import', name: 'Coupon', updatedAt: 1, preset: 'coupon' as const, settings: popupPresets };
  expect(() => importPopupDraftBackup('bad JSON')).toThrow(/valid JSON/);
  expect(() => importPopupDraftBackup(createPopupDraftBackup([draft]).replace('"version": 1', '"version": 2'))).toThrow(/version/);
  expect(() => importPopupDraftBackup(createPopupDraftBackup([draft, draft]))).toThrow(/duplicate draft/);
  const broken = { ...draft, id: 'bad', settings: { ...popupPresets, coupon: { ...popupPresets.coupon, trigger: 'typo' } } };
  expect(() => importPopupDraftBackup(JSON.stringify({ ...JSON.parse(createPopupDraftBackup([draft])), drafts: [draft, broken] }))).toThrow(/invalid/);
  expect(listPopupDrafts()).toEqual([]);
});

test('reports unwritable drafts and allows a retry without overwriting earlier imports', () => {
  const base = { name: 'Coupon', updatedAt: 1, preset: 'coupon' as const, settings: popupPresets };
  const backup = createPopupDraftBackup([{ ...base, id: 'one' }, { ...base, id: 'two' }]);
  const store = Storage.prototype.setItem;
  const failing = jest.spyOn(Storage.prototype, 'setItem').mockImplementation(function (this: Storage, key, value) {
    if (key.endsWith(':two')) throw new Error('Storage full');
    store.call(this, key, value);
  });
  try {
    expect(importPopupDraftBackup(backup)).toEqual({ imported: 1, skipped: 0, failed: 1 });
  } finally {
    failing.mockRestore();
  }
  expect(importPopupDraftBackup(backup)).toEqual({ imported: 1, skipped: 1, failed: 0 });
});

test('loads the defaults for countdown in older drafts and saves countdown settings', () => {
  localStorage.setItem('decostudio:popup-draft:v1:old', JSON.stringify({
    id: 'old', name: 'Older draft', preset: 'coupon', updatedAt: 1,
    settings: { coupon: { title: 'My coupon' }, announcement: {} },
  }));
  expect(readPopupDraft('old')?.settings.coupon.title).toBe('My coupon');
  expect(readPopupDraft('old')?.settings.countdown.countdownEnd).toBe('');
  expect(readPopupDraft('old')?.settings.newsletter.newsletterDestination).toBe('');

  const settings = { ...popupPresets, countdown: { ...popupPresets.countdown, countdownEnd: '2026-12-12T09:00' } };
  writePopupDraft({ name: 'Countdown sale', preset: 'countdown', settings }, 'new');
  expect(readPopupDraft('new')).toMatchObject({ preset: 'countdown', settings: { countdown: { countdownEnd: '2026-12-12T09:00' } } });
});

test('reopens the newsletter preset with its submission destination', () => {
  const destination = 'https://example.com/subscriptions';
  const settings = { ...popupPresets, newsletter: { ...popupPresets.newsletter, newsletterDestination: destination } };
  const draft = writePopupDraft({ name: 'Newsletter', preset: 'newsletter', settings }, 'signup');
  window.history.replaceState(null, '', popupDraftUrl(draft.id));
  render(<App />);
  expect(screen.getByLabelText('Submission destination')).toHaveValue(destination);
});

test('saves, renames, duplicates, and reopens independent popup drafts', () => {
  render(<App />);

  fireEvent.change(screen.getByLabelText('Draft name'), { target: { value: 'Weekend sale' } });
  fireEvent.change(screen.getByLabelText('Headline', { exact: true }), { target: { value: 'Weekend special' } });
  fireEvent.click(screen.getByRole('button', { name: 'Behavior' }));
  fireEvent.change(screen.getByLabelText('Include pages'), { target: { value: '/products/*' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save draft' }));

  const [original] = listPopupDrafts();
  expect(original.name).toBe('Weekend sale');
  expect(original.settings.coupon.includePages).toBe('/products/*');
  expect(window.location.search).toBe('?draft=' + original.id);
  expect(screen.getByLabelText('Headline', { exact: true })).toHaveValue('Weekend special');

  fireEvent.change(screen.getByLabelText('Draft name'), { target: { value: 'Winter sale' } });
  fireEvent.change(screen.getByLabelText('Headline', { exact: true }), { target: { value: 'Copy headline' } });
  fireEvent.click(screen.getByRole('button', { name: 'Rename' }));
  expect(readPopupDraft(original.id)?.name).toBe('Winter sale');
  expect(readPopupDraft(original.id)?.settings.coupon.title).toBe('Weekend special');
  fireEvent.click(screen.getByRole('button', { name: 'Duplicate' }));
  expect(screen.getByLabelText('Draft name')).toHaveValue('Winter sale (copy)');
  expect(listPopupDrafts()).toHaveLength(2);
  expect(screen.getByLabelText('Headline', { exact: true })).toHaveValue('Copy headline');

  fireEvent.change(screen.getByLabelText('Choose a saved draft'), { target: { value: original.id } });
  fireEvent.click(screen.getByRole('button', { name: 'Open' }));
  expect(screen.getByLabelText('Draft name')).toHaveValue('Winter sale');
  expect(screen.getByLabelText('Headline', { exact: true })).toHaveValue('Weekend special');
});

test('continues the most recently updated draft from the widget library', () => {
  const now = jest.spyOn(Date, 'now').mockReturnValueOnce(1000).mockReturnValueOnce(2000);
  writePopupDraft({ name: 'Earlier promotion', preset: 'coupon', settings: popupPresets }, 'earlier');
  const recent = writePopupDraft({
    name: 'Collection launch',
    preset: 'announcement',
    settings: { ...popupPresets, announcement: { ...popupPresets.announcement, title: 'Launch day' } },
  }, 'recent');
  now.mockRestore();
  window.history.replaceState(null, '', '/');
  render(<App />);

  const section = within(screen.getByRole('region', { name: 'Continue editing' }));
  const link = section.getByRole('link', { name: 'Open popup draft: Collection launch' });
  expect(link).toHaveAttribute('href', popupDraftUrl(recent.id));
  fireEvent.click(link);
  expect(screen.getByLabelText('Headline', { exact: true })).toHaveValue('Launch day');
});

test('handles missing drafts and keeps an unfinished number field empty after saving', () => {
  window.history.replaceState(null, '', '/popup-widget?draft=missing');
  render(<App />);
  expect(screen.getByRole('alert')).toHaveTextContent('This draft isn’t available in this browser.');

  const draft = writePopupDraft({
    name: 'In progress',
    preset: 'coupon',
    settings: { ...popupPresets, coupon: { ...popupPresets.coupon, dismissalCooldownDays: NaN } },
  }, 'in-progress');
  expect(readPopupDraft(draft.id)?.settings.coupon.dismissalCooldownDays).toBeNaN();
});
