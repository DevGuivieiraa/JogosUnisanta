import { type FC, useState, useEffect, useRef } from 'react';
import { Bell, Settings } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useAppNotifications } from '../context/AppNotificationContext';
import type { AppNotification } from '../services/appNotificationService';

const CATEGORY_CONFIG: Record<
  AppNotification['category'],
  { icon: string; color: string; bg: string; label: string }
> = {
  match_day:    { icon: '🗓️', color: '#22c55e', bg: 'rgba(34,197,94,0.15)',    label: 'Partida' },
  live_stream:  { icon: '📺', color: '#e30613', bg: 'rgba(227,6,19,0.15)',     label: 'Ao vivo' },
  general_news: { icon: '📰', color: '#3b82f6', bg: 'rgba(59,130,246,0.15)',   label: 'Notícia' },
  bolao:        { icon: '🎯', color: '#f97316', bg: 'rgba(249,115,22,0.15)',   label: 'Bolão' },
  palpitometro: { icon: '⭐', color: '#ffd700', bg: 'rgba(255,215,0,0.15)',    label: 'Palpitômetro' },
  torcida:      { icon: '💬', color: '#a855f7', bg: 'rgba(168,85,247,0.15)',   label: 'Torcida' },
};

const formatDate = (dateStr: string) => {
  const date = new Date(dateStr);
  const now = new Date();
  const diffMin = Math.floor((now.getTime() - date.getTime()) / 60000);
  const diffHr = Math.floor(diffMin / 60);
  const diffDay = Math.floor(diffHr / 24);
  if (diffMin < 1) return 'agora mesmo';
  if (diffMin < 60) return `há ${diffMin} min`;
  if (diffHr < 24) return `há ${diffHr}h`;
  if (diffDay === 1) return 'ontem';
  return date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
};

interface AppNotificationBellProps {
  onOpenPreferences?: () => void;
}

