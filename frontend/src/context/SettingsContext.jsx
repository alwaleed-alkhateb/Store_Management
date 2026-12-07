import { createContext, useContext } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getOne } from '../api/client';
import { setCurrency } from '../utils/format';
import { Spinner } from '../components/ui/States';

const SettingsContext = createContext({});

const DEFAULTS = { storeName: 'Store', currency: 'SR', defaultTaxRate: 0, taxIncludedInPrice: false };

/** Loads /settings once; children render only after it resolved so formatMoney has the currency. */
export function SettingsProvider({ children }) {
  const { data, isLoading } = useQuery({ queryKey: ['settings'], queryFn: () => getOne('/settings'), staleTime: Infinity });
  if (isLoading) return <Spinner className="h-screen" />;
  const settings = { ...DEFAULTS, ...data };
  setCurrency(settings.currency);
  return <SettingsContext.Provider value={settings}>{children}</SettingsContext.Provider>;
}

export const useSettings = () => useContext(SettingsContext);
