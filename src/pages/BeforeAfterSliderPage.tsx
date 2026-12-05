import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { createBeforeAfterBackup, parseBeforeAfterBackup } from './beforeAfterBackup';
import { beforeAfterDrafts, comparisonImageSizeLimit, comparisonImageTypes, comparisonLabelLimit } from './beforeAfterDrafts';
import type { BeforeAfterDraft, ComparisonUpload } from './beforeAfterDrafts';
import {
  comparisonAspectRatios, comparisonOffsetLimit, comparisonRatio, comparisonRotationLimit, comparisonZoom, defaultComparisonFraming,
  isComparisonAspectRatio, isComparisonImageFit, isComparisonOffset, renderBeforeAfter,
} from './beforeAfterEmbed';
import type { ComparisonImage, ComparisonOrientation } from './beforeAfterEmbed';
import { alignmentOpacityMessage, alignmentPositionMessage, defaultAlignmentOpacity, renderBeforeAfterPreview } from './beforeAfterPreview';
import { copyImageDraftName, imageDraftNameLimit } from './imageDraftStore';
import type { ImageDraftInfo } from './imageDraftStore';

type ImageSide = 'before' | 'after';

interface UploadField {
  image?: ComparisonUpload;
  pending?: boolean;
  error?: string;
}

const fieldClass = 'w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-900';
const secondaryButtonClass = 'rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold hover:bg-slate-50 disabled:opacity-50';
const defaultLabels = { before: 'Before', after: 'After' };
const defaultPosition = 50;
const sides = [
  { id: 'before', label: 'Before', positionKey: 'beforePosition', zoomKey: 'beforeZoom', rotationKey: 'beforeRotation' },
  { id: 'after', label: 'After', positionKey: 'afterPosition', zoomKey: 'afterZoom', rotationKey: 'afterRotation' },
] as const;
const positionAxes = [
  { axis: 'x', label: 'horizontal', negative: 'left', positive: 'right' },
  { axis: 'y', label: 'vertical', negative: 'up', positive: 'down' },
] as const;

function sliderUrl(id?: string) {
  return id ? '/before-after-slider?draft=' + encodeURIComponent(id) : '/before-after-slider';
}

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
  const [params] = useSearchParams();
  const { key } = useLocation();
  const id = params.get('draft');
  return <BeforeAfterSliderEditor key={id ? 'draft:' + id : key} draftId={id} />;
}

