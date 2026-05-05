const normalizeDate = (dateStr) => {
    if (!dateStr) return '';
    
    // Se já está no formato ISO (YYYY-MM-DD)
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
        return dateStr;
    }
    
    // Se está no formato DD/MM/YYYY
    if (/^\d{2}\/\d{2}\/\d{4}$/.test(dateStr)) {
        const [day, month, year] = dateStr.split('/');
        return `${year}-${month}-${day}`;
    }
    
    return dateStr;
};

console.log('Teste 1 (DD/MM/YYYY):', normalizeDate('05/05/2026'));
console.log('Teste 2 (YYYY-MM-DD):', normalizeDate('2026-05-05'));
console.log('Comparação:', normalizeDate('05/05/2026') === '2026-05-05');
