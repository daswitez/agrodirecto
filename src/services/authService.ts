import type { User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import { buildEmailRedirectUrl } from '../utils/authRedirect';
import type { LoginForm, Profile, RegisterForm, UpdateProfileForm, UserRole } from '../types/auth';

export function translateAuthError(message: string): string {
  if (message.includes('Invalid login credentials')) return 'Email o contraseña incorrectos';
  if (message.includes('Email already registered') || message.includes('User already registered')) return 'Este email ya está registrado';
  if (message.includes('request this after')) return 'Demasiados intentos. Espera unos segundos e intenta de nuevo';
  if (message.includes('Email address') && message.includes('invalid')) return 'El email ingresado no es válido';
  if (message.includes('Password should be')) return 'La contraseña debe tener al menos 6 caracteres';
  if (message.includes('Network request failed')) return 'Sin conexión. Verifica tu internet e intenta de nuevo';
  if (message.includes('email link') && message.includes('expired')) return 'El enlace de confirmación expiró. Pedí uno nuevo.';
  if (message.includes('Email not confirmed') || message.includes('email_not_confirmed')) return 'Tu correo todavía no fue confirmado. Revisá tu bandeja o pedí un nuevo enlace.';
  if (message.includes('row-level security') || message.includes('permission denied')) return 'No tenemos permisos para guardar tus datos en este momento. Revisá las políticas de Supabase.';
  return 'Ocurrió un error inesperado. Intenta de nuevo';
}

function normalizeText(value?: string | null) {
  const normalized = value?.trim();
  return normalized ? normalized : null;
}

function normalizeNumber(value?: string | number | null) {
  if (typeof value === 'number') return Number.isNaN(value) ? null : value;
  if (typeof value !== 'string') return null;
  const normalized = value.trim().replace(',', '.');
  if (!normalized) return null;
  const parsed = Number(normalized);
  return Number.isNaN(parsed) ? null : parsed;
}

function isMissingRelationError(message?: string) {
  if (!message) return false;
  return (
    message.includes('relation') ||
    message.includes('does not exist') ||
    message.includes('Could not find the table') ||
    message.includes('schema cache')
  );
}

function readUserRole(value: unknown): UserRole {
  if (value === 'producer' || value === 'buyer' || value === 'carrier') return value;
  return 'producer';
}

function readRegistrationMetadata(user: User) {
  return {
    email: user.email ?? '',
    full_name: normalizeText(user.user_metadata?.full_name) ?? normalizeText(user.email?.split('@')[0]) ?? 'Usuario AgroDirecto',
    phone: normalizeText(user.user_metadata?.phone),
    role: readUserRole(user.user_metadata?.role),
  };
}

async function loadRoleProfile(role: UserRole, userId: string) {
  const tableByRole: Record<UserRole, string> = {
    producer: 'producer_profiles',
    buyer: 'buyer_profiles',
    carrier: 'carrier_profiles',
  };

  const { data, error } = await supabase
    .from(tableByRole[role])
    .select('*')
    .eq('profile_id', userId)
    .maybeSingle();

  if (error) {
    if (isMissingRelationError(error.message)) return {};
    throw error;
  }

  if (!data) return {};

  const { profile_id: _profileId, created_at: _createdAt, updated_at: _updatedAt, ...rest } = data;
  return rest;
}

async function saveRoleProfile(role: UserRole, userId: string, payload: UpdateProfileForm) {
  switch (role) {
    case 'producer': {
      const { error } = await supabase.from('producer_profiles').upsert({
        profile_id: userId,
        production_type: normalizeText(payload.production_type),
        cultivated_area_ha: normalizeNumber(payload.cultivated_area_ha),
        estimated_capacity_kg: normalizeNumber(payload.estimated_capacity_kg),
        harvest_window_start: normalizeText(payload.harvest_window_start),
        harvest_window_end: normalizeText(payload.harvest_window_end),
      });
      if (error) {
        if (isMissingRelationError(error.message)) throw new Error('Falta ejecutar la migración de perfiles productivos en Supabase.');
        throw error;
      }
      return;
    }
    case 'buyer': {
      const { error } = await supabase.from('buyer_profiles').upsert({
        profile_id: userId,
        company_name: normalizeText(payload.company_name),
        buyer_type: normalizeText(payload.buyer_type),
        monthly_demand_kg: normalizeNumber(payload.monthly_demand_kg),
        coverage_area: normalizeText(payload.coverage_area),
      });
      if (error) {
        if (isMissingRelationError(error.message)) throw new Error('Falta ejecutar la migración de perfiles comerciales en Supabase.');
        throw error;
      }
      return;
    }
    case 'carrier': {
      const { error } = await supabase.from('carrier_profiles').upsert({
        profile_id: userId,
        company_name: normalizeText(payload.company_name),
        fleet_size: normalizeNumber(payload.fleet_size),
        capacity_kg: normalizeNumber(payload.capacity_kg),
        cold_chain: Boolean(payload.cold_chain),
        coverage_area: normalizeText(payload.coverage_area),
      });
      if (error) {
        if (isMissingRelationError(error.message)) throw new Error('Falta ejecutar la migración de perfiles logísticos en Supabase.');
        throw error;
      }
    }
  }
}

export const authService = {
  async register({ email, password, full_name, phone, role }: RegisterForm) {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: buildEmailRedirectUrl(),
        data: {
          full_name: full_name.trim(),
          phone: normalizeText(phone),
          role,
        },
      },
    });

    if (error) throw new Error(translateAuthError(error.message));
    if (!data.user) throw new Error('No se pudo crear el usuario');

    // Solo intentamos crear el perfil inmediatamente si ya existe sesión.
    // Si el proyecto exige confirmación por email, el perfil se creará al confirmar/iniciar sesión.
    if (data.session?.user) {
      await authService.ensureProfileForUser(data.session.user);
    }

    return {
      ...data,
      emailConfirmationRedirectTo: buildEmailRedirectUrl(),
    };
  },

  async ensureProfileForUser(user: User) {
    const registration = readRegistrationMetadata(user);

    const { data: existing, error: existingError } = await supabase
      .from('profiles')
      .select('id, role')
      .eq('id', user.id)
      .maybeSingle();

    if (existingError) throw new Error(translateAuthError(existingError.message));

    if (existing && existing.role) return;

    const { error } = await supabase.from('profiles').insert({
      id: user.id,
      email: registration.email,
      full_name: registration.full_name,
      phone: registration.phone,
      role: registration.role,
    });

    // Auth state changes can request the profile more than once at startup.
    // If another request inserted it first, the profile is already ready.
    if (error && error.code !== '23505') {
      throw new Error(translateAuthError(error.message));
    }
  },


  async login({ email, password }: LoginForm) {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw new Error(translateAuthError(error.message));
    return data;
  },

  async logout() {
    const { error } = await supabase.auth.signOut();
    if (error) throw new Error(translateAuthError(error.message));
  },

  async getProfile(userId: string): Promise<Profile> {
    const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).maybeSingle();
    if (error) throw error;
    if (!data) throw new Error('Perfil no encontrado. Por favor cerrá sesión y volvé a ingresar.');
    const roleData = await loadRoleProfile(data.role, userId);
    return { ...data, ...roleData } as Profile;
  },

  async updateProfile(userId: string, payload: UpdateProfileForm, role: UserRole) {
    const latitude = normalizeNumber(payload.latitude);
    const longitude = normalizeNumber(payload.longitude);

    const profilePayload = {
      full_name: payload.full_name.trim(),
      phone: normalizeText(payload.phone),
      department: normalizeText(payload.department),
      province: normalizeText(payload.province),
      municipality: normalizeText(payload.municipality),
      community: normalizeText(payload.community),
      farm_name: normalizeText(payload.farm_name),
      latitude,
      longitude,
      location_notes: normalizeText(payload.location_notes),
      location_source: payload.location_source ?? null,
      location_precision_meters: normalizeNumber(payload.location_precision_meters),
      updated_at: new Date().toISOString(),
    };

    const { error } = await supabase.from('profiles').update(profilePayload).eq('id', userId);
    if (error) throw new Error(translateAuthError(error.message));

    await saveRoleProfile(role, userId, payload);
  },
};
