import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { cyclesComplets, episodesRegles, type CycleComplet } from '@/domain/cycle';
import { calculerTendances } from '@/domain/tendances';
import { useSession } from '@/features/session/session';
import { Bandeau, Bouton, Ecran, EtatVide, Feuille, iconesMetier, libelleJourMois, LigneListe, Texte } from '@/ui';

export default function Tendances() {
  const { t } = useTranslation();
  const router = useRouter();
  const journal = useSession((s) => s.journal);
  const exclusions = useSession((s) => s.exclusions);
  const ecrire = useSession((s) => s.ecrire);
  const [aExclure, setAExclure] = useState<CycleComplet | null>(null);
  const [erreur, setErreur] = useState(false);

  const cycles = useMemo(() => cyclesComplets(episodesRegles(journal), exclusions), [journal, exclusions]);
  const tendances = useMemo(() => calculerTendances(cycles, journal), [cycles, journal]);
  const jours = (n: number) => t('tendances.dureeValeur', { n });

  const changer = async (debut: string, exclu: boolean) => {
    setErreur(false);
    try {
      await ecrire((d) => d.definirExclusion(debut, exclu));
    } catch {
      setErreur(true);
    }
  };

  return (
    <Ecran testID="ecran-tendances" onRetour={() => router.back()} titre={t('tendances.titre')}>
      {tendances ? (
        <View className="gap-6 pt-2">
          <View className="px-ecran">
            <Texte variante="corps" ton="encre-douce">
              {t('tendances.resume', { n: tendances.nbCycles })}
            </Texte>
          </View>
          <View className="border-t border-encre-douce/30">
            <LigneListe titre={t('tendances.moyenne')} valeur={jours(tendances.dureeMoyenne)} />
            <LigneListe titre={t('tendances.mediane')} valeur={jours(tendances.dureeMediane)} />
            <LigneListe
              titre={t('tendances.variabilite')}
              sousTitre={t('tendances.variabiliteValeur', {
                min: tendances.plusCourt,
                max: tendances.plusLong,
                ecart: tendances.variabilite,
              })}
            />
          </View>
          <View className="gap-2">
            <View className="px-ecran">
              <Texte variante="titre-3">{t('tendances.symptomes')}</Texte>
            </View>
            {tendances.symptomesRecurrents.length === 0 ? (
              <View className="px-ecran">
                <Texte variante="corps" ton="encre-douce">
                  {t('tendances.symptomesAucun')}
                </Texte>
              </View>
            ) : (
              <View className="border-t border-encre-douce/30">
                {tendances.symptomesRecurrents.map((s) => (
                  <LigneListe
                    key={s.symptome}
                    titre={t(`journal.symptomesValeurs.${s.symptome}`)}
                    valeur={t('tendances.symptomeCycles', { n: s.cycles, total: tendances.nbCycles })}
                  />
                ))}
              </View>
            )}
          </View>
        </View>
      ) : (
        <View className="px-ecran pt-4">
          <EtatVide icone={iconesMetier.calendrier} titre={t('tendances.videTitre')} message={t('tendances.videMessage')} />
        </View>
      )}

      {cycles.length > 0 ? (
        <View className="gap-2 pt-8">
          <View className="px-ecran">
            <Texte variante="titre-3">{t('tendances.cycles')}</Texte>
          </View>
          {erreur ? (
            <View className="px-ecran">
              <Bandeau ton="attention" message={t('commun.erreur')} />
            </View>
          ) : null}
          <View className="border-t border-encre-douce/30">
            {[...cycles].reverse().map((c) => (
              <View key={c.debut} className="gap-2 border-b border-encre-douce/30 px-ecran py-3" testID={`cycle-${c.debut}`}>
                <View className="flex-row items-center justify-between gap-3">
                  <View className="flex-1">
                    <Texte variante="corps">
                      {t('tendances.cycle', { debut: libelleJourMois(t, c.debut), fin: libelleJourMois(t, c.fin) })}
                    </Texte>
                  </View>
                  <Texte variante="etiquette" ton="encre-douce">
                    {jours(c.duree)}
                  </Texte>
                </View>
                {c.atypique ? (
                  <Texte variante="petit" ton="indigo">
                    {t('tendances.atypique')}
                  </Texte>
                ) : null}
                {c.exclu ? (
                  <Texte variante="petit" ton="encre-douce">
                    {t('tendances.exclu')}
                  </Texte>
                ) : null}
                {c.exclu ? (
                  <Bouton variante="discret" libelle={t('tendances.reintegrer')} onPress={() => void changer(c.debut, false)} />
                ) : c.atypique ? (
                  <Bouton
                    testID={`exclure-${c.debut}`}
                    variante="secondaire"
                    libelle={t('tendances.exclure')}
                    onPress={() => setAExclure(c)}
                  />
                ) : null}
              </View>
            ))}
          </View>
        </View>
      ) : null}

      <Feuille testID="feuille-exclusion" visible={aExclure !== null} titre={t('tendances.confirmerTitre')} onFermer={() => setAExclure(null)}>
        <Texte variante="corps">{t('tendances.confirmerTexte')}</Texte>
        <Bouton
          testID="confirmer-exclusion"
          libelle={t('tendances.confirmer')}
          onPress={async () => {
            if (aExclure) await changer(aExclure.debut, true);
            setAExclure(null);
          }}
        />
        <Bouton variante="discret" libelle={t('commun.annuler')} onPress={() => setAExclure(null)} />
      </Feuille>
    </Ecran>
  );
}
