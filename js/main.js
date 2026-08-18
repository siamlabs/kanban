// ---------------------------------------------------------------------------
// main.js — entry point: boots state, wires UI, keeps everything in sync
// ---------------------------------------------------------------------------

import {
  getState,
  subscribe,
  resetState,
  addColumn,
  renameColumn,
  deleteColumn,
  findColumn,
  allCards,
} from './state.js';
import { loadBoard, saveBoard, loadTheme, saveTheme } from './persistence.js';
import { renderBoard, bindColumnActions } from './dom.js';
import { filterState, isFilteringActive, distinctAssignees } from './filters.js';
import { LABELS } from './labels.js';
import { setupDragDrop } from './dragdrop.js';
import { setupCardModal, openCardEditor, toast } from './cardModal.js';
import { setupArchive, updateArchiveCount } from './archive.js';

const boardEl = document.getElementById('board');
const searchInput = document.getElementById('search-input');
const labelFilter = document.getElementById('label-filter');
const assigneeFilter = document.getElementById('assignee-filter');
const clearFiltersBtn = document.getElementById('clear-filters');
const themeToggleBtn = document.getElementById('theme-toggle');
const addColumnBtn = document.getElementById('add-column-btn');

// --- boot --------------------------------------------------------------
// Load persisted data into state (before subscribing, so we render once ourselves)
resetState(loadBoard());
applyTheme(loadTheme());

// Wire up interactive modules
setupCardModal();
setupArchive();
setupDragDrop(() => boardEl);
setupFilters();
setupThemeToggle();
setupColumnButtons();

bindColumnActions({
  renameColumnPrompt,
  deleteColumnPrompt,
  openCardEditor,
});

// Subscribe to state changes: re-render + persist
subscribe(onStateChange);
render();

function onStateChange() {
  saveBoard(getState());
  render();
}

function render() {
  renderBoard(boardEl);
  updateFilterOptions();
  updateArchiveCount();
}

// --- filters -----------------------------------------------------------

function setupFilters() {
  // Labels are a fixed set; populate once
  for (const label of LABELS) {
    const opt = document.createElement('option');
    opt.value = label.id;
    opt.textContent = label.name;
    labelFilter.appendChild(opt);
  }

  searchInput.addEventListener('input', () => {
    filterState.search = searchInput.value;
    render();
  });

  labelFilter.addEventListener('change', () => {
    filterState.label = labelFilter.value;
    render();
  });

  assigneeFilter.addEventListener('change', () => {
    filterState.assignee = assigneeFilter.value;
    render();
  });

  clearFiltersBtn.addEventListener('click', () => {
    filterState.search = '';
    filterState.label = '';
    filterState.assignee = '';
    searchInput.value = '';
    labelFilter.value = '';
    assigneeFilter.value = '';
    render();
  });
}

/** Keep the assignee dropdown in sync with the board; show/hide "clear" button. */
function updateFilterOptions() {
  const names = distinctAssignees(allCards().filter((c) => !c.archived));

  // rebuild assignee options, preserving the current selection when possible
  const current = assigneeFilter.value;
  assigneeFilter.innerHTML = '';
  const allOpt = document.createElement('option');
  allOpt.value = '';
  allOpt.textContent = 'All assignees';
  assigneeFilter.appendChild(allOpt);
  for (const name of names) {
    const opt = document.createElement('option');
    opt.value = name;
    opt.textContent = name;
    assigneeFilter.appendChild(opt);
  }
  assigneeFilter.value = names.includes(current) ? current : '';
  // if the selection silently cleared, clear the filter state too
  if (!names.includes(current)) {
    filterState.assignee = '';
  }

  clearFiltersBtn.classList.toggle('hidden', !isFilteringActive());
}

// --- theme -------------------------------------------------------------

function applyTheme(theme) {
  const isDark = theme === 'dark';
  document.documentElement.classList.toggle('dark', isDark);
  themeToggleBtn.textContent = isDark ? '☀️' : '🌙';
  themeToggleBtn.title = isDark ? 'Switch to light mode' : 'Switch to dark mode';
}

function setupThemeToggle() {
  themeToggleBtn.addEventListener('click', () => {
    const next = loadTheme() === 'dark' ? 'light' : 'dark';
    saveTheme(next);
    applyTheme(next);
  });
}

// --- columns -----------------------------------------------------------

function setupColumnButtons() {
  addColumnBtn.addEventListener('click', () => {
    const title = prompt('New column name:');
    if (title !== null && title.trim()) {
      addColumn(title.trim());
      toast('Column added');
    }
  });
}

function renameColumnPrompt(id) {
  const col = findColumn(id);
  if (!col) return;
  const title = prompt('Rename column:', col.title);
  if (title !== null && title.trim()) {
    renameColumn(id, title.trim());
    toast('Column renamed');
  }
}

function deleteColumnPrompt(id) {
  const col = findColumn(id);
  if (!col) return;
  const n = col.cardIds.length;
  const msg =
    n > 0
      ? `Delete column “${col.title}”?\nIts ${n} card(s) will be moved to the archive — nothing is lost.`
      : `Delete column “${col.title}”? It will be moved to the archive.`;
  if (confirm(msg)) {
    deleteColumn(id);
    toast('Column moved to archive');
  }
}
