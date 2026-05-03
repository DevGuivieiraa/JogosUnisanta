import { supabase } from './supabaseClient';

export interface AppNotification {
  id: string;
  user_id: string;
  category: 'match_day' | 'live_stream' | 'general_news' | 'bolao' | 'palpitometro' | 'torcida';
  title: string;
  message: string;
  action_url?: string;
  dedup_key?: string;
  read: boolean;
  created_at: string;
}

export interface UserNotifPreferences {
  user_id: string;
  notif_match_day: boolean;
  notif_live_stream: boolean;
  notif_general_news: boolean;
  notif_bolao: boolean;
  notif_palpitometro: boolean;
  notif_torcida: boolean;
  watched_courses: string[];
  updated_at: string;
}

export const DEFAULT_PREFS: Omit<UserNotifPreferences, 'user_id' | 'updated_at'> = {
  notif_match_day: true,
  notif_live_stream: true,
  notif_general_news: true,
  notif_bolao: true,
  notif_palpitometro: true,
  notif_torcida: true,
  watched_courses: [],
};

export async function fetchUserPreferences(userId: string): Promise<UserNotifPreferences | null> {
  const { data } = await supabase
    .from('user_notification_preferences')
    .select('*')
    .eq('user_id', userId)
    .single();
  return data ?? null;
}

export async function saveUserPreferences(
  userId: string,
  prefs: Partial<Omit<UserNotifPreferences, 'user_id' | 'updated_at'>>,
): Promise<boolean> {
  const { error } = await supabase
    .from('user_notification_preferences')
    .upsert(
      { user_id: userId, ...prefs, updated_at: new Date().toISOString() },
      { onConflict: 'user_id' },
    );
  return !error;
}

export async function fetchUserNotifications(userId: string): Promise<AppNotification[]> {
  const { data } = await supabase
    .from('app_notifications')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(50);
  return data ?? [];
}

export async function createNotification(
  notif: Pick<AppNotification, 'user_id' | 'category' | 'title' | 'message'> &
    Partial<Pick<AppNotification, 'action_url' | 'dedup_key'>>,
): Promise<void> {
  // Unique index on (user_id, dedup_key) prevents duplicates — errors silently ignored
  await supabase.from('app_notifications').insert([notif]);
}

export async function markAllNotificationsRead(userId: string): Promise<void> {
  await supabase
    .from('app_notifications')
    .update({ read: true })
    .eq('user_id', userId)
    .eq('read', false);
}

export async function clearAllNotifications(userId: string): Promise<void> {
  await supabase.from('app_notifications').delete().eq('user_id', userId);
}
