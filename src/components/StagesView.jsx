import { useEffect, useRef } from 'react';
import { useApp } from '../store.js';
import { STAGES, STATUS, f1 } from '../data.js';
import { best, count, live, stageLine, colTitle, snap, toast } from '../logic.js';
import { I } from './icons.jsx';
import Hero from './Hero.jsx';
import TrialTable from './TrialTable.jsx';
import PivotTable from './PivotTable.jsx';

export default function StagesView() {
  const { S, goStage } = useApp();
  const b = best(S);
  const title = (
    <div className="ctitle">
      <div><h1>Strawberry fragrance base</h1><p className="lede">Three stages. The best trial of each stage becomes an ingredient in the next.</p></div>
      {S.stage !== 0 && <button className="btn sm" data-stage="0" onClick={() => goStage(0)}>Project overview</button>}
    </div>
  );
  if (S.stage === 0) return <>{title}<OverviewPage /></>;
  return (
    <>
      {title}
      <section className="card">
        <CompactSwitcher />
        <div>
          {S.stage === 2 && <StageTwo />}
          {S.stage === 1 && (
            <div className="innerpanel">
              <div className="ring" style={{ background: 'var(--best-soft)', color: 'var(--best)' }}>{I.check}</div>
              <h2>Stage 1 is done</h2>
              <p>Trial #5 was chosen as the output, with a yield of 91.2%. Its product is the methyl cinnamate used in Stage 2.</p>
              <button className="btn solid" data-stage="2" onClick={() => goStage(2)}>Back to Stage 2</button>{' '}
              <button className="btn">View its 7 trials</button>
            </div>
          )}
          {S.stage === 3 && (
            <div className="innerpanel">
              <div className="ring" style={{ border: '2px dashed var(--rule)', color: 'var(--muted)' }}>{I.lock}</div>
              <h2>Stage 3 is waiting for Stage 2</h2>
              <p>When Stage 2 is done, its best trial{b ? ` (right now #${b.id})` : ''} becomes the fragrance for this body lotion. You can plan trials now.</p>
              <button className="btn solid" data-stage="2" onClick={() => goStage(2)}>Back to Stage 2</button>{' '}
              <button className="btn">Plan trials early</button>
            </div>
          )}
        </div>
      </section>
    </>
  );
}

