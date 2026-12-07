import { t } from '../../i18n';
import { useState } from 'react';
import { post } from '../../api/client';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import { useAction } from '../../hooks/useApi';

export default function ImportModal({ onClose }) {
  const [file, setFile] = useState(null);
  const importFile = useAction(
    (selected) => {
      const form = new FormData();
      form.append('file', selected);
      return post('/products/import', form);
    },
    { success: t('Import finished') },
  );
  const result = importFile.data;

  return (
    <Modal
      title={t('Import products from Excel')}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>{t('Close')}</Button>
          <Button disabled={!file || importFile.isPending} onClick={() => importFile.mutate(file)}>
            {importFile.isPending ? t('Importing...') : t('Import')}
          </Button>
        </>
      }
    >
      <p className="mb-3 text-sm text-slate-600">
        {t('Upload an .xlsx file with the columns:')} <span dir="ltr">name, sku, barcode, category, brand, unit, costPrice, sellingPrice, quantity, reorderLevel.</span>
      </p>
      <input
        type="file"
        accept=".xlsx"
        aria-label={t('Excel file')}
        onChange={(e) => setFile(e.target.files[0] || null)}
        className="block w-full text-sm"
      />
      {result && (
        <div className="mt-4 text-sm">
          <p>{t('Created')}: <strong>{result.created}</strong> &middot; {t('Updated')}: <strong>{result.updated}</strong></p>
          {result.errors?.length > 0 && (
            <ul className="mt-2 max-h-40 list-disc overflow-y-auto ps-5 text-red-600">
              {result.errors.map((e) => <li key={`${e.row}-${e.message}`}>{t('Row {row}', { row: e.row })}: {e.message}</li>)}
            </ul>
          )}
        </div>
      )}
    </Modal>
  );
}
