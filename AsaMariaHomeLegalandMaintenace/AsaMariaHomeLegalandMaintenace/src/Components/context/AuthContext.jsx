import React, { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);

  // Restore user session on initial app render
  useEffect(() => {
    const savedUser = localStorage.getItem('asamaria_user');
    const savedToken = localStorage.getItem('asamaria_token');

    if (savedUser && savedToken) {
      try {
        setUser(JSON.parse(savedUser));
        setToken(savedToken);
      } catch (error) {
        console.error('Failed to parse active auth session:', error);
        localStorage.removeItem('asamaria_user');
        localStorage.removeItem('asamaria_token');
      }
    }
    setLoading(false);
  }, []);

  /**
   * Log in user and persist session data.
   * Handles multi-role metadata (USER, AGENT, LEGAL, SERVICE).
   */
  const login = (userData, authToken = 'mock_jwt_token_asamaria_2026') => {
    const sessionUser = {
      id: userData.id || `usr_${Date.now()}`,
      email: userData.email,
      name: userData.name || 'AsaMaria User',
      role: userData.role || 'USER', // 'USER' | 'AGENT' | 'LEGAL' | 'SERVICE'
      avatar: userData.avatar || null,
      details: userData.details || {}, // Specialized metadata like NBA roll number or trade category
    };

    setUser(sessionUser);
    setToken(authToken);

    localStorage.setItem('asamaria_user', JSON.stringify(sessionUser));
    localStorage.setItem('asamaria_token', authToken);
  };

  /**
   * Clear session data and log out.
   */
  const logout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('asamaria_user');
    localStorage.removeItem('asamaria_token');
  };

  /**
   * Update active user profile state in place.
   */
  const updateUser = (updatedFields) => {
    setUser((prev) => {
      if (!prev) return null;
      const updated = { ...prev, ...updatedFields };
      localStorage.setItem('asamaria_user', JSON.stringify(updated));
      return updated;
    });
  };

  /**
   * Helper to verify if the user has specific system roles.
   */
  const hasRole = (roles) => {
    if (!user) return false;
    if (Array.isArray(roles)) {
      return roles.includes(user.role);
    }
    return user.role === roles;
  };

  const value = {
    user,
    token,
    loading,
    isAuthenticated: !!user,
    login,
    logout,
    updateUser,
    hasRole,
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}