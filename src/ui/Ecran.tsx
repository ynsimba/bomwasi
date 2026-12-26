import { Children, isValidElement, type ReactNode } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, ReduceMotion } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { Icone } from './Icone';
import { iconesInterface } from './icons';
import { CoucheEtats, Decalage, useEtats } from './Etats';
import { Texte } from './Texte';
import { useEntree } from './Apparition';

export interface PropsEcran {
  titre?: string;
  /** Titre affiché à la place du texte (logo dans le titre) ; `titre` reste lu par le lecteur d'écran. */
  titreVisuel?: ReactNode;
  /** Texte sous le titre. */
  intro?: string;
  /** Petit texte au-dessus du titre (étape, rubrique). */
  surtitre?: string;
  /** Élément posé au-dessus du surtitre et du grand titre (logo). */
  avantTitre?: ReactNode;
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

/** Les blocs d'un écran arrivent l'un après l'autre, puis tous ensemble au-delà du sixième. */
const PAS_ENTREE = 55;
const DUREE_ENTREE = 380;

function entreeBloc(rang: number) {
  return FadeInDown.delay(80 + Math.min(rang, 6) * PAS_ENTREE)
    .duration(DUREE_ENTREE)
    .reduceMotion(ReduceMotion.System);
}

/**
 * Gabarit d'écran : marges de 20 dp, en-tête avec retour, pied d'actions.
 * À l'ouverture, l'en-tête apparaît en fondu et chaque bloc du contenu monte
 * légèrement, en cascade (mouvement réduit : tout est affiché d'emblée).
 */
export function Ecran({
  titre,
  titreVisuel,
  intro,
  surtitre,
  avantTitre,
  onRetour,
  pied,
  actionEntete,
  children,
  testID,
  fixe,
  bords = ['top', 'bottom'],
}: PropsEcran) {
  const siMouvement = useEntree();
  const { t } = useTranslation();
  const etatsRetour = useEtats({ echelle: 0.9 });
  const blocs = Children.toArray(children).map((enfant, rang) => (
    <Animated.View key={isValidElement(enfant) && enfant.key !== null ? enfant.key : rang} entering={siMouvement(entreeBloc(rang))}>
      {enfant}
    </Animated.View>
  ));
  const boutonRetour = onRetour ? (
    <Animated.View style={etatsRetour.style}>
    <Pressable
      {...etatsRetour.gestes}
      accessibilityRole="button"
      accessibilityLabel={t('commun.retour')}
      onPress={onRetour}
      hitSlop={4}
      className="h-12 w-12 items-center justify-center rounded-full bg-surface"
    >
      <CoucheEtats etats={etatsRetour} rayon={24} />
      <Decalage etats={etatsRetour} x={-2}>
        <Icone icone={iconesInterface.retour} taille={22} ton="encre" />
      </Decalage>
    </Pressable>
    </Animated.View>
  ) : null;

  // Avec un surtitre (parcours de démarrage) ou un titre visuel (logo), le titre reste grand et aligné à gauche.
  const enteteCompact = Boolean(titre) && !surtitre && !titreVisuel && !avantTitre;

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
      {avantTitre ? <View className="pb-2 pt-2">{avantTitre}</View> : null}
      {surtitre ? (
        <Texte variante="petit" ton="encre-douce">
          {surtitre}
        </Texte>
      ) : null}
      {titre && titreVisuel ? (
        <View accessible accessibilityRole="header" accessibilityLabel={titre}>
          {titreVisuel}
        </View>
      ) : titre ? (
        <Texte variante="titre-1">{titre}</Texte>
      ) : null}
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
          <Animated.View entering={siMouvement(FadeIn.delay(80).duration(DUREE_ENTREE).reduceMotion(ReduceMotion.System))} style={{ flex: 1 }}>
            {children}
          </Animated.View>
        </View>
      ) : (
        <ScrollView contentContainerClassName="pb-8" keyboardShouldPersistTaps="handled">
          <Animated.View entering={siMouvement(FadeIn.duration(260).reduceMotion(ReduceMotion.System))}>{entete}</Animated.View>
          {blocs}
        </ScrollView>
      )}
      {pied ? (
        <Animated.View entering={siMouvement(entreeBloc(blocs.length))}>
          <View className="gap-3 px-ecran pb-2 pt-3">{pied}</View>
        </Animated.View>
      ) : null}
    </SafeAreaView>
  );
}
