import { useEffect, useState } from 'react';
import { gangSheetSetupNameLimit, gangSheetSetupPrefix, listGangSheetSetups, readGangSheetSetup, saveGangSheetSetup } from './gangSheetSetups';
import type { GangSheetSetupSnapshot } from './gangSheetSetups';

type Props = {
  snapshot: GangSheetSetupSnapshot;
  disabled: boolean;
  canSave: boolean;
  restore: (snapshot?: GangSheetSetupSnapshot) => void;
};

export default function SavedGangSheetSetups({ snapshot, disabled, canSave, restore }: Props) {
  const [setups, setSetups] = useState(listGangSheetSetups);
  const [activeId, setActiveId] = useState('');
  const [selectedId, setSelectedId] = useState('');
  const [name, setName] = useState('');
  const [message, setMessage] = useState('');
  const dimensions = snapshot.settings.size.width + ' × ' + snapshot.settings.size.length + ' in';

  useEffect(() => {
    function refresh(event: StorageEvent) {
      if (event.key === null || event.key.startsWith(gangSheetSetupPrefix)) setSetups(listGangSheetSetups());
    }
    window.addEventListener('storage', refresh);
    return () => window.removeEventListener('storage', refresh);
  }, []);

  function save(asNew: boolean) {
    try {
      const id = !asNew && activeId ? activeId : window.crypto.randomUUID();
      const setup = saveGangSheetSetup(id, name.trim() || dimensions, snapshot);
      setActiveId(id);
      setSelectedId(id);
      setName(setup.name);
      setSetups(listGangSheetSetups());
      setMessage(setup.name + ' saved in this browser.');
    } catch {
      setMessage('The setup could not be saved. Check that browser storage is available and try again.');
    }
  }

  function open() {
    const setup = readGangSheetSetup(selectedId);
    if (!setup) {
      setSetups(listGangSheetSetups());
      setSelectedId('');
      setMessage('That saved setup is unavailable.');
      return;
    }
    restore(setup);
    setActiveId(setup.id);
    setName(setup.name);
    setMessage(setup.name + ' opened.');
  }

  function startNew() {
    restore();
    setActiveId('');
    setSelectedId('');
    setName('');
    setMessage('New setup ready.');
  }

  return <fieldset disabled={disabled}>
    <legend>Saved setups</legend>
    {setups.length > 0 && <>
      <label htmlFor="gang-sheet-saved-setup">Saved DecoNetwork setups</label>
      <select id="gang-sheet-saved-setup" value={selectedId} onChange={event => setSelectedId(event.target.value)}>
        <option value="">Choose a saved setup</option>
        {setups.map(setup => <option key={setup.id} value={setup.id}>
          {setup.name} ({setup.settings.size.width} × {setup.settings.size.length} in)
        </option>)}
      </select>
      <div className="gang-actions">
        <button type="button" onClick={open} disabled={!selectedId}>Open setup</button>
        <button type="button" onClick={startNew}>New setup</button>
      </div>
    </>}
    <label>Setup name<input value={name} maxLength={gangSheetSetupNameLimit}
      placeholder={canSave ? dimensions : 'Enter a setup name'} onChange={event => setName(event.target.value)} /></label>
    <div className="gang-actions">
      <button type="button" onClick={() => save(false)} disabled={!canSave}>{activeId ? 'Save changes' : 'Save setup'}</button>
      {activeId && <button type="button" onClick={() => save(true)} disabled={!canSave}>Save as new setup</button>}
    </div>
    <p className="gang-note">Setups are saved in this browser and include verified customer links.</p>
    <p className="gang-note" role="status">{message}</p>
  </fieldset>;
}
