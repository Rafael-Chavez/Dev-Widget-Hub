import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import { gangSheetCustomerLink, gangSheetStorefront } from './gangSheet';
import { testStorefrontCheckout } from './gangSheetStorefront';
import { createGangSheetSetupBackup, parseGangSheetSetupBackup } from './gangSheetSetupBackup';
import {
  deleteGangSheetSetup, duplicateGangSheetSetup, gangSheetSetupEmbed, gangSheetSetupNameLimit, gangSheetSetupPrefix, listGangSheetSetups,
  gangSheetVerificationKey, readGangSheetSetup, renameGangSheetSetup, restoreGangSheetSetups, saveGangSheetSetup,
  verifySavedGangSheetSetup,
} from './gangSheetSetups';
import type { GangSheetSetupSnapshot, SavedGangSheetSetup } from './gangSheetSetups';

type Props = {
  snapshot: GangSheetSetupSnapshot;
  disabled: boolean;
  canSave: boolean;
  restore: (snapshot?: GangSheetSetupSnapshot) => void;
};
type CopyKind = 'link' | 'embed';
const checkoutFilters = ['All', 'Verified', 'Needs testing'] as const;
type CheckoutFilter = typeof checkoutFilters[number];

function verifiedCustomerLink(setup?: SavedGangSheetSetup) {
  if (!setup?.verifiedKey) return '';
  const { size, product, storefrontPage, branding } = setup.settings;
  return gangSheetCustomerLink(window.location.origin, size, product, storefrontPage, branding);
}

function checkoutStatus(setup: SavedGangSheetSetup): Exclude<CheckoutFilter, 'All'> {
  return setup.verifiedKey ? 'Verified' : 'Needs testing';
}

