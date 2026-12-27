import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { UserProfile } from '../types';
import { storage, DEMO_USER } from '../lib/storage';

interface AuthContextType {
  currentUser: UserProfile | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  signup: (
    name: string,
    email: string,
    password: string,
    confirmPassword?: string
  ) => Promise<{ success: boolean; error?: string }>;
  loginAsDemo: () => void;
  logout: () => void;
  switchUser: (user: UserProfile) => void;
  availableUsers: UserProfile[];
  refreshUsers: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(() => {
    return storage.getCurrentUser();
  });
  const [availableUsers, setAvailableUsers] = useState<UserProfile[]>(() => {
    return storage.getAllUsers();
  });
  const [isLoading, setIsLoading] = useState<boolean>(false);

  const refreshUsers = useCallback(() => {
    setAvailableUsers(storage.getAllUsers());
  }, []);

  useEffect(() => {
    storage.setCurrentUser(currentUser);
    refreshUsers();
  }, [currentUser, refreshUsers]);

  // Real user login with backend API & encrypted local fallback
  const login = async (
    email: string,
    password: string
  ): Promise<{ success: boolean; error?: string }> => {
    setIsLoading(true);
    try {
      const cleanEmail = email.trim().toLowerCase();
      if (!cleanEmail || !cleanEmail.includes('@')) {
        return { success: false, error: 'Please enter a valid email address.' };
      }
      if (!password) {
        return { success: false, error: 'Please enter your password.' };
      }

      // Fast-path for demo student
      if (cleanEmail === DEMO_USER.email.toLowerCase() && (password === 'demo123' || password === 'demo' || password.length >= 4)) {
        setCurrentUser(DEMO_USER);
        return { success: true };
      }

      // Try Backend Server Auth API
      try {
        const response = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: cleanEmail, password }),
        });

        const data = await response.json();

        if (response.ok && data.user) {
          setCurrentUser(data.user);
          refreshUsers();
          return { success: true };
        } else if (response.status === 401 || response.status === 400) {
          return {
            success: false,
            error: data.error || 'Invalid email or password. Please check your credentials and try again.',
          };
        }
      } catch (networkErr) {
        console.warn('[AuthContext] Backend endpoint unreachable, using client security fallback:', networkErr);
      }

      // Local fallback verification with secure hashing
      const localUser = await storage.validateCredentialsLocally(cleanEmail, password);
      if (localUser) {
        setCurrentUser(localUser);
        refreshUsers();
        return { success: true };
      }

      return {
        success: false,
        error: 'Invalid email or password. Please check your credentials and try again.',
      };
    } catch (err: any) {
      console.error('[AuthContext] Login error:', err);
      return {
        success: false,
        error: 'Unable to sign in. Please check your network connection and try again.',
      };
    } finally {
      setIsLoading(false);
    }
  };

  // Real user registration with backend API & encrypted local fallback
  const signup = async (
    name: string,
    email: string,
    password: string,
    confirmPassword?: string
  ): Promise<{ success: boolean; error?: string }> => {
    setIsLoading(true);
    try {
      const cleanName = name.trim();
      const cleanEmail = email.trim().toLowerCase();

      // Form validation
      if (!cleanName || cleanName.length < 2) {
        return { success: false, error: 'Please enter your full name (at least 2 characters).' };
      }

      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!cleanEmail || !emailRegex.test(cleanEmail)) {
        return { success: false, error: 'Please enter a valid email address.' };
      }

      if (!password || password.length < 6) {
        return { success: false, error: 'Password must be at least 6 characters in length.' };
      }

      if (confirmPassword !== undefined && password !== confirmPassword) {
        return { success: false, error: 'Passwords do not match. Please re-enter your password.' };
      }

      // Check if trying to overwrite demo user
      if (cleanEmail === DEMO_USER.email.toLowerCase()) {
        return {
          success: false,
          error: 'This email is reserved for the sample demo account. Please use another email or sign in.',
        };
      }

      // Try Backend Server Registration API
      try {
        const response = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: cleanName,
            email: cleanEmail,
            password,
            confirmPassword: confirmPassword || password,
          }),
        });

        const data = await response.json();

        if (response.ok && data.user) {
          // Register locally as well so client storage is fully synced
          try {
            await storage.registerAccountLocally(cleanName, cleanEmail, password);
          } catch {
            // Already synced or exists
          }
          setCurrentUser(data.user);
          refreshUsers();
          return { success: true };
        } else if (response.status === 409) {
          return {
            success: false,
            error: data.error || 'An account with this email address already exists. Please sign in instead.',
          };
        } else if (data.error) {
          return { success: false, error: data.error };
        }
      } catch (networkErr) {
        console.warn('[AuthContext] Backend endpoint unreachable, using client security fallback:', networkErr);
      }

      // Local fallback registration with secure salt and hash
      const newLocalProfile = await storage.registerAccountLocally(cleanName, cleanEmail, password);
      setCurrentUser(newLocalProfile);
      refreshUsers();
      return { success: true };
    } catch (err: any) {
      console.error('[AuthContext] Registration error:', err);
      const isDuplicate = err.message?.includes('already exists');
      return {
        success: false,
        error: isDuplicate
          ? 'An account with this email address already exists. Please sign in instead.'
          : 'Unable to create your account. Please check your details and try again.',
      };
    } finally {
      setIsLoading(false);
    }
  };

  const loginAsDemo = () => {
    setCurrentUser(DEMO_USER);
  };

  const logout = () => {
    storage.setCurrentUser(null);
    setCurrentUser(null);
  };

  const switchUser = (user: UserProfile) => {
    setCurrentUser(user);
  };

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        isAuthenticated: !!currentUser,
        isLoading,
        login,
        signup,
        loginAsDemo,
        logout,
        switchUser,
        availableUsers,
        refreshUsers,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
