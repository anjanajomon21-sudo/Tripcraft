import { createContext, useContext, useEffect, useState } from 'react';
import { apiRequest } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [serverHealth, setServerHealth] = useState({
    reachable: false,
    database: 'unknown',
    databaseError: '',
    aiConfigured: false,
  });

  async function checkHealth() {
    try {
      const health = await apiRequest('/health');
      setServerHealth({
        reachable: true,
        database: health.database,
        databaseError: health.databaseError || '',
        aiConfigured: Boolean(health.aiConfigured),
      });
    } catch {
      setServerHealth({
        reachable: false,
        database: 'unreachable',
        databaseError: 'Backend API server is not reachable on port 5000.',
        aiConfigured: false,
      });
    }
  }

  useEffect(() => {
    let active = true;
    async function bootstrap() {
      await checkHealth();
      const token = localStorage.getItem('tripcraft_token');
      if (token) {
        try {
          const data = await apiRequest('/auth/me');
          if (active) setUser(data.user);
        } catch {
          localStorage.removeItem('tripcraft_token');
        }
      }
      if (active) setLoading(false);
    }
    bootstrap();
    return () => {
      active = false;
    };
  }, []);

  async function login(email, password) {
    const data = await apiRequest('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    localStorage.setItem('tripcraft_token', data.token);
    setUser(data.user);
    return data.user;
  }

  async function register(name, email, password) {
    const data = await apiRequest('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password }),
    });
    localStorage.setItem('tripcraft_token', data.token);
    setUser(data.user);
    return data.user;
  }

  async function logout() {
    try {
      await apiRequest('/auth/logout', { method: 'POST' });
    } catch {
      // Best-effort server notification; always clear client session
    } finally {
      localStorage.removeItem('tripcraft_token');
      setUser(null);
    }
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        serverHealth,
        checkHealth,
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
