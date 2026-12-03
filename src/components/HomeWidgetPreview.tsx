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
      <span className="deco-mini-stars">★★★★★</span>
      <strong>“Easy from start to finish.”</strong><small>Customer review</small>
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
};

export const homeWidgets = [
  {
    id: 'countdown-timer', route: '/countdown-timer', category: 'website', available: true,
    title: 'Countdown Timer +', description: 'Count down to a launch, event, or limited-time offer.',
  },
  {
    id: 'pricing-table', route: '/pricing-table', category: 'website', available: true,
    title: 'Pricing Table', description: 'Show quantity pricing, discounts, and savings.',
  },
  {
    id: 'email-templates', route: '/email-templates', category: 'email', available: true,
    title: 'Email Templates', description: 'Customize welcome emails, quotes, pickup notices, and more.',
  },
  {
    id: 'logo-ticker', route: '/logo-ticker', category: 'website', available: true,
    title: 'Logo Ticker', description: 'Showcase customers or partners in a scrolling logo carousel.',
  },
  {
    id: 'faq-accordion', route: '/faq-accordion', category: 'website', available: true,
    title: 'FAQ Accordion', description: 'Group common questions into expandable answers.',
  },
  {
    id: 'announcement-bar', route: '/announcement-bar', category: 'website', available: true,
    title: 'Announcement Bar', description: 'Put promotions and updates at the top of your site.',
  },
  {
    id: 'popup-widget', route: '/popup-widget', category: 'website', available: true,
    title: 'Pop-up Widget', description: 'Highlight an offer, share an update, or collect leads.',
  },
  {
    id: 'spinning-wheel', route: '/spinning-wheel', category: 'website', available: true,
    title: 'Spinning Wheel', description: 'Collect email signups with a customizable prize wheel.',
  },
  {
    id: 'column-plus-plus', route: '/column-plus-plus', category: 'website', available: true,
    title: 'Column++', description: 'Arrange text and media in columns with adjustable widths.',
  },
  {
    id: 'image-hotspot', route: '/image-hotspot', category: 'website', available: true,
    title: 'Image Hotspot', description: 'Add clickable details to an image or video.',
  },
  {
    id: 'instagram-feed', route: '/instagram-feed', category: 'website', available: false,
    title: 'Instagram Feed', description: 'Show your Instagram profile and posts on your site.',
  },
  {
    id: 'google-reviews', route: '/google-reviews', category: 'website', available: false,
    title: 'Google Reviews', description: 'Display business reviews, testimonials, and star ratings.',
  },
] as const satisfies readonly {
  id: keyof typeof previews;
  route: string;
  category: 'website' | 'email';
  available: boolean;
  title: string;
  description: string;
}[];

export default function HomeWidgetPreview({ id }: { id: keyof typeof previews }) {
  return <div className="deco-preview" aria-hidden="true">{previews[id]}</div>;
}
