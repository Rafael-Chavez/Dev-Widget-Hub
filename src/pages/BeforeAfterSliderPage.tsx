import { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { comparisonRatio, renderBeforeAfter } from './beforeAfterEmbed';
import type { ComparisonImage } from './beforeAfterEmbed';

type ImageSide = 'before' | 'after';

interface UploadField {
  image?: ComparisonImage & { name: string };
  pending?: boolean;
  error?: string;
}

const imageTypes = ['image/jpeg', 'image/png', 'image/webp'];
const imageSizeLimit = 5 * 1024 * 1024;
const fieldClass = 'w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-900';
const sides = [{ id: 'before', label: 'Before' }, { id: 'after', label: 'After' }] as const;

function readImage(file: File): Promise<ComparisonImage> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => {
      const src = reader.result;
      if (typeof src !== 'string') {
        reject();
        return;
      }
      const image = new Image();
      image.onerror = reject;
      image.onload = () => resolve({ src, width: image.naturalWidth, height: image.naturalHeight });
      image.src = src;
    };
    reader.readAsDataURL(file);
  });
}

export default function BeforeAfterSliderPage() {
  const [uploads, setUploads] = useState<Record<ImageSide, UploadField>>({ before: {}, after: {} });
  const [labels, setLabels] = useState({ before: 'Before', after: 'After' });
  const [startPosition, setStartPosition] = useState(50);
  const [copyStatus, setCopyStatus] = useState('');
  const uploadVersion = useRef({ before: 0, after: 0 });
  const before = uploads.before.image;
  const after = uploads.after.image;
  const isUploading = Boolean(uploads.before.pending || uploads.after.pending);
  const embed = useMemo(() => before && after
    ? renderBeforeAfter(before, after, labels.before, labels.after, startPosition)
    : '', [before, after, labels, startPosition]);
  const preview = useMemo(() => embed
    ? '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><body style="margin:0">' + embed
    : '', [embed]);

  async function uploadImage(side: ImageSide, file: File) {
    const version = ++uploadVersion.current[side];
    const update = (fields: UploadField) => {
      setUploads((current) => ({ ...current, [side]: { ...current[side], ...fields } }));
    };
    const error = !imageTypes.includes(file.type) ? 'Choose a JPG, PNG, or WebP image.'
      : file.size > imageSizeLimit ? 'Choose an image that is 5 MB or smaller.' : '';
    if (error) {
      update({ pending: false, error });
      return;
    }

    update({ pending: true, error: '' });
    try {
      const image = await readImage(file);
      if (uploadVersion.current[side] === version) {
        update({ image: { ...image, name: file.name }, pending: false });
      }
    } catch {
      if (uploadVersion.current[side] === version) {
        update({ pending: false, error: 'This image could not be opened. Try a different file.' });
      }
    }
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
        <Link to="/" className="text-sm font-semibold text-blue-800 hover:underline">&larr; Widget library</Link>
        <h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">Before &amp; After Slider</h1>
        <p className="mt-2 text-slate-600">Let visitors drag a divider to compare two images.</p>

        <div className="mt-8 grid items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
          <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6"
            aria-labelledby="comparison-settings" onChange={() => setCopyStatus('')}>
            <h2 id="comparison-settings" className="text-lg font-bold">Slider settings</h2>
            <p id="comparison-upload-help" className="mt-1 text-sm text-slate-600">
              Choose JPG, PNG, or WebP images up to 5 MB each. Use matching dimensions and framing for the best alignment.
            </p>

            {sides.map(({ id, label }) => {
              const { image, error, pending } = uploads[id];
              return (
                <div key={id} className="mt-5 space-y-2">
                  <label htmlFor={`comparison-${id}-image`} className="block text-sm font-semibold">{label} image</label>
                  <input id={`comparison-${id}-image`} className="block w-full min-w-0 text-sm text-slate-700"
                    type="file" accept={imageTypes.join(',')} aria-invalid={Boolean(error)}
                    aria-describedby={`comparison-upload-help comparison-${id}-status`}
                    onChange={(event) => {
                      const file = event.currentTarget.files?.[0];
                      if (file) void uploadImage(id, file);
                      event.currentTarget.value = '';
                    }} />
                  <p id={`comparison-${id}-status`} role="status" className="break-all text-sm text-slate-600 empty:hidden">
                    {pending ? 'Opening image…' : image?.name}
                  </p>
                  {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
                  <label htmlFor={`comparison-${id}-label`} className="block text-sm font-semibold">{label} label</label>
                  <input id={`comparison-${id}-label`} className={fieldClass} value={labels[id]} maxLength={60}
                    placeholder="Leave blank to hide"
                    onChange={(event) => setLabels({ ...labels, [id]: event.target.value })} />
                </div>
              );
            })}

            <div className="mt-5">
              <div className="flex justify-between gap-3 text-sm font-semibold">
                <label htmlFor="comparison-start">Starting position</label>
                <span aria-hidden="true">{startPosition}%</span>
              </div>
              <input id="comparison-start" className="mt-2 w-full accent-blue-700" type="range" min={0} max={100}
                value={startPosition} aria-valuetext={`${startPosition}% before`}
                onChange={(event) => setStartPosition(Number(event.target.value))} />
            </div>
          </section>

          <div className="min-w-0 space-y-6">
            <section className="rounded-2xl border border-slate-200 bg-slate-100 p-4 sm:p-6" aria-labelledby="comparison-preview">
              <h2 id="comparison-preview" className="text-lg font-bold">Live preview</h2>
              {before && preview ? (
                <>
                  <p className="mb-4 mt-1 text-sm text-slate-600">Drag the divider or use the arrow keys to compare.</p>
                  <iframe title="Before and After Slider preview" sandbox="allow-scripts" srcDoc={preview}
                    className="block w-full rounded-lg border-0" style={{ aspectRatio: comparisonRatio(before) }} />
                </>
              ) : (
                <div className="mt-4 grid min-h-52 place-items-center rounded-lg border border-dashed border-slate-300 bg-white px-5 text-center text-sm text-slate-600">
                  {before || after ? `Upload the ${before ? 'after' : 'before'} image to compare.` : 'Upload both images to preview your slider.'}
                </div>
              )}
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6" aria-labelledby="comparison-embed">
              <h2 id="comparison-embed" className="text-lg font-bold">Embed code</h2>
              <p className="mt-1 text-sm text-slate-600">
                {embed ? 'Paste the code into a custom HTML block that supports JavaScript. The images are included.' :
                  'Upload both images to generate your embed code.'}
              </p>
              {embed && (
                <>
                  <button type="button" onClick={copyEmbed} disabled={isUploading}
                    className="mt-4 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700 disabled:opacity-50">
                    Copy embed code
                  </button>
                  <textarea aria-label="Generated embed code" readOnly value={embed} rows={6} wrap="off"
                    className="mt-4 block w-full rounded-lg bg-slate-900 p-3 font-mono text-xs text-slate-100"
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
