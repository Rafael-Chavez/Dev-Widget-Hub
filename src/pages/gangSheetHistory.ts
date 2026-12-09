import type { Placement, SheetItem } from './gangSheet';

type Change = { id: string; before: Placement; after: Placement };
type UpdateItems = (items: SheetItem[]) => SheetItem[];
type History = {
  items: SheetItem[];
  undo: Change[][];
  redo: Change[][];
  pending?: { group: string; before: SheetItem[] };
};
type Action =
  | { type: 'edit'; update: UpdateItems; group?: string }
  | { type: 'finish'; group: string }
  | { type: 'contents'; update: UpdateItems }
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
    ? { ...history, undo: [...history.undo.slice(1 - undoLimit), changes], redo: [], pending: undefined }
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
    const undo = current.undo.map((step) => step.filter(({ id }) => ids.has(id))).filter((step) => step.length);
    return { items, undo, redo: [] };
  }

  const undoing = action.type === 'undo';
  const source = undoing ? current.undo : current.redo;
  const step = source[source.length - 1];
  if (!step) return current;
  const layouts = new Map(step.map((change) => [change.id, undoing ? change.before : change.after]));
  const items = current.items.map((item) => ({ ...item, ...layouts.get(item.id) }));
  return undoing
    ? { items, undo: source.slice(0, -1), redo: [...current.redo, step] }
    : { items, undo: [...current.undo, step], redo: source.slice(0, -1) };
}
