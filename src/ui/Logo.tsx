import { Image, useWindowDimensions } from 'react-native';
import { useTranslation } from 'react-i18next';

import { useSchema } from './theme';

/** Proportions du logo recadré (assets/logo-clair.png : 1913 × 390). */
const RATIO = 1913 / 390;

const sources = {
  clair: require('../../assets/logo-clair.png'),
  // Lettres claires pour le thème sombre ; l'anneau rose est inchangé.
  sombre: require('../../assets/logo-sombre.png'),
};

export interface PropsLogo {
  /** Largeur en dp ; la hauteur suit les proportions. */
  largeur?: number;
  /** Hauteur de la ligne de texte qu'il remplace : suit la taille de police choisie (D81). */
  hauteurTexte?: number;
  /** Déjà nommé par son parent (titre qui le contient) : masqué au lecteur d'écran. */
  masque?: boolean;
  /** Titre de l'écran pour le lecteur d'écran (sinon simple image nommée). */
  titre?: boolean;
  testID?: string;
}

const anneau = require('../../assets/logo-anneau.png');

/**
 * Anneau du logo seul (le « o » de bomwasi), à la taille d'une icône : onglet Aujourd'hui (D84).
 * Décoratif : l'élément qui le contient porte déjà son nom.
 */
export function AnneauLogo({ taille = 24, testID }: { taille?: number; testID?: string }) {
  return (
    <Image
      testID={testID}
      source={anneau}
      style={{ width: taille, height: taille }}
      resizeMode="contain"
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    />
  );
}

/** Logo Bomwasi (assets/logo.png), lu « Bomwasi » par le lecteur d'écran (D80). */
export function Logo({ largeur = 200, hauteurTexte, masque = false, titre = false, testID = 'logo' }: PropsLogo) {
  const { t } = useTranslation();
  const schema = useSchema();
  const { fontScale } = useWindowDimensions();
  const hauteur = hauteurTexte ? hauteurTexte * Math.max(fontScale, 1) : largeur / RATIO;
  return (
    <Image
      testID={testID}
      source={sources[schema]}
      style={{ width: hauteur * RATIO, height: hauteur }}
      resizeMode="contain"
      accessible={!masque}
      accessibilityElementsHidden={masque}
      importantForAccessibility={masque ? 'no-hide-descendants' : 'auto'}
      accessibilityRole={masque ? undefined : titre ? 'header' : 'image'}
      accessibilityLabel={masque ? undefined : t('app.nom')}
    />
  );
}
