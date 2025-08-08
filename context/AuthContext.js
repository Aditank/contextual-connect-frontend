import { createContext, useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import Cookies from 'js-cookie';

export const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(null);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  // --- Load token from cookies on initial load ---
  useEffect(() => {
    const storedToken = Cookies.get('authToken');
    if (storedToken) {
      setToken(storedToken);
      // In a real app, you'd verify this token with your backend (e.g., /users/me endpoint)
      // For now, we'll just set it.
    }
    setLoading(false); // Auth state loaded
  }, []);

  const login = (accessToken) => {
    setToken(accessToken);
    Cookies.set('authToken', accessToken, { expires: 7 }); // Store token for 7 days
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    Cookies.remove('authToken');
    router.push('/login'); // Redirect to login page on logout
  };

  return (
    <AuthContext.Provider value={{ token, user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};