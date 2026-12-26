import type { DateCivile } from '@/domain/dates';
import type { RappelPonctuel } from '@/domain/rappels';
import type { Constante } from '@/domain/sante';
import type {
  Douleur,
  Flux,
  FormatPlaquette,
  Humeur,
  JourJournal,
  Methode,
  Plaquette,
  Prise,
  RaisonRapport,
  Rapport,
  SousTypeProgestative,
  Symptome,
  TypeMethode,
} from '@/domain/types';

import { jourEstVide, normaliserJour, type Depot, type DonneesExport } from './depot';
import type { Executeur } from './executeur';
import { clesReglages, lireReglagesBruts, type Reglages } from './reglages';

interface LigneJour {
  date: string;
  flux: string | null;
  douleur: number | null;
  humeur: string | null;
  note: string | null;
}

interface LigneMethode {
  id: string;
  type: string;
  sous_type: string | null;
  debut: string;
  fin: string | null;
  duree_mois: number | null;
}

const TABLES = [
  'constantes',
  'rappels',
  'rapports',
  'prises',
  'plaquettes',
  'methodes',
  'cycles',
  'symptomes_jour',
  'journal_jour',
  'reglages',
] as const;

export class DepotSql implements Depot {
  constructor(private readonly ex: Executeur) {}

  async lireReglages(): Promise<Reglages> {
    const lignes = await this.ex.tous<{ cle: string; valeur: string }>('SELECT cle, valeur FROM reglages');
    const brut: Record<string, unknown> = {};
    for (const l of lignes) {
      try {
        brut[l.cle] = JSON.parse(l.valeur);
      } catch {
        // Valeur corrompue : la valeur par défaut s'applique.
      }
    }
    return lireReglagesBruts(brut);
  }

  async modifierReglages(modifs: Partial<Reglages>): Promise<Reglages> {
    const fusion = lireReglagesBruts({ ...(await this.lireReglages()), ...modifs });
    await this.ex.transaction(async () => {
      for (const cle of clesReglages) {
        if (!(cle in modifs)) continue;
        await this.ex.lancer(
          'INSERT INTO reglages (cle, valeur) VALUES (?, ?) ON CONFLICT(cle) DO UPDATE SET valeur = excluded.valeur',
          [cle, JSON.stringify(fusion[cle])],
        );
      }
    });
    return fusion;
  }

  async lireJournal(): Promise<JourJournal[]> {
    const jours = await this.ex.tous<LigneJour>(
      'SELECT date, flux, douleur, humeur, note FROM journal_jour ORDER BY date',
    );
    const symptomes = await this.ex.tous<{ date: string; symptome: string }>(
      'SELECT date, symptome FROM symptomes_jour ORDER BY date, symptome',
    );
    const parDate = new Map<string, Symptome[]>();
    for (const s of symptomes) {
      const liste = parDate.get(s.date) ?? [];
      liste.push(s.symptome as Symptome);
      parDate.set(s.date, liste);
    }
    return jours.map((j) => ({
      date: j.date,
      flux: j.flux as Flux | null,
      douleur: j.douleur as Douleur | null,
      humeur: j.humeur as Humeur | null,
      note: j.note,
      symptomes: parDate.get(j.date) ?? [],
    }));
  }

  async enregistrerJour(jour: JourJournal): Promise<void> {
    const j = normaliserJour(jour);
    if (jourEstVide(j)) {
      await this.supprimerJour(j.date);
      return;
    }
    await this.ex.transaction(async () => {
      await this.ex.lancer(
        `INSERT INTO journal_jour (date, flux, douleur, humeur, note) VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(date) DO UPDATE SET flux = excluded.flux, douleur = excluded.douleur,
         humeur = excluded.humeur, note = excluded.note`,
        [j.date, j.flux, j.douleur, j.humeur, j.note],
      );
      await this.ex.lancer('DELETE FROM symptomes_jour WHERE date = ?', [j.date]);
      for (const s of j.symptomes) {
        await this.ex.lancer('INSERT INTO symptomes_jour (date, symptome) VALUES (?, ?)', [j.date, s]);
      }
    });
  }

