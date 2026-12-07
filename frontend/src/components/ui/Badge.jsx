import { humanize } from '../../utils/format';

const TONES = {
  green: 'bg-emerald-100 text-emerald-700',
  red: 'bg-red-100 text-red-700',
  amber: 'bg-amber-100 text-amber-700',
  blue: 'bg-sky-100 text-sky-700',
  slate: 'bg-slate-200 text-slate-700',
};

const STATUS_TONE = {
  completed: 'green', received: 'green', paid: 'green', approved: 'green', closed: 'slate', true: 'green',
  partially_returned: 'amber', partially_received: 'amber', partial: 'amber', pending: 'amber', ordered: 'blue', open: 'blue',
  returned: 'red', voided: 'red', cancelled: 'red', rejected: 'red', unpaid: 'red', false: 'slate', draft: 'slate',
};

export default function Badge({ value, tone, children }) {
  const key = String(value);
  return (
    <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${TONES[tone || STATUS_TONE[key] || 'slate']}`}>
      {children ?? humanize(key)}
    </span>
  );
}
