import type { Placement, SheetItem } from './gangSheet';
import { emptySheetHistory, gangSheetHistory, hasPendingLayoutEdit } from './gangSheetHistory';

const first: SheetItem = {
  id: 'first', name: 'first.png', image: document.createElement('img'),
  x: 0, y: 0, width: 4, height: 2, rotated: false,
};
const second = { ...first, id: 'second' };
const initial = { ...emptySheetHistory, items: [first, second] };
const edit = (change: Partial<Placement>, group?: string) => ({
  type: 'edit' as const, group, update: (items: SheetItem[]) =>
    items.map((item) => item.id === first.id ? { ...item, ...change } : item),
});

test('records each gesture as one undo step and replays moves, resizes, and rotation in order', () => {
  let history = gangSheetHistory(initial, edit({ x: 1 }, 'pointer-move'));
  history = gangSheetHistory(history, edit({ x: 2, y: 1 }, 'pointer-move'));
  expect(hasPendingLayoutEdit(history)).toBe(true);
  expect(history.undo).toHaveLength(0);
  history = gangSheetHistory(history, { type: 'finish', group: 'pointer-move' });
  history = gangSheetHistory(history, edit({ width: 5, height: 2.5 }, 'pointer-resize'));
  history = gangSheetHistory(history, edit({ width: 6, height: 3 }, 'pointer-resize'));
  history = gangSheetHistory(history, { type: 'finish', group: 'pointer-resize' });
  history = gangSheetHistory(history, edit({ rotated: true }));
  expect(history.undo).toHaveLength(3);

  history = gangSheetHistory(history, { type: 'undo' });
  expect(history.items[0]).toMatchObject({ x: 2, y: 1, width: 6, height: 3, rotated: false });
  history = gangSheetHistory(history, { type: 'undo' });
  expect(history.items[0]).toMatchObject({ x: 2, y: 1, width: 4, height: 2 });
  history = gangSheetHistory(history, { type: 'undo' });
  expect(history.items).toEqual(initial.items);
  history = gangSheetHistory(history, { type: 'redo' });
  history = gangSheetHistory(history, { type: 'redo' });
  history = gangSheetHistory(history, { type: 'redo' });
  expect(history.items[0]).toMatchObject({ x: 2, y: 1, width: 6, height: 3, rotated: true });
});

test('preserves redo after a no-op gesture and clears it after a new layout edit', () => {
  let history = gangSheetHistory(initial, edit({ x: 1 }));
  history = gangSheetHistory(history, { type: 'undo' });
  history = gangSheetHistory(history, edit({ x: 2 }, 'input'));
  history = gangSheetHistory(history, edit({ x: 0 }, 'input'));
  history = gangSheetHistory(history, { type: 'finish', group: 'input' });
  expect(history.redo).toHaveLength(1);
  history = gangSheetHistory(history, edit({ y: 2 }, 'input'));
  history = gangSheetHistory(history, { type: 'undo' });
  expect(history.items).toEqual(initial.items);
  expect(history.redo).toHaveLength(1);
  expect(gangSheetHistory(history, { type: 'redo' }).items[0]).toMatchObject({ x: 0, y: 2 });
});

test('keeps other layout history when artwork is removed', () => {
  let history = gangSheetHistory(initial, {
    type: 'edit', update: (items) => items.map((item) => ({ ...item, y: 3 })),
  });
  history = gangSheetHistory(history, { type: 'contents', update: (items) => items.filter((item) => item.id !== first.id) });
  history = gangSheetHistory(history, { type: 'undo' });
  expect(history.items).toEqual([second]);
  expect(gangSheetHistory(history, { type: 'redo' }).items).toEqual([{ ...second, y: 3 }]);
});

test('undoes and restores all populated copies in one step', () => {
  const copies = [{ ...first, id: 'third', x: 5 }, { ...first, id: 'fourth', x: 10 }];
  let history = gangSheetHistory(initial, { type: 'populate', copies });
  expect(history.items).toEqual([...initial.items, ...copies]);
  history = gangSheetHistory(history, { type: 'undo' });
  expect(history.items).toEqual(initial.items);
  history = gangSheetHistory(history, { type: 'redo' });
  expect(history.items).toEqual([...initial.items, ...copies]);
  history = gangSheetHistory(history, {
    type: 'contents', update: (items) => items.filter(({ id }) => id !== 'third'),
  });
  history = gangSheetHistory(history, { type: 'undo' });
  history = gangSheetHistory(history, { type: 'redo' });
  expect(history.items).toEqual([...initial.items, copies[1]]);
});

test('undoes and redoes a whole-sheet population with added, removed, and moved placements', () => {
  const arranged = [{ ...first, y: 3 }, { ...second, id: 'third', x: 5 }];
  let history = gangSheetHistory(initial, { type: 'populate-sheet', items: arranged });
  expect(history.items).toEqual(arranged);
  history = gangSheetHistory(history, { type: 'undo' });
  expect(history.items).toEqual(initial.items);
  history = gangSheetHistory(history, { type: 'redo' });
  expect(history.items).toEqual(arranged);
  history = gangSheetHistory(history, { type: 'populate-sheet', items: arranged.map(item => ({ ...item })) });
  expect(history.undo).toHaveLength(1);
});
