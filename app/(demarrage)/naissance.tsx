import { useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { CarteQuestion } from '@/features/session/CarteQuestion';
import { bornesAnnee, NB_ETAPES_DEMARRAGE, useBrouillonDemarrage } from '@/features/session/demarrage';
import { Bouton, Champ, Ecran } from '@/ui';

/** Année de naissance, dans la même carte que « Mon cycle » (D76). */
export default function Naissance() {
  const { t } = useTranslation();
  const router = useRouter();
  const annee = useBrouillonDemarrage((s) => s.anneeNaissance);
  const modifier = useBrouillonDemarrage((s) => s.modifier);
  const [saisie, setSaisie] = useState(annee === null ? '' : String(annee));
  const [tente, setTente] = useState(false);
  const { min, max } = bornesAnnee(new Date().getFullYear());

  const valeur = /^\d{4}$/.test(saisie) ? Number(saisie) : null;
  const valide = valeur !== null && valeur >= min && valeur <= max;
  const erreur = tente && !valide ? t('demarrage.naissance.erreur', { min, max }) : null;

  const continuer = () => {
    setTente(true);
    if (!valide) return;
    modifier({ anneeNaissance: valeur });
    router.push('/contraception');
  };

  return (
    <Ecran
      testID="ecran-naissance"
      onRetour={() => router.back()}
      surtitre={t('commun.etape', { n: 2, total: NB_ETAPES_DEMARRAGE })}
    >
      <CarteQuestion titre={t('demarrage.naissance.titre')} intro={t('demarrage.naissance.aide')}>
        <Champ
          testID="champ-annee"
          libelle={t('demarrage.naissance.champ')}
          value={saisie}
          onChangeText={(v) => setSaisie(v.replace(/\D/g, '').slice(0, 4))}
          keyboardType="number-pad"
          inputMode="numeric"
          maxLength={4}
          erreur={erreur}
          onSubmitEditing={continuer}
          returnKeyType="next"
        />
        <View className="gap-3">
          <Bouton testID="naissance-continuer" libelle={t('commun.enregistrer')} onPress={continuer} />
          <Bouton
            testID="naissance-refus"
            variante="discret"
            libelle={t('demarrage.naissance.refus')}
            onPress={() => {
              modifier({ anneeNaissance: null });
              router.push('/contraception');
            }}
          />
        </View>
      </CarteQuestion>
    </Ecran>
  );
}
