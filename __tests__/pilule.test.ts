import {
  alerteRenouvellement,
  comprimesNonConfirmes,
  conduiteCombinee,
  conduiteProgestative,
  dateAlerteRenouvellement,
  debutPlaquetteSuivante,
  dernierJourPlaquette,
  echeanceMethode,
  estComprimeActif,
  estJourPause,
  joursAvantEcheance,
  nombreActifs,
  nombreComprimes,
  plaquetteCourante,
  positionDuJour,
  type ParametresOubli,
} from '@/domain/pilule';
import type { Methode, Plaquette, Prise } from '@/domain/types';

const p21: Plaquette = { id: 'p1', methodeId: 'm1', format: '21', debut: '2026-12-01' };
const p28: Plaquette = { ...p21, id: 'p2', format: '28' };

describe('plaquette', () => {
  it('formats', () => {
    expect(nombreComprimes('21')).toBe(21);
    expect(nombreComprimes('24+4')).toBe(28);
    expect(nombreActifs('21')).toBe(21);
    expect(nombreActifs('24+4')).toBe(24);
    expect(nombreActifs('28')).toBe(21);
    expect(nombreActifs('28', true)).toBe(28);
    expect(estComprimeActif('28', 22)).toBe(false);
    expect(estComprimeActif('28', 22, true)).toBe(true);
    expect(estComprimeActif('24+4', 24)).toBe(true);
    expect(estComprimeActif('24+4', 25)).toBe(false);
    expect(estComprimeActif('28', 0)).toBe(false);
  });

  it('position et jours de pause', () => {
    expect(positionDuJour(p21, '2026-12-01')).toBe(1);
    expect(positionDuJour(p21, '2026-12-22')).toBe(22);
    expect(estJourPause('21', 22)).toBe(true);
    expect(estJourPause('21', 28)).toBe(true);
    expect(estJourPause('21', 29)).toBe(false);
    expect(estJourPause('28', 22)).toBe(false);
  });

  it('fin, plaquette suivante et renouvellement 7 jours avant la fin', () => {
    expect(dernierJourPlaquette(p21)).toBe('2026-12-21');
    expect(dernierJourPlaquette(p28)).toBe('2026-12-28');
    expect(debutPlaquetteSuivante(p21)).toBe('2026-12-29');
    expect(dateAlerteRenouvellement(p21)).toBe('2026-12-14');
    expect(alerteRenouvellement(p21, '2026-12-13')).toBe(false);
    expect(alerteRenouvellement(p21, '2026-12-14')).toBe(true);
    expect(alerteRenouvellement(p21, '2026-12-21')).toBe(true);
    expect(alerteRenouvellement(p21, '2026-12-22')).toBe(false);
  });

  it('comprimés passés non confirmés', () => {
    const prises: Prise[] = [
      { plaquetteId: 'p1', jour: 1, prisLe: '2026-12-01T20:00' },
      { plaquetteId: 'p1', jour: 2, prisLe: '2026-12-02T20:05' },
      { plaquetteId: 'autre', jour: 3, prisLe: '2026-12-03T20:00' },
    ];
    expect(comprimesNonConfirmes(p21, prises, '2026-12-05')).toEqual([3, 4]);
    expect(comprimesNonConfirmes(p21, prises, '2026-12-30')).toHaveLength(19);
  });

  it('plaquette courante', () => {
    const suivante: Plaquette = { ...p21, id: 'p3', debut: '2026-12-29' };
    const autreMethode: Plaquette = { ...p21, id: 'p4', methodeId: 'm2', debut: '2026-12-20' };
    const liste = [p21, suivante, autreMethode];
    expect(plaquetteCourante(liste, 'm1', '2026-12-25')?.id).toBe('p1');
    expect(plaquetteCourante(liste, 'm1', '2026-12-30')?.id).toBe('p3');
    expect(plaquetteCourante(liste, 'm1', '2026-11-30')).toBeNull();
  });
});

describe('échéance des méthodes', () => {
  const injection: Methode = {
    id: 'm',
    type: 'injection',
    sousType: null,
    debut: '2026-01-31',
    fin: null,
    dureeMois: 3,
  };

  it('date de pose + durée saisie, fin de mois respectée', () => {
    expect(echeanceMethode(injection)).toBe('2026-04-30');
    expect(joursAvantEcheance(injection, '2026-04-23')).toBe(7);
  });

  it('sans durée : pas d’échéance', () => {
    expect(echeanceMethode({ ...injection, dureeMois: null })).toBeNull();
    expect(echeanceMethode({ ...injection, dureeMois: 0 })).toBeNull();
    expect(joursAvantEcheance({ ...injection, dureeMois: null }, '2026-04-23')).toBeNull();
  });
});

