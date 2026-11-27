import { useState } from 'react';
import { useApp } from '../store.js';
import { COLS, STATUS, f1, fv, inputsTotal, totalOk } from '../data.js';
import { best, colLabel, colName, colUnit, live, num, snap, toast, visCols } from '../logic.js';
import { I } from './icons.jsx';
import { useRecipeForm } from './recipeForm.js';

/* Side-by-side table of 2–3 trials (id 9 = Q's suggestion). Values that differ are highlighted. */
function CompareTable({ ids }) {
  const { S } = useApp();
  const ts = ids.map((id) => S.trials.find((t) => t.id === id) || (id === 9 && S.idea ? { ...S.idea, status: 'planned', src: 'q', isIdea: 1 } : null)).filter(Boolean);
  const valO = (t) => (t.odour ? (t.odour.m != null ? t.odour.m : null) : null);
  const hiO = Math.max(...ts.map((t) => valO(t) ?? -1));
  const cell = (x) => (!x ? <span className="none">—</span> : x.m == null ? <span className="est num">~{f1(x.e)}</span> : <span className="num">{f1(x.m)}</span>);
  const row = (c) => {
    const vals = ts.map((t) => t.v[c.k]), same = vals.every((v) => v === vals[0]);
    return (
      <tr key={c.k}><td>{colName(S, c)} <span style={{ color: 'var(--faint)' }}>{colUnit(S, c)}</span></td>
        {ts.map((t) => <td key={t.id} className={`r num ${same ? '' : 'diff'}`}>{t.isIdea ? '~' : ''}{fv(t.v[c.k], c.k)}</td>)}</tr>
    );
  };
  const sub = (label) => <tr className="sub"><td colSpan={ts.length + 1}>{label}</td></tr>;
  return (
    <>
      <table className="cmp">
        <thead><tr><th>Field</th>{ts.map((t) => <th key={t.id} className="r">{t.isIdea ? 'Q suggestion #9' : 'Trial #' + t.id}</th>)}</tr></thead>
        <tbody>
          {sub('RESULTS')}
          <tr><td>Odour score</td>{ts.map((t) => <td key={t.id} className={`r ${valO(t) != null && valO(t) === hiO && ts.length > 1 ? 'win' : ''}`}>{cell(t.odour)}</td>)}</tr>
          <tr><td>Clarity <span style={{ color: 'var(--faint)' }}>NTU</span></td>{ts.map((t) => <td key={t.id} className="r">{cell(t.clar)}</td>)}</tr>
          {sub('INPUTS')}{COLS.filter((c) => c.g === 'in').map(row)}
          {sub('PROCESSING')}{COLS.filter((c) => c.g === 'proc').map(row)}
        </tbody>
      </table>
      <p style={{ fontSize: 13, color: 'var(--muted)', margin: '10px 0 0' }}>Values that differ are highlighted in violet.</p>
    </>
  );
}

