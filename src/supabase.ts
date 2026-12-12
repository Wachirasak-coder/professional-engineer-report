import { createClient, type Session } from '@supabase/supabase-js';
import type { Envelope } from './crypto';

const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const cloudEnabled = Boolean(url && anonKey);
const supabase = cloudEnabled ? createClient(url, anonKey) : null;

/** Minimal user shape the UI needs — mirrors what firebase/auth's User used to provide. */
export type AppUser = {
  uid: string;
  displayName: string | null;
  photoURL: string | null;
};

function toAppUser(session: Session | null): AppUser | null {
  const user = session?.user;
  if (!user) return null;
  const meta = user.user_metadata ?? {};
  return {
    uid: user.id,
    displayName: (meta.full_name as string) || (meta.name as string) || null,
    photoURL: (meta.avatar_url as string) || (meta.picture as string) || null,
  };
}

export function watchUser(callback: (user: AppUser | null) => void) {
  if (!supabase) return () => {};
  supabase.auth.getSession().then(({ data }) => callback(toAppUser(data.session)));
  const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
    callback(toAppUser(session));
  });
  return () => sub.subscription.unsubscribe();
}

export async function login() {
  if (!supabase) throw new Error('ยังไม่ได้ตั้งค่า Google Login');
  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: window.location.origin + window.location.pathname },
  });
  if (error) throw error;
}

export async function logout() {
  if (supabase) await supabase.auth.signOut();
}

type VaultRow = {
  v: number;
  salt: string;
  recovery_salt: string;
  wrapped_key: Envelope['wrappedKey'];
  wrapped_key_recovery: Envelope['wrappedKeyRecovery'];
  data: Envelope['data'];
  updated_at: string;
};

export async function loadEnvelope(uid: string): Promise<Envelope | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('per_report_vaults')
    .select('v, salt, recovery_salt, wrapped_key, wrapped_key_recovery, data, updated_at')
    .eq('user_id', uid)
    .maybeSingle<VaultRow>();
  if (error) throw error;
  if (!data) return null;
  return {
    v: 1,
    salt: data.salt,
    recoverySalt: data.recovery_salt,
    wrappedKey: data.wrapped_key,
    wrappedKeyRecovery: data.wrapped_key_recovery,
    data: data.data,
    updatedAt: data.updated_at,
  };
}

export async function saveEnvelope(uid: string, envelope: Envelope) {
  if (!supabase) return;
  const { error } = await supabase.from('per_report_vaults').upsert({
    user_id: uid,
    v: envelope.v,
    salt: envelope.salt,
    recovery_salt: envelope.recoverySalt,
    wrapped_key: envelope.wrappedKey,
    wrapped_key_recovery: envelope.wrappedKeyRecovery,
    data: envelope.data,
    updated_at: envelope.updatedAt,
  });
  if (error) throw error;
}

export async function registerUser() {
  if (!supabase) return;
  const { error } = await supabase.rpc('per_register_user');
  if (error) throw error;
}

export async function recordExport(kind: 'all' | 'profile' | 'works' | 'statement' | 'outstanding') {
  if (!supabase) return;
  const { error } = await supabase.rpc('per_record_export', {
    p_kind: kind,
    p_event_id: crypto.randomUUID(),
  });
  if (error) throw error;
}

export async function getAdminStats(): Promise<{ users: number; exports: number }> {
  if (!supabase) throw new Error('ยังไม่ได้ตั้งค่า Supabase');
  const { data, error } = await supabase.rpc('per_get_admin_stats').single<{
    users_count: number;
    exports_count: number;
  }>();
  if (error) throw error;
  return { users: data?.users_count ?? 0, exports: data?.exports_count ?? 0 };
}
