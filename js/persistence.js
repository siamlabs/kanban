// ---------------------------------------------------------------------------
// persistence.js — localStorage save/load for board data + theme
// ---------------------------------------------------------------------------

import { generateId } from './state.js';

const STORAGE_KEY = 'kanban.board.v1';
const THEME_KEY = 'kanban.theme';
const DARK_CLASS = 'dark';

export function loadBoard() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return createDefaultBoard();
    }
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.columns) || typeof parsed.cards !== 'object') {
      throw new Error('Malformed board data');
    }
    return {
      columns: parsed.columns.map((c) => ({
        id: c.id,
        title: String(c.title ?? 'Untitled'),
        cardIds: Array.isArray(c.cardIds) ? c.cardIds : [],
      })),
      cards: parsed.cards,
      columnArchives: Array.isArray(parsed.columnArchives) ? parsed.columnArchives : [],
      archivedCards: Array.isArray(parsed.archivedCards) ? parsed.archivedCards : [],
    };
  } catch (err) {
    console.warn('Failed to load board, starting fresh.', err);
    return createDefaultBoard();
  }
}

export function saveBoard(state) {
  try {
    const payload = {
      columns: state.columns,
      cards: state.cards,
      columnArchives: state.columnArchives,
      archivedCards: state.archivedCards,
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch (err) {
    console.warn('Failed to save board.', err);
  }
}

function createDefaultBoard() {
  const todo = { id: generateId('col'), title: 'To Do', cardIds: [] };
  const inProgress = { id: generateId('col'), title: 'In Progress', cardIds: [] };
  const done = { id: generateId('col'), title: 'Done', cardIds: [] };
  return {
    columns: [todo, inProgress, done],
    cards: {},
    columnArchives: [],
    archivedCards: [],
  };
}

// --- theme -----------------------------------------------------------------

export function loadTheme() {
  return localStorage.getItem(THEME_KEY) === DARK_CLASS ? 'dark' : 'light';
}

export function saveTheme(theme) {
  localStorage.setItem(THEME_KEY, theme);
}
