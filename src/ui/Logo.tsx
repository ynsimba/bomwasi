import { Image } from 'react-native';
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
  /** Titre de l'écran pour le lecteur d'écran (sinon simple image nommée). */
  titre?: boolean;
  testID?: string;
}

/** Logo Bomwasi (assets/logo.png), lu « Bomwasi » par le lecteur d'écran (D80). */
export function Logo({ largeur = 200, titre = false, testID = 'logo' }: PropsLogo) {
  const { t } = useTranslation();
  const schema = useSchema();
  return (
    <Image
      testID={testID}
      source={sources[schema]}
      style={{ width: largeur, height: largeur / RATIO }}
      resizeMode="contain"
      accessible
      accessibilityRole={titre ? 'header' : 'image'}
      accessibilityLabel={t('app.nom')}
    />
  );
}
