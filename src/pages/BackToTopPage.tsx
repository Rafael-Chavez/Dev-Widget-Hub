import { useState } from 'react';
import StandaloneWidgetBuilder, { widgetField } from '../components/StandaloneWidgetBuilder';
import { backToTopEmbed } from './standaloneWidgetEmbeds';
import type { BackToTopSettings } from './standaloneWidgetEmbeds';

const samplePage = `<main style="background:#f8fafc;color:#0f172a;font:1rem/1.5 system-ui">
  ${['Studio guide', 'Plan the page', 'Gather your content', 'Publish the update', 'Review your work'].map((title, index) =>
    `<section style="box-sizing:border-box;min-height:290px;padding:24px;border-bottom:1px solid #cbd5e1">
      <${index === 0 ? 'h1' : 'h2'}>${title}</${index === 0 ? 'h1' : 'h2'}>
      <p>${index === 0 ? 'Scroll this sample page to try your button.' : 'This sample section gives you room to test when the button appears.'}</p>
    </section>`).join('')}
</main>`;

export default function BackToTopPage() {
  const [settings, setSettings] = useState<BackToTopSettings>({
    label: 'Back to top', position: 'right', threshold: 240,
    background: '#312e81', foreground: '#ffffff', iconOnly: false, smooth: true,
  });
  const embed = backToTopEmbed(settings);

  function update<Key extends keyof BackToTopSettings>(key: Key, value: BackToTopSettings[Key]) {
    setSettings((current) => ({ ...current, [key]: value }));
  }

  return (
    <StandaloneWidgetBuilder title="Back to Top" description="Give visitors a one-click way to return to the top of a long page."
      embed={embed} previewPage={samplePage + embed}
      previewHint="Scroll inside the sample page to reveal the button, then click it to go back to the top."
      settings={
        <div className="space-y-4 text-sm">
          <label className="grid gap-1 font-medium">Button label
            <input className={widgetField} value={settings.label} maxLength={40} onChange={(event) => update('label', event.target.value)} />
          </label>
          <label className="grid gap-1 font-medium">Corner
            <select className={widgetField} value={settings.position}
              onChange={(event) => update('position', event.target.value === 'left' ? 'left' : 'right')}>
              <option value="right">Bottom right</option>
              <option value="left">Bottom left</option>
            </select>
          </label>
          <label className="grid gap-1 font-medium">
            Show after scrolling {settings.threshold} px
            <input type="range" min="0" max="1000" step="10" value={settings.threshold}
              onChange={(event) => update('threshold', Number(event.target.value))} />
          </label>
          <div className="flex flex-wrap gap-5">
            <label className="grid gap-1">Button background
              <input type="color" value={settings.background} onChange={(event) => update('background', event.target.value)} />
            </label>
            <label className="grid gap-1">Text and icon color
              <input type="color" value={settings.foreground} onChange={(event) => update('foreground', event.target.value)} />
            </label>
          </div>
          <label className="flex items-center gap-2 font-medium">
            <input type="checkbox" checked={settings.iconOnly} onChange={(event) => update('iconOnly', event.target.checked)} /> Icon only
          </label>
          <label className="flex items-center gap-2 font-medium">
            <input type="checkbox" checked={settings.smooth} onChange={(event) => update('smooth', event.target.checked)} /> Smooth scrolling
          </label>
        </div>
      } />
  );
}
