import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

import { PREFIXE_FICHIER_EXPORT } from '@/domain/export';
import { enregistrerNettoyage } from '@/features/confidentialite/effacement';

const TYPES = {
  json: { mimeType: 'application/json', UTI: 'public.json' },
  csv: { mimeType: 'text/csv', UTI: 'public.comma-separated-values-text' },
} as const;

/** Supprime les exports restés dans le cache (partage interrompu, effacement total). */
export async function nettoyerExports(): Promise<void> {
  for (const element of Paths.cache.list()) {
    if (element instanceof File && element.name.startsWith(PREFIXE_FICHIER_EXPORT)) {
      try {
        element.delete();
      } catch {
        // Fichier déjà supprimé.
      }
    }
  }
}

enregistrerNettoyage(nettoyerExports);

export async function partageDisponible(): Promise<boolean> {
  return Sharing.isAvailableAsync();
}

/**
 * Écrit le fichier dans le cache, ouvre la feuille de partage du système,
 * puis supprime le fichier : rien ne reste sur le téléphone hors de la base chiffrée.
 */
export async function partagerFichier(nom: string, contenu: string, format: keyof typeof TYPES): Promise<void> {
  const fichier = new File(Paths.cache, nom);
  try {
    if (fichier.exists) fichier.delete();
    fichier.create();
    await fichier.write(contenu);
    await Sharing.shareAsync(fichier.uri, { ...TYPES[format], dialogTitle: nom });
  } finally {
    if (fichier.exists) fichier.delete();
  }
}
