// ---------------------------------------------------------------------------
// cardModal.js — create/edit card modal
// ---------------------------------------------------------------------------

import {
  getState,
  createCard,
  updateCard,
  archiveCard,
  moveCard,
} from './state.js';
import { LABELS } from './labels.js';

const modal = document.getElementById('card-modal');
const form = document.getElementById('card-form');
const titleEl = document.getElementById('card-modal-title');
const columnSelect = document.getElementById('card-column-select');
const labelPicker = document.getElementById('label-picker');
const archiveBtn = document.getElementById('card-archive-btn');

let editingCardId = null; // null => creating
let defaultColumnId = null;

export function openCardEditor(cardId, targetColumnId) {
  editingCardId = cardId;
  defaultColumnId = targetColumnId || getState().columns[0]?.id || null;

  buildLabelPicker();
  buildColumnOptions();

  const state = getState();
  if (cardId) {
    const card = state.cards[cardId];
    if (!card) return;
    titleEl.textContent = 'Edit card';
    form.elements.title.value = card.title;
    form.elements.description.value = card.description || '';
    form.elements.assignee.value = card.assignee || '';
    setPickerSelection(card.labelIds || []);
    // find which column contains this card
    const col = state.columns.find((c) => c.cardIds.includes(cardId));
    columnSelect.value = col?.id || defaultColumnId;
    archiveBtn.classList.remove('hidden');
  } else {
    titleEl.textContent = 'New card';
    form.reset();
    setPickerSelection([]);
    columnSelect.value = defaultColumnId;
    archiveBtn.classList.add('hidden');
  }

  modal.classList.remove('hidden');
  form.elements.title.focus();
}

function closeCardEditor() {
  modal.classList.add('hidden');
  editingCardId = null;
  defaultColumnId = null;
}

function buildColumnOptions() {
  const state = getState();
  columnSelect.innerHTML = '';
  for (const col of state.columns) {
    const opt = document.createElement('option');
    opt.value = col.id;
    opt.textContent = col.title;
    columnSelect.appendChild(opt);
  }
  // caller sets the final selection right after this
}

function buildLabelPicker() {
  labelPicker.innerHTML = '';
  for (const label of LABELS) {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'label-picker-chip';
    chip.textContent = label.name;
    chip.dataset.labelId = label.id;
    chip.style.setProperty('--label-color', label.color);
    chip.addEventListener('click', () => {
      togglePickerLabel(label.id, chip);
    });
    labelPicker.appendChild(chip);
  }
}

function togglePickerLabel(labelId, chip) {
  chip.classList.toggle('selected');
}

function setPickerSelection(labelIds) {
  labelPicker.querySelectorAll('.label-picker-chip').forEach((chip) => {
    chip.classList.toggle('selected', labelIds.includes(chip.dataset.labelId));
  });
}

function getSelectedLabels() {
  return [...labelPicker.querySelectorAll('.label-picker-chip.selected')].map((c) => c.dataset.labelId);
}

function onSubmit(e) {
  e.preventDefault();
  const title = form.elements.title.value.trim();
  if (!title) {
    form.elements.title.focus();
    return;
  }
  const data = {
    title,
    description: form.elements.description.value,
    assignee: form.elements.assignee.value.trim(),
    labelIds: getSelectedLabels(),
  };

  if (editingCardId) {
    const targetColumnId = columnSelect.value;
    const card = updateCard(editingCardId, data);
    // if the column changed, move the card there
    if (card) {
      const state = getState();
      const currentCol = state.columns.find((c) => c.cardIds.includes(card.id));
      if (currentCol?.id !== targetColumnId && targetColumnId) {
        moveCard(card.id, targetColumnId, null);
      }
    }
    toast('Card saved');
  } else {
    createCard({ ...data, columnId: columnSelect.value || defaultColumnId });
    toast('Card created');
  }

  closeCardEditor();
}

export function setupCardModal() {
  form.addEventListener('submit', onSubmit);
  modal.querySelectorAll('[data-close-modal]').forEach((b) =>
    b.addEventListener('click', closeCardEditor)
  );
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeCardEditor();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !modal.classList.contains('hidden')) closeCardEditor();
  });

  archiveBtn.addEventListener('click', () => {
    if (editingCardId) {
      archiveCard(editingCardId);
      toast('Card archived');
      closeCardEditor();
    }
  });
}

// --- toast (shared) --------------------------------------------------------

const toastContainer = document.getElementById('toast-container');

function toast(message, kind = 'info') {
  const el = document.createElement('div');
  el.className = `toast toast-${kind}`;
  el.textContent = message;
  toastContainer.appendChild(el);
  setTimeout(() => {
    el.classList.add('toast-out');
    setTimeout(() => el.remove(), 250);
  }, 2200);
}

export { toast };
