import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { ajouterJours, jourSemaine, type DateCivile } from '@/domain/dates';
import { Icone, iconesInterface, libelleJourSemaine, Texte } from '@/ui';

export interface PropsBandeSemaine {
  jour: DateCivile;
  aUneNote: (date: DateCivile) => boolean;
  /** Toucher un jour passé ou aujourd'hui ouvre sa saisie ; le futur n'est pas saisissable. */
  onChoisir: (date: DateCivile) => void;
}

/** Les trois jours avant et après aujourd'hui. */
export const DECALAGES_SEMAINE = [-3, -2, -1, 0, 1, 2, 3] as const;

export function BandeSemaine({ jour, aUneNote, onChoisir }: PropsBandeSemaine) {
  const { t } = useTranslation();
  const initiales = t('dates.joursCourts', { returnObjects: true });

  return (
    <View className="flex-row items-stretch px-3" testID="bande-semaine">
      {DECALAGES_SEMAINE.map((decalage) => {
        const d = ajouterJours(jour, decalage);
        const estAujourdhui = decalage === 0;
        const futur = decalage > 0;
        const note = aUneNote(d);
        const libelle = [
          libelleJourSemaine(t, d),
          estAujourdhui ? t('date.aujourdhui') : null,
          note ? t('calendrier.noteePresente') : null,
        ]
          .filter(Boolean)
          .join(', ');
        return (
          <Pressable
            key={d}
            testID={`semaine-${d}`}
            accessibilityRole="button"
            accessibilityLabel={libelle}
            accessibilityState={{ disabled: futur, selected: estAujourdhui }}
            disabled={futur}
            onPress={() => onChoisir(d)}
            className={`min-h-20 items-center justify-center gap-2 rounded-full py-3 active:opacity-70 ${
              estAujourdhui ? 'border border-encre/40 bg-citron px-3' : 'flex-1'
            }`}
          >
            <Texte variante={estAujourdhui ? 'corps-fort' : 'corps'} maxFontSizeMultiplier={1.4}>
              {Number(d.slice(8, 10))}
            </Texte>
            <Texte variante="petit" ton={estAujourdhui ? 'encre' : 'encre-douce'} maxFontSizeMultiplier={1.4}>
              {estAujourdhui ? t('onglets.aujourdhui') : (initiales[jourSemaine(d)] ?? '')}
            </Texte>
            {note ? (
              <View
                testID={`semaine-note-${d}`}
                className="absolute -right-1 -top-1 h-7 w-7 items-center justify-center rounded-full border-2 border-fond bg-indigo"
              >
                <Icone icone={iconesInterface.valide} taille={22} ton="sur-indigo" />
              </View>
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
}
