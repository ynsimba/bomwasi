import { useRef, useState, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import Animated from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { useTranslation } from 'react-i18next';

import { CoucheEtats, Decalage, useEtats } from './Etats';
import { Icone } from './Icone';
import { iconesInterface } from './icons';
import { Texte } from './Texte';

export interface PropsClavierPin {
  /** Appelé avec les chiffres saisis dès que la longueur est atteinte ; la saisie est alors vidée. */
  onComplet: (pin: string) => void;
  longueur?: number;
  titre?: string;
  erreur?: string | null;
  /** Affiche la touche biométrie si fourni. */
  onBiometrie?: () => void;
  desactive?: boolean;
}

const LIGNES = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
] as const;

function retourLeger() {
  try {
    void Promise.resolve(Haptics.selectionAsync()).catch(() => undefined);
  } catch {
    // Retour haptique indisponible : sans conséquence.
  }
}

interface PropsTouche {
  libelle: string;
  onPress: () => void;
  onLongPress?: () => void;
  aide?: string;
  desactive: boolean;
  children: ReactNode;
  testID?: string;
}

/** Touche avec les états communs (D50) : voile, appui qui rétrécit, chiffre qui grossit au survol, focus clavier. */
function Touche({ libelle, onPress, onLongPress, aide, desactive, children, testID }: PropsTouche) {
  const etats = useEtats({ echelle: 0.92 });
  return (
    <Animated.View style={etats.style}>
      <Pressable
        testID={testID}
        accessibilityRole="button"
        accessibilityLabel={libelle}
        accessibilityHint={aide}
        accessibilityState={{ disabled: desactive }}
        disabled={desactive}
        onPress={onPress}
        onLongPress={onLongPress}
        {...etats.gestes}
        className="h-16 w-20 items-center justify-center rounded-full bg-surface"
      >
        <CoucheEtats etats={etats} rayon={32} />
        <Decalage etats={etats} echelle={1.1}>
          {children}
        </Decalage>
      </Pressable>
    </Animated.View>
  );
}

/**
 * Clavier numérique pour un code à 6 chiffres. Les chiffres ne sont gardés
 * qu'en mémoire le temps de la saisie, jamais journalisés.
 */
export function ClavierPin({ onComplet, longueur = 6, titre, erreur, onBiometrie, desactive = false }: PropsClavierPin) {
  const { t } = useTranslation();
  const chiffres = useRef('');
  const [compte, setCompte] = useState(0);

  const ajouter = (c: string) => {
    if (desactive) return;
    retourLeger();
    const suite = chiffres.current + c;
    if (suite.length >= longueur) {
      chiffres.current = '';
      setCompte(0);
      onComplet(suite.slice(0, longueur));
      return;
    }
    chiffres.current = suite;
    setCompte(suite.length);
  };

  const effacer = () => {
    chiffres.current = chiffres.current.slice(0, -1);
    setCompte(chiffres.current.length);
  };

  const toutEffacer = () => {
    chiffres.current = '';
    setCompte(0);
  };

  return (
    <View className="items-center gap-6">
      <Texte variante="titre-3" className="text-center">
        {titre ?? t('pin.titre')}
      </Texte>

      <View
        accessible
        accessibilityLabel={t('pin.progression', { n: compte, total: longueur })}
        accessibilityLiveRegion="polite"
        className="flex-row gap-4"
        testID="pin-progression"
      >
        {Array.from({ length: longueur }, (_, i) => (
          <View key={i} className={`h-4 w-4 rounded-full ${i < compte ? 'bg-indigo' : 'border-2 border-encre-douce'}`} />
        ))}
      </View>

      {erreur ? (
        <View className="flex-row items-start gap-2 px-5" accessibilityLiveRegion="assertive">
          <Icone icone={iconesInterface.alerte} taille={22} ton="terre" />
          <View className="shrink">
            <Texte variante="corps">{erreur}</Texte>
          </View>
        </View>
      ) : null}

      <View className="gap-3">
        {LIGNES.map((ligne) => (
          <View key={ligne.join('')} className="flex-row gap-4">
            {ligne.map((c) => (
              <Touche key={c} testID={`pin-${c}`} libelle={c} desactive={desactive} onPress={() => ajouter(c)}>
                <Texte variante="titre-2">{c}</Texte>
              </Touche>
            ))}
          </View>
        ))}
        <View className="flex-row gap-4">
          {onBiometrie ? (
            <Touche libelle={t('pin.biometrie')} desactive={desactive} onPress={onBiometrie}>
              <Icone icone={iconesInterface.biometrie} ton="indigo" />
            </Touche>
          ) : (
            <View className="h-16 w-20" />
          )}
          <Touche testID="pin-0" libelle="0" desactive={desactive} onPress={() => ajouter('0')}>
            <Texte variante="titre-2">0</Texte>
          </Touche>
          <Touche
            testID="pin-effacer"
            libelle={t('pin.effacer')}
            aide={t('pin.effacerAide')}
            desactive={desactive || compte === 0}
            onPress={effacer}
            onLongPress={toutEffacer}
          >
            <Icone icone={iconesInterface.effacer} ton={compte === 0 ? 'encre-douce' : 'encre'} />
          </Touche>
        </View>
      </View>
    </View>
  );
}