  async supprimerJour(date: DateCivile): Promise<void> {
    await this.ex.transaction(async () => {
      await this.ex.lancer('DELETE FROM symptomes_jour WHERE date = ?', [date]);
      await this.ex.lancer('DELETE FROM journal_jour WHERE date = ?', [date]);
    });
  }

  async lireExclusions(): Promise<Set<DateCivile>> {
    const lignes = await this.ex.tous<{ debut: string }>('SELECT debut FROM cycles WHERE exclu = 1');
    return new Set(lignes.map((l) => l.debut));
  }

  async definirExclusion(debut: DateCivile, exclu: boolean): Promise<void> {
    if (exclu) {
      await this.ex.lancer(
        'INSERT INTO cycles (debut, exclu) VALUES (?, 1) ON CONFLICT(debut) DO UPDATE SET exclu = 1',
        [debut],
      );
    } else {
      await this.ex.lancer('DELETE FROM cycles WHERE debut = ?', [debut]);
    }
  }

  async lireMethodes(): Promise<Methode[]> {
    const lignes = await this.ex.tous<LigneMethode>(
      'SELECT id, type, sous_type, debut, fin, duree_mois FROM methodes ORDER BY debut, id',
    );
    return lignes.map((l) => ({
      id: l.id,
      type: l.type as TypeMethode,
      sousType: l.sous_type as SousTypeProgestative | null,
      debut: l.debut,
      fin: l.fin,
      dureeMois: l.duree_mois,
    }));
  }

  async enregistrerMethode(m: Methode): Promise<void> {
    await this.ex.lancer(
      `INSERT INTO methodes (id, type, sous_type, debut, fin, duree_mois) VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET type = excluded.type, sous_type = excluded.sous_type,
       debut = excluded.debut, fin = excluded.fin, duree_mois = excluded.duree_mois`,
      [m.id, m.type, m.sousType, m.debut, m.fin, m.dureeMois],
    );
  }

  async lirePlaquettes(): Promise<Plaquette[]> {
    const lignes = await this.ex.tous<{ id: string; methode_id: string; format: string; debut: string }>(
      'SELECT id, methode_id, format, debut FROM plaquettes ORDER BY debut, id',
    );
    return lignes.map((l) => ({
      id: l.id,
      methodeId: l.methode_id,
      format: l.format as FormatPlaquette,
      debut: l.debut,
    }));
  }

  async enregistrerPlaquette(p: Plaquette): Promise<void> {
    await this.ex.lancer(
      `INSERT INTO plaquettes (id, methode_id, format, debut) VALUES (?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET methode_id = excluded.methode_id, format = excluded.format,
       debut = excluded.debut`,
      [p.id, p.methodeId, p.format, p.debut],
    );
  }

  async supprimerPlaquette(id: string): Promise<void> {
    await this.ex.transaction(async () => {
      await this.ex.lancer('DELETE FROM prises WHERE plaquette_id = ?', [id]);
      await this.ex.lancer('DELETE FROM plaquettes WHERE id = ?', [id]);
    });
  }

  async lirePrises(): Promise<Prise[]> {
    const lignes = await this.ex.tous<{ plaquette_id: string; jour: number; pris_le: string }>(
      'SELECT plaquette_id, jour, pris_le FROM prises ORDER BY plaquette_id, jour',
    );
    return lignes.map((l) => ({ plaquetteId: l.plaquette_id, jour: l.jour, prisLe: l.pris_le }));
  }

  async enregistrerPrise(p: Prise): Promise<void> {
    await this.ex.lancer(
      `INSERT INTO prises (plaquette_id, jour, pris_le) VALUES (?, ?, ?)
       ON CONFLICT(plaquette_id, jour) DO UPDATE SET pris_le = excluded.pris_le`,
      [p.plaquetteId, p.jour, p.prisLe],
    );
  }

  async supprimerPrise(plaquetteId: string, jour: number): Promise<void> {
    await this.ex.lancer('DELETE FROM prises WHERE plaquette_id = ? AND jour = ?', [plaquetteId, jour]);
  }

