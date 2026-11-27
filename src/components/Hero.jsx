import { useApp } from '../store.js';
import { STATUS, f1 } from '../data.js';
import { best, count, live, writeLS } from '../logic.js';
import { I } from './icons.jsx';

/* Top of Stage 2: progress headline, key facts, and the results chart (can be hidden). */
export default function Hero() {
  const { S, up, openModal } = useApp();
  const b = best(S);
  const fin = count(S, 'completed'), fail = count(S, 'failed'), run = count(S, 'inprogress'), plan = count(S, 'planned');
  const tot = live(S).length, left = run + plan;
  const toggleChart = () => up((d) => { d.chartHidden = !d.chartHidden; writeLS('nq-chart-hidden', d.chartHidden ? '1' : '0'); }, '#chartT');
  return (
    <section className="hero" aria-label="Stage progress">
      <div className="hero-top">
        <div>
          <h2 className="num">{fin + fail} of {tot} <span>trials done</span></h2>
          <p className="sub">
            {left ? <><b>{left} to go:</b> {run} in progress, {plan} planned.</> : <b>All trials done.</b>} {S.idea ? 'Q suggests one more.' : ''}
          </p>
        </div>
        <div className="facts">
          <div><div className="k">Input</div><div className="v" title="Using output from Stage 1 · Methyl cinnamate synthesis, trial #5 (yield 91.2%)">Stage 1 · trial #5 <small>(yield 91.2%)</small></div></div>
          <div>
            <div className="k">Goal <button className="link" data-modal="goals" style={{ fontSize: 12, fontWeight: 400 }} onClick={(e) => { e.stopPropagation(); openModal('goals'); }}>Edit</button></div>
            <div className="v">Highest odour score <small className="num">· clarity ≤ {f1(S.limit)}</small></div>
          </div>
          <div><div className="k">Best so far</div><div className="v num" style={{ color: 'var(--best)' }}>{b ? `#${b.id} · ${f1(b.odour.m)}` : 'None yet'}</div></div>
        </div>
      </div>
      <div className="charthead">
        <span className="ct">{S.chartHidden ? 'Trial progress' : <>Results by trial <span style={{ fontWeight: 400, color: 'var(--muted)' }}>· bar shows odour score, chip shows clarity</span></>}</span>
        <button className="btn sm charttoggle" id="chartT" aria-expanded={!S.chartHidden} aria-controls="trialChart" onClick={toggleChart}>
          {S.chartHidden ? <>{I.cdown} Show chart</> : <>{I.cup} Hide chart</>}
        </button>
      </div>
      {S.chartHidden ? (
        <div className="slim" id="trialChart">
          <span className="mbar big" role="img" aria-label={`${fin} completed, ${fail} failed, ${run} in progress, ${plan} planned`}>
            <span style={{ width: `${(fin / tot) * 100}%`, background: 'var(--ink)' }} />
            <span style={{ width: `${(fail / tot) * 100}%`, background: 'var(--fail)' }} />
            <span style={{ width: `${(run / tot) * 100}%`, background: 'var(--run)' }} />
            <span style={{ width: `${(plan / tot) * 100}%`, background: 'repeating-linear-gradient(90deg,#C9D1CD 0 2px,transparent 2px 5px)' }} />
          </span>
          <span className="mkey num">
            <span><i style={{ background: 'var(--ink)' }} />{fin} completed</span><span><i style={{ background: 'var(--fail)' }} />{fail} failed</span>
            <span><i style={{ background: 'var(--run)' }} />{run} in progress</span><span><i style={{ background: '#C9D1CD' }} />{plan} planned</span>
          </span>
        </div>
      ) : <BarChart b={b} />}
    </section>
  );
}

const H = (v) => ((Math.max(0, Math.min(10, v)) / 10) * 100).toFixed(2);

function ClarChip({ c }) {
  const { S } = useApp();
  if (c && c.m != null) { const over = c.m > S.limit; return <span className={`bclar ${over ? 'bad' : 'ok'}`}>{over ? '✕ Cloudy' : '✓ Clear'} · {f1(c.m)}</span>; }
  if (c && c.e != null) return <span className="bclar est">~{f1(c.e)} estimate</span>;
  return <span className="bclar none">Clarity not measured</span>;
}

