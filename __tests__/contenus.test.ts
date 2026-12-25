import { spawnSync } from 'node:child_process';
import { join } from 'node:path';

import {
  seuilsOubli,
  texteContenu,
  trouverContenu,
  verifierContenus,
  type Contenu,
} from '@/domain/contenus';
import { contenusMedicaux, fichiersContenus, idsTextesMedicaux, paragrapheMedical, seuils } from '@/features/contraception/contenus';

const meta = {
  langue: 'fr',
  source: 'OMS',
  url_source: 'https://www.who.int/x',
  version: 1,
  statut: 'brouillon',
  valide_par: '',
  valide_le: '',
} as const;

describe('schéma des contenus médicaux', () => {
  it('accepte un brouillon et un contenu validé cohérents', () => {
    const r = verifierContenus([
      {
        nom: 'a.json',
        donnees: [
          { id: 'a.texte', texte: 'Bonjour', ...meta },
          { id: 'a.texte', texte: 'Mbote', ...meta, langue: 'ln', statut: 'valide', valide_par: 'Dr X', valide_le: '2027-01-10' },
          { id: 'a.valeurs', valeurs: { n: 2 }, ...meta },
        ],
      },
    ]);
    expect(r.erreurs).toEqual([]);
    expect(r.contenus).toHaveLength(3);
    expect(r.brouillons).toEqual(['a.texte (fr)', 'a.valeurs (fr)']);
  });

  it('refuse un contenu « valide » sans validatrice, un brouillon prérempli, une URL non https, un doublon', () => {
    const r = verifierContenus([
      { nom: 'a.json', donnees: [{ id: 'x', texte: 'a', ...meta, statut: 'valide' }] },
      { nom: 'b.json', donnees: [{ id: 'y', texte: 'a', ...meta, valide_par: 'moi' }] },
      { nom: 'c.json', donnees: [{ id: 'z', texte: 'a', ...meta, url_source: 'http://who.int' }] },
      { nom: 'd.json', donnees: [{ id: 'w', texte: 'a', ...meta }, { id: 'w', texte: 'b', ...meta }] },
      { nom: 'e.json', donnees: null },
      { nom: 'f.json', donnees: [{ id: 'v', texte: 'a', ...meta, champ: 1 }] },
    ]);
    expect(r.erreurs.map((e) => e.split(' : ')[0])).toEqual(['a.json', 'b.json', 'c.json', 'd.json', 'e.json', 'f.json']);
    expect(r.erreurs.find((e) => e.startsWith('e.json'))).toContain('(racine)');
  });

  it('repli sur le français et remplacement des variables', () => {
    const contenus: Contenu[] = [
      { id: 't', texte: 'Pendant {{jours}} jours, {{inconnu}}.', ...meta },
      { id: 'v', valeurs: { a: 1 }, ...meta },
    ];
    expect(texteContenu(contenus, 't', 'ln', { jours: 7 })).toEqual({
      texte: 'Pendant 7 jours, {{inconnu}}.',
      statut: 'brouillon',
      repli: true,
    });
    expect(texteContenu(contenus, 't', 'fr')?.repli).toBe(false);
    expect(texteContenu(contenus, 'v', 'fr')).toBeNull();
    expect(texteContenu(contenus, 'absent', 'fr')).toBeNull();
    expect(trouverContenu(contenus, 'absent', 'ln')).toBeNull();
  });

  it('seuils d’oubli lus dans le contenu, refusés s’ils sont incomplets', () => {
    expect(seuilsOubli([])).toBeNull();
    const combinee = {
      id: 'seuils.oubli.combinee',
      valeurs: {
        oubliLegerMaxComprimes: 2,
        oubliLegerMaxComprimesFaibleDose: 1,
        protectionJours: 7,
        derniereSemaineComprimes: 7,
        joursRapportUrgence: 5,
      },
      ...meta,
    };
    const progestative = {
      id: 'seuils.oubli.progestative',
      valeurs: { retardHeuresClassique: 3, retardHeuresDesogestrel: 12, protectionJours: 2, joursRapportUrgence: 5 },
      ...meta,
    };
    expect(seuilsOubli([combinee, progestative])?.statut).toBe('brouillon');
    const valides = [combinee, progestative].map((c) => ({ ...c, statut: 'valide' as const, valide_par: 'Dr X', valide_le: '2027-01-01' }));
    expect(seuilsOubli(valides)?.statut).toBe('valide');
    expect(seuilsOubli([{ ...combinee, valeurs: { protectionJours: 7 } }, progestative])).toBeNull();
    expect(seuilsOubli([{ ...combinee, valeurs: undefined, texte: 'x' } as unknown as Contenu, progestative])).toBeNull();
  });
});

describe('contenus embarqués', () => {
  it('sont tous valides au sens du schéma et couvrent chaque texte affiché', () => {
    expect(verifierContenus(fichiersContenus).erreurs).toEqual([]);
    for (const id of idsTextesMedicaux) {
      expect(paragrapheMedical(id, 'fr').texte.length).toBeGreaterThan(0);
    }
    expect(seuils?.parametres.combinee.protectionJours).toBe(7);
    expect(seuils?.parametres.progestative.retardHeuresDesogestrel).toBe(12);
  });

  it('citent une source https et ne sont jamais présentés comme validés sans validatrice', () => {
    for (const c of contenusMedicaux) {
      expect(c.url_source.startsWith('https://')).toBe(true);
      if (c.statut === 'valide') expect(c.valide_par).not.toBe('');
    }
  });

  it('aucune promesse contraceptive dans les textes', () => {
    const textes = contenusMedicaux.map((c) => ('texte' in c ? c.texte.toLowerCase() : ''));
    for (const t of textes) {
      expect(t).not.toMatch(/sans risque|aucun risque|100 %/);
    }
  });
});

describe('scripts/verifier-contenus.ts', () => {
  const lancer = (...args: string[]) =>
    spawnSync(process.execPath, ['--disable-warning=MODULE_TYPELESS_PACKAGE_JSON', join(__dirname, '..', 'scripts', 'verifier-contenus.ts'), ...args], {
      encoding: 'utf8',
    });

  it('passe en développement et bloque la production tant qu’un contenu est en brouillon', () => {
    const dev = lancer();
    expect(dev.status).toBe(0);
    const prod = lancer('--production');
    expect(prod.status).toBe(1);
    expect(prod.stderr).toContain('Build de production refusé');
  });
});
