const TYPES = { json: 'application/json', csv: 'text/csv' } as const;

/** Aperçu web : le fichier est téléchargé par le navigateur, rien n'est gardé en cache. */
export async function nettoyerExports(): Promise<void> {}

export async function partageDisponible(): Promise<boolean> {
  return typeof document !== 'undefined';
}

export async function partagerFichier(nom: string, contenu: string, format: keyof typeof TYPES): Promise<void> {
  const url = URL.createObjectURL(new Blob([contenu], { type: TYPES[format] }));
  try {
    const lien = document.createElement('a');
    lien.href = url;
    lien.download = nom;
    lien.click();
  } finally {
    URL.revokeObjectURL(url);
  }
}
