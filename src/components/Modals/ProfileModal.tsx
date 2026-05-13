import { type FC, useState, useMemo, useEffect } from 'react';
import { X, Trophy, Save, CheckCircle, Zap, User as UserIcon, LogOut, Bell } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../context/DataContext';
import { AVAILABLE_COURSES } from '../../data/mockData';
import { useAppNotifications } from '../../context/AppNotificationContext';
import type { UserNotifPreferences } from '../../services/appNotificationService';

// ─── Notification Preferences Sub-component ───────────────────────────────────

interface NotifPrefTabProps {
    preferences: UserNotifPreferences | null;
    courses: string[];
    onUpdate: (prefs: Partial<Omit<UserNotifPreferences, 'user_id' | 'updated_at'>>) => Promise<boolean>;
}

const NOTIF_TYPES: { key: keyof UserNotifPreferences; label: string; desc: string; icon: string }[] = [
    { key: 'notif_match_day',    label: 'Dia de Partida',      desc: 'Aviso no dia em que há jogo do seu curso',    icon: '🗓️' },
    { key: 'notif_live_stream',  label: 'Transmissão ao Vivo', desc: 'Alerta quando um jogo relevante vai ao ar',    icon: '📺' },
    { key: 'notif_general_news', label: 'Notícias Gerais',     desc: 'Novidades publicadas no site',                 icon: '📰' },
    { key: 'notif_bolao',        label: 'Palpitômetro',        desc: 'Abertura, prazo e resultados do palpitômetro',        icon: '🎯' },
    { key: 'notif_palpitometro', label: 'Classificação Geral', desc: 'Atualização de ranking e pontuação',          icon: '⭐' },
];