export default function SavedGangSheetSetups({ snapshot, disabled, canSave, restore }: Props) {
  const [setups, setSetups] = useState(listGangSheetSetups);
  const [filter, setFilter] = useState<CheckoutFilter>('All');
  const [activeId, setActiveId] = useState('');
  const [selectedId, setSelectedId] = useState('');
  const [name, setName] = useState('');
  const [renameName, setRenameName] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [importing, setImporting] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testCart, setTestCart] = useState<{ id: string; url: string }>();
  const testRequest = useRef<AbortController | undefined>(undefined);
  const [manualCopy, setManualCopy] = useState<{ id: string; kind: CopyKind; value: string }>();
  const backupInput = useRef<HTMLInputElement>(null);
  const linkInput = useRef<HTMLInputElement>(null);
  const embedInput = useRef<HTMLTextAreaElement>(null);
  const dimensions = snapshot.settings.size.width + ' × ' + snapshot.settings.size.length + ' in';
  const visibleSetups = filter === 'All' ? setups : setups.filter(setup => checkoutStatus(setup) === filter);
  const selectedSetup = visibleSetups.find(setup => setup.id === selectedId);
  const selectedLink = verifiedCustomerLink(selectedSetup);
  const selectedEmbed = selectedSetup ? gangSheetSetupEmbed(window.location.origin, selectedSetup.settings) : '';
  const canTest = !!selectedSetup && !!gangSheetVerificationKey(selectedSetup.settings);
  const visibleCopy = manualCopy?.id === selectedId &&
    manualCopy.value === (manualCopy.kind === 'link' ? selectedLink : selectedEmbed) ? manualCopy : undefined;

  useEffect(() => {
    if (!visibleCopy) return;
    const input = visibleCopy.kind === 'link' ? linkInput.current : embedInput.current;
    input?.focus();
    input?.select();
  }, [visibleCopy]);

  useEffect(() => () => testRequest.current?.abort(), []);

  useEffect(() => {
    function refresh(event: StorageEvent) {
      if (event.key !== null && !event.key.startsWith(gangSheetSetupPrefix)) return;
      const saved = listGangSheetSetups();
      setSetups(saved);
      setActiveId(id => saved.some(setup => setup.id === id) ? id : '');
      setSelectedId(id => saved.some(setup => setup.id === id) ? id : '');
    }
    window.addEventListener('storage', refresh);
    return () => window.removeEventListener('storage', refresh);
  }, []);

  function save(asNew: boolean) {
    try {
      const id = !asNew && activeId ? activeId : window.crypto.randomUUID();
      const verifiedKey = snapshot.verifiedKey ?? (activeId ? readGangSheetSetup(activeId)?.verifiedKey : undefined);
      const setup = saveGangSheetSetup(id, name.trim() || dimensions, { ...snapshot, verifiedKey });
      setActiveId(id);
      setSelectedId(id);
      setName(setup.name);
      setRenameName(null);
      setSetups(listGangSheetSetups());
      setMessage(setup.name + ' saved in this browser.');
    } catch {
      setMessage('The setup could not be saved. Check that browser storage is available and try again.');
    }
  }

  function setupUnavailable() {
    setSetups(listGangSheetSetups());
    setSelectedId('');
    setRenameName(null);
    if (activeId === selectedId) setActiveId('');
    setMessage('That saved setup is unavailable.');
  }

  function open() {
    const setup = readGangSheetSetup(selectedId);
    if (!setup) {
      setupUnavailable();
      return;
    }
    restore(setup);
    setActiveId(setup.id);
    setName(setup.name);
    setRenameName(null);
    setMessage(setup.name + ' opened.');
  }

  async function copySavedValue(kind: CopyKind) {
    const setup = readGangSheetSetup(selectedId);
    if (!setup) {
      setupUnavailable();
      return;
    }
    const value = kind === 'link' ? verifiedCustomerLink(setup) : gangSheetSetupEmbed(window.location.origin, setup.settings);
    if (value !== (kind === 'link' ? selectedLink : selectedEmbed)) {
      setSetups(listGangSheetSetups());
    }
    setManualCopy(undefined);
    if (!value) {
      setMessage(kind === 'link' ? 'Verify this setup with Test Add to Cart before copying its customer link.'
        : 'Open this setup and complete its product settings to generate embed code.');
      return;
    }
    try {
      await navigator.clipboard.writeText(value);
      setMessage((kind === 'link' ? 'Customer link' : 'Embed code') + ' copied for ' + setup.name + '.');
    } catch {
      setManualCopy({ id: setup.id, kind, value });
      setMessage(kind === 'link' ? 'Copy the customer link from the text field.' : 'Copy the embed code from the text field.');
    }
  }

  async function testSavedSetup() {
    if (testRequest.current) return;
    const setup = readGangSheetSetup(selectedId);
    if (!setup) {
      setupUnavailable();
      return;
    }
    const { size, product, storefrontPage, uploadField, quantityInput } = setup.settings;
    const storefront = gangSheetStorefront(product, storefrontPage, size);
    const testedKey = gangSheetVerificationKey(setup.settings);
    if (!storefront || !testedKey) {
      setSetups(listGangSheetSetups());
      setMessage('Open this setup and save the checkout fields before testing.');
      return;
    }

    const request = new AbortController();
    testRequest.current = request;
    setTesting(true);
    setTestCart(undefined);
    setMessage('Sending a sample PNG for ' + setup.name + '…');
    try {
      const result = await testStorefrontCheckout(storefront.url, storefront.product.id, {
        ...size, uploadField: uploadField.trim(), quantityInput: quantityInput.trim(),
      }, request.signal);
      if (request.signal.aborted) return;
      if (result.ok || result.checkCart) {
        setTestCart({ id: setup.id, url: storefront.url.origin + '/shop/verify' });
      }
      if (!result.ok) {
        setMessage(result.checkCart ? 'Check the storefront cart for the sample item before testing again.'
          : 'The test stopped. Check the storefront window for details.');
        return;
      }
      try {
        const saved = verifySavedGangSheetSetup(setup.id, testedKey);
        setSetups(listGangSheetSetups());
        setMessage(saved ? 'The cart confirmed the sample PNG. Review the cart and remove the sample item.'
          : 'The cart confirmed the sample PNG. The saved setup changed during the test. Remove the sample item before testing again.');
      } catch {
        setMessage('The cart confirmed the sample PNG, but verification could not be saved. Review the cart and remove the sample item.');
      }
    } catch (error) {
      if (!request.signal.aborted) setMessage(error instanceof Error ? error.message : 'Could not test checkout.');
    } finally {
      testRequest.current = undefined;
      if (!request.signal.aborted) setTesting(false);
    }
  }

  function startNew() {
    restore();
    setActiveId('');
    setSelectedId('');
    setName('');
    setRenameName(null);
    setMessage('New setup ready.');
  }

  function rename() {
    if (!renameName?.trim()) return;
    try {
      const setup = renameGangSheetSetup(selectedId, renameName);
      if (!setup) {
        setupUnavailable();
        return;
      }
      setSetups(listGangSheetSetups());
      if (activeId === setup.id) setName(setup.name);
      setRenameName(null);
      setMessage('Setup renamed to ' + setup.name + '.');
    } catch {
      setMessage('The setup could not be renamed. Check that browser storage is available and try again.');
    }
  }

  function duplicate() {
    try {
      const copy = duplicateGangSheetSetup(selectedId, window.crypto.randomUUID());
      if (!copy) {
        setupUnavailable();
        return;
      }
      setSetups(listGangSheetSetups());
      setSelectedId(copy.id);
      setRenameName(null);
      setMessage(copy.name + ' saved. Choose Open setup to edit it.');
    } catch {
      setMessage('The setup could not be duplicated. Check that browser storage is available and try again.');
    }
  }

  function remove() {
    const setup = readGangSheetSetup(selectedId);
    if (!setup) {
      setupUnavailable();
      return;
    }

    const { width, length } = setup.settings.size;
    if (!window.confirm(`Delete “${setup.name}” (${width} × ${length} in) from this browser?`)) return;

    try {
      const removed = deleteGangSheetSetup(setup);
      const saved = listGangSheetSetups();
      setSetups(saved);
      if (!saved.some(value => value.id === setup.id)) {
        setSelectedId('');
        setRenameName(null);
        if (activeId === setup.id) setActiveId('');
      }
      setMessage(removed ? setup.name + ' deleted.' : 'The saved setup changed. Review it before deleting.');
    } catch {
      setMessage('The setup could not be deleted. Check that browser storage is available and try again.');
    }
  }

  function exportBackup() {
    const saved = listGangSheetSetups();
    if (!saved.length) {
      setMessage('There are no saved setups to export.');
      return;
    }
    const url = URL.createObjectURL(new Blob([createGangSheetSetupBackup(saved)], { type: 'application/json' }));
    const download = document.createElement('a');
    download.href = url;
    download.download = 'deconetwork-setups-' + new Date().toISOString().slice(0, 10) + '.json';
    document.body.appendChild(download);
    try {
      download.click();
      setMessage('Setup backup downloaded.');
    } finally {
      download.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
  }

  async function importBackup(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file || importing || disabled) return;
    setImporting(true);
    setMessage('');
    try {
      const contents = await file.text().catch(() => { throw new Error('Could not read the setup backup.'); });
      const restored = parseGangSheetSetupBackup(contents);
      if (!restored.length) {
        setMessage('This backup contains no setups.');
        return;
      }
      let result;
      try {
        result = restoreGangSheetSetups(restored);
      } catch {
        throw new Error('Could not restore the backup. Check that browser storage is available and has enough space.');
      }
      setSetups(listGangSheetSetups());
      setMessage(`Imported ${result.imported} ${result.imported === 1 ? 'setup' : 'setups'}.` +
        (result.skipped ? ` Skipped ${result.skipped} already saved in this browser.` : ''));
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not import the setup backup.');
    } finally {
      setImporting(false);
    }
  }

  return <fieldset disabled={disabled || importing || testing}>
    <legend>Saved setups</legend>
    {setups.length > 0 && <>
      <div className="gang-actions gang-setup-filters" role="group" aria-label="Filter saved setups by checkout status">
        {checkoutFilters.map(value => <button type="button" key={value} aria-pressed={filter === value}
          onClick={() => setFilter(value)}>{value}</button>)}
      </div>
      <div className="gang-saved-picker-heading">
        <label htmlFor="gang-sheet-saved-setup">Saved DecoNetwork setups</label>
        {selectedSetup && <span className="gang-checkout-status" data-verified={!!selectedSetup.verifiedKey}>
          {checkoutStatus(selectedSetup)}
        </span>}
      </div>
      <select id="gang-sheet-saved-setup" value={selectedSetup?.id ?? ''} disabled={!visibleSetups.length} onChange={event => {
        setSelectedId(event.target.value);
        setRenameName(null);
        setManualCopy(undefined);
      }}>
        <option value="">Choose a saved setup</option>
        {visibleSetups.map(setup => <option key={setup.id} value={setup.id}>
          {setup.name} ({setup.settings.size.width} × {setup.settings.size.length} in) — {checkoutStatus(setup)}
        </option>)}
      </select>
      {!visibleSetups.length && <p className="gang-note" role="status">No setups match this checkout status.</p>}
      <div className="gang-actions">
        <button type="button" onClick={open} disabled={!selectedSetup}>Open setup</button>
        <button type="button" disabled={!selectedLink} onClick={() => void copySavedValue('link')}>Copy customer link</button>
        <button type="button" disabled={!selectedEmbed} onClick={() => void copySavedValue('embed')}>Copy embed code</button>
        <button type="button" disabled={!canTest} onClick={() => void testSavedSetup()}>{testing ? 'Testing Add to Cart…' : 'Test Add to Cart'}</button>
        <button type="button" onClick={startNew}>New setup</button>
        <button type="button" disabled={!selectedSetup}
          onClick={() => { setRenameName(selectedSetup?.name ?? null); setMessage(''); }}>Rename setup</button>
        <button type="button" onClick={duplicate} disabled={!selectedSetup}>Duplicate setup</button>
        <button type="button" onClick={remove} disabled={!selectedSetup}>Delete setup</button>
      </div>
      {selectedSetup && !selectedLink && <p className="gang-note">{canTest
        ? 'Test Add to Cart for this setup to enable copying its link.'
        : 'Save the storefront page, PNG upload field, and quantity option to test this setup.'}</p>}
      {canTest && <p className="gang-note">The cart test adds one sample sheet and stops at the storefront cart.</p>}
      {testCart && testCart.id === selectedId &&
        <a className="gang-button" href={testCart.url} target="_blank" rel="noreferrer">View test cart</a>}
      {visibleCopy?.kind === 'link' && <label>Saved customer link<input ref={linkInput} value={visibleCopy.value} readOnly /></label>}
      {visibleCopy?.kind === 'embed' && <label>Saved embed code<textarea ref={embedInput} value={visibleCopy.value} readOnly rows={6} /></label>}
      {selectedSetup && renameName !== null && <>
        <label>New setup name<input value={renameName} maxLength={gangSheetSetupNameLimit}
          onChange={event => setRenameName(event.target.value)}
          onKeyDown={event => {
            if (event.key === 'Enter' && renameName.trim() !== selectedSetup.name) rename();
            if (event.key === 'Escape') setRenameName(null);
          }} /></label>
        <div className="gang-actions">
          <button type="button" disabled={!renameName.trim() || renameName.trim() === selectedSetup.name}
            onClick={rename}>Save new name</button>
          <button type="button" onClick={() => setRenameName(null)}>Cancel rename</button>
        </div>
      </>}
    </>}
    <label>Setup name<input value={name} maxLength={gangSheetSetupNameLimit}
      placeholder={canSave ? dimensions : 'Enter a setup name'} onChange={event => setName(event.target.value)} /></label>
    <div className="gang-actions">
      <button type="button" onClick={() => save(false)} disabled={!canSave}>{activeId ? 'Save changes' : 'Save setup'}</button>
      {activeId && <button type="button" onClick={() => save(true)} disabled={!canSave}>Save as new setup</button>}
    </div>
    <div className="gang-actions">
      <button type="button" onClick={exportBackup} disabled={!setups.length}>Export JSON</button>
      <button type="button" onClick={() => backupInput.current?.click()}>{importing ? 'Importing…' : 'Import JSON'}</button>
      <input ref={backupInput} aria-label="DecoNetwork setup backup file" type="file" accept=".json,application/json"
        hidden onChange={event => void importBackup(event)} />
    </div>
    <p className="gang-note">Setups are saved in this browser and include verified customer links.</p>
    <p className="gang-note" role="status">{message}</p>
  </fieldset>;
}
