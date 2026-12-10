import { useState } from 'react';
import StandaloneWidgetBuilder, { widgetField } from '../components/StandaloneWidgetBuilder';
import { whatsappChatEmbed, whatsappChatUrl } from './standaloneWidgetEmbeds';
import type { WhatsAppAppearance } from './standaloneWidgetEmbeds';

export default function WhatsAppChatPage() {
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('Hi! I have a question.');
  const [appearance, setAppearance] = useState<WhatsAppAppearance>({
    label: 'Chat on WhatsApp', welcome: 'Hi! How can we help?', position: 'bottom-right', background: '#166534', foreground: '#ffffff',
  });
  const url = whatsappChatUrl(phone, message);
  const invalidPhone = Boolean(phone.trim()) && !url;
  const panel = whatsappChatEmbed(appearance, phone, message);
  const embed = url ? panel : '';
  const preview = `<main style="padding:24px;color:#0f172a;font:1rem/1.5 system-ui">
    <h1 style="margin:0;font-size:1.25rem">Contact us</h1>
    <p>Have a question? Start a conversation with our team.</p>
    ${panel}
  </main>`;

  function update<Key extends keyof WhatsAppAppearance>(key: Key, value: WhatsAppAppearance[Key]) {
    setAppearance((current) => ({ ...current, [key]: value }));
  }

  return (
    <StandaloneWidgetBuilder title="WhatsApp Chat" description="Let visitors start a WhatsApp conversation with your team."
      embed={embed} previewPage={preview} previewHeight={420} previewAllowsPopups
      previewHint="Open the panel to try the shortcuts and message field. Continue in WhatsApp opens a new tab."
      settings={
        <div className="space-y-4 text-sm">
          <label className="grid gap-1 font-medium">WhatsApp phone number
            <input type="tel" className={widgetField} value={phone} onChange={(event) => setPhone(event.target.value)}
              placeholder="+1 202 555 0100" maxLength={32} aria-invalid={invalidPhone} aria-describedby="whatsapp-phone-hint" />
          </label>
          <p id="whatsapp-phone-hint" className={invalidPhone ? 'text-red-700' : 'text-slate-600'}>
            {invalidPhone ? 'Enter a phone number in international format without a leading zero or extension.' :
              'Enter the number registered with WhatsApp, including the country code.'}
          </p>
          <label className="grid gap-1 font-medium">Welcome message
            <textarea className={widgetField} value={appearance.welcome} rows={2} maxLength={240}
              onChange={(event) => update('welcome', event.target.value)} />
          </label>
          <label className="grid gap-1 font-medium">Prefilled message (optional)
            <textarea className={widgetField} value={message} rows={3} maxLength={500}
              onChange={(event) => setMessage(event.target.value)} />
          </label>
          <label className="grid gap-1 font-medium">Button label
            <input className={widgetField} value={appearance.label} maxLength={48} onChange={(event) => update('label', event.target.value)} />
          </label>
          <label className="grid gap-1 font-medium">Placement
            <select className={widgetField} value={appearance.position}
              onChange={(event) => update('position', event.target.value as WhatsAppAppearance['position'])}>
              <option value="bottom-right">Bottom right</option>
              <option value="bottom-left">Bottom left</option>
              <option value="inline">Inline with your content</option>
            </select>
          </label>
          <div className="flex flex-wrap gap-5">
            <label className="grid gap-1">Button background
              <input type="color" value={appearance.background} onChange={(event) => update('background', event.target.value)} />
            </label>
            <label className="grid gap-1">Text and icon color
              <input type="color" value={appearance.foreground} onChange={(event) => update('foreground', event.target.value)} />
            </label>
          </div>
          {url && <a href={url} target="_blank" rel="noopener noreferrer"
            className="inline-block font-semibold text-indigo-700 hover:underline">Test WhatsApp link</a>}
        </div>
      } />
  );
}
