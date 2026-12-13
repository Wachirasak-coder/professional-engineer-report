import { createClient, type Session } from '@supabase/supabase-js';
import type { Report } from './data';

const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
export const cloudEnabled = Boolean(url && anonKey);
const supabase = cloudEnabled ? createClient(url, anonKey) : null;

export type AppUser = { uid: string; displayName: string | null; photoURL: string | null };

function toAppUser(session: Session | null): AppUser | null {
  const user = session?.user;
  if (!user) return null;
  const metadata = user.user_metadata ?? {};
  return {
    uid: user.id,
    displayName: (metadata.full_name as string) || (metadata.name as string) || null,
    photoURL: (metadata.avatar_url as string) || (metadata.picture as string) || null,
  };
}

export function watchUser(callback: (user: AppUser | null) => void) {
  if (!supabase) return () => {};
  let active = true;
  void supabase.auth.getSession().then(({ data }) => {
    if (active) callback(toAppUser(data.session));
  });
  const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => callback(toAppUser(session)));
  return () => { active = false; subscription.unsubscribe(); };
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
  if (supabase) {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  }
}

export type CloudReport = { report: Report; updatedAt: string };

export class SaveConflictError extends Error {
  constructor() {
    super('มีฉบับที่ใหม่กว่าบนคลาวด์');
    this.name = 'SaveConflictError';
  }
}

export async function loadCloud(uid: string): Promise<CloudReport | null> {
  if (!supabase) return null;
  const { data, error } = await supabase.from('per_reports').select('report, updated_at').eq('user_id', uid).maybeSingle();
  if (error) throw error;
  if (!data) return null;
  return { report: data.report as Report, updatedAt: data.updated_at as string };
}

export async function getCloudVersion(uid: string): Promise<string | null> {
  if (!supabase) return null;
  const { data, error } = await supabase.from('per_reports').select('updated_at').eq('user_id', uid).maybeSingle();
  if (error) throw error;
  return (data?.updated_at as string | undefined) ?? null;
}

// Saves only when the cloud copy is still the version this page loaded (baseVersion).
// Returns the new version, or throws SaveConflictError when another device or tab saved first.
export async function saveCloud(uid: string, report: Report, baseVersion: string | null): Promise<string> {
  if (!supabase) throw new Error('ยังไม่ได้ตั้งค่า Supabase');
  const updated_at = new Date().toISOString();
  if (baseVersion === null) {
    const { data, error } = await supabase.from('per_reports').insert({ user_id: uid, report, updated_at }).select('updated_at').single();
    if (error) {
      if (error.code === '23505') throw new SaveConflictError();
      throw error;
    }
    return data.updated_at as string;
  }
  const { data, error } = await supabase.from('per_reports').update({ report, updated_at }).eq('user_id', uid).eq('updated_at', baseVersion).select('updated_at');
  if (error) throw error;
  if (!data || data.length === 0) throw new SaveConflictError();
  return data[0].updated_at as string;
}

// Replaces whatever is in the cloud with this page's copy. Used only after the user chooses to overwrite.
export async function overwriteCloud(uid: string, report: Report): Promise<string> {
  if (!supabase) throw new Error('ยังไม่ได้ตั้งค่า Supabase');
  const { data, error } = await supabase.from('per_reports').upsert({ user_id: uid, report, updated_at: new Date().toISOString() }).select('updated_at').single();
  if (error) throw error;
  return data.updated_at as string;
}

// Removes this app's data for the signed-in user (report and usage records). The Google sign-in itself is kept,
// because the same sign-in is shared with other apps on this Supabase project.
export async function deleteMyData() {
  if (!supabase) throw new Error('ยังไม่ได้ตั้งค่า Supabase');
  const { error } = await supabase.rpc('professional_report_delete_my_data');
  if (error) throw error;
}

export async function registerUser() {
  if (!supabase) return;
  const { error } = await supabase.rpc('professional_report_register_user');
  if (error) throw error;
}

export async function recordExport(kind: 'all' | 'profile' | 'works' | 'statement' | 'outstanding') {
  if (!supabase) return;
  const { error } = await supabase.rpc('professional_report_record_export', { p_kind: kind, p_event_id: crypto.randomUUID() });
  if (error) throw error;
}

export async function getAdminStats(): Promise<{ users: number; exports: number }> {
  if (!supabase) throw new Error('ยังไม่ได้ตั้งค่า Supabase');
  const { data, error } = await supabase.rpc('professional_report_get_admin_stats').single<{ users_count: number; exports_count: number }>();
  if (error) throw error;
  return { users: data.users_count, exports: data.exports_count };
}
