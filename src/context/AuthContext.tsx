import React, { createContext, useContext, useEffect, useState } from 'react';
import { Alert } from 'react-native';
import * as Linking from 'expo-linking';
import type { Session, User, EmailOtpType } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import { authService, translateAuthError } from '../services/authService';
import { getAuthCallbackParams } from '../utils/authRedirect';
import type { Profile } from '../types/auth';

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  isLoading: boolean;
  profileMissing: boolean;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [profileMissing, setProfileMissing] = useState(false);

  useEffect(() => {
    let mounted = true;

    async function bootstrap() {
      try {
        const initialUrl = await Linking.getInitialURL();
        if (initialUrl) {
          await handleAuthDeepLink(initialUrl);
        }

        const { data: { session } } = await supabase.auth.getSession();
        if (!mounted) return;

        setSession(session);
        if (session?.user) await loadProfile(session.user.id);
        else setIsLoading(false);
      } catch {
        if (mounted) setIsLoading(false);
      }
    }

    bootstrap();

    const sub = Linking.addEventListener('url', ({ url }) => {
      handleAuthDeepLink(url);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      if (session?.user) loadProfile(session.user.id);
      else {
        setProfile(null);
        setProfileMissing(false);
        setIsLoading(false);
      }
    });

    return () => {
      mounted = false;
      sub.remove();
      subscription.unsubscribe();
    };
  }, []);

  async function handleAuthDeepLink(url: string) {
    if (!url.includes('auth/callback')) return;

    setIsLoading(true);

    try {
      const params = getAuthCallbackParams(url);

      if (params.error_description) {
        throw new Error(params.error_description);
      }

      if (params.code) {
        const { error } = await supabase.auth.exchangeCodeForSession(params.code);
        if (error) throw error;
        return;
      }

      if (params.token_hash && params.type) {
        const { error } = await supabase.auth.verifyOtp({
          token_hash: params.token_hash,
          type: params.type as EmailOtpType,
        });
        if (error) throw error;
        return;
      }

      if (params.access_token && params.refresh_token) {
        const { error } = await supabase.auth.setSession({
          access_token: params.access_token,
          refresh_token: params.refresh_token,
        });
        if (error) throw error;
      }
    } catch (error: any) {
      Alert.alert(
        'No pudimos confirmar tu correo',
        translateAuthError(error?.message ?? 'Ocurrió un error inesperado. Intenta de nuevo')
      );
    } finally {
      setIsLoading(false);
    }
  }

  async function loadProfile(userId: string) {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        await authService.ensureProfileForUser(user);
      }

      const data = await authService.getProfile(userId);
      setProfile(data);
      setProfileMissing(false);
    } catch (err: any) {
      const msg: string = err?.message ?? '';
      console.error('[AgroDirecto] loadProfile failed:', msg || err);

      // Sesión huérfana (BD reseteada o perfil eliminado): cerrar sesión silenciosamente
      if (msg.includes('Perfil no encontrado') || msg.includes('Cannot coerce')) {
        await supabase.auth.signOut();
        setProfile(null);
        setProfileMissing(false);
        return;
      }

      Alert.alert(
        'Error al cargar perfil',
        msg || 'No pudimos cargar tu perfil. Intentá cerrar sesión y volver a entrar.'
      );
      setProfile(null);
      setProfileMissing(true);
    } finally {
      setIsLoading(false);
    }
  }

  async function refreshProfile() {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.user) return;
    await loadProfile(session.user.id);
  }

  async function logout() {
    await authService.logout();
  }

  return (
    <AuthContext.Provider
      value={{
        session,
        user: session?.user ?? null,
        profile,
        isLoading,
        profileMissing,
        logout,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth debe usarse dentro de AuthProvider');
  return ctx;
}
