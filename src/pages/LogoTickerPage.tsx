import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import './LogoTickerPage.css';

import { gridColumnOptions, renderLogoTicker, tickerLink } from './logoTickerEmbed';
import type { Logo, LogoTickerSettings } from './logoTickerEmbed';
import { createLogoTickerBackup, parseLogoTickerBackup } from './logoTickerBackup';
import {
  copyLogoTickerDraftName, listLogoTickerDrafts, logoTickerDraftNameLimit, logoTickerDraftUrl,
  readLogoTickerDraft, readLogoTickerDraftsForBackup, renameLogoTickerDraft, restoreLogoTickerDrafts, saveLogoTickerDraft,
} from './logoTickerDrafts';
import type { LogoTickerDraftInfo } from './logoTickerDrafts';

const defaultSettings: LogoTickerSettings = {
  layout: 'ticker',
  gridColumnsDesktop: 'auto',
  gridColumnsMobile: 'auto',
  speed: 20,
  scrollDirection: 'left',
  pauseOnHover: true,
  logoSize: 60,
  spacing: 60,
  logoSizeMobile: 40,
  spacingMobile: 40,
  bgColor: '#ffffff',
  bgType: 'solid',
  gradientColor1: '#3498db',
  gradientColor2: '#9b59b6',
  gradientDirection: 90,
  cornerStyle: '0',
  cornerRadius: 0,
  logoColorScheme: 'original',
  openInNewTab: true,
};

const emptyLogos: Logo[] = [];

function LogoTickerPage() {
  const [params] = useSearchParams();
  const { key } = useLocation();
  const draftId = params.get('draft');
  return <LogoTickerEditor key={draftId ? 'draft:' + draftId : key} draftId={draftId} />;
}

