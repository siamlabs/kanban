# Kanban Board

A polished Kanban board for personal task management, built with **vanilla HTML, CSS, and JavaScript**. No frameworks, no build step, no dependencies, no backend — all board data is persisted in your browser's `localStorage`, so a refresh never loses work.

## Running the app

The app uses ES modules, which browsers load best over HTTP. Use the included zero-dependency dev server:

```bash
npm run dev
# — or —
node server.cjs
```

Then open **http://localhost:3000** in your browser. That's it — no `npm install`, no build step.

> **Note on opening `index.html` directly:** in Firefox you can simply double-click `index.html` and it works. Chrome/Safari block ES modules loaded from `file://` for security reasons, so use the dev server there.

## Feature overview

### Board & columns
- Starts with **To Do**, **In Progress**, and **Done** columns.
- **Add** columns from the "+ Column" button in the header.
- **Rename** a column via the ✏️ button or by double-clicking its title.
- **Reorder** columns by dragging their headers (a blue outline shows the drop target).
- **Delete** a column via the 🗑️ button. Deleting never silently destroys work — see [Safe deletion](#safe-deletion-behavior).

### Cards
- Create cards with **"+ Add card"** at the bottom of any column.
- Click (or press **Enter**/**Space** on) a card to open the editor modal.
- Each card has:
  - **Title** (required)
  - **Description** (plain textarea)
  - **Labels** — one or more colour-coded labels (Priority, Work, Personal, Idea, Bug, Waiting)
  - **Assignee** (optional name, shown with an avatar initial)
- Cards in any column whose title contains "Done" (or "Complete"/"Finished") show a **green ✓ completion badge**.
- **Drag and drop** cards between columns and to reorder them within a column. A blue insertion line previews where the card will land.

### Archiving (soft delete)
- Deleting a card or column moves it to the **archive** — nothing is lost.
- Open the archive from the **🗃️ Archive** button in the header (shows a count badge).
- Archived cards and columns can be **restored** (back to their original column) or **permanently deleted** (with a confirmation prompt).

### Search & filtering
- The search bar matches cards by **title and description**.
- Filter by **label** and by **assignee** from the dropdowns.
- All filters **combine** (search AND label AND assignee).
- Columns show "No matches" when filtered empty, and the board shows a "no results" state when nothing matches at all. A **✕ Clear** button appears whenever any filter is active.

### Theme
- Toggle **dark/light** mode with the 🌙/☀️ button in the header.
- Your choice is persisted across reloads.

## Safe deletion behavior

- **Deleting a column** moves the whole column (with all of its cards) into the archive. A confirmation prompt tells you how many cards are affected. Restoring the column brings the cards back.
- **Deleting a card** (via the "Archive" button in the card editor) moves just the card into the archive, remembering which column it came from so it restores to the right place.
- **Permanent deletion** only exists inside the archive view, behind a confirmation prompt.

## Code structure

```
kanban/
├── index.html          # App shell: header, board container, modals, toasts
├── css/
│   └── styles.css      # All styling; light theme vars + .dark theme vars
├── js/
│   ├── main.js         # Entry point: boots state, wires UI, syncs everything
│   ├── state.js        # In-memory board state + all mutations + change events
│   ├── persistence.js  # localStorage save/load for board + theme
│   ├── filters.js      # Combined search/label/assignee filtering logic
│   ├── labels.js       # Shared colour-coded label definitions
│   ├── dom.js          # Builds board/column/card DOM; empty states
│   ├── dragdrop.js     # HTML5 drag-and-drop for cards + column headers
│   ├── cardModal.js    # Create/edit card modal + shared toast helper
│   └── archive.js      # Archive view: restore / permanent delete
├── server.cjs          # Zero-dependency static dev server (node server.cjs)
├── test/
│   └── logic-test.mjs  # Node test harness for state + filter logic
└── package.json        # "npm run dev" → node server.cjs ; "npm test" → logic harness
```

### How the pieces fit together

- **`state.js`** is the single source of truth. Every mutation (add/move/rename/archive…) updates the state and emits a change.
- **`main.js`** subscribes to those changes: on every change it re-renders the board, refreshes the filter dropdowns and archive badge, and persists state to `localStorage`.
- **`dom.js`** renders the board from state (respecting active filters). It exposes `bindColumnActions` so the rename/delete/open-editor handlers live in `main.js` (which owns the toasts and prompts).
- **`dragdrop.js`** handles the HTML5 drag lifecycle and calls `moveCard` / `moveColumn` on drop.
- **`filters.js`** holds the filter state; a card is visible only if it passes search **and** label **and** assignee.

## Testing the logic

The state and filter logic is pure (no DOM) and covered by a Node test harness:

```bash
npm test
# — or —
node test/logic-test.mjs
```

It seeds a board, then exercises create/move/rename/archive/restore/permanent-delete for both cards and columns, plus the combined search/label/assignee filters.

## Browser requirements

Any modern browser (Chrome, Firefox, Safari, Edge). Data lives in `localStorage`, so it is per-browser and per-machine — clearing site data in the browser will clear the board.
