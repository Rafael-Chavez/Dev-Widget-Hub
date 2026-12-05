import { useRef, useState } from 'react';
import StandaloneWidgetBuilder, { widgetField } from '../components/StandaloneWidgetBuilder';
import { numberCounterEmbed } from './standaloneWidgetEmbeds';

const sampleStats = [
  { id: 1, label: 'Projects completed', value: '1250', prefix: '', suffix: '+' },
  { id: 2, label: 'Customer satisfaction', value: '98.5', prefix: '', suffix: '%' },
  { id: 3, label: 'Years in business', value: '12', prefix: '', suffix: '' },
];
const numberPattern = /^-?(?:\d+(?:\.\d{1,2})?|\.\d{1,2})$/;
const statFields = [
  { key: 'label', label: 'Label', limit: 48 },
  { key: 'prefix', label: 'Prefix', limit: 8 },
  { key: 'suffix', label: 'Suffix', limit: 8 },
] as const;

function validValue(value: string) {
  return numberPattern.test(value.trim()) && Math.abs(Number(value)) <= 999999999;
}

export default function NumberCounterPage() {
  const [stats, setStats] = useState(sampleStats);
  const [animate, setAnimate] = useState(true);
  const [ink, setInk] = useState('#312e81');
  const [background, setBackground] = useState('#eef2ff');
  const nextId = useRef(sampleStats.length + 1);
  const canEmbed = stats.every((stat) => validValue(stat.value));
  const embed = canEmbed ? numberCounterEmbed(stats.map(({ value, ...stat }) => ({
    ...stat,
    value: Number(value),
    decimals: value.trim().split('.')[1]?.length ?? 0,
  })), ink, background, animate) : '';

  function updateStat(id: number, field: 'label' | 'prefix' | 'suffix' | 'value', value: string) {
    setStats((current) => current.map((stat) => stat.id === id ? { ...stat, [field]: value } : stat));
  }

  function addStat() {
    const id = nextId.current++;
    setStats((current) => [...current, { id, label: '', value: '100', prefix: '', suffix: '' }]);
  }

  return (
    <StandaloneWidgetBuilder title="Number Counter" description="Showcase milestones, totals, and other stats on your website."
      embed={embed} previewPage={canEmbed ? undefined : '<p style="padding:16px;font:1rem system-ui">Enter a valid number for each statistic to see the preview.</p>'}
      settings={
        <div className="space-y-4 text-sm">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-semibold">Statistics</h3>
            <button type="button" onClick={addStat} disabled={stats.length >= 6}
              className="rounded-lg border border-slate-300 px-3 py-2 font-semibold hover:bg-slate-50 disabled:opacity-50">Add statistic</button>
          </div>
          {stats.map((stat, index) => (
            <fieldset key={stat.id} className="grid grid-cols-2 gap-3 rounded-xl border border-slate-200 p-3">
              <legend className="px-1 font-semibold">Statistic {index + 1}</legend>
              {statFields.map(({ key, label, limit }) => (
                <label key={key} className={key === 'label' ? 'col-span-2 grid gap-1' : 'grid gap-1'}>
                  {label}
                  <input className={widgetField} value={stat[key]} maxLength={limit}
                    onChange={(event) => updateStat(stat.id, key, event.target.value)} />
                </label>
              ))}
              <label className="col-span-2 grid gap-1">
                Target number
                <input className={widgetField} inputMode="decimal" value={stat.value} maxLength={14}
                  aria-invalid={!validValue(stat.value)} aria-describedby={`counter-number-${stat.id}`}
                  onChange={(event) => updateStat(stat.id, 'value', event.target.value)} />
              </label>
              {!validValue(stat.value) && <p id={`counter-number-${stat.id}`} className="col-span-2 text-red-700">
                Enter a number from −999,999,999 to 999,999,999 without commas and with up to two decimal places.
              </p>}
              {stats.length > 1 && <button type="button" onClick={() => setStats((current) => current.filter(({ id }) => id !== stat.id))}
                aria-label={`Remove statistic ${index + 1}`} className="col-span-2 justify-self-start font-semibold text-red-700 hover:underline">
                Remove
              </button>}
            </fieldset>
          ))}
          <div className="flex flex-wrap gap-5">
            <label className="grid gap-1">Text color <input type="color" value={ink} onChange={(event) => setInk(event.target.value)} /></label>
            <label className="grid gap-1">Card background <input type="color" value={background} onChange={(event) => setBackground(event.target.value)} /></label>
          </div>
          <label className="flex items-center gap-2 font-medium">
            <input type="checkbox" checked={animate} onChange={(event) => setAnimate(event.target.checked)} />
            Count up when visible
          </label>
        </div>
      } />
  );
}
