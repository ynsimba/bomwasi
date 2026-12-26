import { useState } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { FadeInLeft, FadeInRight, ReduceMotion } from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';

import type { NatureJour } from '@/domain/cycle';
import { ajouterJours, comparerMois, decalerMois, grilleMois, type DateCivile, type MoisCivil } from '@/domain/dates';
import { BoutonIcone, CoucheEtats, Decalage, Feuille, Icone, iconesInterface, iconesMetier, libelleDateLong, libelleMois, Puce, Texte, useEtats, useEntree } from '@/ui';

export interface PropsCalendrierMois {
  mois: MoisCivil;
  onChangerMois: (mois: MoisCivil) => void;
  min: MoisCivil;
  max: MoisCivil;
  jour: DateCivile;
  natureDe: (date: DateCivile) => NatureJour;
  aUneNote: (date: DateCivile) => boolean;
  onChoisir: (date: DateCivile) => void;
}

type TonCase = 'encre' | 'encre-douce' | 'terre' | 'ocre-texte';

/** Forme et couleur de la case : jamais la couleur seule (SPEC §2.7). */
function classesCase(nature: NatureJour, horsMois: boolean): { fond: string; ton: TonCase } {
  switch (nature) {
    case 'regles':
      return { fond: 'bg-rose-pale', ton: 'terre' };
    case 'regles_estimees':
      return { fond: 'border-2 border-dashed border-rose', ton: 'terre' };
    case 'fertile_estimee':
      return { fond: 'bg-ocre', ton: 'ocre-texte' };
    default:
      return horsMois ? { fond: '', ton: 'encre-douce' } : { fond: 'bg-fond', ton: 'encre' };
  }
}

/** Échantillon de légende, mêmes formes que les cases. */
export function Pastille({ nature }: { nature: NatureJour }) {
  return <View className={`h-4 w-4 rounded-full ${classesCase(nature, false).fond}`} />;
}

/** Complète la grille avec les jours des mois voisins, affichés en retrait. */
function grilleComplete(mois: MoisCivil): { date: DateCivile; horsMois: boolean }[][] {
  const semaines = grilleMois(mois);
  const premiereSemaine = semaines[0] ?? [];
  const indexPremier = premiereSemaine.findIndex((d) => d !== null);
  const premier = premiereSemaine[indexPremier];
  if (!premier) return [];
  return semaines.map((semaine, i) =>
    semaine.map((d, j) => ({
      date: d ?? ajouterJours(premier, i * 7 + j - indexPremier),
      horsMois: d === null,
    })),
  );
}

function listeMois(min: MoisCivil, max: MoisCivil): MoisCivil[] {
  const liste: MoisCivil[] = [];
  for (let m = min; comparerMois(m, max) <= 0; m = decalerMois(m, 1)) liste.push(m);
  return liste;
}

interface PropsCase {
  date: DateCivile;
  horsMois: boolean;
  libelle: string;
  estAujourdhui: boolean;
  fond: string;
  ton: TonCase;
  /** Traces notées : point sous le chiffre. */
  spotting: boolean;
  /** Autre note : trait sous le chiffre. */
  trait: boolean;
  onChoisir: (date: DateCivile) => void;
}

/**
 * Case du calendrier, avec les états communs (D50, D51) : voile et anneau de
 * focus sur le disque, appui qui rétrécit, disque qui monte au survol pendant
 * que le repère reste en place.
 */
function CaseCalendrier({ date, horsMois, libelle, estAujourdhui, fond, ton, spotting, trait, onChoisir }: PropsCase) {
  const etats = useEtats({ echelle: 0.9 });
  return (
    <Animated.View style={[{ flex: 1 }, etats.style]}>
      <Pressable
        testID={horsMois ? `cal-voisin-${date}` : `cal-${date}`}
        accessibilityRole="button"
        accessibilityLabel={libelle}
        accessibilityState={{ selected: estAujourdhui }}
        onPress={() => onChoisir(date)}
        {...etats.gestes}
        className={`min-h-14 items-center justify-center ${horsMois ? 'opacity-60' : ''}`}
      >
        <Decalage etats={etats} y={-2}>
          <View className={`h-12 w-12 items-center justify-center rounded-full ${fond} ${estAujourdhui ? 'border-2 border-pervenche' : ''}`}>
            <CoucheEtats etats={etats} rayon={24} />
            <Texte variante={estAujourdhui ? 'corps-fort' : 'corps'} ton={ton} maxFontSizeMultiplier={1.4}>
              {Number(date.slice(8, 10))}
            </Texte>
          </View>
        </Decalage>
        <View className="h-1.5 flex-row items-center justify-center">
          {spotting ? <View className="h-1.5 w-1.5 rounded-full bg-terre" /> : null}
          {trait ? <View className="h-0.5 w-4 rounded-full bg-indigo" /> : null}
        </View>
      </Pressable>
    </Animated.View>
  );
}

