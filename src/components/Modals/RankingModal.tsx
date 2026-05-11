import React from 'react';
import { X, Trophy, Medal } from 'lucide-react';
import { COURSE_EMBLEMS, mockRanking } from '../../data/mockData';
import { useData } from '../context/DataContext';
import './RankingModal.css';

interface RankingModalProps {
    onClose: () => void;
    useOfficialRanking?: boolean;
}

const RankingModal: React.FC<RankingModalProps> = ({ onClose, useOfficialRanking }) => {
    const { ranking: liveRanking, customEmblems } = useData();
    const ranking = useOfficialRanking ? mockRanking : liveRanking;
    const getTeamEmblem = (teamName: string) => {
        // 1. Priorizar emblema customizado
        if (customEmblems[teamName]) {
            return customEmblems[teamName];
        }
        
        // 2. Tentar emblema padrão
        if (teamName in COURSE_EMBLEMS) {
            return `/emblemas/${COURSE_EMBLEMS[teamName]}`;
        }
        
        // 3. Buscar por match parcial
        const foundCourse = Object.keys(COURSE_EMBLEMS).find(courseKey =>
            courseKey.toLowerCase().includes(teamName.toLowerCase())
        );
        return foundCourse ? `/emblemas/${COURSE_EMBLEMS[foundCourse]}` : null;
    };



    return (
        <div 
            onClick={onClose}
            style={{
                position: 'fixed',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                background: 'rgba(0,0,0,0.85)',
                backdropFilter: 'blur(10px)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                zIndex: 2000,
                padding: '0',
                margin: '0'
            }}
        >
            <div 
                onClick={(e) => e.stopPropagation()}
                style={{
                    width: 'calc(100% - 20px)',
                    maxWidth: '800px',
                    height: 'calc(100vh - 20px)',
                    maxHeight: '90vh',
                    display: 'flex',
                    flexDirection: 'column',
                    background: 'var(--bg-card)',
                    borderRadius: '12px',
                    border: '1px solid var(--border-color)',
                    boxShadow: '0 20px 50px rgba(0,0,0,0.5)',
                    overflow: 'hidden',
                    margin: '10px'
                }}
            >
                {/* Header */}
                <div style={{
                    padding: '16px',
                    borderBottom: '1px solid var(--border-color)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    background: 'rgba(255,255,255,0.02)',
                    flexShrink: 0
                }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: 1, minWidth: 0 }}>
                        <div style={{
                            width: '36px',
                            height: '36px',
                            borderRadius: '10px',
                            background: 'var(--accent-color)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0
                        }}>
                            <Trophy size={20} color="white" />
                        </div>
                        <h2 style={{ 
                            fontSize: '18px', 
                            fontWeight: 800, 
                            margin: 0,
                            color: 'white',
                            whiteSpace: 'nowrap'
                        }}>Classificação Geral</h2>
                    </div>
                    <button
                        onClick={onClose}
                        style={{
                            background: 'rgba(255,255,255,0.1)',
                            border: 'none',
                            color: 'white',
                            width: '32px',
                            height: '32px',
                            borderRadius: '8px',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0
                        }}
                    >
                        <X size={14} />
                    </button>
                </div>

                {/* Content */}
                <div style={{
                    flex: 1,
                    overflowY: 'auto',
                    overflowX: 'hidden',
                    WebkitOverflowScrolling: 'touch',
                    position: 'relative'
                }}>
                    <div style={{
                        minHeight: '100%',
                        display: 'block'
                    }}>
                        <table 
                            className="ranking-modal-table"
                            style={{ 
                                width: '100%',
                                minWidth: '100%',
                                maxWidth: '100%',
                                borderCollapse: 'collapse',
                                display: 'table !important' as any,
                                tableLayout: 'auto'
                            }}>
                        <thead style={{ 
                            position: 'sticky', 
                            top: 0, 
                            background: 'var(--bg-card)', 
                            zIndex: 10,
                            display: 'table-header-group !important' as any
                        }}>
                            <tr style={{ display: 'table-row !important' as any }}>
                                <th style={{ 
                                    padding: '12px 8px', 
                                    width: '60px', 
                                    textAlign: 'center',
                                    color: 'var(--text-secondary)',
                                    fontSize: '11px',
                                    fontWeight: 600,
                                    textTransform: 'uppercase',
                                    display: 'table-cell !important' as any
                                }}>Pos</th>
                                <th style={{ 
                                    padding: '12px 8px',
                                    color: 'var(--text-secondary)',
                                    fontSize: '11px',
                                    fontWeight: 600,
                                    textTransform: 'uppercase',
                                    display: 'table-cell !important' as any
                                }}>Curso</th>
                                <th style={{ 
                                    padding: '12px 8px', 
                                    width: '70px', 
                                    textAlign: 'center',
                                    color: 'var(--text-secondary)',
                                    fontSize: '11px',
                                    fontWeight: 600,
                                    textTransform: 'uppercase',
                                    display: 'table-cell !important' as any
                                }}>Pts</th>
                            </tr>
                        </thead>
                        <tbody style={{ display: 'table-row-group !important' as any }}>
                            {ranking.map((item, index) => {
                                const courseName = item.course.split(' - ')[0];
                                const institution = item.course.split(' - ')[1] || '';
                                const isTop3 = index < 3;
                                const highlightColor = index === 0 ? '#FFD700' : index === 1 ? '#C0C0C0' : index === 2 ? '#CD7F32' : null;

                                return (
                                    <tr
                                        key={item.course}
                                        style={{
                                            borderBottom: '1px solid rgba(255,255,255,0.05)',
                                            background: isTop3 ? `linear-gradient(90deg, ${highlightColor}15 0%, transparent 100%)` : 'transparent',
                                            display: 'table-row !important' as any
                                        }}
                                    >
                                        <td style={{ 
                                            padding: '12px 8px', 
                                            textAlign: 'center',
                                            display: 'table-cell !important' as any,
                                            verticalAlign: 'middle'
                                        }}>
                                            <div style={{
                                                width: '32px',
                                                height: '32px',
                                                borderRadius: '6px',
                                                display: 'inline-flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                fontSize: '12px',
                                                fontWeight: 800,
                                                background: highlightColor || 'rgba(255,255,255,0.1)',
                                                color: isTop3 ? '#000' : 'white'
                                            }}>
                                                {index + 1}º
                                            </div>
                                        </td>
                                        <td style={{ 
                                            padding: '12px 8px',
                                            display: 'table-cell !important' as any,
                                            verticalAlign: 'middle'
                                        }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                                <div style={{
                                                    width: '32px',
                                                    height: '32px',
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'center',
                                                    background: 'rgba(255,255,255,0.05)',
                                                    borderRadius: '6px',
                                                    flexShrink: 0
                                                }}>
                                                {(() => {
                                                        const emblemUrl = getTeamEmblem(item.course);
                                                        if (emblemUrl) {
                                                            return (
                                                                <>
                                                                    <img
                                                                        src={emblemUrl}
                                                                        alt={courseName}
                                                                        style={{ 
                                                                            width: '28px',
                                                                            height: '28px',
                                                                            objectFit: 'contain' 
                                                                        }}
                                                                        onError={(e) => {
                                                                            e.currentTarget.style.display = 'none';
                                                                            const fallback = e.currentTarget.nextElementSibling as HTMLElement;
                                                                            if (fallback) fallback.style.display = 'flex';
                                                                        }}
                                                                    />
                                                                    <span style={{
                                                                        display: 'none',
                                                                        width: '28px',
                                                                        height: '28px',
                                                                        borderRadius: '6px',
                                                                        background: 'rgba(255,255,255,0.1)',
                                                                        alignItems: 'center',
                                                                        justifyContent: 'center',
                                                                        fontSize: '12px',
                                                                        fontWeight: 700,
                                                                        color: 'var(--accent-color)'
                                                                    }}>
                                                                        {courseName[0]}
                                                                    </span>
                                                                </>
                                                            );
                                                        }
                                                        return (
                                                            <span style={{
                                                                width: '28px',
                                                                height: '28px',
                                                                borderRadius: '6px',
                                                                background: 'rgba(255,255,255,0.1)',
                                                                display: 'flex',
                                                                alignItems: 'center',
                                                                justifyContent: 'center',
                                                                fontSize: '12px',
                                                                fontWeight: 700,
                                                                color: 'var(--accent-color)'
                                                            }}>
                                                                {courseName[0]}
                                                            </span>
                                                        );
                                                    })()}
                                                </div>
                                                <div style={{ flex: 1, minWidth: 0 }}>
                                                    <div style={{ 
                                                        fontSize: '14px', 
                                                        fontWeight: 700, 
                                                        color: 'white',
                                                        overflow: 'hidden',
                                                        textOverflow: 'ellipsis',
                                                        whiteSpace: 'nowrap'
                                                    }}>{courseName}</div>
                                                    <div style={{ 
                                                        fontSize: '11px', 
                                                        color: 'var(--text-secondary)',
                                                        overflow: 'hidden',
                                                        textOverflow: 'ellipsis',
                                                        whiteSpace: 'nowrap'
                                                    }}>{institution}</div>
                                                </div>
                                            </div>
                                        </td>
                                        <td style={{ 
                                            padding: '12px 8px', 
                                            textAlign: 'center',
                                            display: 'table-cell !important' as any,
                                            verticalAlign: 'middle'
                                        }}>
                                            <div style={{
                                                fontSize: '16px',
                                                fontWeight: 900,
                                                color: isTop3 ? (highlightColor as string) : 'white'
                                            }}>
                                                {item.points}
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                    </div>
                </div>

                {/* Footer */}
                <div style={{
                    padding: '12px 16px',
                    borderTop: '1px solid var(--border-color)',
                    background: 'rgba(0,0,0,0.2)',
                    flexShrink: 0
                }}>
                    <div style={{ 
                        fontSize: '11px', 
                        color: 'var(--text-secondary)', 
                        display: 'flex', 
                        alignItems: 'center', 
                        justifyContent: 'center', 
                        gap: '6px',
                        textAlign: 'center'
                    }}>
                        <Medal size={14} />
                        <span>Classificação oficial 43 Cursos • Atualizado em {new Date().toLocaleDateString('pt-BR')}</span>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default RankingModal;