const NotificationPreferencesTab: FC<NotifPrefTabProps> = ({ preferences, courses, onUpdate }) => {
    const [saving, setSaving] = useState(false);
    const [success, setSuccess] = useState(false);
    const [localPrefs, setLocalPrefs] = useState<UserNotifPreferences | null>(preferences);

    // preferences pode chegar null no primeiro render (ainda carregando); sincroniza quando chegar
    useEffect(() => {
        setLocalPrefs(p => p ?? preferences);
    }, [preferences]);

    if (!localPrefs) {
        return (
            <div style={{ textAlign: 'center', padding: '40px 20px', color: '#888', fontSize: '13px' }}>
                Carregando preferências...
            </div>
        );
    }

    const toggle = (key: keyof UserNotifPreferences) => {
        setLocalPrefs(prev => prev ? { ...prev, [key]: !prev[key as keyof UserNotifPreferences] } : prev);
    };

    const toggleCourse = (course: string) => {
        setLocalPrefs(prev => {
            if (!prev) return prev;
            const watched = prev.watched_courses.includes(course)
                ? prev.watched_courses.filter(c => c !== course)
                : [...prev.watched_courses, course];
            return { ...prev, watched_courses: watched };
        });
    };

    const handleSave = async () => {
        if (!localPrefs) return;
        setSaving(true);
        const { user_id, updated_at, ...rest } = localPrefs;
        const ok = await onUpdate(rest);
        setSaving(false);
        if (ok) {
            setSuccess(true);
            setTimeout(() => setSuccess(false), 2500);
        }
    };

    const switchStyle = (on: boolean): React.CSSProperties => ({
        width: '40px',
        height: '22px',
        borderRadius: '11px',
        background: on ? '#e30613' : '#444',
        position: 'relative',
        cursor: 'pointer',
        transition: 'background 0.2s',
        flexShrink: 0,
        border: 'none',
    });

    const knobStyle = (on: boolean): React.CSSProperties => ({
        position: 'absolute',
        top: '3px',
        left: on ? '21px' : '3px',
        width: '16px',
        height: '16px',
        borderRadius: '50%',
        background: '#fff',
        transition: 'left 0.2s',
    });

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            {/* Toggle types */}
            <div>
                <p style={{ fontSize: '11px', fontWeight: 700, color: '#888', textTransform: 'uppercase', marginBottom: '12px' }}>
                    Tipos de Notificação
                </p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                    {NOTIF_TYPES.map(({ key, label, desc, icon }) => (
                        <div
                            key={key}
                            style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '12px',
                                padding: '12px',
                                borderRadius: '8px',
                                background: '#2a2a2a',
                            }}
                        >
                            <span style={{ fontSize: '20px', flexShrink: 0 }}>{icon}</span>
                            <div style={{ flex: 1 }}>
                                <div style={{ fontSize: '13px', fontWeight: 700, color: '#fff' }}>{label}</div>
                                <div style={{ fontSize: '11px', color: '#888', marginTop: '2px' }}>{desc}</div>
                            </div>
                            <button
                                onClick={() => toggle(key)}
                                style={switchStyle(localPrefs[key] as boolean)}
                                aria-label={`Alternar ${label}`}
                            >
                                <div style={knobStyle(localPrefs[key] as boolean)} />
                            </button>
                        </div>
                    ))}
                </div>
            </div>

            {/* Watched courses */}
            <div>
                <p style={{ fontSize: '11px', fontWeight: 700, color: '#888', textTransform: 'uppercase', marginBottom: '4px' }}>
                    Cursos Acompanhados
                </p>
                <p style={{ fontSize: '11px', color: '#666', marginBottom: '12px' }}>
                    Sem seleção = notificações de todos os jogos
                </p>
                <div style={{ maxHeight: '180px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '2px' }}>
                    {courses.map(course => {
                        const checked = localPrefs.watched_courses.includes(course);
                        return (
                            <label
                                key={course}
                                style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '10px',
                                    padding: '8px 12px',
                                    borderRadius: '6px',
                                    cursor: 'pointer',
                                    background: checked ? 'rgba(227,6,19,0.08)' : 'transparent',
                                    transition: 'background 0.15s',
                                }}
                            >
                                <input
                                    type="checkbox"
                                    checked={checked}
                                    onChange={() => toggleCourse(course)}
                                    style={{ accentColor: '#e30613', width: '14px', height: '14px', cursor: 'pointer' }}
                                />
                                <span style={{ fontSize: '12px', color: checked ? '#fff' : '#aaa' }}>{course}</span>
                            </label>
                        );
                    })}
                </div>
            </div>

            <button
                onClick={handleSave}
                disabled={saving}
                style={{
                    padding: '14px',
                    borderRadius: '8px',
                    background: success ? '#00c853' : '#e30613',
                    color: '#fff',
                    fontWeight: 800,
                    border: 'none',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px',
                    transition: 'background 0.2s',
                }}
            >
                {saving ? 'SALVANDO...' : success ? <><CheckCircle size={16} /> SALVO!</> : <><Save size={16} /> SALVAR PREFERÊNCIAS</>}
            </button>
        </div>
    );
};

// ─────────────────────────────────────────────────────────────────────────────

interface ProfileModalProps {
    onClose: () => void;
    initialTab?: 'settings' | 'points' | 'notifications';
}

