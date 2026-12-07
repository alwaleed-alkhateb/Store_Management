import { useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { errorMessage, uploadFile } from '../../api/client';
import { t } from '../../i18n';
import Button from '../ui/Button';

/** Single image (value = url string) or gallery (multiple, value = array of urls). */
export default function ImageUpload({ label, value, onChange, multiple = false, disabled }) {
  const input = useRef(null);
  const [busy, setBusy] = useState(false);
  const urls = multiple ? value || [] : value ? [value] : [];

  const pick = async (e) => {
    const files = [...e.target.files];
    e.target.value = '';
    if (!files.length) return;
    setBusy(true);
    try {
      const uploaded = await Promise.all(files.map(uploadFile));
      onChange(multiple ? [...urls, ...uploaded] : uploaded[0]);
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const removeAt = (index) => onChange(multiple ? urls.filter((_, i) => i !== index) : '');

  return (
    <div>
      {label && <span className="mb-1 block text-sm font-medium text-slate-700">{t(label)}</span>}
      <div className="flex flex-wrap items-center gap-2">
        {urls.map((url, i) => (
          <div key={url} className="relative">
            <img src={url} alt="" className="h-16 w-16 rounded border border-slate-200 object-cover" />
            {!disabled && (
              <button
                type="button"
                aria-label={t('Remove image')}
                onClick={() => removeAt(i)}
                className="absolute -end-1.5 -top-1.5 h-5 w-5 rounded-full bg-red-600 text-xs leading-5 text-white"
              >
                &times;
              </button>
            )}
          </div>
        ))}
        {!disabled && (
          <>
            <input ref={input} type="file" accept="image/*" multiple={multiple} onChange={pick} className="hidden" aria-label={t(label || 'Upload image')} />
            <Button variant="secondary" size="sm" disabled={busy} onClick={() => input.current.click()}>
              {busy ? t('Uploading...') : multiple || !urls.length ? t('Upload') : t('Replace')}
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
