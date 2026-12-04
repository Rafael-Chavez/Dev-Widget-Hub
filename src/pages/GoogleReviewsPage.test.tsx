import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import GoogleReviewsPage from './GoogleReviewsPage';
import { leaveReviewLink, mapEmbedLink, readReviewsLink } from './googleReviewsEmbed';

const listing = 'https://maps.app.goo.gl/example';
const review = 'https://g.page/r/example/review';
const map = 'https://www.google.com/maps/embed?pb=example';

test('publishes a card with just a Google Maps listing', () => {
  render(<GoogleReviewsPage />, { wrapper: MemoryRouter });

  expect(screen.queryByRole('button', { name: 'Copy embed code' })).not.toBeInTheDocument();
  fireEvent.change(screen.getByLabelText('Google Maps listing link'), { target: { value: listing } });

  expect(screen.getByRole('link', { name: 'Read reviews' })).toHaveAttribute('href', listing);
  expect(screen.queryByRole('link', { name: 'Leave a review' })).not.toBeInTheDocument();
  expect(screen.queryByTitle('Google Maps location')).not.toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Copy embed code' })).toBeEnabled();
});

test('previews and exports the same card with the optional review link and map', () => {
  render(<GoogleReviewsPage />, { wrapper: MemoryRouter });

  const businessName = 'A & B <Coffee>';
  fireEvent.change(screen.getByLabelText('Business name'), { target: { value: businessName } });
  fireEvent.change(screen.getByLabelText('Google Maps listing link'), { target: { value: listing } });
  fireEvent.change(screen.getByLabelText(/leave a review link/i), { target: { value: review } });
  fireEvent.change(screen.getByLabelText(/map embed/i), {
    target: { value: `<iframe src="${map}&amp;extra=1" width="999" onload="alert(1)"></iframe>` },
  });

  const preview = within(screen.getByRole('region', { name: 'Live preview' }));
  const previewFrame = preview.getByTitle('Google Maps location');
  expect(preview.getByText(businessName)).toBeInTheDocument();
  expect(preview.getByRole('link', { name: 'Leave a review' })).toHaveAttribute('href', review);
  expect(previewFrame).toHaveAttribute('src', map);
  expect(previewFrame).not.toHaveAttribute('onload');

  const exported = screen.getByRole<HTMLTextAreaElement>('textbox', { name: 'Generated embed code' });
  const template = document.createElement('template');
  template.innerHTML = exported.value;
  expect(template.content.firstElementChild).toEqual(previewFrame.parentElement);

  fireEvent.change(screen.getByLabelText(/map embed/i), { target: { value: listing } });
  expect(screen.getByLabelText(/map embed/i)).toHaveAttribute('aria-invalid', 'true');
  expect(screen.queryByRole('button', { name: 'Copy embed code' })).not.toBeInTheDocument();
  fireEvent.change(screen.getByLabelText(/map embed/i), { target: { value: '' } });
  expect(screen.getByRole('button', { name: 'Copy embed code' })).toBeEnabled();
});

test('validates listing, review, and map URLs by their Google host and purpose', () => {
  expect(readReviewsLink('https://www.google.com/maps/place/Example')).toBeTruthy();
  expect(leaveReviewLink('https://search.google.com/local/writereview?placeid=example')).toBeTruthy();
  expect(mapEmbedLink(map)).toBe(map);
  expect(readReviewsLink('https://maps.app.goo.gl.example.org/abc')).toBeNull();
  expect(readReviewsLink('https://maps.app.goo.gl@example.org/abc')).toBeNull();
  expect(leaveReviewLink('javascript:alert(1)')).toBeNull();
  expect(leaveReviewLink(listing)).toBeNull();
  expect(mapEmbedLink('<iframe src="https://example.org/maps/embed?pb=test"></iframe>')).toBeNull();
  expect(mapEmbedLink('https://www.google.com/maps/embed/v1/place?key=example')).toBeNull();
});
