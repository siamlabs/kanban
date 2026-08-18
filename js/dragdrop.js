// ---------------------------------------------------------------------------
// dragdrop.js — HTML5 drag-and-drop for cards and column headers
// ---------------------------------------------------------------------------

import { moveCard, moveColumn } from './state.js';

const CARD_DRAG_TYPE = 'application/x-kanban-card';
const COLUMN_DRAG_TYPE = 'application/x-kanban-column';

// Guard: some browsers fire a click right after a drop, which would
// unintentionally open the card editor. Suppress clicks for a brief window.
let suppressClickUntil = 0;

/** What is currently being dragged (dataTransfer data is only readable on drop). */
let activeDrag = { type: null, id: null };

export function justDragged() {
  return Date.now() < suppressClickUntil;
}

/** Returns the element a drag event points at (guards against text-node targets). */
function elementFromEvent(e) {
  if (e.target instanceof Element) return e.target;
  if (e.target?.nodeType === Node.TEXT_NODE) return e.target.parentElement;
  return null;
}

/**
 * Wire up drag-and-drop on the board.
 * @param {() => HTMLElement} getBoardEl - returns the live board element
 */
export function setupDragDrop(getBoardEl) {
  const board = getBoardEl();

  board.addEventListener('dragstart', (e) => {
    const el = elementFromEvent(e);
    const card = el?.closest?.('[data-card-id]');
    const header = el?.closest?.('[data-column-header]');

    if (card) {
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData(CARD_DRAG_TYPE, card.dataset.cardId);
      activeDrag = { type: 'card', id: card.dataset.cardId };
      card.classList.add('dragging');
    } else if (header) {
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData(COLUMN_DRAG_TYPE, header.dataset.columnId);
      activeDrag = { type: 'column', id: header.dataset.columnId };
      const col = header.closest('[data-column-id]');
      col?.classList.add('dragging');
    }
  });

  board.addEventListener('dragend', (e) => {
    const el = elementFromEvent(e);
    const card = el?.closest?.('[data-card-id]');
    const header = el?.closest?.('[data-column-header]');
    card?.classList.remove('dragging');
    header?.closest?.('[data-column-id]')?.classList.remove('dragging');
    if (card) suppressClickUntil = Date.now() + 200;
    activeDrag = { type: null, id: null };
    clearDropIndicators();
  });

  board.addEventListener('dragover', (e) => {
    e.preventDefault(); // allow drop

    const isCardDrag = dragTypeHas(e, CARD_DRAG_TYPE);
    const isColumnDrag = dragTypeHas(e, COLUMN_DRAG_TYPE);

    const overEl = elementFromEvent(e);
    if (isCardDrag) {
      const col = overEl?.closest?.('[data-column-id]');
      if (!col) return;
      col.classList.add('drop-target');
      positionCardDropIndicator(col, e.clientY, activeDrag.id);
    } else if (isColumnDrag) {
      const col = overEl?.closest?.('[data-column-id]');
      if (!col) return;
      col.classList.add('column-drop-target');
    }
  });

  board.addEventListener('dragleave', (e) => {
    // only clear when leaving the board area entirely
    if (!board.contains(e.relatedTarget)) {
      clearDropIndicators();
    }
  });

  board.addEventListener('drop', (e) => {
    e.preventDefault();
    clearDropIndicators();

    const cardId = e.dataTransfer.getData(CARD_DRAG_TYPE);
    const columnId = e.dataTransfer.getData(COLUMN_DRAG_TYPE);

    const dropEl = elementFromEvent(e);
    if (cardId) {
      const col = dropEl?.closest?.('[data-column-id]');
      if (col) {
        const beforeCardId = computeBeforeCardId(col, e.clientY, cardId);
        moveCard(cardId, col.dataset.columnId, beforeCardId);
      }
      return;
    }

    if (columnId) {
      const targetCol = dropEl?.closest?.('[data-column-id]');
      if (!targetCol || targetCol.dataset.columnId === columnId) return;
      const beforeId = targetCol.dataset.columnId;
      moveColumn(columnId, beforeId);
    }
  });
}

function dragTypeHas(e, type) {
  // dataTransfer.types is only reliable during dragover; use types list
  if (e.dataTransfer?.types) {
    return [...e.dataTransfer.types].includes(type);
  }
  return false;
}

/**
 * Determine which card in the column the dropped card should be inserted before.
 * Skips the dragged card itself so dropping a card onto its own spot keeps it in place.
 */
function computeBeforeCardId(col, clientY, draggedCardId) {
  const cards = [...col.querySelectorAll('[data-card-id]')];
  for (const el of cards) {
    if (el.dataset.cardId === draggedCardId) continue;
    const rect = el.getBoundingClientRect();
    const mid = rect.top + rect.height / 2;
    if (clientY < mid) return el.dataset.cardId;
  }
  return null; // append
}

// --- visual drop indicator -------------------------------------------------

let indicator = null;

function positionCardDropIndicator(col, clientY, draggedCardId) {
  const cards = [...col.querySelectorAll('[data-card-id]')];
  const body = col.querySelector('.column-cards');
  if (!body) return;

  if (!indicator) {
    indicator = document.createElement('div');
    indicator.className = 'drop-indicator';
  }

  // find insertion point (skip the card being dragged)
  let insertBefore = null;
  for (const el of cards) {
    if (el.dataset.cardId === draggedCardId) continue;
    const rect = el.getBoundingClientRect();
    if (clientY < rect.top + rect.height / 2) {
      insertBefore = el;
      break;
    }
  }

  if (insertBefore) {
    body.insertBefore(indicator, insertBefore);
  } else {
    body.appendChild(indicator);
  }
}

function clearDropIndicators() {
  if (indicator && indicator.parentNode) {
    indicator.parentNode.removeChild(indicator);
  }
  document.querySelectorAll('.drop-target, .column-drop-target').forEach((el) =>
    el.classList.remove('drop-target', 'column-drop-target')
  );
}
