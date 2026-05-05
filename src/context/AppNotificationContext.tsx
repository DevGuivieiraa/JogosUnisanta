import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { useAuth } from './AuthContext';
import { useData } from '../components/context/DataContext';
import {
  type AppNotification,
  type UserNotifPreferences,
  DEFAULT_PREFS,
  fetchUserPreferences,
  saveUserPreferences,
  fetchUserNotifications,
  createNotification,
  markAllNotificationsRead,
  clearAllNotifications,
} from '../services/appNotificationService';

interface AppNotifContextType {
  notifications: AppNotification[];
  preferences: UserNotifPreferences | null;
  unreadCount: number;
  refreshNotifications: () => Promise<void>;
  updatePreferences: (prefs: Partial<Omit<UserNotifPreferences, 'user_id' | 'updated_at'>>) => Promise<boolean>;
  markRead: () => Promise<void>;
  clearAll: () => Promise<void>;
}

const AppNotifContext = createContext<AppNotifContextType | undefined>(undefined);

export const AppNotificationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, userPredictions } = useAuth();
  const { matches } = useData();

  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [preferences, setPreferences] = useState<UserNotifPreferences | null>(null);

  const seenLiveRef = useRef<Set<string>>(new Set());
  const seenMatchDayRef = useRef<Set<string>>(new Set());
  const prevMatchStatusRef = useRef<Record<string, string>>({});
  const matchesInitializedRef = useRef(false);

  const unreadCount = notifications.filter(n => !n.read).length;

  const refreshNotifications = useCallback(async () => {
    if (!user?.id) return;
    const data = await fetchUserNotifications(String(user.id));
    setNotifications(data);
  }, [user?.id]);

  // Load/reset state when user changes
  useEffect(() => {
    if (!user?.id) {
      setNotifications([]);
      setPreferences(null);
      seenLiveRef.current = new Set();
      seenMatchDayRef.current = new Set();
      prevMatchStatusRef.current = {};
      matchesInitializedRef.current = false;
      return;
    }

    matchesInitializedRef.current = false;
    seenMatchDayRef.current = new Set();

    (async () => {
      let prefs = await fetchUserPreferences(String(user.id));
      if (!prefs) {
        await saveUserPreferences(String(user.id), {
          ...DEFAULT_PREFS,
          watched_courses: user.preferredCourse ? [user.preferredCourse] : [],
        });
        prefs = await fetchUserPreferences(String(user.id));
      }
      setPreferences(prefs);
    })();
  }, [user?.id, user?.preferredCourse]);

  // Poll notifications every 30s
  useEffect(() => {
    if (!user?.id) return;
    refreshNotifications();
    const id = setInterval(refreshNotifications, 30000);
    return () => clearInterval(id);
  }, [refreshNotifications]);

  // Detect match events and create notifications
  useEffect(() => {
    if (!user?.id || !preferences) return;

    const userId = String(user.id);

    const watchedCourses = new Set([
      ...preferences.watched_courses,
      ...(user.preferredCourse ? [user.preferredCourse] : []),
    ]);

    const courseMatches = (teamCourse: string) =>
      watchedCourses.size === 0 ||
      [...watchedCourses].some(
        c =>
          c.toLowerCase() === teamCourse.toLowerCase() ||
          c.toLowerCase().includes(teamCourse.toLowerCase()) ||
          teamCourse.toLowerCase().includes(c.toLowerCase()),
      );

    // Use data local (evita bug de fuso horário: toISOString() retorna UTC)
    const now = new Date();
    const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

    const tasks: Promise<void>[] = [];

    matches.forEach(m => {
      const isRelevant = courseMatches(m.teamA.course) || courseMatches(m.teamB.course);
      const prevStatus = prevMatchStatusRef.current[m.id];

      // ── Match Day ──────────────────────────────────────────────────────
      // seenMatchDayRef evita chamadas repetidas a cada 3s (DataContext polling)
      if (
        preferences.notif_match_day &&
        m.status === 'scheduled' &&
        m.date === today &&
        isRelevant &&
        !seenMatchDayRef.current.has(m.id)
      ) {
        seenMatchDayRef.current.add(m.id);
        tasks.push(
          createNotification({
            user_id: userId,
            category: 'match_day',
            title: 'Partida hoje!',
            message: `${m.sport} • ${m.teamA.name} vs ${m.teamB.name} às ${m.time}`,
            action_url: '/calendario',
            dedup_key: `match_day_${m.id}_${userId}`,
          }),
        );
      }

      // ── Live Stream ────────────────────────────────────────────────────
      if (
        preferences.notif_live_stream &&
        m.status === 'live' &&
        isRelevant &&
        !seenLiveRef.current.has(m.id)
      ) {
        seenLiveRef.current.add(m.id);
        tasks.push(
          createNotification({
            user_id: userId,
            category: 'live_stream',
            title: 'Jogo ao vivo!',
            message: `${m.sport} • ${m.teamA.name} vs ${m.teamB.name} está ao vivo agora!`,
            action_url: '/transmissao',
            dedup_key: `live_${m.id}_${userId}`,
          }),
        );
      }

      // ── Bolão & Palpitômetro (only on transition to finished) ──────────
      const justFinished =
        matchesInitializedRef.current && prevStatus && prevStatus !== 'finished' && m.status === 'finished';

      if (justFinished) {
        const pred = userPredictions[m.id];
        if (pred && pred.scoreA !== '' && pred.scoreB !== '') {
          const predA = Number(pred.scoreA);
          const predB = Number(pred.scoreB);
          const exact = predA === m.scoreA && predB === m.scoreB;
          const winnerCorrect =
            !exact &&
            ((predA > predB) === (m.scoreA > m.scoreB)) &&
            ((predA === predB) === (m.scoreA === m.scoreB));
          const points = exact ? 3 : winnerCorrect ? 1 : 0;

          if (preferences.notif_bolao) {
            tasks.push(
              createNotification({
                user_id: userId,
                category: 'bolao',
                title: `Resultado: ${m.teamA.name} vs ${m.teamB.name}`,
                message:
                  points > 0
                    ? `Você ganhou ${points} ponto${points > 1 ? 's' : ''}! Placar: ${m.scoreA}×${m.scoreB}`
                    : `Resultado: ${m.scoreA}×${m.scoreB}. Seu palpite: ${predA}×${predB}`,
                action_url: '/bolao',
                dedup_key: `bolao_result_${m.id}_${userId}`,
              }),
            );
          }

          if (preferences.notif_palpitometro && points > 0) {
            tasks.push(
              createNotification({
                user_id: userId,
                category: 'palpitometro',
                title: 'Palpitômetro atualizado!',
                message: exact
                  ? `+3 pts! Acertou o placar de ${m.teamA.name} vs ${m.teamB.name}`
                  : `+1 pt! Acertou o vencedor de ${m.teamA.name} vs ${m.teamB.name}`,
                action_url: '/bolao',
                dedup_key: `palp_result_${m.id}_${userId}`,
              }),
            );
          }
        }
      }

      prevMatchStatusRef.current[m.id] = m.status;
    });

    if (!matchesInitializedRef.current && matches.length > 0) {
      matchesInitializedRef.current = true;
    }

    if (tasks.length > 0) {
      Promise.all(tasks).then(() => refreshNotifications());
    }
  }, [matches, preferences, user?.id, user?.preferredCourse, userPredictions, refreshNotifications]);

  const updatePreferences = async (
    prefs: Partial<Omit<UserNotifPreferences, 'user_id' | 'updated_at'>>,
  ): Promise<boolean> => {
    if (!user?.id) return false;
    const ok = await saveUserPreferences(String(user.id), prefs);
    if (ok) {
      const updated = await fetchUserPreferences(String(user.id));
      setPreferences(updated);
    }
    return ok;
  };

  const markRead = async () => {
    if (!user?.id) return;
    await markAllNotificationsRead(String(user.id));
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
  };

  const clearAll = async () => {
    if (!user?.id) return;
    await clearAllNotifications(String(user.id));
    setNotifications([]);
  };

  return (
    <AppNotifContext.Provider
      value={{ notifications, preferences, unreadCount, refreshNotifications, updatePreferences, markRead, clearAll }}
    >
      {children}
    </AppNotifContext.Provider>
  );
};

export const useAppNotifications = () => {
  const ctx = useContext(AppNotifContext);
  if (!ctx) throw new Error('useAppNotifications must be used within AppNotificationProvider');
  return ctx;
};