/* Download the trials as a .csv file (opens in Excel and Google Sheets). */
function exportCsv(S, incE, incD, incH) {
  const cols = incH ? COLS : visCols(S);
  const ts = S.trials.filter((t) => incD || t.status !== 'deleted');
  const r = (x) => (!x ? '' : x.m != null ? f1(x.m) : incE ? '~' + f1(x.e) : '');
  const lines = [['Trial', 'Status', 'Source', ...cols.map((c) => `${colName(S, c)} (${colUnit(S, c)})`), 'Odour score (1-10)', 'Clarity (NTU)']];
  ts.forEach((t) => lines.push(['#' + t.id, STATUS[t.status], t.src === 'lit' ? 'Literature' : 'Lab', ...cols.map((c) => fv(t.v[c.k], c.k)), r(t.odour), r(t.clar)]));
  const csv = lines.map((l) => l.map((v) => (/[",]/.test(v) ? `"${String(v).replace(/"/g, '""')}"` : v)).join(',')).join('\n');
  try {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    a.download = 'fragrance-concentrate-trials.csv';
    document.body.appendChild(a); a.click(); a.remove();
  } catch (e) { /* download blocked */ }
}

export default function Dialog() {
  const { S, up, closeModal } = useApp();
  const [err, setErr] = useState('');
  const rf = useRecipeForm('n', best(S) ? best(S).v : { mc: 0, sa: 0, van: 0, eth: 0 });
  const m = S.modal, b = best(S);
  const root = (e) => e.currentTarget.closest('.modal');
  const close = <button className="btn" data-close onClick={closeModal}>Cancel</button>;
  let title = '', sub = '', body = null, foot = null, wide = false;

  if (m.type === 'goals') {
    title = 'Goal for this stage'; sub = 'Q uses this goal to pick the best trial and suggest the next one.';
    const save = (e) => {
      const v = num(root(e).querySelector('#gL').value);
      if (v === '' || isNaN(+v) || +v <= 0) { setErr('Enter a clarity limit above 0.'); return; }
      up((d) => { const u = snap(d); d.limit = +v; d.modal = null; toast(d, `Goal saved. Clarity limit is now ${f1(d.limit)} NTU.`, u); });
    };
    body = <>
      <div className="field"><label>Target</label><select disabled><option>Odour score: as high as possible</option></select><div className="hint">The target is set when the stage is created.</div></div>
      <div className="field"><label htmlFor="gL">Clarity limit</label><div className="inline"><input id="gL" defaultValue={f1(S.limit)} inputMode="decimal" /><span>NTU or lower</span></div><div className="hint">Trials above this limit can't be chosen as the best.</div></div>
      <div className="err" id="gErr" role="alert">{err}</div>
    </>;
    foot = <>{close}<button className="btn solid" id="gSave" onClick={save}>Save goal</button></>;
  }

  if (m.type === 'cols') {
    title = 'Delete columns'; sub = 'Choose columns to remove from this table.';
    const left = COLS.filter((c) => !S.hidden.includes(c.k));
    const del = (e) => {
      const ks = [...root(e).querySelectorAll('.checklist input:checked')].map((i) => i.value);
      if (!ks.length) { setErr('Choose at least one column.'); return; }
      up((d) => { const u = snap(d); d.hidden = d.hidden.concat(ks); d.modal = null; toast(d, `${ks.length} column${ks.length > 1 ? 's' : ''} deleted from the table.`, u); });
    };
    body = <>
      <div className="checklist">
        {left.length ? left.map((c) => <label key={c.k}><input type="checkbox" value={c.k} />{colName(S, c)}<span className="u">{c.g === 'in' ? 'Input' : 'Processing'}</span></label>)
          : <p className="none" style={{ padding: 10 }}>All columns are already hidden.</p>}
      </div>
      <div className="note">{I.info}<span>Results columns (odour score and clarity) can't be removed. Deleted columns can be brought back with <b>Show all</b> under the table.</span></div>
      <div className="err" id="cErr" role="alert">{err}</div>
    </>;
    foot = <>{close}<button className="btn danger" id="cDel" onClick={del}>Delete columns</button></>;
  }

  if (m.type === 'col') {
    const c = COLS.find((x) => x.k === m.k);
    title = 'Column settings'; sub = 'Changes apply to this table for everyone on the project.';
    const save = (e) => {
      const n = root(e).querySelector('#cn').value.trim(), un = root(e).querySelector('#cu').value.trim();
      if (!n) { setErr('Give the column a name.'); return; }
      up((d) => { const u = snap(d); d.meta[m.k] = { label: n, unit: un }; d.modal = null; toast(d, 'Column updated.', u); });
    };
    body = <>
      <div className="field"><label htmlFor="cn">Column name</label><input id="cn" defaultValue={colLabel(S, c)} /></div>
      <div className="field"><label htmlFor="cu">Unit</label><input id="cu" defaultValue={colUnit(S, c)} /><div className="hint">Changing the unit label does not convert the numbers.</div></div>
      <div className="err" id="ceErr" role="alert">{err}</div>
    </>;
    foot = <>
      <button className="btn plain left" id="cHide" onClick={() => up((d) => { const u = snap(d); d.hidden.push(m.k); d.modal = null; toast(d, 'Column hidden.', u); })}>Hide column</button>
      {close}<button className="btn solid" id="cSave" onClick={save}>Save</button>
    </>;
  }

  if (m.type === 'run' && S.idea) {
    wide = true; title = 'Run Q’s suggestion?'; sub = `Trial #9 changes the recipe of ${b ? `trial #${b.id}, your best so far` : 'your best trial'}.`;
    const d0 = S.idea, p = (v) => (((v - 1) / 9) * 100).toFixed(2);
    const addIdea = (status) => up((d) => {
      const u = snap(d), x = d.idea;
      d.trials.push({ id: 9, src: 'lab', status, v: x.v, odour: { e: x.odour.e }, clar: { e: x.clar.e } });
      d.idea = null; d.modal = null;
      toast(d, status === 'inprogress' ? 'Trial #9 started. Add lab results when they are ready.' : 'Trial #9 added to your plan.', u);
    });
    body = <>
      <h3 style={{ fontSize: 14, margin: '4px 0 0' }}>Predicted odour score</h3>
      <div className="range" aria-label={`Q predicts ${f1(d0.odour.lo)} to ${f1(d0.odour.hi)}${b ? `, best measured ${f1(b.odour.m)}` : ''}`}>
        <div className="axis" /><div className="band" style={{ left: `${p(d0.odour.lo)}%`, width: `${p(d0.odour.hi) - p(d0.odour.lo)}%` }} /><div className="pt" style={{ left: `${p(d0.odour.e)}%` }} />
        {b && <><div className="bp" style={{ left: `${p(b.odour.m)}%` }} /><div className="lbl" style={{ left: `${p(b.odour.m)}%`, top: -8, color: 'var(--best)', fontWeight: 600 }}>Best #{b.id}: {f1(b.odour.m)}</div></>}
        <div className="lbl" style={{ left: `${p(d0.odour.e)}%`, top: 31, color: 'var(--q)', fontWeight: 600 }}>Q: ~{f1(d0.odour.lo)} to {f1(d0.odour.hi)}</div>
        <div className="tk" style={{ left: 0 }}>1</div><div className="tk" style={{ left: '44.44%' }}>5</div><div className="tk" style={{ left: '100%' }}>10</div>
      </div>
      <p style={{ fontSize: 13.5, color: 'var(--muted)', margin: '22px 0 14px' }}>The range overlaps your best, so it may score higher or lower. Clarity is expected at ~{f1(d0.clar.e)} NTU, within the limit.</p>
      <CompareTable ids={b ? [b.id, 9] : [9]} />
    </>;
    foot = <>
      <button className="btn plain left" id="runNo" onClick={() => up((d) => { const u = snap(d); d.idea = null; d.modal = null; toast(d, 'Q’s suggestion dismissed.', u); })}>Dismiss suggestion</button>
      <button className="btn" id="runPlan" onClick={() => addIdea('planned')}>Add to plan</button>
      <button className="btn q" id="runNow" onClick={() => addIdea('inprogress')}>Start run now</button>
    </>;
  }

  if (m.type === 'compare') {
    wide = true; title = 'Compare trials'; sub = 'Side by side, with differences highlighted.';
    body = <CompareTable ids={m.ids} />;
    foot = <button className="btn solid" data-close onClick={closeModal}>Done</button>;
  }

  if (m.type === 'compare-pick') {
    title = 'Compare trials'; sub = 'Pick 2 or 3 trials.';
    const go = (e) => {
      const ids = [...root(e).querySelectorAll('.checklist input:checked')].map((i) => +i.value);
      if (ids.length < 2 || ids.length > 3) { setErr('Pick 2 or 3 trials.'); return; }
      up((d) => { d.modal = { type: 'compare', ids }; });
    };
    body = <>
      <div className="checklist">{live(S).map((t) => (
        <label key={t.id}><input type="checkbox" value={t.id} defaultChecked={b && b.id === t.id} />Trial #{t.id}<span className="u">{STATUS[t.status]}{b && b.id === t.id ? ' · best' : ''}</span></label>))}
      </div>
      <div className="err" id="pErr" role="alert">{err}</div>
    </>;
    foot = <>{close}<button className="btn solid" id="pGo" onClick={go}>Compare</button></>;
  }

  if (m.type === 'export') {
    title = 'Export Excel'; sub = 'Download this stage’s trials as a spreadsheet file.';
    const go = (e) => {
      const r = root(e);
      exportCsv(S, r.querySelector('#xE').checked, r.querySelector('#xD').checked, r.querySelector('#xH').checked);
      up((d) => { d.modal = null; toast(d, 'Exported fragrance-concentrate-trials.csv'); });
    };
    body = <>
      <div className="checklist">
        <label><input type="checkbox" id="xE" defaultChecked />Include AI estimates<span className="u">marked with ~</span></label>
        <label><input type="checkbox" id="xD" />Include deleted trials</label>
        <label><input type="checkbox" id="xH" defaultChecked />Include hidden columns</label>
      </div>
      <div className="note">{I.info}<span>Saves a .csv file that opens in Excel and Google Sheets.</span></div>
    </>;
    foot = <>{close}<button className="btn solid" id="xGo" onClick={go}>{I.dl} Download</button></>;
  }

  if (m.type === 'delete') {
    const t = S.trials.find((x) => x.id === m.id);
    title = `Delete trial #${t.id}?`; sub = 'The trial stays on record but is left out of the results, the best trial and Q’s suggestions.';
    const go = () => up((d) => {
      const u = snap(d), x = d.trials.find((y) => y.id === m.id);
      x.was = x.status; x.status = 'deleted'; d.sel = d.sel.filter((id) => id !== x.id); d.modal = null; d.open = null;
      toast(d, `Trial #${x.id} deleted.`, u);
    });
    body = <>
      {b && b.id === t.id && <div className="note red">This is your best trial. After deleting it, the next best trial becomes the best.</div>}
      <p style={{ color: 'var(--text2)', margin: '6px 0 0' }}>You can restore it later from the deleted trials list.</p>
    </>;
    foot = <>{close}<button className="btn danger" id="dGo" onClick={go}>Delete trial</button></>;
  }

  if (m.type === 'new') {
    title = 'New trial'; sub = 'Start from your best trial’s recipe and change what you want to test.';
    const go = (e) => {
      const v = rf.read(root(e)); if (!v) return;
      up((d) => {
        const u = snap(d), id = Math.max(...d.trials.map((t) => t.id), d.idea ? 9 : 0) + 1;
        d.trials.push({ id, src: 'lab', status: 'planned', v, odour: null, clar: null, notes: '' });
        d.modal = null; toast(d, `Trial #${id} added as planned.`, u);
      });
    };
    const field = (c, unit) => (
      <div className="field" key={c.k}>
        <label htmlFor={`n_${c.k}`}>{colName(S, c)} <span style={{ color: 'var(--faint)', fontWeight: 400 }}>{unit}</span></label>
        <input id={`n_${c.k}`} data-comp={c.g === 'in' ? 'n' : undefined} inputMode="decimal" defaultValue={b ? fv(b.v[c.k], c.k) : ''} aria-invalid={rf.fieldErr[c.k] ? 'true' : undefined} />
        <div className="ferr" id={`ne_${c.k}`}>{rf.fieldErr[c.k] || ''}</div>
      </div>
    );
    const grid = { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 14px' };
    body = <div onInput={rf.onInput}>
      <div className="sublabel">Formulation inputs (%) <span className={`comp num ${totalOk(rf.total) ? 'ok' : 'bad'}`} id="nTot" aria-live="polite">Total {f1(inputsTotal(rf.total))}%</span></div>
      <div style={grid}>{COLS.filter((c) => c.g === 'in').map((c) => field(c, '%'))}</div>
      <div className="sublabel">Processing</div>
      <div style={grid}>{COLS.filter((c) => c.g === 'proc').map((c) => field(c, colUnit(S, c)))}</div>
      <div className="err" id="nErr" role="alert">{rf.err}</div>
    </div>;
    foot = <>{close}<button className="btn solid" id="nGo" onClick={go}>Add as planned</button></>;
  }

  return (
    <div className="mscrim" id="mscrim" onClick={(e) => { if (e.target === e.currentTarget) closeModal(); }}>
      <div className={`modal ${wide ? 'wide' : ''}`} role="dialog" aria-modal="true" aria-labelledby="mh">
        <div className="mhead"><div><h2 id="mh">{title}</h2>{sub && <p>{sub}</p>}</div>
          <button className="btn plain x" data-close aria-label="Close" onClick={closeModal}>{I.x}</button></div>
        <div className="mbody">{body}</div>
        <div className="mfoot">{foot}</div>
      </div>
    </div>
  );
}