function BeforeAfterSliderEditor({ draftId }: { draftId: string | null }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [uploads, setUploads] = useState<Record<ImageSide, UploadField>>({ before: {}, after: {} });
  const [labels, setLabels] = useState(defaultLabels);
  const [startPosition, setStartPosition] = useState(defaultPosition);
  const [orientation, setOrientation] = useState<ComparisonOrientation>('horizontal');
  const [framing, setFraming] = useState(defaultComparisonFraming);
  const [alignmentMode, setAlignmentMode] = useState(false);
  const [alignmentOpacity, setAlignmentOpacity] = useState(defaultAlignmentOpacity);
  const previewFrame = useRef<HTMLIFrameElement>(null);
  const [copyStatus, setCopyStatus] = useState('');
  const [drafts, setDrafts] = useState<ImageDraftInfo[]>([]);
  const [savedDraft, setSavedDraft] = useState<BeforeAfterDraft | null>(null);
  const [selectedId, setSelectedId] = useState(draftId ?? '');
  const [draftName, setDraftName] = useState('');
  const [draftStatus, setDraftStatus] = useState<string>(location.state?.draftNotice ?? '');
  const [loadingDraft, setLoadingDraft] = useState(Boolean(draftId));
  const [writingDraft, setWritingDraft] = useState(false);
  const [backupAction, setBackupAction] = useState<'import' | 'export' | null>(null);
  const [backupStatus, setBackupStatus] = useState('');
  const backupInput = useRef<HTMLInputElement>(null);
  const uploadVersion = useRef({ before: 0, after: 0 });
  const before = uploads.before.image;
  const after = uploads.after.image;
  const isUploading = Boolean(uploads.before.pending || uploads.after.pending);
  const draftBusy = isUploading || loadingDraft || writingDraft || backupAction !== null;
  const savedContent = savedDraft?.content;
  const savedLabels = savedContent?.labels ?? defaultLabels;
  const dirty = before !== savedContent?.before || after !== savedContent?.after ||
    labels.before !== savedLabels.before || labels.after !== savedLabels.after ||
    startPosition !== (savedContent?.startPosition ?? defaultPosition) ||
    orientation !== (savedContent?.orientation ?? 'horizontal') ||
    framing.aspectRatio !== (savedContent?.aspectRatio ?? defaultComparisonFraming.aspectRatio) ||
    framing.imageFit !== (savedContent?.imageFit ?? defaultComparisonFraming.imageFit) ||
    sides.some(({ positionKey, zoomKey, rotationKey }) => {
      const savedPosition = savedContent?.[positionKey] ?? defaultComparisonFraming[positionKey];
      return framing[positionKey].x !== savedPosition.x || framing[positionKey].y !== savedPosition.y ||
        framing[zoomKey] !== (savedContent?.[zoomKey] ?? defaultComparisonFraming[zoomKey]) ||
        framing[rotationKey] !== (savedContent?.[rotationKey] ?? defaultComparisonFraming[rotationKey]);
    }) ||
    draftName.trim() !== (savedDraft?.info.name ?? '');
  const embed = useMemo(() => before && after
    ? renderBeforeAfter(before, after, labels.before, labels.after, startPosition, orientation, framing)
    : '', [before, after, labels, startPosition, orientation, framing]);
  const preview = useMemo(() => renderBeforeAfterPreview(embed, alignmentMode ? framing.afterPosition : undefined),
    [embed, alignmentMode, framing.afterPosition]);
  const previewRatio = before ? comparisonRatio(before, framing.aspectRatio) : undefined;

  const syncAlignmentOpacity = useCallback(() => {
    if (alignmentMode) {
      // The sandboxed preview has an opaque origin. Only the opacity value is sent to its window.
      previewFrame.current?.contentWindow?.postMessage({ type: alignmentOpacityMessage, value: alignmentOpacity }, '*');
    }
  }, [alignmentMode, alignmentOpacity]);

  useEffect(syncAlignmentOpacity, [syncAlignmentOpacity]);

  useEffect(() => {
    if (!alignmentMode) return;
    function receivePosition(event: MessageEvent) {
      const previewWindow = previewFrame.current?.contentWindow;
      if (!previewWindow || event.source !== previewWindow || event.data?.type !== alignmentPositionMessage) return;
      const x = event.data.value?.x;
      const y = event.data.value?.y;
      if (!isComparisonOffset(x) || !isComparisonOffset(y)) return;
      setFraming((current) => ({ ...current, afterPosition: { x, y } }));
      setCopyStatus('');
      setDraftStatus('');
    }
    window.addEventListener('message', receivePosition);
    return () => window.removeEventListener('message', receivePosition);
  }, [alignmentMode]);

  useEffect(() => {
    let current = true;
    beforeAfterDrafts.list().then((entries) => {
      if (current) setDrafts(entries);
    }).catch(() => {
      if (current) setDraftStatus((status) => status || 'Saved drafts are unavailable in this browser.');
    });
    if (draftId) {
      beforeAfterDrafts.read(draftId).then((draft) => {
        if (!current) return;
        if (!draft) {
          setDraftStatus('This draft could not be found in this browser.');
          return;
        }
        setSavedDraft(draft);
        setDraftName(draft.info.name);
        setUploads({ before: { image: draft.content.before }, after: { image: draft.content.after } });
        setLabels(draft.content.labels);
        setStartPosition(draft.content.startPosition);
        setOrientation(draft.content.orientation ?? 'horizontal');
        setFraming({
          aspectRatio: draft.content.aspectRatio ?? defaultComparisonFraming.aspectRatio,
          imageFit: draft.content.imageFit ?? defaultComparisonFraming.imageFit,
          beforePosition: draft.content.beforePosition ?? defaultComparisonFraming.beforePosition,
          afterPosition: draft.content.afterPosition ?? defaultComparisonFraming.afterPosition,
          beforeZoom: draft.content.beforeZoom ?? defaultComparisonFraming.beforeZoom,
          afterZoom: draft.content.afterZoom ?? defaultComparisonFraming.afterZoom,
          beforeRotation: draft.content.beforeRotation ?? defaultComparisonFraming.beforeRotation,
          afterRotation: draft.content.afterRotation ?? defaultComparisonFraming.afterRotation,
        });
      }).catch(() => {
        if (current) setDraftStatus('Could not open the draft. Check that browser storage is available.');
      }).finally(() => {
        if (current) setLoadingDraft(false);
      });
    }
    return () => { current = false; };
  }, [draftId]);

  function openDraft(id?: string) {
    if (dirty && !window.confirm('Leave this draft without saving your changes?')) return;
    navigate(sliderUrl(id), { replace: !id && !draftId });
  }

  function clearEditorFeedback() {
    setCopyStatus('');
    setDraftStatus('');
  }

  function swapImages() {
    setUploads((current) => ({
      before: { image: current.after.image },
      after: { image: current.before.image },
    }));
    setLabels((current) => ({ before: current.after, after: current.before }));
    setFraming((current) => ({
      ...current,
      beforePosition: current.afterPosition,
      afterPosition: current.beforePosition,
      beforeZoom: current.afterZoom,
      afterZoom: current.beforeZoom,
      beforeRotation: current.afterRotation,
      afterRotation: current.beforeRotation,
    }));
    setCopyStatus('');
    setDraftStatus('Images swapped.');
  }

  async function writeDraft(action: 'save' | 'rename' | 'duplicate') {
    if (draftBusy) return;
    const name = draftName.trim();
    if (!name && action !== 'duplicate') {
      setDraftStatus('Enter a name for this draft.');
      return;
    }
    setWritingDraft(true);
    setDraftStatus('');
    const content = { before, after, labels, startPosition, orientation, ...framing };
    try {
      if (action === 'duplicate' && savedDraft) {
        const entries = await beforeAfterDrafts.list();
        const copy = await beforeAfterDrafts.save(copyImageDraftName(name || savedDraft.info.name, entries), content);
        navigate(sliderUrl(copy.id), { state: { draftNotice: 'Draft duplicated.' } });
        return;
      }
      if (action === 'rename' && savedDraft) {
        const info = await beforeAfterDrafts.rename(savedDraft.info.id, name);
        setSavedDraft({ ...savedDraft, info });
        setDraftName(info.name);
        setDrafts((entries) => [info, ...entries.filter((entry) => entry.id !== info.id)]);
        setDraftStatus('Draft renamed.');
        return;
      }
      if (action !== 'save') return;
      const info = await beforeAfterDrafts.save(name, content, savedDraft?.info.id);
      if (!savedDraft) {
        navigate(sliderUrl(info.id), { replace: true, state: { draftNotice: 'Draft saved.' } });
        return;
      }
      setSavedDraft({ info, content });
      setDraftName(info.name);
      setDrafts((entries) => [info, ...entries.filter((entry) => entry.id !== info.id)]);
      setDraftStatus('Draft saved.');
    } catch {
      setDraftStatus(`Could not ${action} the draft. Check that browser storage is available and has room for your images.`);
    } finally {
      setWritingDraft(false);
    }
  }

  function saveDraft(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void writeDraft('save');
  }

  async function exportBackup() {
    if (draftBusy) return;
    setBackupAction('export');
    setBackupStatus('');
    try {
      const saved = await beforeAfterDrafts.readAll();
      if (!saved.length) {
        setBackupStatus('There are no saved drafts to export.');
        return;
      }
      const url = URL.createObjectURL(new Blob([createBeforeAfterBackup(saved)], { type: 'application/json' }));
      const download = document.createElement('a');
      download.href = url;
      download.download = 'before-after-slider-drafts-' + new Date().toISOString().slice(0, 10) + '.json';
      document.body.appendChild(download);
      try {
        download.click();
        setBackupStatus('Backup downloaded.');
      } finally {
        download.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      }
    } catch {
      setBackupStatus('Could not export the saved drafts. Try reopening the builder.');
    } finally {
      setBackupAction(null);
    }
  }

  async function importBackup(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    if (!file || draftBusy) return;
    setBackupAction('import');
    setBackupStatus('');
    try {
      const contents = await file.text().catch(() => { throw new Error('Could not read the backup file.'); });
      const saved = parseBeforeAfterBackup(contents);
      if (!saved.length) {
        setBackupStatus('This backup contains no drafts.');
        return;
      }
      const { imported, skipped } = await beforeAfterDrafts.restore(saved).catch(() => {
        throw new Error('Could not import the backup. Check browser storage and available space. No drafts were imported.');
      });
      const summary = `Imported ${imported} ${imported === 1 ? 'draft' : 'drafts'}.` +
        (skipped ? ` Skipped ${skipped} already saved in this browser.` : '');
      setBackupStatus(summary);
      await beforeAfterDrafts.list().then(setDrafts, () => {
        setBackupStatus(summary + ' Reload the builder to refresh the list.');
      });
    } catch (error) {
      setBackupStatus(error instanceof Error ? error.message : 'Could not import the backup.');
    } finally {
      setBackupAction(null);
    }
  }

  async function uploadImage(side: ImageSide, file: File) {
    const version = ++uploadVersion.current[side];
    const update = (fields: UploadField) => {
      setUploads((current) => ({ ...current, [side]: { ...current[side], ...fields } }));
    };
    const error = !comparisonImageTypes.includes(file.type) ? 'Choose a JPG, PNG, or WebP image.'
      : file.size > comparisonImageSizeLimit ? 'Choose an image that is 5 MB or smaller.' : '';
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
            aria-labelledby="comparison-settings">
            <section className="mb-5 grid gap-3 border-b border-slate-200 pb-5" aria-labelledby="comparison-drafts">
              <h2 id="comparison-drafts" className="text-lg font-bold">Saved drafts</h2>
              <p className="text-sm text-slate-600">Drafts and uploaded images are saved in this browser.</p>
              <div className="flex flex-wrap items-end gap-2">
                {drafts.length > 0 && (
                  <>
                    <div className="min-w-40 flex-1">
                      <label htmlFor="comparison-draft-list" className="mb-1.5 block text-sm font-semibold">Saved sliders</label>
                      <select id="comparison-draft-list" className={fieldClass} value={selectedId} disabled={draftBusy}
                        onChange={(event) => setSelectedId(event.target.value)}>
                        <option value="">Choose a draft</option>
                        {drafts.map((draft) => <option key={draft.id} value={draft.id}>{draft.name}</option>)}
                      </select>
                    </div>
                    <button type="button" className={secondaryButtonClass}
                      disabled={draftBusy || !selectedId || selectedId === savedDraft?.info.id}
                      onClick={() => openDraft(selectedId)}>Open draft</button>
                  </>
                )}
                <button type="button" className={secondaryButtonClass} disabled={draftBusy || (!draftId && !dirty)}
                  onClick={() => openDraft()}>New draft</button>
              </div>
              <form className="grid gap-2" onSubmit={saveDraft}>
                <label htmlFor="comparison-draft-name" className="text-sm font-semibold">Draft name</label>
                <input id="comparison-draft-name" className={fieldClass} value={draftName}
                  maxLength={imageDraftNameLimit} disabled={draftBusy}
                  onChange={(event) => { setDraftName(event.target.value); setDraftStatus(''); }} />
                <div className="flex flex-wrap gap-2">
                  <button type="submit" disabled={draftBusy}
                    className="rounded-lg bg-slate-900 px-3 py-2 text-sm font-semibold text-white hover:bg-slate-700 disabled:opacity-50">
                    Save draft
                  </button>
                  {savedDraft && (
                    <>
                      <button type="button" className={secondaryButtonClass}
                        disabled={draftBusy || !draftName.trim() || draftName.trim() === savedDraft.info.name}
                        onClick={() => void writeDraft('rename')}>Rename</button>
                      <button type="button" className={secondaryButtonClass} disabled={draftBusy}
                        onClick={() => void writeDraft('duplicate')}>Duplicate</button>
                    </>
                  )}
                </div>
              </form>
              <div role="status" className="text-sm text-slate-600 empty:hidden">
                {loadingDraft ? 'Opening draft…' : draftStatus}
                {savedDraft && dirty && <p>Unsaved changes</p>}
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="button" className={secondaryButtonClass} disabled={draftBusy || !drafts.length}
                  onClick={() => void exportBackup()}>Export JSON</button>
                <button type="button" className={secondaryButtonClass} disabled={draftBusy}
                  onClick={() => backupInput.current?.click()}>Import JSON</button>
                <input ref={backupInput} type="file" accept=".json,application/json" aria-label="Before and After Slider backup file"
                  hidden onChange={(event) => void importBackup(event)} />
              </div>
              <p role="status" className="text-sm text-slate-600 empty:hidden">
                {backupAction === 'export' ? 'Preparing backup…' : backupAction === 'import' ? 'Importing backup…' : backupStatus}
              </p>
            </section>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 id="comparison-settings" className="text-lg font-bold">Slider settings</h2>
              <button type="button" className={secondaryButtonClass} disabled={draftBusy || (!before && !after)}
                onClick={swapImages}>Swap images</button>
            </div>
            <fieldset className="min-w-0" disabled={loadingDraft || writingDraft} onChange={clearEditorFeedback}>
              <p id="comparison-upload-help" className="mt-1 text-sm text-slate-600">
                Choose JPG, PNG, or WebP images up to 5 MB each. Use matching dimensions and framing for the best alignment.
              </p>

              <p className="mt-2 text-sm text-slate-600">
                Move, zoom, or rotate each image to line up details. This can expose the background or crop the image.
              </p>

              {sides.map(({ id, label, positionKey, zoomKey, rotationKey }) => {
                const { image, error, pending } = uploads[id];
                const zoom = framing[zoomKey];
                const rotation = framing[rotationKey];
                const rotationText = rotation === 0 ? '0 degrees' :
                  `${Math.abs(rotation)} degrees ${rotation < 0 ? 'counterclockwise' : 'clockwise'}`;
                return (
                  <div key={id} className="mt-5 space-y-2">
                    <label htmlFor={`comparison-${id}-image`} className="block text-sm font-semibold">{label} image</label>
                    <input id={`comparison-${id}-image`} className="block w-full min-w-0 text-sm text-slate-700"
                      type="file" accept={comparisonImageTypes.join(',')} aria-invalid={Boolean(error)}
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
                    <input id={`comparison-${id}-label`} className={fieldClass} value={labels[id]} maxLength={comparisonLabelLimit}
                      placeholder="Leave blank to hide"
                      onChange={(event) => setLabels({ ...labels, [id]: event.target.value })} />
                    <fieldset className="grid grid-cols-2 gap-3 pt-1">
                      <legend className="text-sm font-semibold">{label} image alignment</legend>
                      {positionAxes.map(({ axis, label: axisLabel, negative, positive }) => {
                        const value = framing[positionKey][axis];
                        const valueText = value === 0 ? 'Centered' : `${Math.abs(value)}% ${value < 0 ? negative : positive}`;
                        const fieldId = `comparison-${id}-${axis}`;
                        return (
                          <div key={axis} className="min-w-0">
                            <label htmlFor={fieldId} className="block text-sm capitalize">
                              <span className="sr-only">{label} </span>{axisLabel}<span className="sr-only"> position</span>
                            </label>
                            <input id={fieldId} className="block w-full accent-blue-700" type="range"
                              min={-comparisonOffsetLimit} max={comparisonOffsetLimit} step={1}
                              value={value} aria-valuetext={valueText}
                              onChange={(event) => {
                                const offset = Number(event.target.value);
                                setFraming((current) => ({
                                  ...current, [positionKey]: { ...current[positionKey], [axis]: offset },
                                }));
                              }} />
                            <span aria-hidden="true" className="block text-sm text-slate-600">{valueText}</span>
                          </div>
                        );
                      })}
                      <div className="min-w-0">
                        <div className="flex justify-between gap-3 text-sm">
                          <label htmlFor={`comparison-${id}-zoom`} className="capitalize">
                            <span className="sr-only">{label} image </span>zoom
                          </label>
                          <span aria-hidden="true" className="text-slate-600">{zoom}%</span>
                        </div>
                        <input id={`comparison-${id}-zoom`} className="block w-full accent-blue-700" type="range"
                          min={comparisonZoom.min} max={comparisonZoom.max} step={1} value={zoom} aria-valuetext={`${zoom}%`}
                          onChange={(event) => {
                            const value = Number(event.target.value);
                            setFraming((current) => ({ ...current, [zoomKey]: value }));
                          }} />
                      </div>
                      <div className="min-w-0">
                        <div className="flex justify-between gap-2 text-sm">
                          <label htmlFor={`comparison-${id}-rotation`} className="capitalize">
                            <span className="sr-only">{label} image </span>rotation
                          </label>
                          <span aria-hidden="true" className="text-slate-600">{rotation}°</span>
                        </div>
                        <input id={`comparison-${id}-rotation`} className="block w-full accent-blue-700" type="range"
                          min={-comparisonRotationLimit} max={comparisonRotationLimit} step={1}
                          value={rotation} aria-valuetext={rotationText}
                          onChange={(event) => {
                            const value = Number(event.target.value);
                            setFraming((current) => ({ ...current, [rotationKey]: value }));
                          }} />
                      </div>
                      <button type="button" className={secondaryButtonClass + ' col-span-2 justify-self-start'}
                        aria-label={`Reset alignment for ${label} image`}
                        onClick={() => {
                          setFraming((current) => ({
                            ...current,
                            [positionKey]: defaultComparisonFraming[positionKey],
                            [zoomKey]: defaultComparisonFraming[zoomKey],
                            [rotationKey]: defaultComparisonFraming[rotationKey],
                          }));
                          clearEditorFeedback();
                        }}>
                        Reset alignment
                      </button>
                    </fieldset>
                  </div>
                );
              })}

              <div className="mt-5">
                <label htmlFor="comparison-orientation" className="mb-1.5 block text-sm font-semibold">Slider direction</label>
                <select id="comparison-orientation" className={fieldClass} value={orientation}
                  onChange={(event) => setOrientation(event.target.value === 'vertical' ? 'vertical' : 'horizontal')}>
                  <option value="horizontal">Horizontal (left to right)</option>
                  <option value="vertical">Vertical (top to bottom)</option>
                </select>
              </div>

              <div className="mt-5">
                <label htmlFor="comparison-aspect-ratio" className="mb-1.5 block text-sm font-semibold">Aspect ratio</label>
                <select id="comparison-aspect-ratio" className={fieldClass} value={framing.aspectRatio}
                  onChange={(event) => {
                    const aspectRatio = event.target.value;
                    if (isComparisonAspectRatio(aspectRatio)) setFraming((current) => ({ ...current, aspectRatio }));
                  }}>
                  {Object.keys(comparisonAspectRatios).map((ratio) => (
                    <option key={ratio} value={ratio}>{ratio === 'auto' ? 'Auto (based on Before image)' : ratio}</option>
                  ))}
                </select>
              </div>

              <div className="mt-5">
                <label htmlFor="comparison-image-fit" className="mb-1.5 block text-sm font-semibold">Image fit</label>
                <select id="comparison-image-fit" className={fieldClass} value={framing.imageFit}
                  onChange={(event) => {
                    const imageFit = event.target.value;
                    if (isComparisonImageFit(imageFit)) setFraming((current) => ({ ...current, imageFit }));
                  }}>
                  <option value="cover">Cover (fill and crop)</option>
                  <option value="contain">Contain (show full image)</option>
                </select>
              </div>

              <div className="mt-5">
                <div className="flex justify-between gap-3 text-sm font-semibold">
                  <label htmlFor="comparison-start">Starting position</label>
                  <span aria-hidden="true">{startPosition}%</span>
                </div>
                <input id="comparison-start" className="mt-2 w-full accent-blue-700" type="range" min={0} max={100}
                  value={startPosition} aria-valuetext={`${startPosition}% before`}
                  onChange={(event) => setStartPosition(Number(event.target.value))} />
              </div>
            </fieldset>
          </section>

          <div className={`min-w-0 space-y-6${alignmentMode ? ' lg:sticky lg:top-4' : ''}`}>
            <section className="rounded-2xl border border-slate-200 bg-slate-100 p-4 sm:p-6" aria-labelledby="comparison-preview">
              <h2 id="comparison-preview" className="text-lg font-bold">Live preview</h2>
              {preview ? (
                <>
                  <div className="mb-3 mt-3 flex flex-wrap gap-2" role="group" aria-label="Preview mode">
                    <button type="button" className={secondaryButtonClass + ' aria-pressed:border-blue-700 aria-pressed:bg-blue-50'}
                      aria-pressed={!alignmentMode} onClick={() => setAlignmentMode(false)}>Compare</button>
                    <button type="button" className={secondaryButtonClass + ' aria-pressed:border-blue-700 aria-pressed:bg-blue-50'}
                      aria-pressed={alignmentMode} onClick={() => setAlignmentMode(true)}>Alignment mode</button>
                  </div>
                  {alignmentMode ? (
                    <>
                      <p className="mb-3 text-sm text-slate-600">Drag the After image to line it up. Use the position sliders for fine adjustments.</p>
                      <div className="mb-4 max-w-sm">
                        <div className="flex justify-between gap-3 text-sm font-semibold">
                          <label htmlFor="comparison-overlay-opacity">After image opacity</label>
                          <span aria-hidden="true">{alignmentOpacity}%</span>
                        </div>
                        <input id="comparison-overlay-opacity" className="mt-2 block w-full accent-blue-700"
                          type="range" min={0} max={100} value={alignmentOpacity} aria-valuetext={`${alignmentOpacity}%`}
                          onChange={(event) => setAlignmentOpacity(Number(event.target.value))} />
                      </div>
                    </>
                  ) : <p className="mb-4 text-sm text-slate-600">Drag the divider or use the arrow keys to compare.</p>}
                  <iframe ref={previewFrame} onLoad={syncAlignmentOpacity}
                    title="Before and After Slider preview" sandbox="allow-scripts" srcDoc={preview}
                    className="mx-auto block w-full rounded-lg border-0"
                    style={{ aspectRatio: previewRatio, maxWidth: alignmentMode ? `calc(58vh * ${previewRatio})` : undefined }} />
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