describe('conduite en cas d’oubli (seuils passés en paramètres)', () => {
  const params: ParametresOubli = {
    combinee: {
      oubliLegerMaxComprimes: 2,
      oubliLegerMaxComprimesFaibleDose: 1,
      protectionJours: 7,
      derniereSemaineComprimes: 7,
      joursRapportUrgence: 5,
    },
    progestative: { retardHeuresClassique: 3, retardHeuresDesogestrel: 12, protectionJours: 2, joursRapportUrgence: 5 },
  };

  it('combinée : comprimé inactif', () => {
    const c = conduiteCombinee(params.combinee, {
      comprimesOublies: 3,
      position: 26,
      format: '24+4',
      faibleDose: false,
      rapportRecent: true,
    });
    expect(c).toEqual({ messages: ['oubli.combinee.inactif'], protectionJours: null, envisagerUrgence: false });
  });

  it('combinée : oubli léger', () => {
    const c = conduiteCombinee(params.combinee, {
      comprimesOublies: 2,
      position: 5,
      format: '21',
      faibleDose: false,
      rapportRecent: true,
    });
    expect(c.messages).toEqual(['oubli.combinee.leger']);
    expect(c.protectionJours).toBeNull();
  });

  it('combinée : oubli important en semaine 1', () => {
    const c = conduiteCombinee(params.combinee, {
      comprimesOublies: 3,
      position: 5,
      format: '21',
      faibleDose: false,
      rapportRecent: false,
    });
    expect(c).toEqual({ messages: ['oubli.combinee.important'], protectionJours: 7, envisagerUrgence: false });
  });

  it('combinée : faible dose, un seul oubli léger, deux oublis importants', () => {
    const base = { position: 5, format: '21' as const, faibleDose: true, rapportRecent: false };
    expect(conduiteCombinee(params.combinee, { ...base, comprimesOublies: 1 }).messages).toEqual(['oubli.combinee.leger']);
    expect(conduiteCombinee(params.combinee, { ...base, comprimesOublies: 2 }).messages).toEqual(['oubli.combinee.important']);
  });

  it('combinée : la dernière semaine correspond aux 7 derniers comprimés actifs', () => {
    const c = (position: number, format: '21' | '24+4' | '28') =>
      conduiteCombinee(params.combinee, { comprimesOublies: 3, position, format, faibleDose: false, rapportRecent: false })
        .messages.includes('oubli.combinee.derniereSemaine');
    expect([c(14, '21'), c(15, '21'), c(21, '21')]).toEqual([false, true, true]);
    expect([c(14, '28'), c(15, '28')]).toEqual([false, true]);
    expect([c(17, '24+4'), c(18, '24+4'), c(24, '24+4')]).toEqual([false, true, true]);
  });

  it('combinée : oubli important en dernière semaine avec rapport récent', () => {
    const c = conduiteCombinee(params.combinee, {
      comprimesOublies: 3,
      position: 16,
      format: '28',
      faibleDose: false,
      rapportRecent: true,
    });
    expect(c.messages).toEqual(['oubli.combinee.important', 'oubli.combinee.derniereSemaine', 'oubli.urgence']);
    expect(c.envisagerUrgence).toBe(true);
  });

  it('progestative : seuil classique 3 h', () => {
    const base = { sousType: 'classique' as const, rapportRecent: false };
    expect(conduiteProgestative(params.progestative, { ...base, retardHeures: 2.9 }).messages).toEqual([
      'oubli.progestative.dansDelai',
    ]);
    expect(conduiteProgestative(params.progestative, { ...base, retardHeures: 3 })).toEqual({
      messages: ['oubli.progestative.retard'],
      protectionJours: 2,
      envisagerUrgence: false,
    });
  });

  it('progestative : seuil désogestrel 12 h', () => {
    const base = { sousType: 'desogestrel' as const, rapportRecent: true };
    expect(conduiteProgestative(params.progestative, { ...base, retardHeures: 11 }).messages).toEqual([
      'oubli.progestative.dansDelai',
    ]);
    expect(conduiteProgestative(params.progestative, { ...base, retardHeures: 12 }).messages).toEqual([
      'oubli.progestative.retard',
      'oubli.urgence',
    ]);
  });
});
