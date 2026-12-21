import React from 'react';

const previews = {
  'sales-notification': (
    <div className="w-4/5 max-w-60 rounded-lg border border-teal-200 bg-teal-50 p-2.5 text-teal-950 shadow-sm">
      <div className="flex items-center gap-2">
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-md bg-teal-100 text-teal-800">✓</span>
        <div>
          <small className="block text-[9px] font-semibold text-teal-800">Example purchase</small>
          <strong className="block text-xs">Canvas Market Tote</strong>
        </div>
      </div>
    </div>
  ),
  'gang-sheet-builder': (
    <div className="grid w-32 rotate-[-4deg] grid-cols-3 gap-1.5 rounded-md border border-blue-200 bg-white p-2 shadow-sm">
      <span className="col-span-2 flex h-10 items-center justify-center rounded bg-indigo-100 text-lg text-indigo-700">✦</span>
      <span className="flex h-10 items-center justify-center rounded bg-amber-100 text-lg text-amber-700">●</span>
      <span className="flex h-8 items-center justify-center rounded bg-teal-100 text-lg text-teal-700">◆</span>
      <span className="col-span-2 flex h-8 items-center justify-center rounded bg-blue-100 text-lg text-blue-700">✷</span>
    </div>
  ),
  'blog-widget': (
    <div className="grid w-4/5 max-w-60 grid-cols-3 gap-1.5 rounded-lg bg-blue-50 p-2">
      <strong className="col-span-3 rounded bg-blue-900 px-2 py-2 text-xs text-white">The Weekend Edit</strong>
      {['Journal', 'Guides', 'Stories'].map((label) => <span key={label} className="rounded bg-white px-1 py-1.5 text-center text-[9px] font-semibold text-blue-950">{label}</span>)}
    </div>
  ),
  'logo-showcase': (
    <div className="grid w-4/5 max-w-60 grid-cols-3 gap-1.5 text-center">
      <strong className="col-span-3 py-1 text-xs text-blue-950">Our partners</strong>
      {['Fieldwork', 'June & Pine', 'Harbor West', 'Common Ground', 'Formline', 'Alto Supply'].map((name) =>
        <span key={name} className="grid min-h-6 place-items-center rounded bg-blue-50 px-1 text-[8px] font-bold leading-tight text-blue-900">{name}</span>)}
    </div>
  ),
  'logo-ticker': (
    <div className="deco-mini-logos">
      <b>Northstar</b><b>Layers</b><b>Orbit.</b>
    </div>
  ),
  'pricing-table': (
    <div className="deco-mini-prices">
      <div><small>Starter</small><strong>$19</strong></div>
      <div><small>Studio</small><strong>$39</strong></div>
      <div><small>Team</small><strong>$79</strong></div>
    </div>
  ),
  'faq-accordion': (
    <div className="deco-mini-faq">
      <span>Shipping <b>+</b></span><span>Returns <b>+</b></span>
    </div>
  ),
  'announcement-bar': (
    <div className="deco-mini-window">
      <div className="deco-mini-bar">Free shipping this weekend <span>→</span></div>
      <div className="deco-mini-lines"><i /><i /></div>
    </div>
  ),
  'instagram-feed': (
    <div className="deco-mini-social">
      <small>@studio</small><div><i /><i /><i /></div>
    </div>
  ),
  'email-templates': (
    <div className="deco-mini-note">
      <small>Welcome email</small><strong>Welcome aboard!</strong>
      <span>We’re glad you’re here.</span>
    </div>
  ),
  'countdown-timer': (
    <div className="deco-mini-timer">
      <div><strong>02</strong><small>Days</small></div>
      <div><strong>14</strong><small>Hours</small></div>
      <div><strong>38</strong><small>Minutes</small></div>
    </div>
  ),
  'google-reviews': (
    <div className="deco-mini-note">
      <strong>Google Reviews</strong><span className="deco-mini-button">Read reviews</span>
    </div>
  ),
  'popup-widget': (
    <div className="deco-mini-note">
      <strong>10% off your first order</strong><span className="deco-mini-button">Get my code</span>
    </div>
  ),
  'spinning-wheel': (
    <div className="deco-mini-wheel">
      <i /><div><strong>Spin to win</strong><span className="deco-mini-button">Try your luck</span></div>
    </div>
  ),
  'column-plus-plus': (
    <div className="deco-mini-columns">
      <div><i /><span>About</span></div><div><i /><span>Work</span></div><div><i /><span>Contact</span></div>
    </div>
  ),
  'image-hotspot': (
    <div className="deco-mini-hotspot"><i /><span>+</span><span>+</span></div>
  ),
  'before-after-slider': (
    <div className="relative grid h-20 w-4/5 max-w-60 grid-cols-2 overflow-hidden rounded-lg text-center text-xs font-semibold">
      <div className="grid place-items-end justify-items-center bg-slate-200 pb-2 text-slate-800">Before</div>
      <div className="grid place-items-end justify-items-center bg-blue-800 pb-2 text-white">After</div>
      <span className="absolute inset-y-0 left-1/2 w-px bg-white" />
      <span className="absolute left-1/2 top-1/2 grid h-6 w-6 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white text-slate-900 shadow">&harr;</span>
    </div>
  ),
  'number-counter': (
    <div className="grid w-11/12 max-w-64 grid-cols-3 gap-1.5 text-center">
      {[['1,250+', 'Projects'], ['98.5%', 'Satisfaction'], ['12', 'Years']].map(([value, label]) => (
        <div key={label} className="rounded-md bg-indigo-50 px-1 py-2 text-indigo-950">
          <strong className="block text-xs tabular-nums">{value}</strong>
          <small className="block text-[9px]">{label}</small>
        </div>
      ))}
    </div>
  ),
  'back-to-top': (
    <div className="relative h-20 w-4/5 max-w-60 rounded-lg bg-slate-100 p-3">
      <div className="space-y-1.5">
        <i className="block h-1 w-3/5 rounded-full bg-slate-400" />
        <i className="block h-1 w-4/5 rounded-full bg-slate-300" />
        <i className="block h-1 w-2/3 rounded-full bg-slate-300" />
      </div>
      <span className="absolute bottom-2 right-2 rounded-full bg-indigo-900 px-2 py-1 text-[9px] font-semibold text-white">↑ Back to top</span>
    </div>
  ),
  'whatsapp-chat': (
    <div className="relative h-20 w-4/5 max-w-60 rounded-lg bg-emerald-50 p-3">
      <div className="w-fit rounded-md bg-white px-2 py-1 text-xs font-semibold text-emerald-950">Have a question?</div>
      <span className="absolute bottom-2 right-2 rounded-full bg-green-800 px-2.5 py-1 text-[9px] font-semibold text-white">Chat on WhatsApp</span>
    </div>
  ),
};

