'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { Profile, UserRole } from '@/types';
import { db } from '@/lib/db';
import { useRouter } from 'next/navigation';

interface AuthContextType {
  user: Profile | null;
  role: UserRole | null;
  login: (email: string, password?: string) => { success: boolean; error?: string };
  logout: () => void;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const CURRENT_USER_KEY = 'classtrack_current_user_id';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<Profile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    // Check saved session
    const savedUserId = localStorage.getItem(CURRENT_USER_KEY);
    if (savedUserId) {
      const found = db.getProfileById(savedUserId);
      if (found) {
        setUser(found);
      } else {
        setUser(null);
        localStorage.removeItem(CURRENT_USER_KEY);
      }
    } else {
      setUser(null);
    }
    setIsLoading(false);
  }, []);

  const login = (email: string, password?: string): { success: boolean; error?: string } => {
    const authResult = db.authenticateUser(email, password);
    if (authResult.success && authResult.user) {
      const profile = authResult.user;
      setUser(profile);
      localStorage.setItem(CURRENT_USER_KEY, profile.id);
      if (profile.role === 'admin' || profile.role === 'dean' || profile.role === 'sub_admin') {
        router.push('/admin');
      } else if (profile.role === 'program_manager') {
        router.push('/manager');
      } else if (profile.role === 'faculty') {
        router.push('/faculty');
      } else {
        router.push('/student');
      }
      return { success: true };
    }
    return { success: false, error: authResult.error || 'Authentication failed.' };
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem(CURRENT_USER_KEY);
    router.push('/login');
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        role: user ? user.role : null,
        login,
        logout,
        isLoading,
      }}
    >
      {children}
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
