import en from '@/i18n/en.json';
import fr from '@/i18n/fr.json';
import ln from '@/i18n/ln.json';
import { estLangue, langueAppareil } from '@/i18n';
import { COLONNES_RELECTURE, aplatir, appliquerRelecture, lireCsv, relectureVersCsv, variables, type Arbre } from '@/domain/relecture';

function feuilles(arbre: Arbre, prefixe = ''): Map<string, string | string[]> {
  const resultat = new Map<string, string | string[]>();
  for (const [cle, valeur] of Object.entries(arbre)) {
    const chemin = prefixe ? `${prefixe}.${cle}` : cle;
    if (typeof valeur === 'string' || Array.isArray(valeur)) {
      resultat.set(chemin, valeur);
    } else {
      for (const [c, v] of feuilles(valeur, chemin)) resultat.set(c, v);
    }
  }
  return resultat;
}

describe.each([
  ['ln', ln],
  ['en', en],
])('traductions : %s.json face à fr.json', (_nom, traduction) => {
  const clesFr = feuilles(fr as Arbre);
  const clesLn = feuilles(traduction as Arbre);

  it('exactement les mêmes clés', () => {
    expect([...clesLn.keys()].sort()).toEqual([...clesFr.keys()].sort());
  });

  it('aucune valeur vide, et des listes de même longueur', () => {
    for (const [cle, valeurFr] of clesFr) {
      const valeurLn = clesLn.get(cle);
      if (Array.isArray(valeurFr)) {
        expect(Array.isArray(valeurLn)).toBe(true);
        expect((valeurLn as string[]).length).toBe(valeurFr.length);
        expect([...valeurFr, ...(valeurLn as string[])].every((v) => v.trim().length > 0)).toBe(true);
      } else {
        expect(valeurFr.trim().length).toBeGreaterThan(0);
        expect(typeof valeurLn === 'string' && valeurLn.trim().length > 0).toBe(true);
      }
    }
  });

  it('les variables d’interpolation sont les mêmes dans les deux langues', () => {
    const variables = (v: string) => [...v.matchAll(/{{(\w+)}}/g)].map((m) => m[1]).sort();
    for (const [cle, valeurFr] of clesFr) {
      if (typeof valeurFr === 'string') {
        expect([cle, variables(clesLn.get(cle) as string)]).toEqual([cle, variables(valeurFr)]);
      }
    }
  });
});

describe('langues', () => {
  it('les noms, codes et salutations des langues sont les mêmes partout', () => {
    for (const t of [ln, en]) {
      expect(t.langue.fr).toBe(fr.langue.fr);
      expect(t.langue.ln).toBe(fr.langue.ln);
      expect(t.langue.en).toBe(fr.langue.en);
      expect(t.langue.codes).toEqual(fr.langue.codes);
      expect(t.langue.salutations).toEqual(fr.langue.salutations);
    }
  });

  it('reconnaît les langues prises en charge', () => {
    expect(estLangue('fr')).toBe(true);
    expect(estLangue('ln')).toBe(true);
    expect(estLangue('en')).toBe(true);
    expect(estLangue('es')).toBe(false);
    expect(estLangue(42)).toBe(false);
    expect(['fr', 'ln', 'en']).toContain(langueAppareil());
  });

  it('suit la langue de l’appareil si Bomwasi la parle, sinon le français', () => {
    const localisation = jest.requireMock<{ getLocales: () => { languageCode: string | null }[] }>('expo-localization');
    const avant = localisation.getLocales;
    try {
      for (const [code, attendu] of [['en', 'en'], ['ln', 'ln'], ['fr', 'fr'], ['es', 'fr'], [null, 'fr']] as const) {
        localisation.getLocales = () => [{ languageCode: code }];
        expect(langueAppareil()).toBe(attendu);
      }
    } finally {
      localisation.getLocales = avant;
    }
  });
});

describe('relecture du lingala', () => {
  const frMini: Arbre = { a: { b: 'Bonjour {{nom}}', c: '=1+1' }, liste: ['un', 'deux'] };
  const lnMini: Arbre = { a: { b: 'Mbote {{nom}}', c: '=1+1' }, liste: ['moko', 'mibale'] };

  it('aplatit les objets imbriqués et les listes', () => {
    expect([...aplatir(frMini)]).toEqual([
      ['a.b', 'Bonjour {{nom}}'],
      ['a.c', '=1+1'],
      ['liste#0', 'un'],
      ['liste#1', 'deux'],
    ]);
    expect(variables('{{b}} et {{ a }}')).toEqual(['a', 'b']);
  });

  it('exporte une ligne par texte français, colonne corrigée vide', () => {
    const lignes = lireCsv(relectureVersCsv(frMini, lnMini));
    expect(lignes[0]).toEqual([...COLONNES_RELECTURE]);
    expect(lignes[1]).toEqual(['a.b', 'Bonjour {{nom}}', 'Mbote {{nom}}', '', '']);
    expect(lignes).toHaveLength(5);
  });

  it('le fichier réel couvre toutes les clés', () => {
    const lignes = lireCsv(relectureVersCsv(fr as Arbre, ln as Arbre));
    expect(lignes.length - 1).toBe(aplatir(fr as Arbre).size);
    expect(lignes.slice(1).every((l) => l.length === COLONNES_RELECTURE.length && l[2] !== '')).toBe(true);
  });

  it('lit BOM, CRLF, LF, guillemets doublés et sauts de ligne entre guillemets', () => {
    expect(lireCsv('\uFEFFx,y\r\n"a ""b""","c\nd"\ne,')).toEqual([
      ['x', 'y'],
      ['a "b"', 'c\nd'],
      ['e', ''],
    ]);
    expect(lireCsv('')).toEqual([]);
  });

  it('applique les corrections sans toucher aux arbres reçus', () => {
    const csv = [
      'cle,francais,lingala_brouillon,lingala_corrige,remarque',
      'a.b,,,"Mbote na yo {{nom}}",',
      'liste#1,,,mibale ,',
      "a.c,,,'=1+1,",
      'a.b,,,,',
      'inconnue,,,x,',
      'a.b,,,Mbote {{prenom}},',
    ].join('\n');
    const avant = JSON.stringify(lnMini);
    const r = appliquerRelecture(frMini, lnMini, csv);
    expect(r.modifiees).toEqual(['a.b']);
    expect(r.inconnues).toEqual(['inconnue']);
    expect(r.erreurs).toEqual([{ cle: 'a.b', raison: 'variables' }]);
    expect(r.ln).toEqual({ a: { b: 'Mbote na yo {{nom}}', c: '=1+1' }, liste: ['moko', 'mibale'] });
    expect(JSON.stringify(lnMini)).toBe(avant);

    const liste = appliquerRelecture(frMini, lnMini, 'cle,lingala_corrige\nliste#0,moko moko\n');
    expect(liste.ln.liste).toEqual(['moko moko', 'mibale']);
  });

  it('refuse un fichier sans les colonnes attendues', () => {
    const r = appliquerRelecture(frMini, lnMini, 'x,y\n1,2\n');
    expect(r.erreurs).toEqual([{ cle: '', raison: 'entete' }]);
    expect(r.ln).toBe(lnMini);
    expect(appliquerRelecture(frMini, lnMini, '').erreurs).toHaveLength(1);
  });

  it('un aller-retour sans correction ne change rien', () => {
    const r = appliquerRelecture(fr as Arbre, ln as Arbre, relectureVersCsv(fr as Arbre, ln as Arbre));
    expect(r).toEqual({ ln, modifiees: [], inconnues: [], erreurs: [] });
  });
});
