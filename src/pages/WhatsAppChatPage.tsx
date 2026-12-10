import { useRef, useState } from 'react';
import StandaloneWidgetBuilder, { widgetField } from '../components/StandaloneWidgetBuilder';
import { whatsappChatEmbed, whatsappChatUrl, whatsAppMessageLimit, whatsAppShortcutLabelLimit } from './standaloneWidgetEmbeds';
import type { WhatsAppAppearance, WhatsAppShortcut } from './standaloneWidgetEmbeds';

const defaultShortcuts = [
  { id: 1, label: 'Get a quote', message: "Hi! I'd like to get a quote." },
  { id: 2, label: 'Check my order', message: "Hi! I'd like to check my order. My order number is " },
];

export default function WhatsAppChatPage() {
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('Hi! I have a question.');
  const [shortcuts, setShortcuts] = useState(defaultShortcuts);
  const nextShortcutId = useRef(defaultShortcuts.length + 1);
  const [appearance, setAppearance] = useState<WhatsAppAppearance>({
    label: 'Chat on WhatsApp', welcome: 'Hi! How can we help?', position: 'bottom-right', background: '#166534', foreground: '#ffffff',
  });
  const url = whatsappChatUrl(phone, message);
  const invalidPhone = Boolean(phone.trim()) && !url;
  const panel = whatsappChatEmbed(appearance, phone, message, shortcuts);
  const embed = url ? panel : '';
  const preview = `<main style="padding:24px;color:#0f172a;font:1rem/1.5 system-ui">
    <h1 style="margin:0;font-size:1.25rem">Contact us</h1>
    <p>Have a question? Start a conversation with our team.</p>
    ${panel}
  </main>`;

  function update<Key extends keyof WhatsAppAppearance>(key: Key, value: WhatsAppAppearance[Key]) {
    setAppearance((current) => ({ ...current, [key]: value }));
  }

  function updateShortcut(id: number, key: keyof WhatsAppShortcut, value: string) {
    setShortcuts(current => current.map(shortcut => shortcut.id === id ? { ...shortcut, [key]: value } : shortcut));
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
            <textarea className={widgetField} value={message} rows={3} maxLength={whatsAppMessageLimit}
              onChange={(event) => setMessage(event.target.value)} />
          </label>
          <fieldset className="space-y-2">
            <legend className="font-semibold">Shortcuts</legend>
            <p className="text-slate-600">Add a label and a prefilled message to show a shortcut in the chat panel.</p>
            {shortcuts.map((shortcut, index) => <fieldset key={shortcut.id} className="space-y-2 rounded-lg border border-slate-200 p-3">
              <legend className="px-1 font-medium">Shortcut {index + 1}</legend>
              <label className="grid gap-1 font-medium">Label
                <input className={widgetField} value={shortcut.label} maxLength={whatsAppShortcutLabelLimit}
                  onChange={(event) => updateShortcut(shortcut.id, 'label', event.target.value)} />
              </label>
              <label className="grid gap-1 font-medium">Prefilled message
                <textarea className={widgetField} value={shortcut.message} rows={2} maxLength={whatsAppMessageLimit}
                  onChange={(event) => updateShortcut(shortcut.id, 'message', event.target.value)} />
              </label>
              <button type="button" className="rounded-lg px-2 py-1 font-semibold text-slate-700 hover:bg-slate-100"
                aria-label={`Remove shortcut ${index + 1}`}
                onClick={() => setShortcuts(current => current.filter(entry => entry.id !== shortcut.id))}>Remove</button>
            </fieldset>)}
            <button type="button" className="rounded-lg border border-slate-300 px-3 py-2 font-semibold hover:bg-slate-50"
              onClick={() => {
                const id = nextShortcutId.current++;
                setShortcuts(current => [...current, { id, label: '', message: '' }]);
              }}>Add shortcut</button>
          </fieldset>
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
