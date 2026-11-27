import { useState } from 'react';
import { useApp } from '../store.js';
import { COLS, DESC, INPUT_KEYS, f1, fv, inputsTotal, totalOk } from '../data.js';
import { applyResult, best, canEdit, colName, num, resultMessage, shortUnit, snap, toast } from '../logic.js';
import { I } from './icons.jsx';
import { BestChip, Pill } from './bits.jsx';

/* Side panel for one column: what it means, a small trend, every trial's value (editable), and settings. */
export default function ColumnDrawer() {
  const { S, up, closeColDrawer } = useApp();
  const [cellErr, setCellErr] = useState({});
  const [err, setErr] = useState('');
  const [limErr, setLimErr] = useState('');
  const [setErrMsg, setSetErr] = useState('');

  const k = S.colOpen, isRes = k === 'odour' || k === 'clar', c = COLS.find((x) => x.k === k);
  const name = isRes ? (k === 'odour' ? 'Odour score' : 'Clarity') : colName(S, c);
  const unit = isRes ? (k === 'odour' ? '1–10' : 'NTU') : shortUnit(S, c);
  const group = isRes ? 'Result' : c.g === 'in' ? 'Formulation input' : 'Processing';
  const b = best(S), all = S.trials.slice().sort((x, y) => x.id - y.id);
  const val = (t) => (isRes ? (t[k] ? (t[k].m != null ? t[k].m : null) : null) : t.v[k]);
  const state = (t) => {
    if (t.status === 'deleted') return ['del', 'Deleted'];
    if (!isRes) return t.src === 'lit' ? ['lit', 'From paper'] : ['meas', 'Recorded'];
    const x = t[k];
    if (!x) return t.status === 'failed' ? ['fail', 'No result'] : ['miss', 'Missing'];
    return x.m != null ? (t.src === 'lit' ? ['lit', 'From paper'] : ['meas', 'Measured']) : ['est', 'AI estimate'];
  };
  const vals = all.filter((t) => t.status !== 'deleted' && val(t) != null && (isRes ? true : t.status === 'completed')).map(val);
  const lo = vals.length ? Math.min(...vals) : null, hi = vals.length ? Math.max(...vals) : null;
  const cnt = { meas: 0, est: 0, miss: 0, del: 0 };
  all.forEach((t) => { const st = state(t)[0]; if (st === 'meas' || st === 'lit') cnt.meas++; else if (st === 'est') cnt.est++; else if (st === 'del') cnt.del++; else cnt.miss++; });
  const bestTxt = k === 'odour' ? (b ? `#${b.id} · ${f1(b.odour.m)}` : 'None yet')
    : k === 'clar' ? (b ? <>#{b.id} · {f1(b.clar.m)} <small>(limit ≤ {f1(S.limit)})</small></> : `Limit ≤ ${f1(S.limit)}`)
      : (b ? `#${b.id} used ${fv(b.v[k], k)} ${unit}` : 'No best trial yet');
  const fmt = (x) => (isRes ? f1(x) : fv(x, k));

  /* Save all changed values in the panel at once. */
  const saveValues = (e) => {
    const root = e.currentTarget.closest('.drawer');
    const prev = best(S), changed = [], errs = {};
    let bad = false;
    const draft = S.trials.map((t) => ({ id: t.id, v: { ...t.v } }));
    root.querySelectorAll('.cdin').forEach((inp) => {
      const id = +inp.dataset.cdt, t = S.trials.find((x) => x.id === id), raw = num(inp.value);
      if (!canEdit(t)) return;
      if (isRes) {
        const cur = t[k] && t[k].m != null ? f1(t[k].m) : '';
        if (raw === '' || raw === cur) return;
        const n = +raw;
        if (isNaN(n) || (k === 'odour' && (n < 1 || n > 10)) || (k === 'clar' && n < 0)) { errs[id] = k === 'odour' ? '1 to 10' : '0 or more'; bad = true; return; }
        changed.push({ id, val: n });
      } else {
        if (raw === '' || isNaN(+raw) || +raw < 0) { errs[id] = '0 or more'; bad = true; return; }
        if (+raw === t.v[k]) return;
        const dv = draft.find((x) => x.id === id); dv.v[k] = +raw;
        if (INPUT_KEYS.includes(k) && !totalOk(dv.v)) { errs[id] = `Total ${f1(inputsTotal(dv.v))}%`; bad = true; return; }
        changed.push({ id, val: +raw });
      }
    });
    setCellErr(errs);
    if (bad) { setErr(isRes ? 'Check the highlighted values.' : 'Some trials would no longer add up to 100%. Adjust another input of that trial first, from its trial panel.'); return; }
    if (!changed.length) { setErr('No changes to save.'); return; }
    setErr('');
    up((d) => {
      const u = snap(d);
      changed.forEach(({ id, val: v }) => { const t = d.trials.find((x) => x.id === id); if (isRes) applyResult(d, t, k === 'odour' ? v : '', k === 'clar' ? v : ''); else t.v[k] = v; });
      const last = d.trials.find((x) => x.id === changed[changed.length - 1].id);
      toast(d, isRes ? (changed.length === 1 ? resultMessage(d, last, prev) : `${changed.length} results saved.`) : `${changed.length} value${changed.length > 1 ? 's' : ''} updated.`, u);
    });
  };
  const saveLimit = (e) => {
    const v = num(e.currentTarget.parentElement.querySelector('#cdLim').value);
    if (v === '' || isNaN(+v) || +v <= 0) { setLimErr('Enter a number above 0.'); return; }
    up((d) => { const u = snap(d); d.limit = +v; toast(d, `Clarity limit is now ${f1(d.limit)} NTU.`, u); });
  };
  const saveSettings = (e) => {
    const root = e.currentTarget.closest('.dbody');
    const n = root.querySelector('#cdName').value.trim(), un = root.querySelector('#cdUnit').value.trim();
    if (!n) { setSetErr('Give the column a name.'); return; }
    up((d) => { const u = snap(d); d.meta[k] = { label: n, unit: un }; toast(d, 'Column updated.', u); });
  };
  const hideColumn = () => up((d) => { const u = snap(d); d.hidden.push(k); if (d.sort && d.sort.k === k) d.sort = null; d.colOpen = null; toast(d, `${colName(d, c)} hidden.`, u); });

  return (
    <>
      <div className="scrim" id="cdscrim" onClick={closeColDrawer} />
      <aside className="drawer coldrawer" role="dialog" aria-modal="true" aria-labelledby="cdh">
        <div className="dhead">
          <div><div className="eyebrow">{group}</div>
            <h2 id="cdh">{name} <span style={{ color: 'var(--muted)', fontWeight: 400, fontSize: 17 }}>({unit})</span></h2></div>
          <button className="btn plain x" id="closeCD" aria-label="Close column details" onClick={closeColDrawer}>{I.x}</button>
        </div>
        <div className="dbody">
          <p style={{ margin: '0 0 14px', color: 'var(--text2)' }}>{DESC[k]}</p>
          <div className="facts cdfacts">
            <div><div className="k">Best trial</div><div className="v num">{bestTxt}</div></div>
            <div><div className="k">{isRes ? 'Measured range' : 'Range in completed trials'}</div><div className="v num">{lo != null ? `${fmt(lo)} to ${fmt(hi)}` : 'None yet'}</div></div>
            <div><div className="k">Values</div><div className="v num"><small>{cnt.meas} {isRes ? 'measured' : 'recorded'} · {cnt.est} estimated · {cnt.miss} missing · {cnt.del} deleted</small></div></div>
          </div>
          <h3>Across trials</h3>
          <Trend all={all} k={k} isRes={isRes} name={name} b={b} limit={S.limit} />
          <h3>Values</h3>
          <table className="cdt">
            <thead><tr><th>Trial</th><th>Status</th><th>State</th><th className="r">{name} ({unit})</th></tr></thead>
            <tbody>
              {all.map((t) => {
                const [st, stl] = state(t), x = isRes ? t[k] : null;
                let cell;
                if (canEdit(t)) {
                  const cur = isRes ? (x && x.m != null ? f1(x.m) : '') : fv(t.v[k], k);
                  const ph = isRes ? (x && x.e != null ? '~' + f1(x.e) : 'Not measured') : '';
                  cell = <input className="cdin num" data-cdt={t.id} defaultValue={cur} placeholder={ph} inputMode="decimal" aria-label={`${name} for trial ${t.id}`}
                    onInput={() => { setCellErr((p) => ({ ...p, [t.id]: '' })); setErr(''); }} />;
                } else {
                  const v = isRes ? (x ? (x.m != null ? f1(x.m) : `~${f1(x.e)}`) : '—') : fv(t.v[k], k);
                  cell = <span className={`num cdv ${st}`}>{v}</span>;
                }
                return (
                  <tr key={t.id} className={st === 'del' ? 'deleted' : ''}>
                    <td className="num"><b>#{t.id}</b>{t.src === 'lit' && <span className="lit">{I.book}</span>}{b && b.id === t.id && <> <BestChip /></>}</td>
                    <td><Pill s={t.status} /></td>
                    <td><span className={`stag ${st}`}>{stl}</span></td>
                    <td className="r">{cell}<div className="ferr" id={`cde_${t.id}`}>{cellErr[t.id] || ''}</div></td>
                  </tr>
                );
              })}
              {S.idea && (
                <tr className="qline"><td><b style={{ color: 'var(--q)' }}>Q #9</b></td><td><span className="stag est">Suggestion</span></td><td><span className="stag est">AI estimate</span></td>
                  <td className="r"><span className="num cdv est">~{isRes ? f1(S.idea[k].e) : fv(S.idea.v[k], k)}</span></td></tr>
              )}
            </tbody>
          </table>
          <p className="cdhint">{isRes ? 'Type a lab value to record it. Q’s estimates stay estimates until you do.' : 'Formulation inputs must still add up to 100% for each trial.'} Literature and deleted trials are read-only.</p>
          <div className="err" id="cdErr" role="alert">{err}</div>
          <div style={{ display: 'flex', gap: 8, margin: '6px 0 4px' }}><button className="btn solid" id="cdSave" onClick={saveValues}>Save values</button></div>
          {isRes ? (k === 'clar' && <>
            <h3>Limit</h3>
            <div className="inline"><input id="cdLim" defaultValue={f1(S.limit)} inputMode="decimal" aria-label="Clarity limit in NTU" /><span>NTU or lower</span><button className="btn sm" id="cdLimS" onClick={saveLimit}>Save limit</button></div>
            <div className="ferr" id="cdLimE">{limErr}</div>
          </>) : <>
            <h3>Column settings</h3>
            <div className="grid2">
              <div className="field"><label htmlFor="cdName">Name</label><input id="cdName" defaultValue={colName(S, c)} /></div>
              <div className="field"><label htmlFor="cdUnit">Unit</label><input id="cdUnit" defaultValue={shortUnit(S, c)} /></div>
            </div>
            <div style={{ display: 'flex', gap: 8 }}><button className="btn sm" id="cdSet" onClick={saveSettings}>Save name and unit</button><button className="btn sm plain" id="cdHide" onClick={hideColumn}>Hide column</button></div>
            <div className="ferr" id="cdSetE">{setErrMsg}</div>
          </>}
        </div>
      </aside>
    </>
  );
}

/* Small line chart of the column's values across trials, in run order. */
function Trend({ all, k, isRes, name, b, limit }) {
  const pts = all.filter((t) => t.status !== 'deleted').map((t) => {
    const x = isRes ? t[k] : { m: t.v[k] };
    return { id: t.id, m: x && x.m != null ? x.m : null, e: x && x.m == null && x.e != null ? x.e : null, best: b && b.id === t.id };
  });
  const nums = pts.flatMap((p) => [p.m, p.e]).filter((v) => v != null);
  let ymin = isRes && k === 'odour' ? 1 : Math.min(...nums), ymax = isRes && k === 'odour' ? 10 : Math.max(...nums);
  if (k === 'clar') { ymin = 0; ymax = Math.max(ymax, limit) * 1.1; }
  if (ymax === ymin) { ymax += 1; ymin -= 1; }
  const W = 420, H = 96, px = (i) => 24 + (i * (W - 48)) / Math.max(1, pts.length - 1), py = (v) => H - 14 - ((v - ymin) / (ymax - ymin)) * (H - 28);
  const line = pts.map((p, i) => (p.m != null ? `${px(i)},${py(p.m)}` : null)).filter(Boolean).join(' ');
  return (
    <svg className="trend" viewBox={`0 0 ${W} ${H + 16}`} role="img" aria-label={`${name} across trials`}>
      {k === 'clar' && <>
        <line x1="0" x2={W} y1={py(limit)} y2={py(limit)} stroke="#B42318" strokeDasharray="3 3" strokeWidth="1" />
        <text x={W - 2} y={py(limit) - 4} textAnchor="end" fontSize="10" fill="#B42318">limit {f1(limit)}</text>
      </>}
      <polyline points={line} fill="none" stroke="#9AA49F" strokeWidth="1.2" />
      {pts.map((p, i) => (p.m != null
        ? <circle key={p.id} cx={px(i)} cy={py(p.m)} r={p.best ? 5 : 4} fill={p.best ? '#1E7148' : '#18211E'} />
        : p.e != null
          ? <circle key={p.id} cx={px(i)} cy={py(p.e)} r="4" fill="#F2F0FC" stroke="#5546C2" strokeWidth="1.5" strokeDasharray="2 2" />
          : <text key={p.id} x={px(i)} y={H - 10} textAnchor="middle" fontSize="11" fill="#B42318">✕</text>))}
      {pts.map((p, i) => <text key={'l' + p.id} x={px(i)} y={H + 12} textAnchor="middle" fontSize="10.5" fill="#64706B">#{p.id}</text>)}
    </svg>
  );
}