export function CalendrierMois({ mois, onChangerMois, min, max, jour, natureDe, aUneNote, onChoisir }: PropsCalendrierMois) {
  const siMouvement = useEntree();
  const { t } = useTranslation();
  const [choixMois, setChoixMois] = useState(false);
  const etatsMois = useEtats({ echelle: 0.96 });
  const precedent = decalerMois(mois, -1);
  const suivant = decalerMois(mois, 1);
  const peutReculer = comparerMois(precedent, min) >= 0;
  const peutAvancer = comparerMois(suivant, max) <= 0;
  const joursCourts = t('dates.joursCourts', { returnObjects: true });
  const nomMois = libelleMois(t, mois).replace(String(mois.annee), '').trim();
  // Sens du dernier changement de mois : la grille arrive du côté où l'on va.
  const [suivi, setSuivi] = useState({ mois, sens: 1 });
  if (comparerMois(suivi.mois, mois) !== 0) setSuivi({ mois, sens: comparerMois(mois, suivi.mois) });
  const entreeGrille = (suivi.sens >= 0 ? FadeInRight : FadeInLeft).duration(280).reduceMotion(ReduceMotion.System);
  const cleMois = `${mois.annee}-${mois.mois}`;

  const fleche = (sens: 'precedent' | 'suivant') => {
    const actif = sens === 'precedent' ? peutReculer : peutAvancer;
    return (
      <BoutonIcone
        testID={`mois-${sens}`}
        icone={sens === 'precedent' ? iconesInterface.precedent : iconesInterface.suivant}
        libelle={t(sens === 'precedent' ? 'date.moisPrecedent' : 'date.moisSuivant')}
        desactive={!actif}
        decalage={{ x: sens === 'precedent' ? -3 : 3 }}
        onPress={() => onChangerMois(sens === 'precedent' ? precedent : suivant)}
      />
    );
  };

  return (
    <View className="mx-ecran gap-2 rounded-carte bg-surface px-2 pb-4 pt-2" testID="calendrier">
      <View className="flex-row items-center justify-between gap-2">
        <Animated.View style={[{ flexShrink: 1 }, etatsMois.style]}>
          <Pressable
            testID="choisir-mois"
            accessibilityRole="button"
            accessibilityLabel={`${libelleMois(t, mois)}. ${t('calendrier.choisirMois')}`}
            onPress={() => setChoixMois(true)}
            {...etatsMois.gestes}
            className="min-h-12 flex-row items-center gap-2 rounded-full px-2"
          >
            <CoucheEtats etats={etatsMois} rayon={24} />
            <Icone icone={iconesMetier.calendrier} taille={22} ton="encre" />
            <View accessibilityLiveRegion="polite" className="shrink">
              <Texte variante="titre-3">{nomMois}</Texte>
            </View>
            <Decalage etats={etatsMois} y={2}>
              <Icone icone={iconesInterface.deroulant} taille={22} ton="encre" />
            </Decalage>
          </Pressable>
        </Animated.View>
        <View className="flex-row items-center">
          {fleche('precedent')}
          <Texte variante="titre-3" ton="encre-douce">
            {mois.annee}
          </Texte>
          {fleche('suivant')}
        </View>
      </View>

      <View className="flex-row" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {joursCourts.map((initiale, i) => (
          <View key={i} className="flex-1 items-center py-1">
            <Texte variante="petit" ton="encre-douce">
              {initiale}
            </Texte>
          </View>
        ))}
      </View>

      <Animated.View key={cleMois} entering={siMouvement(entreeGrille)}>
      {grilleComplete(mois).map((semaine, i) => (
        <View key={i} className="flex-row">
          {semaine.map(({ date: d, horsMois }) => {
            const nature = natureDe(d);
            const estAujourdhui = d === jour;
            const note = aUneNote(d);
            const { fond, ton } = classesCase(nature, horsMois);
            const libelle = [
              libelleDateLong(t, d),
              nature === 'autre' ? null : t(`fleuve.natures.${nature}`),
              estAujourdhui ? t('date.aujourdhui') : null,
              note && nature !== 'regles' && nature !== 'spotting' ? t('calendrier.noteePresente') : null,
            ]
              .filter(Boolean)
              .join(', ');
            return (
              <CaseCalendrier
                key={d}
                date={d}
                horsMois={horsMois}
                libelle={libelle}
                estAujourdhui={estAujourdhui}
                fond={fond}
                ton={ton}
                spotting={nature === 'spotting'}
                trait={note && nature !== 'spotting' && nature !== 'regles'}
                onChoisir={onChoisir}
              />
            );
          })}
        </View>
      ))}
      </Animated.View>

      <Feuille testID="feuille-mois" visible={choixMois} titre={t('calendrier.choisirMois')} onFermer={() => setChoixMois(false)}>
        <View className="flex-row flex-wrap gap-2">
          {listeMois(min, max).map((m) => (
            <Puce
              key={`${m.annee}-${m.mois}`}
              testID={`mois-${m.annee}-${String(m.mois).padStart(2, '0')}`}
              mode="radio"
              libelle={libelleMois(t, m)}
              selectionnee={comparerMois(m, mois) === 0}
              onPress={() => {
                onChangerMois(m);
                setChoixMois(false);
              }}
            />
          ))}
        </View>
      </Feuille>
    </View>
  );
}
