import { useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import StandaloneWidgetBuilder, { widgetField } from '../components/StandaloneWidgetBuilder';
import {
  defaultShowcase, logoShowcaseEmbed, showcaseDevices, showcaseFileLimit, showcaseFileTypes, showcaseLink,
} from './logoShowcaseEmbed';
import type { ShowcaseDevice, ShowcaseLogo, ShowcaseSettings } from './logoShowcaseEmbed';

const sampleLogos: ShowcaseLogo[] = ['Fieldwork', 'June & Pine', 'Harbor West', 'Common Ground', 'Formline', 'Alto Supply']
  .map((name, id) => ({ id, name, caption: '', link: '' }));
const button = 'rounded-lg border border-slate-300 px-3 py-2 font-semibold hover:bg-slate-50 disabled:opacity-50 aria-disabled:opacity-50';
const fieldset = 'space-y-3 rounded-xl border border-slate-200 p-3';
const previewWidths = { desktop: undefined, tablet: 600, mobile: 360 };
const panels = ['Content', 'Layout', 'Style'] as const;

function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="grid gap-1 font-medium">{label}{children}</label>;
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (checked: boolean) => void }) {
  return <label className="flex items-center gap-2 font-medium">
    <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} /> {label}
  </label>;
}

function Slider({ label, value, min, max, step = 1, unit = 'px', onChange }: {
  label: string; value: number; min: number; max: number; step?: number; unit?: string; onChange: (value: number) => void;
}) {
  return <label className="grid gap-1 font-medium">
    <span>{label}</span>
    <span className="flex items-center gap-3">
      <input className="min-w-0 flex-1" aria-label={label} type="range" min={min} max={max} step={step} value={value}
        aria-valuetext={value + ' ' + unit} onChange={(event) => onChange(event.target.valueAsNumber)} />
      <span aria-hidden="true" className="min-w-[4rem] text-right tabular-nums text-slate-600">{value} {unit}</span>
    </span>
  </label>;
}

