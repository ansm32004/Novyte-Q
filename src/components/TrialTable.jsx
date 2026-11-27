import { useApp } from '../store.js';
import { f1, fv } from '../data.js';
import { best, colName, colTitle, gstart, shortUnit, stageRows, toast, visCols } from '../logic.js';
import { I } from './icons.jsx';
import { BestChip, LitIcon, Pill } from './bits.jsx';
import { resetFilters } from './StagesView.jsx';

/* A result value: measured, AI estimate (~), or nothing yet. */
export function ResCell({ x, t, kind }) {
  const { S } = useApp();
  if (!x) return <span className="none">{t.status === 'failed' ? 'No result' : 'Not measured'}</span>;
  if (x.m == null) return <span className="est num" title="AI estimate, not measured">~{f1(x.e)}</span>;
  const over = kind === 'clar' && x.m > S.limit && t.status !== 'deleted';
  return <span className={`m num ${over ? 'over' : ''}`} title={over ? `Above the ${f1(S.limit)} NTU limit` : undefined}>{f1(x.m)}</span>;
}

/* Column header: the name opens details (or a filter menu for Trial/Status); the arrow sorts. */
function HeadButton({ k, children }) {
  const { S, up } = useApp();
  const sorted = S.sort && S.sort.k === k;
  const filtered = (k === 'status' && (S.stShow.length < 4 || !S.showDeleted)) || (k === 'trial' && S.hideLit);
  const isMenu = k === 'trial' || k === 'status';
  const next = !sorted ? 'ascending' : S.sort.dir > 0 ? 'descending' : 'off';
  const title = colTitle(S, k);
  const label = isMenu
    ? <button className="hbtn" data-pop={k} aria-haspopup="dialog" aria-expanded={S.pop === k} title={`Filter ${title.toLowerCase()}`}
        onClick={(e) => { e.stopPropagation(); up((d) => { d.pop = d.pop === k ? null : k; }); }}>
        <span className="lab">{children}<span className="cv">{I.cdown}</span>{filtered && <span className="fd" aria-label="filtered" />}</span>
      </button>
    : <button className="hbtn" data-coldetail={k} aria-haspopup="dialog" aria-expanded={S.colOpen === k} title={`Open ${title} details`}
        onClick={(e) => { e.stopPropagation(); up((d) => { d.colOpen = k; d.pop = null; }); }}>
        <span className="lab">{children}</span>
      </button>;
  const sortClick = (e) => {
    e.stopPropagation();
    up((d) => { d.sort = !d.sort || d.sort.k !== k ? { k, dir: 1 } : d.sort.dir > 0 ? { k, dir: -1 } : null; }, `[data-sortk="${k}"]`);
  };
  return (
    <span className="hwrap">{label}
      <button className={`sortbtn ${sorted ? 'on' : ''}`} data-sortk={k} aria-label={`Sort by ${title}, ${next}`} title="Sort" onClick={sortClick}>
        {sorted ? (S.sort.dir > 0 ? '↑' : '↓') : I.sort}
      </button>
    </span>
  );
}

/* Keyboard on rows: Enter/Space opens, arrows move between rows. */
function rowKeys(e, onEnter) {
  if (e.target !== e.currentTarget) return;
  const rows = [...document.querySelectorAll('tbody tr[tabindex]')], i = rows.indexOf(e.currentTarget);
  if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onEnter(); }
  if (e.key === 'ArrowDown' && rows[i + 1]) { e.preventDefault(); rows[i + 1].focus(); }
  if (e.key === 'ArrowUp' && rows[i - 1]) { e.preventDefault(); rows[i - 1].focus(); }
}

function TrialRow({ t, b }) {
  const { S, up, hl } = useApp();
  const isB = b && b.id === t.id, cols = visCols(S);
  const open = () => up((d) => { d.open = t.id; d.entering = false; });
  const select = (e) => {
    const id = t.id, on = e.target.checked;
    if (on && S.sel.length >= 3) { e.target.checked = false; up((d) => toast(d, 'You can compare up to 3 trials.')); return; }
    up((d) => { d.sel = on ? [...d.sel, id] : d.sel.filter((x) => x !== id); }, `[data-sel="${id}"]`);
  };
  const cls = [isB && 'is-best', t.status === 'deleted' && 'deleted', hl === t.id && 'hl'].filter(Boolean).join(' ');
  return (
    <tr className={cls} tabIndex={0} data-open={t.id} onClick={(e) => { e.stopPropagation(); open(); }} onKeyDown={(e) => rowKeys(e, open)}>
      {S.selecting && (t.status === 'deleted'
        ? <td className="ck" />
        : <td className="ck" onClick={(e) => e.stopPropagation()}>
            <input type="checkbox" data-sel={t.id} checked={S.sel.includes(t.id)} onChange={select} aria-label={`Select trial ${t.id} to compare`} />
          </td>)}
      <td><span className="trialno num">#{t.id}{t.src === 'lit' && <LitIcon />}{isB && <BestChip />}</span></td>
      <td><Pill s={t.status} /></td>
      {cols.map((c, i) => <td key={c.k} className={`r num inp ${gstart(cols, i)}`}>{fv(t.v[c.k], c.k)}</td>)}
      <td className="r g resgrp rs"><ResCell x={t.odour} t={t} kind="odour" /></td>
      <td className="r resgrp"><ResCell x={t.clar} t={t} kind="clar" /></td>
    </tr>
  );
}

