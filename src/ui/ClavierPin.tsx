import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { useTranslation } from 'react-i18next';

import { CoucheEtats, Decalage, useEtats } from './Etats';
import { Icone } from './Icone';
import { iconesInterface } from './icons';
import { Texte } from './Texte';
import { useCouleurs } from './theme';

export interface PropsClavierPin {
  /** Appelé avec les chiffres saisis dès que la longueur est atteinte ; la saisie est alors vidée. */
  onComplet: (pin: string) => void;
  longueur?: number;
  titre?: string;
  erreur?: string | null;
  /** Affiche la touche biométrie si fourni. */
  onBiometrie?: () => void;
  /** Nom lu par le lecteur d'écran (« Utiliser Face ID »…). */
  libelleBiometrie?: string;
  /** Icône de visage (Face ID, reconnaissance faciale) au lieu de l'empreinte. */
  visageBiometrie?: boolean;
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

type EtatPoint = 'rempli' | 'courant' | 'vide';

const RESSORT_POINT = { damping: 11, stiffness: 340, mass: 0.6 };

/**
 * Point de progression (D55), mêmes repères que la barre d'onglets : avant
 * (rempli, le disque indigo surgit avec un ressort), actif (le prochain
 * chiffre : anneau pervenche, un peu plus grand) et après (vide). En erreur,
 * l'anneau des points vides passe en terre. Mouvement réduit : pas de ressort
 * ni de changement de taille, les états restent visibles.
 */
function Point({ index, etat, erreur }: { index: number; etat: EtatPoint; erreur: boolean }) {
  const couleurs = useCouleurs();
  const reduit = useReducedMotion();
  const plein = useSharedValue(etat === 'rempli' ? 1 : 0);
  const courant = useSharedValue(etat === 'courant' ? 1 : 0);
  useEffect(() => {
    const cible = etat === 'rempli' ? 1 : 0;
    plein.set(reduit ? cible : cible === 1 ? withSpring(1, RESSORT_POINT) : withTiming(0, { duration: 140 }));
    courant.set(reduit ? (etat === 'courant' ? 1 : 0) : withTiming(etat === 'courant' ? 1 : 0, { duration: 180 }));
  }, [etat, reduit, plein, courant]);
  const anneau = useAnimatedStyle(() => ({ transform: [{ scale: reduit ? 1 : 1 + 0.25 * courant.get() }] }));
  const disque = useAnimatedStyle(() => ({ opacity: Math.min(1, plein.get() * 1.5), transform: [{ scale: plein.get() }] }));
  const bord = etat === 'courant' ? couleurs.pervenche : erreur ? couleurs.terre : couleurs['encre-douce'];
  return (
    <Animated.View
      testID={`pin-point-${index}`}
      style={[{ width: 16, height: 16, borderRadius: 8, borderWidth: 2, borderColor: etat === 'rempli' ? couleurs.indigo : bord }, anneau]}
    >
      <Animated.View
        testID={etat === 'rempli' ? `pin-point-${index}-rempli` : undefined}
        style={[{ position: 'absolute', left: -2, top: -2, width: 16, height: 16, borderRadius: 8, backgroundColor: couleurs.indigo }, disque]}
      />
    </Animated.View>
  );
}

/**
 * Clavier numérique pour un code à 6 chiffres. Les chiffres ne sont gardés
 * qu'en mémoire le temps de la saisie, jamais journalisés.
 */
export function ClavierPin({
  onComplet,
  longueur = 6,
  titre,
  erreur,
  onBiometrie,
  libelleBiometrie,
  visageBiometrie = false,
  desactive = false,
}: PropsClavierPin) {
  const { t } = useTranslation();
  const chiffres = useRef('');
  const [compte, setCompte] = useState(0);
  const reduit = useReducedMotion();
  // Les points tremblent quand une erreur arrive (code refusé).
  const secousse = useSharedValue(0);
  useEffect(() => {
    if (!erreur || reduit) return;
    secousse.set(
      withSequence(
        withTiming(-10, { duration: 60 }),
        withTiming(9, { duration: 70 }),
        withTiming(-6, { duration: 70 }),
        withTiming(4, { duration: 60 }),
        withTiming(0, { duration: 60 }),
      ),
    );
  }, [erreur, reduit, secousse]);
  const styleSecousse = useAnimatedStyle(() => ({ transform: [{ translateX: secousse.get() }] }));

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

      <Animated.View
        accessible
        accessibilityLabel={t('pin.progression', { n: compte, total: longueur })}
        accessibilityLiveRegion="polite"
        style={[{ flexDirection: 'row', alignItems: 'center', gap: 16, minHeight: 20 }, styleSecousse]}
        testID="pin-progression"
      >
        {Array.from({ length: longueur }, (_, i) => (
          <Point
            key={i}
            index={i}
            etat={i < compte ? 'rempli' : i === compte && !desactive ? 'courant' : 'vide'}
            erreur={Boolean(erreur) && compte === 0}
          />
        ))}
      </Animated.View>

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
            <Touche
              testID="pin-biometrie"
              libelle={libelleBiometrie ?? t('pin.biometrie', { nom: t('biometrie.autre') })}
              desactive={desactive}
              onPress={onBiometrie}
            >
              <Icone icone={visageBiometrie ? iconesInterface.biometrieVisage : iconesInterface.biometrie} ton="indigo" />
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
