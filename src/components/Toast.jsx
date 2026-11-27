import { useApp } from '../store.js';
import { I } from './icons.jsx';

/* Message at the bottom of the screen, with Undo when the action can be reversed. */
export default function Toast() {
  const { S, setS } = useApp();
  return (
    <div className="toast" role="status">
      <span>{S.toast}</span>
      {S.undo && <button id="undo" onClick={() => setS(S.undo)}>Undo</button>}
      <button id="tX" aria-label="Dismiss" onClick={() => setS((p) => ({ ...p, toast: null, undo: null }))}>{I.x}</button>
    </div>
  );
}
