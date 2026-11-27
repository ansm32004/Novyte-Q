import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppCtx } from './store.js';
import { clone } from './data.js';
import { initialState } from './logic.js';
import { I } from './components/icons.jsx';
import StagesView from './components/StagesView.jsx';
import TrialDrawer from './components/TrialDrawer.jsx';
import ColumnDrawer from './components/ColumnDrawer.jsx';
import ColumnPopover from './components/ColumnPopover.jsx';
import Dialog from './components/Dialog.jsx';
import Toast from './components/Toast.jsx';

const CRUMB = { 0: 'Overview', 1: 'S1 · Methyl cinnamate synthesis', 2: 'S2 · Fragrance concentrate', 3: 'S3 · Body lotion' };

export default function App() {
  const [S, setS] = useState(initialState);
  const [hl, setHl] = useState(null);          // trial id highlighted from the chart
  const Sref = useRef(S); Sref.current = S;
  const pendingFocus = useRef(null);

  /* Change the state: fn edits a copy. focusSel = element to focus after the update. */
  const up = useCallback((fn, focusSel) => {
    pendingFocus.current = focusSel || null;
    setS((prev) => { const d = clone(prev); fn(d); return d; });
  }, []);

  const openModal = useCallback((type, extra) => {
    const a = document.activeElement;
    const ret = a && a.id ? '#' + a.id : null;
    up((d) => { d.modal = { type, ret, ...(extra || {}) }; });
  }, [up]);
  const closeModal = useCallback(() => {
    const ret = Sref.current.modal && Sref.current.modal.ret;
    up((d) => { d.modal = null; }, ret);
  }, [up]);
  const closeDrawer = useCallback(() => {
    const id = Sref.current.open;
    up((d) => { d.open = null; d.entering = false; d.editTrial = false; }, `[data-open="${id}"]`);
  }, [up]);
  const closeColDrawer = useCallback(() => {
    const k = Sref.current.colOpen;
    up((d) => { d.colOpen = null; }, `[data-coldetail="${k}"]`);
  }, [up]);
  const goStage = useCallback((n) => {
    up((d) => { d.stage = n; d.open = null; d.modal = null; d.pop = null; d.swOpen = false; }, '#swB');
  }, [up]);

  /* Toast disappears after 7 seconds. */
  useEffect(() => {
    if (!S.toast) return undefined;
    const t = setTimeout(() => setS((p) => ({ ...p, toast: null, undo: null })), 7000);
    return () => clearTimeout(t);
  }, [S.toast, S.toastSeq]);

  /* Lock page scroll while a panel or dialog is open. */
  useEffect(() => {
    document.body.style.overflow = S.open || S.modal || S.colOpen ? 'hidden' : '';
  }, [S.open, S.modal, S.colOpen]);

  /* Move keyboard focus to the right place after every change (same rules as the HTML version). */
  useEffect(() => {
    const q = (sel) => document.querySelector(sel);
    const want = pendingFocus.current; pendingFocus.current = null;
    let f = null;
    if (S.pop && !S.modal && !S.open) f = q('.colpop button,.colpop input');
    else if (S.modal) f = q('.modal input:not([disabled]),.modal .mfoot .btn:last-child');
    else if (S.open) f = document.getElementById(S.entering ? 'fO' : S.editTrial ? 'e_mc' : 'closeD') || document.getElementById('closeD');
    else if (S.colOpen) f = document.getElementById('closeCD');
    else if (S.swOpen) f = q('.swmenu button[aria-current]');
    else if (want) f = q(want);
    if (f) f.focus({ preventScroll: true });
  }, [S]);

  /* Click outside closes the stage menu and column popovers. */
  useEffect(() => {
    const onClick = (e) => {
      const s = Sref.current;
      if (s.swOpen && !e.target.closest('.swmenu') && !e.target.closest('#swB')) { setS((p) => ({ ...p, swOpen: false })); return; }
      if (s.pop && !e.target.closest('.colpop') && !e.target.closest('[data-pop]')) setS((p) => ({ ...p, pop: null }));
    };
    /* Escape closes the top layer; Tab stays inside open dialogs and panels. */
    const onKey = (e) => {
      const s = Sref.current;
      if (e.key === 'Escape' && s.swOpen) { up((d) => { d.swOpen = false; }, '#swB'); return; }
      if (e.key === 'Escape' && s.pop && !s.modal) { const k = s.pop; up((d) => { d.pop = null; }, `[data-pop="${k}"]`); return; }
      if (e.key === 'Escape') {
        if (s.modal) { e.preventDefault(); closeModal(); return; }
        if (s.open) {
          e.preventDefault();
          if (s.entering || s.editTrial) up((d) => { d.entering = false; d.editTrial = false; });
          else closeDrawer();
          return;
        }
        if (s.colOpen) { e.preventDefault(); closeColDrawer(); return; }
      }
      if (e.key === 'Tab' && (s.modal || s.open || s.colOpen)) {
        const root = document.querySelector(s.modal ? '.modal' : '.drawer'); if (!root) return;
        const f = [...root.querySelectorAll('button,input,select,textarea')].filter((x) => !x.disabled); if (!f.length) return;
        const a = f[0], z = f[f.length - 1];
        if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
        else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
      }
    };
    document.addEventListener('click', onClick);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('click', onClick); document.removeEventListener('keydown', onKey); };
  }, [up, closeModal, closeDrawer, closeColDrawer]);

  useEffect(() => { const t = setTimeout(() => document.body.classList.add('loaded'), 900); return () => clearTimeout(t); }, []);

  const api = useMemo(() => ({ S, up, setS, hl, setHl, openModal, closeModal, closeDrawer, closeColDrawer, goStage }),
    [S, up, hl, openModal, closeModal, closeDrawer, closeColDrawer, goStage]);

  return (
    <AppCtx.Provider value={api}>
      <header className="top">
        <div className="logo">{I.logo}NovyteQ</div>
        <nav className="crumbs" aria-label="Breadcrumb" id="crumbs">
          <span>Projects</span><span className="sep">›</span>
          {S.stage === 0
            ? <span>Strawberry fragrance base</span>
            : <button className="crumblink" data-stage="0" onClick={() => goStage(0)}>Strawberry fragrance base</button>}
          <span className="sep">›</span><strong>{CRUMB[S.stage]}</strong>
        </nav>
        <div className="viewswitch"><div className="me" aria-label="Your account">AM</div></div>
      </header>
      <main className="page" id="page"><StagesView /></main>
      <div id="layer">
        {S.open != null && <TrialDrawer key={`${S.open}-${S.entering}-${S.editTrial}`} />}
        {S.colOpen && <ColumnDrawer key={S.colOpen + S.toastSeq} />}
        {S.pop && <ColumnPopover key={S.pop} />}
        {S.modal && <Dialog key={S.modal.type} />}
        {S.toast && <Toast />}
      </div>
    </AppCtx.Provider>
  );
}
