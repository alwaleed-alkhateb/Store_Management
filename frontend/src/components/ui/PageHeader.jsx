import { tx } from '../../utils/translate';

export default function PageHeader({ title, subtitle, children }) {
  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3 print:hidden">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">{tx(title)}</h1>
        {subtitle && <p className="text-sm text-slate-500">{tx(subtitle)}</p>}
      </div>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}
