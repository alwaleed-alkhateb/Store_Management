import { useState } from 'react';
import { useOptions } from '../../hooks/useOptions';
import { t } from '../../i18n';
import { validateFields } from '../../utils/validation';
import { SelectInput, TextInput } from './Field';
import Field from './Field';
import ImageUpload from './ImageUpload';

/** State for a config-driven form: values, per-field errors, change handler honouring `clears`. */
export function useFormState(fields, initial) {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState({});

  const setValue = (name, value) => {
    const field = fields.find((f) => f.name === name);
    setValues((prev) => {
      const next = { ...prev, [name]: value };
      field?.clears?.forEach((cleared) => { next[cleared] = ''; });
      return next;
    });
    setErrors((prev) => ({ ...prev, [name]: undefined }));
  };

  const validate = () => {
    const found = validateFields(fields, values);
    setErrors(found);
    return Object.keys(found).length === 0;
  };

  return { values, errors, setValue, setErrors, validate };
}

function SelectField({ field, value, error, onChange, values, readOnly }) {
  const source = field.remote && { ...field.remote, params: field.remote.params?.(values) };
  const parentMissing = field.remote?.params && Object.values(source.params || {}).every((v) => !v);
  const { options: remoteOptions } = useOptions(source, !parentMissing);
  const options = field.options ? field.options.map((o) => ({ ...o, label: t(o.label) })) : parentMissing ? [] : remoteOptions;
  return (
    <SelectInput
      label={field.label}
      required={field.required}
      hint={field.hint}
      error={error}
      options={options}
      value={value ?? ''}
      disabled={readOnly || parentMissing}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}

export default function FormFields({ fields, values, errors, onChange, readOnly = false }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      {fields.filter((f) => !f.hidden?.(values)).map((field) => {
        const value = values[field.name];
        const span = field.full ? 'sm:col-span-2' : '';
        const error = errors[field.name];
        const change = (v) => onChange(field.name, v);

        if (field.type === 'select') {
          return (
            <div key={field.name} className={span}>
              <SelectField field={field} value={value} error={error} onChange={change} values={values} readOnly={readOnly} />
            </div>
          );
        }
        if (field.type === 'image' || field.type === 'images') {
          return (
            <div key={field.name} className={span}>
              <ImageUpload label={field.label} value={value} multiple={field.type === 'images'} onChange={change} disabled={readOnly} />
            </div>
          );
        }
        if (field.type === 'checkbox') {
          return (
            <label key={field.name} className={`flex items-center gap-2 text-sm text-slate-700 ${span}`}>
              <input type="checkbox" checked={Boolean(value)} disabled={readOnly} onChange={(e) => change(e.target.checked)} className="h-4 w-4 rounded border-slate-300" />
              {t(field.label)}
            </label>
          );
        }
        if (field.type === 'textarea') {
          return (
            <Field key={field.name} label={field.label} required={field.required} hint={field.hint} error={error} className={span}>
              {(p) => <textarea {...p} rows={3} value={value ?? ''} disabled={readOnly} onChange={(e) => change(e.target.value)} />}
            </Field>
          );
        }
        return (
          <TextInput
            key={field.name}
            className={span}
            label={field.label}
            required={field.required}
            hint={field.hint}
            error={error}
            type={field.type || 'text'}
            step={field.type === 'number' ? field.step ?? 'any' : undefined}
            min={field.min}
            value={value ?? ''}
            disabled={readOnly}
            autoComplete={field.type === 'password' ? 'new-password' : undefined}
            dir={field.phone || field.type === 'email' || field.name === 'sku' || field.name === 'barcode' ? 'ltr' : undefined}
            onChange={(e) => change(e.target.value)}
          />
        );
      })}
    </div>
  );
}
