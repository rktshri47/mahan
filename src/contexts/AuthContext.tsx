import React, { createContext, useContext, useEffect, useState } from 'react';
import type { User, Session } from '@supabase/supabase-js';
import { useServerFn } from '@tanstack/react-start';
import { supabase } from '@/integrations/supabase/client';
import { sendPhoneOtp, signInWithPhoneOtp, signUpWithPhoneOtp } from '@/lib/phone-auth.functions';

type AuthError = { message: string } | null;

interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  signUp: (email: string, password: string, fullName: string) => Promise<{ error: AuthError }>;
  signIn: (email: string, password: string) => Promise<{ error: AuthError }>;
  signOut: () => Promise<void>;
  requestPasswordReset: (email: string) => Promise<{ error: AuthError }>;
  updatePassword: (password: string) => Promise<{ error: AuthError }>;
  sendPhoneOTP: (phone: string, mode?: 'signin' | 'signup') => Promise<{ error: AuthError; demoMode?: boolean; otp?: string }>;
  signUpWithPhone: (phone: string, fullName: string, otp: string) => Promise<{ error: AuthError }>;
  signInWithPhone: (phone: string, otp: string) => Promise<{ error: AuthError }>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const messageOf = (error: unknown, fallback: string): string =>
  error instanceof Error && error.message ? error.message : fallback;

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const sendOtpFn = useServerFn(sendPhoneOtp);
  const phoneSignInFn = useServerFn(signInWithPhoneOtp);
  const phoneSignUpFn = useServerFn(signUpWithPhoneOtp);

  useEffect(() => {
    // Set up auth state listener FIRST
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setUser(nextSession?.user ?? null);
      setLoading(false);
    });

    // THEN check for existing session
    supabase.auth.getSession().then(({ data: { session: existing } }) => {
      setSession(existing);
      setUser(existing?.user ?? null);
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  const signUp = async (email: string, password: string, fullName: string) => {
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/`,
        data: { full_name: fullName },
      },
    });
    return { error };
  };

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return { error };
  };

  const signOut = async () => {
    await supabase.auth.signOut();
  };

  const requestPasswordReset = async (email: string) => {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    return { error };
  };

  const updatePassword = async (password: string) => {
    const { error } = await supabase.auth.updateUser({ password });
    return { error };
  };

  const sendPhoneOTP = async (phone: string, mode: 'signin' | 'signup' = 'signin') => {
    try {
      const result = await sendOtpFn({ data: { phone, mode } });
      if (!result.success) return { error: { message: result.error } };
      return { error: null, demoMode: result.demoMode, ...(result.otp ? { otp: result.otp } : {}) };
    } catch (error) {
      console.error('Send phone OTP error:', error);
      return { error: { message: messageOf(error, 'Failed to send OTP') } };
    }
  };

  // The server confirms the code and returns a one-time token that starts the session.
  const startSession = async (tokenHash: string): Promise<{ error: AuthError }> => {
    const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type: 'magiclink' });
    return error ? { error: { message: 'Sign in failed. Please try again.' } } : { error: null };
  };

  const signUpWithPhone = async (phone: string, fullName: string, otp: string) => {
    try {
      const result = await phoneSignUpFn({ data: { phone, fullName, otp } });
      if (!result.success) return { error: { message: result.error } };
      return await startSession(result.tokenHash);
    } catch (error) {
      console.error('Sign up with phone error:', error);
      return { error: { message: messageOf(error, 'Failed to sign up with phone') } };
    }
  };

  const signInWithPhone = async (phone: string, otp: string) => {
    try {
      const result = await phoneSignInFn({ data: { phone, otp } });
      if (!result.success) return { error: { message: result.error } };
      return await startSession(result.tokenHash);
    } catch (error) {
      console.error('Sign in with phone error:', error);
      return { error: { message: messageOf(error, 'Failed to sign in with phone') } };
    }
  };

  const value: AuthContextType = {
    user,
    session,
    loading,
    signUp,
    signIn,
    signOut,
    requestPasswordReset,
    updatePassword,
    sendPhoneOTP,
    signUpWithPhone,
    signInWithPhone,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
