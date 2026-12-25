import { useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { ajouterJours } from '@/domain/dates';
import { NB_ETAPES_DEMARRAGE, useBrouillonDemarrage } from '@/features/session/demarrage';
import { useSession } from '@/features/session/session';
import { Bouton, Ecran, Feuille, iconesMetier, libelleDateLong, LigneListe, SelecteurDate } from '@/ui';

export default function DernieresRegles() {
  const { t } = useTranslation();
  const router = useRouter();
  const jour = useSession((s) => s.jour);
  const date = useBrouillonDemarrage((s) => s.derniereRegles);
  const modifier = useBrouillonDemarrage((s) => s.modifier);
  const [feuille, setFeuille] = useState(false);

  return (
    <Ecran
      testID="ecran-dernieres-regles"
      onRetour={() => router.back()}
      surtitre={t('commun.etape', { n: 4, total: NB_ETAPES_DEMARRAGE })}
      titre={t('demarrage.regles.titre')}
      intro={t('demarrage.regles.aide')}
      pied={
        <>
          <Bouton
            testID="regles-continuer"
            libelle={t('commun.continuer')}
            desactive={date === null}
            onPress={() => router.push('/durees')}
          />
          <Bouton
            testID="regles-nsp"
            variante="discret"
            libelle={t('commun.nsp')}
            onPress={() => {
              modifier({ derniereRegles: null });
              router.push('/durees');
            }}
          />
        </>
      }
    >
      <View className="pt-4">
        <View className="border-t border-encre-douce/30">
          <LigneListe
            testID="choisir-date"
            icone={iconesMetier.calendrier}
            titre={date ? t('demarrage.regles.date', { date: libelleDateLong(t, date) }) : t('demarrage.regles.choisir')}
            onPress={() => setFeuille(true)}
          />
        </View>
      </View>
      <Feuille visible={feuille} titre={t('demarrage.regles.choisir')} onFermer={() => setFeuille(false)}>
        <SelecteurDate
          valeur={date}
          min={ajouterJours(jour, -120)}
          max={jour}
          aujourdhui={jour}
          onChange={(d) => {
            modifier({ derniereRegles: d });
            setFeuille(false);
          }}
        />
      </Feuille>
    </Ecran>
  );
}
