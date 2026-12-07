import { useList } from './useApi';

/** Select options from a list endpoint: { endpoint, label = 'name', params }. */
export function useOptions(source, enabled = true) {
  const { data, isLoading } = useList(source?.endpoint, { limit: 200, sort: source?.sort || 'name', ...source?.params }, { enabled: enabled && Boolean(source) });
  const key = source?.label || 'name';
  const options = (data?.rows || []).map((row) => ({ value: row.id, label: row[key] }));
  return { options, isLoading };
}
