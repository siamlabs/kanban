// ---------------------------------------------------------------------------
// state.js — in-memory board state + change notification
// ---------------------------------------------------------------------------

const boardState = {
  columns: [], // [{ id, title, cardIds: [] }]
  cards: {},   // { [id]: { id, title, description, labelIds: [], assignee, archived, createdAt } }
  columnArchives: [], // [{ id, title, cardIds: [] }] — deleted columns
  archivedCards: [],  // [card] — archived cards (with originalColumnId for restore hints)
};

let stateVersion = 0;
const listeners = new Set();

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function getVersion() {
  return stateVersion;
}

function emit() {
  stateVersion++;
  listeners.forEach((fn) => fn());
}

export function getState() {
  return boardState;
}

export function resetState(nextState) {
  boardState.columns = nextState.columns;
  boardState.cards = nextState.cards;
  boardState.columnArchives = nextState.columnArchives;
  boardState.archivedCards = nextState.archivedCards;
  emit();
}

// --- helpers ---------------------------------------------------------------

export function generateId(prefix = 'id') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function findColumn(id) {
  return boardState.columns.find((c) => c.id === id) || null;
}

export function cardIdsInColumn(columnId) {
  const col = findColumn(columnId);
  return col ? col.cardIds : [];
}

export function allCards() {
  return Object.values(boardState.cards);
}

// --- mutations (each emits a change) ---------------------------------------

export function addColumn(title) {
  const col = { id: generateId('col'), title, cardIds: [] };
  boardState.columns.push(col);
  emit();
  return col;
}

export function renameColumn(id, title) {
  const col = findColumn(id);
  if (col) {
    col.title = title;
    emit();
  }
}

export function deleteColumn(id) {
  const idx = boardState.columns.findIndex((c) => c.id === id);
  if (idx === -1) return;
  const [col] = boardState.columns.splice(idx, 1);
  col.archivedAt = Date.now();
  boardState.columnArchives.push(col);
  emit();
}

export function restoreArchivedColumn(id) {
  const idx = boardState.columnArchives.findIndex((c) => c.id === id);
  if (idx === -1) return;
  const [col] = boardState.columnArchives.splice(idx, 1);
  // drop any cards that no longer exist
  col.cardIds = col.cardIds.filter((cid) => boardState.cards[cid] && !boardState.cards[cid].archived);
  boardState.columns.push(col);
  emit();
}

export function permanentDeleteArchivedColumn(id) {
  const idx = boardState.columnArchives.findIndex((c) => c.id === id);
  if (idx === -1) return;
  const [col] = boardState.columnArchives.splice(idx, 1);
  col.cardIds.forEach((cid) => delete boardState.cards[cid]);
  emit();
}

/** Reorder a column: move column with `id` so it sits before `beforeId` (or append when beforeId is null). */
export function moveColumn(id, beforeId) {
  const from = boardState.columns.findIndex((c) => c.id === id);
  if (from === -1) return;
  const [col] = boardState.columns.splice(from, 1);
  if (beforeId === null) {
    boardState.columns.push(col);
  } else {
    const to = boardState.columns.findIndex((c) => c.id === beforeId);
    boardState.columns.splice(to === -1 ? boardState.columns.length : to, 0, col);
  }
  emit();
}

export function createCard({ title, description = '', labelIds = [], assignee = '', columnId }) {
  const card = {
    id: generateId('card'),
    title,
    description,
    labelIds,
    assignee,
    archived: false,
    createdAt: Date.now(),
  };
  boardState.cards[card.id] = card;
  const col = findColumn(columnId);
  if (col) col.cardIds.push(card.id);
  else boardState.columns[0]?.cardIds.push(card.id);
  emit();
  return card;
}

export function updateCard(id, patch) {
  const card = boardState.cards[id];
  if (!card) return null;
  Object.assign(card, patch);
  emit();
  return card;
}

/** Move a card to `columnId`, positioned before `beforeCardId` (or append when null). */
export function moveCard(cardId, columnId, beforeCardId = null) {
  const card = boardState.cards[cardId];
  if (!card) return;

  // remove from any column it is in
  for (const col of boardState.columns) {
    const i = col.cardIds.indexOf(cardId);
    if (i !== -1) col.cardIds.splice(i, 1);
  }

  const target = findColumn(columnId);
  if (!target) return;
  if (beforeCardId === null || !target.cardIds.includes(beforeCardId)) {
    target.cardIds.push(cardId);
  } else {
    const i = target.cardIds.indexOf(beforeCardId);
    target.cardIds.splice(i, 0, cardId);
  }
  emit();
}

export function deleteCard(cardId) {
  const card = boardState.cards[cardId];
  if (!card) return;
  for (const col of boardState.columns) {
    const i = col.cardIds.indexOf(cardId);
    if (i !== -1) col.cardIds.splice(i, 1);
  }
  delete boardState.cards[cardId];
  emit();
}

/** Soft-delete: moves a card into the archive. */
export function archiveCard(cardId) {
  const card = boardState.cards[cardId];
  if (!card || card.archived) return;
  card.archived = true;
  // record the column it is currently in before removing it
  card.originalColumnId = boardState.columns.find((col) => col.cardIds.includes(cardId))?.id || null;
  for (const col of boardState.columns) {
    const i = col.cardIds.indexOf(cardId);
    if (i !== -1) col.cardIds.splice(i, 1);
  }
  boardState.archivedCards.push(card);
  emit();
}

export function restoreArchivedCard(cardId) {
  const idx = boardState.archivedCards.findIndex((c) => c.id === cardId);
  if (idx === -1) return;
  const [card] = boardState.archivedCards.splice(idx, 1);
  card.archived = false;
  // restore into its original column if it still exists, else first column
  let target = findColumn(card.originalColumnId) || boardState.columns[0];
  if (!target) {
    // no columns at all: create a default column so the card has a home
    target = { id: generateId('col'), title: 'To Do', cardIds: [] };
    boardState.columns.push(target);
  }
  card.originalColumnId = undefined;
  target.cardIds.push(card.id);
  emit();
}

export function permanentDeleteArchivedCard(cardId) {
  const idx = boardState.archivedCards.findIndex((c) => c.id === cardId);
  if (idx === -1) return;
  boardState.archivedCards.splice(idx, 1);
  delete boardState.cards[cardId];
  emit();
}
