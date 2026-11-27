import { STATUS } from '../data.js';
import { I } from './icons.jsx';

export const Pill = ({ s }) => <span className={`pill p-${s}`}><span className="d" />{STATUS[s]}</span>;
export const BestChip = () => <span className="chip c-best">{I.star}BEST</span>;
export const LitIcon = ({ title = 'Literature trial: data from a published paper' }) => <span className="lit" title={title}>{I.book}</span>;
