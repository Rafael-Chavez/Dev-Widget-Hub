import React from 'react';

const previews = {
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
};

export const widgetCollections = {
  promotion: 'Sales & promotions',
  content: 'Content & layout',
  trust: 'Social proof',
  communication: 'Communication',
} as const;

export const homeWidgets = [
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
    id: 'before-after-slider', route: '/before-after-slider', category: 'website', collection: 'content', available: true,
    title: 'Before & After Slider', description: 'Compare two images with a draggable divider.',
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
