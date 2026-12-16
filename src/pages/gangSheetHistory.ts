import type { Placement, SheetItem } from './gangSheet';

type Change = { id: string; before: Placement; after: Placement };
type Step = { changes: Change[] } | { copies: SheetItem[] } | { before: SheetItem[]; after: SheetItem[] };
type UpdateItems = (items: SheetItem[]) => SheetItem[];
type History = {
  items: SheetItem[];
  undo: Step[];
  redo: Step[];
  pending?: { group: string; before: SheetItem[] };
};
type Action =
  | { type: 'edit'; update: UpdateItems; group?: string }
  | { type: 'finish'; group: string }
  | { type: 'contents'; update: UpdateItems }
  | { type: 'populate'; copies: SheetItem[] }
  | { type: 'populate-sheet'; items: SheetItem[] }
  | { type: 'undo' | 'redo' };

export const emptySheetHistory: History = { items: [], undo: [], redo: [] };
const undoLimit = 50;

function placement({ x, y, width, height, rotated }: Placement): Placement {
  return { x, y, width, height, rotated };
}

function changesBetween(before: SheetItem[], after: SheetItem[]) {
  const originals = new Map(before.map((item) => [item.id, item]));
  const changes: Change[] = [];
  for (const item of after) {
    const old = originals.get(item.id);
    if (old && (old.x !== item.x || old.y !== item.y || old.width !== item.width ||
        old.height !== item.height || old.rotated !== item.rotated)) {
      changes.push({ id: item.id, before: placement(old), after: placement(item) });
    }
  }
  return changes;
}

export function hasPendingLayoutEdit(history: History) {
  return Boolean(history.pending && changesBetween(history.pending.before, history.items).length);
}

function record(history: History, before: SheetItem[]) {
  const changes = changesBetween(before, history.items);
  return changes.length
    ? { ...history, undo: [...history.undo.slice(1 - undoLimit), { changes }], redo: [], pending: undefined }
    : { ...history, pending: undefined };
}

function finish(history: History) {
  return history.pending ? record(history, history.pending.before) : history;
}

export function gangSheetHistory(history: History, action: Action): History {
  if (action.type === 'finish') return history.pending?.group === action.group ? finish(history) : history;
  if (action.type === 'edit') {
    const current = action.group && action.group === history.pending?.group ? history : finish(history);
    const items = action.update(current.items);
    if (action.group) {
      return { ...current, items, pending: current.pending ?? { group: action.group, before: current.items } };
    }
    return record({ ...current, items }, current.items);
  }
  const current = finish(history);
  if (action.type === 'contents') {
    const items = action.update(current.items);
    if (items === current.items) return current;
    const ids = new Set(items.map(({ id }) => id));
    const undo: Step[] = [];
    for (const step of current.undo) {
      if ('copies' in step) {
        const copies = step.copies.filter(({ id }) => ids.has(id));
        if (copies.length) undo.push({ copies });
      } else if ('changes' in step) {
        const changes = step.changes.filter(({ id }) => ids.has(id));
        if (changes.length) undo.push({ changes });
      }
    }
    return { items, undo, redo: [] };
  }

  if (action.type === 'populate') {
    if (!action.copies.length) return current;
    return {
      items: [...current.items, ...action.copies],
      undo: [...current.undo.slice(1 - undoLimit), { copies: action.copies }],
      redo: [],
    };
  }

  if (action.type === 'populate-sheet') {
    const items = action.items;
    const unchanged = items.length === current.items.length
      && items.every((item, index) => item.id === current.items[index].id)
      && !changesBetween(current.items, items).length;
    if (unchanged) return current;
    return {
      items,
      undo: [...current.undo.slice(1 - undoLimit), { before: current.items, after: items }],
      redo: [],
    };
  }

  const undoing = action.type === 'undo';
  const source = undoing ? current.undo : current.redo;
  const step = source[source.length - 1];
  if (!step) return current;
  let items: SheetItem[];
  if ('copies' in step) {
    const ids = new Set(step.copies.map(({ id }) => id));
    items = undoing ? current.items.filter(({ id }) => !ids.has(id)) : [...current.items, ...step.copies];
  } else if ('changes' in step) {
    const layouts = new Map(step.changes.map((change) => [change.id, undoing ? change.before : change.after]));
    items = current.items.map((item) => ({ ...item, ...layouts.get(item.id) }));
  } else {
    items = undoing ? step.before : step.after;
  }
  return undoing
    ? { items, undo: source.slice(0, -1), redo: [...current.redo, step] }
    : { items, undo: [...current.undo, step], redo: source.slice(0, -1) };
}
