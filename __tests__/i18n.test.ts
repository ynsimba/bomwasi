import fr from '@/i18n/fr.json';
import ln from '@/i18n/ln.json';
import { estLangue, langueAppareil } from '@/i18n';

type Arbre = { [cle: string]: Arbre | string | string[] };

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

describe('traductions', () => {
  const clesFr = feuilles(fr as Arbre);
  const clesLn = feuilles(ln as Arbre);

  it('fr.json et ln.json ont exactement les mêmes clés', () => {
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

  it('reconnaît les langues prises en charge', () => {
    expect(estLangue('fr')).toBe(true);
    expect(estLangue('ln')).toBe(true);
    expect(estLangue('en')).toBe(false);
    expect(estLangue(42)).toBe(false);
    expect(['fr', 'ln']).toContain(langueAppareil());
  });
});
