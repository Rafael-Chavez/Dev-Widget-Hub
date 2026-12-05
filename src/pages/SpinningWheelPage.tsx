import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { newsletterEndpoint } from './popupNewsletter';
import { renderSpinningWheel, wheelWeight } from './spinningWheelEmbed';
import type { WheelPrize, WheelSettings } from './spinningWheelEmbed';

const initialSettings: WheelSettings = {
  prizes: [
    { id: '1', name: '10% OFF', heading: '10% Off Your Next Purchase', description: 'Enjoy a 10% discount on your next order.', promoCode: 'SAVE10', probability: 40, color: '#6366f1' },
    { id: '2', name: 'FREE SHIPPING', heading: 'Free Shipping', description: 'Enjoy free shipping on your next order.', promoCode: 'SHIP0', probability: 30, color: '#4338ca' },
    { id: '3', name: '$50 GIFT CARD', heading: '$50 Gift Card', description: 'Get a $50 gift card for your next purchase.', promoCode: 'GIFT50', probability: 5, color: '#6366f1' },
    { id: '4', name: '15% OFF', heading: '15% Off Your Purchase', description: 'Save 15% on your next order.', promoCode: 'SAVE15', probability: 15, color: '#4338ca' },
    { id: '5', name: '20% OFF', heading: '20% Off Your Order', description: 'Get 20% off your next purchase.', promoCode: 'SAVE20', probability: 5, color: '#6366f1' },
    { id: '6', name: 'TRY AGAIN', heading: 'Better Luck Next Time!', description: 'Thanks for playing!', promoCode: '', probability: 5, color: '#4338ca' },
  ],
  bgColor: '#1e1b4b',
  textColor: '#e0e7ff',
  accentColor: '#6366f1',
  wheelTitle: 'SPIN & WIN!',
  wheelSubtitle: 'Spin to discover your offer.',
  buttonText: 'SPIN NOW',
  submissionUrl: '',
};

const tabs = [
  { id: 'prizes', label: 'Prizes & odds' },
  { id: 'style', label: 'Appearance' },
  { id: 'email', label: 'Email signup' },
] as const;

const wheelTextFields = [
  { key: 'wheelTitle', label: 'Main title', limit: 80 },
  { key: 'wheelSubtitle', label: 'Subtitle', limit: 160 },
  { key: 'buttonText', label: 'Spin button text', limit: 32 },
] as const;

const wheelColorFields = [
  { key: 'bgColor', label: 'Background' },
  { key: 'textColor', label: 'Text' },
  { key: 'accentColor', label: 'Button' },
] as const;

const field = 'block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-normal text-slate-900';
const panel = 'min-w-0 rounded-2xl border border-slate-200 bg-white p-4 sm:p-6';
const secondary = 'rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold hover:bg-slate-50';

