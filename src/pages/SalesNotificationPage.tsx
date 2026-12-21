import { useRef, useState } from 'react';
import type { ReactNode } from 'react';
import StandaloneWidgetBuilder, { widgetField } from '../components/StandaloneWidgetBuilder';
import { publicHttpsUrl, salesNotificationEmbed } from './salesNotificationEmbed';
import type { SaleNotice, SaleStyle, SalesSettings } from './salesNotificationEmbed';

const defaults: SalesSettings = {
  style: 'studio', position: 'bottom-left', delay: 3, duration: 7, gap: 10, source: 'manual', feedUrl: '',
};

const sections = [
  { id: 'sales-source', label: 'Sales source' },
  { id: 'sales-display', label: 'Display' },
];

const themes: { id: SaleStyle; name: string }[] = [
  { id: 'studio', name: 'Mint Studio' },
  { id: 'ink', name: 'Midnight' },
  { id: 'paper', name: 'Warm Paper' },
];

const numberFields = [
  { key: 'delay', label: 'First alert delay', min: 0, max: 120 },
  { key: 'duration', label: 'Time on screen', min: 3, max: 60 },
  { key: 'gap', label: 'Time between alerts', min: 2, max: 120 },
] as const;

const secondaryButton = 'rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50';

function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="block space-y-1 text-sm font-semibold"><span>{label}</span>{children}</label>;
}

