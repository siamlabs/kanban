// ---------------------------------------------------------------------------
// filters.js — search + label + assignee filtering, combined
// ---------------------------------------------------------------------------

export const filterState = {
  search: '',
  label: '',   // label id or '' for all
  assignee: '', // assignee name or '' for all
};

export function isFilteringActive() {
  return Boolean(filterState.search || filterState.label || filterState.assignee);
}

function normalize(s) {
  return (s || '').toLowerCase().trim();
}

/**
 * Returns true when a card passes the current combined filters.
 * Filters AND together: a card must match search AND label AND assignee.
 */
export function cardMatchesFilters(card) {
  const { search, label, assignee } = filterState;

  if (search) {
    const q = normalize(search);
    const haystack = `${card.title} ${card.description}`.toLowerCase();
    if (!haystack.includes(q)) return false;
  }

  if (label) {
    if (!card.labelIds?.includes(label)) return false;
  }

  if (assignee) {
    if (normalize(card.assignee) !== normalize(assignee)) return false;
  }

  return true;
}

/** Distinct assignee names across all non-archived cards (for the filter dropdown). */
export function distinctAssignees(cards) {
  const set = new Set();
  cards.forEach((c) => {
    if (c.assignee && c.assignee.trim()) set.add(c.assignee.trim());
  });
  return [...set].sort((a, b) => a.localeCompare(b));
}
