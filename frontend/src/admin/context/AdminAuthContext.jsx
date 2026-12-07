import { createContext, useContext, useState, useEffect } from 'react';
import { api } from '../services/api';

const AdminAuthContext = createContext(null);

export function AdminAuthProvider({ children }) {
  const [admin, setAdmin] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    localStorage.removeItem('admin_dev_user');
    const checkSession = async () => {
      try {
        const res = await api.get('/auth/me');
        const user = res.data?.data?.user;
        if (user && ['staff', 'super_admin'].includes(user.role)) {
          setAdmin(user);
        } else {
          setAdmin(null);
        }
      } catch {
        localStorage.removeItem('admin_access_token');
        setAdmin(null);
      } finally {
        setLoading(false);
      }
    };
    checkSession();
  }, []);

  const login = async (email, password) => {
    const res = await api.post('/auth/admin/login', { email, password });
    const { user, accessToken } = res.data.data;
    if (accessToken) localStorage.setItem('admin_access_token', accessToken);
    setAdmin(user);
    return user;
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout').catch(() => {});
    } finally {
      localStorage.removeItem('admin_access_token');
      localStorage.removeItem('admin_dev_user');
      setAdmin(null);
    }
  };

  return (
    <AdminAuthContext.Provider value={{ admin, loading, login, logout }}>
      {children}
    </AdminAuthContext.Provider>
  );
}

export function useAdminAuth() {
  return useContext(AdminAuthContext);
}