export const widgetCollections = {
  promotion: 'Sales & promotions',
  content: 'Content & layout',
  trust: 'Social proof',
  communication: 'Communication',
} as const;

export const homeWidgets = [
  {
    id: 'sales-notification', route: '/sales-notification', category: 'website', collection: 'trust', available: true,
    title: 'Sales Notification', description: 'Show recent purchases in compact, timed storefront alerts.',
  },
  {
    id: 'blog-widget', route: '/blog-widget', category: 'website', collection: 'content', available: true,
    title: 'Blog', description: 'Write articles, organize them by category, and embed a responsive blog on your site.',
  },
  {
    id: 'countdown-timer', route: '/countdown-timer', category: 'website', collection: 'promotion', available: true,
    title: 'Countdown Timer +', description: 'Count down to a launch, event, or limited-time offer.',
  },
  {
    id: 'pricing-table', route: '/pricing-table', category: 'website', collection: 'promotion', available: true,
    title: 'Pricing Table', description: 'Show quantity pricing, discounts, and savings.',
  },
  {
    id: 'email-templates', route: '/email-templates', category: 'email', collection: 'communication', available: true,
    title: 'Email Templates', description: 'Customize welcome emails, quotes, pickup notices, and more.',
  },
  {
    id: 'logo-ticker', route: '/logo-ticker', category: 'website', collection: 'trust', available: true,
    title: 'Logo Ticker', description: 'Showcase partners in a scrolling ticker or a responsive logo grid.',
  },
  {
    id: 'logo-showcase', route: '/logo-showcase', category: 'website', collection: 'trust', available: true,
    title: 'Logo Showcase', description: 'Present clickable logos in a grid, paged carousel, or continuous ticker.',
  },
  {
    id: 'faq-accordion', route: '/faq-accordion', category: 'website', collection: 'communication', available: true,
    title: 'FAQ Accordion', description: 'Group common questions into expandable answers.',
  },
  {
    id: 'announcement-bar', route: '/announcement-bar', category: 'website', collection: 'promotion', available: true,
    title: 'Announcement Bar', description: 'Put promotions and updates at the top of your site.',
  },
  {
    id: 'popup-widget', route: '/popup-widget', category: 'website', collection: 'promotion', available: true,
    title: 'Pop-up Widget', description: 'Highlight an offer, share an update, or collect leads.',
  },
  {
    id: 'spinning-wheel', route: '/spinning-wheel', category: 'website', collection: 'promotion', available: true,
    title: 'Spinning Wheel', description: 'Collect email signups with a customizable prize wheel.',
  },
  {
    id: 'column-plus-plus', route: '/column-plus-plus', category: 'website', collection: 'content', available: true,
    title: 'Column++', description: 'Arrange text and media in columns with adjustable widths.',
  },
  {
    id: 'image-hotspot', route: '/image-hotspot', category: 'website', collection: 'content', available: true,
    title: 'Image Hotspot', description: 'Add clickable details to an image or video.',
  },
  {
    id: 'gang-sheet-builder', route: '/gang-sheet-builder', category: 'website', collection: 'content', available: true,
    title: 'Gang Sheet Builder', description: 'Arrange artwork for print and send shoppers to your DecoNetwork product.',
  },
  {
    id: 'before-after-slider', route: '/before-after-slider', category: 'website', collection: 'content', available: true,
    title: 'Before & After Slider', description: 'Compare two images with a draggable divider.',
  },
  {
    id: 'number-counter', route: '/number-counter', category: 'website', collection: 'trust', available: true,
    title: 'Number Counter', description: 'Highlight milestones and other stats with an animated counter.',
  },
  {
    id: 'back-to-top', route: '/back-to-top', category: 'website', collection: 'content', available: true,
    title: 'Back to Top', description: 'Add a floating button that takes visitors back to the top of a long page.',
  },
  {
    id: 'whatsapp-chat', route: '/whatsapp-chat', category: 'website', collection: 'communication', available: true,
    title: 'WhatsApp Chat', description: 'Start a WhatsApp conversation with a floating or inline chat button.',
  },
  {
    id: 'instagram-feed', route: '/instagram-feed', category: 'website', collection: 'trust', available: false,
    title: 'Instagram Feed', description: 'Show your Instagram profile and posts on your site.',
  },
  {
    id: 'google-reviews', route: '/google-reviews', category: 'website', collection: 'trust', available: true,
    title: 'Google Reviews', description: 'Send visitors to your reviews on Google with a free card and optional map.',
  },
] as const satisfies readonly {
  id: keyof typeof previews;
  route: string;
  category: 'website' | 'email';
  collection: keyof typeof widgetCollections;
  available: boolean;
  title: string;
  description: string;
}[];

export default function HomeWidgetPreview({ id }: { id: keyof typeof previews }) {
  return (
    <div className="deco-preview" data-widget={id} aria-hidden="true">
      <div className="deco-preview-frame">
        <div className="deco-preview-chrome"><i /><i /><i /></div>
        <div className="deco-preview-content">{previews[id]}</div>
      </div>
    </div>
  );
}
