import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, tokenStore } from './api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);

  // Au chargement : si un jeton existe, on récupère l'utilisateur
  useEffect(() => {
    if (!tokenStore.get()) { setReady(true); return; }
    api.auth.me().then(setUser).catch(() => tokenStore.clear()).finally(() => setReady(true));
  }, []);

  // Jeton expiré ou compte désactivé (401 reçu par l'API)
  useEffect(() => {
    const onLogout = () => setUser(null);
    window.addEventListener('sb:logout', onLogout);
    return () => window.removeEventListener('sb:logout', onLogout);
  }, []);

  const login = useCallback(async (login, password) => {
    const { token, user: u } = await api.auth.login(login, password);
    tokenStore.set(token);
    setUser(u);
    return u;
  }, []);

  const logout = useCallback(() => {
    tokenStore.clear();
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, ready, login, logout, isAdmin: user?.role === 'admin' }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
