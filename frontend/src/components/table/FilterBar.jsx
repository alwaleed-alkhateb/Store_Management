import { SelectInput, TextInput } from '../forms/Field';
import { useOptions } from '../../hooks/useOptions';
import { t } from '../../i18n';

function Filter({ filter, value, onChange }) {
  const { options: remote } = useOptions(filter.remote, filter.type === 'select' && Boolean(filter.remote));
  const common = { label: filter.label, value: value ?? '' };
  if (filter.type === 'date') {
    return <TextInput {...common} type="date" onChange={(e) => onChange(e.target.value)} />;
  }
  if (filter.type === 'text') {
    return <TextInput {...common} onChange={(e) => onChange(e.target.value)} />;
  }
  return <SelectInput {...common} placeholder="All" options={filter.options ? filter.options.map((o) => ({ ...o, label: t(o.label) })) : remote} onChange={(e) => onChange(e.target.value)} />;
}

export default function FilterBar({ filters, values, onChange }) {
  return (
    <>
      {filters.map((f) => (
        <div key={f.name} className="w-36">
          <Filter filter={f} value={values[f.name]} onChange={(v) => onChange(f.name, v)} />
        </div>
      ))}
    </>
  );
}