function readImage(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => typeof reader.result === 'string' ? resolve(reader.result) : reject();
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

const colorFields = [
  ['background', 'Background'], ['ink', 'Text'], ['accent', 'Buttons and controls'], ['buttonText', 'Filled button text'],
] as const;

export default function LogoShowcasePage() {
  const [logos, setLogos] = useState(sampleLogos);
  const [settings, setSettings] = useState(defaultShowcase);
  const [panel, setPanel] = useState<typeof panels[number]>('Content');
  const [device, setDevice] = useState<ShowcaseDevice>('desktop');
  const [selected, setSelected] = useState<number>();
  const [uploading, setUploading] = useState(false);
  const [status, setStatus] = useState('');
  const nextId = useRef(sampleLogos.length);
  const active = logos.find((logo) => logo.id === selected);
  const embed = useMemo(() => logoShowcaseEmbed(logos, settings), [logos, settings]);
  const preview = useMemo(() => logoShowcaseEmbed(logos, settings, device), [logos, settings, device]);

  function change<K extends keyof ShowcaseSettings>(key: K, value: ShowcaseSettings[K]) {
    setSettings((previous) => ({ ...previous, [key]: value }));
  }

  function sizeOrGap(key: 'size' | 'gap', value: number) {
    setSettings((previous) => ({
      ...previous, breakpoint: { ...previous.breakpoint, [device]: { ...previous.breakpoint[device], [key]: value } },
    }));
  }

  function editLogo(id: number, fields: Partial<ShowcaseLogo>) {
    setLogos((previous) => previous.map((logo) => logo.id === id ? { ...logo, ...fields } : logo));
  }

  function addLogo(source?: ShowcaseLogo) {
    const id = nextId.current++;
    setLogos((previous) => [...previous, { name: 'New logo', link: '', caption: '', ...source, id }]);
    setSelected(id);
  }

  function moveLogo(index: number, step: number) {
    const destination = index + step;
    if (destination < 0 || destination >= logos.length) return;
    const reordered = [...logos];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(destination, 0, moved);
    setLogos(reordered);
    setStatus(`${moved.name || 'Logo'} moved to position ${destination + 1}.`);
  }

  async function upload(files: FileList, replaceId?: number) {
    setUploading(true);
    setStatus('');
    const added: ShowcaseLogo[] = [];
    const skipped: string[] = [];
    try {
      for (const file of Array.from(files)) {
        if (!showcaseFileTypes.split(',').includes(file.type) || file.size > showcaseFileLimit || !file.size) {
          skipped.push(file.name);
          continue;
        }
        try {
          const image = await readImage(file);
          const name = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim().slice(0, 100);
          if (replaceId !== undefined) editLogo(replaceId, { image });
          else added.push({ id: nextId.current++, name, image, caption: '', link: '' });
        } catch {
          skipped.push(file.name);
        }
      }
      if (added.length) {
        setLogos((previous) => [...previous, ...added]);
        setSelected(added[0].id);
      }
      setStatus(skipped.length
        ? `Could not add ${skipped.join(', ')}. Select a PNG, JPG, GIF, WebP, or SVG up to 1 MB.`
        : replaceId !== undefined ? 'Image replaced.' : `Added ${added.length} ${added.length === 1 ? 'logo' : 'logos'}.`);
    } finally {
      setUploading(false);
    }
  }

  return <StandaloneWidgetBuilder title="Logo Showcase"
    description="Display client, partner, or sponsor logos in a grid, carousel, or continuous ticker."
    embed={embed} previewPage={preview || '<p style="padding:16px;font:1rem system-ui">Add a logo to start the preview.</p>'}
    previewHint="Links are disabled in the preview. The copied embed uses your live destinations."
    previewHeight={410} previewWidth={previewWidths[device]}
    settings={<div className="space-y-4 text-sm">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Settings section">
        {panels.map((name) => <button key={name} type="button" className={button + (panel === name ? ' bg-indigo-100 text-indigo-900' : '')}
          aria-pressed={panel === name} onClick={() => setPanel(name)}>{name}</button>)}
      </div>
      <Field label="Preview device">
        <select className={widgetField} value={device} onChange={(event) => setDevice(event.target.value as ShowcaseDevice)}>
          {showcaseDevices.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
        </select>
      </Field>

      {panel === 'Content' && <>
        <fieldset className={fieldset}>
          <legend className="px-1 font-semibold">Logos</legend>
          <Field label="Upload logos">
            <input className={widgetField} type="file" accept={showcaseFileTypes} multiple disabled={uploading}
              onChange={(event) => {
                if (event.target.files?.length) void upload(event.target.files);
                event.target.value = '';
              }} />
          </Field>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={button} onClick={() => addLogo()}>Add text logo</button>
            {logos.some(({ id }) => id < sampleLogos.length) && <button type="button" className={button} onClick={() => {
              setLogos((previous) => previous.filter(({ id }) => id >= sampleLogos.length));
              if (selected !== undefined && selected < sampleLogos.length) setSelected(undefined);
            }}>Clear examples</button>}
          </div>
          <ol className="space-y-2">
            {logos.map((logo, index) => <li key={logo.id} className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 p-2">
              <button className="min-w-0 flex-1 truncate text-left font-semibold text-indigo-800 hover:underline" type="button"
                aria-expanded={selected === logo.id} onClick={() => setSelected(selected === logo.id ? undefined : logo.id)}>
                {logo.name || 'Unnamed logo'}
              </button>
              <button className={button} type="button" aria-label={`Move logo ${index + 1} up`}
                aria-disabled={index === 0} onClick={() => moveLogo(index, -1)}>↑</button>
              <button className={button} type="button" aria-label={`Move logo ${index + 1} down`}
                aria-disabled={index === logos.length - 1} onClick={() => moveLogo(index, 1)}>↓</button>
            </li>)}
          </ol>
          <p role="status" className="text-slate-600 empty:hidden">{status}</p>
          {active && <fieldset className={fieldset} key={active.id}>
            <legend className="px-1 font-semibold">Edit {active.name || 'logo'}</legend>
            <Field label={active.image ? 'Image alt text' : 'Logo text'}>
              <input className={widgetField} value={active.name} maxLength={100}
                onChange={(event) => editLogo(active.id, { name: event.target.value })} />
            </Field>
            <Field label="Destination">
              <input className={widgetField} value={active.link} placeholder="https://, mailto:, or tel:"
                aria-invalid={Boolean(active.link.trim() && !showcaseLink(active.link))}
                onChange={(event) => editLogo(active.id, { link: event.target.value })} />
            </Field>
            {active.link.trim() && !showcaseLink(active.link) && <p className="text-red-700">Enter a website address, mailto link, or tel link.</p>}
            <Field label="Caption">
              <input className={widgetField} value={active.caption} maxLength={160}
                onChange={(event) => editLogo(active.id, { caption: event.target.value })} />
            </Field>
            <Toggle label="Custom logo height" checked={Boolean(active.height)}
              onChange={(checked) => editLogo(active.id, { height: checked ? settings.breakpoint[device].size : undefined })} />
            {active.height !== undefined && <Slider label="Logo height" min={24} max={120} value={active.height}
              onChange={(height) => editLogo(active.id, { height })} />}
            <Field label={active.image ? 'Replace image' : 'Use an image'}>
              <input className={widgetField} type="file" accept={showcaseFileTypes} disabled={uploading}
                onChange={(event) => {
                  if (event.target.files?.length) void upload(event.target.files, active.id);
                  event.target.value = '';
                }} />
            </Field>
            <div className="flex flex-wrap gap-2">
              <button className={button} type="button" onClick={() => addLogo(active)}>Duplicate</button>
              <button className={button + ' text-red-700'} type="button" onClick={() => {
                setLogos((previous) => previous.filter((logo) => logo.id !== active.id));
                setSelected(undefined);
              }}>Remove</button>
            </div>
          </fieldset>}
        </fieldset>
        <fieldset className={fieldset}>
          <legend className="px-1 font-semibold">Header and call to action</legend>
          <Field label="Heading"><input className={widgetField} maxLength={100} value={settings.title}
            onChange={(event) => change('title', event.target.value)} /></Field>
          <Field label="Description"><textarea className={widgetField} rows={2} maxLength={500} value={settings.description}
            onChange={(event) => change('description', event.target.value)} /></Field>
          <Field label="Button label"><input className={widgetField} maxLength={60} value={settings.ctaLabel}
            onChange={(event) => change('ctaLabel', event.target.value)} /></Field>
          <Field label="Button destination"><input className={widgetField} value={settings.ctaLink}
            placeholder="https://, mailto:, or tel:" aria-invalid={Boolean(settings.ctaLink.trim() && !showcaseLink(settings.ctaLink))}
            onChange={(event) => change('ctaLink', event.target.value)} /></Field>
          {settings.ctaLabel.trim() && !showcaseLink(settings.ctaLink) && <p className="text-slate-600">Add a valid destination to show the button.</p>}
          <Toggle label="Open website links in a new tab" checked={settings.newTab} onChange={(value) => change('newTab', value)} />
        </fieldset>
      </>}

      {panel === 'Layout' && <fieldset className={fieldset}>
        <legend className="px-1 font-semibold">Layout and motion</legend>
        <Field label="Display layout">
          <select className={widgetField} value={settings.layout}
            onChange={(event) => change('layout', event.target.value as ShowcaseSettings['layout'])}>
            <option value="grid">Grid</option><option value="carousel">Carousel</option><option value="ticker">Ticker</option>
          </select>
        </Field>
        <Field label="Caption placement">
          <select className={widgetField} value={settings.caption}
            onChange={(event) => change('caption', event.target.value as ShowcaseSettings['caption'])}>
            <option value="below">Below each logo</option><option value="hover">On hover or focus</option><option value="hidden">Hidden</option>
          </select>
        </Field>
        <Field label="Maximum width in pixels">
          <input className={widgetField} type="number" min={0} max={1600} placeholder="Auto" value={settings.width || ''}
            onChange={(event) => change('width', event.target.valueAsNumber || 0)} />
        </Field>
        <Slider label="Logo height" min={24} max={120} value={settings.breakpoint[device].size} onChange={(value) => sizeOrGap('size', value)} />
        <Slider label="Spacing" min={0} max={64} value={settings.breakpoint[device].gap} onChange={(value) => sizeOrGap('gap', value)} />
        {settings.layout === 'carousel' && <>
          <Toggle label="Show arrows" checked={settings.arrows} onChange={(value) => change('arrows', value)} />
          <Toggle label="Show pagination dots" checked={settings.dots} onChange={(value) => change('dots', value)} />
          <Toggle label="Enable touch swipe" checked={settings.swipe} onChange={(value) => change('swipe', value)} />
          <Toggle label="Autoplay carousel" checked={settings.autoplay} onChange={(value) => change('autoplay', value)} />
          {settings.autoplay && <Slider label="Time between slides" min={2} max={12} value={settings.delay} unit="s"
            onChange={(value) => change('delay', value)} />}
          <Slider label="Slide transition" min={0} max={1200} step={40} value={settings.transition} unit="ms"
            onChange={(value) => change('transition', value)} />
        </>}
        {settings.layout === 'ticker' && <>
          <Slider label="Scroll speed" min={12} max={120} value={settings.speed} unit="px/s" onChange={(value) => change('speed', value)} />
          <Field label="Scroll direction"><select className={widgetField} value={settings.direction}
            onChange={(event) => change('direction', event.target.value as ShowcaseSettings['direction'])}>
            <option value="left">Left</option><option value="right">Right</option>
          </select></Field>
        </>}
        {(settings.layout === 'ticker' || (settings.layout === 'carousel' && settings.autoplay)) &&
          <Toggle label="Pause on hover" checked={settings.pauseOnHover} onChange={(value) => change('pauseOnHover', value)} />}
      </fieldset>}

      {panel === 'Style' && <fieldset className={fieldset}>
        <legend className="px-1 font-semibold">Appearance</legend>
        <div className="grid grid-cols-2 gap-3">
          {colorFields.map(([key, label]) => <Field key={key} label={label}>
            <input type="color" value={settings[key]} onChange={(event) => change(key, event.target.value)} />
          </Field>)}
        </div>
        <Slider label="Corner radius" min={0} max={40} value={settings.radius} onChange={(value) => change('radius', value)} />
        <Toggle label="Grayscale images" checked={settings.grayscale} onChange={(value) => change('grayscale', value)} />
        <Toggle label="Outline call-to-action button" checked={settings.outline} onChange={(value) => change('outline', value)} />
      </fieldset>}
    </div>} />;
}
