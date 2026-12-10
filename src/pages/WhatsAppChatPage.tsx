import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import StandaloneWidgetBuilder, { widgetField } from '../components/StandaloneWidgetBuilder';
import { whatsappChatEmbed, whatsappChatUrl, whatsAppMessageLimit, whatsAppShortcutLabelLimit } from './standaloneWidgetEmbeds';
import type { WhatsAppAppearance, WhatsAppShortcut } from './standaloneWidgetEmbeds';
import {
  copyWhatsAppDraftName, createWhatsAppDraftId, listWhatsAppDrafts, readWhatsAppDraft,
  whatsAppDraftNameLimit, whatsAppDraftUrl, writeWhatsAppDraft,
} from './whatsappChatDrafts';
import type { WhatsAppDraftSettings } from './whatsappChatDrafts';

const defaultSettings: WhatsAppDraftSettings = {
  phone: '',
  message: 'Hi! I have a question.',
  appearance: {
    label: 'Chat on WhatsApp', welcome: 'Hi! How can we help?', position: 'bottom-right', background: '#166534', foreground: '#ffffff',
  },
  shortcuts: [
    { label: 'Get a quote', message: "Hi! I'd like to get a quote." },
    { label: 'Check my order', message: "Hi! I'd like to check my order. My order number is " },
  ],
};
const draftButton = 'rounded-lg border border-slate-300 px-3 py-2 font-semibold hover:bg-slate-50 disabled:opacity-50';

export default function WhatsAppChatPage() {
  const [params] = useSearchParams();
  const { key } = useLocation();
  const draftId = params.get('draft');
  return <WhatsAppChatEditor key={draftId ?? key} draftId={draftId} />;
}

