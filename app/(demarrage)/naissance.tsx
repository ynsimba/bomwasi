import { useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { bornesAnnee, NB_ETAPES_DEMARRAGE, useBrouillonDemarrage } from '@/features/session/demarrage';
import { useSession } from '@/features/session/session';
import { Bandeau, Bouton, Champ, Ecran } from '@/ui';

export default function Naissance() {
  const { t } = useTranslation();
  const router = useRouter();
  const annee = useBrouillonDemarrage((s) => s.anneeNaissance);
  const modifier = useBrouillonDemarrage((s) => s.modifier);
  const pseudo = useSession((s) => s.reglages.pseudo);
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
    router.push('/dernieres-regles');
  };

  return (
    <Ecran
      testID="ecran-naissance"
      surtitre={t('commun.etape', { n: 1, total: NB_ETAPES_DEMARRAGE })}
      titre={t('demarrage.naissance.titre')}
      intro={t('demarrage.naissance.aide')}
      pied={
        <>
          <Bouton testID="naissance-continuer" libelle={t('commun.continuer')} onPress={continuer} />
          <Bouton
            testID="naissance-refus"
            variante="discret"
            libelle={t('demarrage.naissance.refus')}
            onPress={() => {
              modifier({ anneeNaissance: null });
              router.push('/dernieres-regles');
            }}
          />
        </>
      }
    >
      {pseudo ? (
        <View className="px-ecran pt-4">
          <Bandeau ton="succes" message={`${t('demarrage.creer.bienvenue', { pseudo })} ${t('demarrage.creer.suite')}`} />
        </View>
      ) : null}
      <View className="px-ecran pt-4">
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
      </View>
    </Ecran>
  );
}
