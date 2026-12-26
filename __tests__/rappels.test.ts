import en from '@/i18n/en.json';
import fr from '@/i18n/fr.json';
import ln from '@/i18n/ln.json';
import i18n from '@/i18n';
import { formatHeure } from '@/ui/formatDate';
import {
  PLAFOND_NOTIFICATIONS,
  planifierRappels,
  positionPrevue,
  prochainRappel,
  type EntreePlanification,
  type RappelPonctuel,
  type ReglagesRappels,
} from '@/domain/rappels';
import type { Methode, Plaquette } from '@/domain/types';

const reglages: ReglagesRappels = {
  quotidienActif: true,
  heure: '20:00',
  relances: true,
  renouvellement: true,
  echeance: true,
};
const maintenant = new Date(2026, 11, 10, 8, 0);
const base: EntreePlanification = {
  reglages,
  maintenant,
  plaquette: null,
  prises: [],
  methodeAEcheance: null,
  ponctuels: [],
};
const p21: Plaquette = { id: 'p1', methodeId: 'm1', format: '21', debut: '2026-12-01' };

describe('textes des notifications', () => {
  // Mots interdits (SPEC §2.3) et leurs équivalents lingala et anglais courants.
  const interdits = [
    'règle',
    'regle',
    'pilule',
    'comprimé',
    'rapport',
    'fertil',
    'grossesse',
    'enceinte',
    'ovulation',
    'contracep',
    'sang',
    'zemi',
    'pilile',
    'kobota',
    'makila',
    'mokɔlɔ ya sánzá',
    'period',
    'pill',
    'tablet',
    'intercourse',
    'sex',
    'fertil',
    'pregnan',
    'blood',
    'menstru',
  ];
  const textes = [...Object.values(fr.notifications), ...Object.values(ln.notifications), ...Object.values(en.notifications)];

  it.each(textes)('« %s » ne contient aucun mot sensible', (texte) => {
    const bas = texte.toLowerCase();
    for (const mot of interdits) expect(bas).not.toContain(mot);
  });

  it('variantes sans le nom de l’application', () => {
    expect(fr.notifications.rappelHeureSansNom).not.toContain('Bomwasi');
    expect(ln.notifications.petitPointSansNom).not.toContain('Bomwasi');
    expect(en.notifications.rappelHeureSansNom).not.toContain('Bomwasi');
  });

  it('heure lisible dans chaque langue', () => {
    const [tFr, tLn, tEn] = (['fr', 'ln', 'en'] as const).map((l) => i18n.getFixedT(l));
    expect(formatHeure(tFr!, '20:00')).toBe('20 h');
    expect(formatHeure(tFr!, '07:30')).toBe('7 h 30');
    expect(formatHeure(tLn!, '07:30')).toBe('7 h 30');
    expect(formatHeure(tEn!, '20:00')).toBe('20:00');
    expect(formatHeure(tEn!, '07:30')).toBe('7:30');
    expect(formatHeure(tFr!, '7h')).toBe('7h');
  });
});

