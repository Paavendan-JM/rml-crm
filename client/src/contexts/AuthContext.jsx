import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  // Check for stored credentials on initial render
  useEffect(() => {
    const initializeAuth = () => {
      try {
        const storedToken = localStorage.getItem('rml_token');
        const storedUser = localStorage.getItem('rml_user');

        if (storedToken && storedUser) {
          setToken(storedToken);
          setUser(JSON.parse(storedUser));
        }
      } catch (err) {
        console.error('Failed to parse user session from local storage:', err);
        localStorage.removeItem('rml_token');
        localStorage.removeItem('rml_user');
      } finally {
        setIsLoading(false);
      }
    };

    initializeAuth();
  }, []);

  // Login handler
  const login = async (username, password) => {
    try {
      const response = await api.post('/auth/login', { username, password });
      
      const { token: receivedToken, user: receivedUser } = response.data;
      
      localStorage.setItem('rml_token', receivedToken);
      localStorage.setItem('rml_user', JSON.stringify(receivedUser));
      
      setToken(receivedToken);
      setUser(receivedUser);
      
      return { success: true };
    } catch (error) {
      console.error('Auth login error:', error);
      const message = error.response?.data?.message || 'Login failed. Please check connection.';
      return { success: false, message };
    }
  };

  // Logout handler
  const logout = async () => {
    try {
      // Notify backend if token is available
      if (token) {
        await api.post('/auth/logout');
      }
    } catch (error) {
      console.warn('Backend logout warning:', error.message);
    } finally {
      // Clear token and user on client regardless of backend response
      localStorage.removeItem('rml_token');
      localStorage.removeItem('rml_user');
      setToken(null);
      setUser(null);
    }
  };

  const value = {
    user,
    token,
    isAuthenticated: !!token,
    isLoading,
    login,
    logout
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

// Custom hook to use authentication context
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
