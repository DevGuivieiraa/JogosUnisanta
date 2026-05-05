import { createClient } from '@supabase/supabase-js';
import { readFileSync } from 'fs';

// Ler .env manualmente
const envContent = readFileSync('.env', 'utf-8');
const envVars = {};
envContent.split('\n').forEach(line => {
    const [key, ...valueParts] = line.split('=');
    if (key && valueParts.length) {
        envVars[key.trim()] = valueParts.join('=').trim();
    }
});

const supabaseUrl = envVars.VITE_SUPABASE_URL;
const supabaseKey = envVars.VITE_SUPABASE_ANON_KEY;

const supabase = createClient(supabaseUrl, supabaseKey);

async function checkMatches() {
    console.log('🔍 Verificando partidas no banco de dados...\n');
    
    const { data: matches, error } = await supabase
        .from('matches')
        .select('id, date, time, status, sport, team_a_name, team_b_name')
        .order('date', { ascending: true })
        .limit(50);
    
    if (error) {
        console.error('❌ Erro ao buscar partidas:', error);
        return;
    }
    
    if (!matches || matches.length === 0) {
        console.log('⚠️  Nenhuma partida encontrada no banco de dados');
        return;
    }
    
    console.log(`✅ Total de partidas encontradas: ${matches.length}\n`);
    
    // Agrupar por status
    const byStatus = matches.reduce((acc, m) => {
        acc[m.status] = (acc[m.status] || 0) + 1;
        return acc;
    }, {});
    
    console.log('📊 Partidas por status:');
    Object.entries(byStatus).forEach(([status, count]) => {
        console.log(`   ${status}: ${count}`);
    });
    
    // Agrupar por esporte
    const bySport = matches.reduce((acc, m) => {
        acc[m.sport] = (acc[m.sport] || 0) + 1;
        return acc;
    }, {});
    
    console.log('\n🏀 Partidas por esporte:');
    Object.entries(bySport).forEach(([sport, count]) => {
        console.log(`   ${sport}: ${count}`);
    });
    
    console.log('\n📅 Primeiras 10 partidas:');
    matches.slice(0, 10).forEach((m, i) => {
        console.log(`\n${i + 1}. ${m.team_a_name} vs ${m.team_b_name}`);
        console.log(`   Data: ${m.date} | Hora: ${m.time}`);
        console.log(`   Status: ${m.status} | Esporte: ${m.sport}`);
    });
    
    // Verificar data de hoje
    const today = new Date();
    const offset = today.getTimezoneOffset();
    const todayLocal = new Date(today.getTime() - (offset * 60 * 1000));
    const todayStr = todayLocal.toISOString().split('T')[0];
    
    console.log(`\n🗓️  Data de hoje (formato ISO): ${todayStr}`);
    
    // Normalizar datas
    const normalizeDate = (dateStr) => {
        if (!dateStr) return '';
        if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;
        if (/^\d{2}\/\d{2}\/\d{4}$/.test(dateStr)) {
            const [day, month, year] = dateStr.split('/');
            return `${year}-${month}-${day}`;
        }
        return dateStr;
    };
    
    const todayMatches = matches.filter(m => normalizeDate(m.date) === todayStr);
    console.log(`\n✅ Partidas de hoje (após normalização): ${todayMatches.length}`);
    
    if (todayMatches.length > 0) {
        todayMatches.forEach(m => {
            console.log(`   - ${m.team_a_name} vs ${m.team_b_name} (${m.status}) - ${m.sport}`);
        });
    }
    
    // Verificar esportes excluídos
    const EXCLUDED_SPORTS = ['Xadrez', 'Natação'];
    const todayMatchesFiltered = todayMatches.filter(m => !EXCLUDED_SPORTS.includes(m.sport));
    console.log(`\n✅ Partidas de hoje (sem esportes excluídos): ${todayMatchesFiltered.length}`);
}

checkMatches().catch(console.error);
