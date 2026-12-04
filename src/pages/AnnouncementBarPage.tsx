import { useEffect, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { announcementUrl, renderAnnouncementBar } from './announcementBarEmbed';
import type { AnnouncementSettings } from './announcementBarEmbed';
import { campaignInstant, campaignTimeZones, localCampaignTimeZone, resolveCampaignSchedule } from './popupSchedule';
import {
  announcementDraftNameLimit, announcementDraftUrl, copyAnnouncementDraftName, createAnnouncementBarId,
  listAnnouncementDrafts, readAnnouncementDraft, writeAnnouncementDraft,
} from './announcementBarDrafts';

const templates = [
  { name: 'Sale Promo', message: 'Flash sale: 50% off sitewide with code SUMMER50', color: '#9a3412', action: 'Shop now', icon: '🔥' },
  { name: 'Free Shipping', message: 'Free shipping on orders over $50', color: '#166534', action: 'Shop now', icon: '🚚' },
  { name: 'New Arrival', message: 'Our latest collection just dropped', color: '#6b21a8', action: 'Explore now', icon: '✨' },
  { name: 'Countdown', message: 'Flash sale ends soon', color: '#b91c1c', action: 'Shop now', icon: null },
];

function tomorrow() {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()].map((part) => String(part).padStart(2, '0')).join('-');
}

function initialSettings(): AnnouncementSettings {
  return {
    message: templates[0].message, actionButtonText: templates[0].action, actionUrl: '', actionType: 'button',
    showCloseButton: true, rememberDismissal: true, position: 'top',
    bgType: 'solid', bgColor: templates[0].color, bgGradientStart: templates[0].color, bgGradientEnd: '#991b1b',
    bgImageUrl: '', textColor: '#ffffff', buttonBgColor: '#ffffff', buttonTextColor: templates[0].color,
    formDestination: '', formPlaceholder: 'Enter your email', formButtonText: 'Sign up',
    visualElement: 'icon', visualIcon: templates[0].icon || '', visualBadgeText: 'New', visualImageUrl: '',
    countdownDate: tomorrow(), displaySchedule: 'always', scheduleDays: 7,
    campaignStart: '', campaignEnd: '', campaignTimeZone: localCampaignTimeZone(),
  };
}

const inputClass = 'block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-normal text-slate-900';
const panelClass = 'min-w-0 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6';
const draftButtonClass = 'rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold hover:bg-slate-50 disabled:opacity-50';

function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="grid gap-1.5 text-sm font-semibold">{label}{children}</label>;
}

const demoContent = '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head>' +
  '<body style="margin:0;background:#f8fafc"><main style="padding:76px 20px;max-width:620px;margin:auto">' +
  '<p data-preview-campaign-status role="status" hidden style="color:#334155;font:600 14px/1.4 system-ui;margin:0 0 16px"></p>' +
  '<div aria-hidden="true">' +
  '<div style="width:45%;height:16px;border-radius:6px;background:#cbd5e1;margin-bottom:14px"></div>' +
  '<div style="width:70%;height:8px;border-radius:4px;background:#e2e8f0;margin-bottom:20px"></div>' +
  '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px">' +
  '<div style="height:70px;border-radius:8px;background:#e2e8f0"></div>'.repeat(3) + '</div></div></main>';

export default function AnnouncementBarPage() {
  const [params] = useSearchParams();
  const { key } = useLocation();
  const id = params.get('draft');
  return <AnnouncementBarEditor key={id ?? key} draftId={id} />;
}

