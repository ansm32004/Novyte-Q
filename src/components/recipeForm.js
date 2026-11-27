import { useState } from 'react';
import { COLS, INPUT_KEYS, f1, inputsTotal, totalOk } from '../data.js';
import { num } from '../logic.js';

/*
  Shared logic for the two recipe forms (new trial = prefix "n", edit trial = prefix "e").
  - total: live sum of the four inputs, shown as "Total 100.0%"
  - read(form): validates all six fields and returns the values, or null with errors shown
*/
export function useRecipeForm(prefix, start) {
  const [total, setTotal] = useState(() => ({ ...(start || {}) }));
  const [fieldErr, setFieldErr] = useState({});
  const [err, setErr] = useState('');

  const field = (form, k) => form.querySelector(`#${prefix}_${k}`);

  const onInput = (e) => {
    if (!e.target.dataset || !e.target.dataset.comp) return;
    const form = e.currentTarget, v = {};
    INPUT_KEYS.forEach((k) => { const el = field(form, k); v[k] = el ? +num(el.value) || 0 : 0; });
    setTotal(v);
  };

  const read = (form) => {
    const v = {}, errs = {};
    let bad = null;
    for (const c of COLS) {
      const el = field(form, c.k), x = num(el.value);
      if (x === '' || isNaN(+x) || +x < 0) { errs[c.k] = 'Enter a number of 0 or more.'; bad = bad || el; continue; }
      v[c.k] = +x;
    }
    setFieldErr(errs);
    if (bad) { setErr('Fix the highlighted fields.'); bad.focus(); return null; }
    if (!totalOk(v)) { setErr(`Inputs add up to ${f1(inputsTotal(v))}%. They need to total 100%.`); field(form, 'eth').focus(); return null; }
    setErr('');
    return v;
  };

  return { total, fieldErr, err, onInput, read };
}
