import { useState } from 'react';
import { AccessibilityInfo, Pressable, View } from 'react-native';
import Animated, { ReduceMotion, ZoomIn } from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { useTranslation } from 'react-i18next';

import { ajouterJours, type DateCivile } from '@/domain/dates';
import { estComprimeActif, estPris, nombreComprimes, positionDuJour } from '@/domain/pilule';
import type { Plaquette, Prise } from '@/domain/types';
import { aria, Bouton, CoucheEtats, Decalage, Icone, iconesInterface, libelleJourSemaine, Texte, useEtats, useEntree } from '@/ui';

export interface PropsGrillePlaquette {
  plaquette: Plaquette;
  prises: readonly Prise[];
  jour: DateCivile;
  progestative: boolean;
  onBasculer: (position: number, pris: boolean) => Promise<void>;
  /** `false` en pleine largeur dans une carte (D62) : ni marges d'écran, ni fond propre. */
  marge?: boolean;
}

type EtatComprime = 'pris' | 'aujourdhui' | 'manque' | 'futur';

function etatComprime(pris: boolean, position: number, positionAujourdhui: number): EtatComprime {
  if (pris) return 'pris';
  if (position === positionAujourdhui) return 'aujourdhui';
  return position < positionAujourdhui ? 'manque' : 'futur';
}

/** Forme et contenu distinguent les états, pas seulement la couleur. */
const classesCase: Record<EtatComprime, string> = {
  pris: 'bg-indigo',
  aujourdhui: 'border-2 border-pervenche bg-fond',
  manque: 'border-2 border-dashed border-terre bg-rose-pale',
  futur: 'bg-fond',
};

interface PropsComprime {
  position: number;
  etat: EtatComprime;
  actif: boolean;
  libelle: string;
  onPress: () => void;
}

/**
 * Un comprimé, avec les états communs (D50, D54) : voile sur la pastille,
 * appui qui rétrécit, pastille qui monte au survol, focus clavier. Un comprimé
 * futur n'est pas touchable : aucun état.
 */
function Comprime({ position, etat, actif, libelle, onPress }: PropsComprime) {
  const siMouvement = useEntree();
  const etats = useEtats({ echelle: 0.88 });
  const futur = etat === 'futur';
  const pris = etat === 'pris';
  const pastille = (
    <View className={`h-11 w-11 items-center justify-center ${actif ? 'rounded-full' : 'rounded-xl'} ${classesCase[etat]}`}>
      {futur ? null : <CoucheEtats etats={etats} rayon={actif ? 22 : 12} sombre={pris} />}
      {pris ? (
        <Animated.View entering={siMouvement(ZoomIn.springify().damping(12).reduceMotion(ReduceMotion.System))}>
          <Icone icone={iconesInterface.valide} ton="sur-indigo" taille={22} />
        </Animated.View>
      ) : (
        <Texte variante="etiquette" ton={futur ? 'encre-douce' : 'encre'}>
          {String(position)}
        </Texte>
      )}
    </View>
  );
  return (
    <Animated.View style={[{ flex: 1 }, futur ? null : etats.style]}>
      <Pressable
        testID={`comprime-${position}`}
        accessibilityRole="checkbox"
        accessibilityLabel={libelle}
        accessibilityState={{ checked: pris, disabled: futur }}
        {...aria({ checked: pris, disabled: futur })}
        disabled={futur}
        onPress={onPress}
        {...(futur ? {} : etats.gestes)}
        className="h-12 items-center justify-center"
      >
        {futur ? (
          pastille
        ) : (
          <Decalage etats={etats} y={-2}>
            {pastille}
          </Decalage>
        )}
      </Pressable>
    </Animated.View>
  );
}

/**
 * Grille de la plaquette, 7 comprimés par ligne. Un toucher confirme la prise
 * d'un comprimé du jour ou passé ; un second toucher l'annule.
 */
export function GrillePlaquette({ plaquette, prises, jour, progestative, onBasculer, marge = true }: PropsGrillePlaquette) {
  const bord = marge ? 'px-ecran' : 'px-5';
  const { t } = useTranslation();
  const [dernier, setDernier] = useState<{ position: number; pris: boolean } | null>(null);
  const total = nombreComprimes(plaquette.format);
  const positionAujourdhui = positionDuJour(plaquette, jour);
  const lignes: number[][] = [];
  for (let debut = 1; debut <= total; debut += 7) {
    lignes.push(Array.from({ length: 7 }, (_, i) => debut + i));
  }

  const basculer = async (position: number, pris: boolean) => {
    await onBasculer(position, pris);
    setDernier({ position, pris });
    if (pris) void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    AccessibilityInfo.announceForAccessibility(
      t(pris ? 'plaquette.priseConfirmee' : 'plaquette.priseAnnulee', { n: position }),
    );
  };

  return (
    <View className="gap-3" testID="grille-plaquette">
      <View className={`gap-2 p-2 ${marge ? 'mx-ecran rounded-carte bg-surface' : ''}`}>
        {lignes.map((ligne) => (
          <View key={ligne[0]} className="flex-row">
            {ligne.map((position) => {
              const pris = estPris(prises, plaquette.id, position);
              const etat = etatComprime(pris, position, positionAujourdhui);
              const actif = estComprimeActif(plaquette.format, position, progestative);
              const date = ajouterJours(plaquette.debut, position - 1);
              const libelle = [
                t('plaquette.comprime', { n: position }),
                libelleJourSemaine(t, date),
                t(`plaquette.etats.${etat}`),
                actif ? null : t('plaquette.sansHormone'),
              ]
                .filter(Boolean)
                .join(', ');
              return (
                <Comprime
                  key={position}
                  position={position}
                  etat={etat}
                  actif={actif}
                  libelle={libelle}
                  onPress={() => void basculer(position, !pris)}
                />
              );
            })}
          </View>
        ))}
      </View>
      {plaquette.format === '21' ? (
        <View className={bord}>
          <Texte variante="petit" ton="encre-douce">
            {t('plaquette.pause')}
          </Texte>
        </View>
      ) : null}
      {dernier ? (
        <View className={`flex-row items-center justify-between gap-3 ${bord}`} testID="annonce-prise">
          <View className="flex-1">
            <Texte variante="petit">
              {t(dernier.pris ? 'plaquette.priseConfirmee' : 'plaquette.priseAnnulee', { n: dernier.position })}
            </Texte>
          </View>
          <Bouton
            testID="annuler-prise"
            variante="discret"
            libelle={t('commun.annuler')}
            onPress={() => {
              const { position, pris } = dernier;
              void onBasculer(position, !pris).then(() => setDernier(null));
            }}
          />
        </View>
      ) : null}
    </View>
  );
}