function AnnouncementBarEditor({ draftId }: { draftId: string | null }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [defaults] = useState(initialSettings);
  const [savedDraft, setSavedDraft] = useState(() => draftId ? readAnnouncementDraft(draftId, defaults) : null);
  const [savedList, setSavedList] = useState(() => listAnnouncementDrafts(defaults));
  const [selectedDraftId, setSelectedDraftId] = useState(savedDraft?.id ?? '');
  const [draftName, setDraftName] = useState(savedDraft?.name ?? '');
  const [draftStatus, setDraftStatus] = useState<string>(location.state?.draftNotice ??
    (draftId && !savedDraft ? 'This draft is unavailable in this browser.' : ''));
  const [settings, setSettings] = useState(savedDraft?.settings ?? defaults);
  const [barId] = useState(() => savedDraft?.id ?? createAnnouncementBarId());
  const [templateName, setTemplateName] = useState(savedDraft?.templateName ?? templates[0].name);
  const [device, setDevice] = useState<'desktop' | 'mobile'>('desktop');
  const [previewVersion, setPreviewVersion] = useState(0);
  const [previewDate, setPreviewDate] = useState('');
  const [timeZones] = useState(campaignTimeZones);
  const [copyStatus, setCopyStatus] = useState('');
  const savedSettings = savedDraft?.settings ?? defaults;
  const dirty = Object.keys(settings).some((key) => {
    const field = key as keyof AnnouncementSettings;
    return settings[field] !== savedSettings[field];
  }) || templateName !== (savedDraft?.templateName ?? templates[0].name) ||
    draftName.trim() !== (savedDraft?.name ?? '');

  useEffect(() => {
    const refresh = () => setSavedList(listAnnouncementDrafts(defaults));
    window.addEventListener('storage', refresh);
    return () => window.removeEventListener('storage', refresh);
  }, [defaults]);

  function openDraft(id?: string) {
    if (dirty && !window.confirm('Leave this draft without saving your changes?')) return;
    navigate(id ? announcementDraftUrl(id) : '/announcement-bar', { replace: !id && !draftId });
  }

  function saveDraft(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draftName.trim()) {
      setDraftStatus('Enter a name for this draft.');
      return;
    }
    try {
      const draft = writeAnnouncementDraft({ id: barId, name: draftName, settings, templateName });
      if (!savedDraft) {
        navigate(announcementDraftUrl(draft.id), { replace: true, state: { draftNotice: 'Draft saved.' } });
        return;
      }
      setSavedDraft(draft);
      setDraftName(draft.name);
      setSavedList(listAnnouncementDrafts(defaults));
      setDraftStatus('Draft saved.');
    } catch {
      setDraftStatus('Could not save the draft. Check that browser storage is available.');
    }
  }

  function renameDraft() {
    if (!savedDraft || !draftName.trim()) return;
    const latest = readAnnouncementDraft(savedDraft.id, defaults);
    if (!latest) {
      setDraftStatus('This draft is unavailable in this browser.');
      return;
    }
    try {
      const renamed = writeAnnouncementDraft({ ...latest, name: draftName });
      setSavedDraft({ ...savedDraft, name: renamed.name, updatedAt: renamed.updatedAt });
      setDraftName(renamed.name);
      setSavedList(listAnnouncementDrafts(defaults));
      setDraftStatus('Draft renamed.');
    } catch {
      setDraftStatus('Could not rename the draft. Check that browser storage is available.');
    }
  }

  function duplicateDraft() {
    if (!savedDraft) return;
    try {
      const name = copyAnnouncementDraftName(draftName.trim() || savedDraft.name, listAnnouncementDrafts(defaults));
      const copy = writeAnnouncementDraft({ id: createAnnouncementBarId(), name, settings, templateName });
      navigate(announcementDraftUrl(copy.id), { state: { draftNotice: 'Draft duplicated.' } });
    } catch {
      setDraftStatus('Could not duplicate the draft. Check that browser storage is available.');
    }
  }

  function update<Key extends keyof AnnouncementSettings>(key: Key, value: AnnouncementSettings[Key]) {
    setSettings((current) => ({ ...current, [key]: value }));
    setDraftStatus('');
    setCopyStatus('');
  }

  function applyTemplate(template: typeof templates[number]) {
    setTemplateName(template.name);
    setSettings((current) => ({
      ...current,
      message: template.message, actionType: 'button', actionButtonText: template.action,
      bgType: 'solid', bgColor: template.color, textColor: '#ffffff',
      buttonBgColor: '#ffffff', buttonTextColor: template.color,
      visualElement: template.icon ? 'icon' : 'countdown', visualIcon: template.icon || '',
      countdownDate: tomorrow(),
    }));
    setPreviewVersion((version) => version + 1);
    setDraftStatus('');
    setCopyStatus('');
  }

  const isLinkAction = settings.actionType === 'link' || settings.actionType === 'button';
  const invalidAction = (isLinkAction && !announcementUrl(settings.actionUrl)) ||
    (settings.actionType === 'form' && !announcementUrl(settings.formDestination, true));
  const invalidCountdown = settings.visualElement === 'countdown' && !settings.countdownDate;
  const campaign = resolveCampaignSchedule(settings.campaignStart, settings.campaignEnd, settings.campaignTimeZone);
  const previewTime = previewDate ? campaignInstant(previewDate, settings.campaignTimeZone) : undefined;
  const canCopy = !invalidAction && !invalidCountdown && !campaign.error;
  const snippet = renderAnnouncementBar(settings, barId, campaign);
  const preview = demoContent + renderAnnouncementBar(settings, barId, campaign, true, previewTime) + '</body></html>';

  async function copySnippet() {
    try {
      await navigator.clipboard.writeText(snippet);
      setCopyStatus('Snippet copied.');
    } catch {
      setCopyStatus('Select and copy the snippet below.');
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-8 sm:py-12">
        <Link to="/" className="text-sm font-semibold text-blue-800 hover:underline">&larr; Widget library</Link>
        <h1 className="mt-4 text-3xl font-bold tracking-tight">Announcement Bar</h1>
        <p className="mt-2 text-slate-600">Put a promotion or update at the top or bottom of your site.</p>

        <div className="mt-8 grid items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
          <section className={panelClass} aria-labelledby="announcement-settings">
            <section className="mb-5 grid gap-3 border-b border-slate-200 pb-5" aria-labelledby="announcement-drafts">
              <h2 id="announcement-drafts" className="text-lg font-bold">Saved drafts</h2>
              <p className="text-sm text-slate-600">Drafts are saved in this browser.</p>
              <div className="flex flex-wrap items-end gap-2">
                {savedList.length > 0 && (
                  <>
                    <div className="min-w-40 flex-1">
                      <Field label="Saved announcement bars">
                        <select className={inputClass} value={selectedDraftId}
                          onChange={(event) => setSelectedDraftId(event.target.value)}>
                          <option value="">Choose a draft</option>
                          {savedList.map((draft) => <option key={draft.id} value={draft.id}>{draft.name}</option>)}
                        </select>
                      </Field>
                    </div>
                    <button type="button" className={draftButtonClass}
                      disabled={!selectedDraftId || selectedDraftId === savedDraft?.id}
                      onClick={() => openDraft(selectedDraftId)}>Open draft</button>
                  </>
                )}
                <button type="button" className={draftButtonClass} disabled={!draftId && !dirty}
                  onClick={() => openDraft()}>New draft</button>
              </div>
              <form className="grid gap-2" onSubmit={saveDraft}>
                <Field label="Draft name">
                  <input className={inputClass} value={draftName} maxLength={announcementDraftNameLimit}
                    onChange={(event) => { setDraftName(event.target.value); setDraftStatus(''); }} />
                </Field>
                <div className="flex flex-wrap gap-2">
                  <button type="submit" className="rounded-lg bg-slate-900 px-3 py-2 text-sm font-semibold text-white hover:bg-slate-700">
                    Save draft
                  </button>
                  {savedDraft && (
                    <>
                      <button type="button" className={draftButtonClass} onClick={renameDraft}
                        disabled={!draftName.trim() || draftName.trim() === savedDraft.name}>Rename</button>
                      <button type="button" className={draftButtonClass} onClick={duplicateDraft}>Duplicate</button>
                    </>
                  )}
                </div>
              </form>
              <p role="status" className="text-sm text-slate-600 empty:hidden">
                {draftStatus || (savedDraft && dirty ? 'Unsaved changes' : '')}
              </p>
            </section>
            <h2 id="announcement-settings" className="text-lg font-bold">Bar settings</h2>
            <div className="mt-4 grid gap-5">
              <fieldset>
                <legend className="text-sm font-semibold">Templates</legend>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  {templates.map((template) => (
                    <button key={template.name} type="button" aria-pressed={templateName === template.name}
                      onClick={() => applyTemplate(template)}
                      className="rounded-lg border border-slate-300 px-2 py-2 text-sm font-semibold hover:bg-slate-50 aria-pressed:border-blue-700 aria-pressed:bg-blue-50 aria-pressed:text-blue-900">
                      {template.name}
                    </button>
                  ))}
                </div>
              </fieldset>

              <Field label="Announcement text">
                <textarea className={inputClass} rows={3} value={settings.message} onChange={(event) => update('message', event.target.value)} />
              </Field>

              <Field label="Action">
                <select className={inputClass} value={settings.actionType} onChange={(event) => update('actionType', event.target.value as AnnouncementSettings['actionType'])}>
                  <option value="button">Primary button</option><option value="link">Secondary link</option>
                  <option value="form">Email signup</option><option value="none">No action</option>
                </select>
              </Field>
              {isLinkAction && (
                <>
                  <Field label="Action label"><input className={inputClass} value={settings.actionButtonText} onChange={(event) => update('actionButtonText', event.target.value)} /></Field>
                  <Field label="Destination link">
                    <input className={inputClass} value={settings.actionUrl} placeholder="https://example.com/sale or /sale"
                      aria-invalid={Boolean(settings.actionUrl.trim() && invalidAction)} aria-describedby="bar-action-help"
                      onChange={(event) => update('actionUrl', event.target.value)} />
                  </Field>
                  <p className="-mt-3 text-sm text-slate-600" id="bar-action-help">Use an HTTP or HTTPS link, or a path on your website.</p>
                </>
              )}
              {settings.actionType === 'form' && (
                <>
                  <Field label="Signup destination">
                    <input className={inputClass} type="url" value={settings.formDestination} placeholder="https://example.com/subscribe"
                      aria-invalid={Boolean(settings.formDestination.trim() && invalidAction)} aria-describedby="bar-form-help"
                      onChange={(event) => update('formDestination', event.target.value)} />
                  </Field>
                  <p className="-mt-3 text-sm text-slate-600" id="bar-form-help">Use an HTTPS endpoint that accepts a form POST with an email field. Your endpoint handles the response.</p>
                  <Field label="Email placeholder"><input className={inputClass} value={settings.formPlaceholder} onChange={(event) => update('formPlaceholder', event.target.value)} /></Field>
                  <Field label="Signup button label"><input className={inputClass} value={settings.formButtonText} onChange={(event) => update('formButtonText', event.target.value)} /></Field>
                </>
              )}

              <Field label="Visual element">
                <select className={inputClass} value={settings.visualElement} onChange={(event) => update('visualElement', event.target.value as AnnouncementSettings['visualElement'])}>
                  <option value="icon">Icon</option><option value="badge">Badge</option><option value="image">Image</option>
                  <option value="countdown">Countdown</option><option value="none">None</option>
                </select>
              </Field>
              {settings.visualElement === 'icon' && <Field label="Icon"><input className={inputClass} value={settings.visualIcon} onChange={(event) => update('visualIcon', event.target.value)} /></Field>}
              {settings.visualElement === 'badge' && <Field label="Badge text"><input className={inputClass} value={settings.visualBadgeText} onChange={(event) => update('visualBadgeText', event.target.value)} /></Field>}
              {settings.visualElement === 'image' && <Field label="Image URL"><input className={inputClass} type="url" placeholder="https://…" value={settings.visualImageUrl} onChange={(event) => update('visualImageUrl', event.target.value)} /></Field>}
              {settings.visualElement === 'countdown' && (
                <Field label="Countdown end date"><input className={inputClass} type="date" value={settings.countdownDate}
                  aria-describedby="bar-countdown-help" onChange={(event) => update('countdownDate', event.target.value)} />
                  <span id="bar-countdown-help" className="font-normal text-slate-600">Ends at the end of this date in the visitor’s time zone.</span>
                </Field>
              )}

              <fieldset className="grid gap-3 border-t border-slate-200 pt-4">
                <legend className="sr-only">Appearance</legend>
                <Field label="Background">
                  <select className={inputClass} value={settings.bgType} onChange={(event) => update('bgType', event.target.value as AnnouncementSettings['bgType'])}>
                    <option value="solid">Solid color</option><option value="gradient">Gradient</option><option value="image">Image</option>
                  </select>
                </Field>
                {settings.bgType === 'image' && <Field label="Background image URL"><input className={inputClass} type="url" placeholder="https://…" value={settings.bgImageUrl} onChange={(event) => update('bgImageUrl', event.target.value)} /></Field>}
                <div className="grid grid-cols-2 gap-3">
                  {(settings.bgType === 'gradient' ? [
                    ['bgGradientStart', 'Gradient start'], ['bgGradientEnd', 'Gradient end'],
                  ] as const : [['bgColor', 'Background color']] as const).map(([key, label]) => (
                    <Field key={key} label={label}><input type="color" value={settings[key]} onChange={(event) => update(key, event.target.value)} /></Field>
                  ))}
                  <Field label="Text color"><input type="color" value={settings.textColor} onChange={(event) => update('textColor', event.target.value)} /></Field>
                  {(settings.actionType === 'button' || settings.actionType === 'form' || settings.visualElement === 'badge' || settings.visualElement === 'countdown') && (
                    <>
                      <Field label="Accent background"><input type="color" value={settings.buttonBgColor} onChange={(event) => update('buttonBgColor', event.target.value)} /></Field>
                      <Field label="Accent text"><input type="color" value={settings.buttonTextColor} onChange={(event) => update('buttonTextColor', event.target.value)} /></Field>
                    </>
                  )}
                </div>
              </fieldset>

              <div className="grid gap-3 border-t border-slate-200 pt-4">
                <Field label="Placement">
                  <select className={inputClass} value={settings.position} onChange={(event) => update('position', event.target.value as AnnouncementSettings['position'])}>
                    <option value="top">Fixed to top</option><option value="bottom">Fixed to bottom</option>
                  </select>
                </Field>
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={settings.showCloseButton} onChange={(event) => update('showCloseButton', event.target.checked)} /> Show close button</label>
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={settings.rememberDismissal} disabled={!settings.showCloseButton} onChange={(event) => update('rememberDismissal', event.target.checked)} /> Remember dismissal</label>
                <Field label="Display schedule">
                  <select className={inputClass} value={settings.displaySchedule} onChange={(event) => update('displaySchedule', event.target.value as AnnouncementSettings['displaySchedule'])}>
                    <option value="always">Every page load</option><option value="first-visit">First page load only</option><option value="time-limited">For a set number of days after first view</option>
                  </select>
                </Field>
                {settings.displaySchedule === 'time-limited' && <Field label="Days after first view"><input className={inputClass} type="number" min={1} value={settings.scheduleDays || ''} onChange={(event) => update('scheduleDays', Number(event.target.value))} /></Field>}
              </div>

              <fieldset className="grid gap-3 border-t border-slate-200 pt-4">
                <legend className="text-sm font-semibold">Campaign window</legend>
                <p className="text-sm text-slate-600">Leave both dates blank to run without a campaign window. Visitor display settings still apply during the window.</p>
                <Field label="Campaign start">
                  <input className={inputClass} type="datetime-local" value={settings.campaignStart}
                    onInput={(event) => update('campaignStart', event.currentTarget.value)} />
                </Field>
                <Field label="Campaign end">
                  <input className={inputClass} type="datetime-local" value={settings.campaignEnd}
                    onInput={(event) => update('campaignEnd', event.currentTarget.value)} />
                </Field>
                <Field label="Campaign time zone">
                  <input className={inputClass} list="announcement-campaign-zones" value={settings.campaignTimeZone}
                    spellCheck={false} onChange={(event) => update('campaignTimeZone', event.target.value)} />
                </Field>
                <datalist id="announcement-campaign-zones">
                  {timeZones.map((zone) => <option value={zone} key={zone} />)}
                </datalist>
                {campaign.error && <p role="alert" className="text-sm text-red-700">{campaign.error}</p>}
              </fieldset>
            </div>
          </section>

          <div className="min-w-0 space-y-6">
            <section className={panelClass} aria-labelledby="bar-preview">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 id="bar-preview" className="text-lg font-bold">Live preview</h2>
                <div className="flex flex-wrap gap-2">
                  {(['desktop', 'mobile'] as const).map((name) => (
                    <button key={name} type="button" aria-pressed={device === name} onClick={() => setDevice(name)}
                      className="rounded-lg border border-slate-200 px-2.5 py-1 text-sm capitalize aria-pressed:border-blue-700 aria-pressed:bg-blue-50">
                      {name}
                    </button>
                  ))}
                </div>
              </div>
              <div className="mt-4 grid gap-2">
                <div className="flex flex-wrap items-end gap-2">
                  <Field label="Test a date and time">
                    <input className={inputClass} type="datetime-local" value={previewDate}
                      aria-invalid={previewTime === null} aria-describedby="announcement-preview-time-help"
                      onInput={(event) => setPreviewDate(event.currentTarget.value)} />
                  </Field>
                  {previewDate && <button type="button" className={draftButtonClass} onClick={() => setPreviewDate('')}>Use current time</button>}
                </div>
                <p id="announcement-preview-time-help" className={`text-sm ${previewTime === null ? 'text-red-700' : 'text-slate-600'}`}>
                  {previewTime === null ? 'Choose a valid date and time in the campaign time zone.' :
                    'Uses ' + (settings.campaignTimeZone.trim() || 'the campaign time zone') + '. Leave blank to use the current time.'}
                </p>
              </div>
              <div className={`mx-auto mt-4 overflow-hidden rounded-xl border border-slate-200 ${device === 'mobile' ? 'max-w-[375px]' : ''}`}>
                <div className="border-b border-slate-200 bg-slate-100 px-3 py-1.5 text-center text-xs text-slate-600">yourstore.com</div>
                <iframe key={previewVersion} title="Announcement bar preview" sandbox="allow-scripts" srcDoc={preview}
                  className="block h-72 w-full border-0 bg-slate-50" />
              </div>
              <button type="button" onClick={() => setPreviewVersion((version) => version + 1)}
                className="mt-3 text-sm font-semibold text-blue-800 hover:underline">Reset preview</button>
              <p className="mt-1 text-sm text-slate-600">The preview checks campaign timing without using visitor history. Links and forms activate on your site.</p>
            </section>

            <section className={panelClass} aria-labelledby="bar-installation">
              <h2 id="bar-installation" className="text-lg font-bold">Installation</h2>
              <p className="mt-1 text-sm text-slate-600">
                {canCopy ? 'Paste the snippet into a custom HTML block that supports scripts, or near the end of your page’s body.' :
                  campaign.error ? 'Complete the campaign window to generate your snippet.' :
                  invalidAction ? 'Add a valid action destination or select No action to generate your snippet.' : 'Choose a countdown end date to generate your snippet.'}
              </p>
              {canCopy && (
                <>
                  <button type="button" onClick={copySnippet}
                    className="mt-4 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700">
                    Copy snippet
                  </button>
                  <textarea aria-label="Generated announcement bar snippet" readOnly value={snippet} rows={7}
                    onFocus={(event) => event.currentTarget.select()}
                    className="mt-3 block w-full rounded-lg bg-slate-900 p-3 font-mono text-xs text-slate-100" />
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
