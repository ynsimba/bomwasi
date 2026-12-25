import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Icone } from './Icone';
import { iconesInterface, type LucideIcon } from './icons';
import type { NomJeton } from './jetons';
import { Texte } from './Texte';

export type TonBandeau = 'info' | 'succes' | 'attention' | 'non-valide';

export interface PropsBandeau {
  ton: TonBandeau;
  message: string;
  titre?: string;
  testID?: string;
  /** Ajoute les marges latérales de l'écran (bandeau posé hors d'un conteneur à marges). */
  marge?: boolean;
}

interface StyleBandeau {
  classes: string;
  icone: LucideIcon;
  tonIcone: NomJeton;
}

/** Le texte reste en `encre` (contraste AA) ; le ton est porté par l'icône, la bande et le titre. */
const styles: Record<TonBandeau, StyleBandeau> = {
  info: {
    classes: 'bg-bleu/25',
    icone: iconesInterface.info,
    tonIcone: 'encre',
  },
  succes: {
    classes: 'bg-feuille/15',
    icone: iconesInterface.valide,
    tonIcone: 'feuille',
  },
  attention: {
    classes: 'bg-peche',
    icone: iconesInterface.alerte,
    tonIcone: 'terre',
  },
  'non-valide': {
    classes: 'bg-citron/60 border-2 border-dashed border-encre/30',
    icone: iconesInterface.alerte,
    tonIcone: 'encre',
  },
};

/** Encart arrondi ; le ton est porté par l'icône, le fond et, pour « non validé », un tour en pointillés. */
export function Bandeau({ ton, message, titre, testID, marge = false }: PropsBandeau) {
  const { t } = useTranslation();
  const style = styles[ton];
  const titreAffiche = ton === 'non-valide' ? (titre ?? t('contenu.nonValide')) : titre;

  return (
    <View
      testID={testID}
      accessible
      accessibilityRole={ton === 'attention' ? 'alert' : 'text'}
      accessibilityLabel={[titreAffiche, message].filter(Boolean).join('. ')}
      className={`flex-row items-start gap-3 rounded-carte px-5 py-4 ${marge ? 'mx-ecran' : ''} ${style.classes}`}
    >
      <Icone icone={style.icone} ton={style.tonIcone} />
      <View className="flex-1 gap-1">
        {titreAffiche ? <Texte variante="corps-fort">{titreAffiche}</Texte> : null}
        <Texte variante="corps">{message}</Texte>
      </View>
    </View>
  );
}
