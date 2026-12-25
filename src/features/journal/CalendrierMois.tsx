import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import type { NatureJour } from '@/domain/cycle';
import { comparerMois, decalerMois, grilleMois, type DateCivile, type MoisCivil } from '@/domain/dates';
import { Icone, iconesInterface, libelleDateLong, libelleMois, Texte } from '@/ui';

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

/** Forme et couleur de la pastille : jamais la couleur seule (SPEC §2.7). */
function classesPastille(nature: NatureJour): { pastille: string; ton: 'encre' | 'sur-indigo' } {
  switch (nature) {
    case 'regles':
      return { pastille: 'rounded-full bg-terre', ton: 'sur-indigo' };
    case 'regles_estimees':
      return { pastille: 'rounded-full border-2 border-dashed border-terre', ton: 'encre' };
    case 'fertile_estimee':
      return { pastille: 'rounded-champ bg-ocre/40', ton: 'encre' };
    default:
      return { pastille: 'rounded-full', ton: 'encre' };
  }
}

export function Pastille({ nature, children }: { nature: NatureJour; children?: React.ReactNode }) {
  const { pastille } = classesPastille(nature);
  return <View className={`h-10 w-10 items-center justify-center ${pastille}`}>{children}</View>;
}

export function CalendrierMois({ mois, onChangerMois, min, max, jour, natureDe, aUneNote, onChoisir }: PropsCalendrierMois) {
  const { t } = useTranslation();
  const precedent = decalerMois(mois, -1);
  const suivant = decalerMois(mois, 1);
  const peutReculer = comparerMois(precedent, min) >= 0;
  const peutAvancer = comparerMois(suivant, max) <= 0;
  const joursCourts = t('dates.joursCourts', { returnObjects: true });

  return (
    <View className="gap-2 px-3" testID="calendrier">
      <View className="flex-row items-center justify-between">
        <Pressable
          testID="mois-precedent"
          accessibilityRole="button"
          accessibilityLabel={t('date.moisPrecedent')}
          accessibilityState={{ disabled: !peutReculer }}
          disabled={!peutReculer}
          onPress={() => onChangerMois(precedent)}
          className={`h-12 w-12 items-center justify-center rounded-bouton active:bg-indigo/10 ${peutReculer ? '' : 'opacity-30'}`}
        >
          <Icone icone={iconesInterface.precedent} ton="indigo" />
        </Pressable>
        <View className="shrink" accessibilityLiveRegion="polite">
          <Texte variante="titre-3" className="text-center">
            {libelleMois(t, mois)}
          </Texte>
        </View>
        <Pressable
          testID="mois-suivant"
          accessibilityRole="button"
          accessibilityLabel={t('date.moisSuivant')}
          accessibilityState={{ disabled: !peutAvancer }}
          disabled={!peutAvancer}
          onPress={() => onChangerMois(suivant)}
          className={`h-12 w-12 items-center justify-center rounded-bouton active:bg-indigo/10 ${peutAvancer ? '' : 'opacity-30'}`}
        >
          <Icone icone={iconesInterface.suivant} ton="indigo" />
        </Pressable>
      </View>

      <View className="flex-row" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {joursCourts.map((initiale, i) => (
          <View key={i} className="flex-1 items-center">
            <Texte variante="petit" ton="encre-douce" maxFontSizeMultiplier={1.5}>
              {initiale}
            </Texte>
          </View>
        ))}
      </View>

      {grilleMois(mois).map((semaine, i) => (
        <View key={i} className="flex-row">
          {semaine.map((d, j) => {
            if (d === null) return <View key={j} className="min-h-14 flex-1" />;
            const nature = natureDe(d);
            const estAujourdhui = d === jour;
            const note = aUneNote(d);
            const { ton } = classesPastille(nature);
            const libelle = [
              libelleDateLong(t, d),
              nature === 'autre' ? null : t(`fleuve.natures.${nature}`),
              estAujourdhui ? t('date.aujourdhui') : null,
              note && nature !== 'regles' && nature !== 'spotting' ? t('calendrier.noteePresente') : null,
            ]
              .filter(Boolean)
              .join(', ');
            return (
              <Pressable
                key={j}
                testID={`cal-${d}`}
                accessibilityRole="button"
                accessibilityLabel={libelle}
                accessibilityState={{ selected: estAujourdhui }}
                onPress={() => onChoisir(d)}
                className="min-h-14 flex-1 items-center justify-center active:bg-indigo/10"
              >
                <View
                  className={`h-12 w-12 items-center justify-center rounded-full border-2 ${estAujourdhui ? 'border-indigo' : 'border-transparent'}`}
                >
                  <Pastille nature={nature}>
                    <Texte variante={estAujourdhui ? 'corps-fort' : 'corps'} ton={ton} maxFontSizeMultiplier={1.4}>
                      {Number(d.slice(8, 10))}
                    </Texte>
                  </Pastille>
                </View>
                <View className="h-1.5 flex-row items-center justify-center">
                  {nature === 'spotting' ? <View className="h-1.5 w-1.5 rounded-full bg-terre" /> : null}
                  {note && nature !== 'spotting' && nature !== 'regles' ? <View className="h-0.5 w-4 rounded-full bg-indigo" /> : null}
                </View>
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}
