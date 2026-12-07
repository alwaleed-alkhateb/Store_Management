import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { TOKEN_KEY, getOne, post } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(localStorage.getItem(TOKEN_KEY)));

  useEffect(() => {
    if (!localStorage.getItem(TOKEN_KEY)) return;
    getOne('/auth/me')
      .then(setUser)
      .catch(() => localStorage.removeItem(TOKEN_KEY))
      .finally(() => setLoading(false));
  }, []);

  const setSession = useCallback(({ token, user: nextUser }) => {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    setUser(nextUser);
  }, []);

  const login = useCallback(
    async (email, password) => {
      const session = await post('/auth/login', { email, password });
      queryClient.clear();
      setSession(session);
    },
    [queryClient, setSession],
  );

  const logout = useCallback(async () => {
    try {
      await post('/auth/logout');
    } catch {
      // The local session is cleared regardless of the server response.
    }
    localStorage.removeItem(TOKEN_KEY);
    queryClient.clear();
    setUser(null);
  }, [queryClient]);

  const value = useMemo(
    () => ({
      user,
      loading,
      login,
      logout,
      setSession,
      setUser,
      hasRole: (roles) => !roles || roles.includes(user?.role),
    }),
    [user, loading, login, logout, setSession],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