export default function SpinningWheelPage() {
  const [settings, setSettings] = useState(initialSettings);
  const [tab, setTab] = useState<(typeof tabs)[number]['id']>('prizes');
  const [previewVersion, setPreviewVersion] = useState(0);
  const [animatePreview, setAnimatePreview] = useState(false);
  const [copyStatus, setCopyStatus] = useState('');
  const totalWeight = settings.prizes.reduce((sum, prize) => sum + prize.probability, 0);
  const invalidUrl = Boolean(settings.submissionUrl.trim() && !newsletterEndpoint(settings.submissionUrl));
  const canEmbed = totalWeight > 0 && !invalidUrl;
  const embed = useMemo(() => canEmbed ? renderSpinningWheel(settings) : '', [canEmbed, settings]);
  const preview = useMemo(() => '<!doctype html><html lang="en"><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width, initial-scale=1"><body style="margin:0">' +
    renderSpinningWheel(settings, animatePreview ? 'animated-preview' : 'preview') + '</body></html>', [settings, animatePreview]);

  function update<Key extends keyof WheelSettings>(key: Key, value: WheelSettings[Key]) {
    setCopyStatus('');
    setSettings((current) => ({ ...current, [key]: value }));
  }

  function updatePrize<Key extends keyof WheelPrize>(id: string, key: Key, value: WheelPrize[Key]) {
    setCopyStatus('');
    setSettings((current) => ({
      ...current, prizes: current.prizes.map((prize) => prize.id === id ? { ...prize, [key]: value } : prize),
    }));
  }

  function addPrize() {
    setCopyStatus('');
    setSettings((current) => ({
      ...current,
      prizes: [...current.prizes, {
        id: globalThis.crypto?.randomUUID?.() ?? String(Date.now()),
        name: 'New prize', heading: '', description: '', promoCode: '', probability: 10, color: current.accentColor,
      }],
    }));
  }

  async function copyEmbed() {
    try {
      await navigator.clipboard.writeText(embed);
      setCopyStatus('Embed code copied.');
    } catch {
      setCopyStatus('Select and copy the embed code below.');
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-8 sm:py-12">
        <Link to="/" className="text-sm font-semibold text-indigo-800 hover:underline">&larr; Widget library</Link>
        <h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">Spinning Wheel</h1>
        <p className="mt-2 text-slate-600">Customize prizes and give visitors a spin to reveal an offer.</p>
        <a href="#wheel-preview-title" className="mt-3 inline-block text-sm font-semibold text-indigo-800 hover:underline lg:hidden">
          Jump to preview
        </a>

        <div className="mt-8 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <section className={panel} aria-label="Wheel settings">
            <div className="flex flex-wrap gap-2" role="group" aria-label="Wheel settings sections">
              {tabs.map(({ id, label }) => (
                <button key={id} type="button" className={secondary + ' aria-pressed:border-indigo-700 aria-pressed:bg-indigo-50'}
                  aria-pressed={tab === id} onClick={() => setTab(id)}>{label}</button>
              ))}
            </div>

            {tab === 'prizes' && (
              <div className="mt-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-lg font-bold">Prizes</h2>
                  <button type="button" className={secondary} onClick={addPrize}>Add prize</button>
                </div>
                <p className="text-sm text-slate-600">
                  A prize’s chance is its weight divided by the total. A weight of zero keeps the prize visible with a 0% chance.
                </p>
                {totalWeight === 0 && <p role="alert" className="text-sm font-semibold text-red-700">Give at least one prize a positive weight.</p>}
                {settings.prizes.map((prize, index) => (
                  <fieldset key={prize.id} className="min-w-0 rounded-xl border border-slate-200 p-3">
                    <legend className="px-1 text-sm font-semibold">Prize {index + 1}</legend>
                    <div className="grid grid-cols-[minmax(0,1fr)_5rem_3rem] items-start gap-2">
                      <label className="grid gap-1 text-sm font-medium">Label
                        <input className={field} value={prize.name} maxLength={36}
                          onChange={(event) => updatePrize(prize.id, 'name', event.target.value)} />
                      </label>
                      <label className="grid gap-1 text-sm font-medium">Weight
                        <input className={field} type="number" min={0} max={100} step={1} value={prize.probability}
                          onChange={(event) => updatePrize(prize.id, 'probability', wheelWeight(event.target.valueAsNumber))} />
                      </label>
                      <label className="grid gap-1 text-sm font-medium">Color
                        <input className="h-9 w-full rounded-lg border border-slate-300 bg-white" type="color" value={prize.color}
                          onChange={(event) => updatePrize(prize.id, 'color', event.target.value)} />
                      </label>
                    </div>
                    <p className="mt-2 text-sm text-slate-600">
                      {totalWeight > 0 ? new Intl.NumberFormat('en', { style: 'percent', maximumFractionDigits: 2 })
                        .format(prize.probability / totalWeight) : '0%'} chance
                    </p>
                    <details className="mt-2 space-y-3">
                      <summary className="cursor-pointer py-1 text-sm font-semibold text-indigo-800">Result details</summary>
                      <label className="grid gap-1 text-sm font-medium">Result heading
                        <input className={field} value={prize.heading} maxLength={90}
                          onChange={(event) => updatePrize(prize.id, 'heading', event.target.value)} />
                      </label>
                      <label className="grid gap-1 text-sm font-medium">Description
                        <textarea className={field} rows={2} value={prize.description} maxLength={260}
                          onChange={(event) => updatePrize(prize.id, 'description', event.target.value)} />
                      </label>
                      <label className="grid gap-1 text-sm font-medium">Promo code
                        <input className={field} value={prize.promoCode} maxLength={40}
                          onChange={(event) => updatePrize(prize.id, 'promoCode', event.target.value)} />
                      </label>
                    </details>
                    {settings.prizes.length > 2 && (
                      <button type="button" className="mt-2 py-1 text-sm font-semibold text-red-700 hover:underline"
                        aria-label={'Remove prize ' + (index + 1)}
                        onClick={() => update('prizes', settings.prizes.filter(({ id }) => id !== prize.id))}>Remove</button>
                    )}
                  </fieldset>
                ))}
              </div>
            )}

            {tab === 'style' && (
              <div className="mt-5 grid gap-4">
                <h2 className="text-lg font-bold">Appearance</h2>
                {wheelTextFields.map(({ key, label, limit }) => (
                  <label key={key} className="grid gap-1 text-sm font-medium">{label}
                    <input className={field} value={settings[key]} maxLength={limit}
                      onChange={(event) => update(key, event.target.value)} />
                  </label>
                ))}
                <div className="grid grid-cols-3 gap-2">
                  {wheelColorFields.map(({ key, label }) => (
                    <label key={key} className="grid gap-1 text-sm font-medium">{label}
                      <input className="h-10 w-full rounded-lg border border-slate-300 bg-white" type="color"
                        value={settings[key]} onChange={(event) => update(key, event.target.value)} />
                    </label>
                  ))}
                </div>
              </div>
            )}

            {tab === 'email' && (
              <div className="mt-5 grid gap-3">
                <h2 className="text-lg font-bold">Email signup</h2>
                <label className="grid gap-1 text-sm font-medium">Submission URL (optional)
                  <input className={field} type="url" value={settings.submissionUrl} placeholder="https://example.com/api/spin"
                    aria-invalid={invalidUrl} aria-describedby="wheel-email-help"
                    onChange={(event) => update('submissionUrl', event.target.value)} />
                </label>
                <p id="wheel-email-help" className="text-sm text-slate-600">
                  Add an HTTPS endpoint that accepts a JSON POST with email and prize and allows requests from your site. Leave it blank for a wheel without an email field. The preview only simulates signups.
                </p>
                {invalidUrl && <p role="alert" className="text-sm font-semibold text-red-700">Enter a valid HTTPS submission URL.</p>}
              </div>
            )}
          </section>

          <div className="min-w-0 space-y-5 lg:sticky lg:top-4">
            <section className={panel} aria-labelledby="wheel-preview-title">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h2 id="wheel-preview-title" className="text-lg font-bold">Live preview</h2>
                <button type="button" className={secondary} onClick={() => setPreviewVersion((version) => version + 1)}>Reset preview</button>
              </div>
              <div className="mb-3 hidden text-sm text-slate-600 motion-reduce:block">
                <p id="wheel-motion-note">Your browser is set to reduce motion.</p>
                <label className="mt-1 flex items-center gap-2 font-semibold text-slate-800">
                  <input type="checkbox" checked={animatePreview} onChange={(event) => setAnimatePreview(event.target.checked)}
                    aria-describedby="wheel-motion-note" className="h-4 w-4 accent-indigo-700" />
                  Play full spin animation in preview
                </label>
              </div>
              <iframe key={previewVersion} title="Spinning Wheel preview" sandbox="allow-scripts allow-forms" srcDoc={preview}
                className="block h-[27rem] w-full rounded-xl border-0 sm:h-[29rem]" />
            </section>

            <section className={panel} aria-labelledby="wheel-embed-title">
              <h2 id="wheel-embed-title" className="text-lg font-bold">Embed code</h2>
              <p className="mt-1 text-sm text-slate-600">
                {canEmbed ? 'Paste into a custom HTML block that supports JavaScript.' :
                  invalidUrl ? 'Fix or clear the submission URL to generate your embed.' : 'Set a positive weight to generate your embed.'}
              </p>
              {canEmbed && (
                <>
                  <button type="button" onClick={copyEmbed}
                    className="mt-3 rounded-lg bg-indigo-700 px-3 py-2 text-sm font-semibold text-white hover:bg-indigo-800">Copy embed code</button>
                  <textarea className="mt-3 block w-full rounded-lg bg-slate-950 p-3 font-mono text-xs text-slate-100"
                    aria-label="Generated embed code" readOnly rows={4} wrap="off" value={embed}
                    onFocus={(event) => event.currentTarget.select()} />
                </>
              )}
              <p role="status" className="mt-2 text-sm text-slate-600 empty:hidden">{copyStatus}</p>
            </section>
          </div>
        </div>
      </div>
    </main>
  );
}
