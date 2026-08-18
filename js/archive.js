// ---------------------------------------------------------------------------
// archive.js — view/restore/permanently-delete archived cards & columns
// ---------------------------------------------------------------------------

import {
  getState,
  findColumn,
  restoreArchivedCard,
  permanentDeleteArchivedCard,
  restoreArchivedColumn,
  permanentDeleteArchivedColumn,
} from './state.js';
import { labelChipElement } from './labels.js';
import { toast } from './cardModal.js';

const modal = document.getElementById('archive-modal');
const panels = document.getElementById('archive-panels');
const countBadge = document.getElementById('archive-count');

export function openArchive() {
  renderArchive();
  modal.classList.remove('hidden');
}

function closeArchive() {
  modal.classList.add('hidden');
}

function renderArchive() {
  const state = getState();
  panels.innerHTML = '';

  const total = state.archivedCards.length + state.columnArchives.length;
  if (total === 0) {
    panels.appendChild(emptyState());
    return;
  }

  // --- cards panel ---
  const cardPanel = document.createElement('div');
  cardPanel.className = 'archive-panel';
  const cardHeading = document.createElement('h3');
  cardHeading.textContent = `Archived cards (${state.archivedCards.length})`;
  cardPanel.appendChild(cardHeading);

  if (state.archivedCards.length === 0) {
    cardPanel.appendChild(panelEmpty());
  } else {
    const list = document.createElement('div');
    list.className = 'archive-list';
    for (const card of state.archivedCards) {
      list.appendChild(archivedCardRow(card));
    }
    cardPanel.appendChild(list);
  }

  // --- columns panel ---
  const colPanel = document.createElement('div');
  colPanel.className = 'archive-panel';
  const colHeading = document.createElement('h3');
  colHeading.textContent = `Archived columns (${state.columnArchives.length})`;
  colPanel.appendChild(colHeading);

  if (state.columnArchives.length === 0) {
    colPanel.appendChild(panelEmpty());
  } else {
    const list = document.createElement('div');
    list.className = 'archive-list';
    for (const col of state.columnArchives) {
      list.appendChild(archivedColumnRow(col));
    }
    colPanel.appendChild(list);
  }

  panels.append(cardPanel, colPanel);
}

function archivedCardRow(card) {
  const row = document.createElement('div');
  row.className = 'archive-row';

  const info = document.createElement('div');
  info.className = 'archive-row-info';
  const name = document.createElement('span');
  name.className = 'archive-row-title';
  name.textContent = card.title;
  info.appendChild(name);

  if (card.labelIds?.length) {
    const labels = document.createElement('span');
    labels.className = 'archive-row-labels';
    card.labelIds.forEach((lid) => labels.appendChild(labelChipElement(lid)));
    info.appendChild(labels);
  }

  const original = findColumn(card.originalColumnId);
  const origin = document.createElement('span');
  origin.className = 'archive-row-origin';
  origin.textContent = original ? `was in “${original.title}”` : 'column no longer exists';
  info.appendChild(origin);

  const restoreBtn = actionBtn('↩ Restore', () => {
    restoreArchivedCard(card.id);
    toast('Card restored');
    renderArchive();
  });

  const deleteBtn = actionBtn('🗑 Delete forever', () => {
    if (confirm(`Permanently delete “${card.title}”? This cannot be undone.`)) {
      permanentDeleteArchivedCard(card.id);
      toast('Card permanently deleted');
      renderArchive();
    }
  }, 'danger');

  row.append(info, restoreBtn, deleteBtn);
  return row;
}

function archivedColumnRow(col) {
  const row = document.createElement('div');
  row.className = 'archive-row';

  const info = document.createElement('div');
  info.className = 'archive-row-info';
  const name = document.createElement('span');
  name.className = 'archive-row-title';
  name.textContent = col.title;
  info.appendChild(name);
  const meta = document.createElement('span');
  meta.className = 'archive-row-origin';
  meta.textContent = `${col.cardIds.length} card(s)`;
  info.appendChild(meta);

  const restoreBtn = actionBtn('↩ Restore', () => {
    restoreArchivedColumn(col.id);
    toast('Column restored');
    renderArchive();
  });

  const deleteBtn = actionBtn('🗑 Delete forever', () => {
    if (confirm(`Permanently delete column “${col.title}” and its ${col.cardIds.length} card(s)? This cannot be undone.`)) {
      permanentDeleteArchivedColumn(col.id);
      toast('Column permanently deleted');
      renderArchive();
    }
  }, 'danger');

  row.append(info, restoreBtn, deleteBtn);
  return row;
}

function actionBtn(text, onClick, kind = '') {
  const b = document.createElement('button');
  b.className = `btn btn-ghost archive-action ${kind}`;
  b.textContent = text;
  b.addEventListener('click', onClick);
  return b;
}

function emptyState() {
  const d = document.createElement('div');
  d.className = 'empty-state';
  d.innerHTML = `
    <div class="empty-icon">🗃️</div>
    <p class="empty-text">Nothing archived yet. Cards and columns you delete land here so nothing is lost.</p>
  `;
  return d;
}

function panelEmpty() {
  const d = document.createElement('p');
  d.className = 'empty-text';
  d.textContent = 'None';
  return d;
}

/** Update the badge shown in the header. */
export function updateArchiveCount() {
  const state = getState();
  const total = state.archivedCards.length + state.columnArchives.length;
  countBadge.textContent = String(total);
  countBadge.classList.toggle('hidden', total === 0);
}

export function setupArchive() {
  document.getElementById('archive-toggle').addEventListener('click', openArchive);
  modal.querySelectorAll('[data-close-archive]').forEach((b) => b.addEventListener('click', closeArchive));
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeArchive();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !modal.classList.contains('hidden')) closeArchive();
  });
}
