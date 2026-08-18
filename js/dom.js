// ---------------------------------------------------------------------------
// dom.js — builds DOM elements for the board, columns, and cards
// ---------------------------------------------------------------------------

import { getState } from './state.js';
import { cardMatchesFilters, isFilteringActive } from './filters.js';
import { labelChipElement } from './labels.js';
import { justDragged } from './dragdrop.js';

/** A column is considered "Done" by its title (case-insensitive). */
function isDoneColumn(title) {
  return /done|complete|finished/i.test(title);
}

export function renderBoard(boardEl) {
  const state = getState();
  boardEl.innerHTML = '';

  if (state.columns.length === 0) {
    boardEl.appendChild(emptyBoardState());
    return;
  }

  const filtering = isFilteringActive();
  let anyVisibleCard = false;

  for (const col of state.columns) {
    const visibleCardIds = col.cardIds.filter((cid) => {
      const card = state.cards[cid];
      return card && cardMatchesFilters(card);
    });
    if (visibleCardIds.length > 0) anyVisibleCard = true;

    boardEl.appendChild(renderColumn(col, visibleCardIds, filtering, state));
  }

  if (filtering && !anyVisibleCard) {
    boardEl.appendChild(noResultsState());
  }
}

function renderColumn(col, visibleCardIds, filtering, state) {
  const done = isDoneColumn(col.title);

  const colEl = document.createElement('section');
  colEl.className = 'column';
  colEl.dataset.columnId = col.id;

  // --- header (draggable for reorder) ---
  const header = document.createElement('div');
  header.className = 'column-header';
  header.dataset.columnId = col.id;
  header.dataset.columnHeader = 'true';
  header.draggable = true;
  header.setAttribute('title', 'Drag to reorder column');

  const grip = document.createElement('span');
  grip.className = 'drag-grip';
  grip.textContent = '⠿';
  grip.setAttribute('aria-hidden', 'true');

  const title = document.createElement('span');
  title.className = 'column-title';
  title.textContent = col.title;
  title.title = 'Double-click to rename';
  title.addEventListener('dblclick', () => renameColumnPrompt(col.id));

  const count = document.createElement('span');
  count.className = 'column-count';
  count.textContent = col.cardIds.length;

  const actions = document.createElement('div');
  actions.className = 'column-actions';

  const renameBtn = iconButton('✏️', 'Rename column', () => renameColumnPrompt(col.id));
  const deleteBtn = iconButton('🗑️', 'Delete column (moves to archive)', () => deleteColumnPrompt(col.id));
  actions.append(renameBtn, deleteBtn);

  header.append(grip, title, count, actions);

  // --- card list ---
  const body = document.createElement('div');
  body.className = 'column-cards';
  body.dataset.columnId = col.id;

  if (visibleCardIds.length === 0) {
    body.appendChild(
      filtering
        ? emptyFilteredState()
        : emptyColumnState()
    );
  }

  for (const cid of visibleCardIds) {
    body.appendChild(renderCard(state.cards[cid], done));
  }

  // --- add card button ---
  const addBtn = document.createElement('button');
  addBtn.className = 'add-card-btn btn btn-ghost';
  addBtn.textContent = '+ Add card';
  addBtn.addEventListener('click', () => openCardEditor(null, col.id));

  colEl.append(header, body, addBtn);
  return colEl;
}

function renderCard(card, done) {
  const el = document.createElement('article');
  el.className = 'card';
  el.dataset.cardId = card.id;
  el.draggable = true;
  el.tabIndex = 0;
  el.setAttribute('role', 'button');
  el.setAttribute('aria-label', `Card: ${card.title}`);

  if (done) el.classList.add('card-done');

  // completion indicator for Done columns
  const doneMark = document.createElement('span');
  doneMark.className = 'done-mark';
  doneMark.textContent = '✓';
  doneMark.title = 'Done';
  doneMark.setAttribute('aria-hidden', 'true');

  const title = document.createElement('h3');
  title.className = 'card-title';
  title.textContent = card.title;

  const topRow = document.createElement('div');
  topRow.className = 'card-top';
  topRow.append(title, doneMark);

  el.appendChild(topRow);

  if (card.description && card.description.trim()) {
    const desc = document.createElement('p');
    desc.className = 'card-desc';
    desc.textContent = card.description;
    el.appendChild(desc);
  }

  // labels
  if (card.labelIds?.length) {
    const labels = document.createElement('div');
    labels.className = 'card-labels';
    card.labelIds.forEach((lid) => labels.appendChild(labelChipElement(lid)));
    el.appendChild(labels);
  }

  // assignee
  if (card.assignee && card.assignee.trim()) {
    const assignee = document.createElement('div');
    assignee.className = 'card-assignee';
    const avatar = document.createElement('span');
    avatar.className = 'assignee-avatar';
    avatar.textContent = initialOf(card.assignee);
    const name = document.createElement('span');
    name.className = 'assignee-name';
    name.textContent = card.assignee;
    assignee.append(avatar, name);
    el.appendChild(assignee);
  }

  // open editor on click / Enter
  el.addEventListener('click', (e) => {
    if (e.target.closest('.column-actions')) return;
    if (justDragged()) return; // ignore the click that can follow a drop
    openCardEditor(card.id);
  });
  el.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      openCardEditor(card.id);
    }
  });

  return el;
}

function initialOf(name) {
  return (name || '?').trim().charAt(0).toUpperCase();
}

// --- empty states ----------------------------------------------------------

function emptyBoardState() {
  const d = document.createElement('div');
  d.className = 'empty-state';
  d.innerHTML = `
    <div class="empty-icon">📋</div>
    <p class="empty-text">No columns yet. Add one to get started.</p>
  `;
  return d;
}

function emptyColumnState() {
  const d = document.createElement('div');
  d.className = 'empty-state empty-state-sm';
  d.innerHTML = `<p class="empty-text">No cards</p>`;
  return d;
}

function emptyFilteredState() {
  const d = document.createElement('div');
  d.className = 'empty-state empty-state-sm';
  d.innerHTML = `<p class="empty-text">No matches</p>`;
  return d;
}

function noResultsState() {
  const d = document.createElement('div');
  d.className = 'empty-state no-results';
  d.innerHTML = `
    <div class="empty-icon">🔍</div>
    <p class="empty-text">No cards match your search or filters.</p>
  `;
  return d;
}

// --- small helpers ---------------------------------------------------------

function iconButton(label, titleText, onClick) {
  const b = document.createElement('button');
  b.className = 'icon-btn btn btn-ghost';
  b.textContent = label;
  b.title = titleText;
  b.addEventListener('click', (e) => {
    e.stopPropagation();
    onClick();
  });
  return b;
}

// --- column rename / delete (prompts wired in main.js) ----------------------

let renameColumnPrompt = () => {};
let deleteColumnPrompt = () => {};
let openCardEditor = () => {};

export function bindColumnActions(handlers) {
  if (handlers.renameColumnPrompt) renameColumnPrompt = handlers.renameColumnPrompt;
  if (handlers.deleteColumnPrompt) deleteColumnPrompt = handlers.deleteColumnPrompt;
  if (handlers.openCardEditor) openCardEditor = handlers.openCardEditor;
}
