import { useTranslation } from 'react-i18next';

import oubliPilule from '../../../content/medical/oubli-pilule.json';
import urgence from '../../../content/medical/urgence.json';
import { seuilsOubli, texteContenu, verifierContenus, type LangueContenu, type TexteResolu } from '@/domain/contenus';

/** Fichiers embarqués dans l'application (tous vérifiés par scripts/verifier-contenus.ts). */
export const fichiersContenus = [
  { nom: 'oubli-pilule.json', donnees: oubliPilule as unknown },
  { nom: 'urgence.json', donnees: urgence as unknown },
];

const verification = verifierContenus(fichiersContenus);
export const contenusMedicaux = verification.contenus;

/** Identifiants affichés par l'application ; un test vérifie qu'ils existent tous. */
export const idsTextesMedicaux = [
  'oubli.combinee.inactif',
  'oubli.combinee.leger',
  'oubli.combinee.important',
  'oubli.combinee.derniereSemaine',
  'oubli.combinee.vomissements',
  'oubli.progestative.dansDelai',
  'oubli.progestative.retard',
  'oubli.progestative.vomissements',
  'oubli.urgence',
  'urgence.agir',
  'urgence.pilule',
  'urgence.diu',
  'urgence.pasAvortement',
  'urgence.vomissements',
  'urgence.ist',
  'urgence.pep',
  'urgence.soignant',
  'urgence.pasVoulu',
] as const;
export type IdTexteMedical = (typeof idsTextesMedicaux)[number];

export const seuils = seuilsOubli(contenusMedicaux);

export function langueContenu(langue: string): LangueContenu {
  return langue === 'ln' ? 'ln' : 'fr';
}

export interface ParagrapheMedical extends TexteResolu {
  id: IdTexteMedical;
}

export function paragrapheMedical(
  id: IdTexteMedical,
  langue: LangueContenu,
  variables?: Record<string, string | number>,
): ParagrapheMedical {
  const r = texteContenu(contenusMedicaux, id, langue, variables);
  // Absence impossible : vérifiée par test sur idsTextesMedicaux.
  return { id, ...(r ?? { texte: '', statut: 'brouillon', repli: false }) };
}

export function useParagraphesMedicaux() {
  const { i18n } = useTranslation();
  const langue = langueContenu(i18n.language);
  return (id: IdTexteMedical, variables?: Record<string, string | number>) => paragrapheMedical(id, langue, variables);
}
