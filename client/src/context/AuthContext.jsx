import { createContext, useContext, useEffect, useState } from 'react';
import { authApi } from '../api/services.js';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // On first load: if a token exists, ask the server who we are
  useEffect(() => {
    if (!localStorage.getItem('token')) return setLoading(false);
    authApi
      .me()
      .then((res) => setUser(res.data.user))
      .catch(() => localStorage.removeItem('token'))
      .finally(() => setLoading(false));
  }, []);

  const handleAuth = (res) => {
    localStorage.setItem('token', res.data.token);
    setUser(res.data.user);
    return res.data.user;
  };
  const login = async (body) => handleAuth(await authApi.login(body));
  const register = async (body) => handleAuth(await authApi.register(body));
  const logout = () => {
    localStorage.removeItem('token');
    setUser(null);
  };

  return <AuthContext.Provider value={{ user, loading, login, register, logout }}>{children}</AuthContext.Provider>;
}
