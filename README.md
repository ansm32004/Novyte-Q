# NovyteQ – Stage 2 trial table (React)

A React version of the final design: compact stage switcher, bar chart, and trial table,
with every interaction working in the browser. No backend: all data lives in memory
and resets when you reload the page. Only "chart hidden" is remembered, in localStorage.

## Run it on your computer

You need Node.js 18 or newer (`node -v` to check).

```bash
npm install      # once, downloads React and Vite
npm run dev      # starts the app, open the link it prints (usually http://localhost:5173)
```

## Build for hosting

```bash
npm run build    # creates the dist/ folder
npm run preview  # optional: check the built version locally
```

Upload the `dist/` folder to any static host:
- **Netlify**: drag the `dist` folder onto app.netlify.com/drop
- **Vercel**: import the repo, framework "Vite", output folder `dist`
- **GitHub Pages**: push `dist/` to a `gh-pages` branch (paths are relative, so it works from a sub-folder)

## How the code is organised

```
src/
  main.jsx               starts React
  App.jsx                the app state, header, keyboard (Esc, Tab), focus, toast timer
  store.js               React context so every component can read the state
  data.js                sample trials from the brief, columns, number helpers
  logic.js               rules with no UI: best trial, filters, sorting, recording results
  styles.css             all styles (same CSS as the HTML prototype)
  components/
    StagesView.jsx       page title, project overview, stage switcher, Stage 2 toolbar
    Hero.jsx             progress, key facts, and the bar chart (show/hide)
    TrialTable.jsx       the trial table: header sort/filter buttons, rows, Q's suggestion
    PivotTable.jsx       trials as columns
    TrialDrawer.jsx      side panel for a trial: details, record results, edit
    ColumnDrawer.jsx     side panel for a column: meaning, trend, values, settings
    ColumnPopover.jsx    filter menu under the Trial and Status headers
    Dialog.jsx           goals, delete columns, Q's suggestion, compare, export, delete, new trial
    Toast.jsx            message with Undo
    recipeForm.js        shared checks for recipe forms (inputs must total 100%)
    icons.jsx, bits.jsx  icons and small pieces (status pill, BEST chip)
```

### How state works (short version)

There is one state object `S` (stage, trials, filters, which panel is open, and so on).
Components change it with `up(draft => { ... })`: `up` copies the state, lets you edit the copy,
then React re-renders. Actions that can be undone save a snapshot first (`snap`) and show a
toast with an Undo button that puts the snapshot back.

## What works

- Stage switcher (menu, arrows, progress track), project overview, Stage 1 and 3 screens
- Bar chart: click a bar to open the trial, hover highlights its table row, hide/show chart
- Table: sort by any column, filter by status and source, column details panel, pivoted view
- Trial panel: record lab results (becomes the new best when it wins), edit recipe and notes,
  delete with confirmation, restore deleted trials, compare with the best trial
- New trial: starts from the best recipe; inputs must add up to 100%
- Q's suggestion: review against the best trial, add to plan, start now, or dismiss
- Goals (clarity limit), delete/rename/hide columns, compare 2–3 trials, export to CSV
- Undo on every change, keyboard support (Tab, Enter, arrows in the table, Esc to close)

## Assumptions

Odour is scored 1–10, inputs total 100%, the clarity limit is 2.0 NTU, literature trials
are read-only, and deleted trials are kept on record but left out of the best trial and chart.
