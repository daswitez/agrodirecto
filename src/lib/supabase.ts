import 'react-native-url-polyfill/auto';
import { createClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';

const rawUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const rawKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

const supabaseUrl     = rawUrl?.trim().replace(/\/+$/, '');
const supabaseAnonKey = rawKey?.trim();

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    'Faltan variables de entorno de Supabase.\n' +
    'Asegurate de definir EXPO_PUBLIC_SUPABASE_URL y EXPO_PUBLIC_SUPABASE_ANON_KEY en .env'
  );
}

try {
  const u = new URL(supabaseUrl);
  // En producción exigimos https:// (requerido en iOS). En desarrollo (__DEV__) permitimos http://
  // para poder apuntar a Supabase corriendo en Docker local (emulador, simulador o IP LAN).
  if (u.protocol !== 'https:' && !(__DEV__ && u.protocol === 'http:')) {
    throw new Error('EXPO_PUBLIC_SUPABASE_URL debe usar https:// (requerido en iOS).');
  }
} catch (e) {
  if (e instanceof TypeError) {
    throw new Error(
      'EXPO_PUBLIC_SUPABASE_URL no es una URL válida. Ejemplo: https://xxxx.supabase.co'
    );
  }
  throw e;
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage:            AsyncStorage,
    autoRefreshToken:   true,
    persistSession:     true,
    detectSessionInUrl: false,
  },
});
