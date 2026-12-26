import { Children, Fragment, isValidElement, type ReactElement, type ReactNode } from 'react';
import { View } from 'react-native';
import Animated, { ReduceMotion, ZoomIn } from 'react-native-reanimated';

import { Icone } from './Icone';
import type { LucideIcon } from './icons';
import type { NomJeton } from './jetons';
import { Texte } from './Texte';
import { useEntree } from './Apparition';

export interface PropsCarteReglage {
  icone: LucideIcon;
  /** Fond de la pastille d'icône (classe Tailwind, ex. `bg-lilas`). */
  fond: string;
  /** Ton de l'icône. */
  ton: NomJeton;
  titre: string;
  aide?: string;
  /** Contenu sous l'en-tête, dans les marges de la carte. */
  children?: ReactNode;
  /** Lignes pleine largeur (LigneListe, Interrupteur) en bas de la carte, séparées par un filet. */
  lignes?: ReactNode;
  testID?: string;
}

/** Aplatis les fragments pour placer un filet entre chaque vraie ligne. */
function aplatir(enfants: ReactNode): ReactNode[] {
  return Children.toArray(enfants).flatMap((enfant) =>
    isValidElement(enfant) && enfant.type === Fragment
      ? aplatir((enfant as ReactElement<{ children?: ReactNode }>).props.children)
      : [enfant],
  );
}

export interface PropsEnteteReglage {
  icone: LucideIcon;
  fond: string;
  ton: NomJeton;
  titre: string;
  aide?: string;
  /** Ajoute les marges de l'écran (en-tête posé hors d'une carte, D62). */
  marge?: boolean;
  testID?: string;
}

/** En-tête des cartes de réglage : pastille d'icône qui surgit avec un ressort, titre, aide. */
export function EnteteReglage({ icone, fond, ton, titre, aide, marge = false, testID }: PropsEnteteReglage) {
  const siMouvement = useEntree();
  return (
    <View className={`flex-row items-center gap-3 ${marge ? 'px-ecran' : ''}`} testID={testID}>
      <Animated.View entering={siMouvement(ZoomIn.delay(160).springify().damping(13).reduceMotion(ReduceMotion.System))}>
        <View className={`h-12 w-12 items-center justify-center rounded-full ${fond}`}>
          <Icone icone={icone} taille={22} ton={ton} />
        </View>
      </Animated.View>
      <View className="flex-1 gap-0.5">
        <Texte variante="titre-3">{titre}</Texte>
        {aide ? (
          <Texte variante="petit" ton="encre-douce">
            {aide}
          </Texte>
        ) : null}
      </View>
    </View>
  );
}

/**
 * Carte de réglage (D58, D59) : pastille d'icône colorée qui surgit avec un
 * ressort, titre, aide, puis le contenu et/ou des lignes pleine largeur.
 * Mouvement réduit : la pastille est là d'emblée.
 */
export function CarteReglage({ icone, fond, ton, titre, aide, children, lignes, testID }: PropsCarteReglage) {
  const rangees = aplatir(lignes);
  return (
    <View className="mx-ecran mb-4 overflow-hidden rounded-carte bg-surface" testID={testID}>
      <View className={`gap-4 px-5 pt-5 ${rangees.length > 0 ? 'pb-2' : 'pb-5'}`}>
        <EnteteReglage icone={icone} fond={fond} ton={ton} titre={titre} aide={aide} />
        {children}
      </View>
      {rangees.map((ligne, i) => (
        <Fragment key={i}>
          {i > 0 ? <View className="mx-5 h-px bg-encre/10" /> : null}
          {ligne}
        </Fragment>
      ))}
      {rangees.length > 0 ? <View className="h-2" /> : null}
    </View>
  );
}
