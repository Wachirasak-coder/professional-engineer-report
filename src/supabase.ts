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

export async function loadCloud(uid: string): Promise<Report | null> {
  if (!supabase) return null;
  const { data, error } = await supabase.from('per_reports').select('report').eq('user_id', uid).maybeSingle();
  if (error) throw error;
  return (data?.report as Report | undefined) ?? null;
}

export async function saveCloud(uid: string, report: Report) {
  if (!supabase) throw new Error('ยังไม่ได้ตั้งค่า Supabase');
  const { error } = await supabase.from('per_reports').upsert({ user_id: uid, report, updated_at: new Date().toISOString() });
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
