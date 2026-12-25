import { champCsv, journalVersCsv, nomFichierExport } from '@/domain/export';

describe('export CSV', () => {
  it('échappe les champs et neutralise les formules de tableur', () => {
    expect(champCsv(null)).toBe('');
    expect(champCsv(3)).toBe('3');
    expect(champCsv('simple')).toBe('simple');
    expect(champCsv('a, "b"')).toBe('"a, ""b"""');
    expect(champCsv('ligne\nsuivante')).toBe('"ligne\nsuivante"');
    expect(champCsv('=SOMME(A1)')).toBe("'=SOMME(A1)");
    expect(champCsv('-2')).toBe("'-2");
  });

  it('une ligne par jour, triée par date, symptômes séparés par « ; »', () => {
    const csv = journalVersCsv([
      { date: '2026-12-10', flux: 'moyen', douleur: 2, humeur: null, symptomes: ['crampes', 'fatigue'], note: 'ok, bien' },
      { date: '2026-12-01', flux: null, douleur: null, humeur: 'calme', symptomes: [], note: null },
    ]);
    expect(csv).toBe(
      'date,flux,douleur,humeur,symptomes,note\r\n' +
        '2026-12-01,,,calme,,\r\n' +
        '2026-12-10,moyen,2,,crampes;fatigue,"ok, bien"\r\n',
    );
    expect(journalVersCsv([])).toBe('date,flux,douleur,humeur,symptomes,note\r\n');
  });

  it('nom de fichier daté', () => {
    expect(nomFichierExport('json', '2026-12-14')).toBe('bomwasi-export-2026-12-14.json');
  });
});
