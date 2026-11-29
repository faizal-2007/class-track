'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { Profile, UserRole } from '@/types';
import { db } from '@/lib/db';
import { isSupabaseConfigured, supabase } from '@/lib/supabaseClient';
import { useRouter } from 'next/navigation';

interface AuthContextType {
  user: Profile | null;
  role: UserRole | null;
  login: (email: string, password?: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => void;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const CURRENT_USER_KEY = 'classtrack_current_user_id';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<Profile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  const getSupabaseProfile = async (id: string): Promise<Profile | null> => {
    if (!supabase) return null;
    const { data, error } = await supabase
      .from('profiles')
      .select('id,email,full_name,role,usn_faculty_id,department_id,phone,avatar_url,created_at')
      .eq('id', id)
      .maybeSingle();
    if (error || !data) return null;
    return data as Profile;
  };

  const routeUser = (profile: Profile) => {
    setUser(profile);
    if (profile.role === 'admin' || profile.role === 'dean' || profile.role === 'sub_admin' || profile.role === 'hod') {
      router.push('/admin');
    } else if (profile.role === 'program_manager') {
      router.push('/manager');
    } else if (profile.role === 'faculty') {
      router.push('/faculty');
    } else {
      router.push('/student');
    }
  };

  useEffect(() => {
    if (isSupabaseConfigured && supabase) {
      const client = supabase;
      let active = true;
      const restoreSession = async () => {
        const { data: { session } } = await client.auth.getSession();
        if (session?.user) {
          const profile = await getSupabaseProfile(session.user.id);
          if (active) setUser(profile);
        }
        if (active) setIsLoading(false);
      };
      void restoreSession();
      const { data: { subscription } } = client.auth.onAuthStateChange((_event, session) => {
        if (!session) {
          setUser(null);
          return;
        }
        window.setTimeout(() => {
          void getSupabaseProfile(session.user.id).then((profile) => {
            if (active) setUser(profile);
          });
        }, 0);
      });
      return () => {
        active = false;
        subscription.unsubscribe();
      };
    }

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

  const login = async (email: string, password?: string): Promise<{ success: boolean; error?: string }> => {
    if (isSupabaseConfigured && supabase) {
      if (!password) return { success: false, error: 'Enter your password.' };
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });
      if (error || !data.user) {
        return { success: false, error: error?.message || 'Supabase sign in failed.' };
      }
      const profile = await getSupabaseProfile(data.user.id);
      if (!profile) {
        await supabase.auth.signOut();
        return { success: false, error: 'This Supabase account has no matching Class Track profile. Ask an administrator to provision it.' };
      }
      routeUser(profile);
      return { success: true };
    }

    const authResult = db.authenticateUser(email, password);
    if (authResult.success && authResult.user) {
      const profile = authResult.user;
      setUser(profile);
      localStorage.setItem(CURRENT_USER_KEY, profile.id);
      routeUser(profile);
      return { success: true };
    }
    return { success: false, error: authResult.error || 'Authentication failed.' };
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem(CURRENT_USER_KEY);
    if (isSupabaseConfigured && supabase) void supabase.auth.signOut();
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
