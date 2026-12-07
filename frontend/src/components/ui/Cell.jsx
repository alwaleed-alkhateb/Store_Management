import { formatDate, formatDateTime, formatMoney, formatNumber } from '../../utils/format';
import { t } from '../../i18n';
import Badge from './Badge';

/** Renders a value according to a column/type hint. */
export default function Cell({ type, value }) {
  if (value === undefined || value === null || value === '') return <span className="text-slate-400">-</span>;
  switch (type) {
    case 'money': return formatMoney(value);
    case 'number': return formatNumber(value);
    case 'date': return formatDate(value);
    case 'datetime': return formatDateTime(value);
    case 'badge': return <Badge value={value} />;
    case 'bool': return <Badge value={Boolean(value)}>{value ? t('Yes') : t('No')}</Badge>;
    case 'image': return <img src={value} alt="" className="h-9 w-9 rounded object-cover" />;
    default: return String(value);
  }
}