function LogoTickerEditor({ draftId }: { draftId: string | null }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [showTemplates, setShowTemplates] = useState(true);
  const [activeTab, setActiveTab] = useState<'content' | 'layout' | 'style'>('content');
  const [logos, setLogos] = useState(emptyLogos);
  const [settings, setSettings] = useState(defaultSettings);
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'mobile'>('desktop');
  const [copyStatus, setCopyStatus] = useState('');
  const [savedDraft, setSavedDraft] = useState<LogoTickerDraftInfo | null>(null);
  const [savedContent, setSavedContent] = useState({ logos: emptyLogos, settings: defaultSettings });
  const [drafts, setDrafts] = useState<LogoTickerDraftInfo[]>([]);
  const [draftName, setDraftName] = useState('');
  const [selectedId, setSelectedId] = useState('');
  const [draftStatus, setDraftStatus] = useState<string>(location.state?.draftNotice ?? '');
  const [loadingDraft, setLoadingDraft] = useState(Boolean(draftId));
  const [savingDraft, setSavingDraft] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [backupAction, setBackupAction] = useState<'import' | 'export' | null>(null);
  const [backupStatus, setBackupStatus] = useState('');
  const backupInput = useRef<HTMLInputElement | null>(null);
  const [drag, setDrag] = useState<{ sourceId: string; targetId?: string } | null>(null);
  const [reorderStatus, setReorderStatus] = useState('');
  const moveButton = useRef<HTMLButtonElement | null>(null);
  const draftBusy = savingDraft || uploading || backupAction !== null;
  const dirty = logos !== savedContent.logos || settings !== savedContent.settings ||
    draftName.trim() !== (savedDraft?.name ?? '');

  useEffect(() => {
    let current = true;
    const refresh = () => {
      listLogoTickerDrafts().then((entries) => {
        if (current) setDrafts(entries);
      }).catch(() => {
        if (current) setDraftStatus('Saved drafts are unavailable in this browser.');
      });
    };
    refresh();
    window.addEventListener('focus', refresh);
    if (draftId) {
      readLogoTickerDraft(draftId).then((draft) => {
        if (!current) return;
        if (!draft) {
          setDraftStatus('This draft could not be found in this browser.');
          return;
        }
        const restored = { logos: draft.logos, settings: { ...defaultSettings, ...draft.settings } };
        setSavedDraft({ id: draft.id, name: draft.name, updatedAt: draft.updatedAt });
        setSelectedId(draft.id);
        setDraftName(draft.name);
        setSavedContent(restored);
        setSettings(restored.settings);
        setLogos(restored.logos);
        setShowTemplates(false);
      }).catch(() => {
        if (current) setDraftStatus('Could not open the draft. Check that browser storage is available.');
      }).finally(() => {
        if (current) setLoadingDraft(false);
      });
    }
    return () => {
      current = false;
      window.removeEventListener('focus', refresh);
    };
  }, [draftId]);

  useLayoutEffect(() => {
    moveButton.current?.focus();
    moveButton.current = null;
  }, [logos]);

  function moveLogo(sourceId: string, targetId: string, button?: HTMLButtonElement) {
    const from = logos.findIndex(({ id }) => id === sourceId);
    const to = logos.findIndex(({ id }) => id === targetId);
    if (draftBusy || from < 0 || to < 0 || from === to) return;

    const reordered = [...logos];
    const [item] = reordered.splice(from, 1);
    reordered.splice(to, 0, item);
    moveButton.current = button ?? null;
    setLogos(reordered);
    setCopyStatus('');
    const label = (item.type === 'image' ? item.alt : item.text)?.trim() || 'Item';
    setReorderStatus(`${label} moved to position ${to + 1} of ${reordered.length}.`);
  }

  function startLogoDrag(event: React.DragEvent, sourceId: string) {
    if (draftBusy || logos.length < 2) {
      event.preventDefault();
      return;
    }
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', sourceId);
    setDrag({ sourceId });
  }

  function dragOverLogo(event: React.DragEvent, targetId: string) {
    if (!drag || drag.sourceId === targetId || draftBusy) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
    if (drag.targetId !== targetId) setDrag({ ...drag, targetId });
  }

  function dropOnLogo(event: React.DragEvent, targetId: string) {
    if (!drag) return;
    event.preventDefault();
    moveLogo(drag.sourceId, targetId);
    setDrag(null);
  }

  function leaveEditor(destination: string, replace = false) {
    if (dirty && !window.confirm('Leave this ticker without saving your changes?')) return;
    navigate(destination, { replace });
  }

  async function exportBackup() {
    if (draftBusy) return;
    setBackupAction('export');
    setBackupStatus('');
    try {
      const saved = await readLogoTickerDraftsForBackup();
      if (!saved.length) {
        setBackupStatus('There are no saved drafts to export.');
        return;
      }
      const url = URL.createObjectURL(new Blob([createLogoTickerBackup(saved)], { type: 'application/json' }));
      const download = document.createElement('a');
      download.href = url;
      download.download = 'logo-ticker-drafts-' + new Date().toISOString().slice(0, 10) + '.json';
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

  async function importBackup(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file || draftBusy) return;
    setBackupAction('import');
    setBackupStatus('');
    try {
      const contents = await file.text().catch(() => { throw new Error('Could not read the backup file.'); });
      const saved = parseLogoTickerBackup(contents);
      if (!saved.length) {
        setBackupStatus('This backup contains no drafts.');
        return;
      }
      const { imported, skipped } = await restoreLogoTickerDrafts(saved).catch(() => {
        throw new Error('Could not restore the backup. Check browser storage and available space. No drafts were restored.');
      });
      const summary = `Imported ${imported} ${imported === 1 ? 'draft' : 'drafts'}.` +
        (skipped ? ` Skipped ${skipped} already saved in this browser.` : '');
      setBackupStatus(summary);
      await listLogoTickerDrafts().then(setDrafts, () => {
        setBackupStatus(summary + ' Reload the builder to refresh the list.');
      });
    } catch (error) {
      setBackupStatus(error instanceof Error ? error.message : 'Could not import the backup.');
    } finally {
      setBackupAction(null);
    }
  }

  async function writeDraft(action: 'save' | 'rename' | 'duplicate') {
    setDraftStatus('');
    if (!draftName.trim() && action !== 'duplicate') {
      setDraftStatus('Enter a name for this draft.');
      return;
    }
    if (draftBusy || (action !== 'save' && !savedDraft)) return;
    setSavingDraft(true);
    const content = { logos, settings };
    try {
      if (action === 'duplicate' && savedDraft) {
        const existing = await listLogoTickerDrafts();
        const name = copyLogoTickerDraftName(draftName.trim() || savedDraft.name, existing);
        const copy = await saveLogoTickerDraft(name, content);
        navigate(logoTickerDraftUrl(copy.id), { state: { draftNotice: 'Draft duplicated.' } });
        return;
      }
      const updated = action === 'rename' && savedDraft
        ? await renameLogoTickerDraft(savedDraft.id, draftName)
        : await saveLogoTickerDraft(draftName, content, savedDraft?.id);
      if (!savedDraft) {
        navigate(logoTickerDraftUrl(updated.id), { replace: true, state: { draftNotice: 'Draft saved.' } });
        return;
      }
      if (action === 'save') setSavedContent(content);
      setSavedDraft(updated);
      setDraftName(updated.name);
      setDrafts((entries) => [updated, ...entries.filter(({ id }) => id !== updated.id)]);
      setDraftStatus(action === 'rename' ? 'Draft renamed.' : 'Draft saved.');
    } catch {
      setDraftStatus('Could not ' + action + ' the draft. Check that this browser has space available for your logos.');
    } finally {
      setSavingDraft(false);
    }
  }

  const gradientPresets = [
    { angle: 248, color1: '#3d48e4', color2: '#ee4975' },
    { angle: 248, color1: '#ff4f4f', color2: '#cb6cff' },
    { angle: 248, color1: '#ffb100', color2: '#ffef91' },
    { angle: 248, color1: '#198a3f', color2: '#669945' },
    { angle: 292, color1: '#526ecb', color2: '#32418d' },
    { angle: 248, color1: '#08747f', color2: '#27a590' },
    { angle: 248, color1: '#2bb1b2', color2: '#2553b3' },
    { angle: 248, color1: '#d9354d', color2: '#d99717' },
    { angle: 248, color1: '#f7f9fc', color2: '#e4e5ea' },
    { angle: 248, color1: '#707b8c', color2: '#4e5565' },
    { angle: 248, color1: '#52545a', color2: '#111111' }
  ];

  const applyTemplate = (templateId: string) => {
    if (templateId === 'colorful') {
      const defaultLogos: Logo[] = [
        { id: '1', type: 'image', alt: 'LOGO 1', url: createPlaceholderLogo('LOGO 1', '#3498db') },
        { id: '2', type: 'image', alt: 'LOGO 2', url: createPlaceholderLogo('LOGO 2', '#e74c3c') },
        { id: '3', type: 'image', alt: 'LOGO 3', url: createPlaceholderLogo('LOGO 3', '#2ecc71') },
        { id: '4', type: 'image', alt: 'LOGO 4', url: createPlaceholderLogo('LOGO 4', '#f39c12') },
        { id: '5', type: 'image', alt: 'LOGO 5', url: createPlaceholderLogo('LOGO 5', '#9b59b6') },
        { id: '6', type: 'image', alt: 'LOGO 6', url: createPlaceholderLogo('LOGO 6', '#1abc9c') }
      ];
      setLogos(defaultLogos);
      setSettings(defaultSettings);
    } else if (templateId === 'gradient') {
      const gradientLogos: Logo[] = [
        { id: '1', type: 'image', alt: 'BRAND 1', url: createPlaceholderLogo('BRAND 1', '#ffffff') },
        { id: '2', type: 'image', alt: 'BRAND 2', url: createPlaceholderLogo('BRAND 2', '#ffffff') },
        { id: '3', type: 'image', alt: 'BRAND 3', url: createPlaceholderLogo('BRAND 3', '#ffffff') },
        { id: '4', type: 'image', alt: 'BRAND 4', url: createPlaceholderLogo('BRAND 4', '#ffffff') },
        { id: '5', type: 'image', alt: 'BRAND 5', url: createPlaceholderLogo('BRAND 5', '#ffffff') }
      ];
      setLogos(gradientLogos);
      setSettings({
        ...defaultSettings,
        speed: 25,
        logoSize: 70,
        spacing: 80,
        logoSizeMobile: 50,
        spacingMobile: 50,
        bgType: 'gradient',
        gradientColor1: '#3d48e4',
        gradientColor2: '#ee4975',
        gradientDirection: 248,
        cornerStyle: '8',
      });
    } else if (templateId === 'dark') {
      const darkLogos: Logo[] = [
        { id: '1', type: 'image', alt: 'TECH', url: createPlaceholderLogo('TECH', '#10b981') },
        { id: '2', type: 'image', alt: 'START', url: createPlaceholderLogo('START', '#3b82f6') },
        { id: '3', type: 'image', alt: 'INNOV', url: createPlaceholderLogo('INNOV', '#8b5cf6') },
        { id: '4', type: 'image', alt: 'CLOUD', url: createPlaceholderLogo('CLOUD', '#06b6d4') },
        { id: '5', type: 'image', alt: 'AI PRO', url: createPlaceholderLogo('AI PRO', '#f59e0b') },
        { id: '6', type: 'image', alt: 'CODE', url: createPlaceholderLogo('CODE', '#ec4899') }
      ];
      setLogos(darkLogos);
      setSettings({
        ...defaultSettings,
        speed: 30,
        logoSize: 65,
        spacing: 70,
        logoSizeMobile: 45,
        spacingMobile: 45,
        bgColor: '#1e1e1e',
        cornerStyle: '8',
      });
    } else if (templateId === 'minimal') {
      const minimalLogos: Logo[] = [
        { id: '1', type: 'image', alt: 'BRAND', url: createPlaceholderLogo('BRAND', '#333333') },
        { id: '2', type: 'image', alt: 'STUDIO', url: createPlaceholderLogo('STUDIO', '#333333') },
        { id: '3', type: 'image', alt: 'AGENCY', url: createPlaceholderLogo('AGENCY', '#333333') },
        { id: '4', type: 'image', alt: 'DESIGN', url: createPlaceholderLogo('DESIGN', '#333333') }
      ];
      setLogos(minimalLogos);
      setSettings({
        ...defaultSettings,
        speed: 18,
        logoSize: 55,
        spacing: 90,
        logoSizeMobile: 40,
        spacingMobile: 60,
        bgColor: '#f5f5f5',
        logoColorScheme: 'grayscale',
      });
    } else if (templateId === 'blank') {
      setLogos(emptyLogos);
      setSettings(defaultSettings);
    }
    setCopyStatus('');
    setActiveTab('content');
    setShowTemplates(false);
  };

  const createPlaceholderLogo = (text: string, color: string): string => {
    const canvas = document.createElement('canvas');
    canvas.width = 200;
    canvas.height = 80;
    const ctx = canvas.getContext('2d');
    if (!ctx) return '';

    ctx.fillStyle = color;
    ctx.fillRect(0, 0, 200, 80);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 100, 40);

    return canvas.toDataURL();
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []).filter((file) => file.type.startsWith('image/'));
    e.target.value = '';
    if (!files.length) return;
    setUploading(true);
    setDraftStatus('');
    try {
      const added = await Promise.all(files.map((file) => new Promise<Logo | null>((resolve) => {
        const reader = new FileReader();
        reader.onload = () => {
          resolve(typeof reader.result === 'string' ? {
            id: Date.now().toString() + Math.random(),
            type: 'image',
            alt: file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' '),
            url: reader.result,
          } : null);
        };
        reader.onerror = reader.onabort = () => resolve(null);
        reader.readAsDataURL(file);
      })));
      const validLogos = added.filter((logo): logo is Logo => logo !== null);
      setLogos((previous) => [...previous, ...validLogos]);
      if (validLogos.length !== files.length) setDraftStatus('Some images could not be read. Try adding them again.');
    } catch {
      setDraftStatus('The images could not be read. Try adding them again.');
    } finally {
      setUploading(false);
    }
  };

  const addTextItem = () => {
    const newTextItem: Logo = {
      id: Date.now().toString() + Math.random(),
      type: 'text',
      text: 'Sample Text',
      textColor: '#000000',
      fontSize: 24,
      fontWeight: 'bold'
    };
    setLogos(prev => [...prev, newTextItem]);
  };

  const updateItem = (id: string, field: 'alt' | 'text' | 'textColor' | 'fontSize' | 'fontWeight', value: string | number) => {
    setLogos(prev => prev.map(logo =>
      logo.id === id ? { ...logo, [field]: value } : logo
    ));
  };

  const removeLogo = (id: string) => {
    setLogos(prev => prev.filter(logo => logo.id !== id));
  };

  const updateLogoLink = (id: string, link: string) => {
    setLogos(prev => prev.map(logo =>
      logo.id === id ? { ...logo, link } : logo
    ));
  };

  const resetToDefaults = () => {
    if (window.confirm('Reset to default logos and settings?')) {
      const defaultLogos: Logo[] = [
        { id: '1', type: 'image', alt: 'LOGO 1', url: createPlaceholderLogo('LOGO 1', '#3498db') },
        { id: '2', type: 'image', alt: 'LOGO 2', url: createPlaceholderLogo('LOGO 2', '#e74c3c') },
        { id: '3', type: 'image', alt: 'LOGO 3', url: createPlaceholderLogo('LOGO 3', '#2ecc71') },
        { id: '4', type: 'image', alt: 'LOGO 4', url: createPlaceholderLogo('LOGO 4', '#f39c12') },
        { id: '5', type: 'image', alt: 'LOGO 5', url: createPlaceholderLogo('LOGO 5', '#9b59b6') },
        { id: '6', type: 'image', alt: 'LOGO 6', url: createPlaceholderLogo('LOGO 6', '#1abc9c') }
      ];
      setLogos(defaultLogos);
      setSettings(defaultSettings);
      setCopyStatus('');
    }
  };

  const embedCode = useMemo(() => showTemplates ? '' : renderLogoTicker(logos, settings), [logos, settings, showTemplates]);
  const previewCode = useMemo(() => embedCode ? renderLogoTicker(logos, settings, previewDevice) : '',
    [embedCode, logos, previewDevice, settings]);
  const previewHeight = settings.layout === 'grid' ? 420 : Math.max(
    previewDevice === 'mobile' ? settings.logoSizeMobile : settings.logoSize,
    ...logos.map((logo) => logo.type === 'text' ? Math.min(logo.fontSize || 24, 72) * 1.4 : 0),
  ) + 124;
  const invalidLinks = logos.some((logo) => logo.link?.trim() && !tickerLink(logo.link));

  async function copyEmbedCode() {
    try {
      await navigator.clipboard.writeText(embedCode);
      setCopyStatus('Embed code copied.');
    } catch {
      setCopyStatus('Select and copy the embed code below.');
    }
  }

  const draftPanel = (
    <section className="ticker-drafts" aria-labelledby="ticker-drafts-heading" aria-busy={draftBusy}>
      <h2 id="ticker-drafts-heading">Saved drafts</h2>
      <p>Drafts and uploaded logos are saved in this browser.</p>
      {drafts.length > 0 && (
        <div className="ticker-draft-row">
          <label>
            Saved Logo Tickers
            <select value={selectedId} disabled={draftBusy} onChange={(event) => setSelectedId(event.target.value)}>
              <option value="">Choose a draft</option>
              {drafts.map((draft) => <option key={draft.id} value={draft.id}>{draft.name}</option>)}
            </select>
          </label>
          <button type="button" disabled={draftBusy || !selectedId || selectedId === savedDraft?.id}
            onClick={() => leaveEditor(logoTickerDraftUrl(selectedId))}>Open draft</button>
        </div>
      )}
      {!showTemplates && (
        <form onSubmit={(event) => { event.preventDefault(); void writeDraft('save'); }}>
          <label>
            Draft name
            <input value={draftName} maxLength={logoTickerDraftNameLimit} disabled={draftBusy}
              onChange={(event) => { setDraftName(event.target.value); setDraftStatus(''); }} />
          </label>
          <div className="ticker-draft-actions">
            <button className="copy-btn" type="submit" disabled={draftBusy}>Save draft</button>
            {savedDraft && (
              <>
                <button type="button" disabled={draftBusy || !draftName.trim() || draftName.trim() === savedDraft.name}
                  onClick={() => void writeDraft('rename')}>Rename</button>
                <button type="button" disabled={draftBusy} onClick={() => void writeDraft('duplicate')}>Duplicate</button>
              </>
            )}
          </div>
        </form>
      )}
      <p role="status" className="ticker-draft-status">
        {uploading ? 'Adding images…' : savingDraft ? 'Saving draft…' : draftStatus ||
          (showTemplates && !drafts.length ? 'No saved drafts yet.' : '')}
      </p>
      <div className="ticker-draft-actions">
        <button type="button" disabled={draftBusy || !drafts.length} onClick={() => void exportBackup()}>Export JSON</button>
        <button type="button" disabled={draftBusy} onClick={() => backupInput.current?.click()}>Import JSON</button>
        <input ref={backupInput} type="file" accept=".json,application/json" aria-label="Logo Ticker backup file"
          hidden onChange={(event) => void importBackup(event)} />
      </div>
      <p role="status" className="ticker-draft-status">
        {backupAction === 'export' ? 'Preparing backup…' : backupAction === 'import' ? 'Importing backup…' : backupStatus}
      </p>
    </section>
  );

  if (loadingDraft) {
    return <div className="templates-page"><p role="status">Opening draft…</p></div>;
  }

  if (showTemplates) {
    return (
      <div className="templates-page">
        <div className="templates-header">
          <button className="back-btn-templates" onClick={() => navigate('/')}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M19 12H5M12 19l-7-7 7-7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            Back to Home
          </button>
          <h1>Choose a Template</h1>
          <p>Select a pre-designed template to get started quickly</p>
        </div>

        {draftPanel}
        <div className="templates-grid">
          <div className="template-card" onClick={() => applyTemplate('colorful')}>
            <div className="template-preview">
              <div className="template-ticker-demo" style={{ background: '#ffffff' }}>
                <div className="template-ticker-track">
                  <div style={{ background: '#3498db', width: '80px', height: '32px', borderRadius: '4px' }}></div>
                  <div style={{ background: '#e74c3c', width: '80px', height: '32px', borderRadius: '4px' }}></div>
                  <div style={{ background: '#2ecc71', width: '80px', height: '32px', borderRadius: '4px' }}></div>
                  <div style={{ background: '#f39c12', width: '80px', height: '32px', borderRadius: '4px' }}></div>
                </div>
              </div>
              <div className="template-overlay">
                <button className="template-select-btn">Use Template</button>
              </div>
            </div>
            <div className="template-info">
              <h3>Colorful Showcase</h3>
              <p>Vibrant multi-colored logos on clean white background</p>
            </div>
          </div>

          <div className="template-card" onClick={() => applyTemplate('gradient')}>
            <div className="template-preview">
              <div className="template-ticker-demo" style={{ background: 'linear-gradient(248deg, #3d48e4, #ee4975)' }}>
                <div className="template-ticker-track">
                  <div style={{ background: '#ffffff', width: '80px', height: '32px', borderRadius: '4px' }}></div>
                  <div style={{ background: '#ffffff', width: '80px', height: '32px', borderRadius: '4px' }}></div>
                  <div style={{ background: '#ffffff', width: '80px', height: '32px', borderRadius: '4px' }}></div>
                </div>
              </div>
              <div className="template-overlay">
                <button className="template-select-btn">Use Template</button>
              </div>
            </div>
            <div className="template-info">
              <h3>Gradient Modern</h3>
              <p>Bold gradient background with white logos</p>
            </div>
          </div>

          <div className="template-card" onClick={() => applyTemplate('dark')}>
            <div className="template-preview">
              <div className="template-ticker-demo" style={{ background: '#1e1e1e' }}>
                <div className="template-ticker-track">
                  <div style={{ background: '#10b981', width: '80px', height: '32px', borderRadius: '4px' }}></div>
                  <div style={{ background: '#3b82f6', width: '80px', height: '32px', borderRadius: '4px' }}></div>
                  <div style={{ background: '#8b5cf6', width: '80px', height: '32px', borderRadius: '4px' }}></div>
                </div>
              </div>
              <div className="template-overlay">
                <button className="template-select-btn">Use Template</button>
              </div>
            </div>
            <div className="template-info">
              <h3>Dark Tech</h3>
              <p>Dark background with tech-inspired neon accents</p>
            </div>
          </div>

          <div className="template-card" onClick={() => applyTemplate('minimal')}>
            <div className="template-preview">
              <div className="template-ticker-demo" style={{ background: '#f5f5f5' }}>
                <div className="template-ticker-track">
                  <div style={{ background: '#d0d0d0', width: '80px', height: '32px', borderRadius: '4px' }}></div>
                  <div style={{ background: '#d0d0d0', width: '80px', height: '32px', borderRadius: '4px' }}></div>
                  <div style={{ background: '#d0d0d0', width: '80px', height: '32px', borderRadius: '4px' }}></div>
                </div>
              </div>
              <div className="template-overlay">
                <button className="template-select-btn">Use Template</button>
              </div>
            </div>
            <div className="template-info">
              <h3>Minimal Grayscale</h3>
              <p>Clean minimalist design with grayscale aesthetic</p>
            </div>
          </div>

          <div className="template-card" onClick={() => applyTemplate('blank')}>
            <div className="template-preview blank-template">
              <svg width="80" height="80" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <rect x="3" y="3" width="18" height="18" rx="2" stroke="currentColor" strokeWidth="2" strokeDasharray="4 4"/>
                <path d="M12 8v8M8 12h8" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
              </svg>
              <div className="template-overlay">
                <button className="template-select-btn">Start Blank</button>
              </div>
            </div>
            <div className="template-info">
              <h3>Blank Canvas</h3>
              <p>Start from scratch with a blank template</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="logo-ticker-container">
      <div className="sidebar">
        <div className="sidebar-header">
          <h1>Logo Showcase</h1>
          <button className="home-btn" disabled={draftBusy} onClick={() => leaveEditor('/')}>
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M9.293 2.293a1 1 0 011.414 0l7 7A1 1 0 0117 11h-1v6a1 1 0 01-1 1h-2a1 1 0 01-1-1v-3a1 1 0 00-1-1H9a1 1 0 00-1 1v3a1 1 0 01-1 1H5a1 1 0 01-1-1v-6H3a1 1 0 01-.707-1.707l7-7z"/>
            </svg>
            Home
          </button>
        </div>

        <div className="tab-navigation">
          <button
            className={`tab-nav-btn ${activeTab === 'content' ? 'active' : ''}`}
            onClick={() => setActiveTab('content')}
          >
            Content
          </button>
          <button
            className={`tab-nav-btn ${activeTab === 'layout' ? 'active' : ''}`}
            onClick={() => setActiveTab('layout')}
          >
            Layout
          </button>
          <button
            className={`tab-nav-btn ${activeTab === 'style' ? 'active' : ''}`}
            onClick={() => setActiveTab('style')}
          >
            Style
          </button>
        </div>

        <div className="tab-content" inert={draftBusy}>
          {activeTab === 'content' && (
            <div className="tab-pane active">
              <div className="content-section">
                <h3 className="section-title">Link Behavior</h3>
                <div className="segmented-control">
                  <div className="segmented-option">
                    <input
                      type="radio"
                      id="newTab"
                      name="linkBehavior"
                      checked={settings.openInNewTab === true}
                      onChange={() => setSettings({...settings, openInNewTab: true})}
                    />
                    <label htmlFor="newTab">New Tab</label>
                  </div>
                  <div className="segmented-option">
                    <input
                      type="radio"
                      id="sameTab"
                      name="linkBehavior"
                      checked={settings.openInNewTab === false}
                      onChange={() => setSettings({...settings, openInNewTab: false})}
                    />
                    <label htmlFor="sameTab">Same Tab</label>
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '10px', marginBottom: '20px' }}>
                <button className="add-logo-btn" style={{ flex: 1 }} onClick={() => document.getElementById('fileInput')?.click()}>
                  <span>+ Add Image</span>
                </button>
                <button className="add-logo-btn" style={{ flex: 1 }} onClick={addTextItem}>
                  <span>+ Add Text</span>
                </button>
              </div>
              <input
                type="file"
                id="fileInput"
                accept="image/*"
                multiple
                style={{display: 'none'}}
                onChange={handleFileUpload}
              />

              <div className="content-section">
                <h3 className="section-title" id="ticker-items-heading">Your Items</h3>
                {logos.length > 1 && <p className="logo-order-help">Drag an item to a new position or use the arrow buttons.</p>}
                <p role="status" className="sr-only">{reorderStatus}</p>
                <div className="logo-grid" role="list" aria-labelledby="ticker-items-heading">
                  {logos.length === 0 ? (
                    <div className="empty-state" role="listitem"><p>No items added yet</p></div>
                  ) : (
                    logos.map((logo, index) => (
                      <div key={logo.id} className="logo-grid-item" role="listitem"
                        data-dragging={drag?.sourceId === logo.id || undefined}
                        data-drop-target={drag?.targetId === logo.id || undefined}
                        onDragOver={(event) => dragOverLogo(event, logo.id)}
                        onDragLeave={(event) => {
                          const next = event.relatedTarget;
                          if (drag?.targetId === logo.id && !(next instanceof Node && event.currentTarget.contains(next))) {
                            setDrag({ sourceId: drag.sourceId });
                          }
                        }}
                        onDrop={(event) => dropOnLogo(event, logo.id)}>
                        {logos.length > 1 && (
                          <div className="logo-order-controls">
                            <span className="logo-drag-handle" draggable aria-hidden="true" title="Drag to reorder"
                              onDragStart={(event) => startLogoDrag(event, logo.id)} onDragEnd={() => setDrag(null)}>⠿</span>
                            <span aria-hidden="true">{index + 1}</span>
                            <button type="button" aria-label={`Move item ${index + 1} earlier`}
                              aria-disabled={index === 0}
                              onClick={(event) => {
                                const previous = logos[index - 1];
                                if (previous) moveLogo(logo.id, previous.id, event.currentTarget);
                              }}>↑</button>
                            <button type="button" aria-label={`Move item ${index + 1} later`}
                              aria-disabled={index === logos.length - 1}
                              onClick={(event) => {
                                const next = logos[index + 1];
                                if (next) moveLogo(logo.id, next.id, event.currentTarget);
                              }}>↓</button>
                          </div>
                        )}
                        <button type="button" className="remove-logo" aria-label="Remove item" onClick={() => removeLogo(logo.id)}>×</button>
                        {logo.type === 'image' ? (
                          <>
                            <img src={logo.url} alt={logo.alt || 'Logo'} draggable={false} />
                            <input
                              type="text"
                              className="logo-link-input"
                              placeholder="Logo description"
                              aria-label="Logo description"
                              value={logo.alt || ''}
                              onChange={(e) => updateItem(logo.id, 'alt', e.target.value)}
                            />
                            <input
                              type="url"
                              className="logo-link-input"
                              placeholder="Add link (optional)"
                              aria-invalid={Boolean(logo.link?.trim() && !tickerLink(logo.link))}
                              value={logo.link || ''}
                              onChange={(e) => updateLogoLink(logo.id, e.target.value)}
                            />
                          </>
                        ) : (
                          <>
                            <div className="logo-text-preview" style={{
                              width: '100%',
                              height: '80px',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              backgroundColor: '#f5f5f5',
                              borderRadius: '8px',
                              fontSize: logo.fontSize + 'px',
                              fontWeight: logo.fontWeight,
                              color: logo.textColor,
                              padding: '10px'
                            }}>
                              {logo.text}
                            </div>
                            <input
                              type="text"
                              className="logo-link-input"
                              placeholder="Text content"
                              value={logo.text || ''}
                              onChange={(e) => updateItem(logo.id, 'text', e.target.value)}
                              style={{ marginBottom: '5px' }}
                            />
                            <div className="logo-text-style-controls">
                              <input
                                type="color"
                                value={logo.textColor || '#000000'}
                                onChange={(e) => updateItem(logo.id, 'textColor', e.target.value)}
                                title="Text Color"
                                style={{ height: '30px', cursor: 'pointer' }}
                              />
                              <input
                                type="number"
                                placeholder="Size"
                                value={logo.fontSize || 24}
                                onChange={(e) => updateItem(logo.id, 'fontSize', parseInt(e.target.value))}
                                style={{ padding: '5px' }}
                                min="12"
                                max="72"
                              />
                              <select
                                value={logo.fontWeight || 'bold'}
                                onChange={(e) => updateItem(logo.id, 'fontWeight', e.target.value)}
                                style={{ padding: '5px' }}
                              >
                                <option value="normal">Normal</option>
                                <option value="bold">Bold</option>
                                <option value="900">Black</option>
                              </select>
                            </div>
                            <input
                              type="url"
                              className="logo-link-input"
                              placeholder="Add link (optional)"
                              aria-invalid={Boolean(logo.link?.trim() && !tickerLink(logo.link))}
                              value={logo.link || ''}
                              onChange={(e) => updateLogoLink(logo.id, e.target.value)}
                            />
                          </>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>

              <button className="templates-btn" onClick={() => leaveEditor('/logo-ticker', !draftId)}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M19 12H5M12 19l-7-7 7-7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
                Back to Templates
              </button>
              <button className="reset-btn" onClick={resetToDefaults}>Reset to Default</button>
            </div>
          )}

          {activeTab === 'layout' && (
            <div className="tab-pane active">
              <div className="content-section">
                <div className="control-group">
                  <label htmlFor="ticker-display-layout">Display layout</label>
                  <select id="ticker-display-layout" className="logo-link-input" value={settings.layout}
                    onChange={(event) => {
                      const layout = event.target.value === 'grid' ? 'grid' : 'ticker';
                      setSettings((current) => ({ ...current, layout }));
                    }}>
                    <option value="ticker">Scrolling ticker</option>
                    <option value="grid">Static grid</option>
                  </select>
                </div>
                {settings.layout === 'grid' && (
                  <>
                    {([
                      { device: 'desktop', key: 'gridColumnsDesktop', label: 'Desktop columns' },
                      { device: 'mobile', key: 'gridColumnsMobile', label: 'Mobile columns' },
                    ] as const).map(({ device, key, label }) => (
                      <div className="control-group" key={key}>
                        <label htmlFor={key}>{label}</label>
                        <select id={key} className="logo-link-input" value={settings[key]}
                          onChange={(event) => {
                            const value = event.target.value === 'auto' ? 'auto' : Number(event.target.value);
                            setSettings((current) => ({ ...current, [key]: value }));
                          }}>
                          {gridColumnOptions[device].map((option) => (
                            <option key={option} value={option}>{option === 'auto' ? 'Auto' : option}</option>
                          ))}
                        </select>
                      </div>
                    ))}
                  </>
                )}
              </div>
              {settings.layout === 'ticker' && (
                <div className="content-section">
                  <h3 className="section-title">Animation</h3>
                  <div className="control-group">
                    <label htmlFor="speed">
                      <span className="control-label-text">Transition Speed</span>
                      <span className="control-value">{settings.speed}s</span>
                    </label>
                    <input
                      type="range"
                      id="speed"
                      min="5"
                      max="60"
                      value={settings.speed}
                      onChange={(e) => setSettings({...settings, speed: parseInt(e.target.value)})}
                    />
                  </div>
                  <div className="control-group">
                    <label htmlFor="ticker-scroll-direction">Scroll direction</label>
                    <select id="ticker-scroll-direction" className="logo-link-input" value={settings.scrollDirection}
                      onChange={(event) => {
                        const scrollDirection = event.target.value === 'right' ? 'right' : 'left';
                        setSettings((current) => ({ ...current, scrollDirection }));
                      }}>
                      <option value="left">Left</option>
                      <option value="right">Right</option>
                    </select>
                  </div>
                  <div className="control-group">
                    <label>
                      Pause on hover
                      <input type="checkbox" checked={settings.pauseOnHover}
                        onChange={(event) => {
                          const pauseOnHover = event.target.checked;
                          setSettings((current) => ({ ...current, pauseOnHover }));
                        }} />
                    </label>
                  </div>
                </div>
              )}

              <div className="content-section">
                <h3 className="section-title">Logo Size</h3>
                <div className="control-group">
                  <label htmlFor="logoSize">
                    <span className="control-label-text">Desktop Height</span>
                    <span className="control-value">{settings.logoSize}px</span>
                  </label>
                  <input
                    type="range"
                    id="logoSize"
                    min="20"
                    max="200"
                    value={settings.logoSize}
                    onChange={(e) => setSettings({...settings, logoSize: parseInt(e.target.value)})}
                  />
                </div>

                <div className="control-group">
                  <label htmlFor="logoSizeMobile">
                    <span className="control-label-text">Mobile Height</span>
                    <span className="control-value">{settings.logoSizeMobile}px</span>
                  </label>
                  <input
                    type="range"
                    id="logoSizeMobile"
                    min="20"
                    max="150"
                    value={settings.logoSizeMobile}
                    onChange={(e) => setSettings({...settings, logoSizeMobile: parseInt(e.target.value)})}
                  />
                </div>
              </div>

              <div className="content-section">
                <h3 className="section-title">Spacing</h3>
                <div className="control-group">
                  <label htmlFor="spacing">
                    <span className="control-label-text">Desktop Spacing</span>
                    <span className="control-value">{settings.spacing}px</span>
                  </label>
                  <input
                    type="range"
                    id="spacing"
                    min="10"
                    max="200"
                    value={settings.spacing}
                    onChange={(e) => setSettings({...settings, spacing: parseInt(e.target.value)})}
                  />
                </div>

                <div className="control-group">
                  <label htmlFor="spacingMobile">
                    <span className="control-label-text">Mobile Spacing</span>
                    <span className="control-value">{settings.spacingMobile}px</span>
                  </label>
                  <input
                    type="range"
                    id="spacingMobile"
                    min="10"
                    max="150"
                    value={settings.spacingMobile}
                    onChange={(e) => setSettings({...settings, spacingMobile: parseInt(e.target.value)})}
                  />
                </div>
              </div>
            </div>
          )}

          {activeTab === 'style' && (
            <div className="tab-pane active">
              <div className="content-section">
                <h3 className="section-title">Logo Color Scheme</h3>
                <div className="segmented-control">
                  <div className="segmented-option">
                    <input
                      type="radio"
                      id="colorOriginal"
                      name="logoColorScheme"
                      checked={settings.logoColorScheme === 'original'}
                      onChange={() => setSettings({...settings, logoColorScheme: 'original'})}
                    />
                    <label htmlFor="colorOriginal">Original</label>
                  </div>
                  <div className="segmented-option">
                    <input
                      type="radio"
                      id="colorGrayscale"
                      name="logoColorScheme"
                      checked={settings.logoColorScheme === 'grayscale'}
                      onChange={() => setSettings({...settings, logoColorScheme: 'grayscale'})}
                    />
                    <label htmlFor="colorGrayscale">Grayscale</label>
                  </div>
                </div>
              </div>

              <div className="content-section">
                <h3 className="section-title">Background</h3>
                <div className="segmented-control">
                  <div className="segmented-option">
                    <input
                      type="radio"
                      id="bgTypeSolid"
                      name="bgType"
                      checked={settings.bgType === 'solid'}
                      onChange={() => setSettings({...settings, bgType: 'solid'})}
                    />
                    <label htmlFor="bgTypeSolid">Color</label>
                  </div>
                  <div className="segmented-option">
                    <input
                      type="radio"
                      id="bgTypeGradient"
                      name="bgType"
                      checked={settings.bgType === 'gradient'}
                      onChange={() => setSettings({...settings, bgType: 'gradient'})}
                    />
                    <label htmlFor="bgTypeGradient">Gradient</label>
                  </div>
                </div>
              </div>

              {settings.bgType === 'solid' ? (
                <div className="content-section">
                  <div className="control-group">
                    <input
                      type="color"
                      id="bgColor"
                      value={settings.bgColor}
                      onChange={(e) => setSettings({...settings, bgColor: e.target.value})}
                    />
                  </div>
                </div>
              ) : (
                <>
                  <div className="content-section">
                    <div className="gradient-presets">
                      {gradientPresets.map((preset, index) => (
                        <div
                          key={index}
                          className="gradient-preset"
                          style={{background: `linear-gradient(${preset.angle}deg, ${preset.color1}, ${preset.color2})`}}
                          onClick={() => setSettings({
                            ...settings,
                            gradientColor1: preset.color1,
                            gradientColor2: preset.color2,
                            gradientDirection: preset.angle
                          })}
                        />
                      ))}
                    </div>
                  </div>

                  <div className="content-section">
                    <div className="control-group">
                      <label>
                        <span className="control-label-text">Colors</span>
                        <div className="color-handler-group">
                          <div className="color-handler" style={{backgroundColor: settings.gradientColor1}}>
                            <input
                              type="color"
                              value={settings.gradientColor1}
                              onChange={(e) => setSettings({...settings, gradientColor1: e.target.value})}
                            />
                          </div>
                          <span className="color-divider">—</span>
                          <div className="color-handler" style={{backgroundColor: settings.gradientColor2}}>
                            <input
                              type="color"
                              value={settings.gradientColor2}
                              onChange={(e) => setSettings({...settings, gradientColor2: e.target.value})}
                            />
                          </div>
                        </div>
                      </label>
                    </div>
                  </div>

                  <div className="content-section">
                    <div className="control-group">
                      <label htmlFor="gradientDirection">
                        <span className="control-label-text">Direction</span>
                        <span className="control-value">{settings.gradientDirection}°</span>
                      </label>
                      <input
                        type="range"
                        id="gradientDirection"
                        min="0"
                        max="360"
                        step="15"
                        value={settings.gradientDirection}
                        onChange={(e) => setSettings({...settings, gradientDirection: parseInt(e.target.value)})}
                      />
                    </div>
                  </div>
                </>
              )}

              <div className="content-section">
                <div className="control-group">
                  <label>
                    <span className="control-label-text">Corner Radius</span>
                    <div className="corner-icons">
                      <div className="corner-icon-option">
                        <input
                          type="radio"
                          id="cornerSquare"
                          name="cornerStyle"
                          checked={settings.cornerStyle === '0'}
                          onChange={() => setSettings({...settings, cornerStyle: '0'})}
                        />
                        <label htmlFor="cornerSquare">
                          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M15.833 4.167V17.5h-1.568V5.735H2.5V4.167z"></path>
                          </svg>
                        </label>
                      </div>
                      <div className="corner-icon-option">
                        <input
                          type="radio"
                          id="cornerRounded"
                          name="cornerStyle"
                          checked={settings.cornerStyle === '8'}
                          onChange={() => setSettings({...settings, cornerStyle: '8'})}
                        />
                        <label htmlFor="cornerRounded">
                          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M9.82 4.167a6.013 6.013 0 0 1 6.01 5.839l.003.174v7.32h-1.568v-7.32a4.445 4.445 0 0 0-4.289-4.442l-.156-.003H2.5V4.167h7.32Z"></path>
                          </svg>
                        </label>
                      </div>
                      <div className="corner-icon-option">
                        <input
                          type="radio"
                          id="cornerCircular"
                          name="cornerStyle"
                          checked={settings.cornerStyle === '50'}
                          onChange={() => setSettings({...settings, cornerStyle: '50'})}
                        />
                        <label htmlFor="cornerCircular">
                          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M3.284 4.167c6.856 0 12.428 5.498 12.547 12.326l.002.223v.784h-1.568v-.784c0-5.994-4.803-10.866-10.77-10.979l-.21-.002H2.5V4.167h.784Z"></path>
                          </svg>
                        </label>
                      </div>
                      <div className="corner-icon-option">
                        <input
                          type="radio"
                          id="cornerCustom"
                          name="cornerStyle"
                          checked={settings.cornerStyle === 'custom'}
                          onChange={() => setSettings({...settings, cornerStyle: 'custom'})}
                        />
                        <label htmlFor="cornerCustom">
                          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M3.864 8.333a1.363 1.363 0 1 1 0 2.726 1.363 1.363 0 0 1 0-2.726Zm6.136 0a1.363 1.363 0 1 1 .001 2.726A1.363 1.363 0 0 1 10 8.333Zm6.136 0a1.363 1.363 0 1 1 .001 2.726 1.363 1.363 0 0 1 0-2.726Z"></path>
                          </svg>
                        </label>
                      </div>
                    </div>
                  </label>
                </div>

                {settings.cornerStyle === 'custom' && (
                  <div className="corner-custom-slider active">
                    <div className="control-group">
                      <label htmlFor="cornerRadius">
                        <span className="control-label-text">Custom Radius</span>
                        <span className="control-value">{settings.cornerRadius}px</span>
                      </label>
                      <input
                        type="range"
                        id="cornerRadius"
                        min="0"
                        max="100"
                        value={settings.cornerRadius}
                        onChange={(e) => setSettings({...settings, cornerRadius: parseInt(e.target.value)})}
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="main-content">
        <div className="preview-area">
          {draftPanel}
          <section className="export-section" aria-labelledby="ticker-preview-heading">
            <div className="ticker-preview-header">
              <h2 id="ticker-preview-heading">Live preview</h2>
              <div className="ticker-preview-controls" role="group" aria-label="Preview device">
                <button type="button" aria-pressed={previewDevice === 'desktop'} onClick={() => setPreviewDevice('desktop')}>Desktop</button>
                <button type="button" aria-pressed={previewDevice === 'mobile'} onClick={() => setPreviewDevice('mobile')}>Mobile</button>
              </div>
            </div>
            {previewCode ? (
              <iframe className="ticker-preview-frame" title="Logo Ticker preview" sandbox="allow-scripts"
                data-device={previewDevice} style={{ height: previewHeight }}
                srcDoc={'<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head>' +
                  '<body style="margin:0;background:#f8fafc">' + previewCode + '</body></html>'} />
            ) : <p className="ticker-preview-empty">Add an image or text item to preview your ticker.</p>}
          </section>

          <section className="export-section" aria-labelledby="ticker-embed-heading">
            <h2 id="ticker-embed-heading">Embed Code</h2>
            {embedCode ? (
              <>
                <p>{settings.layout === 'grid' ? 'Paste the snippet into a custom HTML block.' :
                  'Paste the snippet into a custom HTML block that supports scripts.'}</p>
                {invalidLinks && <p role="alert">Use an HTTP or HTTPS link, or a path on your site. Items with invalid links appear without a link.</p>}
                <textarea className="code-box" aria-label="Generated Logo Ticker embed" readOnly value={embedCode} rows={7}
                  onFocus={(event) => event.currentTarget.select()} />
                <button className="copy-btn" type="button" onClick={copyEmbedCode}>Copy to Clipboard</button>
                <span className="ticker-copy-status" role="status">{copyStatus}</span>
              </>
            ) : <p>Add an item to generate your embed code.</p>}
          </section>
        </div>
      </div>
    </div>
  );
};

export default LogoTickerPage;
