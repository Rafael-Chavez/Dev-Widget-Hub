import { useState } from 'react';
import { Link } from 'react-router-dom';
import { leaveReviewLink, mapEmbedLink, readReviewsLink, renderReviewsCard } from './googleReviewsEmbed';

const fieldClass = 'w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-900';

export default function GoogleReviewsPage() {
  const [businessName, setBusinessName] = useState('');
  const [listing, setListing] = useState('');
  const [review, setReview] = useState('');
  const [map, setMap] = useState('');
  const [copyStatus, setCopyStatus] = useState('');

  const readUrl = readReviewsLink(listing);
  const writeUrl = leaveReviewLink(review);
  const mapUrl = mapEmbedLink(map);
  const invalidListing = Boolean(listing.trim() && !readUrl);
  const invalidReview = Boolean(review.trim() && !writeUrl);
  const invalidMap = Boolean(map.trim() && !mapUrl);
  const canEmbed = Boolean(readUrl && !invalidReview && !invalidMap);
  const cardHtml = renderReviewsCard({ businessName: businessName.trim(), readUrl, writeUrl, mapUrl });

  const copyEmbed = async () => {
    try {
      await navigator.clipboard.writeText(cardHtml);
      setCopyStatus('Embed code copied.');
    } catch {
      setCopyStatus('Select and copy the embed code below.');
    }
  };

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-8 sm:py-12">
        <Link to="/" className="text-sm font-semibold text-blue-800 hover:underline">&larr; Widget library</Link>
        <h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">Google Reviews</h1>
        <p className="mt-2 max-w-2xl text-slate-600">
          Send visitors to your reviews on Google with a free card. No API key or trial required.
        </p>

        <div className="mt-8 grid items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
          <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6" aria-labelledby="reviews-settings" onChange={() => setCopyStatus('')}>
            <h2 id="reviews-settings" className="text-lg font-bold">Card settings</h2>
            <div className="mt-5 space-y-5">
              <div>
                <label htmlFor="reviews-business" className="mb-1.5 block text-sm font-semibold">Business name</label>
                <input id="reviews-business" className={fieldClass} value={businessName}
                  onChange={(event) => setBusinessName(event.target.value)} placeholder="Your business" />
              </div>

              <div>
                <label htmlFor="reviews-listing" className="mb-1.5 block text-sm font-semibold">Google Maps listing link</label>
                <input id="reviews-listing" className={fieldClass} type="url" required value={listing}
                  onChange={(event) => setListing(event.target.value)} placeholder="https://maps.app.goo.gl/..."
                  aria-invalid={invalidListing} aria-describedby="reviews-listing-help" />
                <p id="reviews-listing-help" className={`mt-1.5 text-sm ${invalidListing ? 'text-red-700' : 'text-slate-600'}`}>
                  {invalidListing ? 'Enter a valid Google Maps share link.' : 'Open your listing in Google Maps, then choose Share and copy the link.'}
                </p>
              </div>

              <div>
                <label htmlFor="reviews-write" className="mb-1.5 block text-sm font-semibold">
                  Leave a review link <span className="font-normal text-slate-500">(optional)</span>
                </label>
                <input id="reviews-write" className={fieldClass} type="url" value={review}
                  onChange={(event) => setReview(event.target.value)} placeholder="https://g.page/r/.../review"
                  aria-invalid={invalidReview} aria-describedby="reviews-write-help" />
                <p id="reviews-write-help" className={`mt-1.5 text-sm ${invalidReview ? 'text-red-700' : 'text-slate-600'}`}>
                  {invalidReview ? 'Enter the review request link from your Google Business Profile.' :
                    'In your Google Business Profile, choose Read reviews, then Get more reviews to copy the link.'}
                </p>
              </div>

              <div>
                <label htmlFor="reviews-map" className="mb-1.5 block text-sm font-semibold">
                  Map embed <span className="font-normal text-slate-500">(optional)</span>
                </label>
                <textarea id="reviews-map" rows={3} className={fieldClass} value={map}
                  onChange={(event) => setMap(event.target.value)} placeholder="Paste the map embed code"
                  aria-invalid={invalidMap} aria-describedby="reviews-map-help" />
                <p id="reviews-map-help" className={`mt-1.5 text-sm ${invalidMap ? 'text-red-700' : 'text-slate-600'}`}>
                  {invalidMap ? 'Paste the embed code or iframe link from Google Maps.' :
                    'On Google Maps, choose Share, then Embed a map and Copy HTML.'}
                </p>
              </div>
            </div>
          </section>

          <div className="min-w-0 space-y-6">
            <section className="rounded-2xl border border-slate-200 bg-slate-100 p-4 sm:p-6" aria-labelledby="reviews-preview">
              <h2 id="reviews-preview" className="mb-4 text-lg font-bold">Live preview</h2>
              <div dangerouslySetInnerHTML={{ __html: cardHtml }} />
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6" aria-labelledby="reviews-embed">
              <h2 id="reviews-embed" className="text-lg font-bold">Embed code</h2>
              <p className="mt-1 text-sm text-slate-600">
                {canEmbed ? 'Paste this code into an HTML block on your website.' :
                  readUrl ? 'Fix or clear the optional fields marked above to generate your embed code.' :
                    'Add a Google Maps listing link to generate your embed code.'}
              </p>
              {canEmbed && (
                <>
                  <button type="button" onClick={copyEmbed}
                    className="mt-4 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700">
                    Copy embed code
                  </button>
                  <textarea aria-label="Generated embed code" readOnly value={cardHtml} rows={6}
                    className="mt-4 block w-full rounded-lg bg-slate-900 p-3 font-mono text-xs text-slate-100"
                    onFocus={(event) => event.currentTarget.select()} />
                </>
              )}
              <p role="status" className="text-sm text-slate-600 empty:hidden">{copyStatus}</p>
            </section>
          </div>
        </div>
      </div>
    </main>
  );
}