  async lireRapports(): Promise<Rapport[]> {
    const lignes = await this.ex.tous<{
      id: string;
      date: string;
      heure: string;
      raison: string | null;
      prise_urgence: string | null;
      protege: number;
      partenaire: string | null;
    }>('SELECT id, date, heure, raison, prise_urgence, protege, partenaire FROM rapports ORDER BY date, heure',
    );
    return lignes.map((l) => ({
      id: l.id,
      date: l.date,
      heure: l.heure,
      raison: l.raison as RaisonRapport | null,
      priseUrgence: l.prise_urgence,
      protege: l.protege === 1,
      partenaire: l.partenaire,
    }));
  }

  async enregistrerRapport(r: Rapport, rappels: readonly RappelPonctuel[]): Promise<void> {
    await this.ex.transaction(async () => {
      await this.ex.lancer(
        `INSERT INTO rapports (id, date, heure, raison, prise_urgence, protege, partenaire) VALUES (?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET date = excluded.date, heure = excluded.heure, raison = excluded.raison,
           prise_urgence = excluded.prise_urgence, protege = excluded.protege, partenaire = excluded.partenaire`,
        [r.id, r.date, r.heure, r.raison, r.priseUrgence, r.protege ? 1 : 0, r.partenaire],
      );
      await this.ex.lancer('DELETE FROM rappels WHERE rapport_id = ?', [r.id]);
      for (const rp of rappels) {
        await this.ex.lancer('INSERT INTO rappels (id, quand, type, rapport_id) VALUES (?, ?, ?, ?)', [
          rp.id,
          rp.quand.getTime(),
          rp.type,
          r.id,
        ]);
      }
    });
  }

  async supprimerRapport(id: string): Promise<void> {
    await this.ex.transaction(async () => {
      await this.ex.lancer('DELETE FROM rappels WHERE rapport_id = ?', [id]);
      await this.ex.lancer('DELETE FROM rapports WHERE id = ?', [id]);
    });
  }

  async lireRappelsPonctuels(): Promise<RappelPonctuel[]> {
    const lignes = await this.ex.tous<{ id: string; quand: number; type: string }>(
      'SELECT id, quand, type FROM rappels ORDER BY quand',
    );
    return lignes.map((l) => ({ id: l.id, quand: new Date(l.quand), type: l.type as RappelPonctuel['type'] }));
  }

  async lireConstantes(): Promise<Constante[]> {
    return this.ex.tous<Constante>(
      `SELECT id, date, heure, systolique, diastolique, temperature, saturation FROM constantes
       ORDER BY date DESC, heure DESC, id DESC`,
    );
  }

  async enregistrerConstante(c: Constante): Promise<void> {
    await this.ex.lancer(
      `INSERT INTO constantes (id, date, heure, systolique, diastolique, temperature, saturation) VALUES (?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET date = excluded.date, heure = excluded.heure, systolique = excluded.systolique,
         diastolique = excluded.diastolique, temperature = excluded.temperature, saturation = excluded.saturation`,
      [c.id, c.date, c.heure, c.systolique, c.diastolique, c.temperature, c.saturation],
    );
  }

  async supprimerConstante(id: string): Promise<void> {
    await this.ex.lancer('DELETE FROM constantes WHERE id = ?', [id]);
  }

  async exporter(): Promise<DonneesExport> {
    return {
      format: 'bomwasi-export',
      version: 1,
      exporteLe: new Date().toISOString(),
      reglages: await this.lireReglages(),
      journal: await this.lireJournal(),
      cyclesExclus: [...(await this.lireExclusions())].sort(),
      methodes: await this.lireMethodes(),
      plaquettes: await this.lirePlaquettes(),
      prises: await this.lirePrises(),
      rapports: await this.lireRapports(),
      constantes: await this.lireConstantes(),
    };
  }

  async toutEffacer(): Promise<void> {
    await this.ex.transaction(async () => {
      for (const t of TABLES) await this.ex.executer(`DELETE FROM ${t}`);
    });
  }
}
