import { useState } from 'react';
import { AccessibilityInfo, Pressable, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useTranslation } from 'react-i18next';

import { ajouterJours, type DateCivile } from '@/domain/dates';
import { estComprimeActif, estPris, nombreComprimes, positionDuJour } from '@/domain/pilule';
import type { Plaquette, Prise } from '@/domain/types';
import { Bouton, Icone, iconesInterface, libelleJourSemaine, Texte } from '@/ui';

export interface PropsGrillePlaquette {
  plaquette: Plaquette;
  prises: readonly Prise[];
  jour: DateCivile;
  progestative: boolean;
  onBasculer: (position: number, pris: boolean) => Promise<void>;
}

type EtatComprime = 'pris' | 'aujourdhui' | 'manque' | 'futur';

function etatComprime(pris: boolean, position: number, positionAujourdhui: number): EtatComprime {
  if (pris) return 'pris';
  if (position === positionAujourdhui) return 'aujourdhui';
  return position < positionAujourdhui ? 'manque' : 'futur';
}

/** Forme et contenu distinguent les états, pas seulement la couleur. */
const classesCase: Record<EtatComprime, string> = {
  pris: 'border-2 border-indigo bg-indigo',
  aujourdhui: 'border-2 border-indigo bg-surface',
  manque: 'border-2 border-dashed border-ocre bg-surface',
  futur: 'border border-encre-douce/40 bg-surface',
};

/**
 * Grille de la plaquette, 7 comprimés par ligne. Un toucher confirme la prise
 * d'un comprimé du jour ou passé ; un second toucher l'annule.
 */
export function GrillePlaquette({ plaquette, prises, jour, progestative, onBasculer }: PropsGrillePlaquette) {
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
      <View className="gap-2 px-3">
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
                <Pressable
                  key={position}
                  testID={`comprime-${position}`}
                  accessibilityRole="checkbox"
                  accessibilityLabel={libelle}
                  accessibilityState={{ checked: pris, disabled: etat === 'futur' }}
                  disabled={etat === 'futur'}
                  onPress={() => void basculer(position, !pris)}
                  className="h-12 flex-1 items-center justify-center"
                >
                  <View
                    className={`h-11 w-11 items-center justify-center ${actif ? 'rounded-full' : 'rounded-champ'} ${classesCase[etat]}`}
                  >
                    {pris ? (
                      <Icone icone={iconesInterface.valide} ton="sur-indigo" taille={22} />
                    ) : (
                      <Texte variante="etiquette" ton={etat === 'futur' ? 'encre-douce' : 'encre'}>
                        {String(position)}
                      </Texte>
                    )}
                  </View>
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>
      {plaquette.format === '21' ? (
        <View className="px-ecran">
          <Texte variante="petit" ton="encre-douce">
            {t('plaquette.pause')}
          </Texte>
        </View>
      ) : null}
      {dernier ? (
        <View className="flex-row items-center justify-between gap-3 px-ecran" testID="annonce-prise">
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
