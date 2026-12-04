import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  createPopupEmbed, createPopupPreview, describePopupRules, isPopupSelector,
  parsePopupPagePath, parsePopupPageRules, popupPresets, popupUrl, validPopupCooldown,
  PopupAction, PopupCountdownAction, PopupLayout, PopupPreset, PopupSettings, PopupTrigger, PopupVisitorScenario,
} from './popupEmbed';
import {
  createPopupDraftBackup, createPopupDraftId, importPopupDraftBackup, listPopupDrafts,
  popupDraftNameLimit, popupDraftUrl, readPopupDraft, writePopupDraft,
} from './popupDrafts';
import { campaignInstant, campaignTimeZones, resolveCampaignSchedule } from './popupSchedule';
import { newsletterEndpoint, sendNewsletterTest } from './popupNewsletter';
import './PopupWidgetPage.css';

type EditorSection = 'content' | 'appearance' | 'behavior';

const sections: { id: EditorSection; label: string }[] = [
  { id: 'content', label: 'Content' },
  { id: 'appearance', label: 'Appearance' },
  { id: 'behavior', label: 'Behavior' },
];

const colorFields = [
  ['background', 'Background'],
  ['headingColor', 'Heading'],
  ['textColor', 'Body text'],
  ['accent', 'Button background'],
  ['buttonColor', 'Button text'],
  ['badgeColor', 'Badge text'],
  ['couponBackground', 'Coupon background'],
  ['couponColor', 'Coupon text'],
] as const;

const presetNames = { coupon: 'Coupon Offer', announcement: 'Announcement', countdown: 'Countdown', newsletter: 'Newsletter Signup' } as const;
const presetHints = { coupon: 'Share a discount code', announcement: 'Send visitors to a page', countdown: 'Show time left on an offer', newsletter: 'Collect email signups' } as const;
const presetIcons = { coupon: '%', announcement: '↗', countdown: '⌛', newsletter: '✉' } as const;

function NewsletterTest({ destination, campaignId }: { destination: string; campaignId: string }) {
  const [email, setEmail] = useState('');
  const [pending, setPending] = useState(false);
  const [feedback, setFeedback] = useState('');

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!destination || pending) return;
    setPending(true);
    setFeedback('Sending test submission…');
    try {
      await sendNewsletterTest(destination, email, campaignId);
      setFeedback('Test submission accepted by the destination.');
    } catch {
      setFeedback('Test submission failed. Check the destination URL, response, and allowed origins, then try again.');
    } finally {
      setPending(false);
    }
  }

  return (
    <form className="popup-newsletter-test" onSubmit={submit} aria-busy={pending}>
      <label htmlFor="newsletter-test-email">Test email address</label>
      <input id="newsletter-test-email" type="email" required maxLength={254} value={email} disabled={pending}
        onChange={(event) => { setEmail(event.target.value); setFeedback(''); }} />
      <button className="popup-secondary" type="submit" disabled={pending || !destination}>Send test submission</button>
      <p role="status">{feedback}</p>
    </form>
  );
}

function PopupTestFrame({ source, device, trigger }: { source: string; device: 'desktop' | 'mobile'; trigger: PopupTrigger }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [result, setResult] = useState<{ visible: boolean; reason: string }>();
  const pending = { delay: 'Waiting for the configured delay.', click: 'Click the test button to evaluate the rules.', exit: 'Simulate exit intent to evaluate the rules.' };

  useEffect(() => {
    function onResult(event: MessageEvent) {
      if (event.source !== frame.current?.contentWindow || event.origin !== 'null') return;
      const message = event.data;
      if (message?.type !== 'decostudio-popup-preview' || typeof message.visible !== 'boolean' || typeof message.reason !== 'string') return;
      setResult({ visible: message.visible, reason: message.reason });
    }
    window.addEventListener('message', onResult);
    return () => window.removeEventListener('message', onResult);
  }, []);

  return (
    <>
      <p className="popup-test-result" role="status">
        <strong>{result ? result.visible ? 'Popup appears' : 'Popup stays hidden' : 'Waiting for trigger'}</strong>
        <span>{result?.reason ?? pending[trigger]}</span>
      </p>
      <div className="popup-frame-stage">
        <iframe ref={frame} className={'popup-frame popup-frame-' + device} title="Popup preview"
          sandbox="allow-scripts allow-forms" allow="clipboard-write *" srcDoc={source} />
      </div>
    </>
  );
}