/* Q's suggestion, pinned under the run history. Inputs that differ from the best trial are highlighted. */
function IdeaRow({ b }) {
  const { S, openModal } = useApp();
  if (!S.idea) return null;
  const d = S.idea, cols = visCols(S);
  const run = () => openModal('run');
  return (
    <>
      <tr className="qsep"><td colSpan={(S.selecting ? 5 : 4) + cols.length}>Suggested by Q · not part of the run history until you add it</td></tr>
      <tr className="q" tabIndex={0} data-run="1" onClick={run}
        onKeyDown={(e) => {
          if (e.target !== e.currentTarget) return;
          const rows = [...document.querySelectorAll('tbody tr[tabindex]')], i = rows.indexOf(e.currentTarget);
          if (e.key === 'Enter') { e.preventDefault(); run(); }
          if (e.key === 'ArrowUp' && rows[i - 1]) { e.preventDefault(); rows[i - 1].focus(); }
        }}>
        {S.selecting && <td className="ck" />}
        <td><span className="trialno num" style={{ color: 'var(--q)' }}><span title="Suggested by Q" aria-label="Suggested by Q">Q</span> #{d.id}</span><span className="qlabel">Suggested next</span></td>
        <td><button className="runchip" data-modal="run" onClick={(e) => { e.stopPropagation(); run(); }}>RUN →</button></td>
        {cols.map((c, i) => (
          <td key={c.k} className={`r num ${gstart(cols, i)}`}>
            <span className={b && b.v[c.k] !== d.v[c.k] ? 'est inpdiff' : 'qdim'}>~{fv(d.v[c.k], c.k)}</span>
          </td>
        ))}
        <td className="r g resgrp rs"><span className="est num">~{f1(d.odour.e)}</span></td>
        <td className="r resgrp"><span className="est num">~{f1(d.clar.e)}</span></td>
      </tr>
    </>
  );
}

export default function TrialTable() {
  const { S, up, goStage } = useApp();
  const b = best(S);
  const cols = visCols(S), ins = cols.filter((c) => c.g === 'in').length, pr = cols.filter((c) => c.g === 'proc').length;
  const rows = stageRows(S);
  const ncols = (S.selecting ? 5 : 4) + cols.length;
  return (
    <div className="scroll">
      <table className="full" aria-label="Stage 2 trials">
        <thead>
          <tr className="grp">
            {S.selecting && <th className="ck" />}<th colSpan={2} />
            {ins > 0 && <th colSpan={ins} className="gs"><span className="gpill">Inputs <b>{ins}</b></span></th>}
            {pr > 0 && <th colSpan={pr} className="gs"><span className="gpill">Processing <b>{pr}</b></span></th>}
            <th colSpan={2} className="rs"><span className="gpill res">Results <b>2</b></span></th>
          </tr>
          <tr className="cols">
            {S.selecting && <th className="ck"><span className="sr">Select</span></th>}
            <th className="left"><HeadButton k="trial">Trial</HeadButton></th>
            <th className="left"><HeadButton k="status">Status</HeadButton></th>
            {cols.map((c, i) => (
              <th key={c.k} className={`r ${gstart(cols, i)}`}>
                <HeadButton k={c.k}>{colName(S, c)}<span className="br">({shortUnit(S, c)})</span></HeadButton>
                {c.k === 'mc' && <button className="srcico" data-stage="1" title="From Stage 1 · trial #5. Open Stage 1" aria-label="From Stage 1, open Stage 1" onClick={() => goStage(1)}>{I.up}</button>}
              </th>
            ))}
            <th className="r rs"><HeadButton k="odour">{I.target}Odour score<span className="br">(1–10)</span></HeadButton></th>
            <th className="r"><HeadButton k="clar">Clarity<span className="br">(NTU)</span></HeadButton></th>
          </tr>
        </thead>
        <tbody>
          {rows.length
            ? rows.map((t) => <TrialRow key={t.id} t={t} b={b} />)
            : <tr style={{ cursor: 'default' }}><td colSpan={ncols} className="empty">No trials match these filters. <button className="link" id="resetF" onClick={() => up(resetFilters)}>Clear filters</button></td></tr>}
          <IdeaRow b={b} />
        </tbody>
      </table>
    </div>
  );
}