const ProfileModal: FC<ProfileModalProps> = ({ onClose, initialTab = 'settings' }) => {
    const { matches, courses } = useData();
    const { user, updateUser, logout, userPredictions } = useAuth();
    const { preferences, updatePreferences } = useAppNotifications();
    const [activeTab, setActiveTab] = useState<'settings' | 'points' | 'notifications'>(initialTab);

    // Helper para corrigir encoding UTF-8
    const fixEncoding = (text: string): string => {
        if (!text) return text;
        try {
            // Se o texto contém caracteres mal codificados (Ã, Ã§, etc), tenta corrigir
            if (/Ã|Â|Ã§|Ã£|Ã©|Ã­|Ã³|Ãº/.test(text)) {
                // Converte para bytes e depois decodifica corretamente
                const bytes = new Uint8Array([...text].map(c => c.charCodeAt(0)));
                return new TextDecoder('utf-8').decode(bytes);
            }
            return text;
        } catch {
            return text;
        }
    };

    // Settings state
    const [name, setName] = useState(user?.name || '');
    const [preferredCourse, setPreferredCourse] = useState(fixEncoding(user?.preferredCourse || (user as any)?.preferredcourse || ''));
    const [isSaving, setIsSaving] = useState(false);
    const [saveSuccess, setSaveSuccess] = useState(false);

    // Calculate Points
    const simulatorStats = useMemo(() => {
        let points = 0;
        let exact = 0;
        let winners = 0;
        let total = 0;

        const finishedMatches = matches.filter((m: any) => m.status === 'finished');

        finishedMatches.forEach((match: any) => {
            const pred = userPredictions[match.id];
            if (pred && pred.scoreA !== '' && pred.scoreB !== '') {
                total++;
                const predA = Number(pred.scoreA);
                const predB = Number(pred.scoreB);
                const actualA = match.scoreA;
                const actualB = match.scoreB;

                const isExact = predA === actualA && predB === actualB;
                const predWinner = predA > predB ? 'A' : predB > predA ? 'B' : 'draw';
                const actualWinner = actualA > actualB ? 'A' : actualB > actualA ? 'B' : 'draw';
                const isWinner = predWinner === actualWinner;

                if (isExact) {
                    points += 3;
                    exact++;
                } else if (isWinner) {
                    points += 1;
                    winners++;
                }
            }
        });

        return { totalPoints: points, exactScores: exact, winners, totalGuesses: total };
    }, [matches, userPredictions]);

    const handleSave = async () => {
        setIsSaving(true);
        const success = await updateUser({
            name,
            preferredCourse
        });

        setIsSaving(false);
        if (success) {
            setSaveSuccess(true);
            setTimeout(() => setSaveSuccess(false), 3000);
        }
    };

    return (
        <div style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            zIndex: 2000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px'
        }}>
            {/* Backdrop */}
            <div
                onClick={onClose}
                style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    background: 'rgba(0, 0, 0, 0.6)',
                    backdropFilter: 'blur(2px)'
                }}
            />

            {/* Sidebar Panel */}
            <div style={{
                position: 'absolute',
                top: 0,
                right: 0,
                bottom: 0,
                width: '100%',
                maxWidth: '400px',
                background: '#1a1a1a', /* 365Scores dark shade */
                display: 'flex',
                flexDirection: 'column',
                animation: 'slideInRight 0.3s cubic-bezier(0.2, 0.8, 0.2, 1)',
                boxShadow: '-4px 0 25px rgba(0,0,0,0.5)',
                borderLeft: '1px solid #333'
            }}>
                {/* Header */}
                <div style={{
                    padding: '20px',
                    background: '#222',
                    borderBottom: '1px solid #333',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between'
                }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
                        <div style={{
                            width: '40px',
                            height: '40px',
                            borderRadius: '50%',
                            background: '#333',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                        }}>
                            <UserIcon size={20} color="#fff" />
                        </div>
                        <div>
                            <h2 style={{ fontSize: '16px', fontWeight: 700, margin: 0, color: '#fff' }}>{user?.name}</h2>
                            {(user?.preferredCourse || (user as any)?.preferredcourse) && (
                                <span style={{ fontSize: '11px', color: '#aaa', marginTop: '2px', display: 'block' }}>
                                    {fixEncoding(user?.preferredCourse || (user as any)?.preferredcourse)}
                                </span>
                            )}
                        </div>
                    </div>
                    <button onClick={onClose} style={{ background: 'none', border: 'none', color: '#888', cursor: 'pointer' }}>
                        <X size={24} />
                    </button>
                </div>

                {/* Tabs */}
                <div style={{ display: 'flex', borderBottom: '1px solid #333', background: '#222' }}>
                    {(['settings', 'points', 'notifications'] as const).map(tab => (
                        <button
                            key={tab}
                            onClick={() => setActiveTab(tab)}
                            style={{
                                flex: 1,
                                padding: '12px 0',
                                background: 'none',
                                border: 'none',
                                borderBottom: activeTab === tab ? '2px solid #e30613' : '2px solid transparent',
                                color: activeTab === tab ? '#fff' : '#888',
                                fontWeight: 700,
                                fontSize: '11px',
                                cursor: 'pointer',
                                transition: 'all 0.2s',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: '5px',
                            }}
                        >
                            {tab === 'settings' && 'CONFIG'}
                            {tab === 'points' && <><Trophy size={12} color={activeTab === 'points' ? '#ffd700' : '#888'} />PONTOS</>}
                            {tab === 'notifications' && <><Bell size={12} />NOTIF.</>}
                        </button>
                    ))}
                </div>

                {/* Body */}
                <div style={{ padding: '24px', overflowY: 'auto', flex: 1 }}>
                    {activeTab === 'settings' ? (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                <label style={{ fontSize: '11px', fontWeight: 700, color: '#888', textTransform: 'uppercase' }}>Nome</label>
                                <input
                                    type="text"
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    style={{
                                        background: '#2a2a2a',
                                        border: '1px solid #333',
                                        borderRadius: '6px',
                                        padding: '12px 16px',
                                        color: '#fff',
                                        outline: 'none',
                                        fontSize: '14px',
                                        transition: 'border-color 0.2s'
                                    }}
                                    onFocus={e => e.target.style.borderColor = '#e30613'}
                                    onBlur={e => e.target.style.borderColor = '#333'}
                                />
                            </div>

                            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                <label style={{ fontSize: '11px', fontWeight: 700, color: '#888', textTransform: 'uppercase' }}>Curso de Preferência</label>
                                <select
                                    value={preferredCourse}
                                    onChange={(e) => setPreferredCourse(e.target.value)}
                                    style={{
                                        background: '#2a2a2a',
                                        border: '1px solid #333',
                                        borderRadius: '6px',
                                        padding: '12px 16px',
                                        color: '#fff',
                                        outline: 'none',
                                        fontSize: '14px',
                                        transition: 'border-color 0.2s',
                                        appearance: 'none',
                                        cursor: 'pointer'
                                    }}
                                    onFocus={e => e.target.style.borderColor = '#e30613'}
                                    onBlur={e => e.target.style.borderColor = '#333'}
                                >
                                    <option value="" disabled>Selecione um curso...</option>
                                    {AVAILABLE_COURSES.map(course => (
                                        <option key={course} value={course}>
                                            {course}
                                        </option>
                                    ))}
                                </select>
                            </div>


                            <button
                                onClick={handleSave}
                                disabled={isSaving}
                                style={{
                                    marginTop: '10px',
                                    padding: '14px',
                                    borderRadius: '8px',
                                    background: saveSuccess ? '#00c853' : '#e30613',
                                    color: '#fff',
                                    fontWeight: 800,
                                    border: 'none',
                                    cursor: 'pointer',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    gap: '8px',
                                    transition: 'all 0.2s',
                                    boxShadow: saveSuccess ? 'none' : '0 4px 12px rgba(227, 6, 19, 0.3)'
                                }}
                            >
                                {isSaving ? 'SALVANDO...' : saveSuccess ? (
                                    <><CheckCircle size={16} /> SALVO!</>
                                ) : (
                                    <><Save size={16} /> SALVAR ALTERAÇÕES</>
                                )}
                            </button>
                        </div>
                    ) : activeTab === 'points' ? (
                        <div style={{ textAlign: 'center', paddingTop: '10px' }}>
                            <div style={{
                                width: '70px',
                                height: '70px',
                                borderRadius: '50%',
                                background: 'rgba(255, 215, 0, 0.1)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                margin: '0 auto 16px',
                                color: '#ffd700'
                            }}>
                                <Trophy size={32} />
                            </div>

                            <h3 style={{ fontSize: '36px', fontWeight: 900, margin: '0 0 4px', color: '#fff' }}>
                                {simulatorStats.totalPoints} <span style={{ fontSize: '16px', color: '#888', fontWeight: 600 }}>PTS</span>
                            </h3>
                            <p style={{ color: '#aaa', fontSize: '13px', margin: '0 0 30px' }}>
                                Pontuação Total no Bolão
                            </p>

                            <div style={{
                                background: '#222',
                                border: '1px solid #333',
                                borderRadius: '12px',
                                padding: '20px',
                                display: 'grid',
                                gridTemplateColumns: 'repeat(3, 1fr)',
                                gap: '10px'
                            }}>
                                <div style={{ textAlign: 'center', borderRight: '1px solid #333' }}>
                                    <div style={{ fontSize: '9px', color: '#888', textTransform: 'uppercase', fontWeight: 700, marginBottom: '8px' }}>Exatos (3pts)</div>
                                    <div style={{ fontSize: '20px', fontWeight: 800, color: '#fff' }}>{simulatorStats.exactScores}</div>
                                </div>
                                <div style={{ textAlign: 'center', borderRight: '1px solid #333' }}>
                                    <div style={{ fontSize: '9px', color: '#888', textTransform: 'uppercase', fontWeight: 700, marginBottom: '8px' }}>Vencedor (1pt)</div>
                                    <div style={{ fontSize: '20px', fontWeight: 800, color: '#fff' }}>{simulatorStats.winners}</div>
                                </div>
                                <div style={{ textAlign: 'center' }}>
                                    <div style={{ fontSize: '9px', color: '#888', textTransform: 'uppercase', fontWeight: 700, marginBottom: '8px' }}>Total Palpites</div>
                                    <div style={{ fontSize: '20px', fontWeight: 800, color: '#fff' }}>{simulatorStats.totalGuesses}</div>
                                </div>
                            </div>

                            <div style={{ marginTop: '24px', padding: '15px', background: 'rgba(59, 130, 246, 0.1)', borderRadius: '8px', border: '1px solid rgba(59, 130, 246, 0.2)' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#60a5fa', marginBottom: '5px', fontWeight: 700, fontSize: '13px' }}>
                                    <Zap size={16} /> Como funciona?
                                </div>
                                <p style={{ margin: 0, fontSize: '12px', color: '#a0aec0', textAlign: 'left', lineHeight: 1.5 }}>
                                    Ao acertar o placar são <strong>3 pontos</strong> e ao acertar o ganhador é <strong>1 ponto</strong>.
                                </p>
                            </div>
                        </div>
                    ) : (
                        /* ── Notifications tab ── */
                        <NotificationPreferencesTab
                            preferences={preferences}
                            courses={courses}
                            onUpdate={updatePreferences}
                        />
                    )}
                </div>

                {/* Footer / Logout */}
                <div style={{ padding: '20px', borderTop: '1px solid #333', background: '#1a1a1a' }}>
                    <button
                        onClick={() => {
                            logout();
                            onClose();
                        }}
                        style={{
                            width: '100%',
                            padding: '14px',
                            background: 'transparent',
                            border: '1px solid #333',
                            borderRadius: '8px',
                            color: '#e30613',
                            fontWeight: 700,
                            fontSize: '13px',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '8px',
                            transition: 'background 0.2s'
                        }}
                        onMouseOver={e => e.currentTarget.style.background = '#222'}
                        onMouseOut={e => e.currentTarget.style.background = 'transparent'}
                    >
                        <LogOut size={16} /> SAIR DA CONTA
                    </button>
                </div>
            </div>

            <style>{`
                @keyframes slideInRight {
                    from { transform: translateX(100%); }
                    to { transform: translateX(0); }
                }
            `}</style>
        </div>
    );
};

export default ProfileModal;
