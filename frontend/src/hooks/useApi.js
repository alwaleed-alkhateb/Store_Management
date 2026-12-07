import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { errorMessage, getList, getOne } from '../api/client';
import { t } from '../i18n';

const clean = (params) =>
  Object.fromEntries(Object.entries(params || {}).filter(([, v]) => v !== '' && v !== undefined && v !== null));

export function useList(endpoint, params, options = {}) {
  const cleaned = clean(params);
  return useQuery({
    queryKey: ['list', endpoint, cleaned],
    queryFn: () => getList(endpoint, cleaned),
    placeholderData: keepPreviousData,
    ...options,
  });
}

export function useOne(path, params, options = {}) {
  return useQuery({ queryKey: ['one', path, params], queryFn: () => getOne(path, params), ...options });
}

/** Mutation that toasts the outcome and refreshes cached server data. */
export function useAction(mutationFn, { success, onSuccess } = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: (data, variables) => {
      if (success) toast.success(t(typeof success === 'function' ? success(data) : success));
      queryClient.invalidateQueries();
      onSuccess?.(data, variables);
    },
    onError: (error) => toast.error(errorMessage(error)),
  });
}
