import type { DateCivile } from '@/domain/dates';
import type { RappelPonctuel } from '@/domain/rappels';
import { trierConstantes, type Constante } from '@/domain/sante';
import type { JourJournal, Methode, Plaquette, Prise, Rapport } from '@/domain/types';

import { jourEstVide, normaliserJour, type Depot, type DonneesExport } from './depot';
import { lireReglagesBruts, reglagesParDefaut, type Reglages } from './reglages';

/** Copie profonde (Hermes ne fournit pas toujours structuredClone). */
const copie = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T;

const parDebut = <T extends { debut: string; id: string }>(a: T, b: T) =>
  a.debut === b.debut ? a.id.localeCompare(b.id) : a.debut.localeCompare(b.debut);

/**
 * Dépôt en mémoire : version web (aperçu, rien n'est conservé) et tests.
 * Copie les objets en entrée et en sortie pour imiter une vraie base.
 */
export class DepotMemoire implements Depot {
  private reglages: Reglages = reglagesParDefaut();
  private journal = new Map<DateCivile, JourJournal>();
  private exclusions = new Set<DateCivile>();
  private methodes = new Map<string, Methode>();
  private plaquettes = new Map<string, Plaquette>();
  private prises = new Map<string, Prise>();
  private rapports = new Map<string, Rapport>();
  private rappels = new Map<string, RappelPonctuel & { rapportId: string }>();
  private constantes = new Map<string, Constante>();

  async lireReglages(): Promise<Reglages> {
    return copie(this.reglages);
  }

  async modifierReglages(modifs: Partial<Reglages>): Promise<Reglages> {
    this.reglages = lireReglagesBruts({ ...this.reglages, ...copie(modifs) });
    return copie(this.reglages);
  }

  async lireJournal(): Promise<JourJournal[]> {
    return [...this.journal.values()]
      .sort((a, b) => a.date.localeCompare(b.date))
      .map((j) => copie(j));
  }

  async enregistrerJour(jour: JourJournal): Promise<void> {
    const j = normaliserJour(jour);
    if (jourEstVide(j)) this.journal.delete(j.date);
    else this.journal.set(j.date, copie(j));
  }

  async supprimerJour(date: DateCivile): Promise<void> {
    this.journal.delete(date);
  }

  async lireExclusions(): Promise<Set<DateCivile>> {
    return new Set(this.exclusions);
  }

  async definirExclusion(debut: DateCivile, exclu: boolean): Promise<void> {
    if (exclu) this.exclusions.add(debut);
    else this.exclusions.delete(debut);
  }

  async lireMethodes(): Promise<Methode[]> {
    return [...this.methodes.values()].sort(parDebut).map((m) => ({ ...m }));
  }

  async enregistrerMethode(m: Methode): Promise<void> {
    this.methodes.set(m.id, { ...m });
  }

  async lirePlaquettes(): Promise<Plaquette[]> {
    return [...this.plaquettes.values()].sort(parDebut).map((p) => ({ ...p }));
  }

  async enregistrerPlaquette(p: Plaquette): Promise<void> {
    this.plaquettes.set(p.id, { ...p });
  }

  async supprimerPlaquette(id: string): Promise<void> {
    this.plaquettes.delete(id);
    for (const [cle, p] of this.prises) if (p.plaquetteId === id) this.prises.delete(cle);
  }

  async lirePrises(): Promise<Prise[]> {
    return [...this.prises.values()]
      .sort((a, b) => a.plaquetteId.localeCompare(b.plaquetteId) || a.jour - b.jour)
      .map((p) => ({ ...p }));
  }

  async enregistrerPrise(p: Prise): Promise<void> {
    this.prises.set(`${p.plaquetteId}#${p.jour}`, { ...p });
  }

  async supprimerPrise(plaquetteId: string, jour: number): Promise<void> {
    this.prises.delete(`${plaquetteId}#${jour}`);
  }

  async lireRapports(): Promise<Rapport[]> {
    return [...this.rapports.values()]
      .sort((a, b) => a.date.localeCompare(b.date) || a.heure.localeCompare(b.heure))
      .map((r) => ({ ...r }));
  }

  async enregistrerRapport(r: Rapport, rappels: readonly RappelPonctuel[]): Promise<void> {
    this.rapports.set(r.id, { ...r });
    for (const [id, rp] of this.rappels) if (rp.rapportId === r.id) this.rappels.delete(id);
    for (const rp of rappels) this.rappels.set(rp.id, { ...rp, quand: new Date(rp.quand), rapportId: r.id });
  }

  async supprimerRapport(id: string): Promise<void> {
    this.rapports.delete(id);
    for (const [cle, rp] of this.rappels) if (rp.rapportId === id) this.rappels.delete(cle);
  }

  async lireRappelsPonctuels(): Promise<RappelPonctuel[]> {
    return [...this.rappels.values()]
      .sort((a, b) => a.quand.getTime() - b.quand.getTime())
      .map(({ id, quand, type }) => ({ id, quand: new Date(quand), type }));
  }

  async lireConstantes(): Promise<Constante[]> {
    return trierConstantes([...this.constantes.values()]).map((c) => ({ ...c }));
  }

  async enregistrerConstante(c: Constante): Promise<void> {
    this.constantes.set(c.id, { ...c });
  }

  async supprimerConstante(id: string): Promise<void> {
    this.constantes.delete(id);
  }

  async exporter(): Promise<DonneesExport> {
    return {
      format: 'bomwasi-export',
      version: 1,
      exporteLe: new Date().toISOString(),
      reglages: await this.lireReglages(),
      journal: await this.lireJournal(),
      cyclesExclus: [...this.exclusions].sort(),
      methodes: await this.lireMethodes(),
      plaquettes: await this.lirePlaquettes(),
      prises: await this.lirePrises(),
      rapports: await this.lireRapports(),
      constantes: await this.lireConstantes(),
    };
  }

  async toutEffacer(): Promise<void> {
    this.reglages = reglagesParDefaut();
    this.journal.clear();
    this.exclusions.clear();
    this.methodes.clear();
    this.plaquettes.clear();
    this.prises.clear();
    this.rapports.clear();
    this.rappels.clear();
    this.constantes.clear();
  }
}
