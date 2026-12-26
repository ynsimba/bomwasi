/**
 * Points de la définition de « terminé » (SPEC §12) qui n'avaient pas encore leur test :
 * aucun appel réseau, cycles irréguliers, données vides. Le changement de fuseau est dans fuseau.test.ts.
 */
import fs from 'fs';
import path from 'path';

import type { Base } from '@/data/base';
import { creerCoffreMemoire } from '@/data/coffre-type';
import { DepotMemoire } from '@/data/depot-memoire';
import { ouvrirBase } from '@/data/ouvrir';
import { cyclesComplets, episodesRegles, natureJour, predire, proposerTestApresRetard } from '@/domain/cycle';
import { ajouterJours, ecartJours, type DateCivile } from '@/domain/dates';
import { journalVersCsv } from '@/domain/export';
import { grouperParMois } from '@/domain/rapports';
import { planifierRappels, prochainRappel } from '@/domain/rappels';
import { calculerTendances } from '@/domain/tendances';
import type { Flux } from '@/domain/types';
import { urgenceEnCours } from '@/domain/urgence';
import { sourcesContenus } from '@/features/contraception/contenus';
import { useSession } from '@/features/session/session';

jest.mock('@/data/ouvrir', () => ({ ouvrirBase: jest.fn(), effacerBase: jest.fn() }));

const racine = path.resolve(__dirname, '..');

function fichiers(dossier: string): string[] {
  return fs.readdirSync(path.join(racine, dossier), { withFileTypes: true }).flatMap((e) => {
    const relatif = path.join(dossier, e.name);
    if (e.isDirectory()) return fichiers(relatif);
    return /\.(ts|tsx)$/.test(e.name) ? [relatif] : [];
  });
}

const regles = (debuts: DateCivile[], duree = 4) =>
  debuts.flatMap((d) => Array.from({ length: duree }, (_, i) => ({ date: ajouterJours(d, i), flux: 'moyen' as Flux })));

