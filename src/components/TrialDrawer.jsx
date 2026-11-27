import { useState } from 'react';
import { useApp } from '../store.js';
import { COLS, f1, fv, inputsTotal, totalOk } from '../data.js';
import { applyResult, best, canEdit, colName, num, resultMessage, shortUnit, snap, toast } from '../logic.js';
import { I } from './icons.jsx';
import { BestChip, Pill } from './bits.jsx';
import { useRecipeForm } from './recipeForm.js';

/* Side panel for one trial: view it, record lab results, or edit its recipe and notes. */
export default function TrialDrawer() {
  const { S, up, closeDrawer } = useApp();
  const t = S.trials.find((x) => x.id === S.open);
  if (!t) return null;
  const b = best(S), del = t.status === 'deleted', lit = t.src === 'lit', editable = canEdit(t);
  const needsResults = !(t.odour && t.odour.m != null && t.clar && t.clar.m != null);

  let title = `Trial #${t.id}`, body, foot;
  if (S.entering) {
    title = `${needsResults ? 'Record' : 'Edit'} lab results · #${t.id}`;
    body = <EnterForm t={t} />;
    foot = <>
      <button className="btn solid big grow" type="submit" form="enterForm">Save results</button>
      <button className="btn big" id="cancelEnter" onClick={() => up((d) => { d.entering = false; })}>Cancel</button>
    </>;
  } else if (S.editTrial) {
    title = `Edit trial #${t.id}`;
    body = <EditForm t={t} />;
    foot = <>
      <button className="btn solid big grow" type="submit" form="editForm">Save changes</button>
      <button className="btn big" id="cancelEdit" onClick={() => up((d) => { d.editTrial = false; })}>Cancel</button>
    </>;
  } else {
    body = <TrialDetails t={t} b={b} del={del} lit={lit} />;
    const startEdit = <button className={`btn big ${editable ? '' : 'grow'}`.trim()} id="startEdit" onClick={() => up((d) => { d.editTrial = true; d.entering = false; })}>{I.pencil} {editable ? 'Edit trial' : 'Edit notes'}</button>;
    foot = del
      ? <button className="btn big grow" id="closeD2" onClick={closeDrawer}>Close</button>
      : editable
        ? <><button className="btn solid big grow" id="startEnter" onClick={() => up((d) => { d.entering = true; d.editTrial = false; })}>{needsResults ? 'Record lab results' : 'Edit lab results'}</button>{startEdit}</>
        : <>{startEdit}<button className="btn big" id="closeD2" onClick={closeDrawer}>Close</button></>;
  }
  return (
    <>
      <div className="scrim" id="scrim" onClick={closeDrawer} />
      <aside className="drawer" role="dialog" aria-modal="true" aria-labelledby="dh">
        <div className="dhead">
          <div><h2 id="dh">{title}</h2>
            <div style={{ marginTop: 8, display: 'flex', gap: 8, alignItems: 'center' }}>
              <Pill s={t.status} />{b && b.id === t.id && <BestChip />}{lit && <span className="chip c-lit">{I.book} Literature</span>}
            </div>
          </div>
          <button className="btn plain x" id="closeD" aria-label="Close" onClick={closeDrawer}>{I.x}</button>
        </div>
        <div className="dbody">{body}</div>
        <div className="dfoot">{foot}</div>
      </aside>
    </>
  );
}