export default function SalesNotificationPage() {
  const [settings, setSettings] = useState(defaults);
  const [sales, setSales] = useState<SaleNotice[]>([]);
  const [device, setDevice] = useState('desktop');
  const [storeKey, setStoreKey] = useState('');
  const [checkingUrl, setCheckingUrl] = useState('');
  const [connection, setConnection] = useState<{ url: string; message: string; sales: SaleNotice[] }>();
  const connectionRequest = useRef(0);
  const normalizedStore = storeKey.trim().toLowerCase();
  const validStore = /^[a-z0-9][a-z0-9-]{0,62}$/.test(normalizedStore);
  const decoFeed = validStore
    ? new URL('/api/deconetwork-sales?store=' + normalizedStore, window.location.origin).href : '';
  const connectionResult = connection?.url === decoFeed ? connection : undefined;

  async function checkConnection() {
    const requestId = ++connectionRequest.current;
    setCheckingUrl(decoFeed);
    setConnection(undefined);
    let message: string;
    let feedSales: SaleNotice[] = [];
    try {
      const response = await fetch(decoFeed, { credentials: 'omit' });
      if (response.status === 404) {
        message = 'Store connection not found. Check the store key with your administrator.';
      } else if (response.ok) {
        const data = await response.json();
        if (!Array.isArray(data?.sales)) throw new Error('Invalid sales feed');
        feedSales = data.sales.filter((sale: SaleNotice) => typeof sale?.id === 'string' &&
          typeof sale.product === 'string' && typeof sale.purchasedAt === 'string');
        message = feedSales.length ? 'Connected. The preview shows recent completed purchases.' :
          'Connected. There are no eligible recent purchases yet.';
      } else {
        message = 'The order connection is unavailable. Check the server setup and API access.';
      }
    } catch {
      message = 'Could not check the connection. Try again.';
    }
    if (requestId === connectionRequest.current) {
      setConnection({ url: decoFeed, message, sales: feedSales });
      setCheckingUrl('');
    }
  }
  const [sample] = useState<SaleNotice[]>(() => [
    { id: 'example-tote', product: 'Canvas Market Tote', purchasedAt: new Date(Date.now() - 600000).toISOString() },
    { id: 'example-shirt', product: 'Printed Studio Tee', purchasedAt: new Date(Date.now() - 3600000).toISOString() },
  ]);
  const nextId = useRef(1);

  function updateSetting<K extends keyof SalesSettings>(key: K, value: SalesSettings[K]) {
    setSettings((current) => ({ ...current, [key]: value }));
  }

  function updateSale(id: string, value: Partial<SaleNotice>) {
    setSales((current) => current.map((sale) => sale.id === id ? { ...sale, ...value } : sale));
  }

  function addSale() {
    const id = String(nextId.current++);
    setSales((current) => [...current, { id, product: '', purchasedAt: '' }]);
  }

  const now = Date.now();
  const eligibleSales = sales.filter((sale) => {
    const timestamp = Date.parse(sale.purchasedAt);
    return sale.product.trim() && timestamp <= now && now - timestamp <= 7 * 86400000;
  });
  const publishableSales = eligibleSales.map((sale) => ({
    ...sale, purchasedAt: new Date(sale.purchasedAt).toISOString(),
    url: publicHttpsUrl(sale.url ?? ''), image: publicHttpsUrl(sale.image ?? ''),
  }));
  const feedValid = Boolean(publicHttpsUrl(settings.feedUrl));
  const invalidOptionalUrl = settings.source === 'manual' && eligibleSales.some((sale) =>
    [sale.url, sale.image].some((value) => value?.trim() && !publicHttpsUrl(value)));
  const resolvedSettings = settings.source === 'deconetwork' ? { ...settings, feedUrl: decoFeed } : settings;
  const embed = invalidOptionalUrl ? '' : salesNotificationEmbed(resolvedSettings, publishableSales);
  const sourceSales = settings.source === 'deconetwork' ? connectionResult?.sales :
    settings.source === 'manual' ? publishableSales : undefined;
  const previewSales = sourceSales?.length ? sourceSales : sample;
  const previewPage = `<main style="background:#e8eef5;color:#152646;min-height:100vh;box-sizing:border-box;padding:24px;font:1rem/1.55 system-ui">
    <div style="max-width:520px;margin:auto">
      <p style="font-weight:800;letter-spacing:.04em">FIELD &amp; FORM</p>
      <div style="background:#cfdcee;border-radius:14px;padding:24px">
        <h1 style="margin:0;font-size:clamp(1.4rem,6vw,2rem)">The everyday shop</h1>
        <p style="margin:6px 0 0">Shop apparel and accessories.</p>
      </div>
      <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin-top:12px">
        <div style="background:white;border-radius:10px;padding:12px">Canvas Market Tote</div>
        <div style="background:white;border-radius:10px;padding:12px">Printed Studio Tee</div>
      </div>
    </div>
    ${salesNotificationEmbed(settings, previewSales, true)}
  </main>`;

  return <StandaloneWidgetBuilder
    title="Sales Notification"
    description="Show recent purchases as lightweight storefront alerts."
    embed={embed}
    emptyEmbedHint={settings.source === 'deconetwork' ? 'Enter your configured store key on the HTTPS deployment.' :
      settings.source === 'feed' ? 'Enter a public HTTPS sales feed URL.' :
      invalidOptionalUrl ? 'Use HTTPS URLs for product links and images.' : 'Add a product and its purchase time to generate your embed.'}
    previewPage={previewPage}
    previewHint={previewSales === sample
      ? 'This preview uses sample purchases. They never appear in the embed.'
      : 'The preview repeats your alerts so you can test the settings. On the storefront, each alert appears once per page visit.'}
    previewHeight={430}
    previewWidth={device === 'mobile' ? 360 : undefined}
    previewAllowsPopups
    dashboard={{
      sections,
      templateControl: <Field label="Template">
        <select className={widgetField} value={settings.style} onChange={(event) => updateSetting('style', event.target.value as SaleStyle)}>
          {themes.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
        </select>
      </Field>,
      previewControls: <Field label="Device">
        <select className={widgetField} value={device} onChange={(event) => setDevice(event.target.value)}>
          <option value="desktop">Desktop</option><option value="mobile">Mobile</option>
        </select>
      </Field>,
    }}
    settings={<div className="space-y-7">
      <section id="sales-source" aria-labelledby="sales-source-heading" className="space-y-4">
        <h3 id="sales-source-heading" className="font-bold">Sales source</h3>
        <Field label="Get purchases from">
          <select className={widgetField} value={settings.source} onChange={(event) => updateSetting('source', event.target.value as SalesSettings['source'])}>
            <option value="manual">Manually entered purchases</option>
            <option value="deconetwork">DecoNetwork (Enterprise API)</option>
            <option value="feed">Public sales feed</option>
          </select>
        </Field>
        <div className="rounded-lg border border-indigo-200 bg-indigo-50 p-3 text-sm text-indigo-950">
          <p className="font-semibold">DecoNetwork API required for automatic purchases</p>
          <p className="mt-1">Automatic DecoNetwork alerts require the Order Management API, available on Enterprise and eligible legacy plans. Manual purchases and public sales feeds are available separately.</p>
          <a className="mt-2 inline-block font-semibold underline underline-offset-2"
            href="https://help.deconetwork.com/hc/en-us/articles/59787851133723-DecoNetwork-Order-Management-API-Guide">
            DecoNetwork API requirements
          </a>
        </div>
        {settings.source === 'manual' ? <>
          <p className="text-sm text-slate-600">Enter real purchases from the last seven days. Use your local time. Customer details aren’t needed.</p>
          {sales.map((sale, index) => <fieldset key={sale.id} className="space-y-3 rounded-xl border border-slate-200 p-3">
            <legend className="px-1 text-sm font-semibold">Purchase {index + 1}</legend>
            <Field label="Product name">
              <input className={widgetField} value={sale.product} maxLength={120} onChange={(event) => updateSale(sale.id, { product: event.target.value })} />
            </Field>
            <Field label="Purchase date and time">
              <input className={widgetField} type="datetime-local" value={sale.purchasedAt} onChange={(event) => updateSale(sale.id, { purchasedAt: event.target.value })} />
            </Field>
            <Field label="Product link (optional)">
              <input className={widgetField} type="url" placeholder="https://" value={sale.url ?? ''} onChange={(event) => updateSale(sale.id, { url: event.target.value })} />
            </Field>
            <Field label="Product image URL (optional)">
              <input className={widgetField} type="url" placeholder="https://" value={sale.image ?? ''} onChange={(event) => updateSale(sale.id, { image: event.target.value })} />
            </Field>
            {!eligibleSales.includes(sale) && <p className="text-sm text-slate-600">Enter a product name and a purchase time within the last seven days to include this alert.</p>}
            <button type="button" className={secondaryButton} aria-label={'Remove purchase ' + (index + 1)}
              onClick={() => setSales((current) => current.filter(({ id }) => id !== sale.id))}>Remove</button>
          </fieldset>)}
          <button type="button" className={secondaryButton} onClick={addSale} disabled={sales.length >= 100}>Add purchase</button>
        </> : settings.source === 'deconetwork' ? <>
          <Field label="DecoNetwork store key">
            <input className={widgetField} value={storeKey} maxLength={63} placeholder="your-store"
              aria-invalid={Boolean(storeKey.trim()) && !validStore}
              onChange={(event) => setStoreKey(event.target.value)} />
          </Field>
          <p className="text-sm text-slate-600">Use the public store key your administrator configured. Alerts show paid storefront orders. API credentials stay on the server.</p>
          <button type="button" className={secondaryButton} disabled={!decoFeed || checkingUrl === decoFeed}
            onClick={checkConnection}>{checkingUrl === decoFeed ? 'Checking…' : 'Check connection'}</button>
          <p role="status" className="text-sm text-slate-600 empty:hidden">{connectionResult?.message}</p>
        </> : <>
          <Field label="Public HTTPS feed URL">
            <input className={widgetField} type="url" value={settings.feedUrl} aria-invalid={Boolean(settings.feedUrl.trim()) && !feedValid}
              placeholder="https://your-store.com/recent-sales.json" onChange={(event) => updateSetting('feedUrl', event.target.value)} />
          </Field>
          <p className="text-sm text-slate-600">The embed checks this feed every minute. Keep API credentials and customer information out of the public feed.</p>
          <details className="text-sm text-slate-700">
            <summary className="cursor-pointer font-semibold">Feed format</summary>
            <p className="mt-2">Return JSON with up to 100 recent purchases, newest first. Use a stable ID for each alert and an ISO timestamp with a time zone. Optional HTTPS links go in <code>url</code> and <code>image</code>. If the feed is on a different domain, allow requests from your storefront origin.</p>
            <pre className="mt-2 overflow-auto rounded-lg bg-slate-100 p-3">{JSON.stringify({
              sales: [{ id: 'notice-123', product: 'Canvas Market Tote', purchasedAt: sample[0].purchasedAt }],
            }, null, 2)}</pre>
          </details>
        </>}
      </section>
      <section id="sales-display" aria-labelledby="sales-display-heading" className="space-y-4 border-t border-slate-200 pt-5">
        <h3 id="sales-display-heading" className="font-bold">Display</h3>
        <Field label="Position">
          <select className={widgetField} value={settings.position} onChange={(event) => updateSetting('position', event.target.value as SalesSettings['position'])}>
            <option value="bottom-left">Bottom left</option><option value="bottom-right">Bottom right</option>
            <option value="top-left">Top left</option><option value="top-right">Top right</option>
          </select>
        </Field>
        <div className="grid gap-3 sm:grid-cols-3">
          {numberFields.map(({ key, label, min, max }) => <Field key={key} label={label + ' (seconds)'}>
            <input className={widgetField} type="number" min={min} max={max} value={Number.isFinite(settings[key]) ? settings[key] : ''}
              onChange={(event) => updateSetting(key, event.target.valueAsNumber)}
              onBlur={() => updateSetting(key, Math.max(min, Math.min(max, Number.isFinite(settings[key]) ? settings[key] : min)))} />
          </Field>)}
        </div>
      </section>
    </div>}
  />;
}
