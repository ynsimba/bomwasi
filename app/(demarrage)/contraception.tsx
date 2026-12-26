import { useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { randomUUID } from 'expo-crypto';
import { useTranslation } from 'react-i18next';

import { typesMethode } from '@/domain/types';
import { NB_ETAPES_DEMARRAGE, terminerDemarrage, useBrouillonDemarrage } from '@/features/session/demarrage';
import { CarteQuestion } from '@/features/session/CarteQuestion';
import { useSession } from '@/features/session/session';
import { Bandeau, Bouton, Ecran, Puce } from '@/ui';

export default function ContraceptionDemarrage() {
  const { t } = useTranslation();
  const router = useRouter();
  const methode = useBrouillonDemarrage((s) => s.methode);
  const modifier = useBrouillonDemarrage((s) => s.modifier);
  const [occupe, setOccupe] = useState(false);
  const [erreur, setErreur] = useState(false);

  /** Dernière question : enregistre les réponses puis ouvre l'application. */
  const terminer = async () => {
    setOccupe(true);
    setErreur(false);
    try {
      const s = useSession.getState();
      if (!s.base) throw new Error('Base fermée');
      await terminerDemarrage(s.base.depot, useBrouillonDemarrage.getState(), s.jour, { nouvelId: randomUUID });
      await s.recharger();
      useBrouillonDemarrage.getState().reinitialiser();
      router.replace('/');
    } catch {
      setErreur(true);
      setOccupe(false);
    }
  };

  return (
    <Ecran
      testID="ecran-contraception-demarrage"
      onRetour={() => router.back()}
      surtitre={t('commun.etape', { n: 3, total: NB_ETAPES_DEMARRAGE })}
    >
      <CarteQuestion titre={t('demarrage.contraception.titre')} intro={t('demarrage.contraception.aide')}>
        <View accessibilityRole="radiogroup" accessibilityLabel={t('demarrage.contraception.titre')} className="flex-row flex-wrap gap-3">
          {typesMethode.map((m) => (
            <Puce
              key={m}
              testID={`methode-${m}`}
              mode="radio"
              libelle={t(`methodes.${m}`)}
              selectionnee={methode === m}
              onPress={() => modifier({ methode: m })}
            />
          ))}
        </View>
        {erreur ? <Bandeau ton="attention" message={t('commun.erreur')} /> : null}
        <Bouton testID="contraception-continuer" libelle={t('commun.enregistrer')} chargement={occupe} onPress={() => void terminer()} />
      </CarteQuestion>
    </Ecran>
  );
}
