function googleUrl(value: string): URL | null {
  try {
    const url = new URL(value.trim());
    return url.protocol === 'https:' && !url.username && !url.password && !url.port ? url : null;
  } catch {
    return null;
  }
}

export function readReviewsLink(value: string): string | null {
  const url = googleUrl(value);
  if (!url) return null;

  const { hostname, pathname } = url;
  const isMapsLink =
    (hostname === 'maps.app.goo.gl' && /^\/[\w-]+\/?$/.test(pathname)) ||
    (hostname === 'goo.gl' && /^\/maps\/[\w-]+\/?$/.test(pathname)) ||
    ((hostname === 'google.com' || hostname === 'www.google.com' || hostname === 'maps.google.com') &&
      (/^\/maps(?:\/|$)/.test(pathname) || (hostname === 'maps.google.com' && pathname === '/')) &&
      !/^\/maps\/embed(?:\/|$)/.test(pathname));

  // A business can also share a link directly to one of its Google reviews.
  const isSharedReview = hostname === 'g.co' && /^\/kgs\/[\w-]+\/?$/.test(pathname);
  return isMapsLink || isSharedReview ? url.href : null;
}

export function leaveReviewLink(value: string): string | null {
  const url = googleUrl(value);
  if (!url) return null;

  const { hostname, pathname, searchParams } = url;
  const isReviewLink = hostname === 'g.page' && /^\/(?:r\/)?[\w-]+\/review\/?$/.test(pathname);
  const isWriteReview = hostname === 'search.google.com' && pathname === '/local/writereview' &&
    Boolean(searchParams.get('placeid'));

  return isReviewLink || isWriteReview ? url.href : null;
}

export function mapEmbedLink(value: string): string | null {
  let source = value.trim();
  if (source.startsWith('<')) {
    // Template content stays inert. Only the iframe's URL is used.
    const template = document.createElement('template');
    template.innerHTML = source;
    const frame = template.content.firstChild;
    if (!(frame instanceof Element) || frame.localName !== 'iframe' ||
        template.content.childNodes.length !== 1) return null;
    source = frame.getAttribute('src') ?? '';
  }

  const url = googleUrl(source);
  if (!url || !['www.google.com', 'google.com', 'maps.google.com'].includes(url.hostname) ||
      url.pathname !== '/maps/embed') return null;

  const mapData = url.searchParams.get('pb');
  if (!mapData) return null;

  // Rebuild the official share URL without any extra parameters or a key.
  const embedUrl = new URL('https://www.google.com/maps/embed');
  embedUrl.searchParams.set('pb', mapData);
  return embedUrl.href;
}

const htmlEntities: Record<string, string> = {
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
};

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => htmlEntities[character]);
}

interface ReviewsCard {
  businessName: string;
  readUrl: string | null;
  writeUrl: string | null;
  mapUrl: string | null;
}

export function renderReviewsCard({ businessName, readUrl, writeUrl, mapUrl }: ReviewsCard): string {
  const buttonStyle = 'display:inline-block;padding:10px 16px;border-radius:8px;font-weight:700;text-decoration:none';
  const linkAttributes = 'target="_blank" rel="noopener noreferrer"';
  const readButton = readUrl
    ? `<a href="${escapeHtml(readUrl)}" ${linkAttributes} style="${buttonStyle};background:#1e40af;color:#fff">Read reviews</a>`
    : `<span aria-disabled="true" style="${buttonStyle};background:#e2e8f0;color:#475569">Read reviews</span>`;
  const writeButton = writeUrl
    ? `<a href="${escapeHtml(writeUrl)}" ${linkAttributes} style="${buttonStyle};border:1px solid #bfdbfe;color:#1e40af">Leave a review</a>`
    : '';
  const map = mapUrl
    ? `  <iframe title="Google Maps location" src="${escapeHtml(mapUrl)}" width="600" height="240" loading="lazy" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen style="display:block;width:100%;height:240px;border:0;border-radius:10px;margin-top:20px"></iframe>`
    : '';

  return [
    '<div style="box-sizing:border-box;max-width:600px;margin:0 auto;padding:24px;border:1px solid #dbe3ef;border-radius:16px;background:#fff;color:#0f172a;text-align:left;font:16px/1.5 system-ui,sans-serif;overflow-wrap:anywhere">',
    '  <div style="color:#334155;font-size:14px;font-weight:700">Google Reviews</div>',
    `  <div style="margin:4px 0;font-size:24px;font-weight:750;line-height:1.25">${escapeHtml(businessName || 'Your business')}</div>`,
    '  <p style="margin:0;color:#475569">See what customers are saying on Google.</p>',
    `  <div style="display:flex;flex-wrap:wrap;gap:10px;margin-top:16px">${readButton}${writeButton}</div>`,
    map,
    '</div>',
  ].filter(Boolean).join('\n');
}
