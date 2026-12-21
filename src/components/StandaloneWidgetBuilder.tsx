import { ReactNode, useRef, useState } from 'react';
import { Link } from 'react-router-dom';

export const widgetField = 'block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-normal text-slate-900';

interface StandaloneWidgetBuilderProps {
  title: string;
  description: string;
  settings: ReactNode;
  embed: string;
  previewPage?: string;
  previewHint?: string;
  emptyEmbedHint?: string;
  previewHeight?: number;
  previewWidth?: number;
  previewAllowsPopups?: boolean;
  dashboard?: {
    templateControl: ReactNode;
    previewControls: ReactNode;
    sections: readonly { id: string; label: string }[];
  };
}

export default function StandaloneWidgetBuilder({
  title, description, settings, embed, previewPage, previewHint, emptyEmbedHint, previewHeight, previewWidth, previewAllowsPopups, dashboard,
}: StandaloneWidgetBuilderProps) {
  const [previewVersion, setPreviewVersion] = useState(0);
  const [copyFeedback, setCopyFeedback] = useState<{ embed: string; message: string }>();
  const codeField = useRef<HTMLTextAreaElement>(null);
  const codeDetails = useRef<HTMLDetailsElement>(null);
  const preview = '<!doctype html><html lang="en"><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width, initial-scale=1"><body style="margin:0">' +
    (previewPage ?? embed) + '</body></html>';

  async function copyEmbed() {
    try {
      await navigator.clipboard.writeText(embed);
      setCopyFeedback({ embed, message: 'Embed code copied.' });
    } catch {
      if (codeDetails.current) codeDetails.current.open = true;
      codeField.current?.focus();
      codeField.current?.select();
      setCopyFeedback({ embed, message: 'Code selected. Use your device’s copy shortcut.' });
    }
  }

  const copyButton = <button type="button" onClick={copyEmbed} disabled={!embed}
    className="rounded-lg bg-indigo-700 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-800 disabled:cursor-not-allowed disabled:opacity-50">
    Copy embed code
  </button>;
  const code = <textarea ref={codeField} aria-label="Generated embed code" readOnly rows={4} wrap="off" value={embed}
    onFocus={(event) => event.currentTarget.select()}
    className="mt-3 block w-full rounded-lg bg-slate-950 p-3 font-mono text-xs text-slate-100" />;
  const feedback = <p role="status" className="text-sm text-slate-600 empty:hidden">
    {copyFeedback?.embed === embed ? copyFeedback.message : ''}
  </p>;

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <div className={dashboard ? 'mx-auto max-w-screen-2xl px-4 py-6 sm:px-6 lg:px-8' : 'mx-auto max-w-6xl px-4 py-8 sm:px-6'}>
        <Link to="/" className="text-sm font-semibold text-indigo-700 hover:underline">← Widget library</Link>
        <header className={dashboard ? 'mt-4 flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-5' : 'mt-4'}>
          <div>
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{title}</h1>
            <p className="mt-2 text-slate-600">{description}</p>
          </div>
          {dashboard && <div className="flex flex-wrap items-end gap-3">
            {dashboard.templateControl}
            {copyButton}
          </div>}
        </header>
        {dashboard ? <nav aria-label="Jump to section" className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold text-indigo-700">
          {dashboard.sections.map(({ id, label }) => <a key={id} className="hover:underline" href={'#' + id}>{label}</a>)}
          <a className="hover:underline lg:hidden" href="#widget-preview">Live preview</a>
        </nav> : <a href="#widget-preview" className="mt-3 inline-block text-sm font-semibold text-indigo-700 hover:underline lg:hidden">Jump to preview</a>}

        <div className={dashboard ? 'mt-4 grid items-start gap-5 lg:grid-cols-[minmax(20rem,5fr)_minmax(0,7fr)]' : 'mt-6 grid items-start gap-5 lg:grid-cols-2'}>
          <section aria-labelledby="widget-settings" className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 sm:p-6">
            <h2 id="widget-settings" className="mb-4 text-lg font-bold">Widget settings</h2>
            {settings}
          </section>
          <div className={dashboard ? 'min-w-0 space-y-3 lg:sticky lg:top-4' : 'min-w-0 space-y-5'}>
            <section aria-labelledby="widget-preview" className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h2 id="widget-preview" className="text-lg font-bold">Live preview</h2>
                <div className="flex flex-wrap items-end gap-2">
                  {dashboard?.previewControls}
                  <button type="button" onClick={() => setPreviewVersion((version) => version + 1)}
                    className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold hover:bg-slate-50">Reset preview</button>
                </div>
              </div>
              {previewHint && <p className="mb-3 text-sm text-slate-600">{previewHint}</p>}
              <iframe key={previewVersion} title={title + ' preview'}
                sandbox={previewAllowsPopups ? 'allow-scripts allow-popups allow-popups-to-escape-sandbox' : 'allow-scripts'} srcDoc={preview}
                className="block h-80 w-full rounded-xl border border-slate-200 bg-slate-50" style={{ height: previewHeight, width: previewWidth, maxWidth: '100%', marginInline: 'auto' }} />
            </section>
            {dashboard ? <div className="space-y-2">
              {feedback}
              <details ref={codeDetails} className="rounded-xl border border-slate-200 bg-white px-4 py-3">
                <summary className="cursor-pointer text-sm font-semibold">Embed code</summary>
                <p className="mt-2 text-sm text-slate-600">
                  {embed ? 'Paste into a custom HTML block that supports JavaScript.' : (emptyEmbedHint ?? 'Add a logo to generate your embed.')}
                </p>
                {embed && code}
              </details>
            </div> : <section aria-labelledby="widget-embed" className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6">
              <h2 id="widget-embed" className="text-lg font-bold">Embed code</h2>
              <p className="mt-1 text-sm text-slate-600">
                {embed ? 'Paste into a custom HTML block that supports JavaScript.' : (emptyEmbedHint ?? 'Fix the settings to generate your embed.')}
              </p>
              {embed && <div className="mt-3">{copyButton}{code}</div>}
              <div className="mt-2">{feedback}</div>
            </section>}
          </div>
        </div>
      </div>
    </main>
  );
}