describe('planification', () => {
  it('rappel quotidien et deux relances sur 14 jours', () => {
    const plan = planifierRappels(base);
    expect(plan).toHaveLength(42);
    expect(plan[0]).toEqual({
      id: 'quotidien-2026-12-10',
      quand: new Date(2026, 11, 10, 20, 0),
      nature: 'quotidien',
      cle: 'rappelHeure',
      variables: { heure: '20:00' },
    });
    expect(plan[1]?.quand).toEqual(new Date(2026, 11, 10, 20, 30));
    expect(plan[2]?.quand).toEqual(new Date(2026, 11, 10, 22, 0));
    expect(plan[2]?.cle).toBe('petitPoint');
    expect(prochainRappel(plan)?.id).toBe('quotidien-2026-12-10');
  });

  it('sans relances', () => {
    expect(planifierRappels({ ...base, reglages: { ...reglages, relances: false } })).toHaveLength(14);
  });

  it('rappel désactivé ou heure invalide : rien', () => {
    expect(planifierRappels({ ...base, reglages: { ...reglages, quotidienActif: false } })).toEqual([]);
    expect(planifierRappels({ ...base, reglages: { ...reglages, heure: '99:99' } })).toEqual([]);
    expect(prochainRappel([])).toBeNull();
  });

  it('les rappels passés ne sont pas programmés', () => {
    const tard = planifierRappels({ ...base, maintenant: new Date(2026, 11, 10, 21, 0) });
    expect(tard[0]?.id).toBe('relance120-2026-12-10');
  });

  it('plaquette de 21 : pas de rappel les jours de pause ni après une prise confirmée', () => {
    const plan = planifierRappels({
      ...base,
      plaquette: p21,
      prises: [{ plaquetteId: 'p1', jour: 10, prisLe: '2026-12-10T07:55' }],
      reglages: { ...reglages, renouvellement: false },
    });
    const ids = plan.filter((r) => r.nature === 'quotidien').map((r) => r.id);
    expect(ids).not.toContain('quotidien-2026-12-10');
    expect(ids).not.toContain('quotidien-2026-12-22');
    expect(ids).not.toContain('quotidien-2026-12-23');
    expect(ids).toHaveLength(11);
  });

  it('plaquette pas encore commencée et plaquette suivante', () => {
    const future: Plaquette = { ...p21, debut: '2026-12-15' };
    const plan = planifierRappels({ ...base, plaquette: future, reglages: { ...reglages, renouvellement: false } });
    expect(plan[0]?.id).toBe('quotidien-2026-12-15');

    const ancienne: Plaquette = { id: 'p0', methodeId: 'm1', format: '28', debut: '2026-11-20' };
    const avecPrise = planifierRappels({
      ...base,
      plaquette: ancienne,
      prises: [{ plaquetteId: 'p0', jour: 1, prisLe: '2026-11-20T20:00' }],
      reglages: { ...reglages, renouvellement: false },
    });
    // Le 18 décembre ouvre la plaquette suivante : la prise de novembre ne compte pas.
    expect(avecPrise.map((r) => r.id)).toContain('quotidien-2026-12-18');
  });

  it('position prévue au-delà de la plaquette', () => {
    const p28: Plaquette = { ...p21, format: '28', debut: '2026-11-01' };
    expect(positionPrevue(p28, '2026-12-10')).toBe(12);
    expect(positionPrevue(p21, '2026-11-30')).toBeNull();
  });

  it('renouvellement 7 jours avant la fin, à l’heure du rappel', () => {
    const plan = planifierRappels({ ...base, plaquette: p21 });
    const r = plan.find((x) => x.nature === 'renouvellement');
    expect(r?.quand).toEqual(new Date(2026, 11, 14, 20, 0));
    const passe = planifierRappels({ ...base, plaquette: { ...p21, debut: '2026-11-01' } });
    expect(passe.find((x) => x.nature === 'renouvellement')).toBeUndefined();
    const sansHeure = planifierRappels({
      ...base,
      plaquette: p21,
      reglages: { ...reglages, quotidienActif: false, heure: '' },
    });
    expect(sansHeure).toEqual([expect.objectContaining({ quand: new Date(2026, 11, 14, 9, 0) })]);
  });

  it('échéance d’une méthode : 7 jours avant et le jour même', () => {
    const injection: Methode = {
      id: 'm2',
      type: 'injection',
      sousType: null,
      debut: '2026-10-01',
      fin: null,
      dureeMois: 3,
    };
    const plan = planifierRappels({
      ...base,
      reglages: { ...reglages, quotidienActif: false },
      methodeAEcheance: injection,
    });
    expect(plan.map((r) => [r.id, r.quand])).toEqual([
      ['echeance-j7-m2', new Date(2026, 11, 25, 9, 0)],
      ['echeance-j0-m2', new Date(2027, 0, 1, 9, 0)],
    ]);
    const sansDuree = planifierRappels({
      ...base,
      reglages: { ...reglages, quotidienActif: false },
      methodeAEcheance: { ...injection, dureeMois: null },
    });
    expect(sansDuree).toEqual([]);
  });

  it('plafond respecté, rappels d’urgence conservés en priorité', () => {
    const ponctuels: RappelPonctuel[] = Array.from({ length: 20 }, (_, i) => ({
      id: `urgence-${i}`,
      quand: new Date(2026, 11, 30, 10, i),
      type: i === 19 ? 'test' : 'point',
    }));
    const plan = planifierRappels({ ...base, plaquette: null, ponctuels });
    expect(plan).toHaveLength(PLAFOND_NOTIFICATIONS);
    expect(plan.filter((r) => r.nature === 'urgence')).toHaveLength(19);
    expect(plan.filter((r) => r.nature === 'test')).toHaveLength(1);
    const tri = [...plan].sort((a, b) => a.quand.getTime() - b.quand.getTime());
    expect(plan).toEqual(tri);
  });
});
