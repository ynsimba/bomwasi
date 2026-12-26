import { useTranslation } from 'react-i18next';

import oubliPilule from '../../../content/medical/oubli-pilule.json';
import urgence from '../../../content/medical/urgence.json';
import articles from '../../../content/medical/articles.json';
import aujourdhui from '../../../content/medical/aujourdhui.json';
import annuaire from '../../../content/annuaire/structures.json';
import {
  seuilsOubli,
  texteContenu,
  verifierAnnuaire,
  verifierContenus,
  type LangueContenu,
  type TexteResolu,
} from '@/domain/contenus';

/** Fichiers embarqués dans l'application (tous vérifiés par scripts/verifier-contenus.ts). */
export const fichiersContenus = [
  { nom: 'oubli-pilule.json', donnees: oubliPilule as unknown },
  { nom: 'urgence.json', donnees: urgence as unknown },
  { nom: 'articles.json', donnees: articles as unknown },
  { nom: 'aujourdhui.json', donnees: aujourdhui as unknown },
];

/** Annuaire local « Trouver de l'aide » : vide tant qu'aucune adresse vérifiée n'est disponible. */
export const structuresAnnuaire = verifierAnnuaire('structures.json', annuaire as unknown).structures;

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
  'article.cycle.titre',
  'article.cycle.corps',
  'article.urgence.titre',
  'article.urgence.corps',
  'article.oubli.titre',
  'article.oubli.corps',
  'article.injection.titre',
  'article.injection.corps',
  'aujourdhui.fertile.titre',
  'aujourdhui.fertile.texte',
  'aujourdhui.horsFertile.titre',
  'aujourdhui.horsFertile.texte',
] as const;
export type IdTexteMedical = (typeof idsTextesMedicaux)[number];

export const seuils = seuilsOubli(contenusMedicaux);

/** Articles « Comprendre » : un titre et un corps par article (paragraphes séparés par une ligne vide). */
export const idsArticles = ['cycle', 'urgence', 'oubli', 'injection'] as const;
export type IdArticle = (typeof idsArticles)[number];

export interface Article {
  id: IdArticle;
  titre: ParagrapheMedical;
  corps: ParagrapheMedical;
}

export function articleMedical(id: IdArticle, langue: LangueContenu): Article {
  return {
    id,
    titre: paragrapheMedical(`article.${id}.titre`, langue),
    corps: paragrapheMedical(`article.${id}.corps`, langue),
  };
}

/** Recherche locale insensible à la casse et aux accents. */
export function normaliser(texte: string): string {
  return texte.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

export function rechercherArticles(articlesListe: readonly Article[], requete: string): Article[] {
  const mots = normaliser(requete).split(/\s+/).filter(Boolean);
  if (mots.length === 0) return [...articlesListe];
  return articlesListe.filter((a) => {
    const texte = normaliser(`${a.titre.texte} ${a.corps.texte}`);
    return mots.every((m) => texte.includes(m));
  });
}

/** Sources distinctes citées par les contenus (écran « À propos »). */
export function sourcesContenus(): { source: string; url: string }[] {
  const vues = new Map<string, string>();
  for (const c of contenusMedicaux) if (!vues.has(c.url_source)) vues.set(c.url_source, c.source);
  return [...vues].map(([url, source]) => ({ url, source }));
}

export function langueContenu(langue: string): LangueContenu {
  return langue === 'ln' || langue === 'en' ? langue : 'fr';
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