describe('aucun appel réseau contenant une donnée de santé', () => {
  const sources = [...fichiers('app'), ...fichiers('src')];

  it('aucune API réseau dans le code de l’application', () => {
    const interdits = [
      /\bfetch\s*\(/,
      /XMLHttpRequest/,
      /\bWebSocket\b/,
      /EventSource/,
      /sendBeacon/,
      /\baxios\b/,
      /uploadAsync|createUploadTask|downloadAsync/,
      /get(Expo|Device)PushTokenAsync/,
    ];
    const trouves = sources.flatMap((f) => {
      const texte = fs.readFileSync(path.join(racine, f), 'utf8');
      return interdits.filter((r) => r.test(texte)).map((r) => `${f} : ${r}`);
    });
    expect(trouves).toEqual([]);
  });

  it('seules les pages des sources (statiques, https, sans paramètre) peuvent s’ouvrir dans le navigateur', () => {
    const ouvertures = sources.filter((f) => /openURL\s*\(/.test(fs.readFileSync(path.join(racine, f), 'utf8')));
    expect(ouvertures).toEqual([path.join('app', 'a-propos.tsx')]);
    for (const s of sourcesContenus()) {
      const url = new URL(s.url);
      expect(url.protocol).toBe('https:');
      expect(url.search).toBe('');
    }
  });

  it('aucun outil d’analyse, de publicité ou de suivi dans les dépendances', () => {
    const { dependencies } = JSON.parse(fs.readFileSync(path.join(racine, 'package.json'), 'utf8')) as {
      dependencies: Record<string, string>;
    };
    const suivi =
      /analytics|sentry|crashlytics|firebase|amplitude|mixpanel|segment|bugsnag|datadog|posthog|appsflyer|adjust|onesignal|expo-updates|expo-insights|admob|facebook/i;
    expect(Object.keys(dependencies).filter((d) => suivi.test(d))).toEqual([]);
  });

  it('un parcours complet (journal, rapport, export) ne fait aucune requête', async () => {
    const fetchEspion = jest.fn();
    const xhrEspion = jest.fn();
    const avant = { fetch: global.fetch, xhr: global.XMLHttpRequest };
    global.fetch = fetchEspion as unknown as typeof fetch;
    global.XMLHttpRequest = xhrEspion as unknown as typeof XMLHttpRequest;
    try {
      const base: Base = {
        depot: new DepotMemoire(),
        coffre: creerCoffreMemoire(),
        persistante: false,
        effacerTout: jest.fn(async () => undefined),
      };
      (ouvrirBase as jest.Mock).mockResolvedValue(base);
      await useSession.getState().demarrer();
      await useSession.getState().ecrire(async (d) => {
        await d.enregistrerJour({ date: '2026-12-01', flux: 'abondant', douleur: 2, humeur: null, symptomes: ['crampes'], note: 'privé' });
        await d.enregistrerRapport(
          { id: 'r1', date: '2026-12-02', heure: '22:00', raison: 'preservatif', priseUrgence: null, protege: false, partenaire: 'Jean' },
          [],
        );
      });
      const exporte = await base.depot.exporter();
      expect(exporte.rapports).toHaveLength(1);
      expect(fetchEspion).not.toHaveBeenCalled();
      expect(xhrEspion).not.toHaveBeenCalled();
    } finally {
      global.fetch = avant.fetch;
      global.XMLHttpRequest = avant.xhr;
    }
  });
});

describe('mouvement réduit', () => {
  it('toute animation d’entrée passe par useEntree (aucune en mouvement réduit, D72)', () => {
    const fautifs = [...fichiers('app'), ...fichiers('src')].flatMap((f) =>
      fs
        .readFileSync(path.join(racine, f), 'utf8')
        .split('\n')
        .map((ligne, i) => (/entering=\{/.test(ligne) && !/entering=\{siMouvement\(/.test(ligne) ? `${f}:${i + 1}` : null))
        .filter((x): x is string => x !== null),
    );
    expect(fautifs).toEqual([]);
  });
});

describe('cycles irréguliers', () => {
  // Durées 24, 38, 29, 43, 26 jours.
  const debuts = ['2026-06-01', '2026-06-25', '2026-08-02', '2026-08-31', '2026-10-13', '2026-11-08'];
  const p = predire({ jours: regles(debuts), aujourdhui: '2026-11-20' })!;

  it('donne toujours une fourchette, jamais une date unique, avec une confiance qui n’est pas « bonne »', () => {
    expect(p).not.toBeNull();
    expect(p.confiance).not.toBe('bonne');
    expect(ecartJours(p.prochainesRegles.debut, p.prochainesRegles.fin)).toBeGreaterThanOrEqual(6);
    expect(p.marge).toBeGreaterThan(2);
  });

  it('les cycles atypiques (moins de 21 ou plus de 45 jours) sont signalés', () => {
    const cycles = cyclesComplets(episodesRegles(regles(['2026-01-01', '2026-01-16', '2026-03-20', '2026-04-18'])));
    expect(cycles.map((c) => [c.duree, c.atypique])).toEqual([
      [15, true],
      [63, true],
      [29, false],
    ]);
  });

  it('les tendances restent calculables avec des cycles irréguliers', () => {
    const t = calculerTendances(cyclesComplets(episodesRegles(regles(debuts))), [])!;
    expect(t).not.toBeNull();
    expect(t.dureeMediane).toBe(29);
  });
});

describe('données vides', () => {
  it('aucune prédiction, aucun jour estimé, aucun test proposé', () => {
    const p = predire({ jours: [], aujourdhui: '2026-12-10' });
    expect(p).toBeNull();
    expect(proposerTestApresRetard(p)).toBe(false);
    expect(natureJour('2026-12-10', new Map(), p)).toBe('autre');
  });

  it('listes vides partout', () => {
    expect(episodesRegles([])).toEqual([]);
    expect(cyclesComplets([])).toEqual([]);
    expect(calculerTendances([], [])).toBeNull();
    expect(urgenceEnCours([], new Date())).toBeNull();
    expect(grouperParMois([])).toEqual([]);
    expect(journalVersCsv([])).toBe('date,flux,douleur,humeur,symptomes,note\r\n');
    expect(prochainRappel([])).toBeNull();
  });

  it('aucun rappel sans plaquette, sans échéance ni rapport', () => {
    const plan = planifierRappels({
      reglages: { quotidienActif: true, heure: '20:00', relances: true, renouvellement: true, echeance: true },
      maintenant: new Date(2026, 11, 10, 9),
      plaquette: null,
      prises: [],
      methodeAEcheance: null,
      ponctuels: [],
    });
    expect(plan.filter((r) => r.nature !== 'quotidien' && r.nature !== 'relance')).toEqual([]);
  });

  it('un export d’une base vide reste un fichier valide', async () => {
    const e = await new DepotMemoire().exporter();
    expect(e).toMatchObject({ format: 'bomwasi-export', journal: [], methodes: [], plaquettes: [], prises: [], rapports: [] });
  });
});
