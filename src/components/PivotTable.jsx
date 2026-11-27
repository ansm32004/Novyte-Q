import { useApp } from '../store.js';
import { fv } from '../data.js';
import { best, colLabel, colUnit, live, visCols } from '../logic.js';
import { I } from './icons.jsx';
import { BestChip, Pill } from './bits.jsx';
import { ResCell } from './TrialTable.jsx';

/* Trials as columns, fields as rows. */
export default function PivotTable() {
  const { S, up } = useApp();
  const b = best(S), ts = live(S);
  const rowsDef = [
    { h: 'Status', f: (t) => <><Pill s={t.status} />{b && b.id === t.id && <> <BestChip /></>}</> },
    { h: 'Source', f: (t) => (t.src === 'lit' ? <span className="chip c-lit">{I.book} Literature</span> : 'Lab') },
    { h: 'Odour score · 1–10', f: (t) => <ResCell x={t.odour} t={t} kind="odour" />, res: 1 },
    { h: 'Clarity · NTU', f: (t) => <ResCell x={t.clar} t={t} kind="clar" />, res: 1 },
    ...visCols(S).map((c) => ({ h: `${colLabel(S, c)} · ${colUnit(S, c)}`, f: (t) => fv(t.v[c.k], c.k) })),
  ];
  return (
    <div className="scroll">
      <table className="full pivot" aria-label="Stage 2 trials, pivoted">
        <thead>
          <tr className="cols"><th className="rowh">Field</th>
            {ts.map((t) => (
              <th key={t.id} className="r">
                <button className="colbtn" data-open={t.id} style={{ fontSize: 13 }} onClick={(e) => { e.stopPropagation(); up((d) => { d.open = t.id; d.entering = false; }); }}>#{t.id}</button>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rowsDef.map((r) => (
            <tr key={r.h} style={{ cursor: 'default' }}><th className="rowh">{r.h}</th>
              {ts.map((t) => <td key={t.id} className={`r num ${r.res ? 'resgrp' : ''}`}>{r.f(t)}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