/* "Stage 2 of 3" switcher with previous/next arrows, a menu, and a 3-part progress track. */
function CompactSwitcher() {
  const { S, up, goStage } = useApp();
  const ref = useRef(null);
  const cur = STAGES[S.stage - 1], n = STAGES.length;

  // Add a shadow once the switcher sticks to the top while scrolling.
  useEffect(() => {
    const onScroll = () => { const t = ref.current; if (t) t.classList.toggle('stuck', t.getBoundingClientRect().top <= 0 && window.scrollY > 40); };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const nav = (to, disabled) => () => { if (!disabled) goStage(to); };
  return (
    <div className="sw" role="navigation" aria-label="Project stages" ref={ref}>
      <button className="swnav prev" data-stage={Math.max(1, S.stage - 1)} aria-label="Previous stage"
        aria-disabled={S.stage === 1 ? 'true' : undefined} tabIndex={S.stage === 1 ? -1 : undefined}
        onClick={nav(Math.max(1, S.stage - 1), S.stage === 1)}>{I.chev}</button>
      <div className="swmain">
        <button className="swbtn" id="swB" aria-haspopup="menu" aria-expanded={S.swOpen}
          onClick={(e) => { e.stopPropagation(); up((d) => { d.swOpen = !d.swOpen; }, '#swB'); }}>
          <span className="l1"><span className="of num">Stage {cur.n} of {n}</span>{cur.name}<span className="cv">{I.cdown}</span></span>
          <span className="l2"><span className={`chip c-${cur.type}`}>{cur.type.toUpperCase()}</span>{stageLine(S, cur.n)}</span>
        </button>
        {S.swOpen && (
          <div className="swmenu" role="menu">
            {STAGES.map((s) => (
              <button key={s.n} role="menuitem" className={s.cls} data-stage={s.n} aria-current={s.n === S.stage ? 'true' : undefined} onClick={() => goStage(s.n)}>
                <span className="no">{s.cls === 'done' ? I.check : s.n}</span>
                <span className="mi"><b>{s.name}</b><small>{stageLine(S, s.n)}</small></span>
                <span className={`chip c-${s.type}`}>{s.type.toUpperCase()}</span>
              </button>
            ))}
          </div>
        )}
      </div>
      <button className="swnav" data-stage={Math.min(n, S.stage + 1)} aria-label="Next stage"
        aria-disabled={S.stage === n ? 'true' : undefined} tabIndex={S.stage === n ? -1 : undefined}
        onClick={nav(Math.min(n, S.stage + 1), S.stage === n)}>{I.chev}</button>
      <div className="swtrack" aria-hidden="true">
        {STAGES.map((s) => (
          <button key={s.n} className={`seg2 ${s.cls}`} data-stage={s.n} tabIndex={-1} aria-current={s.n === S.stage ? 'true' : undefined}
            title={`Stage ${s.n}: ${s.name}`} onClick={() => goStage(s.n)}><i /><span>{s.n}. {s.name}</span></button>
        ))}
      </div>
    </div>
  );
}

function StageTwo() {
  const { S, up, openModal } = useApp();
  const dels = S.trials.filter((t) => t.status === 'deleted').length;
  const startCompare = (e) => {
    e.stopPropagation();
    if (S.sel.length < 2) { up((d) => toast(d, 'Select at least 2 trials.')); return; }
    const ids = [...S.sel].sort((a, c) => a - c);
    up((d) => { d.selecting = false; d.sel = []; });
    openModal('compare', { ids });
  };
  return (
    <>
      <Hero />
      <div className="tbar">
        <div className="left">
          <h2>Run history <span className="num">{live(S).length} trials{dels ? ` · ${dels} deleted` : ''}</span></h2>
          <span className="legend" title="~values in results are AI estimates. Update them after each lab run."><span className="est">~8.0</span> AI estimate, update after each lab run</span>
        </div>
        <div className="tools">
          <button className="btn sm" id="selMode" aria-pressed={S.selecting}
            onClick={() => up((d) => { d.selecting = !d.selecting; if (!d.selecting) d.sel = []; }, '#selMode')}>{I.cmp} Compare</button>
          <button className="btn sm" id="pivotT" aria-pressed={S.pivot} onClick={() => up((d) => { d.pivot = !d.pivot; }, '#pivotT')}>{I.pivot} Pivoted view</button>
          <span className="tdiv" aria-hidden="true" />
          <button className="btn sm" data-modal="goals" onClick={(e) => { e.stopPropagation(); openModal('goals'); }}>{I.target} Goals</button>
          <button className="btn sm" data-modal="cols" onClick={(e) => { e.stopPropagation(); openModal('cols'); }}>{I.trash} Delete columns</button>
          <span className="tdiv" aria-hidden="true" />
          <button className="btn sm" data-modal="export" onClick={(e) => { e.stopPropagation(); openModal('export'); }}>{I.dl} Export Excel</button>
          <button className="btn sm solid" data-modal="new" onClick={(e) => { e.stopPropagation(); openModal('new'); }}>{I.plus} Add trial</button>
        </div>
      </div>
      {S.selecting && (
        <div className="selbar">
          <span className="grow">Select 2 or 3 trials to compare. <b>{S.sel.length}</b> selected.</span>
          <button className="btn sm plain" id="clearSel" onClick={() => up((d) => { d.sel = []; d.selecting = false; })}>Cancel</button>
          <button className="btn sm solid" data-modal="compare" aria-disabled={S.sel.length < 2 ? 'true' : undefined} onClick={startCompare}>Compare</button>
        </div>
      )}
      <AppliedBar />
      {S.pivot ? <PivotTable /> : <TrialTable />}
      <div className="cardfoot">
        <span>
          {S.hidden.length > 0 && <>{S.hidden.length} hidden · <button className="link" id="showCols" onClick={() => up((d) => { const u = snap(d); d.hidden = []; toast(d, 'All columns are back.', u); })}>Show all</button> · </>}
          {dels} deleted trial{dels === 1 ? '' : 's'}: kept on record, left out of the best trial and the chart
        </span>
        <span>Click a column name for details. Use the arrows to sort. Click a trial to open it.</span>
      </div>
    </>
  );
}

/* Chips that show which sort and filters are on, each removable. */
function AppliedBar() {
  const { S, up } = useApp();
  const out = [];
  const chip = (key, text, label, fn) => out.push(
    <span className="ap" key={key}>{text}<button data-clear={key} aria-label={label} onClick={() => up(fn)}>{I.x}</button></span>);
  if (S.sort) chip('sort', `Sorted by ${colTitle(S, S.sort.k)} ${S.sort.dir > 0 ? '(low to high)' : '(high to low)'}`, 'Remove sort', (d) => { d.sort = null; });
  if (S.stShow.length < 4) chip('status', `Status: ${S.stShow.map((x) => STATUS[x]).join(', ')}`, 'Show all statuses', (d) => { d.stShow = ['completed', 'inprogress', 'planned', 'failed']; });
  if (S.hideLit) chip('lit', 'Literature trials hidden', 'Show literature trials', (d) => { d.hideLit = false; });
  if (S.hideOver) chip('over', 'Too cloudy trials hidden', 'Show them', (d) => { d.hideOver = false; });
  if (!out.length) return null;
  return (
    <div className="applied">{out}
      <button className="link" id="resetF" style={{ fontWeight: 400 }} onClick={() => up(resetFilters)}>Clear all</button>
    </div>
  );
}
export const resetFilters = (d) => { d.sort = null; d.stShow = ['completed', 'inprogress', 'planned', 'failed']; d.hideLit = false; d.hideOver = false; };

/* Project page: one card per stage, with the hand-off between stages. */
function OverviewPage() {
  const { S, goStage } = useApp();
  const b = best(S);
  const fin = count(S, 'completed') + count(S, 'failed'), tot = live(S).length, run = count(S, 'inprogress'), plan = count(S, 'planned');
  const p = (x) => (x / tot) * 100;
  const seg = (w, c, k) => <span key={k} style={{ width: `${w}%`, background: c }} />;
  const cards = [
    { n: 1, cls: 'done', name: 'Methyl cinnamate synthesis', chip: ['c-reaction', 'REACTION'], badge: ['ok', 'OUTPUT: #5'], goal: 'Optimizing yield',
      bar: [seg(100, 'var(--ink)', 'a')], barLabel: '7 of 7 trials done', facts: [['Trials', '7 done'], ['Best', 'Yield 91.2%'], ['Output', 'Trial #5']],
      btn: 'btn sm', note: 'Feeds Stage 2 as methyl cinnamate' },
    { n: 2, cls: 'cur', name: 'Fragrance concentrate', chip: ['c-formulation', 'FORMULATION'], badge: ['run', 'In progress'], goal: `Optimizing odour score, clarity ≤ ${f1(S.limit)} NTU`,
      bar: [seg(p(count(S, 'completed')), 'var(--ink)', 'a'), seg(p(count(S, 'failed')), 'var(--fail)', 'b'), seg(p(run), 'var(--run)', 'c'),
        seg(p(plan), 'repeating-linear-gradient(90deg,#C9D1CD 0 2px,transparent 2px 5px)', 'd')],
      barLabel: `${fin} of ${tot} trials done`, facts: [['Trials', `${fin} of ${tot} done`], ['Best', b ? `#${b.id} · odour ${f1(b.odour.m)}` : 'None yet'], ['To run', `${run + plan}${S.idea ? ' + Q idea' : ''}`]],
      btn: 'btn sm solid', note: S.idea ? 'Q has a suggestion waiting' : 'No suggestion waiting' },
    { n: 3, cls: 'lock', name: 'Body lotion', chip: ['c-emulsion', 'EMULSION'], badge: ['lock', 'LOCKED'], goal: 'Waiting on Stage 2',
      bar: [], barLabel: 'No trials yet', facts: [['Trials', 'None yet'], ['Starts with', b ? `Stage 2, trial #${b.id}` : 'Stage 2 best'], ['Status', 'Locked']],
      btn: 'btn sm', note: 'Unlocks when Stage 2 is done' },
  ];
  const card = (o) => (
    <article className={`ovc ${o.cls}`} key={o.n}>
      <div className="ovtop"><span className="no">{o.cls === 'done' ? I.check : o.n}</span><span className="ovstage">Stage {o.n}</span>
        <span className={`chip ${o.chip[0]}`}>{o.chip[1]}</span><span className={`ovbadge ${o.badge[0]}`}>{o.badge[1]}</span></div>
      <h2>{o.name}</h2><p className="ovgoal">{o.goal}</p>
      <div className="ovbar" role="img" aria-label={o.barLabel}>{o.bar}</div>
      <dl className="ovfacts">{o.facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd className="num">{v}</dd></div>)}</dl>
      <div className="ovfoot"><button className={o.btn} data-stage={o.n} onClick={() => goStage(o.n)}>Open stage</button><span className="ovnote">{o.note}</span></div>
    </article>
  );
  return (
    <section className="overview-grid" aria-label="Project stages">
      {card(cards[0])}
      <div className="ovarrow" aria-hidden="true">{I.chev}<small>trial #5</small></div>
      {card(cards[1])}
      <div className="ovarrow" aria-hidden="true">{I.chev}<small>{b ? 'best #' + b.id : 'best trial'}</small></div>
      {card(cards[2])}
    </section>
  );
}
