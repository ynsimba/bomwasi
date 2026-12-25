/** Stockage sécurisé de petites valeurs (clé de la base, empreinte du PIN). */
export interface Coffre {
  lire(cle: string): Promise<string | null>;
  ecrire(cle: string, valeur: string): Promise<void>;
  effacer(cle: string): Promise<void>;
}

export const clesCoffre = {
  base: 'bomwasi.base.cle',
  pin: 'bomwasi.pin',
  tentatives: 'bomwasi.pin.tentatives',
} as const;

export function creerCoffreMemoire(): Coffre {
  const valeurs = new Map<string, string>();
  return {
    lire: async (cle) => valeurs.get(cle) ?? null,
    ecrire: async (cle, valeur) => {
      valeurs.set(cle, valeur);
    },
    effacer: async (cle) => {
      valeurs.delete(cle);
    },
  };
}
