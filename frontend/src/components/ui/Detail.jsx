import { tx } from '../../utils/translate';

export default function Detail({ label, children }) {
  return (
    <div>
      <dt className="text-xs uppercase tracking-wide rtl:tracking-normal text-slate-500">{tx(label)}</dt>
      <dd className="text-sm text-slate-800">{children ?? '-'}</dd>
    </div>
  );
}
