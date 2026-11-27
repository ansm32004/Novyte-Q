import { useLayoutEffect, useRef, useState } from 'react';
import { useApp } from '../store.js';
import { COLS, f1, fv } from '../data.js';
import { best, colLabel, colName, colTitle, colUnit, count, live, num, snap, toast } from '../logic.js';
import { I } from './icons.jsx';
import { Pill } from './bits.jsx';

/* Small menu under the Trial and Status headers (filters), placed under the header that opened it. */
export default function ColumnPopover() {
  const { S, up } = useApp();
  const ref = useRef(null);
  const [perr, setPerr] = useState('');
  const k = S.pop;

  // Position under the header button, with the little arrow pointing at it.
  useLayoutEffect(() => {
    const place = () => {
      const p = ref.current, a = document.querySelector(`[data-pop="${k}"]`);
      if (!p || !a) return;
      const r0 = a.getBoundingClientRect(), th = a.closest('th'), bottom = th ? th.getBoundingClientRect().bottom : r0.bottom;
      const w = 296, vw = window.innerWidth || 1440;
      const left = Math.min(Math.max(8, r0.left + r0.width / 2 - w / 2), vw - w - 8);
      p.style.left = left + 'px'; p.style.top = bottom + 8 + 'px';
      p.style.setProperty('--ax', Math.max(14, Math.min(w - 24, r0.left + r0.width / 2 - left - 5)) + 'px');
    };
    place();
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    return () => { window.removeEventListener('resize', place); window.removeEventListener('scroll', place, true); };
  });

  const sortIt = (dir, label) => (
    <button className="it" data-sort={dir} onClick={() => up((d) => { d.sort = d.sort && d.sort.k === k && d.sort.dir === dir ? null : { k, dir }; d.pop = null; }, `[data-pop="${k}"]`)}>
      {label}{S.sort && S.sort.k === k && S.sort.dir === dir && <span className="on">{I.check}</span>}
    </button>
  );
  const onEnter = (e) => { if (e.key === 'Enter' && e.target.tagName === 'INPUT' && e.target.type !== 'checkbox') { e.preventDefault(); const s = ref.current.querySelector('#pSave,#pLimS'); s && s.click(); } };

  let h;
  if (k === 'trial') {
    h = <>
      <div className="ph"><b>Trial</b><small>Each row is one run of an experiment.</small></div>
      <label className="cb"><input type="checkbox" id="pLit" checked={!S.hideLit} onChange={(e) => { const on = e.target.checked; up((d) => { d.hideLit = !on; }); }} />Show literature trials {I.book}</label>
    </>;
  } else if (k === 'status') {
    h = <>
      <div className="ph"><b>Status</b><small>Choose which trials to show.</small></div>
      {['inprogress', 'planned', 'completed', 'failed'].map((s) => (
        <label className="cb" key={s}>
          <input type="checkbox" data-st={s} checked={S.stShow.includes(s)} onChange={(e) => { const on = e.target.checked; up((d) => { d.stShow = on ? [...new Set(d.stShow.concat(s))] : d.stShow.filter((x) => x !== s); }); }} />
          <Pill s={s} /><span style={{ marginLeft: 'auto', color: 'var(--faint)', fontSize: 13 }}>{count(S, s)}</span>
        </label>
      ))}
      <label className="cb">
        <input type="checkbox" id="pDel" checked={S.showDeleted} onChange={(e) => { const on = e.target.checked; up((d) => { d.showDeleted = on; }); }} />
        <Pill s="deleted" /><span style={{ marginLeft: 'auto', color: 'var(--faint)', fontSize: 13 }}>{S.trials.filter((t) => t.status === 'deleted').length}</span>
      </label>
    </>;
  } else if (k === 'odour') {
    const vals = live(S).filter((t) => t.odour && t.odour.m != null).map((t) => t.odour.m);
    h = <>
      <div className="ph"><b>Odour score</b><small>How good it smells, 1 to 10. This is the target: higher is better.</small></div>
      {sortIt(-1, 'Sort best first (high to low)')}{sortIt(1, 'Sort low to high')}
      <div className="stat num">Measured so far: {f1(Math.min(...vals))} to {f1(Math.max(...vals))}. Q estimates are shown with ~.</div>
    </>;
  } else if (k === 'clar') {
    const saveLim = () => {
      const v = num(ref.current.querySelector('#pLim').value);
      if (v === '' || isNaN(+v) || +v <= 0) { setPerr('Enter a number above 0.'); return; }
      up((d) => { const u = snap(d); d.limit = +v; d.pop = null; toast(d, `Clarity limit is now ${f1(d.limit)} NTU.`, u); }, '[data-pop="clar"]');
    };
    h = <>
      <div className="ph"><b>Clarity</b><small>How cloudy the liquid is, in NTU. Lower is clearer.</small></div>
      {sortIt(1, 'Sort clearest first')}{sortIt(-1, 'Sort cloudiest first')}<hr />
      <label className="cb"><input type="checkbox" id="pOver" checked={S.hideOver} onChange={(e) => { const on = e.target.checked; up((d) => { d.hideOver = on; }); }} />Hide trials above the limit</label>
      <div className="sec">LIMIT FOR THIS STAGE</div>
      <div className="mf"><input id="pLim" defaultValue={f1(S.limit)} inputMode="decimal" aria-label="Clarity limit in NTU" /><button className="btn sm solid" id="pLimS" onClick={saveLim}>Save</button></div>
      <div className="perr" id="pErr">{perr}</div>
    </>;
  } else {
    const c = COLS.find((x) => x.k === k), done = live(S).filter((t) => t.status === 'completed'), vs = done.map((t) => t.v[k]), b = best(S);
    const save = () => {
      const n = ref.current.querySelector('#pName').value.trim(), un = ref.current.querySelector('#pUnit').value.trim();
      if (!n) { setPerr('Give the column a name.'); return; }
      up((d) => { const u = snap(d); d.meta[k] = { label: n, unit: un }; d.pop = null; toast(d, 'Column updated.', u); }, `[data-pop="${k}"]`);
    };
    const hide = () => up((d) => { const u = snap(d); d.hidden.push(k); d.pop = null; if (d.sort && d.sort.k === k) d.sort = null; toast(d, `${colName(d, c)} hidden.`, u); });
    h = <>
      <div className="ph"><b>{colName(S, c)}</b><small>{c.g === 'in' ? 'Input' : 'Processing'} · {colUnit(S, c)}</small></div>
      {sortIt(1, 'Sort low to high')}{sortIt(-1, 'Sort high to low')}
      <div className="stat num">Completed trials used {fv(Math.min(...vs), k)} to {fv(Math.max(...vs), k)}.{b ? ` Best trial #${b.id} used ${fv(b.v[k], k)}.` : ''}</div>
      <div className="sec">EDIT COLUMN</div>
      <div className="mf"><input id="pName" className="full" defaultValue={colLabel(S, c)} aria-label="Column name" /><input id="pUnit" defaultValue={colUnit(S, c)} aria-label="Unit" /><button className="btn sm solid" id="pSave" onClick={save}>Save</button></div>
      <div className="perr" id="pErr">{perr}</div><hr />
      <button className="it" id="pHide" onClick={hide}>Hide this column</button>
    </>;
  }
  return <div className="colpop" role="dialog" aria-label={`${colTitle(S, k)} options`} id="colpop" ref={ref} onKeyDown={onEnter}>{h}</div>;
}
