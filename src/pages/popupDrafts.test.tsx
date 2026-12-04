import React from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { randomUUID } from 'crypto';
import App from '../App';
import { listPopupDrafts, popupDraftUrl, readPopupDraft, writePopupDraft } from './popupDrafts';
import { popupPresets } from './popupEmbed';

Object.defineProperty(window, 'crypto', { configurable: true, value: { randomUUID } });

beforeEach(() => {
  localStorage.clear();
  window.history.replaceState(null, '', '/popup-widget');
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
