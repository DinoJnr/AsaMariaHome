import React, { createContext, useContext, useState, useEffect } from 'react';
import { fetchWalletOverview } from '../../api/users/walletApi';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  // 1. Initialize state from localStorage
  const [authState, setAuthState] = useState(() => {
    const token = localStorage.getItem('asamariahome_token') || localStorage.getItem('token');
    const storedUser = localStorage.getItem('asamariahome_user') || localStorage.getItem('user');

    if (token && storedUser) {
      try {
        const parsedUser = JSON.parse(storedUser);
        return {
          isAuthenticated: true,
          user: parsedUser,
          token: token,
        };
      } catch (e) {
        console.error('Failed to parse stored user profile:', e);
      }
    }

    return {
      isAuthenticated: false,
      user: null,
      token: null,
    };
  });

  // 2. Dual Login handler
  const login = (userData, token) => {
    if (token) {
      localStorage.setItem('asamariahome_token', token);
      localStorage.setItem('token', token);
    }
    if (userData) {
      localStorage.setItem('asamariahome_user', JSON.stringify(userData));
      localStorage.setItem('user', JSON.stringify(userData));
    }

    setAuthState({
      isAuthenticated: true,
      user: userData,
      token: token || localStorage.getItem('asamariahome_token'),
    });
  };

  // 3. Logout handler - Purges all stored tokens & user sessions
  const logout = () => {
    localStorage.removeItem('asamariahome_token');
    localStorage.removeItem('asamariahome_user');
    localStorage.removeItem('token');
    localStorage.removeItem('agent_token');
    localStorage.removeItem('user');

    setAuthState({
      isAuthenticated: false,
      user: null,
      token: null,
    });
  };

  // 4. Role Switcher
  const switchRole = (newRole) => {
    if (authState.user) {
      const updatedUser = { ...authState.user, role: newRole };
      localStorage.setItem('asamariahome_user', JSON.stringify(updatedUser));
      localStorage.setItem('user', JSON.stringify(updatedUser));
      setAuthState((prev) => ({
        ...prev,
        user: updatedUser,
      }));
    }
  };

  // 5. Update User helper
  const updateUser = (updatedFields) => {
    setAuthState((prev) => {
      if (!prev.user) return prev;
      const newUserData = { ...prev.user, ...updatedFields };
      localStorage.setItem('asamariahome_user', JSON.stringify(newUserData));
      localStorage.setItem('user', JSON.stringify(newUserData));
      return {
        ...prev,
        user: newUserData,
      };
    });
  };

  // 6. Refresh Wallet Balance helper (Only for Users, not Agents)
  const refreshWalletBalance = async () => {
    if (!authState.isAuthenticated || authState.user?.role?.toUpperCase() === 'AGENT') return;
    try {
      const res = await fetchWalletOverview();
      if (res?.success && res?.data) {
        updateUser({ walletBalance: res.data.balance });
      }
    } catch (error) {
      console.error('Failed to refresh wallet balance:', error);
    }
  };

  // Refresh balance on initial app load if authenticated as a buyer/tenant
  useEffect(() => {
    if (authState.isAuthenticated && authState.user?.role?.toUpperCase() !== 'AGENT') {
      refreshWalletBalance();
    }
  }, [authState.isAuthenticated, authState.user?.role]);

  return (
    <AuthContext.Provider
      value={{
        isAuthenticated: authState.isAuthenticated,
        user: authState.user,
        token: authState.token,
        login,
        logout,
        switchRole,
        updateUser,
        refreshWalletBalance,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};