function PopupWidgetPage() {
  const [params] = useSearchParams();
  const id = params.get('draft');
  return <PopupEditor key={id ?? ''} draftId={id} />;
}

function PopupEditor({ draftId }: { draftId: string | null }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [savedDraft, setSavedDraft] = useState(() => draftId ? readPopupDraft(draftId) : null);
  const [campaignId] = useState(() => savedDraft?.id ?? createPopupDraftId());
  const [savedList, setSavedList] = useState(listPopupDrafts);
  const [selectedDraftId, setSelectedDraftId] = useState(savedDraft?.id ?? '');
  const [draftName, setDraftName] = useState(savedDraft?.name ?? '');
  const [draftMessage, setDraftMessage] = useState<string>(location.state?.draftNotice ?? '');
  const [backupMessage, setBackupMessage] = useState('');
  const [importingBackup, setImportingBackup] = useState(false);
  const backupInput = useRef<HTMLInputElement>(null);
  const [preset, setPreset] = useState<PopupPreset>(savedDraft?.preset ?? 'coupon');
  const [drafts, setDrafts] = useState(savedDraft?.settings ?? popupPresets);
  const dirty = drafts !== (savedDraft?.settings ?? popupPresets)
    || preset !== (savedDraft?.preset ?? 'coupon') || draftName.trim() !== (savedDraft?.name ?? '');

  useEffect(() => {
    const refresh = () => setSavedList(listPopupDrafts());
    window.addEventListener('storage', refresh);
    return () => window.removeEventListener('storage', refresh);
  }, []);

  function openDraft(nextId?: string) {
    if (dirty && !window.confirm('Leave this draft without saving your changes?')) return;
    navigate(nextId ? popupDraftUrl(nextId) : '/popup-widget');
  }

  function saveDraft(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draftName.trim()) {
      setDraftMessage('Enter a name for this draft.');
      return;
    }
    try {
      const saved = writePopupDraft({ name: draftName, preset, settings: drafts }, campaignId);
      if (savedDraft) {
        setSavedDraft(saved);
        setDraftName(saved.name);
        setSavedList(listPopupDrafts());
        setDraftMessage('Draft saved.');
      } else {
        navigate(popupDraftUrl(saved.id), { replace: true, state: { draftNotice: 'Draft saved.' } });
      }
    } catch {
      setDraftMessage('Could not save the draft. Check that browser storage is available.');
    }
  }

  function renameDraft() {
    if (!savedDraft || !draftName.trim()) return;
    const latest = readPopupDraft(savedDraft.id);
    if (!latest) {
      setDraftMessage('This draft isn’t available in this browser.');
      return;
    }
    try {
      const renamed = writePopupDraft({ name: draftName, preset: latest.preset, settings: latest.settings }, latest.id);
      setSavedDraft({ ...renamed, preset: savedDraft.preset, settings: savedDraft.settings });
      setDraftName(renamed.name);
      setSavedList(listPopupDrafts());
      setDraftMessage('Draft renamed.');
    } catch {
      setDraftMessage('Could not rename the draft. Check that browser storage is available.');
    }
  }

  function duplicateDraft() {
    if (!savedDraft) return;
    const names = new Set(listPopupDrafts().map((draft) => draft.name));
    let copy = 1;
    let name: string;
    do {
      const suffix = copy === 1 ? ' (copy)' : ' (copy ' + copy + ')';
      name = (draftName.trim() || savedDraft.name).slice(0, popupDraftNameLimit - suffix.length).trimEnd() + suffix;
      copy++;
    } while (names.has(name));
    try {
      const saved = writePopupDraft({ name, preset, settings: drafts });
      navigate(popupDraftUrl(saved.id), { state: { draftNotice: 'Draft duplicated.' } });
    } catch {
      setDraftMessage('Could not duplicate the draft. Check that browser storage is available.');
    }
  }

  function exportBackup() {
    const saved = listPopupDrafts();
    if (saved.length === 0) {
      setBackupMessage('There are no saved drafts to export.');
      return;
    }
    const url = URL.createObjectURL(new Blob([createPopupDraftBackup(saved)], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'decostudio-popup-drafts-' + new Date().toISOString().slice(0, 10) + '.json';
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setBackupMessage('Backup downloaded.');
  }

  async function importBackup(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file || importingBackup) return;
    setImportingBackup(true);
    setBackupMessage('');
    try {
      const { imported, skipped, failed } = importPopupDraftBackup(await file.text());
      setSavedList(listPopupDrafts());
      const count = (n: number) => n + (n === 1 ? ' draft' : ' drafts');
      setBackupMessage([
        imported ? 'Imported ' + count(imported) + '.' : '',
        skipped ? 'Skipped ' + count(skipped) + ' already saved here.' : '',
        failed ? 'Could not save ' + count(failed) + '. Check browser storage and try again.' : '',
      ].filter(Boolean).join(' ') || 'This backup contains no drafts.');
    } catch (error) {
      setBackupMessage(error instanceof Error ? error.message : 'Could not read this backup.');
    } finally {
      setImportingBackup(false);
    }
  }
  const settings = drafts[preset];
  const [section, setSection] = useState<EditorSection>('content');
  const [device, setDevice] = useState<'desktop' | 'mobile'>('desktop');
  const [test, setTest] = useState(false);
  const [testPath, setTestPath] = useState('/');
  const [testDate, setTestDate] = useState('');
  const [visitorScenario, setVisitorScenario] = useState<PopupVisitorScenario>('first-visit');
  const [timeZones] = useState(campaignTimeZones);
  const [showCode, setShowCode] = useState(false);
  const [exportMessage, setExportMessage] = useState('');
  const preview = useMemo(() => createPopupPreview(settings, test, testPath, testDate, visitorScenario),
    [settings, test, testPath, testDate, visitorScenario]);
  const campaign = resolveCampaignSchedule(settings.campaignStart, settings.campaignEnd, settings.campaignTimeZone);
  const countdownError = preset !== 'countdown' ? ''
    : campaignInstant(settings.countdownEnd, settings.campaignTimeZone) === null ? 'Set a valid countdown end time and time zone.'
    : settings.countdownAction === 'follow-up' && !settings.countdownMessage.trim() ? 'Enter a follow-up message.' : '';
  const signupDestination = settings.newsletterEnabled ? newsletterEndpoint(settings.newsletterDestination) : '';
  const newsletterError = settings.newsletterEnabled && !signupDestination ? 'Enter a public HTTPS submission URL.' : '';
  const simulatedInstant = test && testDate ? campaignInstant(testDate, settings.campaignTimeZone) : null;
  const invalidTestDate = Boolean(test && testDate && simulatedInstant === null);
  const campaignState = campaign.schedule && simulatedInstant !== null
    ? simulatedInstant < campaign.schedule.start ? 'Scheduled' : simulatedInstant >= campaign.schedule.end ? 'Ended' : 'Active'
    : '';
  const include = parsePopupPageRules(settings.includePages);
  const exclude = parsePopupPageRules(settings.excludePages);
  const pathError = 'Use paths that start with / and put any wildcard at the end, such as /products/*.';
  const invalidTestPath = test && parsePopupPagePath(testPath) === null;
  const errors = {
    title: !settings.title.trim() ? 'Add a headline for the popup.' : '',
    image: settings.imageUrl.trim() && !popupUrl(settings.imageUrl) ? 'Enter an HTTP(S) or relative image URL.' : '',
    coupon: settings.buttonLabel.trim() && settings.buttonAction === 'copy' && !settings.coupon.trim()
      ? 'Enter the coupon code the button should copy.' : '',
    url: settings.buttonLabel.trim() && settings.buttonAction === 'link' && !popupUrl(settings.buttonUrl)
      ? 'Enter an HTTP(S) or relative destination URL.' : '',
    selector: settings.trigger === 'click' && !isPopupSelector(settings.clickSelector)
      ? 'Enter a valid CSS selector to identify the button on your site.' : '',
    delay: settings.trigger === 'delay' && !(settings.delaySeconds >= 1 && settings.delaySeconds <= 120)
      ? 'Enter a delay between 1 and 120 seconds.' : '',
    include: include.invalid.length ? 'Include rules: ' + pathError : '',
    exclude: exclude.invalid.length ? 'Exclude rules: ' + pathError : '',
    cooldown: validPopupCooldown(settings.dismissalCooldownDays) ? '' : 'Enter a whole number from 0 to 365 days.',
    schedule: campaign.error,
    countdown: countdownError,
    newsletter: newsletterError,
  };
  const exportError = Object.values(errors).find(Boolean);
  const rulesError = errors.include || errors.exclude || errors.cooldown;
  const rulesSummary = rulesError ? 'Fix the highlighted display rules to see the summary.' : describePopupRules(
    include.rules, exclude.rules, settings.dismissalCooldownDays, settings.oncePerSession,
  );

  function update<Key extends keyof PopupSettings>(key: Key, value: PopupSettings[Key]) {
    setDrafts((current) => ({ ...current, [preset]: { ...current[preset], [key]: value } }));
    setExportMessage('');
  }

  function selectPreset(next: PopupPreset) {
    if (next === preset) return;
    setPreset(next);
    setTest(false);
    setExportMessage('');
  }

  async function copyEmbed() {
    if (exportError) return;
    try {
      await navigator.clipboard.writeText(createPopupEmbed(settings, campaignId));
      setExportMessage('Embed code copied.');
    } catch {
      setShowCode(true);
      setExportMessage('Select the embed code below and copy it manually.');
    }
  }

  return (
    <main className="popup-builder">
      <header className="popup-builder-header">
        <div>
          <Link className="popup-home-link" to="/" onClick={(event) => {
            if (dirty && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey
              && !window.confirm('Leave this draft without saving your changes?')) event.preventDefault();
          }}>← Widget library</Link>
          <h1>Popup builder</h1>
        </div>
        <button className="popup-primary" type="button" disabled={Boolean(exportError)} onClick={copyEmbed}>
          Copy embed code
        </button>
      </header>
      <datalist id="popup-campaign-zones">
        {timeZones.map((zone) => <option value={zone} key={zone} />)}
      </datalist>

      <div className="popup-workspace">
        <div className="popup-controls">
          <section className="popup-saved-drafts" aria-labelledby="popup-drafts-title">
            <h2 id="popup-drafts-title">Saved drafts</h2>
            <p>Drafts stay in this browser.</p>
            {draftId && !savedDraft && <p role="alert">This draft isn’t available in this browser.</p>}
            <form onSubmit={saveDraft}>
              <label>
                Draft name
                <input value={draftName} maxLength={popupDraftNameLimit} onChange={(event) => setDraftName(event.target.value)} />
              </label>
              <div className="popup-draft-actions">
                <button className="popup-primary" type="submit">{savedDraft ? 'Save changes' : 'Save draft'}</button>
                {savedDraft && <>
                  <button className="popup-secondary" type="button" onClick={renameDraft}
                    disabled={!draftName.trim() || draftName.trim() === savedDraft.name}>Rename</button>
                  <button className="popup-secondary" type="button" onClick={duplicateDraft}>Duplicate</button>
                  <button className="popup-secondary" type="button" onClick={() => openDraft()}>New draft</button>
                </>}
              </div>
            </form>
            {savedList.length > 0 && (
              <form onSubmit={(event) => { event.preventDefault(); if (selectedDraftId) openDraft(selectedDraftId); }}>
                <label htmlFor="popup-open-draft">Choose a saved draft</label>
                <div className="popup-draft-picker">
                  <select id="popup-open-draft" value={selectedDraftId} onChange={(event) => setSelectedDraftId(event.target.value)}>
                    <option value="">Select a draft</option>
                    {savedList.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
                  </select>
                  <button className="popup-secondary" type="submit" disabled={!selectedDraftId || selectedDraftId === savedDraft?.id}>Open</button>
                </div>
              </form>
            )}
            <p role="status">{draftMessage}</p>
            <div className="popup-draft-backup">
              <p>Export saved drafts to move them to another browser. Import keeps any drafts already saved here.</p>
              <div className="popup-draft-actions">
                <button className="popup-secondary" type="button" disabled={savedList.length === 0 || importingBackup}
                  onClick={exportBackup}>Export JSON</button>
                <button className="popup-secondary" type="button" disabled={importingBackup}
                  onClick={() => backupInput.current?.click()}>{importingBackup ? 'Importing…' : 'Import JSON'}</button>
                <input ref={backupInput} type="file" accept=".json,application/json" hidden onChange={importBackup} />
              </div>
              <p role="status">{backupMessage}</p>
            </div>
          </section>
          <fieldset className="popup-presets">
            <legend>Start with a preset</legend>
            <div className="popup-preset-grid">
              {(Object.keys(presetNames) as PopupPreset[]).map((key) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={preset === key}
                  onClick={() => selectPreset(key)}
                >
                  <span className="popup-preset-icon" aria-hidden="true">{presetIcons[key]}</span>
                  <strong>{presetNames[key]}</strong>
                  <small>{presetHints[key]}</small>
                </button>
              ))}
            </div>
          </fieldset>

          <section className="popup-config" aria-label="Popup settings">
            <div className="popup-tabs" role="group" aria-label="Editor sections">
              {sections.map(({ id, label }) => (
                <button key={id} type="button" aria-pressed={section === id} onClick={() => setSection(id)}>
                  {label}
                </button>
              ))}
            </div>

            <div className="popup-fields">
              {section === 'content' && (
                <>
                  {settings.newsletterEnabled && (
                    <fieldset className="popup-display-rules">
                      <legend>Newsletter submissions</legend>
                      <label>
                        <span id="newsletter-destination-label">Submission destination</span>
                        <input type="url" value={settings.newsletterDestination} placeholder="https://example.com/api/newsletter"
                          aria-labelledby="newsletter-destination-label" aria-invalid={Boolean(newsletterError)}
                          aria-describedby="newsletter-destination-help"
                          onChange={(event) => update('newsletterDestination', event.target.value)} />
                      </label>
                      <p className="popup-hint" id="newsletter-destination-help">
                        Use a public HTTPS endpoint that accepts a JSON POST with email, campaignId, and test.
                        Allow requests from the builder and the site where you embed the popup.
                      </p>
                      <p className="popup-hint">A test sends the address below with test set to true. Your endpoint decides how to handle it.</p>
                      <NewsletterTest key={signupDestination} destination={signupDestination} campaignId={campaignId} />
                    </fieldset>
                  )}
                  {preset === 'countdown' && (
                    <fieldset className="popup-display-rules">
                      <legend>Countdown timer</legend>
                      <label>
                        Countdown end time
                        <input type="datetime-local" value={settings.countdownEnd}
                          onChange={(event) => update('countdownEnd', event.target.value)} />
                      </label>
                      <label>
                        Countdown time zone
                        <input list="popup-campaign-zones" value={settings.campaignTimeZone} spellCheck={false}
                          onChange={(event) => update('campaignTimeZone', event.target.value)} />
                      </label>
                      <p className="popup-hint">The countdown and campaign schedule share a time zone.</p>
                      <label>
                        <span id="popup-countdown-action-label">When the timer ends</span>
                        <select aria-labelledby="popup-countdown-action-label" value={settings.countdownAction}
                          onChange={(event) => update('countdownAction', event.target.value as PopupCountdownAction)}>
                          <option value="hide">Hide the popup</option>
                          <option value="follow-up">Show a follow-up message</option>
                        </select>
                      </label>
                      {settings.countdownAction === 'follow-up' && <label>
                        <span id="popup-countdown-message-label">Follow-up message</span>
                        <textarea aria-labelledby="popup-countdown-message-label" rows={3} value={settings.countdownMessage}
                          onChange={(event) => update('countdownMessage', event.target.value)} />
                      </label>}
                      {countdownError && <p className="popup-schedule-error">{countdownError}</p>}
                    </fieldset>
                  )}
                  <label>
                    Headline
                    <input value={settings.title} onChange={(event) => update('title', event.target.value)}
                      aria-invalid={Boolean(errors.title)} aria-describedby={errors.title ? 'popup-title-error' : undefined} />
                    {errors.title && <small id="popup-title-error">{errors.title}</small>}
                  </label>
                  <label>
                    Message
                    <textarea rows={3} value={settings.message} onChange={(event) => update('message', event.target.value)} />
                  </label>
                  <label>
                    Badge text <small>Optional</small>
                    <input value={settings.badge} onChange={(event) => update('badge', event.target.value)} />
                  </label>
                  <label>
                    Image URL <small>Optional</small>
                    <input value={settings.imageUrl} onChange={(event) => update('imageUrl', event.target.value)}
                      aria-invalid={Boolean(errors.image)} aria-describedby={errors.image ? 'popup-image-error' : undefined} />
                    {errors.image && <small id="popup-image-error">{errors.image}</small>}
                  </label>
                  {settings.imageUrl.trim() && (
                    <label>
                      Image description <small>Leave blank for decorative images</small>
                      <input value={settings.imageAlt} onChange={(event) => update('imageAlt', event.target.value)} />
                    </label>
                  )}
                  <label>
                    Coupon code <small>Optional unless the button copies it</small>
                    <input value={settings.coupon} onChange={(event) => update('coupon', event.target.value)}
                      aria-invalid={Boolean(errors.coupon)} aria-describedby={errors.coupon ? 'popup-coupon-error' : undefined} />
                    {errors.coupon && <small id="popup-coupon-error">{errors.coupon}</small>}
                  </label>
                  <label>
                    Primary button label <small>Leave blank to hide it</small>
                    <input value={settings.buttonLabel} onChange={(event) => update('buttonLabel', event.target.value)} />
                  </label>
                  {settings.buttonLabel.trim() && (
                    <label>
                      <span id="popup-action-label">Primary button action</span>
                      <select aria-labelledby="popup-action-label" value={settings.buttonAction}
                        onChange={(event) => update('buttonAction', event.target.value as PopupAction)}>
                        <option value="copy">Copy coupon code</option>
                        <option value="link">Open a link</option>
                        <option value="dismiss">Dismiss popup</option>
                      </select>
                    </label>
                  )}
                  {settings.buttonLabel.trim() && settings.buttonAction === 'link' && (
                    <label>
                      Button destination
                      <input value={settings.buttonUrl} placeholder="/collections/new"
                        onChange={(event) => update('buttonUrl', event.target.value)} aria-invalid={Boolean(errors.url)}
                        aria-describedby={errors.url ? 'popup-url-error' : undefined} />
                      {errors.url && <small id="popup-url-error">{errors.url}</small>}
                    </label>
                  )}
                  <label>
                    Dismiss button label <small>Optional</small>
                    <input value={settings.dismissLabel} onChange={(event) => update('dismissLabel', event.target.value)} />
                  </label>
                </>
              )}

              {section === 'appearance' && (
                <>
                  <label>
                    <span id="popup-placement-label">Placement</span>
                    <select aria-labelledby="popup-placement-label" value={settings.layout}
                      onChange={(event) => update('layout', event.target.value as PopupLayout)}>
                      <option value="modal">Centered modal</option>
                      <option value="left-pane">Left pane</option>
                      <option value="right-pane">Right pane</option>
                      <option value="sticky-bar">Bottom bar</option>
                    </select>
                  </label>
                  {settings.layout !== 'sticky-bar' && (
                    <label>
                      Maximum width <small>{settings.width}px</small>
                      <input type="range" min="260" max="780" step="10" value={settings.width}
                        onChange={(event) => update('width', event.target.valueAsNumber)} />
                    </label>
                  )}
                  {settings.layout === 'modal' && (
                    <label className="popup-check">
                      <input type="checkbox" checked={settings.backdropBlur}
                        onChange={(event) => update('backdropBlur', event.target.checked)} />
                      Blur the backdrop
                    </label>
                  )}
                  <label>
                    Button roundness <small>{settings.buttonRadius}px</small>
                    <input type="range" min="0" max="50" value={settings.buttonRadius}
                      onChange={(event) => update('buttonRadius', event.target.valueAsNumber)} />
                  </label>
                  <fieldset className="popup-colors">
                    <legend>Colors</legend>
                    <div>
                      {colorFields.map(([key, label]) => (
                        <label key={key}>
                          <input type="color" value={settings[key]} onChange={(event) => update(key, event.target.value)} />
                          {label}
                        </label>
                      ))}
                    </div>
                  </fieldset>
                </>
              )}

              {section === 'behavior' && (
                <>
                  <label>
                    <span id="popup-trigger-label">Open the popup</span>
                    <select aria-labelledby="popup-trigger-label" value={settings.trigger}
                      onChange={(event) => update('trigger', event.target.value as PopupTrigger)}>
                      <option value="delay">After a delay</option>
                      <option value="click">On click</option>
                      <option value="exit">On desktop exit intent</option>
                    </select>
                  </label>
                  {settings.trigger === 'delay' && (
                    <label>
                      Delay in seconds
                      <input type="number" min="1" max="120" value={Number.isNaN(settings.delaySeconds) ? '' : settings.delaySeconds}
                        onChange={(event) => update('delaySeconds', event.target.valueAsNumber)} aria-invalid={Boolean(errors.delay)}
                        aria-describedby={errors.delay ? 'popup-delay-error' : undefined} />
                      {errors.delay && <small id="popup-delay-error">{errors.delay}</small>}
                    </label>
                  )}
                  {settings.trigger === 'click' && (
                    <label>
                      <span id="popup-selector-label">Click target selector</span>
                      <input aria-labelledby="popup-selector-label" value={settings.clickSelector}
                        onChange={(event) => update('clickSelector', event.target.value)}
                        aria-invalid={Boolean(errors.selector)} aria-describedby={errors.selector ? 'popup-selector-error' : 'popup-selector-hint'} />
                      <small id="popup-selector-hint">Use a selector for a button on your site, such as [data-popup-trigger].</small>
                      {errors.selector && <small id="popup-selector-error">{errors.selector}</small>}
                    </label>
                  )}
                  {settings.trigger === 'exit' && <p className="popup-hint">Opens when the pointer leaves the top of the page on a device with a mouse or trackpad.</p>}
                  <label className="popup-check">
                    <input type="checkbox" checked={settings.oncePerSession}
                      onChange={(event) => update('oncePerSession', event.target.checked)} />
                    Show once per browser tab session
                  </label>
                  <fieldset className="popup-display-rules" aria-describedby="popup-schedule-help">
                    <legend>Campaign schedule</legend>
                    <p className="popup-hint" id="popup-schedule-help">Leave both times blank to run without a schedule.</p>
                    <label>
                      Campaign start
                      <input type="datetime-local" value={settings.campaignStart}
                        onChange={(event) => update('campaignStart', event.target.value)} />
                    </label>
                    <label>
                      Campaign end
                      <input type="datetime-local" value={settings.campaignEnd}
                        onChange={(event) => update('campaignEnd', event.target.value)} />
                    </label>
                    <label>
                      Campaign time zone
                      <input list="popup-campaign-zones" value={settings.campaignTimeZone} spellCheck={false}
                        onChange={(event) => update('campaignTimeZone', event.target.value)} />
                    </label>
                    <p className="popup-hint">Times use this time zone. If a clock time occurs twice, the first occurrence is used.</p>
                    {campaign.error && <p className="popup-schedule-error" role="alert">{campaign.error}</p>}
                  </fieldset>
                  <fieldset className="popup-display-rules" aria-describedby="popup-path-hint">
                    <legend>Display rules</legend>
                    <p className="popup-hint" id="popup-path-hint">
                      Enter one path per line. Use /products/* for a section and its subpages. Exclusions take priority.
                    </p>
                    <label>
                      <span id="popup-include-label">Include pages</span>
                      <textarea rows={2} placeholder="/products/*" value={settings.includePages}
                        onChange={(event) => update('includePages', event.target.value)} aria-labelledby="popup-include-label"
                        aria-invalid={Boolean(errors.include)} aria-describedby={errors.include ? 'popup-include-error' : 'popup-include-hint'} />
                      <small id="popup-include-hint">Leave blank to include all pages.</small>
                      {errors.include && <small id="popup-include-error">{pathError}</small>}
                    </label>
                    <label>
                      <span id="popup-exclude-label">Exclude pages</span>
                      <textarea rows={2} placeholder="/checkout" value={settings.excludePages}
                        onChange={(event) => update('excludePages', event.target.value)} aria-labelledby="popup-exclude-label"
                        aria-invalid={Boolean(errors.exclude)} aria-describedby={errors.exclude ? 'popup-exclude-error' : undefined} />
                      {errors.exclude && <small id="popup-exclude-error">{pathError}</small>}
                    </label>
                    <label>
                      <span id="popup-cooldown-label">Dismissal cooldown (days)</span>
                      <input type="number" min="0" max="365" step="1" aria-labelledby="popup-cooldown-label"
                        value={Number.isNaN(settings.dismissalCooldownDays) ? '' : settings.dismissalCooldownDays}
                        onChange={(event) => update('dismissalCooldownDays', event.target.valueAsNumber)}
                        aria-invalid={Boolean(errors.cooldown)} aria-describedby={errors.cooldown ? 'popup-cooldown-error' : 'popup-cooldown-hint'} />
                      <small id="popup-cooldown-hint">Use 0 to turn the cooldown off.</small>
                      {errors.cooldown && <small id="popup-cooldown-error">{errors.cooldown}</small>}
                    </label>
                    <div className="popup-rules-summary">
                      <h3>Rules summary</h3>
                      <p>{rulesSummary}</p>
                    </div>
                  </fieldset>
                </>
              )}
            </div>
          </section>
        </div>

        <section className="popup-preview" aria-labelledby="popup-preview-title">
          <div className="popup-preview-header">
            <h2 id="popup-preview-title">Preview</h2>
            <div className="popup-preview-actions">
              <div className="popup-device-switch" role="group" aria-label="Preview size">
                <button type="button" aria-pressed={device === 'desktop'} onClick={() => setDevice('desktop')}>Desktop</button>
                <button type="button" aria-pressed={device === 'mobile'} onClick={() => setDevice('mobile')}>Mobile</button>
              </div>
              <button className="popup-secondary" type="button" onClick={() => setTest((current) => !current)}>
                {test ? 'Back to live preview' : 'Test popup'}
              </button>
            </div>
          </div>
          <p className="popup-preview-hint">
            {test ? 'Test how this popup behaves for a visitor. Links show their destination here.' : 'The preview uses the same popup as the exported code.'}
          </p>
          {test && (
            <label className="popup-test-path">
              <span id="popup-test-visitor-label">Visitor scenario</span>
              <select value={visitorScenario} aria-labelledby="popup-test-visitor-label"
                onChange={(event) => setVisitorScenario(event.target.value as PopupVisitorScenario)}>
                <option value="first-visit">First visit</option>
                <option value="recent-dismissal">Recent dismissal</option>
                <option value="expired-cooldown">Expired cooldown</option>
              </select>
            </label>
          )}
          {test && (
            <label className="popup-test-path">
              <span id="popup-test-path-label">Test page path</span>
              <input value={testPath} onChange={(event) => setTestPath(event.target.value)} aria-labelledby="popup-test-path-label"
                aria-invalid={invalidTestPath} aria-describedby={invalidTestPath ? 'popup-test-path-error' : undefined} />
              {invalidTestPath && <small id="popup-test-path-error">Enter a page path such as /products/demo.</small>}
            </label>
          )}
          {test && (
            <label className="popup-test-path">
              <span id="popup-test-date-label">Test date and time</span>
              <input type="datetime-local" value={testDate} onChange={(event) => setTestDate(event.target.value)}
                aria-labelledby="popup-test-date-label" aria-invalid={invalidTestDate} aria-describedby="popup-test-date-hint" />
              <span className="popup-hint" id="popup-test-date-hint">
                {invalidTestDate ? 'Choose a valid test time in the campaign time zone.'
                  : 'Uses ' + (settings.campaignTimeZone.trim() || 'the campaign time zone') + '. Leave blank to use the current time.'}
              </span>
              {campaignState && <output className="popup-campaign-state">{campaignState}</output>}
            </label>
          )}
          {test ? (
            invalidTestPath || invalidTestDate || exportError
              ? <p className="popup-test-result" role="status">Correct the popup settings or preview inputs to run this scenario.</p>
              : <PopupTestFrame key={preview} source={preview} device={device} trigger={settings.trigger} />
          ) : (
            <div className="popup-frame-stage">
              <iframe className={'popup-frame popup-frame-' + device} title="Popup preview"
                sandbox="allow-scripts allow-forms" allow="clipboard-write *" srcDoc={preview} />
            </div>
          )}
          <div className="popup-export">
            <button type="button" className="popup-secondary" onClick={() => setShowCode((current) => !current)}
              disabled={Boolean(exportError)} aria-expanded={showCode}>{showCode ? 'Hide embed code' : 'View embed code'}</button>
            <p role="status">{exportError || exportMessage}</p>
            {showCode && !exportError && (
              <label>
                Embed code
                <textarea readOnly value={createPopupEmbed(settings, campaignId)} rows={6} onFocus={(event) => event.target.select()} />
              </label>
            )}
            <details className="popup-analytics">
              <summary>Analytics events</summary>
              <p>Campaign ID <code>{campaignId}</code></p>
              {!savedDraft && <p>Save this draft to reuse its campaign ID in future exports.</p>}
              <p>The embed fires events on <code>document</code>. Read <code>event.detail.campaignId</code> in your analytics listener.</p>
              <ul>
                <li><code>decostudio:popup-view</code></li>
                <li><code>decostudio:popup-dismiss</code></li>
                <li><code>decostudio:popup-link-click</code></li>
                <li><code>decostudio:popup-coupon-copy</code></li>
              </ul>
            </details>
          </div>
        </section>
      </div>
    </main>
  );
}

export default PopupWidgetPage;