function TrialDetails({ t, b, del, lit }) {
  const { S, up, openModal } = useApp();
  const box = (label, x, unit, key) => {
    if (!x) return <div className="res"><div className="k">{label}</div><div className="v" style={{ fontSize: 16, color: 'var(--faint)', marginTop: 8 }}>{t.status === 'failed' ? 'No result' : 'Not measured yet'}</div></div>;
    if (x.m == null) return <div className="res isg"><div className="k">{label}</div><div className="v num">~{f1(x.e)}</div><div className="n">AI estimate{unit}</div></div>;
    const qw = S.qWas[t.id + key], over = key === 'c' && x.m > S.limit;
    return (
      <div className={`res ${del ? 'struck' : ''}`}><div className="k">{label}</div>
        <div className={`v num ${over && !del ? 'over' : ''}`}>{f1(x.m)}</div>
        <div className="n">Lab result{unit}{qw != null ? `. Q estimated ${f1(qw)}` : ''}</div>
      </div>
    );
  };
  const kv = (g) => (
    <div className={`kv ${del ? 'struck' : ''}`}>
      {COLS.filter((c) => c.g === g).map((c) => [
        <div className="k" key={c.k + 'k'}>{colName(S, c)}</div>,
        <div className="v num" key={c.k + 'v'}>{fv(t.v[c.k], c.k)} {shortUnit(S, c)}</div>])}
      {g === 'in' && <><div className="k" style={{ color: 'var(--muted)' }}>Total</div><div className="v num" style={{ color: 'var(--muted)' }}>{f1(inputsTotal(t.v))} %</div></>}
    </div>
  );
  const restore = () => up((d) => { const u = snap(d); const x = d.trials.find((y) => y.id === d.open); x.status = x.was || 'completed'; toast(d, `Trial #${x.id} restored.`, u); });
  const compareBest = (e) => { e.stopPropagation(); const id = S.open; up((d) => { d.open = null; }); openModal('compare', { ids: [b.id, id] }); };
  return (
    <>
      {del && <div className="note">{I.info}<span>Deleted. Kept on record but left out of the best trial, the chart and Q’s suggestions. Values can’t be edited.</span></div>}
      <h3>Results</h3>
      <div className="results">{box('Odour score', t.odour, '', 'o')}{box('Clarity', t.clar, ' · NTU', 'c')}</div>
      {t.clar && t.clar.m > S.limit && !del && <div className="note red">Clarity is above {f1(S.limit)} NTU, so this trial can't be the best.</div>}
      <h3>Formulation inputs</h3>{kv('in')}
      <h3>Processing</h3>{kv('proc')}
      <h3>Experiment notes</h3>
      <p className={`srcp ${t.notes ? '' : 'muted'}`}>{t.notes ? t.notes.split('\n').map((l, i) => <span key={i}>{i > 0 && <br />}{l}</span>) : 'No notes yet.'}</p>
      <h3>Source</h3>
      {lit
        ? <><p className="srcp"><span className="chip c-lit">{I.book} Literature trial</span></p><p className="srcp">Values taken from a published paper, not run in our lab. The reference isn’t included in the sample data. These values are read-only.</p></>
        : <p className="srcp">Run in our lab.</p>}
      <div className="morelinks">
        {b && b.id !== t.id && !del && <button className="btn sm" data-modal="compare-best" onClick={compareBest}>{I.cmp} Compare with best (#{b.id})</button>}
        {del
          ? <button className="btn sm" id="restoreT" onClick={restore}>Restore trial</button>
          : <button className="btn sm danger-o" data-modal="delete" onClick={(e) => { e.stopPropagation(); openModal('delete', { id: S.open }); }}>Delete trial</button>}
      </div>
    </>
  );
}

/* Record lab results. Inputs are uncontrolled: values are read when the form is submitted. */
function EnterForm({ t }) {
  const { S, up } = useApp();
  const [err, setErr] = useState('');
  const submit = (e) => {
    e.preventDefault();
    const o = e.currentTarget.querySelector('#fO'), c = e.currentTarget.querySelector('#fC');
    const ov = num(o.value), cv = num(c.value);
    if (!ov && !cv) { setErr('Enter at least one value, or press Cancel.'); o.focus(); return; }
    if (ov && (isNaN(+ov) || +ov < 1 || +ov > 10)) { setErr('Odour score needs to be a number from 1 to 10.'); o.focus(); return; }
    if (cv && (isNaN(+cv) || +cv < 0)) { setErr('Clarity needs to be 0 or more.'); c.focus(); return; }
    up((d) => {
      const u = snap(d), prev = best(d), x = d.trials.find((y) => y.id === d.open);
      applyResult(d, x, ov, cv);
      toast(d, resultMessage(d, x, prev), u);
      d.entering = false; d.open = null;
    }, `[data-open="${t.id}"]`);
  };
  return (
    <form className="form" id="enterForm" noValidate onSubmit={submit} onInput={() => setErr('')}>
      <p style={{ margin: 0, color: 'var(--text2)' }}>Type the values from the lab. Leave a box empty if it wasn't measured yet. Q’s estimates are only hints and are never saved as results.</p>
      <label htmlFor="fO">Odour score (1–10)</label>
      <input id="fO" inputMode="decimal" autoComplete="off" defaultValue={t.odour && t.odour.m != null ? f1(t.odour.m) : ''} placeholder={t.odour && t.odour.e != null ? '~' + f1(t.odour.e) : ''} />
      <div className="hint">{t.odour && t.odour.e != null ? <>Q estimated <b>~{f1(t.odour.e)}</b></> : t.odour && t.odour.m != null ? 'Current lab result shown' : 'No AI estimate'}</div>
      <label htmlFor="fC">Clarity (NTU)</label>
      <input id="fC" inputMode="decimal" autoComplete="off" defaultValue={t.clar && t.clar.m != null ? f1(t.clar.m) : ''} placeholder={t.clar && t.clar.e != null ? '~' + f1(t.clar.e) : ''} />
      <div className="hint">{t.clar && t.clar.e != null && <>Q estimated <b>~{f1(t.clar.e)}</b>. </>}{f1(S.limit)} or lower meets the goal.</div>
      <div className="err" id="fErr" role="alert">{err}</div>
    </form>
  );
}

/* Edit the recipe (lab trials) and notes (all trials). Inputs must still total 100%. */
function EditForm({ t }) {
  const { S, up } = useApp();
  const lit = t.src === 'lit';
  const rf = useRecipeForm('e', t.v);
  const submit = (e) => {
    e.preventDefault();
    const notes = e.currentTarget.querySelector('#e_notes').value.trim();
    let v = null;
    if (!lit) { v = rf.read(e.currentTarget); if (!v) return; }
    up((d) => { const u = snap(d); const x = d.trials.find((y) => y.id === d.open); if (v) x.v = v; x.notes = notes; d.editTrial = false; toast(d, `Trial #${x.id} updated.`, u); });
  };
  const field = (c) => (
    <div className="field" key={c.k}>
      <label htmlFor={`e_${c.k}`}>{colName(S, c)} <span style={{ color: 'var(--faint)', fontWeight: 400 }}>{shortUnit(S, c)}</span></label>
      <input id={`e_${c.k}`} data-comp={c.g === 'in' ? 'e' : undefined} inputMode="decimal" defaultValue={fv(t.v[c.k], c.k)} aria-invalid={rf.fieldErr[c.k] ? 'true' : undefined} />
      <div className="ferr" id={`ee_${c.k}`}>{rf.fieldErr[c.k] || ''}</div>
    </div>
  );
  return (
    <form className="form" id="editForm" noValidate onSubmit={submit} onInput={rf.onInput}>
      {lit
        ? <div className="note">{I.info}<span>Literature values come from a paper, so only the notes can be changed.</span></div>
        : <>
            <div className="sublabel">Formulation inputs <span className={`comp num ${totalOk(rf.total) ? 'ok' : 'bad'}`} id="eTot" aria-live="polite">Total {f1(inputsTotal(rf.total))}%</span></div>
            <div className="grid2">{COLS.filter((c) => c.g === 'in').map(field)}</div>
            <div className="sublabel">Processing</div>
            <div className="grid2">{COLS.filter((c) => c.g === 'proc').map(field)}</div>
          </>}
      <div className="sublabel">Experiment notes</div>
      <textarea id="e_notes" rows={4} placeholder="What you observed, changes to the method, anything to remember" defaultValue={t.notes || ''} />
      <div className="err" id="eErr" role="alert">{rf.err}</div>
    </form>
  );
}