function WhatsAppChatEditor({ draftId }: { draftId: string | null }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [savedDraft, setSavedDraft] = useState(() => draftId ? readWhatsAppDraft(draftId) : null);
  const [drafts, setDrafts] = useState(listWhatsAppDrafts);
  const [selectedDraftId, setSelectedDraftId] = useState(savedDraft?.id ?? '');
  const [draftName, setDraftName] = useState(savedDraft?.name ?? '');
  const [draftStatus, setDraftStatus] = useState<string>(location.state?.draftNotice ??
    (draftId && !savedDraft ? 'This draft is unavailable in this browser.' : ''));
  const initial = savedDraft?.settings ?? defaultSettings;
  const [phone, setPhone] = useState(initial.phone);
  const [message, setMessage] = useState(initial.message);
  const [shortcuts, setShortcuts] = useState(() => initial.shortcuts.map((shortcut, index) => ({ ...shortcut, id: index + 1 })));
  const nextShortcutId = useRef(initial.shortcuts.length + 1);
  const [appearance, setAppearance] = useState(initial.appearance);
  const settings = { phone, message, appearance, shortcuts: shortcuts.map(({ label, message }) => ({ label, message })) };
  const dirty = JSON.stringify(settings) !== JSON.stringify(initial) || draftName.trim() !== (savedDraft?.name ?? '');
  const url = whatsappChatUrl(phone, message);
  const invalidPhone = Boolean(phone.trim()) && !url;
  const panel = whatsappChatEmbed(appearance, phone, message, shortcuts);
  const embed = url ? panel : '';
  const preview = `<main style="padding:24px;color:#0f172a;font:1rem/1.5 system-ui">
    <h1 style="margin:0;font-size:1.25rem">Contact us</h1>
    <p>Have a question? Start a conversation with our team.</p>
    ${panel}
  </main>`;

  useEffect(() => {
    const refresh = () => setDrafts(listWhatsAppDrafts());
    window.addEventListener('storage', refresh);
    return () => window.removeEventListener('storage', refresh);
  }, []);

  function openDraft(id?: string) {
    if (dirty && !window.confirm('Leave this draft without saving your changes?')) return;
    navigate(id ? whatsAppDraftUrl(id) : '/whatsapp-chat', { replace: !id && !draftId });
  }

  function saveDraft(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draftName.trim()) {
      setDraftStatus('Enter a name for this draft.');
      return;
    }
    try {
      const draft = writeWhatsAppDraft({ id: savedDraft?.id ?? createWhatsAppDraftId(), name: draftName, settings });
      if (!savedDraft) {
        navigate(whatsAppDraftUrl(draft.id), { replace: true, state: { draftNotice: 'Draft saved.' } });
        return;
      }
      setSavedDraft(draft);
      setDraftName(draft.name);
      setDrafts(listWhatsAppDrafts());
      setDraftStatus('Draft saved.');
    } catch {
      setDraftStatus('Could not save the draft. Check that browser storage is available.');
    }
  }

  function renameDraft() {
    if (!savedDraft || !draftName.trim()) return;
    const latest = readWhatsAppDraft(savedDraft.id);
    if (!latest) {
      setDraftStatus('This draft is unavailable in this browser.');
      return;
    }
    try {
      const renamed = writeWhatsAppDraft({ ...latest, name: draftName });
      setSavedDraft({ ...savedDraft, name: renamed.name, updatedAt: renamed.updatedAt });
      setDraftName(renamed.name);
      setDrafts(listWhatsAppDrafts());
      setDraftStatus('Draft renamed.');
    } catch {
      setDraftStatus('Could not rename the draft. Check that browser storage is available.');
    }
  }

  function duplicateDraft() {
    if (!savedDraft) return;
    try {
      const name = copyWhatsAppDraftName(draftName.trim() || savedDraft.name, listWhatsAppDrafts());
      const copy = writeWhatsAppDraft({ id: createWhatsAppDraftId(), name, settings });
      navigate(whatsAppDraftUrl(copy.id), { state: { draftNotice: 'Draft duplicated.' } });
    } catch {
      setDraftStatus('Could not duplicate the draft. Check that browser storage is available.');
    }
  }

  function update<Key extends keyof WhatsAppAppearance>(key: Key, value: WhatsAppAppearance[Key]) {
    setAppearance((current) => ({ ...current, [key]: value }));
  }

  function updateShortcut(id: number, key: keyof WhatsAppShortcut, value: string) {
    setShortcuts(current => current.map(shortcut => shortcut.id === id ? { ...shortcut, [key]: value } : shortcut));
  }

  return (
    <StandaloneWidgetBuilder title="WhatsApp Chat" description="Let visitors start a WhatsApp conversation with your team."
      embed={embed} previewPage={preview} previewHeight={420} previewAllowsPopups
      previewHint="Open the panel to try the shortcuts and message field. Continue in WhatsApp opens a new tab."
      settings={
        <div className="space-y-4 text-sm">
          <section aria-labelledby="whatsapp-drafts-title" className="space-y-3 rounded-lg border border-slate-200 p-3">
            <h3 id="whatsapp-drafts-title" className="font-semibold">Saved drafts</h3>
            <p className="text-slate-600">Drafts are saved in this browser.</p>
            {drafts.length > 0 && <label className="grid gap-1 font-medium">Saved WhatsApp drafts
              <select className={widgetField} value={selectedDraftId} onChange={event => setSelectedDraftId(event.target.value)}>
                <option value="">Choose a draft</option>
                {drafts.map(draft => <option key={draft.id} value={draft.id}>{draft.name}</option>)}
              </select>
            </label>}
            <div className="flex flex-wrap gap-2">
              {drafts.length > 0 && <button type="button" className={draftButton}
                disabled={!selectedDraftId || selectedDraftId === savedDraft?.id}
                onClick={() => openDraft(selectedDraftId)}>Open draft</button>}
              <button type="button" className={draftButton} disabled={!draftId && !dirty} onClick={() => openDraft()}>New draft</button>
            </div>
            <form onSubmit={saveDraft} className="space-y-2">
              <label className="grid gap-1 font-medium">Draft name
                <input className={widgetField} value={draftName} maxLength={whatsAppDraftNameLimit}
                  onChange={event => { setDraftName(event.target.value); setDraftStatus(''); }} />
              </label>
              <div className="flex flex-wrap gap-2">
                <button type="submit" className="rounded-lg bg-indigo-700 px-3 py-2 font-semibold text-white hover:bg-indigo-800">Save draft</button>
                {savedDraft && <>
                  <button type="button" className={draftButton} disabled={!draftName.trim() || draftName.trim() === savedDraft.name}
                    onClick={renameDraft}>Rename</button>
                  <button type="button" className={draftButton} onClick={duplicateDraft}>Duplicate</button>
                </>}
              </div>
            </form>
            <p role="status" className="text-slate-600 empty:hidden">{draftStatus}</p>
          </section>
          <label className="grid gap-1 font-medium">WhatsApp phone number
            <input type="tel" className={widgetField} value={phone} onChange={(event) => setPhone(event.target.value)}
              placeholder="+1 202 555 0100" maxLength={32} aria-invalid={invalidPhone} aria-describedby="whatsapp-phone-hint" />
          </label>
          <p id="whatsapp-phone-hint" className={invalidPhone ? 'text-red-700' : 'text-slate-600'}>
            {invalidPhone ? 'Enter a phone number in international format without a leading zero or extension.' :
              'Enter the number registered with WhatsApp, including the country code.'}
          </p>
          <label className="grid gap-1 font-medium">Welcome message
            <textarea className={widgetField} value={appearance.welcome} rows={2} maxLength={240}
              onChange={(event) => update('welcome', event.target.value)} />
          </label>
          <label className="grid gap-1 font-medium">Prefilled message (optional)
            <textarea className={widgetField} value={message} rows={3} maxLength={whatsAppMessageLimit}
              onChange={(event) => setMessage(event.target.value)} />
          </label>
          <fieldset className="space-y-2">
            <legend className="font-semibold">Shortcuts</legend>
            <p className="text-slate-600">Add a label and a prefilled message to show a shortcut in the chat panel.</p>
            {shortcuts.map((shortcut, index) => <fieldset key={shortcut.id} className="space-y-2 rounded-lg border border-slate-200 p-3">
              <legend className="px-1 font-medium">Shortcut {index + 1}</legend>
              <label className="grid gap-1 font-medium">Label
                <input className={widgetField} value={shortcut.label} maxLength={whatsAppShortcutLabelLimit}
                  onChange={(event) => updateShortcut(shortcut.id, 'label', event.target.value)} />
              </label>
              <label className="grid gap-1 font-medium">Prefilled message
                <textarea className={widgetField} value={shortcut.message} rows={2} maxLength={whatsAppMessageLimit}
                  onChange={(event) => updateShortcut(shortcut.id, 'message', event.target.value)} />
              </label>
              <button type="button" className="rounded-lg px-2 py-1 font-semibold text-slate-700 hover:bg-slate-100"
                aria-label={`Remove shortcut ${index + 1}`}
                onClick={() => setShortcuts(current => current.filter(entry => entry.id !== shortcut.id))}>Remove</button>
            </fieldset>)}
            <button type="button" className="rounded-lg border border-slate-300 px-3 py-2 font-semibold hover:bg-slate-50"
              onClick={() => {
                const id = nextShortcutId.current++;
                setShortcuts(current => [...current, { id, label: '', message: '' }]);
              }}>Add shortcut</button>
          </fieldset>
          <label className="grid gap-1 font-medium">Button label
            <input className={widgetField} value={appearance.label} maxLength={48} onChange={(event) => update('label', event.target.value)} />
          </label>
          <label className="grid gap-1 font-medium">Placement
            <select className={widgetField} value={appearance.position}
              onChange={(event) => update('position', event.target.value as WhatsAppAppearance['position'])}>
              <option value="bottom-right">Bottom right</option>
              <option value="bottom-left">Bottom left</option>
              <option value="inline">Inline with your content</option>
            </select>
          </label>
          <div className="flex flex-wrap gap-5">
            <label className="grid gap-1">Button background
              <input type="color" value={appearance.background} onChange={(event) => update('background', event.target.value)} />
            </label>
            <label className="grid gap-1">Text and icon color
              <input type="color" value={appearance.foreground} onChange={(event) => update('foreground', event.target.value)} />
            </label>
          </div>
          {url && <a href={url} target="_blank" rel="noopener noreferrer"
            className="inline-block font-semibold text-indigo-700 hover:underline">Test WhatsApp link</a>}
        </div>
      } />
  );
}
