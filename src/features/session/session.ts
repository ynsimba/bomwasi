import { create } from 'zustand';

import { ErreurBaseIllisible, type Base } from '@/data/base';
import type { Depot } from '@/data/depot';
import { ErreurVersionBase } from '@/data/migrations';
import { effacerBase, ouvrirBase } from '@/data/ouvrir';
import { reglagesParDefaut, type Reglages } from '@/data/reglages';
import { aujourdhui, type DateCivile } from '@/domain/dates';
import type { RappelPonctuel } from '@/domain/rappels';
import type { Constante } from '@/domain/sante';
import type { JourJournal, Methode, Plaquette, Prise, Rapport } from '@/domain/types';
import { pinDefini } from '@/features/confidentialite/pin';

export type Phase = 'chargement' | 'erreur' | 'demarrage' | 'pret';
export type ErreurOuverture = 'illisible' | 'version' | 'inconnue';

export interface Donnees {
  reglages: Reglages;
  journal: JourJournal[];
  exclusions: Set<DateCivile>;
  methodes: Methode[];
  plaquettes: Plaquette[];
  prises: Prise[];
  rapports: Rapport[];
  constantes: Constante[];
  ponctuels: RappelPonctuel[];
}

export interface Session extends Donnees {
  phase: Phase;
  erreur: ErreurOuverture | null;
  base: Base | null;
  pinActif: boolean;
  verrouille: boolean;
  /** Date civile du jour, mise à jour au retour au premier plan. */
  jour: DateCivile;

  demarrer(): Promise<void>;
  rafraichirJour(): void;
  recharger(): Promise<void>;
  /** Applique une écriture puis recharge les données. */
  ecrire(action: (depot: Depot) => Promise<unknown>): Promise<void>;
  modifierReglages(modifs: Partial<Reglages>): Promise<void>;
  actualiserPin(): Promise<void>;
  verrouiller(): void;
  deverrouiller(): void;
  effacerTout(): Promise<void>;
}

const donneesVides = (): Donnees => ({
  reglages: reglagesParDefaut(),
  journal: [],
  exclusions: new Set(),
  methodes: [],
  plaquettes: [],
  prises: [],
  rapports: [],
  ponctuels: [],
  constantes: [],
});

async function lireDonnees(depot: Depot): Promise<Donnees> {
  const [reglages, journal, exclusions, methodes, plaquettes, prises, rapports, ponctuels, constantes] = await Promise.all([
    depot.lireReglages(),
    depot.lireJournal(),
    depot.lireExclusions(),
    depot.lireMethodes(),
    depot.lirePlaquettes(),
    depot.lirePrises(),
    depot.lireRapports(),
    depot.lireRappelsPonctuels(),
    depot.lireConstantes(),
  ]);
  return { reglages, journal, exclusions, methodes, plaquettes, prises, rapports, ponctuels, constantes };
}

function classerErreur(e: unknown): ErreurOuverture {
  if (e instanceof ErreurBaseIllisible) return 'illisible';
  if (e instanceof ErreurVersionBase) return 'version';
  return 'inconnue';
}

export const useSession = create<Session>()((set, get) => ({
  ...donneesVides(),
  phase: 'chargement',
  erreur: null,
  base: null,
  pinActif: false,
  verrouille: false,
  jour: aujourdhui(),

  demarrer: async () => {
    set({ phase: 'chargement', erreur: null });
    try {
      const base = await ouvrirBase();
      const donnees = await lireDonnees(base.depot);
      const pinActif = await pinDefini(base.coffre);
      set({
        ...donnees,
        base,
        pinActif,
        // Le compte local existe dès que le code est créé : il est demandé même au milieu du démarrage (D74).
        verrouille: pinActif,
        jour: aujourdhui(),
        phase: donnees.reglages.demarrageTermine ? 'pret' : 'demarrage',
      });
    } catch (e) {
      set({ phase: 'erreur', erreur: classerErreur(e), base: null });
    }
  },

  rafraichirJour: () => {
    const jour = aujourdhui();
    if (jour !== get().jour) set({ jour });
  },

  recharger: async () => {
    const base = get().base;
    if (!base) return;
    const donnees = await lireDonnees(base.depot);
    set({ ...donnees, phase: donnees.reglages.demarrageTermine ? 'pret' : 'demarrage' });
  },

  ecrire: async (action) => {
    const base = get().base;
    if (!base) throw new Error('Base fermée');
    await action(base.depot);
    await get().recharger();
  },

  modifierReglages: async (modifs) => {
    await get().ecrire((d) => d.modifierReglages(modifs));
  },

  actualiserPin: async () => {
    const base = get().base;
    if (!base) return;
    set({ pinActif: await pinDefini(base.coffre) });
  },

  verrouiller: () => {
    if (get().pinActif) set({ verrouille: true });
  },

  deverrouiller: () => set({ verrouille: false }),

  effacerTout: async () => {
    const base = get().base;
    if (base) await base.effacerTout();
    else await effacerBase();
    set({ ...donneesVides(), base: null, pinActif: false, verrouille: false });
    await get().demarrer();
  },
}));
