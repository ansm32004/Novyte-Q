/* Sample data for Stage 2 (Fragrance concentrate), from the brief. */

export const COLS = [
  { k: 'mc',  g: 'in',   label: 'METHYL CINNAMATE',    name: 'Methyl cinnamate',    unit: '% · from Stage 1' },
  { k: 'sa',  g: 'in',   label: 'STRAWBERRY ALDEHYDE', name: 'Strawberry aldehyde', unit: '%' },
  { k: 'van', g: 'in',   label: 'VANILLIN',            name: 'Vanillin',            unit: '%' },
  { k: 'eth', g: 'in',   label: 'ETHANOL',             name: 'Ethanol',             unit: '%' },
  { k: 'mix', g: 'proc', label: 'Mixing time',         name: 'Mixing time',         unit: 'min' },
  { k: 'mat', g: 'proc', label: 'Maturation',          name: 'Maturation',          unit: 'days' },
];

// odour/clar: { m } = measured in the lab, { e } = AI estimate, null = nothing yet
export const SEED = [
  { id: 1, src: 'lit', status: 'completed',  v: { mc: 12, sa: 8,  van: 2,   eth: 78,   mix: 20, mat: 7 },  odour: { m: 6.8 }, clar: { m: 1.2 } },
  { id: 2, src: 'lit', status: 'completed',  v: { mc: 15, sa: 10, van: 1,   eth: 74,   mix: 20, mat: 14 }, odour: { m: 7.4 }, clar: { m: 0.9 } },
  { id: 3, src: 'lit', status: 'failed',     v: { mc: 25, sa: 12, van: 4,   eth: 59,   mix: 30, mat: 7 },  odour: null,       clar: { m: 14.5 } },
  { id: 4, src: 'lab', status: 'completed',  v: { mc: 15, sa: 12, van: 1.5, eth: 71.5, mix: 25, mat: 14 }, odour: { m: 8.1 }, clar: { m: 1.1 } },
  { id: 5, src: 'lab', status: 'completed',  v: { mc: 18, sa: 10, van: 1.5, eth: 70.5, mix: 25, mat: 10 }, odour: { m: 7.6 }, clar: { m: 1.8 } },
  { id: 6, src: 'lab', status: 'inprogress', v: { mc: 16, sa: 13, van: 1.2, eth: 69.8, mix: 25, mat: 14 }, odour: { e: 8.0 }, clar: null },
  { id: 7, src: 'lab', status: 'planned',    v: { mc: 14, sa: 14, van: 1.0, eth: 71,   mix: 20, mat: 21 }, odour: { e: 7.7 }, clar: { e: 1.0 } },
  { id: 8, src: 'lab', status: 'deleted',    v: { mc: 15, sa: 12, van: 1.5, eth: 71.5, mix: 5,  mat: 14 }, odour: { m: 5.9 }, clar: { m: 3.2 }, was: 'completed' },
];

// Q's suggested next trial
export const IDEA = { id: 9, v: { mc: 16.5, sa: 12.5, van: 1.4, eth: 69.6, mix: 25, mat: 14 }, odour: { e: 8.4, lo: 8.0, hi: 8.8 }, clar: { e: 0.9 } };

export const STATUS = { completed: 'Completed', inprogress: 'In progress', planned: 'Planned', failed: 'Failed', deleted: 'Deleted' };
export const SORDER = { inprogress: 0, planned: 1, completed: 2, failed: 3, deleted: 4 };
export const ALL_STATUSES = ['completed', 'inprogress', 'planned', 'failed'];
export const INPUT_KEYS = ['mc', 'sa', 'van', 'eth'];

export const DESC = {
  mc: 'Methyl cinnamate, the fruity aroma chemical made in Stage 1. This stage uses Stage 1’s trial #5 output.',
  sa: 'Strawberry aldehyde, the main fruity strawberry note.',
  van: 'Vanillin, a sweet note that rounds off the fruit. Used in small amounts.',
  eth: 'Ethanol, the solvent that carries the other ingredients. Makes up the rest of the formula.',
  mix: 'How long the ingredients are mixed before maturation.',
  mat: 'How long the concentrate rests so the notes can blend.',
  odour: 'How good the concentrate smells, scored 1 to 10 by the panel. This is the stage’s target: higher is better.',
  clar: 'How cloudy the concentrate is, in NTU. Lower is clearer. Trials above the limit can’t be the best.',
};

export const STAGES = [
  { n: 1, name: 'Methyl cinnamate synthesis', type: 'reaction', cls: 'done' },
  { n: 2, name: 'Fragrance concentrate', type: 'formulation', cls: 'cur' },
  { n: 3, name: 'Body lotion', type: 'emulsion', cls: 'lock' },
];

/* number helpers */
export const clone = (o) => JSON.parse(JSON.stringify(o));
export const f1 = (n) => (Math.round(n * 10) / 10).toFixed(1);
export const fv = (n, k) => (k === 'mix' || k === 'mat' ? String(n) : f1(n));
export const inputsTotal = (v) => Math.round(INPUT_KEYS.reduce((a, k) => a + (+v[k] || 0), 0) * 100) / 100;
export const totalOk = (v) => Math.abs(inputsTotal(v) - 100) < 0.05;
