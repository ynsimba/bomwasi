import { useEffect, useState } from 'react';
import { Pressable, View, type LayoutChangeEvent } from 'react-native';
import Animated, {
  Easing,
  FadeInDown,
  ReduceMotion,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
  ZoomIn,
} from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';

import type { NatureJour } from '@/domain/cycle';
import { ajouterJours, jourSemaine, type DateCivile } from '@/domain/dates';
import { Degrade, libelleJourSemaine, ombres, Texte, useCouleurs, usePression, useEntree } from '@/ui';

export interface PropsBandeSemaine {
  jour: DateCivile;
  aUneNote: (date: DateCivile) => boolean;
  /** Nature du jour dans le cycle (règles, estimations), comme dans le calendrier. */
  natureDe?: (date: DateCivile) => NatureJour;
  /** Toucher un jour passé ou aujourd'hui ouvre sa saisie ; le futur n'est pas saisissable. */
  onChoisir: (date: DateCivile) => void;
}

/** Les trois jours avant et après aujourd'hui. */
export const DECALAGES_SEMAINE = [-3, -2, -1, 0, 1, 2, 3] as const;

/** Les jours apparaissent en onde depuis aujourd'hui. */
const PAS_ONDE = 60;

/**
 * Repère de la nature du jour sous son initiale, aux couleurs de l'anneau :
 * trait plein pour les règles notées, trait pâle pour les règles estimées,
 * trait bleu pour la période fertile estimée, point pour des traces.
 * Il s'étire à l'apparition et quand la nature change.
 */
function Repere({ nature, delai }: { nature: NatureJour; delai: number }) {
  const couleurs = useCouleurs();
  const reduit = useReducedMotion();
  const v = useSharedValue(reduit ? 1 : 0);
  useEffect(() => {
    if (reduit) {
      v.set(1);
      return;
    }
    v.set(0);
    v.set(withDelay(delai, withTiming(1, { duration: 360, easing: Easing.out(Easing.cubic) })));
  }, [nature, delai, reduit, v]);
  const style = useAnimatedStyle(() => ({ opacity: v.get(), transform: [{ scaleX: v.get() }] }));

  const forme =
    nature === 'regles'
      ? { width: 20, backgroundColor: couleurs.terre, opacity: 1 }
      : nature === 'regles_estimees'
        ? { width: 20, backgroundColor: couleurs.rose, opacity: 0.4 }
        : nature === 'fertile_estimee'
          ? { width: 20, backgroundColor: couleurs.pervenche, opacity: 1 }
          : nature === 'spotting'
            ? { width: 6, backgroundColor: couleurs.terre, opacity: 1 }
            : null;
  return (
    <View className="h-1.5 items-center justify-center">
      {forme ? (
        <Animated.View style={style}>
          <View style={{ height: 6, borderRadius: 3, width: forme.width, backgroundColor: forme.backgroundColor, opacity: forme.opacity }} />
        </Animated.View>
      ) : null}
    </View>
  );
}

interface PropsJour {
  date: DateCivile;
  decalage: number;
  note: boolean;
  nature: NatureJour;
  onChoisir: (date: DateCivile) => void;
}

function Jour({ date, decalage, note, nature, onChoisir }: PropsJour) {
  const siMouvement = useEntree();
  const { t } = useTranslation();
  const pression = usePression(0.92);
  const initiales = t('dates.joursCourts', { returnObjects: true });
  const estAujourdhui = decalage === 0;
  const futur = decalage > 0;
  const delai = Math.abs(decalage) * PAS_ONDE;
  // Largeur de la capsule du jour : son dégradé garde des bouts parfaitement ronds.
  const [largeur, setLargeur] = useState(48);
  const libelle = [
    libelleJourSemaine(t, date),
    estAujourdhui ? t('date.aujourdhui') : null,
    nature === 'autre' ? null : t(`fleuve.natures.${nature}`),
    note && nature !== 'regles' && nature !== 'spotting' ? t('calendrier.noteePresente') : null,
  ]
    .filter(Boolean)
    .join(', ');

  const entree = estAujourdhui
    ? ZoomIn.springify().damping(14).reduceMotion(ReduceMotion.System)
    : FadeInDown.delay(delai).duration(320).reduceMotion(ReduceMotion.System);

  return (
    <Animated.View entering={siMouvement(entree)} style={{ flex: 1 }}>
      <Animated.View style={pression.style}>
        <Pressable
          testID={`semaine-${date}`}
          accessibilityRole="button"
          accessibilityLabel={libelle}
          accessibilityState={{ disabled: futur, selected: estAujourdhui }}
          disabled={futur}
          onPress={() => onChoisir(date)}
          onPressIn={pression.onPressIn}
          onPressOut={pression.onPressOut}
          onLayout={estAujourdhui ? (e: LayoutChangeEvent) => setLargeur(e.nativeEvent.layout.width) : undefined}
          className={`min-h-20 items-center justify-center gap-1 rounded-full py-2.5 ${estAujourdhui ? 'mx-0.5 overflow-hidden' : ''}`}
          style={estAujourdhui ? { boxShadow: ombres.pastille } : undefined}
        >
          {estAujourdhui ? <Degrade arrets={[{ couleur: 'rose-pale' }, { couleur: 'lilas' }]} sens="vertical" rayon={largeur / 2} /> : null}
          {/* Jour noté : le chiffre passe dans un disque plein, qui surgit à l'enregistrement. */}
          <View className="h-9 w-9 items-center justify-center">
            {note ? (
              <Animated.View
                entering={siMouvement(ZoomIn.delay(delai + 150).springify().damping(12).reduceMotion(ReduceMotion.System))}
                style={{ position: 'absolute' }}
              >
                <View testID={`semaine-note-${date}`} className="h-9 w-9 rounded-full bg-indigo" />
              </Animated.View>
            ) : null}
            <Texte
              variante={estAujourdhui || note ? 'corps-fort' : 'corps'}
              ton={note ? 'sur-indigo' : futur ? 'encre-douce' : 'encre'}
              maxFontSizeMultiplier={1.4}
            >
              {Number(date.slice(8, 10))}
            </Texte>
          </View>
          <Texte variante="petit" ton={estAujourdhui ? 'encre' : 'encre-douce'} maxFontSizeMultiplier={1.4}>
            {initiales[jourSemaine(date)] ?? ''}
          </Texte>
          <Repere nature={nature} delai={delai + 200} />
        </Pressable>
      </Animated.View>
    </Animated.View>
  );
}

/**
 * Bande de la semaine (D41, D48) : trois jours avant et après aujourd'hui.
 * Les jours arrivent en onde depuis aujourd'hui, dont la capsule en dégradé
 * (même largeur que les autres jours) surgit ;
 * chaque jour porte le repère de sa nature dans le cycle, et la coche d'un
 * jour noté (chiffre dans un disque plein) surgit à l'enregistrement. Le lendemain, toute la bande se
 * renouvelle. Mouvement réduit : affichage direct.
 */
export function BandeSemaine({ jour, aUneNote, natureDe, onChoisir }: PropsBandeSemaine) {
  return (
    <View className="flex-row items-stretch px-3" testID="bande-semaine">
      {DECALAGES_SEMAINE.map((decalage) => {
        const d = ajouterJours(jour, decalage);
        return (
          <Jour key={d} date={d} decalage={decalage} note={aUneNote(d)} nature={natureDe ? natureDe(d) : 'autre'} onChoisir={onChoisir} />
        );
      })}
    </View>
  );
}
