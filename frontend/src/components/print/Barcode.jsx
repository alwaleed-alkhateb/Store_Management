import { t } from '../../i18n';
import { code128Bars } from '../../utils/code128';

export default function Barcode({ value, height = 50 }) {
  const quiet = 10;
  const { bars, width } = code128Bars(value);
  return (
    <svg dir="ltr" viewBox={`0 0 ${width + quiet * 2} ${height}`} className="h-12 w-full" role="img" aria-label={t('Barcode {value}', { value })} preserveAspectRatio="none">
      {bars.map((b) => (
        <rect key={b.x} x={b.x + quiet} y="0" width={b.width} height={height} fill="#000" />
      ))}
    </svg>
  );
}
