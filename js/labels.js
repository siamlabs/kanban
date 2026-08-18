// ---------------------------------------------------------------------------
// labels.js — shared, colour-coded label definitions
// ---------------------------------------------------------------------------

export const LABELS = [
  { id: 'priority', name: 'Priority', color: '#e74c3c' },
  { id: 'work', name: 'Work', color: '#3498db' },
  { id: 'personal', name: 'Personal', color: '#2ecc71' },
  { id: 'idea', name: 'Idea', color: '#f39c12' },
  { id: 'bug', name: 'Bug', color: '#9b59b6' },
  { id: 'waiting', name: 'Waiting', color: '#95a5a6' },
];

export function getLabel(id) {
  return LABELS.find((l) => l.id === id) || null;
}

export function labelName(id) {
  return getLabel(id)?.name || id;
}

export function labelColor(id) {
  return getLabel(id)?.color || '#95a5a6';
}

/** Build a <span class="label-chip"> element for a label id. */
export function labelChipElement(id, extraClass = '') {
  const label = getLabel(id);
  const span = document.createElement('span');
  span.className = `label-chip ${extraClass}`;
  span.textContent = label?.name ?? id;
  span.style.setProperty('--label-color', label?.color ?? '#95a5a6');
  return span;
}