const AppNotificationBell: FC<AppNotificationBellProps> = ({ onOpenPreferences }) => {
  const { user } = useAuth();
  const { notifications, unreadCount, markRead, clearAll } = useAppNotifications();
  const [open, setOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    if (open) document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  const handleOpen = async () => {
    const next = !open;
    setOpen(next);
    if (next && unreadCount > 0) {
      await markRead();
    }
  };

  const handleNotifClick = (notif: AppNotification) => {
    setOpen(false);
    if (notif.action_url) navigate(notif.action_url);
  };

  if (!user) return null;

  return (
    <div ref={dropdownRef} style={{ position: 'relative' }}>
      {/* Bell button */}
      <button
        onClick={handleOpen}
        title="Notificações do app"
        style={{
          background: 'none',
          border: 'none',
          cursor: 'pointer',
          color: 'var(--text-secondary)',
          padding: '4px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          position: 'relative',
          transition: 'color 0.2s',
        }}
      >
        <Bell size={22} color={unreadCount > 0 ? 'var(--accent-color)' : '#ccc'} />
        {unreadCount > 0 && (
          <span
            style={{
              position: 'absolute',
              top: '-2px',
              right: '-2px',
              background: 'var(--accent-color)',
              color: 'white',
              fontSize: '10px',
              fontWeight: 800,
              borderRadius: '50%',
              width: '16px',
              height: '16px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          style={{
            position: 'absolute',
            top: 'calc(100% + 12px)',
            right: 0,
            width: '340px',
            background: '#1a1a1a',
            border: '1px solid var(--border-color)',
            borderRadius: '12px',
            boxShadow: '0 16px 40px rgba(0,0,0,0.5)',
            zIndex: 2000,
            overflow: 'hidden',
          }}
        >
          {/* Header */}
          <div
            style={{
              padding: '14px 16px',
              borderBottom: '1px solid var(--border-color)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <span style={{ fontWeight: 700, fontSize: '14px', color: 'var(--text-primary)' }}>
              Notificações
            </span>
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
              {notifications.length > 0 && (
                <button
                  onClick={async () => { await clearAll(); }}
                  style={{
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    color: 'var(--text-secondary)',
                    fontSize: '11px',
                  }}
                >
                  Limpar
                </button>
              )}
              {onOpenPreferences && (
                <button
                  onClick={() => { setOpen(false); onOpenPreferences(); }}
                  title="Configurar notificações"
                  style={{
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    color: 'var(--text-secondary)',
                    display: 'flex',
                    alignItems: 'center',
                    padding: '2px',
                  }}
                >
                  <Settings size={14} />
                </button>
              )}
            </div>
          </div>

          {/* List */}
          <div style={{ maxHeight: '400px', overflowY: 'auto' }}>
            {notifications.length === 0 ? (
              <div
                style={{
                  padding: '32px 16px',
                  textAlign: 'center',
                  color: 'var(--text-secondary)',
                  fontSize: '13px',
                }}
              >
                <div style={{ fontSize: '28px', marginBottom: '8px' }}>🔔</div>
                Nenhuma notificação ainda
              </div>
            ) : (
              notifications.map(n => {
                const cfg = CATEGORY_CONFIG[n.category] ?? CATEGORY_CONFIG.general_news;
                return (
                  <button
                    key={n.id}
                    onClick={() => handleNotifClick(n)}
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: '12px',
                      padding: '12px 16px',
                      borderBottom: '1px solid rgba(255,255,255,0.04)',
                      width: '100%',
                      textAlign: 'left',
                      background: n.read ? 'transparent' : 'rgba(227, 6, 19, 0.06)',
                      border: 'none',
                      cursor: n.action_url ? 'pointer' : 'default',
                      transition: 'background 0.15s',
                    }}
                    onMouseEnter={e => {
                      (e.currentTarget as HTMLElement).style.background = 'var(--bg-hover, rgba(255,255,255,0.04))';
                    }}
                    onMouseLeave={e => {
                      (e.currentTarget as HTMLElement).style.background = n.read
                        ? 'transparent'
                        : 'rgba(227, 6, 19, 0.06)';
                    }}
                  >
                    {/* Icon */}
                    <div
                      style={{
                        width: '34px',
                        height: '34px',
                        borderRadius: '50%',
                        background: cfg.bg,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                        fontSize: '16px',
                      }}
                    >
                      {cfg.icon}
                    </div>

                    {/* Text */}
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <p
                        style={{
                          margin: 0,
                          fontSize: '12px',
                          fontWeight: 700,
                          color: cfg.color,
                          textTransform: 'uppercase',
                          letterSpacing: '0.5px',
                          marginBottom: '2px',
                        }}
                      >
                        {cfg.label}
                      </p>
                      <p
                        style={{
                          margin: 0,
                          fontSize: '13px',
                          color: 'var(--text-primary)',
                          lineHeight: 1.4,
                          fontWeight: 600,
                        }}
                      >
                        {n.title}
                      </p>
                      <p
                        style={{
                          margin: '2px 0 0',
                          fontSize: '12px',
                          color: 'var(--text-secondary)',
                          lineHeight: 1.4,
                        }}
                      >
                        {n.message}
                      </p>
                      <span style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '4px', display: 'block' }}>
                        {formatDate(n.created_at)}
                      </span>
                    </div>

                    {/* Unread dot */}
                    {!n.read && (
                      <div
                        style={{
                          width: '8px',
                          height: '8px',
                          borderRadius: '50%',
                          background: 'var(--accent-color)',
                          flexShrink: 0,
                          marginTop: '6px',
                        }}
                      />
                    )}
                  </button>
                );
              })
            )}
          </div>

          {/* Footer hint */}
          {notifications.length > 0 && onOpenPreferences && (
            <div
              style={{
                padding: '10px 16px',
                borderTop: '1px solid var(--border-color)',
                textAlign: 'center',
              }}
            >
              <button
                onClick={() => { setOpen(false); onOpenPreferences(); }}
                style={{
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  color: 'var(--text-secondary)',
                  fontSize: '12px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                  margin: '0 auto',
                }}
              >
                <Settings size={12} /> Gerenciar preferências
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default AppNotificationBell;
