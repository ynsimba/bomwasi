import type { ReactNode } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { Icone } from './Icone';
import { iconesInterface } from './icons';
import { Texte } from './Texte';

export interface PropsEcran {
  titre?: string;
  /** Texte sous le titre. */
  intro?: string;
  /** Petit texte au-dessus du titre (étape, rubrique). */
  surtitre?: string;
  onRetour?: () => void;
  /** Actions fixées en bas de l'écran. */
  pied?: ReactNode;
  /** Élément à droite de l'en-tête. */
  actionEntete?: ReactNode;
  children?: ReactNode;
  testID?: string;
  /** Désactive le défilement (contenu déjà défilant). */
  fixe?: boolean;
  /** Bords protégés : le bas est géré par la barre d'onglets dans les onglets. */
  bords?: ('top' | 'bottom')[];
}

/** Gabarit d'écran : marges de 20 dp, en-tête avec retour, pied d'actions. */
export function Ecran({
  titre,
  intro,
  surtitre,
  onRetour,
  pied,
  actionEntete,
  children,
  testID,
  fixe,
  bords = ['top', 'bottom'],
}: PropsEcran) {
  const { t } = useTranslation();
  const boutonRetour = onRetour ? (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('commun.retour')}
      onPress={onRetour}
      hitSlop={4}
      className="h-12 w-12 items-center justify-center rounded-full bg-surface active:opacity-70"
    >
      <Icone icone={iconesInterface.retour} taille={22} ton="encre" />
    </Pressable>
  ) : null;

  // Avec un surtitre (parcours de démarrage), le titre reste grand et aligné à gauche.
  const enteteCompact = Boolean(titre) && !surtitre;

  const entete = enteteCompact ? (
    <View className="gap-3 px-ecran pb-4 pt-2">
      <View className="min-h-12 flex-row items-center gap-2">
        <View className="w-12">{boutonRetour}</View>
        <View className="flex-1">
          <Texte variante="titre-3" className="text-center">
            {titre}
          </Texte>
        </View>
        <View className="min-w-12 items-end">{actionEntete}</View>
      </View>
      {intro ? (
        <Texte variante="corps" ton="encre-douce">
          {intro}
        </Texte>
      ) : null}
    </View>
  ) : (
    <View className="gap-2 px-ecran pb-2 pt-2">
      {onRetour || actionEntete ? (
        <View className="min-h-12 flex-row items-center justify-between">
          {boutonRetour ?? <View />}
          {actionEntete}
        </View>
      ) : null}
      {surtitre ? (
        <Texte variante="petit" ton="encre-douce">
          {surtitre}
        </Texte>
      ) : null}
      {titre ? <Texte variante="titre-1">{titre}</Texte> : null}
      {intro ? (
        <Texte variante="corps" ton="encre-douce">
          {intro}
        </Texte>
      ) : null}
    </View>
  );

  return (
    <SafeAreaView edges={bords} className="flex-1 bg-fond" testID={testID}>
      {fixe ? (
        <View className="flex-1">
          {entete}
          {children}
        </View>
      ) : (
        <ScrollView contentContainerClassName="pb-8" keyboardShouldPersistTaps="handled">
          {entete}
          {children}
        </ScrollView>
      )}
      {pied ? <View className="gap-3 border-t border-encre-douce/30 px-ecran pb-2 pt-3">{pied}</View> : null}
    </SafeAreaView>
  );
}
