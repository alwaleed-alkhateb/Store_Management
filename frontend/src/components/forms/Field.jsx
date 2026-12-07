import { useId } from 'react';
import { tx } from '../../utils/translate';

const INPUT =
  'w-full rounded-md border bg-white px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:border-accent-500 focus:outline-none focus:ring-1 focus:ring-accent-500 disabled:bg-slate-100 disabled:text-slate-500';

/** Label + control + error wrapper. `children` receives the props the control must spread. */
export default function Field({ label, error, hint, required, className = '', children }) {
  const id = useId();
  return (
    <div className={className}>
      {label && (
        <label htmlFor={id} className="mb-1 block text-sm font-medium text-slate-700">
          {tx(label)}
          {required && <span className="text-red-500"> *</span>}
        </label>
      )}
      {children({
        id,
        'aria-invalid': Boolean(error),
        'aria-describedby': error ? `${id}-err` : undefined,
        className: `${INPUT} ${error ? 'border-red-400' : 'border-slate-300'}`,
      })}
      {hint && !error && <p className="mt-1 text-xs text-slate-500">{tx(hint)}</p>}
      {error && (
        <p id={`${id}-err`} className="mt-1 text-xs text-red-600">
          {tx(error)}
        </p>
      )}
    </div>
  );
}

export function TextInput({ label, error, hint, required, className, ...props }) {
  const direction = props.type === 'email' || props.type === 'tel' ? 'ltr' : undefined;
  return (
    <Field label={label} error={error} hint={hint} required={required} className={className}>
      {(p) => <input dir={direction} {...p} {...props} placeholder={tx(props.placeholder)} />}
    </Field>
  );
}

export function SelectInput({ label, error, hint, required, className, options, placeholder = 'Select...', ...props }) {
  return (
    <Field label={label} error={error} hint={hint} required={required} className={className}>
      {(p) => (
        <select {...p} {...props}>
          <option value="">{tx(placeholder)}</option>
          {options.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
      )}
    </Field>
  );
}
