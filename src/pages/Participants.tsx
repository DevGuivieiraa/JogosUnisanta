import { type FC, useState, useMemo, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import Header from '../components/Navigation/Header';
import Sidebar from '../components/Layout/Sidebar';
import RankingModal from '../components/Modals/RankingModal';
import ModalDetalhes from '../components/Modals/ModalDetalhes';
import {
    COURSE_ICONS,
    COURSE_EMBLEMS,
    AVAILABLE_SPORTS,
} from '../data/mockData';
import { useData } from '../components/context/DataContext';
import {
    School,
    Search,
    X
} from 'lucide-react';

const Participants: FC = () => {
    const [showRanking, setShowRanking] = useState(false);
    const [searchParams] = useSearchParams();
    const [activeTab, setActiveTab] = useState<'courses' | 'athletes'>('courses');

    // Selected Course Details
    const [selectedCourseDetails, setSelectedCourseDetails] = useState<{
        name: string;
        university: string;
        icon: React.ReactNode;
        emblemUrl: string | null;
    } | null>(null);

    // Athlete Filters
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedSport, setSelectedSport] = useState('Todos');
    const [selectedCourse, setSelectedCourse] = useState('Todos');
    const [selectedInstitution, setSelectedInstitution] = useState('Todas');
    const [selectedGender, setSelectedGender] = useState('Todos');

    // Pagination for Athletes
    const [currentAthletePage, setCurrentAthletePage] = useState(1);
    const ATHLETES_PER_PAGE = 50;

    // Context Data
    const { courses, athletes, customEmblems } = useData();

    // Reset page when filters change
    useEffect(() => {
        setCurrentAthletePage(1);
    }, [searchTerm, selectedSport, selectedCourse, selectedInstitution, selectedGender]);

    useEffect(() => {
        const tab = searchParams.get('tab');
        if (tab === 'athletes') {
            setActiveTab('athletes');
        } else {
            setActiveTab('courses');
        }
    }, [searchParams]);

    const getCourseIcon = (name: string) => {
        const foundKey = Object.keys(COURSE_ICONS).find(key => name.includes(key));
        return foundKey ? COURSE_ICONS[foundKey] : '🎓';
    };

    const filteredAthletes = useMemo(() => {
        const filtered = athletes.filter(athlete => {
            const nameMatch = `${athlete.firstName} ${athlete.lastName}`.toLowerCase().includes(searchTerm.toLowerCase());
            
            // Garantir que sports seja sempre um array
            const sportsArray = Array.isArray(athlete.sports) 
                ? athlete.sports 
                : (typeof athlete.sports === 'string' ? (athlete.sports as string).split(',').map((s: string) => s.trim()) : []);
            
            const sportMatch = selectedSport === 'Todos' || sportsArray.includes(selectedSport);
            
            // Matching parcial de curso - aceita se o curso do atleta CONTÉM o curso selecionado
            const courseMatch = selectedCourse === 'Todos' || 
                athlete.course.toLowerCase().includes(selectedCourse.toLowerCase());

            // Handle institution filtering - simple include check
            const instMatch = selectedInstitution === 'Todas' ||
                athlete.institution.toLowerCase().includes(selectedInstitution.toLowerCase());

            // Handle gender filtering - considerar atletas sem gênero definido
            const athleteSex = athlete.sex || 'Masculino'; // Default para Masculino se não definido
            const genderMatch = selectedGender === 'Todos' || athleteSex === selectedGender;

            const matches = nameMatch && sportMatch && courseMatch && instMatch && genderMatch;
            
            // Debug: log atletas que não passam no filtro
            if (!matches && selectedCourse !== 'Todos' && selectedSport !== 'Todos') {
                console.log('Atleta filtrado em Participantes:', {
                    name: `${athlete.firstName} ${athlete.lastName}`,
                    course: athlete.course,
                    sports: sportsArray,
                    institution: athlete.institution,
                    sex: athleteSex,
                    selectedCourse,
                    selectedSport,
                    selectedInstitution,
                    selectedGender,
                    matches: { nameMatch, sportMatch, courseMatch, instMatch, genderMatch }
                });
            }
            
            return matches;
        }).sort((a, b) => {
            // Ordenar por curso primeiro, depois por nome
            const courseCompare = a.course.localeCompare(b.course);
            if (courseCompare !== 0) return courseCompare;
            return `${a.firstName} ${a.lastName}`.localeCompare(`${b.firstName} ${b.lastName}`);
        });
        
        console.log(`Participantes: Filtrados ${filtered.length} de ${athletes.length} atletas`);
        return filtered;
    }, [searchTerm, selectedSport, selectedCourse, selectedInstitution, selectedGender, athletes]);

    // Paginated athletes
    const paginatedAthletes = useMemo(() => {
        const startIndex = (currentAthletePage - 1) * ATHLETES_PER_PAGE;
        const endIndex = startIndex + ATHLETES_PER_PAGE;
        return filteredAthletes.slice(startIndex, endIndex);
    }, [filteredAthletes, currentAthletePage]);

    const totalPages = Math.ceil(filteredAthletes.length / ATHLETES_PER_PAGE);

    const filteredCourses = useMemo(() => {
        return courses.filter(course => {
            return course.toLowerCase().includes(searchTerm.toLowerCase());
        }).sort((a, b) => a.localeCompare(b));
    }, [searchTerm, courses]);

    const uniqueCourses = useMemo(() => {
        const unique = new Set<string>();
        courses.forEach(c => {
            const parts = c.split(' - ');
            if (parts.length > 0) unique.add(parts[0]);
        });
        return Array.from(unique).sort((a, b) => a.localeCompare(b));
    }, [courses]);

    const uniqueInstitutions = useMemo(() => {
        const institutions = new Set<string>();
        courses.forEach(c => {
            // Extract core institution name (e.g., Unisanta, Unisantos)
            const parts = c.split(' - ');
            const core = parts.length > 1 ? parts[parts.length - 1] : parts[0];
            // Normalize variation (case-insensitive ESAMC -> Esamc)
            const normalizedCore = core.replace(/ESAMC/gi, 'Esamc');
            institutions.add(normalizedCore);
        });
        return Array.from(institutions).sort((a, b) => a.localeCompare(b));
    }, [courses]);

    return (
        <div style={{ minHeight: '100vh', background: 'var(--bg-primary)' }}>
            <Header />
            <Sidebar onShowRanking={() => setShowRanking(true)} />
            <main style={{ marginLeft: 'var(--sidebar-width)', marginTop: 'var(--header-height)', padding: 'var(--main-padding)' }}>
                <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
                    <div style={{ marginBottom: '30px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '20px' }}>
                        <div>
                            <h1 style={{ fontSize: '32px', fontWeight: 800, marginBottom: '10px' }}>Participantes</h1>
                            <p style={{ color: 'var(--text-secondary)' }}>Fique por dentro de todos os talentos e delegações dos Jogos</p>
                        </div>
                        <div style={{ position: 'relative', width: '100%', maxWidth: '350px' }}>
                            <Search size={18} color="var(--text-secondary)" style={{ position: 'absolute', left: '15px', top: '50%', transform: 'translateY(-50%)' }} />
                            <input
                                type="text"
                                placeholder={activeTab === 'athletes' ? "Buscar atleta por nome..." : "Buscar curso ou atlética..."}
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                style={{
                                    width: '100%',
                                    padding: '12px 40px',
                                    background: 'var(--bg-main)',
                                    border: '1px solid var(--border-color)',
                                    borderRadius: '8px',
                                    color: 'var(--text-primary)',
                                    cursor: 'text',
                                    outline: 'none',
                                    transition: 'all 0.2s'
                                }}
                                onFocus={(e) => {
                                    e.target.style.borderColor = 'var(--accent-color)';
                                    e.target.style.boxShadow = '0 0 10px rgba(239, 68, 68, 0.2)';
                                }}
                                onBlur={(e) => {
                                    e.target.style.borderColor = 'var(--border-color)';
                                    e.target.style.boxShadow = 'none';
                                }}
                            />
                            {searchTerm && (
                                <button
                                    onClick={() => setSearchTerm('')}
                                    style={{
                                        position: 'absolute',
                                        right: '12px',
                                        top: '50%',
                                        transform: 'translateY(-50%)',
                                        background: 'rgba(255,255,255,0.1)',
                                        border: 'none',
                                        color: 'var(--text-secondary)',
                                        cursor: 'pointer',
                                        display: 'flex',
                                        padding: '4px',
                                        borderRadius: '50%',
                                        transition: 'all 0.2s'
                                    }}
                                    onMouseEnter={(e) => {
                                        e.currentTarget.style.background = 'rgba(255,255,255,0.2)';
                                        e.currentTarget.style.color = '#fff';
                                    }}
                                    onMouseLeave={(e) => {
                                        e.currentTarget.style.background = 'rgba(255,255,255,0.1)';
                                        e.currentTarget.style.color = 'var(--text-secondary)';
                                    }}
                                >
                                    <X size={14} />
                                </button>
                            )}
                        </div>
                    </div>

                    {/* Tabs */}
                    <div style={{
                        display: 'flex',
                        gap: '20px',
                        marginBottom: '40px',
                        borderBottom: '1px solid var(--border-color)',
                        paddingBottom: '0'
                    }}>
                        <button
                            onClick={() => setActiveTab('courses')}
                            style={{
                                padding: '15px 30px',
                                background: 'transparent',
                                border: 'none',
                                borderBottom: activeTab === 'courses' ? '2px solid var(--accent-color)' : '2px solid transparent',
                                color: activeTab === 'courses' ? 'white' : 'var(--text-secondary)',
                                fontWeight: 700,
                                fontSize: '15px',
                                cursor: 'pointer',
                                transition: 'all 0.2s'
                            }}
                        >
                            Cursos & Atléticas
                        </button>
                        <button
                            onClick={() => setActiveTab('athletes')}
                            style={{
                                padding: '15px 30px',
                                background: 'transparent',
                                border: 'none',
                                borderBottom: activeTab === 'athletes' ? '2px solid var(--accent-color)' : '2px solid transparent',
                                color: activeTab === 'athletes' ? 'white' : 'var(--text-secondary)',
                                fontWeight: 700,
                                fontSize: '15px',
                                cursor: 'pointer',
                                transition: 'all 0.2s'
                            }}
                        >
                            Atletas
                        </button>
                    </div>

                    {activeTab === 'courses' && (
                        <div style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
                            gap: '20px'
                        }}>
                            {filteredCourses.map((course, index) => {
                                const [name, university] = course.split(' - ');
                                const icon = getCourseIcon(name);
                                const emblemUrl = customEmblems[course] || (course in COURSE_EMBLEMS ? `/emblemas/${COURSE_EMBLEMS[course]}` : null);

                                return (
                                    <div
                                        key={index}
                                        className="premium-card hover-glow"
                                        style={{
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: '16px',
                                            padding: '20px',
                                            transition: 'all 0.2s',
                                            cursor: 'pointer'
                                        }}
                                        onClick={() => setSelectedCourseDetails({ name, university, icon, emblemUrl })}
                                    >
                                        {emblemUrl ? (
                                            <div style={{
                                                width: '60px',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center'
                                            }}>
                                                <img
                                                    src={emblemUrl}
                                                    alt={`${name} emblem`}
                                                    style={{ width: '60px', height: 'auto', objectFit: 'contain' }}
                                                    onError={(e) => {
                                                        e.currentTarget.style.display = 'none';
                                                        if (e.currentTarget.nextElementSibling) {
                                                            (e.currentTarget.nextElementSibling as HTMLElement).style.display = 'flex';
                                                        }
                                                    }}
                                                />
                                                <div style={{
                                                    display: 'none',
                                                    width: '48px',
                                                    height: '48px',
                                                    borderRadius: '12px',
                                                    background: 'rgba(255,255,255,0.08)',
                                                    backdropFilter: 'blur(8px)',
                                                    border: '1px solid rgba(255,255,255,0.12)',
                                                    alignItems: 'center',
                                                    justifyContent: 'center',
                                                    fontSize: '20px',
                                                    fontWeight: 800,
                                                    color: 'var(--accent-color)'
                                                }}>
                                                    {name[0]}
                                                </div>
                                            </div>
                                        ) : (
                                            <div style={{
                                                width: '48px',
                                                height: '48px',
                                                borderRadius: '12px',
                                                background: 'rgba(255,255,255,0.08)',
                                                backdropFilter: 'blur(8px)',
                                                border: '1px solid rgba(255,255,255,0.12)',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                fontSize: '20px',
                                                fontWeight: 800,
                                                color: 'var(--accent-color)'
                                            }}>
                                                {name[0]}
                                            </div>
                                        )}
                                        <div>
                                            <div style={{ fontSize: '16px', fontWeight: 700, color: 'var(--text-primary)', wordBreak: 'keep-all', hyphens: 'none', WebkitHyphens: 'none', overflowWrap: 'normal' }}>
                                                {name}
                                            </div>
                                            <div style={{ fontSize: '13px', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '4px', marginTop: '4px' }}>
                                                <School size={12} />
                                                {university}
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                            {filteredCourses.length === 0 && (
                                <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '40px', color: 'var(--text-secondary)' }}>
                                    Nenhum participante ou curso encontrado com este nome.
                                </div>
                            )}
                        </div>
                    )}

                    {activeTab === 'athletes' && (
                        <div>
                            {/* Desktop Filters */}
                            <div style={{ display: 'flex', gap: '15px', marginBottom: '30px', flexWrap: 'wrap' }}>
                                {/* Search input was moved to correct header scope */}
                                <select
                                    value={selectedSport}
                                    onChange={(e) => setSelectedSport(e.target.value)}
                                    style={{
                                        padding: '12px 15px',
                                        background: 'var(--bg-main)',
                                        border: '1px solid var(--border-color)',
                                        borderRadius: '8px',
                                        color: 'var(--text-primary)',
                                        flex: '1 1 200px'
                                    }}
                                >
                                    <option value="Todos">Todas as Modalidades</option>
                                    {AVAILABLE_SPORTS.map(sport => (
                                        <option key={sport} value={sport}>{sport}</option>
                                    ))}
                                </select>
                                <select
                                    value={selectedCourse}
                                    onChange={(e) => setSelectedCourse(e.target.value)}
                                    style={{
                                        padding: '12px 15px',
                                        background: 'var(--bg-main)',
                                        border: '1px solid var(--border-color)',
                                        borderRadius: '8px',
                                        color: 'var(--text-primary)',
                                        flex: '1 1 200px'
                                    }}
                                >
                                    <option value="Todos">Todos os Cursos</option>
                                    {uniqueCourses.map(course => (
                                        <option key={course} value={course}>{course}</option>
                                    ))}
                                </select>
                                <select
                                    value={selectedInstitution}
                                    onChange={(e) => setSelectedInstitution(e.target.value)}
                                    style={{
                                        padding: '12px 15px',
                                        background: 'var(--bg-main)',
                                        border: '1px solid var(--border-color)',
                                        borderRadius: '8px',
                                        color: 'var(--text-primary)',
                                        flex: '1 1 200px'
                                    }}
                                >
                                    <option value="Todas">Todas Instituições</option>
                                    {uniqueInstitutions.map(inst => (
                                        <option key={inst} value={inst}>{inst}</option>
                                    ))}
                                </select>
                                <select
                                    value={selectedGender}
                                    onChange={(e) => setSelectedGender(e.target.value)}
                                    style={{
                                        padding: '12px 15px',
                                        background: 'var(--bg-main)',
                                        border: '1px solid var(--border-color)',
                                        borderRadius: '8px',
                                        color: 'var(--text-primary)',
                                        flex: '1 1 200px'
                                    }}
                                >
                                    <option value="Todos">Todos os Gêneros</option>
                                    <option value="Masculino">Masculino</option>
                                    <option value="Feminino">Feminino</option>
                                </select>
                            </div>

                            {/* Info de paginação */}
                            {filteredAthletes.length > 0 && (
                                <div style={{ 
                                    marginBottom: '20px', 
                                    padding: '12px 16px', 
                                    background: 'rgba(255,255,255,0.02)', 
                                    borderRadius: '8px',
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                    fontSize: '14px',
                                    color: 'var(--text-secondary)',
                                    flexWrap: 'wrap',
                                    gap: '10px'
                                }}>
                                    <span>
                                        Mostrando {((currentAthletePage - 1) * ATHLETES_PER_PAGE) + 1} - {Math.min(currentAthletePage * ATHLETES_PER_PAGE, filteredAthletes.length)} de {filteredAthletes.length} atletas
                                    </span>
                                    <span>
                                        Página {currentAthletePage} de {totalPages}
                                    </span>
                                </div>
                            )}

                            <div style={{
                                display: 'grid',
                                gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))',
                                gap: '20px',
                                marginBottom: '30px'
                            }}>
                                {paginatedAthletes.map(athlete => (
                                    <div key={athlete.id} className="premium-card hover-glow" style={{ padding: '20px', cursor: 'pointer' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '15px', marginBottom: '15px' }}>
                                            <div style={{
                                                width: '50px',
                                                height: '50px',
                                                borderRadius: '50%',
                                                background: 'var(--bg-hover)',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                color: 'var(--accent-color)',
                                                fontSize: '20px',
                                                fontWeight: 800
                                            }}>
                                                {athlete.firstName[0]}{athlete.lastName[0]}
                                            </div>
                                            <div>
                                                <div style={{ fontSize: '16px', fontWeight: 700, color: 'var(--text-primary)' }}>
                                                    {athlete.firstName} {athlete.lastName}
                                                </div>
                                                <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                                                    {athlete.course}
                                                </div>
                                                <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '2px', opacity: 0.8 }}>
                                                    {athlete.institution}
                                                </div>
                                            </div>
                                        </div>
                                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                                            {(() => {
                                                // Garantir que sports seja sempre um array
                                                const sportsArray = Array.isArray(athlete.sports) 
                                                    ? athlete.sports 
                                                    : (typeof athlete.sports === 'string' ? (athlete.sports as string).split(',').map((s: string) => s.trim()) : []);
                                                
                                                return sportsArray.map((sport: string) => (
                                                    <span key={sport} style={{
                                                        background: 'var(--bg-main)',
                                                        color: 'var(--text-secondary)',
                                                        padding: '4px 8px',
                                                        borderRadius: '4px',
                                                        fontSize: '11px',
                                                        border: '1px solid var(--border-color)'
                                                    }}>
                                                        {sport}
                                                    </span>
                                                ));
                                            })()}
                                        </div>
                                    </div>
                                ))}
                                {paginatedAthletes.length === 0 && (
                                    <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '40px', color: 'var(--text-secondary)' }}>
                                        Nenhum atleta encontrado com os filtros selecionados.
                                    </div>
                                )}
                            </div>

                            {/* Controles de paginação */}
                            {totalPages > 1 && (
                                <div style={{
                                    display: 'flex',
                                    justifyContent: 'center',
                                    alignItems: 'center',
                                    gap: '8px',
                                    padding: '20px 0',
                                    flexWrap: 'wrap'
                                }}>
                                    {/* Botão Primeira Página */}
                                    <button
                                        onClick={() => setCurrentAthletePage(1)}
                                        disabled={currentAthletePage === 1}
                                        style={{
                                            padding: '8px 12px',
                                            borderRadius: '6px',
                                            border: '1px solid var(--border-color)',
                                            background: currentAthletePage === 1 ? 'var(--bg-hover)' : 'transparent',
                                            color: currentAthletePage === 1 ? 'var(--text-secondary)' : 'var(--text-primary)',
                                            cursor: currentAthletePage === 1 ? 'not-allowed' : 'pointer',
                                            fontSize: '14px',
                                            fontWeight: 600,
                                            transition: 'all 0.2s'
                                        }}
                                    >
                                        ««
                                    </button>

                                    {/* Botão Anterior */}
                                    <button
                                        onClick={() => setCurrentAthletePage(prev => Math.max(1, prev - 1))}
                                        disabled={currentAthletePage === 1}
                                        style={{
                                            padding: '8px 12px',
                                            borderRadius: '6px',
                                            border: '1px solid var(--border-color)',
                                            background: currentAthletePage === 1 ? 'var(--bg-hover)' : 'transparent',
                                            color: currentAthletePage === 1 ? 'var(--text-secondary)' : 'var(--text-primary)',
                                            cursor: currentAthletePage === 1 ? 'not-allowed' : 'pointer',
                                            fontSize: '14px',
                                            fontWeight: 600,
                                            transition: 'all 0.2s'
                                        }}
                                    >
                                        «
                                    </button>

                                    {/* Números de página */}
                                    {(() => {
                                        const pageNumbers = [];
                                        const maxVisible = 5;
                                        let startPage = Math.max(1, currentAthletePage - Math.floor(maxVisible / 2));
                                        let endPage = Math.min(totalPages, startPage + maxVisible - 1);
                                        
                                        if (endPage - startPage < maxVisible - 1) {
                                            startPage = Math.max(1, endPage - maxVisible + 1);
                                        }

                                        for (let i = startPage; i <= endPage; i++) {
                                            pageNumbers.push(
                                                <button
                                                    key={i}
                                                    onClick={() => setCurrentAthletePage(i)}
                                                    style={{
                                                        padding: '8px 12px',
                                                        borderRadius: '6px',
                                                        border: '1px solid var(--border-color)',
                                                        background: currentAthletePage === i ? 'var(--accent-color)' : 'transparent',
                                                        color: currentAthletePage === i ? 'white' : 'var(--text-primary)',
                                                        cursor: 'pointer',
                                                        fontSize: '14px',
                                                        fontWeight: 600,
                                                        minWidth: '40px',
                                                        transition: 'all 0.2s'
                                                    }}
                                                    onMouseOver={e => {
                                                        if (currentAthletePage !== i) {
                                                            e.currentTarget.style.background = 'var(--bg-hover)';
                                                        }
                                                    }}
                                                    onMouseOut={e => {
                                                        if (currentAthletePage !== i) {
                                                            e.currentTarget.style.background = 'transparent';
                                                        }
                                                    }}
                                                >
                                                    {i}
                                                </button>
                                            );
                                        }
                                        return pageNumbers;
                                    })()}

                                    {/* Botão Próxima */}
                                    <button
                                        onClick={() => setCurrentAthletePage(prev => Math.min(totalPages, prev + 1))}
                                        disabled={currentAthletePage === totalPages}
                                        style={{
                                            padding: '8px 12px',
                                            borderRadius: '6px',
                                            border: '1px solid var(--border-color)',
                                            background: currentAthletePage === totalPages ? 'var(--bg-hover)' : 'transparent',
                                            color: currentAthletePage === totalPages ? 'var(--text-secondary)' : 'var(--text-primary)',
                                            cursor: currentAthletePage === totalPages ? 'not-allowed' : 'pointer',
                                            fontSize: '14px',
                                            fontWeight: 600,
                                            transition: 'all 0.2s'
                                        }}
                                    >
                                        »
                                    </button>

                                    {/* Botão Última Página */}
                                    <button
                                        onClick={() => setCurrentAthletePage(totalPages)}
                                        disabled={currentAthletePage === totalPages}
                                        style={{
                                            padding: '8px 12px',
                                            borderRadius: '6px',
                                            border: '1px solid var(--border-color)',
                                            background: currentAthletePage === totalPages ? 'var(--bg-hover)' : 'transparent',
                                            color: currentAthletePage === totalPages ? 'var(--text-secondary)' : 'var(--text-primary)',
                                            cursor: currentAthletePage === totalPages ? 'not-allowed' : 'pointer',
                                            fontSize: '14px',
                                            fontWeight: 600,
                                            transition: 'all 0.2s'
                                        }}
                                    >
                                        »»
                                    </button>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </main>

            <style>{`
                .hover-glow:hover {
                    transform: translateY(-4px);
                    border-color: var(--accent-color);
                    background: var(--bg-hover);
                    box-shadow: 0 10px 30px rgba(227, 6, 19, 0.1);
                }
                
                /* Prevent hyphenation globally */
                * {
                    hyphens: none !important;
                    -webkit-hyphens: none !important;
                    -moz-hyphens: none !important;
                    -ms-hyphens: none !important;
                }
            `}</style>
            {showRanking && <RankingModal onClose={() => setShowRanking(false)} />}
            <ModalDetalhes
                isOpen={!!selectedCourseDetails}
                onClose={() => setSelectedCourseDetails(null)}
                courseData={selectedCourseDetails}
            />
        </div >
    );
};

export default Participants;