/* One bar per trial (odour score, 0–10), a clarity chip under each, and Q's suggestion at the end. */
function BarChart({ b }) {
  const { S, up, setHl, openModal } = useApp();
  const L = live(S).slice().sort((x, y) => x.id - y.id);
  const dels = S.trials.filter((t) => t.status === 'deleted');
  const open = (id) => (e) => { e.stopPropagation(); up((d) => { d.open = id; d.entering = false; }); };
  const hover = (id) => ({ onMouseEnter: () => setHl(id), onFocus: () => setHl(id), onMouseLeave: () => setHl(null), onBlur: () => setHl(null) });

  const column = (t) => {
    const o = t.odour, isB = b && b.id === t.id;
    let bar;
    if (o && o.m != null) bar = <span className={`bbar ${isB ? 'best' : 'meas'}`} style={{ height: `${H(o.m)}%` }}>{isB && <span className="btag">★ Best</span>}<b className="bv">{f1(o.m)}</b></span>;
    else if (o && o.e != null) bar = <span className="bbar est" style={{ height: `${H(o.e)}%` }}><b className="bv">~{f1(o.e)}</b></span>;
    else bar = <span className={`bnone ${t.status === 'failed' ? 'failed' : ''}`}>{t.status === 'failed' ? <>✕ Failed<br /><small>no result</small></> : 'Not measured'}</span>;
    return (
      <button key={t.id} className={`bcol ${isB ? 'isbest' : ''}`} data-open={t.id} data-hl={t.id} aria-label={`Trial ${t.id}, ${STATUS[t.status]}. Open trial`}
        onClick={open(t.id)} {...hover(t.id)}>
        <span className="bplot">{bar}</span>
        <span className="bx"><b>#{t.id}</b><small>{STATUS[t.status]}</small><ClarChip c={t.clar} /></span>
      </button>
    );
  };
  const d = S.idea;
  return (
    <>
      <div className="bc" id="trialChart" role="group" aria-label="Odour score of each trial as bars, with clarity below">
        <div className="bytitle">Odour score <span>(0–10, taller is better)</span></div>
        <div className="bbody">
          <div className="bgrid" aria-hidden="true">
            {[0, 2, 4, 6, 8, 10].map((v) => <span key={v} className="bgl" style={{ bottom: `${H(v)}%` }}><i>{v}</i></span>)}
            {b && <span className="bline" style={{ bottom: `${H(b.odour.m)}%` }}><em>Best so far {f1(b.odour.m)}</em></span>}
          </div>
          <div className="bcols">
            {L.map(column)}
            {d && <>
              <div className="bsep" aria-hidden="true" />
              <button className="bcol q" data-modal="run" onClick={(e) => { e.stopPropagation(); openModal('run'); }}
                aria-label={`Q suggests trial 9, predicted odour about ${f1(d.odour.e)}, range ${f1(d.odour.lo)} to ${f1(d.odour.hi)}. Review it`}>
                <span className="bplot">
                  <span className="bwhisk" style={{ bottom: `${H(d.odour.lo)}%`, height: `${(H(d.odour.hi) - H(d.odour.lo)).toFixed(2)}%` }} />
                  <span className="bbar qb" style={{ height: `${H(d.odour.e)}%` }}><b className="bv">~{f1(d.odour.e)}<small>{f1(d.odour.lo)}–{f1(d.odour.hi)}</small></b></span>
                </span>
                <span className="bx"><b style={{ color: 'var(--q)' }}>Q #9</b><small style={{ color: 'var(--q)' }}>Suggested · not run</small><ClarChip c={d.clar} /></span>
              </button>
            </>}
          </div>
        </div>
      </div>
      <div className="chartkey">
        <span>Click a bar to open the trial.{dels.length ? ` Deleted ${dels.map((t) => '#' + t.id).join(', ')} not shown.` : ''}</span>
        <span className="ks">
          <span><i className="k-bm" />Measured</span><span><i className="k-bb" />Best</span><span><i className="k-be" />AI estimate</span>
          <span><i className="k-bq" />Q prediction and range</span><span><i className="k-bc" />Clarity limit ≤ {f1(S.limit)}</span>
        </span>
      </div>
    </>
  );
}
