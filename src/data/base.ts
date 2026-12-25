import { clesCoffre, type Coffre } from './coffre-type';
import type { Depot } from './depot';

export interface Base {
  depot: Depot;
  coffre: Coffre;
  /** `false` sur le web : les données ne survivent pas au rechargement. */
  persistante: boolean;
  /** Efface la base, sa clé et le PIN. L'application repart du démarrage. */
  effacerTout(): Promise<void>;
}

/** La base existe mais ne peut pas être déchiffrée (clé perdue ou fichier abîmé). */
export class ErreurBaseIllisible extends Error {
  constructor() {
    super('Base illisible');
    this.name = 'ErreurBaseIllisible';
  }
}

export const NOM_BASE = 'bomwasi.db';
export const OCTETS_CLE = 32;

/** Clé SQLCipher de 256 bits : lue dans le coffre, ou créée au premier lancement. */
export async function obtenirCleBase(coffre: Coffre, aleatoire: (n: number) => Uint8Array): Promise<string> {
  const existante = await coffre.lire(clesCoffre.base);
  if (existante && new RegExp(`^[0-9a-f]{${OCTETS_CLE * 2}}$`).test(existante)) return existante;
  const octets = aleatoire(OCTETS_CLE);
  let hex = '';
  for (const o of octets) hex += o.toString(16).padStart(2, '0');
  await coffre.ecrire(clesCoffre.base, hex);
  return hex;
}

export async function effacerSecrets(coffre: Coffre): Promise<void> {
  for (const cle of Object.values(clesCoffre)) await coffre.effacer(cle);
}
