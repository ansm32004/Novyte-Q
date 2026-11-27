/* Pure helpers that read the app state S. Nothing here touches the DOM. */
import { COLS, IDEA, SEED, SORDER, ALL_STATUSES, clone, f1 } from './data.js';

function readLS(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
export function writeLS(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* storage blocked */ } }

export function initialState() {
  return {
    stage: 2, trials: clone(SEED), idea: clone(IDEA), limit: 2.0,
    showDeleted: true, colOpen: null, editTrial: false, sel: [], pivot: false, hidden: [], meta: {},
    open: null, entering: false, modal: null, pop: null, swOpen: false,
    chartHidden: readLS('nq-chart-hidden') === '1', selecting: false, sort: null,
    stShow: [...ALL_STATUSES], hideLit: false, hideOver: false,
    toast: null, toastSeq: 0, undo: null, qWas: {},
  };
}

/* A copy of the state for Undo, with every open panel closed. */
export function snap(S) {
  const s = clone(S);
  Object.assign(s, { toast: null, undo: null, open: null, entering: false, editTrial: false, colOpen: null, modal: null, pop: null });
  return s;
}
/* Show a message, optionally with an Undo that restores the snapshot u. Mutates the draft state. */
export function toast(S, msg, u) { S.toast = msg; S.undo = u || null; S.toastSeq += 1; }

export const live = (S) => S.trials.filter((t) => t.status !== 'deleted');
export const count = (S, s) => live(S).filter((t) => t.status === s).length;

/* Best trial: completed, measured odour and clarity, clarity within the limit, highest odour. */
export function best(S) {
  let b = null;
  for (const t of S.trials) {
    if (t.status !== 'completed' || !t.odour || t.odour.m == null || !t.clar || t.clar.m == null || t.clar.m > S.limit) continue;
    if (!b || t.odour.m > b.odour.m) b = t;
  }
  return b;
}

export const colLabel = (S, c) => (S.meta[c.k] && S.meta[c.k].label) || c.label;
export const colName = (S, c) => (S.meta[c.k] && S.meta[c.k].label) || c.name;
export const colUnit = (S, c) => (S.meta[c.k] && S.meta[c.k].unit != null ? S.meta[c.k].unit : c.unit);
export const shortUnit = (S, c) => (S.meta[c.k] && S.meta[c.k].unit != null ? S.meta[c.k].unit : c.k === 'mc' ? '%' : c.unit);
export const visCols = (S) => COLS.filter((c) => !S.hidden.includes(c.k));
export const colTitle = (S, k) => ({ trial: 'Trial', status: 'Status', odour: 'Odour score', clar: 'Clarity' }[k] || colName(S, COLS.find((c) => c.k === k)));
export const gstart = (cols, i) => (i === 0 || cols[i].g !== cols[i - 1].g ? 'gs' : '');

/* Deleted and literature trials are read-only. */
export const canEdit = (t) => !!t && t.status !== 'deleted' && t.src !== 'lit';

/* Record lab values on trial t (inside a draft state). Estimates are replaced only by typed values. */
export function applyResult(S, t, ov, cv) {
  if (ov !== '' && ov != null) { if (t.odour && t.odour.e != null) S.qWas[t.id + 'o'] = t.odour.e; t.odour = { m: +ov }; }
  if (cv !== '' && cv != null) { if (t.clar && t.clar.e != null) S.qWas[t.id + 'c'] = t.clar.e; t.clar = { m: +cv }; }
  if (t.odour && t.odour.m != null && t.clar && t.clar.m != null && t.status !== 'failed') t.status = 'completed';
  else if (t.status === 'planned') t.status = 'inprogress';
}
export function resultMessage(S, t, prev) {
  const nb = best(S);
  return nb && nb.id === t.id && (!prev || prev.id !== t.id)
    ? `Trial #${t.id} is your new best (odour ${f1(nb.odour.m)}).`
    : `Results saved for trial #${t.id}.`;
}

function sval(t, k) {
  if (k === 'trial') return t.id;
  if (k === 'status') return SORDER[t.status];
  if (k === 'odour' || k === 'clar') { const x = t[k]; return x ? (x.m != null ? x.m : x.e) : null; }
  return t.v[k];
}
/* Rows shown in the table after filters and sort. Deleted rows always sort last. */
export function stageRows(S) {
  let rows = S.trials.filter((t) => (t.status === 'deleted' ? S.showDeleted : S.stShow.includes(t.status)));
  if (S.hideLit) rows = rows.filter((t) => t.src !== 'lit');
  if (S.hideOver) rows = rows.filter((t) => !(t.clar && t.clar.m != null && t.clar.m > S.limit));
  if (S.sort) {
    const { k, dir } = S.sort;
    rows = rows.slice().sort((a, b) => {
      const da = a.status === 'deleted', db = b.status === 'deleted';
      if (da !== db) return da ? 1 : -1;
      const x = sval(a, k), y = sval(b, k);
      if (x == null && y == null) return 0;
      if (x == null) return 1;
      if (y == null) return -1;
      return dir * (x - y);
    });
  }
  return rows;
}

export function stageLine(S, n) {
  if (n === 1) return 'Done · 7 trials · output trial #5, yield 91.2%';
  if (n === 3) return 'Waiting on Stage 2 · no trials yet';
  const b = best(S);
  return `In progress · ${count(S, 'completed') + count(S, 'failed')} of ${live(S).length} trials done${b ? ` · best ${f1(b.odour.m)}` : ''}`;
}

/* Parse a typed number: accepts a comma as decimal point. */
export const num = (s) => String(s).trim().replace(',', '.');
